import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { initMongo, deleteDocumentChunks } from "../services/storage/stores.js";
import { scrubPiiNlp } from "../services/privacy/piiScrubber.js";
import { analyzeSentimentWithDistilBert } from "../services/analysis/distilBertSentimentService.js";
import { analyzePreTrainedRiskAndBurnout } from "../services/analysis/preTrainedRiskService.js";
import { indexUnifiedContextToRag } from "../services/rag/ragIngestionService.js";
import { searchSimilarChunks } from "../services/rag/retrievalService.js";
import { getEmbeddingProviderInfo } from "../services/embeddings/embeddingService.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const MOCK_DIR = path.resolve(__dirname, "../../mock_data");

function computeRetrievalMetrics(retrievedIds, relevantSet, k) {
  const topK = retrievedIds.slice(0, k);
  const hits = topK.filter((id) => relevantSet.has(id)).length;
  const precision = hits / k;
  const recall = relevantSet.size > 0 ? hits / relevantSet.size : 0;

  let mrr = 0;
  let runningHits = 0;
  let contextPrecisionSum = 0;
  topK.forEach((id, idx) => {
    if (relevantSet.has(id)) {
      runningHits += 1;
      if (mrr === 0) mrr = 1 / (idx + 1);
      contextPrecisionSum += runningHits / (idx + 1);
    }
  });
  const contextPrecision = runningHits > 0 ? contextPrecisionSum / runningHits : 0;

  return { precision, recall, contextPrecision, mrr, hits };
}

