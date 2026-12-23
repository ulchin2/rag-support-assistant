import cors from "cors";
import express, { type Express } from "express";
import type { KnowledgeBase } from "./knowledgeBase.js";

export function createApp(kb: KnowledgeBase): Express {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "1mb" }));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", documents: kb.documentCount, chunks: kb.chunkCount });
  });

  app.get("/api/documents", (_req, res) => {
    res.json({ documents: kb.listDocuments() });
  });

  app.post("/api/documents", (req, res) => {
    const { title, content, origin } = req.body ?? {};
    if (typeof title !== "string" || typeof content !== "string") {
      return res.status(400).json({ error: "title and content are required strings" });
    }
    try {
      const document = kb.addDocument({
        title,
        content,
        origin: typeof origin === "string" ? origin : undefined,
      });
      return res.status(201).json({
        id: document.id,
        title: document.title,
        origin: document.origin,
        chunks: kb.chunkCount,
      });
    } catch (error) {
      return res.status(400).json({ error: error instanceof Error ? error.message : "invalid document" });
    }
  });

  app.post("/api/ask", (req, res) => {
    const { question, topK } = req.body ?? {};
    if (typeof question !== "string" || !question.trim()) {
      return res.status(400).json({ error: "question is a required non-empty string" });
    }
    const parsedTopK = typeof topK === "number" && Number.isFinite(topK) ? Math.trunc(topK) : 4;
    return res.json(kb.ask(question.trim(), parsedTopK));
  });

  app.use((_req, res) => res.status(404).json({ error: "not found" }));
  return app;
}
