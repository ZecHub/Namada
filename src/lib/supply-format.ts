const units = [
  { value: 1_000_000_000, suffix: "B" },
  { value: 1_000_000, suffix: "M" },
  { value: 1_000, suffix: "K" },
];

/**
 * Chart values are already whole tokens: NAM is stored with its 6 decimals
 * applied, and every other asset is divided by 1,000,000 by the chart because
 * the data file holds IBC amounts in micro-denoms (uatom, uosmo, uusdc ...).
 * Format them as they are; scaling non-NAM values up again shows IBC supplies
 * 1,000,000x too large.
 */
export function formatSupplyAmount(value: number, _tokenId?: string): string {
  if (!Number.isFinite(value)) return "—";
  const amount = value;
  const unit = units.find(({ value: threshold }) => Math.abs(amount) >= threshold);
  if (!unit) return amount.toLocaleString("en-US", { maximumFractionDigits: 1 });
  return `${(amount / unit.value).toLocaleString("en-US", {
    maximumFractionDigits: 1,
  })}${unit.suffix}`;
}
