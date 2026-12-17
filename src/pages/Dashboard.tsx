import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
  type KeyboardEvent,
} from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  Menu,
  Shield,
  X,
} from "lucide-react";
import { DATA_URL } from "../components/lib/chart/data-url";
import NamadaChart from "../components/Charts/Namada/NamadaChart";
import useExportDashboardAsPNG from "../components/hooks/useExportDashboardAsPNG";
import { getLastUpdatedDate } from "../components/lib/chart/helpers";
import { safeHttpsUrl } from "../lib/safe-url";
import { normalizeSupplyData } from "../lib/supply-normalization";
import {
  fetchJson,
  useIndependentSources,
  type SourceStatus,
} from "../lib/source-loader";
import ProposalStatusBadge from "../components/ProposalStatusBadge";
import { classifyProposalStatus } from "../lib/proposal-status";
import {
  fetchCurrentGovernance,
  NAMADA_INDEXER_BASE_URL,
  reconcileProposals,
  type ProposalSnapshot,
} from "../lib/proposal-reconciliation";
import { getTabValueForKey } from "../lib/tab-navigation";

type Validator = {
  Name?: string;
  Address?: string;
  Commission?: string;
  Max_Change?: string;
  Epoch?: string;
  Website?: string;
  Description?: string;
  Email?: string;
  Discord?: string;
  Avatar?: string;
};
type ProtocolData = {
  Governance_Parameters?: Record<string, unknown>[];
  Public_Goods_Funding_Parameters?: Record<string, unknown>[];
  Protocol_Parameters?: Record<string, unknown>[];
  Proof_Of_Stake_Parameters?: Record<string, unknown>[];
  Proof_Of_Stake_Parmeters?: Record<string, unknown>[];
  IBC_Parameters?: Record<string, unknown>[];
};
type RewardPoint = {
  Date: string;
  Staked_Ratio: string;
  Annual_Staking_Rewards_Ratio: string;
  Inflation_Rate: string;
};

type MarketPrice = {
  namada?: { usd?: number; btc?: number; usd_market_cap?: number };
};

function isMarketPrice(value: unknown): value is MarketPrice {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const namada = (value as Record<string, unknown>).namada;
  if (!namada || typeof namada !== "object" || Array.isArray(namada)) return false;
  const prices = namada as Record<string, unknown>;
  return [prices.usd, prices.btc, prices.usd_market_cap].some(
    (field) => typeof field === "number" && Number.isFinite(field),
  );
}

const marketLoaders = {
  price: (signal: AbortSignal) =>
    fetchJson<MarketPrice>(
      "https://api.coingecko.com/api/v3/simple/price?ids=namada&vs_currencies=usd,btc&include_market_cap=true",
      signal,
      isMarketPrice,
    ),
  supply: async (signal: AbortSignal) => {
    const data = await fetchJson<unknown[]>(
      DATA_URL.namadaSupplyUrl,
      signal,
      (value): value is unknown[] => Array.isArray(value),
    );
    const records = normalizeSupplyData(data).records;
    if (!records.length) throw new Error("No valid supply records were returned");
    return records;
  },
};

const protocolLoaders = {
  protocol: (signal: AbortSignal) =>
    fetchJson<ProtocolData[]>("/data/protocol_parameters.json", signal, (value): value is ProtocolData[] =>
      Array.isArray(value) && value.every((row) => row && typeof row === "object"),
    ),
};

const validatorLoaders = {
  validators: (signal: AbortSignal) =>
    fetchJson<Validator[]>("/data/zechub.json", signal, (value): value is Validator[] =>
      Array.isArray(value) && value.every((row) => row && typeof row === "object"),
    ),
};

