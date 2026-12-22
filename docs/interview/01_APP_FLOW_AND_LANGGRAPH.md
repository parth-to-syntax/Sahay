# 01 — App Flow & LangGraph

**Main file:** `llm/server/services/agent/hrAgentGraph.js`  
**Route:** `POST /agent/chat` in `llm/server/app.js`

## Why Node.js Only (No Python Microservice)?

- The repo and resume are Node.js end-to-end.
- Adding Python solely for orchestration would introduce a second runtime, duplicate config/DB connections, and extra latency with zero ML-training benefit.
- Official JS SDKs exist for everything we need: `@langchain/langgraph`, `@modelcontextprotocol/sdk`, `chromadb`, and `zod`.

## Why Direct `groq-sdk` Inside LangGraph (Instead of Full LangChain)?

- **LangGraph** replaces legacy LangChain `AgentExecutor` with explicit state and deterministic transitions.
- Calling `groq-sdk` directly inside the `respond` node avoids extra wrapper layers and preserves exact `usage.prompt_tokens` and `usage.completion_tokens` for cost tracking.

## The 4 LangGraph Nodes

| Node | Purpose | Uses LLM? |
| :--- | :--- | :--- |
| `classify_intent` | Routes query into `retention_risk`, `hr_qa`, `calendar_query`, or `calendar_schedule` | **No** (deterministic keyword rules, 0 tokens) |
| `gather_evidence` | Calls RAG search or Google Calendar MCP tools based on intent | **No** |
| `analyze_and_score` | Runs `computeRetentionRisk()` (`scoring.js`) for retention queries | **No** (pure deterministic JS) |
| `respond` | Synthesizes a grounded answer from evidence via Groq (`openai/gpt-oss-20b`), or returns a confirmation prompt for calendar writes | **Yes** (only when synthesis is needed) |

## Deterministic Risk Scoring (`scoring.js`)

The LLM **never invents employee risk scores**. `computeRetentionRisk()` scans retrieved excerpts for weighted signals (`resign`: 35, `leaving`: 28, `offer`: 25, `burnout`: 22, `compensation`: 18, `overtime`: 16, etc.), clamps to `0–100`, and maps to:
- `0–29` → `low`
- `30–59` → `medium`
- `60–100` → `high`
