import { SUPPORTED_CURRENCIES } from "@/types/currency";

// Only accept complete IDR-based rate sets, so a partial API response cannot
// replace a working cache. Cross rates are derived via IDR by convertCurrency.
export function isCompleteRates(value: unknown): value is Record<string, number> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const rates = value as Record<string, unknown>;
  return SUPPORTED_CURRENCIES.every(currency => {
    const direct = rates[`${currency}_IDR`];
    const inverse = rates[`IDR_${currency}`];
    return typeof direct === "number" && Number.isFinite(direct) && direct > 0 &&
      typeof inverse === "number" && Number.isFinite(inverse) && inverse > 0;
  });
}