function formatParameter(value: unknown, key: string) {
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number" && /rate|ratio/i.test(key))
    return `${value * 100}%`;
  return String(value ?? "—");
}
function ParameterCard({
  title,
  values,
  status,
}: {
  title: string;
  values?: Record<string, unknown>;
  status: SourceStatus;
}) {
  if (!values)
    return (
      <div className="parameter-card">
        <h3>{title}</h3>
        {status === "loading" ? (
          <p className="dashboard-loading">Loading…</p>
        ) : (
          <p className="participation-empty">
            {status === "error"
              ? "Unavailable"
              : status === "empty"
                ? "No data returned"
                : status === "stale"
                  ? "No saved value available"
                  : "No data available"}
          </p>
        )}
      </div>
    );
  const entries = Object.entries(values).filter(
    ([key]) =>
      ![
        "VP_allowlist",
        "Transactions_allowlist",
        "Protocol_Parameters",
      ].includes(key),
  );
  return (
    <div className="parameter-card">
      <h3>{title}</h3>
      <div className="parameter-rows">
        {entries.map(([key, value]) => (
          <div className="parameter-row" key={key}>
            <span>{key.replace(/_/g, " ")}</span>
            <b>{formatParameter(value, key)}</b>
          </div>
        ))}
      </div>
    </div>
  );
}
function ProtocolParameters() {
  const { states, retry } = useIndependentSources(protocolLoaders);
  const data = states.protocol.data?.[0] ?? null;
  const protocol = data?.Protocol_Parameters?.[0];
  const vpAllowlist = protocol?.VP_allowlist as string[] | undefined;
  const transactionsAllowlist = protocol?.Transactions_allowlist as
    | string[]
    | undefined;
  const feeParameters = protocol?.Protocol_Parameters as unknown[] | undefined;
  return (
    <section className="protocol-parameters section-wrap">
      <div className="parameters-heading">
        <div>
          <span className="section-kicker">Complete snapshot</span>
          <h2>Protocol parameters</h2>
        </div>
        <span className="directory-note">Source: Namada data registry</span>
      </div>
      <div className="parameters-grid">
        {states.protocol.status === "error" && <p className="dashboard-error" role="status">Protocol parameters are unavailable. <button type="button" onClick={() => void retry("protocol")}>Retry</button></p>}
        {states.protocol.status === "stale" && <p className="dashboard-error" role="status">Showing saved protocol parameters; the latest refresh failed. <button type="button" onClick={() => void retry("protocol")}>Retry</button></p>}
        {states.protocol.status === "empty" && <p className="participation-empty">No protocol parameters were returned.</p>}
        <ParameterCard
          title="Governance Parameters"
          values={data?.Governance_Parameters?.[0]}
          status={states.protocol.status}
        />
        <ParameterCard
          title="Public Goods Funding"
          values={data?.Public_Goods_Funding_Parameters?.[0]}
          status={states.protocol.status}
        />
        <ParameterCard
          title="Protocol Parameters"
          values={protocol}
          status={states.protocol.status}
        />
        <ParameterCard
          title="Proof of Stake"
          values={
            data?.Proof_Of_Stake_Parameters?.[0] ??
            data?.Proof_Of_Stake_Parmeters?.[0]
          }
          status={states.protocol.status}
        />
        <ParameterCard
          title="IBC Parameters"
          values={data?.IBC_Parameters?.[0]}
          status={states.protocol.status}
        />
      </div>
      <div className="parameter-details-grid">
        {vpAllowlist && (
          <details>
            <summary>
              VP allowlist <span>{vpAllowlist.length} entries</span>
            </summary>
            <code>{vpAllowlist.join("\n")}</code>
          </details>
        )}
        {transactionsAllowlist && (
          <details>
            <summary>
              Transactions allowlist{" "}
              <span>{transactionsAllowlist.length} entries</span>
            </summary>
            <code>{transactionsAllowlist.join("\n")}</code>
          </details>
        )}
        {feeParameters && (
          <details>
            <summary>
              Address fee parameters <span>{feeParameters.length} entries</span>
            </summary>
            <code>{JSON.stringify(feeParameters, null, 2)}</code>
          </details>
        )}
      </div>
    </section>
  );
}

