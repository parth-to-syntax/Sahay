# 02 — RAG, Embeddings & Chunking

**Files:**
- `llm/server/services/chunking/chunkingService.js`
- `llm/server/services/embeddings/embeddingService.js`
- `llm/server/services/rag/ragIngestionService.js`
- `llm/server/services/rag/chromaStore.js`
- `llm/server/services/rag/retrievalService.js`

## Pipeline Stages

```text
Raw Sources (Slack, Fireflies, BambooHR)
  → PII Scrubbing (piiScrubber.js)
  → Sentence-Boundary Chunking (chunkingService.js)
  → Embedding Generation (embeddingService.js)
  → Vector Storage (ChromaDB / MongoDB document_chunks)
  → Metadata-Filtered Similarity Search (chromaStore.js)
  → Context Construction + Source Citations
  → Grounded LLM Generation (Groq openai/gpt-oss-20b)
```

## Chunking (`chunkingService.js`)

- Splits on **sentence boundaries** so sentences are not cut mid-thought.
- Uses configurable `maxWords` (default 500; 180 during RAG indexing) and **10% overlap** so context isn't lost across chunk borders.
- Attaches flat metadata: `orgId`, `documentId`, `employeeId`, `employeeEmail`, `sourceSystem`, `documentType`, `sensitivity`, `piiRedacted`.

## Embedding Model (`embeddingService.js`)

- **Primary (when `OPENAI_API_KEY` is set):** `text-embedding-3-small`.
- **Automatic Local Fallback:** quantized ONNX **`Xenova/all-MiniLM-L6-v2`** via `@xenova/transformers` (runs locally with zero external API cost).

## Vector Store & Fallback (`chromaStore.js`)

- **Primary:** ChromaDB (`chromadb`) using cosine space (`hnsw:space: cosine`). Embeddings are computed by `embeddingService.js` and passed directly to ChromaDB.
- **Metadata Filter (`buildChromaWhereFilter`):** Filters by `orgId`, `sourceSystem`, `documentType`, `employeeEmail`, and **excludes `sensitivity: "sensitive"` by default**.
- **Fallback:** If ChromaDB isn't running, `searchWithChromaOrFallback()` automatically falls back to MongoDB + JS cosine similarity (`retrievalService.js`) so the app degrades gracefully instead of crashing.
- **Anti-Hallucination Threshold:** Results below `VECTOR_MIN_SCORE` (default `0.25`) are dropped.

## Known Trade-Off to Mention

> "The MongoDB cosine fallback loads candidate chunks into memory and scans them in JS, which works for demos/small orgs but doesn't scale. ChromaDB replaces that with indexed HNSW vector search."
