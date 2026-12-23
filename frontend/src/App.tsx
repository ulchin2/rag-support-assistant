import { useEffect, useState, type FormEvent } from "react";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3333";

interface Source {
  citation: number;
  title: string;
  origin: string;
  chunkIndex: number;
  score: number;
  excerpt: string;
}

interface AskResponse {
  question: string;
  answer: string;
  sources: Source[];
  method: string;
}

interface KnowledgeDocument {
  id: string;
  title: string;
  origin: string;
  chunks: number;
}

const EXAMPLES = [
  "How do I reset a forgotten password and unlock an account?",
  "The VPN keeps failing to connect. What should I check first?",
  "Como definir a prioridade de um chamado e proteger o SLA?",
  "A printer stopped printing for the whole team. Where do I start?",
];

export default function App() {
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<AskResponse | null>(null);
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API_URL}/api/documents`)
      .then((response) => response.json())
      .then((data) => setDocuments(data.documents ?? []))
      .catch(() => setError(`Could not reach the API at ${API_URL}. Is the backend running?`));
  }, []);

  async function ask(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_URL}/api/ask`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: trimmed, topK: 4 }),
      });
      if (!response.ok) throw new Error(`API returned ${response.status}`);
      setResult((await response.json()) as AskResponse);
    } catch {
      setError(`Could not reach the API at ${API_URL}. Is the backend running?`);
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void ask(question);
  }

  return (
    <main className="layout">
      <header>
        <h1>RAG Support Assistant</h1>
        <p className="subtitle">
          Retrieval-augmented answers over an IT support knowledge base — with sources and scores.
        </p>
        <p className="badge">
          Portfolio demo: local TF-IDF retrieval, extractive cited answers, no external LLM or API key.
        </p>
      </header>

      <form onSubmit={onSubmit} className="ask-form">
        <label htmlFor="question">Ask the knowledge base</label>
        <div className="ask-row">
          <input
            id="question"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="e.g. How do I unlock a locked Active Directory account?"
          />
          <button type="submit" disabled={loading || !question.trim()}>
            {loading ? "Searching…" : "Ask"}
          </button>
        </div>
      </form>

      <div className="examples">
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => {
              setQuestion(example);
              void ask(example);
            }}
          >
            {example}
          </button>
        ))}
      </div>

      {error && <p className="error">{error}</p>}

      {result && (
        <section className="result" aria-live="polite">
          <h2>Answer</h2>
          {result.answer.split("\n").map((line, index) =>
            line.trim() ? <p key={index}>{line}</p> : null,
          )}
          <p className="method">{result.method}</p>

          {result.sources.length > 0 && (
            <>
              <h3>Sources</h3>
              <ol className="sources">
                {result.sources.map((source) => (
                  <li key={source.citation}>
                    <div className="source-head">
                      <strong>
                        [{source.citation}] {source.title}
                      </strong>
                      <span className="score" title="Cosine similarity">
                        score {source.score.toFixed(3)}
                      </span>
                    </div>
                    <div className="score-bar">
                      <div style={{ width: `${Math.min(100, source.score * 100)}%` }} />
                    </div>
                    <p className="excerpt">{source.excerpt}</p>
                    <p className="origin">
                      {source.origin} · chunk {source.chunkIndex}
                    </p>
                  </li>
                ))}
              </ol>
            </>
          )}
        </section>
      )}

      {documents.length > 0 && (
        <section className="documents">
          <h2>Knowledge base</h2>
          <ul>
            {documents.map((document) => (
              <li key={document.id}>
                <strong>{document.title}</strong>
                <span>
                  {document.origin} · {document.chunks} chunk{document.chunks === 1 ? "" : "s"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer>
        Built by Marcus Silva ·{" "}
        <a href="https://github.com/ulchin2" target="_blank" rel="noreferrer">
          github.com/ulchin2
        </a>{" "}
        ·{" "}
        <a href="https://www.linkedin.com/in/ulchin" target="_blank" rel="noreferrer">
          LinkedIn
        </a>
      </footer>
    </main>
  );
}