async function run() {
  console.log("=== SAHAY NLP PII + Pretrained Models + Metadata-Filtered RAG Validation ===\n");

  await initMongo({ useMemoryStore: true });
  await deleteDocumentChunks({ orgId: "validation-org" });

  // 1. Validate NLP PII Scrubber (Regex + Xenova/bert-base-NER)
  const piiSample =
    "Contact Priya Sharma at priya.sharma@acme.io or +1-415-555-0199 (SSN 123-45-6789) in Bengaluru. " +
    "Compensation complaint: $145,000 is below market; Slack token xoxb-1234567890123456 leaked.";
  const scrubbed = await scrubPiiNlp(piiSample, { useNer: true });
  console.log("1. NLP PII Scrubbing Result:");
  console.log(`   Engine: ${scrubbed.engine} | Redactions:`, scrubbed.redactions);
  console.log(`   Output: ${scrubbed.text}\n`);

  assert(!scrubbed.text.includes("priya.sharma@acme.io"), "Email was not redacted");
  assert(!scrubbed.text.includes("415-555-0199"), "Phone was not redacted");
  assert(!scrubbed.text.includes("123-45-6789"), "SSN was not redacted");
  assert(!scrubbed.text.includes("$145,000"), "Compensation was not redacted");
  assert(!scrubbed.text.includes("xoxb-1234567890123456"), "Secret token was not redacted");

  // 2. Validate Pretrained Classification Heads on Mock Data
  const slackSeed = JSON.parse(fs.readFileSync(path.join(MOCK_DIR, "hr_slack_simulation.json"), "utf8"));
  const meetSeed = JSON.parse(fs.readFileSync(path.join(MOCK_DIR, "meeting_transcript.json"), "utf8"));

  const niharTextRaw = (slackSeed.general || [])
    .filter((m) => m.realName === "Nihar Mehta")
    .map((m) => `${m.realName}: ${m.text}`)
    .join(". ");
  const niharScrubbed = await scrubPiiNlp(niharTextRaw, { useNer: true });

  const sst2Out = await analyzeSentimentWithDistilBert(niharScrubbed.text);
  const mnliOut = await analyzePreTrainedRiskAndBurnout(niharScrubbed.text);
  console.log("2. Pretrained Classification Heads (on scrubbed Nihar Mehta text):");
  console.log("   distilbert-sst2:", JSON.stringify(sst2Out));
  console.log("   distilbert-mnli-zero-shot:", JSON.stringify(mnliOut), "\n");

  assert.equal(sst2Out?.label, "NEGATIVE", "Expected NEGATIVE sentiment on quit/promotion text");
  assert.equal(sst2Out?.isAnomaly, true, "Expected anomaly flag on strong negative sentiment");

  // 3. Ingest Multi-Employee Documents into RAG with PII Scrubbing + Metadata
  console.log("3. Indexing Multi-Employee RAG Chunks...");
  console.log("   Embedding Provider:", getEmbeddingProviderInfo());

  const harshTranscript = (meetSeed.meetings?.[0]?.transcript || [])
    .map((t) => ({ speaker: t.speaker || "Unknown", text: t.text || t.message || "" }))
    .filter((t) => t.text);

  const fixtures = [
    {
      employeeEmail: "nihar.mehta@sahay.demo",
      unified: {
        employee: { employeeId: "emp-nihar", email: "nihar.mehta@sahay.demo" },
        activity: {
          slackMessages: (slackSeed.general || [])
            .filter((m) => m.realName === "Nihar Mehta")
            .map((m) => ({ channel: "general", speaker: m.realName, text: m.text })),
          meetingTranscript: [],
        },
        hrms: { performance: { lastReview: { notes: "Promotion cycle deferred; high flight risk." } } },
      },
      rawSources: { fetchedAt: "2026-12-09T00:00:00Z" },
    },
    {
      employeeEmail: "harshdshah333@gmail.com",
      unified: {
        employee: { employeeId: "emp-harsh", email: "harshdshah333@gmail.com" },
        activity: {
          slackMessages: [
            { channel: "ops", speaker: "Harsh Shah", text: "Operations sprint backlog is heavy; working late to unblock Q4 targets." },
          ],
          meetingTranscript: harshTranscript,
        },
        hrms: { performance: { lastReview: { notes: "Aligned on growth expectations for Operations." } } },
      },
      rawSources: { fetchedAt: "2026-12-09T00:00:00Z", meet: { meetingId: "harsh-latest" } },
    },
    {
      employeeEmail: "parth@sahay.demo",
      unified: {
        employee: { employeeId: "emp-parth", email: "parth@sahay.demo" },
        activity: {
          slackMessages: [
            { channel: "hr", speaker: "Parth Srivastava", text: "Completed Redis caching rollout; dashboard latency dropped by 40 percent." },
          ],
          meetingTranscript: [
            { speaker: "Parth Srivastava", text: "Leading onboarding mentorship and recognition workshops this quarter." },
          ],
        },
        hrms: { performance: { lastReview: { notes: "Consistently positive 1:1 reviews and strong leadership." } } },
      },
      rawSources: { fetchedAt: "2026-12-09T00:00:00Z", meet: { meetingId: "parth-latest" } },
    },
  ];

  for (const fx of fixtures) {
    const res = await indexUnifiedContextToRag({
      unified: fx.unified,
      rawSources: fx.rawSources,
      employeeEmail: fx.employeeEmail,
      orgId: "validation-org",
      useNer: true,
      maxWords: 120,
    });
    console.log(`   Indexed ${fx.employeeEmail}: ${res.indexedChunks} chunks (${res.totalRedactions} PII redactions)`);
    assert(res.indexedChunks > 0, `Expected chunks indexed for ${fx.employeeEmail}`);
  }

  // 4. Verify Strict Metadata Filtering Isolation
  const niharOnly = await searchSimilarChunks(
    "promotion quit",
    { orgId: "validation-org", employeeEmail: "nihar.mehta@sahay.demo" },
    { topK: 5, minScore: 0.1 }
  );
  assert(niharOnly.length > 0, "Expected metadata-filtered results for Nihar");
  assert(
    niharOnly.every((c) => c.employeeEmail === "nihar.mehta@sahay.demo"),
    "Metadata filter leaked chunks from another employee"
  );

  const slackOnly = await searchSimilarChunks(
    "Redis caching latency",
    { orgId: "validation-org", sourceSystem: "slack" },
    { topK: 5, minScore: 0.1 }
  );
  assert(slackOnly.length > 0, "Expected slack-filtered results");
  assert(slackOnly.every((c) => c.sourceSystem === "slack"), "SourceSystem metadata filter leaked non-slack chunk");
  console.log("\n4. Metadata Filter Isolation: PASSED (employeeEmail + sourceSystem filters strict)");

  // 5. Golden Evaluation Set -> Precision@3, Recall@3, Context Precision@3, MRR
  const goldenQueries = [
    {
      query: "Who missed out on a promotion and wants to quit?",
      filters: { orgId: "validation-org" },
      relevantDocIds: ["nihar.mehta@sahay.demo:slack:2026-12-09T00:00:00Z", "nihar.mehta@sahay.demo:hrms:2026-12-09T00:00:00Z"],
    },
    {
      query: "What happened in Operations workload and Q4 targets?",
      filters: { orgId: "validation-org", employeeEmail: "harshdshah333@gmail.com" },
      relevantDocIds: ["harshdshah333@gmail.com:slack:2026-12-09T00:00:00Z", "harshdshah333@gmail.com:meet:harsh-latest"],
    },
    {
      query: "Who rolled out Redis caching to cut dashboard latency?",
      filters: { orgId: "validation-org" },
      relevantDocIds: ["parth@sahay.demo:slack:2026-12-09T00:00:00Z"],
    },
  ];

  const K = 3;
  let sumP = 0;
  let sumR = 0;
  let sumCP = 0;
  let sumMRR = 0;

  console.log(`\n5. RAG Evaluation Benchmark (Top-K = ${K}):`);
  for (const gq of goldenQueries) {
    const t0 = performance.now();
    const results = await searchSimilarChunks(gq.query, gq.filters, { topK: K, minScore: 0.1 });
    const latencyMs = (performance.now() - t0).toFixed(1);

    // Deduplicate documentIds in ranked order for document-level retrieval evaluation
    const retrievedDocIds = [];
    for (const r of results) {
      if (!retrievedDocIds.includes(r.documentId)) retrievedDocIds.push(r.documentId);
    }

    const m = computeRetrievalMetrics(retrievedDocIds, new Set(gq.relevantDocIds), K);
    sumP += m.precision;
    sumR += m.recall;
    sumCP += m.contextPrecision;
    sumMRR += m.mrr;

    console.log(
      `   Query: "${gq.query}" | P@${K}=${m.precision.toFixed(2)} R@${K}=${m.recall.toFixed(2)} CP@${K}=${m.contextPrecision.toFixed(2)} MRR=${m.mrr.toFixed(2)} (${latencyMs}ms)`
    );
    assert(m.recall > 0, `Zero recall on query: ${gq.query}`);
  }

  const n = goldenQueries.length;
  console.log(
    `\n   Mean Metrics -> Precision@${K}: ${(sumP / n).toFixed(3)} | Recall@${K}: ${(sumR / n).toFixed(3)} | ContextPrecision@${K}: ${(sumCP / n).toFixed(3)} | MRR: ${(sumMRR / n).toFixed(3)}`
  );
  console.log("\nALL VALIDATIONS PASSED.");
}

run().catch((err) => {
  console.error("Validation failed:", err);
  process.exit(1);
});
