# Sahay / IntelliHR — Architecture Decisions, Trade-offs & Interview Prep

A single, honest reference for the **DXFactor AI Engineer Intern** interview — focused on *why* each decision was made, real problems solved, where AI coding fell short, and observability/engineering philosophy.

---

## 1. Why I Chose This Stack (vs. Alternatives & Trade-offs)

| Layer | Chosen | Alternatives Considered | Why Chosen | Trade-off Accepted |
| :--- | :--- | :--- | :--- | :--- |
| **Runtime** | **Node.js (ESM)** in `llm/` | Python / FastAPI microservice | Repo & resume are Node.js end-to-end; avoids a second runtime, duplicate DB/config, and inter-service latency. | Less suited if we later add custom PyTorch model training. |
| **Orchestration** | **LangGraph** (`@langchain/langgraph`) + direct `groq-sdk` | Legacy LangChain `AgentExecutor`, CrewAI, raw `if/else` | Explicit 4-node state graph with deterministic routing and direct access to Groq `usage` token counts. | Slightly more initial setup than a single LLM call. |
| **LLM** | **Groq `openai/gpt-oss-20b`** | `llama-3.3-70b-versatile`, OpenAI GPT-4o | Groq retired `llama-3.3-70b-versatile` on free/developer tier (Aug 2026); `gpt-oss-20b` is fast, cheap, and free-tier compatible. | Smaller parameter count than 120B/proprietary models — mitigated by strict grounding. |
| **Vector DB** | **ChromaDB** + MongoDB cosine fallback | Pinecone, MongoDB Atlas Vector Search, FAISS | Free, local Docker, HNSW cosine indexing, metadata/sensitivity filtering, keeps HR data self-hosted. | Not managed cloud HA out of the box (fallback scans in JS memory). |
| **Embeddings** | **OpenAI `text-embedding-3-small`** + local ONNX **`Xenova/all-MiniLM-L6-v2`** | Cohere, HuggingFace API | Works with zero external API cost via local ONNX fallback; upgrades seamlessly when an OpenAI key is set. | Local model is lower-dimensional than paid frontier embeddings. |
| **Tool Protocol** | **MCP (`@modelcontextprotocol/sdk`)** for Google Calendar | Plain OpenAI/Groq function calling | Standardized discovery & invocation; lets *any* MCP client reuse the same HR tools without glue code. | Adds protocol boilerplate vs. calling a local JS function. |
| **Observability** | **Custom `TelemetryTracker` → OpenTelemetry (`OTLP/JSON`) → Langfuse v4** | Legacy `langfuse` v3 SDK, Prometheus + Grafana | Works with Langfuse Cloud v4 with zero heavy infra; logs metrics only (no employee PII). | No full prompt/response replay inside Langfuse unless explicitly enabled in dev. |
| **Validation & Tests** | **Zod** + Node built-in **`node:test`** | Jest, Vitest, manual scripts | Zero extra test framework dependencies; fast deterministic offline suite (`npm test` runs in ~450ms). | Doesn't yet include live end-to-end LLM faithfulness tests. |

---

## 2. Real Problems I Faced & Solved

1. **Peer dependency conflict (`chromadb` vs. `openai@7.8.0`):** `chromadb@1.10.x` optionally expects `openai@^3 || ^4`, causing `npm install` to fail with `ERESOLVE`. Solved cleanly because `chromaStore.js` computes embeddings externally via `embeddingService.js` and passes raw vectors directly.
2. **Missing transitive peer (`@langchain/core`) & undeclared imports (`ioredis`, `bullmq`):** `--legacy-peer-deps` skipped `@langchain/core`, and `llm/` imported `ioredis`/`bullmq` without declaring them in `package.json`. Fixed deterministically by declaring all three explicitly.
3. **Groq model retirement & key/env mismatch:** `llama-3.3-70b-versatile` was retired on free tier, root `.env` vs. `llm/.env` wasn't loaded when starting `llm/`, and a typo (`gpt-oss-20` vs. `gpt-oss-20b`) caused `404 model_not_found`.
4. **Startup hang before `app.listen(3001)`:** `start()` awaited Redis, MongoDB, BullMQ, and `runColdStartBootstrap()` before binding the port. Isolated by running with `COLD_BOOT_ON_START=false GROQ_DISPATCH_MODE=direct QUEUE_MODE=direct` for local dev.
5. **Langfuse Cloud v4 broke the v3 SDK (`410 LANGFUSE_V3_API_REMOVED`):** Langfuse Cloud shut down `POST /api/public/ingestion`. Replaced it with direct **OpenTelemetry (`OTLP/JSON`)** export to `POST /api/public/otel/v1/traces` with Basic Auth.
6. **Langfuse UI `.env` snippet quirk:** The UI preview box displayed the **Project ID** (`cmxx...`) instead of the real **Public Key** (`pk-lf-...`). Fixed by copying the real key from the API Keys table.

