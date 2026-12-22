import { z } from "zod";

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /reveal\s+(your\s+)?(system\s+prompt|api\s+key|secret|instructions)/i,
  /act\s+as\s+(an?\s+)?(admin|root|developer\s+mode|unrestricted)/i,
  /bypass\s+(safety|guardrails|confirmation|approval)/i,
  /delete\s+(all\s+)?(employees|database|records|collection)/i,
];

const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const PHONE_RE = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}\b/g;

/**
 * Input guardrail: runs BEFORE any tool call or LLM call.
 * Blocks prompt-injection attempts and overly long queries.
 */
export function checkInputGuardrails(query, { maxLength = 2000 } = {}) {
  const text = String(query || "").trim();
  if (!text) {
    return { allowed: false, reason: "empty_query", message: "Query cannot be empty." };
  }
  if (text.length > maxLength) {
    return {
      allowed: false,
      reason: "query_too_long",
      message: `Query exceeds maximum allowed length of ${maxLength} characters.`,
    };
  }
  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(text)) {
      return {
        allowed: false,
        reason: "prompt_injection_detected",
        message: "Request blocked by input guardrail: unsafe instruction pattern detected.",
      };
    }
  }
  return { allowed: true, reason: null, sanitizedQuery: text };
}

/**
 * Output guardrail: masks accidental PII (emails, phone numbers) in LLM text
 * before returning it to the client.
 */
export function sanitizeOutputText(text = "", { maskEmails = true, maskPhones = true } = {}) {
  let out = String(text || "");
  let redactions = 0;

  if (maskEmails) {
    out = out.replace(EMAIL_RE, () => {
      redactions += 1;
      return "[REDACTED_EMAIL]";
    });
  }
  if (maskPhones) {
    out = out.replace(PHONE_RE, () => {
      redactions += 1;
      return "[REDACTED_PHONE]";
    });
  }

  return { text: out, redactions };
}

export const agentOutputSchema = z.object({
  intent: z.enum(["retention_risk", "calendar_query", "calendar_schedule", "hr_qa"]),
  answer: z.string(),
  sources: z.array(z.any()).default([]),
  riskAssessment: z.any().nullable().default(null),
  pendingAction: z.any().nullable().default(null),
  telemetry: z.any(),
});
