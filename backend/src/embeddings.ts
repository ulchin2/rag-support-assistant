/**
 * Local, dependency-free "embeddings": TF-IDF term vectors.
 *
 * This is intentionally NOT a neural embedding model. It keeps the demo
 * runnable offline with no API key, while preserving the same pipeline shape
 * a production RAG system uses (tokenize -> vectorize -> cosine similarity).
 * Swap `TfidfIndex` for a real embedding provider + vector store (pgvector,
 * etc.) without changing the API layer. See README "Roadmap".
 */

const STOPWORDS = new Set([
  // English
  "the", "a", "an", "and", "or", "of", "to", "in", "on", "for", "with",
  "is", "are", "was", "were", "be", "been", "it", "this", "that", "as",
  "at", "by", "from", "how", "what", "when", "where", "why", "can", "i",
  "you", "we", "they", "do", "does", "did", "not", "no", "yes", "if",
  // Portuguese
  "o", "a", "os", "as", "um", "uma", "uns", "umas", "de", "do", "da",
  "dos", "das", "em", "no", "na", "nos", "nas", "para", "com", "sem",
  "e", "ou", "que", "como", "quando", "onde", "por", "pelo", "pela",
  "se", "ao", "aos", "é", "são", "foi", "ser", "está", "estão", "meu",
  "minha", "seu", "sua", "isso", "esse", "essa", "este", "esta",
]);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // strip accents: "conexão" -> "conexao"
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 1 && !STOPWORDS.has(token));
}

export type Vector = Map<string, number>;

export function cosineSimilarity(a: Vector, b: Vector): number {
  if (a.size === 0 || b.size === 0) return 0;
  const [smaller, larger] = a.size <= b.size ? [a, b] : [b, a];
  let dot = 0;
  for (const [term, weight] of smaller) {
    const other = larger.get(term);
    if (other) dot += weight * other;
  }
  const norm = (v: Vector) => Math.sqrt([...v.values()].reduce((sum, w) => sum + w * w, 0));
  const denominator = norm(a) * norm(b);
  return denominator === 0 ? 0 : dot / denominator;
}

export class TfidfIndex {
  private documentFrequencies = new Map<string, number>();
  private documentCount = 0;

  /** Rebuilds IDF statistics from the full corpus (small, in-memory demo). */
  fit(texts: string[]): void {
    this.documentFrequencies.clear();
    this.documentCount = texts.length;
    for (const text of texts) {
      for (const term of new Set(tokenize(text))) {
        this.documentFrequencies.set(term, (this.documentFrequencies.get(term) ?? 0) + 1);
      }
    }
  }

  vectorize(text: string): Vector {
    const tokens = tokenize(text);
    const vector: Vector = new Map();
    if (tokens.length === 0) return vector;
    const counts = new Map<string, number>();
    for (const token of tokens) counts.set(token, (counts.get(token) ?? 0) + 1);
    for (const [term, count] of counts) {
      const tf = count / tokens.length;
      const df = this.documentFrequencies.get(term) ?? 0;
      // Smoothed IDF; unseen terms (e.g. only in the query) get a neutral boost.
      const idf = Math.log((this.documentCount + 1) / (df + 1)) + 1;
      vector.set(term, tf * idf);
    }
    return vector;
  }
}
