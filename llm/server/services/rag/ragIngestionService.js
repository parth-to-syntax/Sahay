import { chunkDocument } from "../chunking/chunkingService.js";
import { generateEmbeddings } from "../embeddings/embeddingService.js";
import { scrubPiiNlp } from "../privacy/piiScrubber.js";
import { upsertDocumentChunks } from "../storage/stores.js";

function buildSourceDocuments({ unified, rawSources, employeeEmail, orgId }) {
  const email = String(employeeEmail || unified?.employee?.email || "").trim().toLowerCase();
  const employeeId = String(unified?.employee?.employeeId || email || "unknown");
  const docs = [];

  const slackLines = Array.isArray(unified?.activity?.slackMessages)
    ? unified.activity.slackMessages.map((m) => `[${m.channel || "slack"}] ${m.speaker}: ${m.text}`)
    : [];
  if (slackLines.length > 0) {
    docs.push({
      orgId,
      documentId: `${email}:slack:${rawSources?.fetchedAt || "latest"}`,
      employeeId,
      employeeEmail: email,
      sourceSystem: "slack",
      documentType: "slack_message",
      text: slackLines.join("\n"),
    });
  }

  const meetingLines = Array.isArray(unified?.activity?.meetingTranscript)
    ? unified.activity.meetingTranscript.map((m) => `${m.speaker}: ${m.text}`)
    : [];
  if (meetingLines.length > 0) {
    docs.push({
      orgId,
      documentId: `${email}:meet:${rawSources?.meet?.meetingId || rawSources?.fetchedAt || "latest"}`,
      employeeId,
      employeeEmail: email,
      sourceSystem: "fireflies",
      documentType: "meeting_transcript",
      text: meetingLines.join("\n"),
    });
  }

  const reviewNotes = unified?.hrms?.performance?.lastReview?.notes;
  if (reviewNotes && String(reviewNotes).trim()) {
    docs.push({
      orgId,
      documentId: `${email}:hrms:${rawSources?.fetchedAt || "latest"}`,
      employeeId,
      employeeEmail: email,
      sourceSystem: "bamboohr",
      documentType: "hrms_snapshot",
      text: String(reviewNotes).trim(),
    });
  }

  return docs;
}

/**
 * Scrub PII, chunk, embed, and upsert source documents into `document_chunks`.
 */
export async function indexUnifiedContextToRag({
  unified,
  rawSources,
  employeeEmail,
  orgId = "default",
  useNer = true,
  maxWords = 180,
} = {}) {
  const docs = buildSourceDocuments({ unified, rawSources, employeeEmail, orgId });
  if (docs.length === 0) {
    return { indexedChunks: 0, documentsProcessed: 0, totalRedactions: 0 };
  }

  const allChunksToStore = [];
  let totalRedactions = 0;

  for (const doc of docs) {
    const scrubbed = await scrubPiiNlp(doc.text, { useNer });
    totalRedactions += scrubbed.redactedCount;

    const chunks = chunkDocument(
      {
        ...doc,
        text: scrubbed.text,
        piiRedacted: true,
        redactedCount: scrubbed.redactedCount,
      },
      { maxWords, overlapPercent: 0.1 }
    );

    if (chunks.length === 0) continue;

    const embeddings = await generateEmbeddings(chunks.map((c) => c.text));
    if (!embeddings || embeddings.length !== chunks.length) {
      continue;
    }

    chunks.forEach((chunk, index) => {
      allChunksToStore.push({
        ...chunk,
        embedding: embeddings[index],
      });
    });
  }

  if (allChunksToStore.length === 0) {
    return { indexedChunks: 0, documentsProcessed: docs.length, totalRedactions };
  }

  const result = await upsertDocumentChunks(allChunksToStore);
  return {
    indexedChunks: result.upserted,
    documentsProcessed: docs.length,
    totalRedactions,
  };
}
