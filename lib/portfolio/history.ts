export type PortfolioHistory = { date: string; value: number };
const CURRENT = "portfolio-history";
const LEGACY = "portfolioHistory";

function readHistory(key: string): PortfolioHistory[] {
  const raw = localStorage.getItem(key);
  if (raw === null) return [];
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed) || !parsed.every(row => row && typeof row.date === "string" && typeof row.value === "number" && Number.isFinite(row.value))) {
    throw new Error(`Invalid portfolio history in ${key}; existing data was not overwritten.`);
  }
  return parsed as PortfolioHistory[];
}

// Keep legacy data intact. On duplicate dates, the current key takes precedence.
export function readPortfolioHistory(): PortfolioHistory[] {
  const byDate = new Map<string, PortfolioHistory>();
  for (const row of [...readHistory(LEGACY), ...readHistory(CURRENT)]) byDate.set(row.date, row);
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export function writePortfolioSnapshot(value: number): PortfolioHistory[] {
  if (!Number.isFinite(value)) throw new Error("Invalid portfolio value.");
  const history = readPortfolioHistory();
  const date = new Date().toISOString().slice(0, 10);
  const updated = [...history.filter(row => row.date !== date), { date, value }]
    .sort((a, b) => a.date.localeCompare(b.date));
  localStorage.setItem(CURRENT, JSON.stringify(updated));
  return updated;
}
