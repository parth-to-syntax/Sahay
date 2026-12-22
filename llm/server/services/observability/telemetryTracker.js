import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_PRICING_PATH = path.resolve(__dirname, "../../config/pricing.json");

let cachedPricing = null;

function loadPricing() {
  if (cachedPricing) return cachedPricing;
  const pricingPath = process.env.PRICING_CONFIG_PATH || DEFAULT_PRICING_PATH;
  try {
    cachedPricing = JSON.parse(fs.readFileSync(pricingPath, "utf-8"));
  } catch {
    cachedPricing = { models: {}, default: { inputPer1M: 0, outputPer1M: 0 } };
  }
  return cachedPricing;
}

export function estimateCostUsd(model, inputTokens = 0, outputTokens = 0) {
  const pricing = loadPricing();
  const entry = pricing.models?.[model] || pricing.default || { inputPer1M: 0, outputPer1M: 0 };
  const inputCost = (Math.max(0, inputTokens) / 1_000_000) * Number(entry.inputPer1M || 0);
  const outputCost = (Math.max(0, outputTokens) / 1_000_000) * Number(entry.outputPer1M || 0);
  return Number((inputCost + outputCost).toFixed(6));
}

/**
 * Lightweight per-request observability tracker.
 * Captures tokens, configurable cost, retrieval/tool/LLM latency, and tool traces.
 * Optionally emits a trace to Langfuse when LANGFUSE_ENABLED=true and keys are set.
 */
export class TelemetryTracker {
  constructor({ model, provider = "groq", name = "sahay_hr_agent" } = {}) {
    this.traceId = randomUUID();
    this.name = name;
    this.provider = provider;
    this.model = model || process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
    this._startMs = performance.now();

    this.inputTokens = 0;
    this.outputTokens = 0;
    this.retrievalLatencyMs = 0;
    this.toolLatencyMs = 0;
    this.llmLatencyMs = 0;
    this.status = "success";
    this.toolCalls = [];

    this._langfuseClient = null;
    this._langfuseTrace = null;
    this._pendingGenerations = [];
    this._langfusePromise = this._initLangfuse();
  }

  async _initLangfuse() {
    const publicKey = process.env.LANGFUSE_PUBLIC_KEY;
    const secretKey = process.env.LANGFUSE_SECRET_KEY;
    const explicitlyDisabled = String(process.env.LANGFUSE_ENABLED || "").toLowerCase() === "false";
    if (explicitlyDisabled || !publicKey || !secretKey) {
      return null;
    }
    const baseUrl =
      process.env.LANGFUSE_BASE_URL ||
      process.env.LANGFUSE_HOST ||
      "https://cloud.langfuse.com";
    try {
      const { Langfuse } = await import("langfuse");
      this._langfuseClient = new Langfuse({ publicKey, secretKey, baseUrl });
      this._langfuseTrace = this._langfuseClient.trace({ id: this.traceId, name: this.name });
      for (const gen of this._pendingGenerations) {
        this._langfuseTrace.generation(gen);
      }
      this._pendingGenerations = [];
      console.info(`[telemetry] Langfuse initialized -> ${baseUrl} (traceId=${this.traceId})`);
      return this._langfuseTrace;
    } catch (error) {
      console.warn("[telemetry] Langfuse skipped:", error?.message);
      return null;
    }
  }

  recordLlmUsage({ inputTokens = 0, outputTokens = 0, latencyMs = 0 } = {}) {
    this.inputTokens += Math.max(0, Number(inputTokens) || 0);
    this.outputTokens += Math.max(0, Number(outputTokens) || 0);
    this.llmLatencyMs += Math.max(0, Number(latencyMs) || 0);

    const gen = {
      name: "llm_call",
      model: this.model,
      usage: { input: inputTokens, output: outputTokens },
    };
    if (this._langfuseTrace) {
      try {
        this._langfuseTrace.generation(gen);
      } catch (error) {
        console.warn("[telemetry] Langfuse generation failed:", error?.message);
      }
    } else {
      this._pendingGenerations.push(gen);
    }
  }

  recordRetrieval(latencyMs = 0) {
    this.retrievalLatencyMs += Math.max(0, Number(latencyMs) || 0);
  }

  recordTool(trace) {
    this.toolCalls.push(trace);
    this.toolLatencyMs += Math.max(0, Number(trace?.latencyMs) || 0);
  }

  markError() {
    this.status = "error";
  }

