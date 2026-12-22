import { generateEmbedding, generateEmbeddings } from "../embeddings/embeddingService.js";
import { chunkDocument } from "../chunking/chunkingService.js";
import { searchSimilarChunks } from "./retrievalService.js";

const DEFAULT_COLLECTION = process.env.CHROMA_COLLECTION_NAME || "sahay_hr_chunks";
let cachedCollection = null;

/**
 * Translate typed filter options into a ChromaDB `where` clause.
 */
export function buildChromaWhereFilter(filters = {}) {
  const conditions = [];

  if (filters.orgId) conditions.push({ orgId: String(filters.orgId) });
  if (filters.sourceSystem) conditions.push({ sourceSystem: String(filters.sourceSystem).toLowerCase() });
  if (filters.documentType) conditions.push({ documentType: String(filters.documentType).toLowerCase() });
  if (filters.employeeId) conditions.push({ employeeId: String(filters.employeeId) });
  if (filters.employeeEmail) {
    conditions.push({ employeeEmail: String(filters.employeeEmail).trim().toLowerCase() });
  }
  if (filters.excludeSensitive !== false) {
    conditions.push({ sensitivity: { $ne: "sensitive" } });
  }

  if (conditions.length === 0) return undefined;
  if (conditions.length === 1) return conditions[0];
  return { $and: conditions };
}

async function getChromaCollection() {
  if (cachedCollection) return cachedCollection;

  const chromaUrl = process.env.CHROMA_URL || "http://localhost:8000";
  const { ChromaClient } = await import("chromadb");
  const client = new ChromaClient({ path: chromaUrl });
  cachedCollection = await client.getOrCreateCollection({
    name: DEFAULT_COLLECTION,
    metadata: { "hnsw:space": "cosine" },
  });
  return cachedCollection;
}

/**
 * Chunk, embed (reusing existing embeddingService.js), and upsert into ChromaDB.
 */
export async function upsertDocumentsToChroma(documents = [], options = {}) {
  const start = performance.now();
  const maxWords = Number(options.maxWords || 180);
  const allChunks = [];

  for (const doc of documents) {
    const chunks = chunkDocument(doc, { maxWords, overlapPercent: 0.1 });
    allChunks.push(...chunks);
  }

  if (allChunks.length === 0) {
    return { indexedChunks: 0, backend: "chromadb", latencyMs: 0 };
  }

  const embeddings = await generateEmbeddings(allChunks.map((c) => c.text));
  if (!embeddings || embeddings.length !== allChunks.length) {
    throw new Error("Failed to generate embeddings for all chunks.");
  }

  const collection = await getChromaCollection();
  await collection.upsert({
    ids: allChunks.map((c) => `${c.documentId}::chunk_${c.chunkIndex}`),
    documents: allChunks.map((c) => c.text),
    embeddings,
    metadatas: allChunks.map((c) => ({
      orgId: String(c.orgId || "default"),
      documentId: String(c.documentId || "unknown"),
      sourceSystem: String(c.sourceSystem || "other").toLowerCase(),
      documentType: String(c.documentType || "note").toLowerCase(),
      employeeId: c.employeeId ? String(c.employeeId) : "",
      employeeEmail: c.employeeEmail ? String(c.employeeEmail).toLowerCase() : "",
      sensitivity: String(c.sensitivity || "standard").toLowerCase(),
      chunkIndex: Number(c.chunkIndex || 0),
    })),
  });

  return {
    indexedChunks: allChunks.length,
    collection: DEFAULT_COLLECTION,
    backend: "chromadb",
    latencyMs: Number((performance.now() - start).toFixed(2)),
  };
}

/**
 * Query ChromaDB first; automatically fall back to the existing MongoDB cosine
 * retrieval in retrievalService.js if ChromaDB is unavailable.
 */
export async function searchWithChromaOrFallback(query, filters = {}, options = {}) {
  const start = performance.now();
  const topK = Math.max(1, Number(options.topK || process.env.VECTOR_TOP_K || 5));
  const minScore = options.minScore !== undefined ? Number(options.minScore) : Number(process.env.VECTOR_MIN_SCORE || 0.25);

  if (String(process.env.VECTOR_BACKEND || "auto").toLowerCase() !== "mongo") {
    try {
      const queryEmbedding = await generateEmbedding(query);
      if (!queryEmbedding || queryEmbedding.length === 0) {
        return { citations: [], backend: "chromadb", latencyMs: Number((performance.now() - start).toFixed(2)) };
      }

      const collection = await getChromaCollection();
      const where = buildChromaWhereFilter(filters);
      const raw = await collection.query({
        queryEmbeddings: [queryEmbedding],
        nResults: topK,
        where,
        include: ["documents", "metadatas", "distances"],
      });

      const ids = raw?.ids?.[0] || [];
      const docs = raw?.documents?.[0] || [];
      const metas = raw?.metadatas?.[0] || [];
      const distances = raw?.distances?.[0] || [];

      const citations = [];
      for (let i = 0; i < ids.length; i += 1) {
        const score = Number(Math.max(0, Math.min(1, 1 - Number(distances[i] ?? 1))).toFixed(4));
        if (score < minScore) continue;
        const meta = metas[i] || {};
        citations.push({
          chunkId: String(ids[i]),
          documentId: String(meta.documentId || "unknown"),
          sourceSystem: String(meta.sourceSystem || "other"),
          documentType: String(meta.documentType || "note"),
          employeeEmail: meta.employeeEmail || null,
          score,
          excerpt: String(docs[i] || "").slice(0, 320),
        });
      }

      citations.sort((a, b) => b.score - a.score);
      return {
        citations,
        backend: "chromadb",
        latencyMs: Number((performance.now() - start).toFixed(2)),
      };
    } catch (error) {
      console.warn("[chromaStore] ChromaDB unavailable, falling back to MongoDB search:", error?.message);
    }
  }

  const fallbackRows = await searchSimilarChunks(query, filters, { topK, minScore });
  const citations = fallbackRows.map((row) => ({
    chunkId: String(row._id || `${row.documentId}::chunk_${row.chunkIndex ?? 0}`),
    documentId: String(row.documentId || "unknown"),
    sourceSystem: String(row.sourceSystem || "other"),
    documentType: String(row.documentType || "note"),
    employeeEmail: row.employeeEmail || null,
    score: Number(Number(row.score || 0).toFixed(4)),
    excerpt: String(row.text || "").slice(0, 320),
  }));

  return {
    citations,
    backend: "mongo_fallback",
    latencyMs: Number((performance.now() - start).toFixed(2)),
  };
}
