import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { filterIbcRoutes, parseHistoricalIbcRoutes } from "../node_modules/.cache/namada-tests/ibc-routes.js";

const proposal = [{ Id: 8, Status: "ended", Content: { title: "Phase 3", details: "OSMO: transfer/channel-1/uosmo\nATOM: transfer/channel-2/uatom\nstOSMO: transfer/channel-0/stuosmo", "discussions-to": "https://forum.namada.net/topic" } }];

test("reads the six denomination paths from the repository proposal snapshot", async () => {
  const snapshot = JSON.parse(await readFile(new URL("../public/data/proposals/propsDetails.json", import.meta.url), "utf8"));
  const routes = parseHistoricalIbcRoutes(snapshot);
  assert.deepEqual(routes.map(({ asset }) => asset), ["OSMO", "ATOM", "TIA", "stOSMO", "stATOM", "stTIA"]);
  assert.ok(routes.every(({ destinationChain, proposalStatus }) => destinationChain === "Namada" && proposalStatus === "ended"));
});

test("parses only recognized proposal denomination paths as historical records", () => {
  const routes = parseHistoricalIbcRoutes(proposal);
  assert.equal(routes.length, 3);
  assert.deepEqual(routes[0], { asset: "OSMO", sourceChain: "Osmosis", destinationChain: "Namada", denomination: "transfer/channel-1/uosmo", namadaChannel: "channel-1", proposalId: 8, proposalStatus: "ended", proposalTitle: "Phase 3", discussionUrl: "https://forum.namada.net/topic" });
  assert.equal(routes[2].sourceChain, "Stride");
});

test("rejects malformed proposal data and missing denomination paths", () => {
  assert.throws(() => parseHistoricalIbcRoutes({}), /unexpected format/);
  assert.throws(() => parseHistoricalIbcRoutes([{ Id: 8, Status: "ended", Content: { title: "Phase 3", details: "No routes", "discussions-to": "https://forum.namada.net/topic" } }]), /No recognized/);
});

test("searches partial route terms and filters by source chain", () => {
  const routes = parseHistoricalIbcRoutes(proposal);
  assert.deepEqual(filterIbcRoutes(routes, "channel uos", "Osmosis").map(({ asset }) => asset), ["OSMO"]);
  assert.deepEqual(filterIbcRoutes(routes, "transfer", "Cosmos Hub").map(({ asset }) => asset), ["ATOM"]);
});
