import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { searchTroubleshooting, troubleshootingArticles } from "../lib/troubleshooting";

export default function Troubleshooting() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [selectedId, setSelectedId] = useState(troubleshootingArticles[0].id);
  const results = useMemo(() => searchTroubleshooting(troubleshootingArticles, query, category), [query, category]);
  const selected = results.find((article) => article.id === selectedId) ?? results[0];
  const categories = [...new Set(troubleshootingArticles.map((article) => article.category))];
  return <main className="feature-page section-wrap troubleshooting-page">
    <Link to="/">← Dashboard</Link>
    <header><span className="section-kicker">Namada help centre</span><h1>Troubleshooting</h1><p>Search practical checks for wallet, shielded, staking, governance, IBC, CLI, and network issues.</p></header>
    <div className="troubleshooting-filters"><label>Search symptoms or keywords<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="e.g. transfer pending" /></label><label>Category<select value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">All categories</option>{categories.map((item) => <option key={item}>{item}</option>)}</select></label></div>
    {results.length ? <div className="troubleshooting-layout"><nav className="troubleshooting-list" aria-label="Troubleshooting articles">{results.map((article) => <button type="button" key={article.id} aria-current={selected?.id === article.id ? "true" : undefined} onClick={() => setSelectedId(article.id)}><small>{article.category}</small><b>{article.title}</b></button>)}</nav>{selected && <article className="feature-card troubleshooting-article"><span className="section-kicker">{selected.category}</span><h2>{selected.title}</h2>{(["Symptoms", "Possible causes", "Diagnostic steps", "Recommended next steps"] as const).map((heading, index) => { const items = [selected.symptoms, selected.possibleCauses, selected.diagnostics, selected.solution][index]; return <section key={heading}><h3>{heading}</h3><ul>{items.map((item) => <li key={item}>{item}</li>)}</ul></section>; })}<aside className="troubleshooting-warning"><b>Safety note</b><p>{selected.warning}</p></aside><p><a href={selected.docs.href} target="_blank" rel="noreferrer">{selected.docs.label} ↗</a></p><h3>Related articles</h3><div className="related-articles">{selected.related.map((id) => { const related = troubleshootingArticles.find((article) => article.id === id); return related ? <button type="button" key={id} onClick={() => { setSelectedId(id); setQuery(""); setCategory("all"); }}>{related.title}</button> : null; })}</div></article>}</div> : <div className="feature-card" role="status"><h2>No matching articles</h2><p>Try fewer keywords or select all categories.</p><button type="button" onClick={() => { setQuery(""); setCategory("all"); }}>Clear filters</button></div>}
  </main>;
}
