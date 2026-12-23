export interface SourceDocument {
  id: string;
  title: string;
  content: string;
  origin: string;
}

export interface Chunk {
  id: string;
  documentId: string;
  title: string;
  origin: string;
  index: number;
  text: string;
}

export interface SearchResult {
  chunk: Chunk;
  score: number;
}

export interface AskResult {
  question: string;
  answer: string;
  sources: Array<{
    citation: number;
    documentId: string;
    title: string;
    origin: string;
    chunkIndex: number;
    score: number;
    excerpt: string;
  }>;
  method: string;
}
