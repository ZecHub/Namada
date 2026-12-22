export type IbcRoute = {
  asset: string;
  sourceChain: string;
  destinationChain: "Namada";
  denomination: string;
  namadaChannel: string;
  proposalId: number;
  proposalStatus: string;
  proposalTitle: string;
  discussionUrl: string;
};

type Proposal = {
  Id?: unknown;
  Status?: unknown;
  Content?: { title?: unknown; details?: unknown; "discussions-to"?: unknown };
};

const sourceChains: Record<string, string> = {
  OSMO: "Osmosis",
  ATOM: "Cosmos Hub",
  TIA: "Celestia",
  stOSMO: "Stride",
  stATOM: "Stride",
  stTIA: "Stride",
};

export function parseHistoricalIbcRoutes(value: unknown): IbcRoute[] {
  if (!Array.isArray(value)) throw new Error("Proposal snapshot has an unexpected format.");
  const proposals = value.flatMap((item) => item && typeof item === "object" && "Proposal" in item && Array.isArray(item.Proposal) ? item.Proposal : [item]);
  const proposal = proposals.find((item): item is Proposal => item && typeof item === "object" && item.Id === 8);
  const details = proposal?.Content?.details;
  const title = proposal?.Content?.title;
  const status = proposal?.Status;
  const discussionUrl = proposal?.Content?.["discussions-to"];
  if (typeof details !== "string" || typeof title !== "string" || typeof status !== "string" || typeof discussionUrl !== "string") {
    throw new Error("The historical IBC proposal is missing route details.");
  }
  const routes: IbcRoute[] = [];
  for (const match of details.matchAll(/^([A-Za-z0-9]+):\s+transfer\/(channel-\d+)\/([A-Za-z0-9._-]+)\s*$/gm)) {
    const [, asset, namadaChannel, baseDenom] = match;
    const sourceChain = sourceChains[asset];
    if (!sourceChain) continue;
    routes.push({ asset, sourceChain, destinationChain: "Namada", denomination: `transfer/${namadaChannel}/${baseDenom}`, namadaChannel, proposalId: 8, proposalStatus: status, proposalTitle: title, discussionUrl });
  }
  if (routes.length === 0) throw new Error("No recognized denomination paths were found in Proposal 8.");
  return routes;
}

export function filterIbcRoutes(routes: IbcRoute[], query: string, sourceChain = "all") {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return routes.filter((route) => (sourceChain === "all" || route.sourceChain === sourceChain) &&
    terms.every((term) => `${route.asset} ${route.sourceChain} ${route.destinationChain} ${route.denomination} ${route.namadaChannel}`.toLowerCase().includes(term)));
}
