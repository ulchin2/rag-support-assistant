import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { chunkText } from "../src/chunking.js";

describe("chunkText", () => {
  it("returns an empty array for blank text", () => {
    assert.deepEqual(chunkText("   \n\n  "), []);
  });

  it("keeps short text in a single chunk", () => {
    assert.deepEqual(chunkText("Reset the password in Active Directory."), [
      "Reset the password in Active Directory.",
    ]);
  });

  it("splits long text into bounded chunks", () => {
    const paragraph = "The VPN client failed to connect because the certificate expired. ".repeat(20);
    const text = `${paragraph}\n\n${paragraph}\n\n${paragraph}`;
    const chunks = chunkText(text, { maxChars: 300, overlapChars: 60 });
    assert.ok(chunks.length > 3);
    for (const chunk of chunks) assert.ok(chunk.length <= 300, `chunk too long: ${chunk.length}`);
  });

  it("preserves content across chunks", () => {
    const text = Array.from({ length: 12 }, (_, i) => `Paragraph ${i} about ticket triage and SLA.`).join("\n\n");
    const chunks = chunkText(text, { maxChars: 160, overlapChars: 40 });
    const joined = chunks.join(" ");
    assert.match(joined, /Paragraph 0/);
    assert.match(joined, /Paragraph 11/);
  });
});
