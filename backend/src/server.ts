import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";
import { KnowledgeBase } from "./knowledgeBase.js";

const port = Number(process.env.PORT ?? 3333);
const here = path.dirname(fileURLToPath(import.meta.url));
// Works from both src/ (tsx) and dist/ (compiled): data lives in backend/data.
const knowledgeDir = path.resolve(here, "..", "data", "knowledge");

const kb = new KnowledgeBase();
const loaded = await kb.loadDirectory(knowledgeDir);
console.log(`Loaded ${loaded} knowledge documents (${kb.chunkCount} chunks).`);

createApp(kb).listen(port, () => {
  console.log(`RAG support assistant API listening on http://localhost:${port}`);
});
