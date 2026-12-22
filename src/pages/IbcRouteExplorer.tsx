import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUpRight, CircleAlert, Route as RouteIcon, Search } from "lucide-react";
import { filterIbcRoutes, parseHistoricalIbcRoutes, type IbcRoute } from "../lib/ibc-routes";
import "../ibc-routes.css";

const proposalSnapshot = "/data/proposals/propsDetails.json";

export default function IbcRouteExplorer() {
  const [routes, setRoutes] = useState<IbcRoute[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [sourceChain, setSourceChain] = useState("all");
  const [selected, setSelected] = useState("");

  async function loadRoutes(signal?: AbortSignal) {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(proposalSnapshot, { signal });
      if (!response.ok) throw new Error(`Proposal snapshot request failed (${response.status}).`);
      const parsed = parseHistoricalIbcRoutes(await response.json());
      setRoutes(parsed);
      setSelected((current) => parsed.some((route) => route.asset === current) ? current : parsed[0]?.asset ?? "");
    } catch (cause) {
      if (cause instanceof Error && cause.name === "AbortError") return;
      setError(cause instanceof Error ? cause.message : "Could not read the proposal snapshot.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    void loadRoutes(controller.signal);
    return () => controller.abort();
  }, []);

  const filtered = useMemo(() => filterIbcRoutes(routes, query, sourceChain), [routes, query, sourceChain]);
  const current = filtered.find((route) => route.asset === selected) ?? filtered[0];

  return <main className="ibc-page">
    <a className="ibc-back" href="/learn">← Back to Namada learning</a>
    <header className="ibc-heading"><span className="ibc-kicker"><RouteIcon size={15} /> INTERCHAIN REFERENCE</span><h1>IBC asset route explorer</h1><p>Explore denomination paths recorded for Namada in a governance proposal. These records explain route shape; they do not confirm that a channel or asset is currently available.</p></header>
    <section className="ibc-notice" aria-label="Data status"><CircleAlert size={19} /><div><strong>Historical proposal data · current status unverified</strong><p>The source snapshot says Proposal 8 ended. No live IBC channel or asset-status feed is connected, so routes below must not be used as a current availability check.</p></div></section>

    <section className="ibc-workspace" aria-label="IBC route explorer">
      <div className="ibc-browser">
        <h2>Recorded asset paths</h2>
        <label className="ibc-search"><Search size={16} /><span className="sr-only">Search asset routes</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search asset, chain, channel…" /></label>
        <label className="ibc-filter">Source chain<select value={sourceChain} onChange={(event) => setSourceChain(event.target.value)}><option value="all">All recorded chains</option>{[...new Set(routes.map((route) => route.sourceChain))].map((chain) => <option key={chain}>{chain}</option>)}</select></label>
        {loading && <p role="status" className="ibc-state">Loading local governance snapshot…</p>}
        {error && <div className="ibc-state ibc-error" role="alert"><p>Could not load route records: {error}</p><button type="button" onClick={() => void loadRoutes()}>Retry</button></div>}
        {!loading && !error && filtered.length === 0 && <p className="ibc-state">No recorded routes match. Try another search or source chain.</p>}
        {!loading && !error && <ul className="ibc-route-list">{filtered.map((route) => <li key={route.asset}><button type="button" aria-pressed={current?.asset === route.asset} onClick={() => setSelected(route.asset)}><span><b>{route.asset}</b><small>{route.sourceChain} → Namada</small></span><span className="ibc-channel">{route.namadaChannel}</span></button></li>)}</ul>}
      </div>
      <div className="ibc-detail" aria-live="polite">
        {current ? <>
          <div className="ibc-detail-top"><span>RECORDED ROUTE</span><span className="ibc-unverified">Availability unverified</span></div>
          <h2>{current.asset}</h2>
          <div className="ibc-flow"><div><small>SOURCE CHAIN</small><strong>{current.sourceChain}</strong></div><ArrowDown aria-hidden="true" /><div><small>DESTINATION</small><strong>Namada</strong></div></div>
          <dl className="ibc-facts"><div><dt>Asset denomination</dt><dd><code>{current.denomination}</code></dd></div><div><dt>Namada-side channel</dt><dd><code>{current.namadaChannel}</code></dd></div><div><dt>Route record</dt><dd>Proposal #{current.proposalId} · {current.proposalStatus}</dd></div></dl>
          <p className="ibc-explain">The denomination path is quoted from the proposal snapshot. It identifies the Namada-side transfer path in that record, not the counterparty channel, a current channel state, a balance, or a live route guarantee.</p>
          <a className="ibc-source" href={current.discussionUrl} target="_blank" rel="noreferrer">Open proposal discussion <ArrowUpRight size={15} /></a>
        </> : !loading && !error ? <p className="ibc-state">Select a recorded asset path to inspect it.</p> : null}
      </div>
    </section>
    <footer className="ibc-footer"><p>For current transfer instructions, verify the network, denomination, channel and wallet guidance through trusted sources before acting.</p><a href="https://docs.namada.net/users/ibc/shielded-ibc" target="_blank" rel="noreferrer">Namada IBC documentation <ArrowUpRight size={15} /></a><a href={proposalSnapshot} target="_blank" rel="noreferrer">Snapshot data source <ArrowUpRight size={15} /></a></footer>
  </main>;
}
