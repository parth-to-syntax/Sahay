/**
 * NLP + Deterministic PII Scrubber Service
 *
 * Masks sensitive personal, contact, credential, and compensation data before
 * text is chunked, embedded, persisted to RAG stores, or sent to external LLMs.
 *
 * Combines:
 * 1. Fast deterministic regex rules (emails, phones, SSNs, tokens, compensation).
 * 2. Optional in-process ONNX NER (`Xenova/bert-base-NER`) via `@xenova/transformers`
 *    to detect unstructured PER / LOC / ORG entities.
 */

let nerPipelinePromise = null;

const EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const SSN_RE = /\b\d{3}-\d{2}-\d{4}\b/g;
const SECRET_TOKEN_RE = /\b(?:xox[baprs]-[A-Za-z0-9-]+|gsk_[A-Za-z0-9]{16,}|sk-(?:proj-)?[A-Za-z0-9_-]{16,})\b/g;
const PHONE_RE = /(?<!\d)(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]?\d{3}[\s.-]?\d{4}(?!\d)/g;
const COMP_RE = /(?:[$₹€£]\s?\d[\d,]*(?:\.\d+)?(?:\s?[kKmM])?|\b\d+(?:\.\d+)?\s?(?:LPA|lpa|CTC|ctc)\b)/g;

const NER_TAG_MAP = {
  PER: "[PERSON]",
  LOC: "[LOCATION]",
  ORG: "[ORG]",
};

async function getNerPipeline() {
  if (nerPipelinePromise) {
    return nerPipelinePromise;
  }

  nerPipelinePromise = (async () => {
    try {
      const { pipeline, env } = await import("@xenova/transformers");
      if (process.env.AWS_LAMBDA_FUNCTION_NAME) {
        env.cacheDir = "/tmp/transformers-cache";
      }

      const ner = await pipeline("token-classification", "Xenova/bert-base-NER", {
        quantized: true,
      });
      return ner;
    } catch (error) {
      console.warn("[piiScrubber] NER pipeline unavailable, using regex fallback:", error?.message);
      return null;
    }
  })();

  return nerPipelinePromise;
}

function replaceWithCount(text, regex, replacement) {
  let count = 0;
  const next = text.replace(regex, () => {
    count += 1;
    return replacement;
  });
  return { text: next, count };
}

/**
 * Deterministic regex PII scrubbing pass.
 */
export function scrubPiiRegex(inputText, options = {}) {
  const original = String(inputText || "");
  if (!original.trim()) {
    return {
      text: original,
      redactions: { emails: 0, phones: 0, ssns: 0, tokens: 0, compensation: 0, nerEntities: 0 },
      redactedCount: 0,
      engine: "regex",
    };
  }

  let current = original;
  const redactions = { emails: 0, phones: 0, ssns: 0, tokens: 0, compensation: 0, nerEntities: 0 };

  const emailPass = replaceWithCount(current, EMAIL_RE, "[EMAIL]");
  current = emailPass.text;
  redactions.emails = emailPass.count;

  const ssnPass = replaceWithCount(current, SSN_RE, "[SSN]");
  current = ssnPass.text;
  redactions.ssns = ssnPass.count;

  const tokenPass = replaceWithCount(current, SECRET_TOKEN_RE, "[SECRET]");
  current = tokenPass.text;
  redactions.tokens = tokenPass.count;

  const phonePass = replaceWithCount(current, PHONE_RE, "[PHONE]");
  current = phonePass.text;
  redactions.phones = phonePass.count;

  if (options.scrubCompensation !== false) {
    const compPass = replaceWithCount(current, COMP_RE, "[COMPENSATION]");
    current = compPass.text;
    redactions.compensation = compPass.count;
  }

  const redactedCount =
    redactions.emails + redactions.ssns + redactions.tokens + redactions.phones + redactions.compensation;

  return {
    text: current,
    redactions,
    redactedCount,
    engine: "regex",
  };
}

