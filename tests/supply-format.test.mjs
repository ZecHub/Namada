import assert from "node:assert/strict";
import test from "node:test";
import { formatSupplyAmount } from "../node_modules/.cache/namada-tests/supply-format.js";

test("formats non-Namada chart values as whole tokens (data is micro-denom / 1e6)", () => {
  // namada_supply.json holds Atom totalSupply "238607448" uatom = 238.607448 ATOM
  assert.equal(formatSupplyAmount(238.607448, "Atom"), "238.6");
  assert.equal(formatSupplyAmount(5_000, "Atom"), "5K");
  // Usdc "12758409837" uusdc = 12,758.409837 USDC, not 12.8B
  assert.equal(formatSupplyAmount(12758.409837, "Usdc"), "12.8K");
});

test("keeps Namada chart values in whole NAM", () => {
  assert.equal(formatSupplyAmount(1_148_000_000, "Namada"), "1.1B");
  assert.equal(formatSupplyAmount(1_234, "Namada"), "1.2K");
});

test("handles non-finite chart values", () => {
  assert.equal(formatSupplyAmount(Number.NaN, "ATOM"), "—");
  assert.equal(formatSupplyAmount(Number.POSITIVE_INFINITY, "Namada"), "—");
});