  finalize() {
    const totalLatencyMs = Number((performance.now() - this._startMs).toFixed(2));
    const totalTokens = this.inputTokens + this.outputTokens;
    const estimatedCostUsd = estimateCostUsd(this.model, this.inputTokens, this.outputTokens);

    const telemetry = {
      traceId: this.traceId,
      provider: this.provider,
      model: this.model,
      inputTokens: this.inputTokens,
      outputTokens: this.outputTokens,
      totalTokens,
      estimatedCostUsd,
      retrievalLatencyMs: Number(this.retrievalLatencyMs.toFixed(2)),
      toolLatencyMs: Number(this.toolLatencyMs.toFixed(2)),
      llmLatencyMs: Number(this.llmLatencyMs.toFixed(2)),
      totalLatencyMs,
      status: this.status,
      timestamp: new Date().toISOString(),
      toolCalls: this.toolCalls,
    };

    // Log only aggregate metrics — never PII or raw prompts.
    console.info(
      `[telemetry] traceId=${telemetry.traceId} model=${telemetry.model} tokens=${telemetry.totalTokens} cost=${telemetry.estimatedCostUsd} latencyMs=${telemetry.totalLatencyMs} status=${telemetry.status}`
    );

    this._sendLangfuseOtelTrace(telemetry).catch((error) => {
      console.warn("[telemetry] Langfuse OTLP export failed:", error?.message);
    });

    return telemetry;
  }

  /**
   * Export trace directly to Langfuse v4 OpenTelemetry endpoint:
   *   POST ${baseUrl}/api/public/otel/v1/traces
   */
  async _sendLangfuseOtelTrace(telemetry) {
    const publicKey = process.env.LANGFUSE_PUBLIC_KEY;
    const secretKey = process.env.LANGFUSE_SECRET_KEY;
    const explicitlyDisabled = String(process.env.LANGFUSE_ENABLED || "").toLowerCase() === "false";
    if (explicitlyDisabled || !publicKey || !secretKey) {
      return;
    }

    const baseUrl = String(
      process.env.LANGFUSE_BASE_URL ||
        process.env.LANGFUSE_HOST ||
        "https://cloud.langfuse.com"
    ).replace(/\/+$/, "");

    const otelTraceId = telemetry.traceId.replace(/-/g, "").slice(0, 32).padEnd(32, "0");
    const spanId = otelTraceId.slice(0, 16);
    const endNs = BigInt(Date.now()) * 1_000_000n;
    const durationNs = BigInt(Math.max(1, Math.round(telemetry.totalLatencyMs))) * 1_000_000n;
    const startNs = endNs - durationNs;

    const payload = {
      resourceSpans: [
        {
          resource: {
            attributes: [
              { key: "service.name", value: { stringValue: this.name } },
            ],
          },
          scopeSpans: [
            {
              scope: { name: "sahay.telemetry", version: "1.0.0" },
              spans: [
                {
                  traceId: otelTraceId,
                  spanId,
                  name: this.name,
                  kind: 1,
                  startTimeUnixNano: startNs.toString(),
                  endTimeUnixNano: endNs.toString(),
                  status: { code: telemetry.status === "error" ? 2 : 1 },
                  attributes: [
                    { key: "langfuse.observation.type", value: { stringValue: "generation" } },
                    { key: "gen_ai.system", value: { stringValue: telemetry.provider } },
                    { key: "gen_ai.request.model", value: { stringValue: telemetry.model } },
                    { key: "gen_ai.usage.input_tokens", value: { intValue: String(telemetry.inputTokens) } },
                    { key: "gen_ai.usage.output_tokens", value: { intValue: String(telemetry.outputTokens) } },
                    { key: "gen_ai.usage.total_tokens", value: { intValue: String(telemetry.totalTokens) } },
                    { key: "sahay.cost.usd", value: { doubleValue: telemetry.estimatedCostUsd } },
                    { key: "sahay.retrieval_latency_ms", value: { doubleValue: telemetry.retrievalLatencyMs } },
                    { key: "sahay.llm_latency_ms", value: { doubleValue: telemetry.llmLatencyMs } },
                  ],
                },
              ],
            },
          ],
        },
      ],
    };

    const auth = Buffer.from(`${publicKey}:${secretKey}`).toString("base64");
    const response = await fetch(`${baseUrl}/api/public/otel/v1/traces`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      console.warn(`[telemetry] Langfuse OTLP HTTP ${response.status}: ${body.slice(0, 200)}`);
      return;
    }

    console.info(`[telemetry] Langfuse OTLP sent traceId=${telemetry.traceId} (HTTP ${response.status})`);
  }
}
