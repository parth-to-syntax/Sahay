# SAHAY - HR Intelligence Platform

SAHAY is an advanced HR Intelligence Platform designed to provide proactive workforce management through AI-driven insights. It aggregates data from multiple sources (like BambooHR, Slack, and meeting transcripts via Fireflies) to generate real-time sentiment analysis, meeting summaries, and risk alerts for employees.

## 🚀 Features
- **Centralized Dashboard**: At-a-glance workforce overview, including total employees, recent meetings, and at-risk personnel.
- **AI-Powered Insights**: Uses Groq LLMs to analyze communication channels and transcripts for sentiment and health scoring.
- **Seamless Integrations**: 
  - **BambooHR**: Syncs employee registry and details.
  - **Slack**: Ingests team communication to assess mood and engagement.
  - **Fireflies**: Retrieves and summarizes meeting transcripts.
- **Background Processing**: Uses AWS SQS and Lambda to handle heavy data ingestion and LLM pipelines asynchronously without blocking the UI.
- **Actionable Alerts**: Automatically categorizes employee flight risk (Low, Medium, High, Critical) based on their sentiment and activity.

## 🏗️ System Architecture

The application is split into a modern React frontend and a scalable Serverless backend, utilizing event-driven microservices.

```mermaid
graph TD
    %% Frontend Side
    subgraph Frontend [Frontend - UI & UX]
        React[React Vite App]
        Tailwind[Tailwind CSS & Framer]
        Router[React Router DOM]
        React -.-> Tailwind
        React -.-> Router
    end

    %% External Services
    subgraph External [Third-Party Integrations]
        BambooHR[BambooHR API]
        Slack[Slack API]
        Fireflies[Fireflies API]
    end

    %% Backend API Gateway
    subgraph APIGateway [AWS API Gateway]
        HTTPAPI[HTTP API]
    end

    %% Backend Serverless Functions
    subgraph Backend [Serverless Backend]
        BackendAPI[Backend API Lambda]
        LLMAPI[LLM API Lambda]
    end

    %% Queues for Async Processing
    subgraph Queues [AWS SQS Queues]
        IngestQueue[Pipeline Ingestion Queue]
        AnalysisQueue[Pipeline Analysis Queue]
    end

    %% Workers
    subgraph Workers [Async Worker Lambdas]
        IngestWorker[Ingestion Worker Lambda]
        AnalyzeWorker[Analysis Worker Lambda]
    end

    %% AI & Database
    subgraph DataAI [Data & AI Layer]
        MongoDB[(MongoDB)]
        GroqLLM[Groq API / LLM]
    end

    %% Connections
    Frontend -- HTTP Requests --> HTTPAPI
    HTTPAPI -- Proxy --> BackendAPI
    HTTPAPI -- /llm Proxy --> LLMAPI

    BackendAPI -- Read/Write --> MongoDB
    BackendAPI -- Enqueue --> IngestQueue
    BackendAPI -- Fetch Data --> External

    LLMAPI -- Prompt --> GroqLLM

    IngestQueue -- Trigger --> IngestWorker
    IngestWorker -- Enqueue --> AnalysisQueue
    IngestWorker -- Fetch Sync --> External
    IngestWorker -- Store Raw Data --> MongoDB

    AnalysisQueue -- Trigger --> AnalyzeWorker
    AnalyzeWorker -- Process/Sentiment --> GroqLLM
    AnalyzeWorker -- Update Insights --> MongoDB
    
    classDef frontend fill:#3b82f6,stroke:#2563eb,stroke-width:2px,color:#fff;
    classDef aws fill:#f59e0b,stroke:#d97706,stroke-width:2px,color:#fff;
    classDef lambda fill:#f97316,stroke:#ea580c,stroke-width:2px,color:#fff;
    classDef db fill:#10b981,stroke:#059669,stroke-width:2px,color:#fff;
    classDef external fill:#6366f1,stroke:#4f46e5,stroke-width:2px,color:#fff;
    classDef ai fill:#8b5cf6,stroke:#7c3aed,stroke-width:2px,color:#fff;

    class React,Tailwind,Router frontend;
    class HTTPAPI,IngestQueue,AnalysisQueue aws;
    class BackendAPI,LLMAPI,IngestWorker,AnalyzeWorker lambda;
    class MongoDB db;
    class BambooHR,Slack,Fireflies external;
    class GroqLLM ai;
```

