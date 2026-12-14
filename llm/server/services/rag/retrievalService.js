import { queryDocumentChunks } from "../storage/stores.js";
import { generateEmbedding } from "../embeddings/embeddingService.js";

// Mathematically compute cosine similarity between two vectors
export function cosineSimilarity(vecA, vecB) {
  if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

function buildMetadataMatchFilter(filters = {}) {
  const matchFilter = {};

  if (filters.orgId) matchFilter.orgId = String(filters.orgId);
  if (filters.documentId) matchFilter.documentId = String(filters.documentId);
  if (filters.sourceSystem) matchFilter.sourceSystem = String(filters.sourceSystem).toLowerCase();
  if (filters.documentType) matchFilter.documentType = String(filters.documentType).toLowerCase();

  if (Array.isArray(filters.employeeEmails) && filters.employeeEmails.length > 0) {
    matchFilter.employeeEmail = {
      $in: filters.employeeEmails.map((email) => String(email).trim().toLowerCase()).filter(Boolean),
    };
  } else if (filters.employeeEmail) {
    matchFilter.employeeEmail = String(filters.employeeEmail).trim().toLowerCase();
  }

  if (Array.isArray(filters.employeeIds) && filters.employeeIds.length > 0) {
    matchFilter.employeeId = {
      $in: filters.employeeIds.map((id) => String(id).trim()).filter(Boolean),
    };
  } else if (filters.employeeId) {
    matchFilter.employeeId = String(filters.employeeId).trim();
  }

  if (filters.excludeSensitive) {
    matchFilter.sensitivity = { $ne: "sensitive" };
  } else if (filters.sensitivity) {
    matchFilter.sensitivity = String(filters.sensitivity).toLowerCase();
  }

  // Ensure we only pull chunks that actually have an embedding
  matchFilter.embedding = { $exists: true, $type: "array", $not: { $size: 0 } };
  return matchFilter;
}

export async function searchSimilarChunks(query, filters = {}, options = {}) {
  const topK = Math.max(1, Number.parseInt(String(options.topK || process.env.VECTOR_TOP_K || 5), 10) || 5);
  const minScore =
    options.minScore !== undefined
      ? Number(options.minScore)
      : Number(process.env.VECTOR_MIN_SCORE || 0.2);

  // 1. Generate query embedding (OpenAI or local ONNX fallback)
  const queryVector = await generateEmbedding(query);
  if (!queryVector || queryVector.length === 0) {
    console.warn("[retrievalService] No query vector generated. Falling back to empty.");
    return [];
  }

  // 2. Metadata pre-filtering
  const matchFilter = buildMetadataMatchFilter(filters);

  // 3. Retrieve filtered candidates (MongoDB or in-memory store)
  const candidates = await queryDocumentChunks(matchFilter);
  if (!candidates || candidates.length === 0) {
    return [];
  }

  // 4. Calculate Cosine Similarity, apply threshold & rank
  const scored = candidates
    .map((chunk) => {
      const score = cosineSimilarity(queryVector, chunk.embedding);
      const { embedding: _dropEmbedding, ...rest } = chunk;
      return {
        ...rest,
        score,
      };
    })
    .filter((item) => Number.isFinite(item.score) && item.score >= minScore);

  scored.sort((a, b) => b.score - a.score);

  // 5. Return Top-K
  return scored.slice(0, topK);
}

export { buildMetadataMatchFilter };
