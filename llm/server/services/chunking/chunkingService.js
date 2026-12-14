export function chunkText(text, options = {}) {
  // Use 500 words as the default, with a 10% overlap (50 words)
  const fallbackWords = options.chunkSize ? Math.max(20, Math.round(Number(options.chunkSize) / 5)) : 500;
  const maxWords = Number.parseInt(String(options.maxWords || fallbackWords), 10);
  const overlapPercent = Number.parseFloat(String(options.overlapPercent || 0.10));
  const overlapWords = Math.max(
    options.sentenceOverlap ? Number(options.sentenceOverlap) * 12 : 0,
    Math.floor(maxWords * overlapPercent)
  );

  if (!text || typeof text !== "string") {
    return [];
  }
  
  // 1. Split into sentences (preserves grammar and context boundaries).
  const rawSentences = text.match(/[^.!?\n]+[.!?\n]+(?:\s|$)|[^.!?\n]+$/g) || [text];
  const sentences = rawSentences.map(s => s.trim()).filter(s => s.length > 0);

  const chunks = [];
  let currentChunkSentences = [];
  let currentWordCount = 0;

  for (let i = 0; i < sentences.length; i++) {
    const sentence = sentences[i];
    const sentenceWords = sentence.split(/\s+/).length;

    // Edge case: A single sentence is longer than 500 words (very rare)
    if (sentenceWords > maxWords) {
      if (currentChunkSentences.length > 0) {
        chunks.push(currentChunkSentences.join(" "));
        currentChunkSentences = [];
        currentWordCount = 0;
      }
      
      // Fallback: Hard-split the giant sentence by words, respecting the overlap
      const words = sentence.split(/\s+/);
      let start = 0;
      while (start < words.length) {
        chunks.push(words.slice(start, start + maxWords).join(" "));
        start += (maxWords - overlapWords); 
      }
      continue;
    }

    if (currentWordCount + sentenceWords > maxWords && currentChunkSentences.length > 0) {
      // Exceeds 500 words. Save the current chunk.
      chunks.push(currentChunkSentences.join(" "));
      
      // Calculate overlap: Pull sentences from the end of the current chunk until we hit ~50 words
      let overlapSentences = [];
      let overlapCount = 0;
      for (let j = currentChunkSentences.length - 1; j >= 0; j--) {
        const s = currentChunkSentences[j];
        const wCount = s.split(/\s+/).length;
        overlapSentences.unshift(s);
        overlapCount += wCount;
        if (overlapCount >= overlapWords) break;
      }

      // Start the new chunk with the overlap sentences + the new sentence
      currentChunkSentences = [...overlapSentences, sentence];
      currentWordCount = overlapCount + sentenceWords;
    } else {
      // Add sentence to current chunk
      currentChunkSentences.push(sentence);
      currentWordCount += sentenceWords;
    }
  }

  if (currentChunkSentences.length > 0) {
    chunks.push(currentChunkSentences.join(" "));
  }

  return chunks;
}

export function chunkDocument(document, options = {}) {
  const textChunks = chunkText(document.text, options);
  
  return textChunks.map((text, index) => ({
    chunkIndex: index,
    text,
    orgId: document.orgId || "default",
    documentId: document.documentId,
    employeeId: document.employeeId || null,
    employeeEmail: document.employeeEmail ? String(document.employeeEmail).toLowerCase() : null,
    sourceSystem: document.sourceSystem || null,
    documentType: document.documentType || null,
    piiRedacted: Boolean(document.piiRedacted),
    redactedCount: Number(document.redactedCount || 0),
    tokenCount: Math.ceil(text.length / 4), // rough approximation
    sensitivity: document.sensitivity || "standard",
  }));
}
