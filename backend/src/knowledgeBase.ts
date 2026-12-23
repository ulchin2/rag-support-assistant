import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { chunkText } from "./chunking.js";
import { cosineSimilarity, TfidfIndex, tokenize, type Vector } from "./embeddings.js";
import type { AskResult, Chunk, SearchResult, SourceDocument } from "./types.js";

const METHOD_NOTE =
  "Extractive answer assembled from retrieved chunks (local TF-IDF retrieval, no external LLM). " +
  "Plug an LLM into KnowledgeBase.ask() to generate fluent answers from the same cited sources.";

export class KnowledgeBase {
  private documents = new Map<string, SourceDocument>();
  private chunks: Chunk[] = [];
  private chunkVectors: Vector[] = [];
  private index = new TfidfIndex();
  private sequence = 0;

  get documentCount(): number {
    return this.documents.size;
  }

  get chunkCount(): number {
    return this.chunks.length;
  }

  listDocuments(): Array<Omit<SourceDocument, "content"> & { chunks: number }> {
    return [...this.documents.values()].map(({ content: _content, ...doc }) => ({
      ...doc,
      chunks: this.chunks.filter((chunk) => chunk.documentId === doc.id).length,
    }));
  }

  addDocument(input: { title: string; content: string; origin?: string; id?: string }): SourceDocument {
    const title = input.title.trim();
    const content = input.content.trim();
    if (!title) throw new Error("title is required");
    if (!content) throw new Error("content is required");

    const id = input.id ?? `doc-${++this.sequence}`;
    const document: SourceDocument = {
      id,
      title,
      content,
      origin: input.origin?.trim() || "api",
    };
    this.documents.set(id, document);
    this.reindex();
    return document;
  }

  async loadDirectory(directory: string): Promise<number> {
    const entries = await readdir(directory);
    const files = entries.filter((name) => /\.(md|txt)$/i.test(name)).sort();
    for (const file of files) {
      const content = await readFile(path.join(directory, file), "utf8");
      const heading = content.match(/^#\s+(.+)$/m)?.[1]?.trim();
      this.addDocument({
        id: file.replace(/\.(md|txt)$/i, ""),
        title: heading ?? file,
        content,
        origin: `knowledge/${file}`,
      });
    }
    return files.length;
  }

  search(query: string, topK = 4): SearchResult[] {
    const queryVector = this.index.vectorize(query);
    return this.chunks
      .map((chunk, i) => ({ chunk, score: cosineSimilarity(queryVector, this.chunkVectors[i]) }))
      .filter((result) => result.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, Math.max(1, Math.min(topK, 10)));
  }

  ask(question: string, topK = 4): AskResult {
    const results = this.search(question, topK);
    if (results.length === 0) {
      return {
        question,
        answer:
          "I could not find anything relevant in the knowledge base for that question. " +
          "Try rephrasing it, or ingest a document that covers the topic first.",
        sources: [],
        method: METHOD_NOTE,
      };
    }

    const sources = results.map((result, i) => ({
      citation: i + 1,
      documentId: result.chunk.documentId,
      title: result.chunk.title,
      origin: result.chunk.origin,
      chunkIndex: result.chunk.index,
      score: Number(result.score.toFixed(4)),
      excerpt: result.chunk.text,
    }));

    return {
      question,
      answer: buildExtractiveAnswer(question, results),
      sources,
      method: METHOD_NOTE,
    };
  }

  private reindex(): void {
    this.chunks = [...this.documents.values()].flatMap((doc) =>
      chunkText(doc.content).map((text, index) => ({
        id: `${doc.id}#${index}`,
        documentId: doc.id,
        title: doc.title,
        origin: doc.origin,
        index,
        text,
      })),
    );
    this.index.fit(this.chunks.map((chunk) => chunk.text));
    this.chunkVectors = this.chunks.map((chunk) => this.index.vectorize(chunk.text));
  }
}

/**
 * Picks the sentences from the retrieved chunks that best match the question
 * and stitches them together with citations. This is the honest, LLM-free
 * stand-in for the "generation" step of RAG: every sentence is quoted from a
 * source, so the answer can never hallucinate beyond the knowledge base.
 */
function buildExtractiveAnswer(question: string, results: SearchResult[]): string {
  const queryTerms = new Set(tokenize(question));
  const picked: string[] = [];
  const seen = new Set<string>();

  results.forEach((result, citationIndex) => {
    const sentences = result.chunk.text
      .replace(/^#.*$/gm, "")
      .match(/[^.!?\n]+[.!?]+|[^.!?\n]+$/g)
      ?.map((sentence) => sentence.replace(/^[-*\s]+/, "").trim())
      .filter((sentence) => sentence.length >= 25) ?? [];

    const ranked = sentences
      .map((sentence) => ({
        sentence,
        hits: tokenize(sentence).filter((term) => queryTerms.has(term)).length,
      }))
      .sort((a, b) => b.hits - a.hits);

    for (const { sentence } of ranked.slice(0, 2)) {
      const key = sentence.toLowerCase();
      if (seen.has(key) || picked.length >= 5) continue;
      seen.add(key);
      picked.push(`${sentence} [${citationIndex + 1}]`);
    }
  });

  if (picked.length === 0) {
    return `Based on the knowledge base: ${results[0].chunk.text.slice(0, 400)} [1]`;
  }
  return `Based on the knowledge base:\n\n${picked.map((line) => `- ${line}`).join("\n")}`;
}
