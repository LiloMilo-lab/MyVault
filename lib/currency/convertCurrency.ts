import { CurrencyCode } from "@/types/currency";
import { DEFAULT_EXCHANGE_RATES } from "./defaultExchangeRates";

// Rates are expressed as units of the destination currency per source unit.
function validRate(value: number | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function rateFor(from: CurrencyCode, to: CurrencyCode, rates: Record<string, number>): number | undefined {
  if (from === to) return 1;
  const direct = rates[`${from}_${to}`];
  if (validRate(direct)) return direct;
  const inverse = rates[`${to}_${from}`];
  if (validRate(inverse)) return 1 / inverse;
  return undefined;
}

export function convertCurrency(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode,
  rates: Record<string, number>
): number {
  if (!Number.isFinite(amount)) throw new Error("Invalid currency amount.");
  if (from === to) return amount;

  // Prefer the supplied rates, including cross-currency conversion via IDR.
  const direct = rateFor(from, to, rates);
  if (direct !== undefined) return amount * direct;
  const toIDR = rateFor(from, "IDR", rates);
  const fromIDR = rateFor("IDR", to, rates);
  if (toIDR !== undefined && fromIDR !== undefined) return amount * toIDR * fromIDR;

  // A missing live rate must not silently turn a balance into zero.
  const fallback = rateFor(from, to, DEFAULT_EXCHANGE_RATES);
  const fallbackToIDR = rateFor(from, "IDR", DEFAULT_EXCHANGE_RATES);
  const fallbackFromIDR = rateFor("IDR", to, DEFAULT_EXCHANGE_RATES);
  if (fallback !== undefined) return amount * fallback;
  if (fallbackToIDR !== undefined && fallbackFromIDR !== undefined) return amount * fallbackToIDR * fallbackFromIDR;
  throw new Error(`No exchange rate available for ${from} to ${to}.`);
}