### Frontend
- **Framework**: React (built with Vite)
- **Styling**: Tailwind CSS, Lucide React (Icons), Framer Motion (Animations)
- **Routing**: React Router DOM

### Backend
- **Architecture**: Serverless Framework (AWS Lambda, API Gateway)
- **Database**: MongoDB
- **Asynchronous Tasks**: AWS SQS (for handling BambooHR syncs, Slack ingestion, and LLM processing queues)
- **AI/LLM**: Groq API + In-Process ONNX (`@xenova/transformers`)

## 🔄 End-to-End Workflow

SAHAY separates low-latency API requests from heavy ingestion, PII scrubbing, RAG indexing, and LLM analysis using a two-stage SQS pipeline:

```mermaid
sequenceDiagram
    autonumber
    participant Client as React Frontend / Webhook
    participant API as API Gateway + llmApi Lambda
    participant Q1 as SQS: pipeline-ingestion-queue
    participant Ingest as ingestionWorker Lambda
    participant RAG as PII Scrubber + Chunk/Embed (document_chunks)
    participant Q2 as SQS: pipeline-analysis-queue
    participant Analyze as analysisWorker Lambda
    participant AI as ONNX DistilBERT + Groq LLM + scoringEngine
    participant Store as MongoDB + Redis Cache

    Client->>API: POST /llm/pipeline/run or /webhooks/slack
    API->>Q1: SendMessageCommand (returns 202 Accepted)
    Q1->>Ingest: Trigger ingestionWorkerHandler
    Ingest->>Ingest: Fetch deltas (BambooHR, Slack, Meet) + normalizeUnifiedSchema
    Ingest->>RAG: scrubPiiNlp (regex + bert-base-NER) -> chunkDocument -> embed
    RAG->>Store: Upsert scrubbed chunks + vectors into document_chunks
    Ingest->>Q2: SendMessageCommand (unified payload)
    Q2->>Analyze: Trigger analysisWorkerHandler (BatchSize 1, MaxConc 5)
    Analyze->>AI: Promise.all(Sentiment, RetentionRisk, Summarizer) + Brief
    AI->>AI: applyExitIntentGuardrails + scoringEngine (EMA + Logit + Health)
    Analyze->>Store: Save versioned employee_profiles, history, alerts + warm cache

    Note over Client,Store: Grounded RAG Chat & Dashboard Reads
    Client->>API: POST /llm/chat/query
    API->>Store: intentExtractorService -> queryProfiles + metadata-filtered Top-K chunks
    Store-->>API: Filtered profiles + scrubbed DocumentChunks
    API->>AI: Grounded Groq prompt (JSON mode)
    AI-->>Client: Grounded answer + transcriptCards
```

### Workflow Stages
1. **Trigger & Decoupling (`llmApi` → `pipeline-ingestion-queue`):** Requests (`POST /pipeline/run`, `POST /webhooks/slack`, `POST /briefs/upcoming`) enqueue an SQS message and return `202 Accepted` within API Gateway's 30s limit.
2. **Delta Ingestion & RAG Indexing (`ingestionWorker`):** Fetches incremental source deltas using `ingestion_cursors`, normalizes into a unified employee payload, scrubs PII via regex + `Xenova/bert-base-NER` (`piiScrubber.js`), chunks on sentence boundaries (`chunkingService.js`), embeds via OpenAI `text-embedding-3-small` (or local `Xenova/all-MiniLM-L6-v2` fallback), and upserts into `document_chunks`.
3. **Hybrid AI + Deterministic Scoring (`analysisWorker`):** Runs local ONNX classifiers (`distilbert-sst-2`, `distilbert-mnli`) and rate-limited Groq `llama-3.3-70b-versatile` calls (`groqDispatcher.js`), enforces `applyExitIntentGuardrails()`, computes deterministic EMA sentiment, logit risk, and weighted Health Score (`scoringEngine.js`), and persists versioned profiles, history, and alerts while warming Redis/memory caches.
4. **Metadata-Filtered RAG Chat (`POST /chat/query`):** `intentExtractorService` extracts structured Mongo filters, `retrievalService.js` pre-filters `document_chunks` by `orgId` / `employeeEmail` / `sourceSystem` before cosine ranking Top-K (`5`), and Groq generates a grounded JSON response.

