import { useState } from "react";
import { Link } from "react-router-dom";
import { maspStages, nextMaspStage } from "../lib/masp-lifecycle";

export default function MaspVisualizer() {
  const [index, setIndex] = useState(0);
  const [advanced, setAdvanced] = useState(false);
  const stage = maspStages[index];
  return <main className="feature-page section-wrap masp-page">
    <Link to="/">← Dashboard</Link>
    <header><span className="section-kicker">Educational simulation · not a transaction</span><h1>How a shielded transfer works</h1><p>Follow a simplified note from Alice to Bob. This visualization creates no wallet data and runs no cryptography.</p></header>
    <div className="masp-flow" aria-label="Illustrative shielded transaction flow">
      {maspStages.map((item, itemIndex) => <button type="button" key={item.id} aria-current={itemIndex === index ? "step" : undefined} className={itemIndex === index ? "is-current" : ""} onClick={() => setIndex(itemIndex)}>{itemIndex + 1}. {item.title.split(". ")[1]}</button>)}
    </div>
    <section className={`feature-card masp-stage masp-focus-${stage.focus}`} aria-live="polite">
      <div className="masp-actors"><span className={index === 0 ? "is-current" : ""}>Alice · wallet</span><span className="masp-arrow" aria-hidden="true">→</span><span className={index === 3 ? "is-current" : ""}>Namada · verification</span><span className="masp-arrow" aria-hidden="true">→</span><span className={index === 4 ? "is-current" : ""}>Bob · wallet sync</span></div>
      <span className="section-kicker">Step {index + 1} of {maspStages.length}</span><h2>{stage.title}</h2>
      <p>{advanced ? stage.advanced : stage.simplified}</p>
      <div className="masp-details"><p><b>What stays private</b><br />{stage.privateData}</p><p><b>What the network verifies</b><br />{stage.networkChecks}</p></div>
      <label className="masp-mode"><input type="checkbox" checked={advanced} onChange={(event) => setAdvanced(event.target.checked)} /> Show advanced explanation</label>
      <div className="masp-controls"><button type="button" disabled={index === 0} onClick={() => setIndex((current) => nextMaspStage(current, -1))}>Previous step</button><button type="button" disabled={index === maspStages.length - 1} onClick={() => setIndex((current) => nextMaspStage(current, 1))}>Next step</button></div>
    </section>
    <p className="feature-note">Privacy is not absolute: wallet synchronization, network metadata, user behavior, and implementation details can affect privacy. See <a href="https://docs.namada.net/users/shielded-accounts" target="_blank" rel="noreferrer">Namada shielded-account documentation</a> and the <a href="https://github.com/namada-net/masp" target="_blank" rel="noreferrer">MASP implementation</a>.</p>
  </main>;
}
