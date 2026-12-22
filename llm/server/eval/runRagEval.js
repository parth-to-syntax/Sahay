import "dotenv/config";
import Groq from "groq-sdk";
import { searchWithChromaOrFallback } from "../services/rag/chromaStore.js";

const ORG_ID = process.env.DEFAULT_ORG_ID || "org-live";
const TOP_K = Number(process.env.RAG_EVAL_TOP_K || 5);
const JUDGE_MODEL = process.env.GROQ_JUDGE_MODEL || "openai/gpt-oss-120b";

// Golden queries grounded in our actual ingested mock_data/ records.
const RAG_GOLDEN_CASES = [
  {
    id: "rag_001",
    query: "Who said they did not get the promotion they deserved and want to quit?",
    expectedSubstrings: ["slack:general:0", "slack:general:1", "nihar"],
  },
  {
    id: "rag_002",
    query: "What are the key takeaways from Harsh Shah's 1:1 meeting?",
    expectedSubstrings: ["harshdshah333@gmail.com"],
  },
  {
    id: "rag_003",
    query: "Who is the IT Security Engineer in Dublin, Ireland?",
    expectedSubstrings: ["bamboohr:emp:121", "nihar"],
  },
  {
    id: "rag_004",
    query: "What did employees ask for in their recent 1:1 check-in meetings?",
    expectedSubstrings: ["meeting_transcript", "meeting_brief"],
  },
];

function computeMetrics(retrievedDocs = [], expectedSubstrings = []) {
  const isHit = (docId) =>
    expectedSubstrings.some((needle) => String(docId || "").toLowerCase().includes(needle.toLowerCase()));

  if (retrievedDocs.length === 0) {
    return { precision: 0, recall: 0, mrr: 0, hits: 0 };
  }

  let hits = 0;
  let firstHitRank = 0;
  retrievedDocs.forEach((docId, idx) => {
    if (isHit(docId)) {
      hits += 1;
      if (firstHitRank === 0) firstHitRank = idx + 1;
    }
  });

  const matchedNeedles = expectedSubstrings.filter((needle) =>
    retrievedDocs.some((docId) => String(docId || "").toLowerCase().includes(needle.toLowerCase()))
  ).length;

  return {
    precision: Number((hits / retrievedDocs.length).toFixed(3)),
    recall: Number((matchedNeedles / Math.max(1, expectedSubstrings.length)).toFixed(3)),
    mrr: firstHitRank > 0 ? Number((1 / firstHitRank).toFixed(3)) : 0,
    hits,
  };
}

async function judgeGroundedness(query, citations) {
  if (!process.env.GROQ_API_KEY || citations.length === 0) {
    return { skipped: true, score: null, reason: "GROQ_API_KEY missing or no citations." };
  }
  const client = new Groq({ apiKey: process.env.GROQ_API_KEY });
  const context = citations
    .map((c, i) => `[${i + 1}] (${c.documentId}) ${c.excerpt}`)
    .join("\n");

  const completion = await client.chat.completions.create({
    model: JUDGE_MODEL,
    temperature: 0,
    max_tokens: 600,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          'You are a strict RAG evaluator. Return JSON: {"score": 0..1, "reason": "short sentence"}. Score whether the retrieved context is sufficient to answer the query.',
      },
      { role: "user", content: `Query: ${query}\n\nRetrieved Context:\n${context}` },
    ],
  });

  try {
    const parsed = JSON.parse(completion.choices[0]?.message?.content || "{}");
    return { skipped: false, score: Number(parsed.score ?? 0), reason: String(parsed.reason || "") };
  } catch {
    return { skipped: false, score: 0, reason: "Invalid judge JSON." };
  }
}

export async function runRagEval() {
  const details = [];
  let sumPrecision = 0;
  let sumRecall = 0;
  let sumMrr = 0;
  let sumLatency = 0;
  let sumJudge = 0;
  let judgeCount = 0;

  for (const item of RAG_GOLDEN_CASES) {
    const res = await searchWithChromaOrFallback(
      item.query,
      { orgId: ORG_ID, excludeSensitive: true },
      { topK: TOP_K, minScore: 0.2 }
    );
    const retrievedDocIds = res.citations.map((c) => c.documentId);
    const metrics = computeMetrics(retrievedDocIds, item.expectedSubstrings);
    const judge = await judgeGroundedness(item.query, res.citations);

    sumPrecision += metrics.precision;
    sumRecall += metrics.recall;
    sumMrr += metrics.mrr;
    sumLatency += res.latencyMs;
    if (!judge.skipped && Number.isFinite(judge.score)) {
      sumJudge += judge.score;
      judgeCount += 1;
    }

    details.push({
      id: item.id,
      backend: res.backend,
      latencyMs: res.latencyMs,
      retrievedDocIds,
      ...metrics,
      judgeScore: judge.score,
      judgeReason: judge.reason,
    });
  }

  const n = RAG_GOLDEN_CASES.length;
  return {
    orgId: ORG_ID,
    topK: TOP_K,
    judgeModel: process.env.GROQ_API_KEY ? JUDGE_MODEL : null,
    avgPrecisionAtK: Number((sumPrecision / n).toFixed(3)),
    avgRecallAtK: Number((sumRecall / n).toFixed(3)),
    avgMRR: Number((sumMrr / n).toFixed(3)),
    avgLatencyMs: Number((sumLatency / n).toFixed(2)),
    avgJudgeGroundedness: judgeCount > 0 ? Number((sumJudge / judgeCount).toFixed(3)) : null,
    details,
  };
}

const isDirectRun = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/"));
if (isDirectRun) {
  runRagEval()
    .then((report) => console.log(JSON.stringify(report, null, 2)))
    .catch((err) => {
      console.error("[runRagEval] failed:", err.message);
      process.exit(1);
    });
}
