# 05 — Telemetry & Langfuse v4

**Files:**
- `llm/server/services/observability/telemetryTracker.js`
- `llm/server/config/pricing.json`

## What Is Telemetry?

Automatic per-request metrics (tokens, cost, latency breakdown, tool calls, success/error status) captured so an LLM system isn't a black box.

## How We Connected to Langfuse v4

- **Real engineering fix we hit:** The older `langfuse@3.37.0` SDK calls `POST /api/public/ingestion`, which Langfuse Cloud **v4** shut down (`410 LANGFUSE_V3_API_REMOVED`).
- **Solution:** Export **standard OpenTelemetry (`OTLP/JSON`)** directly via Node's built-in `fetch` to:
  ```text
  POST https://cloud.langfuse.com/api/public/otel/v1/traces
  Authorization: Basic base64(LANGFUSE_PUBLIC_KEY:LANGFUSE_SECRET_KEY)
  ```
- Note: Use the **`pk-lf-...`** key from the Langfuse API Keys *table*, not the project ID (`cmxx...`) shown in the broken snippet preview box.

## Metrics Captured per Request

| Attribute / Field | Purpose |
| :--- | :--- |
| `gen_ai.system` (`groq`) & `gen_ai.request.model` (`openai/gpt-oss-20b`) | Track provider/model used |
| `gen_ai.usage.input_tokens`, `output_tokens`, `total_tokens` | Detect prompt bloat & token spikes |
| `sahay.cost.usd` (from configurable `pricing.json`) | Track cost without hardcoding stale prices |
| `sahay.retrieval_latency_ms` vs `sahay.llm_latency_ms` | Pinpoint whether slowness is RAG or Groq |
| `toolCalls[]` | Trace tool name, sanitized args, latency, and status (`success` / `error` / `pending_confirmation`) |
| `status` (`success` / `error`) | Spot failures and blocked prompt-injection attempts |

## Why Are `Input` and `Output` Blank in Langfuse?

By design — **privacy rule**: log aggregate metrics only, never raw employee prompts or PII.

## Edge Cases You Can Catch with Langfuse

1. **Latency bottlenecks:** Compare `retrievalLatencyMs` vs. `llmLatencyMs`.
2. **Cost/token spikes:** Spot unexpectedly large `inputTokens` when context grows too big.
3. **Silent fallbacks & blocked requests:** Check `status: error` (e.g., prompt-injection blocked with 0 LLM tokens) or `mongo_fallback` in `toolCalls`.
