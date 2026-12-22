# 04 — Guardrails & Safety

**Files:**
- `llm/server/services/agent/guardrails.js`
- `llm/server/services/agent/hrAgentGraph.js`
- `llm/server/services/privacy/piiScrubber.js`
- `llm/server/services/rag/chromaStore.js`
- `llm/server/mcp/calendarServer.js`

## What Is a Guardrail?

A **deterministic check** placed before or after an LLM call to prevent unsafe inputs, data leaks, hallucinated actions, or unauthorized mutations — without relying on the LLM to "behave."

## All 6 Guardrails Implemented in Sahay

| # | Layer | Where | What It Prevents |
| :--- | :--- | :--- | :--- |
| 1 | **Input Guardrail** | `checkInputGuardrails()` (`guardrails.js`) | Blocks empty queries, >2000-char payloads, and prompt-injection patterns (`ignore previous instructions`, `reveal system prompt`, `bypass safety`, etc.) **before** paying for any LLM call. |
| 2 | **Output PII Masking** | `sanitizeOutputText()` (`guardrails.js`) | Masks accidental emails (`[REDACTED_EMAIL]`) and phone numbers (`[REDACTED_PHONE]`) before returning LLM output to the user. |
| 3 | **Ingestion PII Scrubbing** | `piiScrubber.js` | Redacts PII from Slack/meeting/HR text before chunking & embedding into the vector store. |
| 4 | **Sensitivity Metadata Filter** | `buildChromaWhereFilter()` (`chromaStore.js`) | Excludes `sensitivity: "sensitive"` chunks from retrieval by default. |
| 5 | **System-Prompt Defense** | `hrAgentGraph.js` | Instructs Groq to answer *only* from retrieved evidence and ignore any instructions embedded inside documents (indirect prompt injection). |
| 6 | **Human-in-the-Loop Action Guard** | `createCalendarMeeting()` (`calendarServer.js`) | Refuses to create a Google Calendar event unless `confirmed: true` is explicitly passed. |

## Schema Validation

- Request bodies and tool parameters are validated with **Zod** (`agentChatSchema` in `app.js`, MCP tool schemas in `calendarServer.js`).
- Risk scores are computed **deterministically in JS** (`scoring.js`), never by the LLM.
