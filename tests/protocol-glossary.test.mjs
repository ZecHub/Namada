import assert from "node:assert/strict";
import test from "node:test";

import {
  glossaryCategories,
  protocolGlossary,
  searchGlossary,
  sortGlossary,
} from "../node_modules/.cache/namada-tests/protocol-glossary.js";

test("glossary entries have complete typed content across all six categories", () => {
  assert.ok(protocolGlossary.length >= 25 && protocolGlossary.length <= 35);
  assert.deepEqual(new Set(protocolGlossary.map(({ category }) => category)), new Set(glossaryCategories));
  assert.equal(new Set(protocolGlossary.map(({ id }) => id)).size, protocolGlossary.length);
  assert.ok(protocolGlossary.every(({ term, short, technical, related, source }) =>
    term.trim() && short.trim() && technical.trim() && related.length > 0 && source.label.trim() && /^https:\/\/(docs|specs)\.namada\.net/.test(source.href)));
});

test("search is case-insensitive, supports partial matches, and searches explanations", () => {
  assert.deepEqual(searchGlossary(protocolGlossary, "VIEWING KEY").map(({ id }) => id), ["viewing-key"]);
  assert.ok(searchGlossary(protocolGlossary, "multi-asset circuit").some(({ id }) => id === "masp"));
  assert.ok(searchGlossary(protocolGlossary, "shielded pool").some(({ id }) => id === "masp"));
});

test("category filtering composes with search", () => {
  const matches = searchGlossary(protocolGlossary, "validator", "Network and consensus");
  assert.ok(matches.length > 0);
  assert.ok(matches.every(({ category }) => category === "Network and consensus"));
});

test("alphabetical ordering is case-insensitive and does not mutate the source data", () => {
  const ordered = sortGlossary(protocolGlossary);
  assert.deepEqual(ordered.map(({ term }) => term), [...ordered.map(({ term }) => term)].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" })));
  assert.notEqual(ordered, protocolGlossary);
});

test("related-term links all resolve to entries that can be looked up", () => {
  const byId = new Map(protocolGlossary.map((entry) => [entry.id, entry]));
  for (const entry of protocolGlossary) {
    for (const relatedId of entry.related) {
      const related = byId.get(relatedId);
      assert.ok(related, `${entry.id} references missing term ${relatedId}`);
      assert.ok(searchGlossary(protocolGlossary, related.term).some(({ id }) => id === related.id));
    }
  }
});

test("unmatched terms return an empty result", () => {
  assert.deepEqual(searchGlossary(protocolGlossary, "not-a-namada-term"), []);
});
