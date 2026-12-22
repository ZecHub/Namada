import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { buildCliCommand, cliOperations } from "../lib/cli-command-builder";

export default function CliCommandBuilder() {
  const [operationId, setOperationId] = useState(cliOperations[0].id);
  const [values, setValues] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);
  const operation = cliOperations.find((item) => item.id === operationId) ?? cliOperations[0];
  const result = useMemo(() => buildCliCommand(operation, values), [operation, values]);
  const categories = [...new Set(cliOperations.map((item) => item.category))];
  async function copyCommand() {
    if (!result.command) return;
    await navigator.clipboard.writeText(result.command);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return <main className="feature-page section-wrap">
    <Link to="/">← Dashboard</Link>
    <header><span className="section-kicker">Developer tool</span><h1>Namada CLI command builder</h1><p>Build documented, read-only query commands to run in your own trusted terminal.</p></header>
    <div className="feature-workspace">
      <section className="feature-card">
        <label>Category<select value={operation.category} onChange={(event) => setOperationId(cliOperations.find((item) => item.category === event.target.value)?.id ?? operation.id)}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
        <label>Operation<select value={operationId} onChange={(event) => setOperationId(event.target.value)}>{cliOperations.filter((item) => item.category === operation.category).map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
        {operation.parameters.map((parameter) => <label key={parameter.name}>{parameter.label}{parameter.required && <span aria-hidden="true"> *</span>}<input value={values[parameter.name] ?? ""} placeholder={parameter.placeholder} onChange={(event) => setValues((current) => ({ ...current, [parameter.name]: event.target.value }))} autoComplete="off" /></label>)}
        <p className="feature-note">This builder never asks for a password, seed phrase, private key, or signing authorization.</p>
      </section>
      <section className="feature-card" aria-live="polite"><h2>Generated command</h2><pre className="command-output">{result.command || "Complete the required fields to generate a command."}</pre><button type="button" disabled={!result.command} onClick={() => void copyCommand()}>{copied ? "Copied" : "Copy command"}</button>{result.missing.length > 0 && <p role="status">Required: {result.missing.join(", ")}</p>}<h3>What it does</h3><p>{operation.explanation}</p><h3>Example</h3><code>{operation.example}</code><p>Requires the Namada CLI and a configured node. This command only queries public state.</p><a href="https://docs.namada.net/users/query" target="_blank" rel="noreferrer">Namada query documentation ↗</a></section>
    </div>
  </main>;
}
