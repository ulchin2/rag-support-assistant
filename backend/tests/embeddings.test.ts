import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { cosineSimilarity, TfidfIndex, tokenize } from "../src/embeddings.js";

describe("tokenize", () => {
  it("lowercases, strips accents and removes stopwords", () => {
    assert.deepEqual(tokenize("A conexão da VPN caiu"), ["conexao", "vpn", "caiu"]);
  });
});

describe("cosineSimilarity", () => {
  it("is 1 for identical vectors and 0 for disjoint ones", () => {
    const index = new TfidfIndex();
    index.fit(["vpn connection error", "printer queue stuck"]);
    const a = index.vectorize("vpn connection error");
    const b = index.vectorize("printer queue stuck");
    assert.ok(Math.abs(cosineSimilarity(a, a) - 1) < 1e-9);
    assert.equal(cosineSimilarity(a, b), 0);
  });

  it("ranks the more similar text higher", () => {
    const index = new TfidfIndex();
    index.fit(["reset password active directory unlock account", "printer toner paper queue"]);
    const query = index.vectorize("how do I unlock an account and reset the password?");
    const relevant = cosineSimilarity(query, index.vectorize("reset password active directory unlock account"));
    const irrelevant = cosineSimilarity(query, index.vectorize("printer toner paper queue"));
    assert.ok(relevant > irrelevant);
  });
});