## 🗄️ Database Design

SAHAY uses MongoDB Atlas with two complementary collection groups: multi-tenant canonical ingestion/RAG collections (`backend/src/db/models/*`, partitioned by `orgId`) and versioned AI orchestrator/chat collections (`llm/server/services/storage/stores.js`).

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ EMPLOYEES : "has"
    ORGANIZATIONS ||--o{ DOCUMENTS : "owns"
    ORGANIZATIONS ||--o{ INGESTION_CURSORS : "tracks"

    EMPLOYEES ||--o{ EXTERNAL_IDENTITIES : "linked_via"
    EMPLOYEES ||--o{ DOCUMENT_PARTICIPANTS : "participates"
    EMPLOYEES ||--o{ MEMORY_EVENTS : "logs"
    EMPLOYEES ||--o{ CALENDAR_METRICS_DAILY : "aggregates"
    EMPLOYEES ||--o{ EMPLOYEE_PROFILES : "analyzed_as"

    DOCUMENTS ||--o{ DOCUMENT_CHUNKS : "chunked_into"
    DOCUMENTS ||--o{ DOCUMENT_PARTICIPANTS : "links"
    DOCUMENTS ||--o{ MEMORY_EVENTS : "sources"

    MEETINGS ||--o{ MEETING_TRANSCRIPT_TURNS : "contains"
    EMPLOYEE_PROFILES ||--o{ SENTIMENT_RISK_HISTORY : "tracks"
    EMPLOYEE_PROFILES ||--o{ ALERTS : "triggers"
    CHAT_SESSIONS ||--o{ CHAT_MESSAGES : "stores"

    ORGANIZATIONS {
        string orgId PK
        string name
    }
    EMPLOYEES {
        string orgId
        string employeeId PK
        string workEmail UK
        string fullName
        string status
    }
    EXTERNAL_IDENTITIES {
        string orgId
        string employeeId FK
        string sourceSystem
        string externalUserId UK
        string matchMethod
    }
    DOCUMENTS {
        ObjectId _id PK
        string orgId
        string documentType
        string sourceSystem
        string externalId UK
        string contentHash
    }
    DOCUMENT_CHUNKS {
        ObjectId _id PK
        string orgId
        ObjectId documentId FK
        string employeeId
        string employeeEmail
        string sourceSystem
        int chunkIndex
        string text
        float[] embedding
    }
    MEETINGS {
        string orgId
        string meetingId PK
        string employeeEmail
        date meetingAt
        boolean hrInvolved
    }
    MEETING_TRANSCRIPT_TURNS {
        string orgId
        string meetingId FK
        int turnIndex
        string speaker
        string text
    }
    MEMORY_EVENTS {
        string orgId
        string employeeId FK
        ObjectId sourceDocumentId FK
        string eventType
        float confidence
    }
    CALENDAR_METRICS_DAILY {
        string orgId
        string employeeId FK
        date day
        int meetingCount
        int afterHoursMeetingCount
    }
    INGESTION_CURSORS {
        string orgId
        string sourceSystem
        string jobName
        string lastCursor
        string lastHash
    }
    EMPLOYEE_PROFILES {
        string employeeEmail FK
        int version
        object analysis_health
        object analysis_sentiment
        object analysis_retentionRisk
        object analysis_brief
    }
    CHAT_SESSIONS {
        string sessionId PK
        string status
        string title
        date lastMessageAt
    }
    CHAT_MESSAGES {
        string sessionId FK
        int messageIndex
        string role
        string content
    }
```

- **Additional HRMS & Compliance Collections:** 7 normalized HRMS snapshot collections (`hrms_identity_snapshots`, `hrms_employment_snapshots`, `hrms_compensation_snapshots`, `hrms_performance_snapshots`, `hrms_attendance_leave_snapshots`, `hrms_tenure_mobility_snapshots`, `hrms_offboarding_snapshots`), `survey_responses`, and `audit_logs`—all indexed by `(orgId, employeeId)`.

## 🧮 Scoring Engine & Formulas

Implemented in `llm/server/services/analysis/scoringEngine.js` (`hybrid-v1`) with hard exit-intent guardrails in `llm/server/queues/pipelineQueue.js`. Every component score is clamped to `[0, 100]`:

1. **EMA-Smoothed Sentiment (`computeSmoothedSentiment`)**
   $$\text{Sentiment}_{\text{smoothed}} = \text{round}\big(0.7 \times \text{Sentiment}_{\text{raw}} + 0.3 \times \text{Sentiment}_{\text{prev}}\big)$$
   *(Uses `Sentiment_raw` directly on first run; dampens single-day spikes via Exponential Moving Average.)*

2. **Engagement Index (`computeEngagementIndex`)**
   $$\text{Engagement} = \text{round}\!\left(\sigma\!\left(\frac{\text{slackMessages}}{25} + \frac{\text{meetingTurns}}{12} - 2\right) \times 100\right), \quad \sigma(x) = \frac{1}{1 + e^{-x}}$$

3. **HRMS Stability Index (`computeHrmsIndex`)**
   $$\text{HRMS} = \text{clamp}_{0,100}\big(\text{performanceScore} - \min(35,\; \text{leaveDays} \times 2.5)\big)$$
   *(Defaults `performanceScore` to `70` if missing.)*

4. **Hybrid Retention Risk Score (`computeRiskLogitAndScore` + 60/40 Blend)**
   $$\text{logit} = 1.35\,c_{\text{critical}} + 0.85\,c_{\text{high}} + 0.40\,c_{\text{medium}} + 0.10\,c_{\text{low}} - 2.1$$
   $$\text{Risk}_{\text{final}} = \text{round}\big(0.6 \times \text{round}(\sigma(\text{logit}) \times 100) + 0.4 \times \text{Risk}_{\text{LLM}}\big)$$
   - **Risk Levels:** `0–25` `low` | `26–50` `medium` | `51–75` `high` | `76–100` `critical`
   - **Exit-Intent Guardrail (`applyExitIntentGuardrails`):** Regex match on phrases like `"want to leave"`, `"quit"`, `"resign"`, `"job search"`, or `"linkedin"` forces `Risk >= 76` (`critical`) and caps `Sentiment <= 35` (`trend = "down"`).

5. **Weighted Overall Health Score (`computeHealthScore`)**
   $$\text{Health} = \text{round}\big(0.30\,\text{Sentiment}_{\text{smoothed}} + 0.40\,(100 - \text{Risk}_{\text{final}}) + 0.20\,\text{Engagement} + 0.10\,\text{HRMS}\big)$$
   - **Health Bands:** `0–40` `critical` | `41–60` `monitor` | `61–80` `healthy` | `81–100` `thriving`

6. **Profile Confidence Score (`computeConfidence`, `0.0–1.0`)**
   $$\text{Confidence} = \text{clamp}_{0,1}\big(1.0 - 0.20\,\mathbb{I}_{\text{sentFallback}} - 0.25\,\mathbb{I}_{\text{riskFallback}} - 0.20\,\mathbb{I}_{\text{sentInvalid}} - 0.20\,\mathbb{I}_{\text{riskInvalid}}\big)$$

## 🛠️ Getting Started

### Prerequisites
- Node.js (v18+)
- AWS CLI (configured for Serverless deployment)
- MongoDB Cluster
- API Keys for Groq, Slack, BambooHR, Google (optional)

### Local Development

1. **Clone the repository**
   ```bash
   git clone https://github.com/parth-to-syntax/Sahay.git
   cd Sahay
   ```

2. **Frontend Setup**
   ```bash
   cd frontend
   npm install
   # Create a .env file based on .env.example
   npm run dev
   ```
   The frontend will run at `http://localhost:5173`.

3. **Backend Setup**
   ```bash
   # From the root directory
   npm install
   # Configure your .env file with MongoDB URI, AWS credentials, and API keys
   serverless offline start
   ```

## 📦 Deployment

The backend is configured to be deployed on AWS using the Serverless Framework.

```bash
serverless deploy
```

The frontend can be deployed on any static hosting provider like Vercel, Netlify, or AWS S3 + CloudFront.

## 📄 License
MIT License
