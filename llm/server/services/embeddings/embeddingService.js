import OpenAI from "openai";

let openaiClient = null;
let localEmbedderPromise = null;

function getOpenAI() {
  if (!process.env.OPENAI_API_KEY) {
    return null;
  }
  if (String(process.env.EMBEDDING_PROVIDER || "").trim().toLowerCase() === "local") {
    return null;
  }
  if (!openaiClient) {
    openaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return openaiClient;
}

async function getLocalEmbedder() {
  if (localEmbedderPromise) {
    return localEmbedderPromise;
  }

  localEmbedderPromise = (async () => {
    try {
      const { pipeline, env } = await import("@xenova/transformers");
      if (process.env.AWS_LAMBDA_FUNCTION_NAME) {
        env.cacheDir = "/tmp/transformers-cache";
      }

      const modelId = process.env.LOCAL_EMBEDDING_MODEL || "Xenova/all-MiniLM-L6-v2";
      const extractor = await pipeline("feature-extraction", modelId, { quantized: true });
      return extractor;
    } catch (error) {
      console.warn("[embeddingService] Local ONNX embedder failed:", error?.message);
      return null;
    }
  })();

  return localEmbedderPromise;
}

async function generateLocalEmbedding(text) {
  const extractor = await getLocalEmbedder();
  if (!extractor) {
    return null;
  }
  const output = await extractor(text.trim(), { pooling: "mean", normalize: true });
  return Array.from(output.data || []);
}

export async function generateEmbedding(text) {
  if (!text || typeof text !== "string" || text.trim() === "") {
    return null;
  }

  const client = getOpenAI();
  if (client) {
    try {
      const model = process.env.EMBEDDING_MODEL || "text-embedding-3-small";
      const response = await client.embeddings.create({
        model,
        input: text.trim(),
        encoding_format: "float",
      });
      return response.data[0].embedding;
    } catch (error) {
      console.warn("[embeddingService] OpenAI embedding failed, falling back to local ONNX:", error?.message);
    }
  }

  try {
    return await generateLocalEmbedding(text);
  } catch (error) {
    console.error("[embeddingService] Local embedding error:", error?.message);
    return null;
  }
}

export async function generateEmbeddings(texts) {
  if (!Array.isArray(texts) || texts.length === 0) {
    return [];
  }

  const validTexts = texts.map((t) => String(t || "").trim()).filter((t) => t.length > 0);
  if (validTexts.length === 0) {
    return [];
  }

  const client = getOpenAI();
  if (client) {
    try {
      const model = process.env.EMBEDDING_MODEL || "text-embedding-3-small";
      const response = await client.embeddings.create({
        model,
        input: validTexts,
        encoding_format: "float",
      });
      return response.data.map((d) => d.embedding);
    } catch (error) {
      console.warn("[embeddingService] OpenAI batch embedding failed, falling back to local ONNX:", error?.message);
    }
  }

  try {
    const vectors = [];
    for (const text of validTexts) {
      const vec = await generateLocalEmbedding(text);
      if (vec) vectors.push(vec);
    }
    return vectors;
  } catch (error) {
    console.error("[embeddingService] Local batch embedding error:", error?.message);
    return [];
  }
}

export function getEmbeddingProviderInfo() {
  const usesOpenAi = Boolean(getOpenAI());
  return {
    provider: usesOpenAi ? "openai" : "local-onnx",
    model: usesOpenAi
      ? process.env.EMBEDDING_MODEL || "text-embedding-3-small"
      : process.env.LOCAL_EMBEDDING_MODEL || "Xenova/all-MiniLM-L6-v2",
  };
}
