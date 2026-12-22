# Sahay RAG Evaluation Report

Results from the live **ChromaDB + LLM-as-a-Judge** evaluation run on `org-live` (`29` structured chunks indexed in `sahay_hr_chunks`).

**Run command:**
```bash
cd /Users/parthsrivastava/Desktop/CJ/SAHAY/llm && \
DEFAULT_ORG_ID=org-live CHROMA_URL=http://localhost:8000 npm run eval:rag
```

**Script:** `llm/server/eval/runRagEval.js`

---

## 1. Configuration

- **Vector DB:** ChromaDB (`http://localhost:8000`, collection `sahay_hr_chunks`, cosine space)
- **Embeddings:** `embeddingService.js` (`text-embedding-3-small` or local ONNX `Xenova/all-MiniLM-L6-v2`)
- **Chunking:** `maxWords: 120`, 10% sentence-boundary overlap (atomic chunks for Slack & BambooHR profiles)
- **Top-K:** `5` (`minScore: 0.2`)
- **Judge Model:** `openai/gpt-oss-120b` (`temperature: 0`, JSON mode, `max_tokens: 600`)
- **Generator Model (app):** `openai/gpt-oss-20b` (`GROQ_MAX_TOKENS=350`)

---

## 2. Final Scores

### Live RAG Evaluation (`npm run eval:rag`)

| Metric | Score | Meaning |
| :--- | :--- | :--- |
| **`avgPrecisionAtK`** | **`0.500`** | Half of the top-5 retrieved chunks were exact hits |
| **`avgRecallAtK`** | **`0.667`** | Found 66.7% of expected documents |
| **`avgMRR`** | **`0.750`** | On 3 of 4 queries, rank #1 was a direct hit |
| **`avgLatencyMs`** | **`106.91ms`** | Cold start `383.47ms`; warm ChromaDB queries `9–18ms` |
| **`avgJudgeGroundedness`** | **`0.575`** | Strict `gpt-oss-120b` judge score on context sufficiency |

### Offline Agent Eval (`npm run eval`) & Unit Tests (`npm test`)

| Check | Result |
| :--- | :--- |
| **`intentAccuracy`** | **`1.0`** (4/4) |
| **`allRiskChecksPassed`** | **`true`** |
| **Unit tests (`node:test`)** | **9 tests** (metadata filter, intent routing, risk scoring, MCP HITL guard, free slots, telemetry cost, precision/recall, prompt-injection guardrail, PII masking) |

---

## 3. Per-Query Breakdown

| Case | Latency | Precision | Recall | MRR | Judge | Note |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| `rag_001` (promotion / quit) | `383.47ms` | `0.400` | `0.667` | `1.000` | **`1.0`** | Ranked `slack:general:0` at #1; judge confirmed Nihar Mehta |
| `rag_002` (Harsh 1:1 takeaways) | `16.26ms` | `0.000` | `0.000` | `0.000` | **`0.0`** | Pulled Slack messages mentioning Harsh instead of his `meeting_brief` |
| `rag_003` (IT Security Engineer, Dublin) | `18.49ms` | `0.600` | `1.000` | `1.000` | **`1.0`** | Ranked `bamboohr:emp:121` at #1; stale `mock:bamboohr:employees` blob still in DB |
| `rag_004` (1:1 employee requests) | `9.40ms` | `1.000` | `1.000` | `1.000` | **`0.3`** | All 5 right docs retrieved, but `.slice(0, 320)` excerpt cap truncated the requests |

---

## 4. Three Real Issues Caught by This Eval

1. **Missing `documentType` / `employeeEmail` metadata filtering (`rag_002`):** Queries about a specific employee's 1:1 should filter to `documentType: "meeting_brief"` / `"meeting_transcript"` instead of searching Slack noise.
2. **Stale raw JSON chunk (`rag_003`):** `mock:bamboohr:employees` from the initial ingest script stayed in ChromaDB and occupied a top-5 slot.
3. **Excerpt truncation (`rag_004`):** `chromaStore.js` truncated excerpts to 320 characters, cutting off context before the judge could read all employee requests.

---

## 5. How Deterministic Eval & LLM-as-a-Judge Work Together

- **Deterministic eval (exact math, zero LLM):** Compares retrieved document IDs against human-labeled `expectedSubstrings` to compute **Precision@K**, **Recall@K**, and **MRR**.
- **LLM-as-a-Judge (`openai/gpt-oss-120b`):** Grades semantic quality — *"Given only these retrieved chunks, is there enough evidence to answer the query?"* — catching truncation/sufficiency issues that ID matching alone misses.