export function RewardsChart() {
  const [rows, setRows] = useState<RewardPoint[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [metric, setMetric] = useState<
    "Staked_Ratio" | "Annual_Staking_Rewards_Ratio" | "Inflation_Rate"
  >("Annual_Staking_Rewards_Ratio");
  const [range, setRange] = useState<"14" | "30" | "90" | "all">("14");
  const loadRewards = useCallback(() => {
    setLoading(true);
    setLoadError(false);
    fetch(DATA_URL.namadaRewardUrl)
      .then((response) => {
        if (!response.ok) throw new Error(`Request failed (${response.status})`);
        return response.json();
      })
      .then((data: RewardPoint[]) => {
        if (!Array.isArray(data)) throw new Error("Unexpected reward data");
        setRows(data);
      })
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => loadRewards(), [loadRewards]);
  const visible = range === "all" ? rows : rows.slice(-Number(range));
  const value = (row: RewardPoint) => Number(row[metric]) * 100;
  const max = Math.max(...visible.map(value), 1);
  const latest = rows[rows.length - 1];
  const ticks = [
    max,
    Math.round(max * 0.75 * 100) / 100,
    Math.round(max * 0.5 * 100) / 100,
    Math.round(max * 0.25 * 100) / 100,
    0,
  ];
  const labels = {
    Staked_Ratio: "Staked ratio",
    Annual_Staking_Rewards_Ratio: "Annual staking rewards",
    Inflation_Rate: "Inflation rate",
  };
  return (
    <div className="reward-chart-card">
      <div className="reward-chart-heading">
        <div>
          <span className="metric-label">Staking economics</span>
          <h3>Staked ratio, rewards & inflation</h3>
        </div>
        <div className="reward-filters">
          <label>
            Metric{" "}
            <select
              value={metric}
              onChange={(event) =>
                setMetric(event.target.value as typeof metric)
              }
            >
              <option value="Annual_Staking_Rewards_Ratio">
                Annual rewards
              </option>
              <option value="Staked_Ratio">Staked ratio</option>
              <option value="Inflation_Rate">Inflation rate</option>
            </select>
          </label>
          <label>
            Days{" "}
            <select
              value={range}
              onChange={(event) => setRange(event.target.value as typeof range)}
            >
              <option value="7">Last 7 days</option>
              <option value="14">Last 14 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
              <option value="all">All history</option>
            </select>
          </label>
        </div>
      </div>
      {loadError ? (
        <p className="dashboard-error" role="status">
          Staking rewards data is unavailable. <button type="button" onClick={loadRewards}>Retry</button>
        </p>
      ) : loading ? (
        <p className="dashboard-loading" role="status">Loading staking rewards…</p>
      ) : visible.length ? (
        <>
          <div
            className={`axis-chart reward-axis-chart${range === "all" ? " is-expanded" : ""}`}
          >
            <div className="y-axis">
              {ticks.map((tick) => (
                <span key={tick}>{tick.toFixed(2)}%</span>
              ))}
            </div>
            <div className="plot-area">
              <div className="grid-lines">
                {ticks.map((tick) => (
                  <i key={tick} />
                ))}
              </div>
              <div className="participation-bars">
                {visible.map((row) => (
                  <div className="participation-bar-column" key={row.Date}>
                    <div
                      className="participation-bar"
                      style={{
                        height: `${Math.max(2, (value(row) / max) * 100)}%`,
                      }}
                      title={`${row.Date}: ${value(row).toFixed(3)}%`}
                    />
                    <small>{row.Date.slice(0, 7)}</small>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="axis-labels">
            <span>Date</span>
            <span>{labels[metric]} (%)</span>
          </div>
          <div className="reward-summary">
            <div>
              <span>Current {labels[metric].toLowerCase()}</span>
              <b>{latest ? `${value(latest).toFixed(3)}%` : "—"}</b>
            </div>
            <div>
              <span>Latest snapshot</span>
              <b>{latest?.Date || "—"}</b>
            </div>
            <div>
              <span>Data points</span>
              <b>{rows.length}</b>
            </div>
          </div>
        </>
      ) : (
        <div className="participation-empty">Loading rewards data…</div>
      )}
    </div>
  );
}

function MarketMetrics() {
  const { states, retryFailed } = useIndependentSources(marketLoaders);
  const price = states.price.data;
  const supplyRows = states.supply.data ?? [];
  const latest = supplyRows[supplyRows.length - 1];
  const namada = latest?.Total_Supply.find((token) => token.id === "Namada");
  const totalSupply = namada ? Number(namada.totalSupply) : 0;
  const usd = price?.namada?.usd;
  const btc = price?.namada?.btc;
  const isPriceLoading = states.price.status === "loading";
  const isSupplyLoading = states.supply.status === "loading";
  const hasFailures = [states.price, states.supply].some(
    (state) => state.status === "error" || state.status === "stale",
  );
  return (
    <section className="charts-workspace section-wrap">
      <div className="metrics-heading">
        <div>
          <span className="section-kicker">Market & network analytics</span>
          <h2>Namada metrics</h2>
        </div>
        <span className="directory-note">
          Price source: CoinGecko · supply source: Namada
        </span>
      </div>
      {hasFailures && (
        <p className="dashboard-error" role="status">
          {states.price.status === "error" || states.price.status === "stale"
            ? "Price data is unavailable. "
            : ""}
          {states.supply.status === "error" || states.supply.status === "stale"
            ? "Supply data is unavailable. "
            : ""}
          <button type="button" onClick={retryFailed}>
            Retry unavailable sources
          </button>
        </p>
      )}
      <div className="metric-cards">
        <div>
          <span>Market cap</span>
          <b>
            {typeof usd === "number" && Number.isFinite(usd) && totalSupply > 0
              ? `$${(usd * totalSupply).toLocaleString(undefined, { maximumFractionDigits: 0 })}`
              : isPriceLoading || isSupplyLoading
                ? "Loading…"
                : "Unavailable"}
          </b>
        </div>
        <div>
          <span>Circulation</span>
          <b>
            {totalSupply
              ? `${totalSupply.toLocaleString(undefined, { maximumFractionDigits: 0 })} NAM`
              : isSupplyLoading
                ? "Loading…"
                : "Unavailable"}
          </b>
        </div>
        <div>
          <span>Market price (USD)</span>
          <b>
            {typeof usd === "number" && Number.isFinite(usd)
              ? `$${usd.toFixed(6)}`
              : isPriceLoading
                ? "Loading…"
                : "Unavailable"}
          </b>
        </div>
        <div>
          <span>Market price (BTC)</span>
          <b>
            {typeof btc === "number" && Number.isFinite(btc)
              ? btc.toFixed(10)
              : isPriceLoading
                ? "Loading…"
                : "Unavailable"}
          </b>
        </div>
      </div>
    </section>
  );
}

function SourceChartsWorkspace() {
  const { handleSaveToPng } = useExportDashboardAsPNG();
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    getLastUpdatedDate(DATA_URL.shieldedUrl, controller.signal)
      .then((date) => setLastUpdated(date ? new Date(date) : null))
      .catch(() => setLastUpdated(null));
    return () => controller.abort();
  }, []);

  return (
    <div className="source-charts-workspace">
      <MarketMetrics />
      <NamadaChart
        lastUpdated={lastUpdated ?? new Date()}
        handleSaveToPng={handleSaveToPng}
        showMetrics={false}
      />
    </div>
  );
}

const governanceLoaders = {
  live: async (signal: AbortSignal) =>
    (await fetchCurrentGovernance(fetch, NAMADA_INDEXER_BASE_URL, signal))
      .snapshot,
  summary: (signal: AbortSignal) =>
    fetchJson<ProposalSnapshot[]>(DATA_URL.proposalsUrl, signal, (value): value is ProposalSnapshot[] =>
      Array.isArray(value) && value.every((row) => row && typeof row === "object" && Array.isArray(row.Proposal)),
    ),
  details: (signal: AbortSignal) =>
    fetchJson<ProposalSnapshot[]>(DATA_URL.propsDetailsUrl, signal, (value): value is ProposalSnapshot[] =>
      Array.isArray(value) && value.every((row) => row && typeof row === "object" && Array.isArray(row.Proposal)),
    ),
};

function PaginatedGovernanceProposals({
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  typeFilter,
  setTypeFilter,
}: {
  search: string;
  setSearch: Dispatch<SetStateAction<string>>;
  statusFilter: string;
  setStatusFilter: Dispatch<SetStateAction<string>>;
  typeFilter: string;
  setTypeFilter: Dispatch<SetStateAction<string>>;
}) {
  const { states, retryFailed } = useIndependentSources(governanceLoaders);
  const summarySnapshots = useMemo(() => states.summary.data ?? [], [states.summary.data]);
  const detailSnapshots = useMemo(() => states.details.data ?? [], [states.details.data]);
  const liveSnapshot = states.live.data ?? null;
  const governanceSource = liveSnapshot
    ? "live"
    : states.summary.data || states.details.data
      ? "snapshot"
      : "loading";
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const pageSize = 10;

  const hasGovernanceFailures = Object.values(states).some(
    (state) => state.status === "error" || state.status === "stale",
  );

  const { proposals, conflicts } = useMemo(
    () =>
      liveSnapshot
        ? reconcileProposals([
            {
              name: "namada-indexer",
              authority: 3,
              snapshots: [liveSnapshot],
            },
          ])
        : reconcileProposals([
            { name: "summary", authority: 1, snapshots: summarySnapshots },
            { name: "details", authority: 2, snapshots: detailSnapshots },
          ]),
    [liveSnapshot, summarySnapshots, detailSnapshots],
  );

  useEffect(() => {
    if (conflicts.length && import.meta.env.DEV) {
      console.warn("Conflicting governance proposal fields", conflicts);
    }
  }, [conflicts]);

  const proposalTypes = useMemo(
    () => [...new Set(proposals.map((proposal) => proposal.Type).filter((type): type is string => Boolean(type)))].sort(),
    [proposals],
  );
  const filteredProposals = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase();
    return proposals.filter((proposal) => {
      const matchesSearch = !needle || [
        proposal.id,
        proposal.Content?.title,
        proposal.Author,
      ].some((value) => String(value ?? "").toLocaleLowerCase().includes(needle));
      const matchesStatus =
        statusFilter === "all" ||
        classifyProposalStatus(proposal.Status).category === statusFilter;
      const matchesType = typeFilter === "all" || proposal.Type === typeFilter;
      return matchesSearch && matchesStatus && matchesType;
    });
  }, [proposals, search, statusFilter, typeFilter]);
  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, typeFilter]);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const proposalParam = new URLSearchParams(window.location.search).get("proposal");
    const proposalId = proposalParam ? Number(proposalParam) : NaN;
    if (!Number.isSafeInteger(proposalId)) return;
    const matchingIndex = filteredProposals.findIndex((proposal) => proposal.id === proposalId);
    if (matchingIndex >= 0) {
      setPage(Math.floor(matchingIndex / pageSize) + 1);
      setExpandedId(proposalId);
    }
  }, [filteredProposals]);
  const pageCount = Math.max(1, Math.ceil(filteredProposals.length / pageSize));
  const visible = filteredProposals.slice((page - 1) * pageSize, page * pageSize);
  const toggleProposal = (id: number) => {
    const nextId = expandedId === id ? null : id;
    setExpandedId(nextId);
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (nextId === null) url.searchParams.delete("proposal");
    else url.searchParams.set("proposal", String(nextId));
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  };
  const epoch =
    liveSnapshot?.Last_committed_epoch ??
    Math.max(
      ...summarySnapshots.map((snapshot) => snapshot.Last_committed_epoch || 0),
      ...detailSnapshots.map((snapshot) => snapshot.Last_committed_epoch || 0),
      0,
    );
  const sourceLabel =
    governanceSource === "live"
      ? `Live Namada indexer · ${proposals.length} proposals`
      : governanceSource === "snapshot"
        ? `Historical snapshot · ${proposals.length} proposals`
        : "Loading current governance…";
  return (
    <section className="governance-proposals section-wrap">
      {hasGovernanceFailures && <p className="dashboard-error" role="status">One or more governance sources are unavailable. Successful sources remain visible. <button type="button" onClick={retryFailed}>Retry failed sources</button></p>}
      {governanceSource !== "loading" && proposals.length === 0 && <p className="participation-empty">The governance source returned no proposals.</p>}
      <div className="epoch-banner">
        <span>{governanceSource === "snapshot" ? "Snapshot epoch" : "Current epoch"}</span>
        <b>{epoch || "Loading…"}</b>
        <small>{sourceLabel}</small>
      </div>
      <div className="proposal-filters">
        <label>
          Search proposals
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="ID, title, or author"
          />
        </label>
        <label>
          Status
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
            <option value="rejected">Rejected</option>
            <option value="unknown">Unknown</option>
          </select>
        </label>
        <label>
          Type
          <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
            <option value="all">All types</option>
            {proposalTypes.map((type) => <option key={type} value={type}>{type}</option>)}
          </select>
        </label>
      </div>
      <div className="proposals-table-wrap">
        <table className="proposals-table">
          <thead>
            <tr>
              <th>#</th>
              <th>ID</th>
              <th>Title</th>
              <th>Type</th>
              <th>Author</th>
              <th>Start epoch</th>
              <th>End epoch</th>
              <th>Activation epoch</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((proposal, index) => (
              <Fragment key={proposal.id}>
                <tr
                  key={proposal.id}
                  className={`proposal-table-row${expandedId === proposal.id ? " is-expanded" : ""}`}
                  tabIndex={0}
                  aria-expanded={expandedId === proposal.id}
                  onClick={() => toggleProposal(proposal.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      toggleProposal(proposal.id);
                    }
                  }}
                >
                <td>{(page - 1) * pageSize + index + 1}</td>
                <td>
                  <b>{proposal.id}</b>
                </td>
                <td>{proposal.Content?.title || "—"}</td>
                <td>{proposal.Type}</td>
                <td>
                  <code>{proposal.Author}</code>
                </td>
                <td>{proposal.Start_Epoch}</td>
                <td>{proposal.End_Epoch}</td>
                <td>{proposal.Activation_Epoch}</td>
                <td><ProposalStatusBadge status={proposal.Status} /></td>
                </tr>
                {expandedId === proposal.id && (
                  <tr className="proposal-details-row">
                    <td colSpan={9}>
                      <article className="proposal-details">
                        <div className="proposal-details-heading">
                          <div>
                            <span className="section-kicker">Proposal {proposal.id}</span>
                            <h3>{proposal.Content?.title || proposal.Type}</h3>
                          </div>
                          {safeHttpsUrl(proposal.Content?.["discussions-to"]) && (
                            <a
                              href={safeHttpsUrl(proposal.Content?.["discussions-to"])}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(event) => event.stopPropagation()}
                            >
                              Open discussion ↗
                            </a>
                          )}
                        </div>
                        {proposal.Content?.motivation && (
                          <div className="proposal-detail-block">
                            <h4>Motivation</h4>
                            <p>{proposal.Content.motivation}</p>
                          </div>
                        )}
                        {proposal.Content?.details && (
                          <div className="proposal-detail-block">
                            <h4>Details</h4>
                            <p className="proposal-detail-copy">{proposal.Content.details}</p>
                          </div>
                        )}
                        {proposal.Result && (
                          <div className="proposal-detail-block">
                            <h4>Result</h4>
                            <p>{proposal.Result}</p>
                          </div>
                        )}
                      </article>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
        {!visible.length && governanceSource === "loading" && !hasGovernanceFailures && (
          <p className="dashboard-loading">Loading proposal data…</p>
        )}
      </div>
      {filteredProposals.length > pageSize && (
        <div className="pagination" aria-label="Proposal pagination">
          <span>
            Showing {(page - 1) * pageSize + 1}–
            {Math.min(page * pageSize, filteredProposals.length)} of {filteredProposals.length}
          </span>
          <div>
            <button
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page === 1}
            >
              Previous
            </button>
            <b>
              Page {page} of {pageCount}
            </b>
            <button
              onClick={() =>
                setPage((current) => Math.min(pageCount, current + 1))
              }
              disabled={page === pageCount}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function ValidatorTable() {
  const { states, retry } = useIndependentSources(validatorLoaders);
  const validators = states.validators.data ?? [];
  const validatorStatus = states.validators.status;
  const [expanded, setExpanded] = useState<string | null>(null);
  return (
    <section className="validator-directory section-wrap">
      <div className="directory-heading">
        <div>
          <span className="section-kicker">Operator registry</span>
          <h2>Validator table</h2>
        </div>
        <span className="directory-note">
          <CheckCircle2 size={14} /> Embedded Namada data · click a row to
          expand
        </span>
      </div>
      <div className="validator-table-wrap">
        {validatorStatus === "error" && <p className="dashboard-error" role="status">Validator data is unavailable. <button type="button" onClick={() => void retry("validators")}>Retry</button></p>}
        {validatorStatus === "stale" && <p className="dashboard-error" role="status">Showing saved validator data; the latest refresh failed. <button type="button" onClick={() => void retry("validators")}>Retry</button></p>}
        {validatorStatus === "empty" && <p className="participation-empty">No validators were returned.</p>}
        <table className="validator-table">
          <thead>
            <tr>
              <th>Validator</th>
              <th>Status</th>
              <th>Commission</th>
              <th>Max change</th>
              <th>Epoch</th>
              <th>Website</th>
              <th>
                <span className="sr-only">Expand</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {validators.map((validator) => {
              const key = validator.Address || validator.Name || "validator";
              const isExpanded = expanded === key;
              return (
                <Fragment key={key}>
                  {
                    <tr
                      key={key}
                      className={isExpanded ? "is-expanded" : ""}
                      onClick={() => setExpanded(isExpanded ? null : key)}
                      tabIndex={0}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setExpanded(isExpanded ? null : key);
                        }
                      }}
                    >
                      <td>
                        <span className="table-validator">
                          <span className="validator-avatar">
                            {safeHttpsUrl(validator.Avatar) ? (
                              <img src={safeHttpsUrl(validator.Avatar)} alt="" />
                            ) : (
                              (validator.Name || "V").slice(0, 1)
                            )}
                          </span>
                          <span>
                            <b>{validator.Name || "Validator"}</b>
                            <small>
                              {validator.Address || "Address unavailable"}
                            </small>
                          </span>
                        </span>
                      </td>
                      <td>
                        <span className="status-pill">
                          <i /> Active
                        </span>
                      </td>
                      <td>
                        {validator.Commission
                          ? `${Number(validator.Commission) * 100}%`
                          : "—"}
                      </td>
                      <td>{validator.Max_Change || "—"}</td>
                      <td>{validator.Epoch || "—"}</td>
                      <td>
                        {safeHttpsUrl(validator.Website) ? (
                          <a
                            className="table-link"
                            href={safeHttpsUrl(validator.Website)}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(event) => event.stopPropagation()}
                          >
                            Visit <ArrowUpRight size={13} />
                          </a>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>
                        <button
                          className="expand-button"
                          aria-label={`${isExpanded ? "Collapse" : "Expand"} ${validator.Name || "validator"}`}
                          aria-expanded={isExpanded}
                          onClick={(event) => {
                            event.stopPropagation();
                            setExpanded(isExpanded ? null : key);
                          }}
                        >
                          <ChevronDown size={17} />
                        </button>
                      </td>
                    </tr>
                  }
                  {isExpanded && (
                    <tr className="details-row" key={`${key}-details`}>
                      <td colSpan={7}>
                        <div className="validator-details">
                          <div className="validator-identity">
                            <div className="detail-avatar">
                              {safeHttpsUrl(validator.Avatar) ? (
                                <img src={safeHttpsUrl(validator.Avatar)} alt="" />
                              ) : (
                                (validator.Name || "V").slice(0, 1)
                              )}
                            </div>
                            <div>
                              <h3>{validator.Name || "Validator"}</h3>
                              <p>
                                {validator.Description ||
                                  "Namada network operator"}
                              </p>
                            </div>
                          </div>
                          <div className="detail-panels">
                            <div>
                              <h4>Contact</h4>
                              <p>
                                Email: <b>{validator.Email || "—"}</b>
                              </p>
                              <p>
                                Discord: <b>{validator.Discord || "—"}</b>
                              </p>
                              <p>
                                Website:{" "}
                                {safeHttpsUrl(validator.Website) ? (
                                  <a
                                    href={safeHttpsUrl(validator.Website)}
                                    target="_blank"
                                    rel="noreferrer"
                                  >
                                    {safeHttpsUrl(validator.Website)}
                                  </a>
                                ) : (
                                  <b>—</b>
                                )}
                              </p>
                            </div>
                            <div>
                              <h4>Staking details</h4>
                              <p>
                                Commission: <b>{validator.Commission || "—"}</b>
                              </p>
                              <p>
                                Max change: <b>{validator.Max_Change || "—"}</b>
                              </p>
                              <p>
                                Epoch: <b>{validator.Epoch || "—"}</b>
                              </p>
                            </div>
                          </div>
                          <div className="detail-address">
                            <h4>Address</h4>
                            <code>
                              {validator.Address || "Address unavailable"}
                            </code>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
        {validatorStatus === "loading" && !validators.length && (
          <p className="dashboard-loading">Loading validator data…</p>
        )}
      </div>
    </section>
  );
}

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState("parameters");
  const [menuOpen, setMenuOpen] = useState(false);
  const [proposalSearch, setProposalSearch] = useState("");
  const [proposalStatusFilter, setProposalStatusFilter] = useState("all");
  const [proposalTypeFilter, setProposalTypeFilter] = useState("all");
  const tabButtons = useRef(new Map<string, HTMLButtonElement>());
  const tabs = [
    { id: "parameters", label: "Protocol Parameters" },
    { id: "proposals", label: "Governance Proposals" },
    { id: "validator", label: "Validator" },
    { id: "charts", label: "Charts" },
  ];
  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    value: string,
  ) => {
    const nextValue = getTabValueForKey(
      value,
      tabs.map((tab) => tab.id),
      event.key,
    );
    if (!nextValue) return;
    event.preventDefault();
    setActiveTab(nextValue);
    tabButtons.current.get(nextValue)?.focus();
  };
  return (
    <div className="dashboard-page">
      <header className="site-header dashboard-header">
        <a className="brand" href="/" aria-label="Namada ZecHub dashboard">
          <span className="brand-mark">
            <Shield size={19} fill="currentColor" />
          </span>
          <span>
            ZecHub <em>/</em> Namada
          </span>
        </a>
        <nav
          className={menuOpen ? "main-nav open" : "main-nav"}
          aria-label="Primary navigation"
        >
          <a href="/learn" onClick={() => setMenuOpen(false)}>
            Learn
          </a>
          <a href="/" onClick={() => setMenuOpen(false)}>
            Dashboard
          </a>
          <a href="/learn#participate" onClick={() => setMenuOpen(false)}>
            Participate
          </a>
          <a href="/learn#build" onClick={() => setMenuOpen(false)}>
            Build
          </a>
          <a href="https://zechub.wiki" target="_blank" rel="noreferrer">
            ZecHub <ArrowUpRight size={13} />
          </a>
        </nav>
        <div className="header-actions">
          <a
            className="text-link"
            href="https://bounties.zechub.wiki"
            target="_blank"
            rel="noreferrer"
          >
            Bounties <ArrowUpRight size={15} />
          </a>
          <button
            className="menu-button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <main className="dashboard-main">
        <div className="dashboard-intro section-wrap">
          <span className="section-kicker">Namada network data</span>
          <h1>Namada Governance Dashboard</h1>
          <p>
            Supply, governance, protocol parameters, and validator snapshots for
            the Namada network.
          </p>
        </div>
        <div className="dashboard-view" data-view={activeTab}>
          <nav
            className="dashboard-tabs"
            role="tablist"
            aria-label="Dashboard sections"
            aria-orientation="horizontal"
          >
            {tabs.map((tab) => (
              <button
                key={tab.id}
                ref={(element) => {
                  if (element) tabButtons.current.set(tab.id, element);
                  else tabButtons.current.delete(tab.id);
                }}
                id={`dashboard-tab-${tab.id}`}
                type="button"
                role="tab"
                className={activeTab === tab.id ? "active" : ""}
                onClick={() => setActiveTab(tab.id)}
                aria-selected={activeTab === tab.id}
                aria-controls={`dashboard-panel-${tab.id}`}
                tabIndex={activeTab === tab.id ? 0 : -1}
                onKeyDown={(event) => handleTabKeyDown(event, tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </nav>
          {tabs.map((tab) => (
            <div
              key={tab.id}
              id={`dashboard-panel-${tab.id}`}
              role="tabpanel"
              aria-labelledby={`dashboard-tab-${tab.id}`}
              tabIndex={0}
              hidden={activeTab !== tab.id}
            >
              {activeTab === tab.id && tab.id === "parameters" && (
                <ProtocolParameters />
              )}
              {activeTab === tab.id && tab.id === "proposals" && (
                <PaginatedGovernanceProposals
                  search={proposalSearch}
                  setSearch={setProposalSearch}
                  statusFilter={proposalStatusFilter}
                  setStatusFilter={setProposalStatusFilter}
                  typeFilter={proposalTypeFilter}
                  setTypeFilter={setProposalTypeFilter}
                />
              )}
              {activeTab === tab.id && tab.id === "validator" && (
                <ValidatorTable />
              )}
              {activeTab === tab.id && tab.id === "charts" && (
                <SourceChartsWorkspace />
              )}
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

export { PaginatedGovernanceProposals };
