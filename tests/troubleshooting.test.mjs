import assert from "node:assert/strict";
import test from "node:test";

import { searchTroubleshooting, troubleshootingArticles } from "../node_modules/.cache/namada-tests/troubleshooting.js";

test("searches partial keywords across article symptoms in any order", () => {
  assert.ok(searchTroubleshooting(troubleshootingArticles, "pending wallet").some(({ id }) => id === "transfer-pending"));
});

test("filters matches by category", () => {
  assert.ok(searchTroubleshooting(troubleshootingArticles, "wallet", "Wallet connection").every((article) => article.category === "Wallet connection"));
});

test("all related article references resolve", () => {
  const ids = new Set(troubleshootingArticles.map(({ id }) => id));
  assert.ok(troubleshootingArticles.every((article) => article.related.every((id) => ids.has(id))));
});
