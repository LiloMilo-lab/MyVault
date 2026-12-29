import { useEffect, useState } from "react";
import { readPortfolioHistory, writePortfolioSnapshot, type PortfolioHistory } from "@/lib/portfolio/history";
export type { PortfolioHistory } from "@/lib/portfolio/history";

export function usePortfolioHistory(totalAssetValue: number, assetsLoaded = true) {
  const [history, setHistory] = useState<PortfolioHistory[]>([]);
  useEffect(() => {
    if (!assetsLoaded) return;
    try {
      // Preserve the previous behavior of not recording an empty portfolio.
      setHistory(totalAssetValue === 0 ? readPortfolioHistory() : writePortfolioSnapshot(totalAssetValue));
    } catch (error) {
      console.error("Portfolio history could not be read or saved:", error);
    }
  }, [totalAssetValue, assetsLoaded]);
  return history;
}
