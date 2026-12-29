import { writePortfolioSnapshot } from "./history";

// Compatibility wrapper for existing callers; use the same storage key everywhere.
export function savePortfolioHistory(value: number) {
  writePortfolioSnapshot(value);
}
