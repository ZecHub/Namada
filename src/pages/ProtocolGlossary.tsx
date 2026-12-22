import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, BookOpen, RotateCcw, Search } from "lucide-react";
import {
  glossaryCategories,
  protocolGlossary,
  searchGlossary,
  type GlossaryCategory,
} from "../lib/protocol-glossary";
import "../protocol-glossary.css";

export default function ProtocolGlossary() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<GlossaryCategory | "all">("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [jumpId, setJumpId] = useState<string | null>(null);
  const filtered = useMemo(() => searchGlossary(protocolGlossary, query, category), [query, category]);
  const letters = useMemo(() => [...new Set(filtered.map((entry) => entry.term[0].toLocaleUpperCase()))], [filtered]);
  const grouped = useMemo(() => filtered.reduce<Record<string, typeof filtered>>((groups, entry) => {
    const letter = entry.term[0].toLocaleUpperCase();
    (groups[letter] ??= []).push(entry);
    return groups;
  }, {}), [filtered]);

  useEffect(() => {
    if (!jumpId) return;
    const target = document.getElementById(`glossary-${jumpId}`);
    target?.scrollIntoView({ block: "center" });
    target?.querySelector<HTMLButtonElement>(".glossary-term")?.focus({ preventScroll: true });
    setJumpId(null);
  }, [filtered, jumpId]);

  function reset() {
    setQuery("");
    setCategory("all");
    setExpandedId(null);
  }

  function openRelated(id: string) {
    setQuery("");
    setCategory("all");
    setExpandedId(id);
    setJumpId(id);
  }

  return <main className="glossary-page">
    <a className="glossary-back" href="/learn">← Back to Namada learning</a>
    <header className="glossary-heading"><span className="glossary-kicker"><BookOpen size={15} /> QUICK REFERENCE</span><h1>Namada protocol glossary</h1><p>Short definitions first, with technical context and official references when you want to go deeper.</p></header>

    <section className="glossary-controls" aria-label="Glossary search and filters">
      <label className="glossary-search"><Search size={17} aria-hidden="true" /><span className="glossary-sr-only">Search glossary terms</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search terms and explanations…" /></label>
      <label className="glossary-category">Category<select value={category} onChange={(event) => setCategory(event.target.value as GlossaryCategory | "all")}><option value="all">All categories</option>{glossaryCategories.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
      <button type="button" className="glossary-reset" onClick={reset} disabled={!query && category === "all" && !expandedId}><RotateCcw size={15} /> Reset</button>
    </section>

    <nav className="glossary-alphabet" aria-label="Jump to a letter">{Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ").map((letter) => letters.includes(letter)
      ? <a key={letter} href={`#glossary-letter-${letter}`} aria-label={`Jump to ${letter}`}>{letter}</a>
      : <span key={letter} aria-disabled="true">{letter}</span>)}</nav>

    <p className="glossary-count" aria-live="polite">{filtered.length} {filtered.length === 1 ? "term" : "terms"}</p>
    {filtered.length === 0 ? <section className="glossary-empty" role="status"><h2>No terms match your search</h2><p>Try a shorter phrase or clear the current filters.</p><button type="button" onClick={reset}>Clear search and filters</button></section> :
      <div className="glossary-list">{Object.entries(grouped).map(([letter, entries]) => <section className="glossary-letter-group" key={letter} id={`glossary-letter-${letter}`} aria-labelledby={`glossary-heading-${letter}`}><h2 id={`glossary-heading-${letter}`}>{letter}</h2><div className="glossary-entries">{entries.map((entry) => {
        const open = expandedId === entry.id;
        return <article className={`glossary-entry${open ? " is-open" : ""}`} key={entry.id} id={`glossary-${entry.id}`}>
          <button className="glossary-term" type="button" aria-expanded={open} aria-controls={`glossary-panel-${entry.id}`} onClick={() => setExpandedId(open ? null : entry.id)}><span><strong>{entry.term}</strong><small>{entry.category}</small></span><span aria-hidden="true" className="glossary-chevron">{open ? "−" : "+"}</span></button>
          <div className="glossary-panel" id={`glossary-panel-${entry.id}`} hidden={!open}><p className="glossary-short">{entry.short}</p><p>{entry.technical}</p><div className="glossary-related"><strong>Related terms</strong>{entry.related.map((relatedId) => {
            const related = protocolGlossary.find((candidate) => candidate.id === relatedId);
            return related ? <button type="button" key={relatedId} onClick={() => openRelated(relatedId)}>{related.term}</button> : null;
          })}</div><a className="glossary-source" href={entry.source.href} target="_blank" rel="noreferrer">{entry.source.label}<ArrowUpRight size={14} /></a></div>
        </article>;
      })}</div></section>)}</div>}
    <footer className="glossary-footer">Definitions are a quick reference, not a substitute for protocol specifications. Network parameters and implementation details can differ by release or network.</footer>
  </main>;
}