---

## 3. What AI Coding Couldn't Solve (Where Human Engineering Mattered)

- **Architectural restraint (Node.js vs. Python):** AI initially proposed spinning up a separate Python/FastAPI service just to match the JD keywords. As the engineer, I caught that mixing runtimes conflicted with my resume and added unnecessary complexity for zero ML benefit.
- **Real-world API & UI quirks:** AI coding couldn't know that Langfuse Cloud's `.env` preview box had a bug showing the project ID, or that Groq retired `llama-3.3-70b-versatile` on free tier — that required reading live errors, screenshots, and logs.
- **Privacy & safety boundaries:** Deciding *not* to send raw employee prompts/PII to Langfuse, *not* to let the LLM invent employee risk scores, and enforcing `confirmed: true` before mutating Google Calendar are **product/engineering judgment calls**, not code-generation problems.
- **Debugging async race conditions & silent failures:** Tracing why `Langfuse` wasn't showing traces required adding explicit initialization/flush diagnostics and inspecting the actual `410` HTTP body.

---

## 4. Future Extensions

1. **Persistent ChromaDB in Docker Compose** with a one-command ingestion script for Slack, Fireflies, and BambooHR snapshots.
2. **React UI Integration (`Chatbot.jsx`):** Render RAG source citations, tool execution traces, token cost, and a **Confirm / Cancel** button for proposed Google Calendar meetings.
3. **Expanded Evaluation Pipeline:** Grow `goldenDataset.json` to 30–50 realistic HR cases and measure live ChromaDB **Precision@K / Recall@K** and **faithfulness** against retrieved context.
4. **Atlas Vector Search Evaluation:** Benchmark MongoDB Atlas Vector Search vs. ChromaDB at higher document counts to consolidate infrastructure in production.
5. **Rate Limiting & RBAC:** Enforce per-user/per-org permissions so managers only query their own direct reports' data.

---

## 5. AI Observability Questions & Answers

- **Why do we need observability in an LLM app?**
  Without it, an LLM app is a black box — you can't tell whether slowness comes from retrieval or the model, how much each query costs, or when a prompt/model change silently degrades quality.
- **What is the difference between logging and OpenTelemetry tracing?**
  Logging writes flat text lines; **tracing** tracks a structured request span (`traceId`, `spanId`, duration, `gen_ai.*` attributes, status) so you can inspect latency breakdown and failures across steps.
- **How do you balance observability with employee privacy?**
  Export aggregate metrics only (`tokens`, `cost`, `latency`, `model`, `status`, sanitized tool names) — never raw prompts, emails, or HR transcripts.
- **How would you catch a regression after changing `GROQ_MODEL`?**
  Compare `npm run eval` output (intent accuracy, risk checks, retrieval precision/recall) and Langfuse metrics (p95 latency, average `total_tokens`, cost per request, error rate) before and after the change.

---

## 6. "Why Do We Still Need Software Engineers When AI Can Write Code?"

> "Writing syntax is the cheapest part of software engineering. AI can generate a working function in seconds, **but it cannot own the trade-offs, verify reality, or be accountable when it breaks in production.**
>
> Engineers are still essential for:
> 1. **Architecture & restraint:** Knowing *what not to build* (like keeping Sahay in Node.js instead of adding an unnecessary Python service).
> 2. **Verification & debugging:** Reading real runtime errors (`410` API deprecations, race conditions, peer dependency conflicts) instead of trusting generated code blindly.
> 3. **Safety, privacy & business rules:** Ensuring deterministic logic handles critical decisions (risk scores, human confirmation before calendar writes, PII redaction) so probabilistic models can't cause real damage.
> 4. **Delivering measurable outcomes:** Connecting systems, evals, and observability so software actually works reliably for the business."
