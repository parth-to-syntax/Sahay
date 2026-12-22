import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { classifyIntentRule } from "../services/agent/hrAgentGraph.js";
import { computeRetentionRisk } from "../services/agent/scoring.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATASET_PATH = path.join(__dirname, "goldenDataset.json");

const SAMPLE_DOCS = {
  "slack-emp001-burnout": "Alice mentioned severe burnout and repeated overtime this sprint; worried about leaving.",
  "review-emp001-q4": "Employee expressed frustration with career stagnation and compensation alignment.",
  "policy-remote-work": "Employees may work remotely up to 3 days per week with manager approval.",
};

export function computePrecisionRecall(retrieved = [], expected = []) {
  if (expected.length === 0) return { precision: 1, recall: 1 };
  if (retrieved.length === 0) return { precision: 0, recall: 0 };
  const retSet = new Set(retrieved);
  const expSet = new Set(expected);
  let hits = 0;
  for (const id of expSet) {
    if (retSet.has(id)) hits += 1;
  }
  return {
    precision: Number((hits / retSet.size).toFixed(3)),
    recall: Number((hits / expSet.size).toFixed(3)),
  };
}

export function runOfflineEval() {
  const cases = JSON.parse(fs.readFileSync(DATASET_PATH, "utf-8"));
  const rank = { low: 0, medium: 1, high: 2 };
  let intentHits = 0;

  const details = cases.map((item) => {
    const predictedIntent = classifyIntentRule(item.query);
    const intentOk = predictedIntent === item.expectedIntent;
    if (intentOk) intentHits += 1;

    let riskOk = true;
    let riskLevel = null;
    if (item.expectedMinRiskLevel) {
      const citations = item.expectedDocIds
        .filter((id) => SAMPLE_DOCS[id])
        .map((id) => ({
          chunkId: `${id}::chunk_0`,
          documentId: id,
          sourceSystem: id.includes("slack") ? "slack" : "bamboohr",
          score: 0.9,
          excerpt: SAMPLE_DOCS[id],
        }));
      const assessment = computeRetentionRisk({
        employeeId: "EMP001",
        employeeEmail: "alice@company.com",
        citations,
      });
      riskLevel = assessment.riskLevel;
      riskOk = rank[riskLevel] >= rank[item.expectedMinRiskLevel];
    }

    return {
      id: item.id,
      intentExpected: item.expectedIntent,
      intentPredicted: predictedIntent,
      intentOk,
      riskLevel,
      riskOk,
    };
  });

  return {
    totalCases: cases.length,
    intentAccuracy: cases.length ? Number((intentHits / cases.length).toFixed(3)) : 0,
    allRiskChecksPassed: details.every((d) => d.riskOk),
    details,
  };
}

const isDirectRun = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/"));
if (isDirectRun) {
  console.log(JSON.stringify(runOfflineEval(), null, 2));
}
