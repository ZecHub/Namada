import assert from "node:assert/strict";
import test from "node:test";

import { buildCliCommand, cliOperations, shellQuote } from "../node_modules/.cache/namada-tests/cli-command-builder.js";

test("builds the documented epoch query without extra arguments", () => {
  const operation = cliOperations.find((item) => item.id === "epoch");
  assert.equal(buildCliCommand(operation, {}).command, "namadac query epoch");
});

test("requires both public balance query inputs", () => {
  const operation = cliOperations.find((item) => item.id === "balance");
  assert.deepEqual(buildCliCommand(operation, {}).missing, ["Owner address", "Token address"]);
  assert.equal(buildCliCommand(operation, {}).command, "");
});

test("quotes user values before placing them in a terminal command", () => {
  const operation = cliOperations.find((item) => item.id === "balance");
  assert.equal(buildCliCommand(operation, { owner: "addr; echo nope", token: "NAM" }).command,
    "namadac query balance --owner 'addr; echo nope' --token 'NAM'");
  assert.equal(shellQuote("a'b"), "'a'\\''b'");
});
