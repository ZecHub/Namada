# Namada

Governance and Network Metrics Dashboard

## 🚀 Setup

To set up the development environment, follow these steps:

1. **Install the project dependencies:**

   ```bash
   npm install

   ```

2. **Run the development server:**
   ```bash
   npm run dev
   ```

3. **Run the checks:**
   ```bash
   npm test
   npm run lint
   npm run build
   ```

## Governance proposal source and reconciliation

The dashboard uses the official Namada indexer
(`https://indexer.namada.net`) as the primary source for the current epoch and
governance proposals. It follows the indexer's pagination and validates the
returned proposal count before presenting the data as current.

If the live indexer cannot be reached, the UI falls back to the bundled summary
snapshot in `public/data/props.json` and the richer records in
`public/data/proposals/propsDetails.json`. That fallback is explicitly labeled
as a historical snapshot rather than current network state.

Snapshot reconciliation is deterministic and does not depend on fetch or array
order:

1. The detailed dataset has explicit authority over the summary dataset.
2. Within the same authority, the newest `Last_committed_epoch` wins.
3. Completeness and stable source identifiers break any remaining ties.
4. Missing fields are backfilled from lower-priority records, so an incomplete
   record cannot erase useful metadata.
5. Populated fields with different values are returned as conflicts, including
   their source provenance. Development builds log those conflicts for review.

This protects future dataset updates without claiming that the current
snapshots contain incorrect dashboard results.

## Keyboard and chart access

Dashboard sections and chart views use the tab pattern: focus a selected tab,
then use the left/right arrow keys to move between tabs, or Home/End to jump to
the first/last tab. Recharts supply views support arrow-key inspection of data
points. Rewards and proposal charts expose a concise accessible description.
Those canvas charts also provide their selected data as screen-reader tables.

## Chart data loading

Chart panels only fetch while their tab is active. Reward and proposal refreshes
run sequentially and are aborted when the user leaves the tab, avoiding hidden
panels continuing to poll in the background.

## Governance proposal statuses

Proposal badges use one shared mapping in `src/lib/proposal-status.ts`.
Namada's on-chain lifecycle values `pending`, `on-going`, and `ended` map to
Pending, Active, and Completed. The live indexer reports finalized outcomes as
`executedPassed` and `executedRejected`; these map to Completed and Rejected.
Historical `ended` records do not contain an outcome, so they remain Completed
rather than implying a pass or rejection. Missing or unrecognized values map
to Unknown and never receive active styling.

The lifecycle names follow the [Namada proposal status enum](https://github.com/namada-net/namada/blob/main/crates/governance/src/utils.rs#L20-L35)
and the [governance query documentation](https://docs.namada.net/users/query).
Final outcome names are taken from the [Namada indexer proposal API](https://indexer.namada.net/api/v1/gov/proposal).

## Namada supply history normalization

All dashboard supply consumers use `normalizeSupplyData` from
`src/lib/supply-normalization.ts`. It accepts only real `MM/DD/YYYY` dates,
finite non-negative native NAM supply, and exactly one valid Namada total
supply asset. An asset with missing or invalid numeric values is omitted from
that record instead of being treated as zero; records without the required
Namada values are rejected.

Records are sorted oldest to newest. Duplicate dates are reduced to the record
with the most valid asset entries; ties select the lexicographically smallest
normalized record. This makes latest metrics and chart history independent of
the order in which equal-date source rows arrive. The source currently contains
multiple same-date rows, including three rows dated `05/23/2025` with different
NAM supply values, so array position alone does not identify a unique daily
snapshot.

## MASP visualizer

The educational visualizer at `/learn/masp-visualizer` explains a simplified
shielded transfer lifecycle: note creation, commitments and the Merkle tree,
proofs, nullifiers, network verification, and recipient wallet synchronization.
Its data flow is illustrative only; it does not execute a prover, connect to a
wallet, or submit a transaction. The explanation links to Namada shielded
account documentation and the MASP implementation. It deliberately notes that
wallet synchronization and network metadata may affect privacy.


## Learn More

Check out [vite.dev](https://vite.dev/) to learn more about Vite.
