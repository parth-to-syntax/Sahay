# Sahay / IntelliHR — DXFactor Interview Prep Guide

Focused, code-accurate notes for the **AI Engineer Intern** interview at **DXFactor Solutions**. Each topic lives in its own short file so you can review only what you need.

## 30-Second Elevator Pitch

> "Sahay is an enterprise HR intelligence platform built in Node.js end-to-end. I upgraded its AI orchestration layer (`llm/`) with a **4-node LangGraph workflow**, **ChromaDB semantic RAG** with MongoDB fallback, a **Google Calendar MCP server** with human-in-the-loop approval for writes, **deterministic input/output guardrails**, **OpenTelemetry tracing to Langfuse v4**, and a **repeatable offline evaluation + `node:test` suite**."

## Overall Request Flow

```text
User Query (POST /agent/chat)
        │
        ▼
[1. Input Guardrail] ──► Blocked? Return safe error (0 LLM tokens, status=error)
        │
        ▼
[2. LangGraph: classify_intent] (deterministic router — 0 tokens)
        │
        ▼
[3. LangGraph: gather_evidence]
   ├── retention_risk / hr_qa  → ChromaDB RAG (fallback: MongoDB cosine)
   ├── calendar_query          → MCP list_calendar_events (read-only)
   └── calendar_schedule       → MCP create_calendar_meeting (requires confirmed=true)
        │
        ▼
[4. LangGraph: analyze_and_score] (deterministic JS risk score 0–100)
        │
        ▼
[5. LangGraph: respond] → Groq (openai/gpt-oss-20b) grounded ONLY in evidence
        │
        ▼
[6. Output Guardrail] → Mask accidental emails/phones
        │
        ▼
[7. TelemetryTracker] → Returns JSON metrics + sends OTLP trace to Langfuse v4
```

## Subtopics

1. [App Flow & LangGraph](01_APP_FLOW_AND_LANGGRAPH.md)
2. [RAG, Embeddings & Chunking](02_RAG_EMBEDDINGS_CHUNKING.md)
3. [Google Calendar MCP Server](03_MCP_GOOGLE_CALENDAR.md)
4. [Guardrails & Safety](04_GUARDRAILS_AND_SAFETY.md)
5. [Telemetry & Langfuse v4](05_TELEMETRY_AND_LANGFUSE.md)
6. [Evaluation, Testing & Likely Interview Q&A](06_EVAL_TESTING_AND_QA.md)
