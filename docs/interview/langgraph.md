# LangGraph in Sahay — Simple Walkthrough

**Code:** `llm/server/services/agent/hrAgentGraph.js`, `guardrails.js`, `scoring.js`

---

## 1. What Happens When One Prompt Is Given (Full Flow)

Example prompt: **`"Which employees show burnout or risk of leaving?"`**

1. **Input Guardrail (`guardrails.js`)**
   Checks the prompt *before* anything else runs. If it's empty, too long (`>2000` chars), or looks like a prompt-injection attack (`"ignore previous instructions"`), it stops immediately — **0 LLM tokens spent**.
2. **Node 1 — `classify_intent`**
   Reads the prompt using simple keyword rules (no LLM call) and labels it as one of 4 intents: `retention_risk`, `hr_qa`, `calendar_query`, or `calendar_schedule`.
3. **Node 2 — `gather_evidence`**
   Calls the right tool based on the intent:
   - `retention_risk` / `hr_qa` → searches **ChromaDB** (falls back to MongoDB if Chroma isn't running).
   - `calendar_query` → calls Google Calendar MCP read tool (`list_calendar_events`).
   - `calendar_schedule` → resolves attendee email from `bamboohr_data.json` (asks user if ambiguous), then pauses with `pendingAction` until the user clicks **Allow & Create**.
4. **Node 3 — `analyze_and_score`**
   If `intent === "retention_risk"`, runs pure deterministic JavaScript (`scoring.js`) to compute a `0–100` risk score (`low` / `medium` / `high`). **The LLM never invents risk scores.**
5. **Node 4 — `respond`**
   - If `pendingAction` exists → returns the confirmation prompt (**0 LLM tokens**).
   - If 0 RAG chunks were found → returns `"No relevant information found in your indexed documents for that query."` (**0 LLM tokens**).
   - Otherwise → sends the retrieved evidence to **Groq (`openai/gpt-oss-20b`, `max_tokens: 350`)** with strict grounding instructions.
6. **Output Guardrail (`guardrails.js`)**
   Masks any accidental emails (`[REDACTED_EMAIL]`) or phone numbers (`[REDACTED_PHONE]`) before sending the response to the user.
7. **Telemetry (`telemetryTracker.js`)**
   Returns token count, cost, latency, and tool trace — and exports an **OpenTelemetry (`OTLP/JSON`)** trace to **Langfuse v4** (metrics only, no PII).

---

## 2. Intent Classification (In Simple Language)

Instead of paying an LLM just to guess what the user wants, `classifyIntentRule()` checks simple keywords in under 1ms:

- **`"schedule"`, `"book meeting"`, `"meet with"`, `"1:1 with"`** → `calendar_schedule`
- **`"calendar"`, `"upcoming meeting"`, `"free slot"`** → `calendar_query`
- **`"retention"`, `"leaving"`, `"at risk"`, `"quit"`, `"resign"`** → `retention_risk`
- **Anything else** → `hr_qa`

---

## 3. Guardrails (In Simple Language)

Guardrails are **safety fences** placed *before* and *after* the LLM so the AI can't be tricked or leak data:

- **Input guardrails (before the LLM):** Stop empty prompts, giant prompts (`>2000` chars), and hacking attempts (`"ignore previous instructions"`, `"reveal system prompt"`, `"bypass safety"`, `"delete database"`).
- **Output guardrails (after the LLM):** Hide any accidental emails or phone numbers before showing text to the user.
- **Action guardrail (MCP Calendar):** Never create a real Google Calendar event until the human clicks **Allow & Create** (`confirmed: true`).
- **Grounding guardrail:** If ChromaDB returns 0 chunks, refuse to guess — answer *"No relevant information found"*.

---

## 4. Why LangGraph Works Better Than LangChain Here

- **LangChain** is great for a **straight line** (`prompt → model → parser`).
- **LangGraph** is built for **shared state + branching + pausing**:
  - One request can stop early at the guardrail, another can pause for **human-in-the-loop** calendar approval, another can run deterministic risk scoring, and another can synthesize a RAG answer.
  - Every step is explicit and easy to debug/test (`node:test`), with zero hidden black-box loops.

---

## 5. How Would We Design This in Plain LangChain?

You would have to either:
1. Build **3 separate linear chains** (`ragChain`, `calendarChain`, `riskChain`) and glue them together with a manual `if/else` router in Express, **or**
2. Use a legacy **`AgentExecutor`** where the LLM picks tools in a black-box loop — which costs more tokens, can loop unpredictably, and makes deterministic risk scoring and mandatory **Allow & Create** approval much harder to guarantee.