function mergeNerEntities(tokens = [], minScore = 0.75) {
  const groups = [];
  let current = null;

  for (const tok of tokens) {
    const entityTag = String(tok?.entity || "");
    const score = Number(tok?.score || 0);
    const word = String(tok?.word || "");
    if (!entityTag || entityTag === "O" || score < minScore) {
      if (current) {
        groups.push(current);
        current = null;
      }
      continue;
    }

    const [prefix, label] = entityTag.includes("-") ? entityTag.split("-") : ["B", entityTag];
    if (!NER_TAG_MAP[label]) {
      if (current) {
        groups.push(current);
        current = null;
      }
      continue;
    }

    const isSubword = word.startsWith("##");
    const cleanPiece = isSubword ? word.slice(2) : word;
    const continues =
      current &&
      current.label === label &&
      (prefix === "I" || isSubword || tok.index === current.lastIndex + 1);

    if (continues) {
      current.text = isSubword ? `${current.text}${cleanPiece}` : `${current.text} ${cleanPiece}`;
      current.lastIndex = tok.index;
      current.score = Math.min(current.score, score);
    } else {
      if (current) groups.push(current);
      current = {
        label,
        text: cleanPiece,
        lastIndex: tok.index,
        score,
      };
    }
  }

  if (current) groups.push(current);
  return groups.filter((g) => g.text.trim().length >= 2);
}

/**
 * NLP-backed PII scrubbing pass (regex + Xenova/bert-base-NER).
 */
export async function scrubPiiNlp(inputText, options = {}) {
  const regexResult = scrubPiiRegex(inputText, options);
  if (!regexResult.text.trim() || options.useNer === false) {
    return regexResult;
  }

  const allowSet = new Set(
    (Array.isArray(options.preserveEntities) ? options.preserveEntities : [])
      .map((item) => String(item || "").trim().toLowerCase())
      .filter(Boolean)
  );
  const allowedLabels = new Set(
    Array.isArray(options.nerLabels) ? options.nerLabels : ["PER", "LOC", "ORG"]
  );
  const minScore = Number.isFinite(Number(options.minNerScore)) ? Number(options.minNerScore) : 0.78;

  try {
    const ner = await getNerPipeline();
    if (!ner) {
      return regexResult;
    }

    // bert-base-NER max sequence length is 512 tokens; process in safe ~1200-char windows
    const windowSize = 1200;
    let scrubbed = regexResult.text;
    let nerCount = 0;

    for (let offset = 0; offset < scrubbed.length; offset += windowSize) {
      const slice = scrubbed.slice(offset, offset + windowSize);
      const rawTokens = await ner(slice, { ignore_labels: ["O"] });
      const entities = mergeNerEntities(rawTokens, minScore);

      // Replace longest entities first to avoid partial sub-string collisions
      entities.sort((a, b) => b.text.length - a.text.length);
      for (const ent of entities) {
        if (!allowedLabels.has(ent.label)) continue;
        const normalized = ent.text.trim().toLowerCase();
        if (allowSet.has(normalized)) continue;
        if (normalized.startsWith("[") || normalized.endsWith("]")) continue;

        const escaped = ent.text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const entityRegex = new RegExp(`\\b${escaped}\\b`, "g");
        const replacement = NER_TAG_MAP[ent.label];
        const pass = replaceWithCount(scrubbed, entityRegex, replacement);
        scrubbed = pass.text;
        nerCount += pass.count;
      }
    }

    const redactions = { ...regexResult.redactions, nerEntities: nerCount };
    return {
      text: scrubbed,
      redactions,
      redactedCount: regexResult.redactedCount + nerCount,
      engine: "regex+bert-base-NER",
    };
  } catch (error) {
    console.warn("[piiScrubber] NER pass failed, keeping regex result:", error?.message);
    return regexResult;
  }
}
