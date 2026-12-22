# 06 — Evaluation, Testing & Likely Interview Q&A

**Files:**
- `llm/server/tests/core.test.js` (`npm test` — Node built-in `node:test`)
- `llm/server/eval/goldenDataset.json`
- `llm/server/eval/runEval.js` (`npm run eval`)

## What Our Tests & Eval Verify

- **Unit tests (`node:test`, zero API keys required):**
  1. `buildChromaWhereFilter` excludes sensitive docs by default.
  2. `classifyIntentRule` routes all 4 HR intents deterministically.
  3. `computeRetentionRisk` returns reproducible `high` risk for burnout + overtime + offer.
  4. `createCalendarMeeting` blocks unconfirmed writes.
  5. `computeFreeSlots` finds open meeting windows.
  6. `TelemetryTracker` computes exact token count and configurable cost.
  7. `computePrecisionRecall` verifies retrieval evaluation math.
  8. `checkInputGuardrails` blocks prompt-injection attempts.
  9. `sanitizeOutputText` masks accidental emails & phone numbers.
- **Golden Eval (`npm run eval`):**
  - Runs 4 curated cases from `goldenDataset.json`.
  - Last run: `intentAccuracy: 1` (4/4), `allRiskChecksPassed: true`.

## Honest Framing (Important!)

> "These tests validate deterministic routing, risk math, safety guards, cost calculation, and precision/recall math **offline without API keys**. The next step in production is expanding `goldenDataset.json` with live ChromaDB retrieval checks and LLM-as-judge faithfulness scoring."

---

## Likely Interview Cross-Questions & Crisp Answers

### 1. Why didn't you rewrite the AI service in Python/FastAPI?
> "Sahay is Node.js end-to-end. Adding Python just for LLM orchestration would add a second runtime and deployment overhead with zero ML-training benefit. The official JS SDKs for LangGraph, MCP, ChromaDB, and Zod are first-class, and the exact same patterns translate directly to FastAPI if a team standardizes on Python."

### 2. Why did you keep `groq-sdk` directly instead of full LangChain wrappers?
> "I use **LangGraph** for explicit state and routing, and direct `groq-sdk` inside the `respond` node for transparency, minimal abstraction, and exact token-usage access."

### 3. How do you stop the LLM from hallucinating employee risk scores?
> "The LLM never computes risk scores. `scoring.js` calculates a deterministic 0–100 score from keyword signals in retrieved evidence, and Groq only summarizes the cited evidence. When 0 documents are retrieved, Groq honestly reports insufficient evidence."

### 4. Why is `create_calendar_meeting` safer than normal tool calling?
> "It's a write action with real side effects, so it enforces `confirmed: true` in code. An unconfirmed call returns `status: "confirmation_required"` with a proposed event payload and uses 0 LLM tokens."

### 5. What real production issue did you debug while integrating observability?
> "Langfuse Cloud v4 retired its v3 `/api/public/ingestion` endpoint (`410 LANGFUSE_V3_API_REMOVED`). I replaced the legacy ingestion call with direct OpenTelemetry (`OTLP/JSON`) export to `/api/public/otel/v1/traces` while keeping raw prompts/PII out of traces."

### 6. Why did `llama-3.3-70b-versatile` fail on Groq?
> "Groq retired `llama-3.3-70b-versatile` on its free/developer tier in August 2026. I switched `GROQ_MODEL` to **`openai/gpt-oss-20b`** and kept pricing configurable in `pricing.json` so model changes don't require code edits."

### 7. What are the biggest current limitations & next steps?
> "1) Running a persistent ChromaDB container instead of falling back to MongoDB JS cosine scan. 2) Expanding `goldenDataset.json` with live retrieval precision/recall and faithfulness checks. 3) Wiring the React `Chatbot.jsx` UI to render citations, tool traces, and the calendar confirmation button."
