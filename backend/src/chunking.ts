/**
 * Splits a document into overlapping chunks that respect paragraph and
 * sentence boundaries as much as possible. Overlap keeps context that would
 * otherwise be cut in half at a chunk boundary.
 */
export function chunkText(
  text: string,
  options: { maxChars?: number; overlapChars?: number } = {},
): string[] {
  const maxChars = options.maxChars ?? 700;
  const overlapChars = Math.min(options.overlapChars ?? 120, Math.floor(maxChars / 2));
  const normalized = text.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (!normalized) return [];
  if (normalized.length <= maxChars) return [normalized];

  const units = normalized
    .split(/\n\n+/)
    .flatMap((paragraph) => splitLongUnit(paragraph.trim(), maxChars))
    .filter(Boolean);

  const chunks: string[] = [];
  let current = "";

  for (const unit of units) {
    if (!current) {
      current = unit;
      continue;
    }
    if (current.length + 2 + unit.length <= maxChars) {
      current = `${current}\n\n${unit}`;
      continue;
    }
    chunks.push(current);
    const tail = overlapChars > 0 ? current.slice(-overlapChars).trim() : "";
    current = tail ? `${tail}\n\n${unit}` : unit;
    // A single unit plus overlap can still overflow; hard-split as a fallback.
    while (current.length > maxChars) {
      chunks.push(current.slice(0, maxChars).trim());
      current = current.slice(maxChars - overlapChars).trim();
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

function splitLongUnit(unit: string, maxChars: number): string[] {
  if (unit.length <= maxChars) return [unit];
  const sentences = unit.match(/[^.!?\n]+[.!?]+|[^.!?\n]+$/g) ?? [unit];
  const parts: string[] = [];
  let current = "";
  for (const sentence of sentences.map((s) => s.trim()).filter(Boolean)) {
    if (sentence.length > maxChars) {
      if (current) parts.push(current);
      for (let i = 0; i < sentence.length; i += maxChars) {
        parts.push(sentence.slice(i, i + maxChars).trim());
      }
      current = "";
    } else if (!current || current.length + 1 + sentence.length <= maxChars) {
      current = current ? `${current} ${sentence}` : sentence;
    } else {
      parts.push(current);
      current = sentence;
    }
  }
  if (current) parts.push(current);
  return parts;
}
