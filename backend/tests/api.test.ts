import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import { createApp } from "../src/app.js";
import { KnowledgeBase } from "../src/knowledgeBase.js";

describe("API", () => {
  let baseUrl: string;
  let close: () => Promise<void>;

  before(async () => {
    const kb = new KnowledgeBase();
    kb.addDocument({
      title: "Password reset (Active Directory)",
      content:
        "To reset a forgotten password, open Active Directory, right-click the user and choose Reset Password. " +
        "Set a temporary password and require a change at next logon. Unlock locked accounts from the Account tab.",
      origin: "test",
    });
    kb.addDocument({
      title: "Printer basics",
      content: "Clear stuck jobs from the print queue and restart the Print Spooler service on Windows.",
      origin: "test",
    });
    const server = createApp(kb).listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    close = () => new Promise<void>((resolve) => server.close(() => resolve()));
  });

  after(async () => {
    await close();
  });

  it("reports health with document and chunk counts", async () => {
    const response = await fetch(`${baseUrl}/health`);
    assert.equal(response.status, 200);
    const body = (await response.json()) as { status: string; documents: number; chunks: number };
    assert.equal(body.status, "ok");
    assert.equal(body.documents, 2);
    assert.ok(body.chunks >= 2);
  });

  it("answers a question with cited sources", async () => {
    const response = await fetch(`${baseUrl}/api/ask`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ question: "How do I reset a forgotten password and unlock the account?" }),
    });
    assert.equal(response.status, 200);
    const body = (await response.json()) as {
      answer: string;
      sources: Array<{ citation: number; title: string; score: number }>;
    };
    assert.match(body.answer, /\[1\]/);
    assert.ok(body.sources.length >= 1);
    assert.equal(body.sources[0].title, "Password reset (Active Directory)");
    assert.ok(body.sources[0].score > 0);
  });

  it("ingests a new document and finds it afterwards", async () => {
    const created = await fetch(`${baseUrl}/api/documents`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        title: "VPN guide",
        content: "When the VPN fails, check system time, credentials and multi-factor authentication.",
      }),
    });
    assert.equal(created.status, 201);

    const asked = await fetch(`${baseUrl}/api/ask`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ question: "VPN authentication keeps failing, what should I check?" }),
    });
    const body = (await asked.json()) as { sources: Array<{ title: string }> };
    assert.equal(body.sources[0].title, "VPN guide");
  });

  it("rejects invalid payloads", async () => {
    const emptyQuestion = await fetch(`${baseUrl}/api/ask`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ question: "  " }),
    });
    assert.equal(emptyQuestion.status, 400);

    const emptyDocument = await fetch(`${baseUrl}/api/documents`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title: "x" }),
    });
    assert.equal(emptyDocument.status, 400);
  });

  it("says so honestly when nothing matches", async () => {
    const response = await fetch(`${baseUrl}/api/ask`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ question: "quantum chromodynamics lattice gauge theory" }),
    });
    const body = (await response.json()) as { answer: string; sources: unknown[] };
    assert.equal(body.sources.length, 0);
    assert.match(body.answer, /could not find/i);
  });
});
