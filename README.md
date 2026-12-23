# RAG Support Assistant

A retrieval-augmented generation (RAG) demo over an IT support knowledge base:
ask a question, get an answer built from the most relevant document chunks,
with **citations and similarity scores** for every source.

Built by **Marcus Silva** ([github.com/ulchin2](https://github.com/ulchin2) ·
[LinkedIn](https://www.linkedin.com/in/ulchin)) as a portfolio project. It
combines 4 years of IT support experience (N1/N2) with fullstack development
(TypeScript, React, Node.js) and work with AI agents/LLMs.

> **Honest scope:** this is a *demonstrative* RAG pipeline built as a
> portfolio project — not a production system and not presented as
> professional RAG experience. Retrieval uses **local TF-IDF vectors**
> implemented from scratch (no external embedding API, no API key), and the
> answer is **extractive**: sentences quoted from the retrieved chunks with
> citations, so it cannot hallucinate beyond the knowledge base. The code has
> a clear extension point to plug in a real LLM and a vector database
> (see [Roadmap](#roadmap)).

## The problem

Support teams repeat the same answers every day: password resets, VPN
failures, ticket triage, printer issues. The knowledge usually exists —
scattered across runbooks and wiki pages — but finding the right paragraph
under time pressure is slow. This project shows the core of the solution:
ingest the documents, chunk them, retrieve the relevant passages for a
question, and answer **with sources** so an analyst can verify before
trusting.

## Architecture

```mermaid
flowchart LR
    subgraph Ingestion
        A[Markdown / text documents] --> B[Chunking<br/>paragraph-aware, overlapping]
        B --> C[TF-IDF vectorizer<br/>local, no API key]
        C --> D[(In-memory index<br/>chunks + vectors)]
    end
    subgraph Query
        E[User question] --> F[Vectorize question]
        F --> G[Cosine similarity<br/>top-k retrieval]
        D --> G
        G --> H[Extractive answer<br/>sentences + citations]
        H -.->|extension point| I[LLM generation<br/>roadmap]
    end
    J[React + TypeScript UI] -->|POST /api/ask| E
    H --> J
```

- **Backend** — Node.js + TypeScript + Express. Chunking, TF-IDF embeddings
  and cosine similarity are implemented in plain TypeScript
  (`backend/src/chunking.ts`, `backend/src/embeddings.ts`), so the retrieval
  mechanics are visible instead of hidden behind a library.
- **Frontend** — React + TypeScript + Vite. Question box, example questions,
  answer with citations, per-source score bars and excerpts, and the list of
  indexed documents.
- **Knowledge base** — sample IT support runbooks in
  `backend/data/knowledge/` (Active Directory password reset, VPN
  troubleshooting, ticket triage/SLA, printer & network basics), written for
  this demo. New documents can be ingested at runtime via the API.

## How to run

Requirements: Node.js 20+.

```bash
npm install

# Terminal 1 — API on http://localhost:3333
npm run dev

# Terminal 2 — UI on http://localhost:5173
npm run dev:frontend
```

Production build and tests:

```bash
npm test        # backend unit + API tests (node:test)
npm run build   # compiles backend (tsc) and frontend (vite)
npm start       # runs the compiled API
```

The frontend reads the API address from `VITE_API_URL`
(see `frontend/.env.example`); the backend port comes from `PORT`
(default `3333`).

## API

| Method | Route             | Description                                             |
| ------ | ----------------- | ------------------------------------------------------- |
| GET    | `/health`         | Status, document and chunk counts                       |
| GET    | `/api/documents`  | List indexed documents                                  |
| POST   | `/api/documents`  | Ingest `{ title, content, origin? }`, re-indexes        |
| POST   | `/api/ask`        | `{ question, topK? }` → answer + cited sources + scores |

```bash
curl -X POST http://localhost:3333/api/ask \
  -H "content-type: application/json" \
  -d '{"question": "How do I unlock a locked Active Directory account?"}'
```

Response (abridged):

```json
{
  "question": "How do I unlock a locked Active Directory account?",
  "answer": "Based on the knowledge base:\n\n- To unlock the account, clear the \"Unlock account\" checkbox state... [1]",
  "sources": [
    {
      "citation": 1,
      "title": "Password reset and account unlock (Active Directory)",
      "origin": "knowledge/password-reset-active-directory.md",
      "chunkIndex": 0,
      "score": 0.4123,
      "excerpt": "..."
    }
  ],
  "method": "Extractive answer assembled from retrieved chunks (local TF-IDF retrieval, no external LLM)..."
}
```

## Technical decisions

- **TF-IDF instead of a neural embedding model** — keeps the demo runnable
  offline with zero credentials, and makes every step inspectable. The
  trade-off is real: TF-IDF matches words, not meaning, so synonyms and
  paraphrases score lower than they would with semantic embeddings.
  Tokenization lowercases, strips accents (`conexão` → `conexao`) and removes
  English/Portuguese stopwords, which helps bilingual questions.
- **Overlapping, boundary-aware chunking** — chunks respect paragraphs and
  sentences and keep a small overlap, so an instruction cut in half still
  appears whole in a neighbouring chunk.
- **Extractive answers with citations** — without an LLM, quoting the source
  sentences is the honest option: every claim is traceable to a document and
  a score. The `method` field in the API response states this explicitly.
- **In-memory index, rebuilt on ingest** — right-sized for a demo corpus;
  the `KnowledgeBase` class isolates storage so it can be swapped for a
  database without touching the API or UI.
- **Tests where the logic lives** — chunking bounds, tokenization, cosine
  similarity ranking, and the HTTP API (ask, ingest, validation, honest
  "not found") run with the built-in `node:test` runner.

## Limitations

- Lexical retrieval only: no semantic understanding, no synonyms beyond
  accent folding.
- Answers are quoted sentences, not fluent generated text; quality depends
  on how the source documents are written.
- Everything lives in memory: restarting the API drops documents ingested
  via `POST /api/documents` (the sample runbooks reload from disk).
- No authentication, rate limiting, or multi-tenancy — do not expose this
  demo publicly as-is.

## Roadmap

- [ ] **Semantic embeddings** behind the same interface (e.g. an embedding
      API or a local model), keeping TF-IDF as an offline fallback.
- [ ] **pgvector** (PostgreSQL) for persistent chunks + vectors, replacing
      the in-memory index.
- [ ] **LLM generation** in `KnowledgeBase.ask()`: send the retrieved chunks
      as context, generate a fluent answer, keep the citations.
- [ ] Hybrid search (BM25 + vectors) and a small evaluation set of
      questions with expected sources to measure retrieval quality.
- [ ] PDF/DOCX ingestion and a document upload screen in the UI.
- [ ] Docker Compose for one-command startup; CI running tests + build.

## Project structure

```
rag-support-assistant/
├── backend/
│   ├── data/knowledge/     # sample IT support runbooks (Markdown)
│   ├── src/
│   │   ├── app.ts          # Express API (health, documents, ask)
│   │   ├── chunking.ts     # boundary-aware overlapping chunking
│   │   ├── embeddings.ts   # tokenizer, TF-IDF, cosine similarity
│   │   ├── knowledgeBase.ts# ingestion, retrieval, extractive answers
│   │   └── server.ts       # entry point
│   └── tests/              # node:test suites
└── frontend/
    └── src/                # React UI (App.tsx, styles.css)
```

## Português

Assistente de suporte com RAG (retrieval-augmented generation) sobre uma base
de conhecimento de TI: você faz uma pergunta e recebe uma resposta montada a
partir dos trechos mais relevantes dos documentos, **com citações e score de
similaridade** de cada fonte.

É um projeto de portfólio, com escopo honesto: a busca usa **vetores TF-IDF
locais**, implementados do zero em TypeScript (sem chave de API externa), e a
resposta é **extrativa** — frases citadas dos próprios documentos, sem LLM
externo, então nada é inventado além da base. O código deixa o ponto de
extensão pronto para plugar um LLM de verdade e um banco vetorial
(pgvector) — veja o [Roadmap](#roadmap).

Para rodar: `npm install`, depois `npm run dev` (API na porta 3333) e
`npm run dev:frontend` (interface na porta 5173). Testes com `npm test` e
build com `npm run build`.

## License

[MIT](LICENSE) © Marcus Silva
