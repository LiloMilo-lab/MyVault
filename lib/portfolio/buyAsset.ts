import type { Asset } from "@/hooks/useAssets";
import type { Transaction } from "@/types/transaction";
import type { Account } from "@/types/account";
import { calculateAccountBalances } from "@/lib/accounts/calculateAccountBalances";

// Both collections are stored locally. Write together, roll back on failure,
// then notify the existing collection hooks in this tab.
export function buyAsset(account: Account, rates: Record<string, number>, cost: number, date: string, update: (assets: Asset[]) => Asset[], name: string) {
  const rawA = localStorage.getItem("assets"), rawT = localStorage.getItem("transactions");
  const assets: Asset[] = rawA ? JSON.parse(rawA) : [];
  const transactions: Transaction[] = rawT ? JSON.parse(rawT) : [];
  const accounts: Account[] = JSON.parse(localStorage.getItem("accounts") || "[]");
  if (!Array.isArray(assets) || !Array.isArray(transactions) || !Array.isArray(accounts)) throw new Error("Invalid stored data.");
  const current = calculateAccountBalances(accounts.map(a => ({...a, currency: a.currency ?? "IDR", balance: a.balance ?? 0})), transactions.map(t => ({...t, currency: t.currency ?? "IDR", account: t.account ?? "Cash"})), rates).find(a => a.id === account.id && a.name === account.name);
  if (!current || current.currency !== "IDR") throw new Error("Choose an IDR account.");
  if (!Number.isFinite(cost) || cost <= 0 || current.balance < cost) throw new Error("Insufficient account balance or invalid cost.");
  const next = update(assets);
  const id = Math.max(Date.now(), ...transactions.map(t => t.id + 1));
  const transaction: Transaction = { id, type: "Investment", amount: cost, category: "Asset purchase", date, account: account.name, currency: "IDR", notes: `Buy ${name} (linked; read-only)` };
  try {
    localStorage.setItem("assets", JSON.stringify(next));
    localStorage.setItem("transactions", JSON.stringify([...transactions, transaction]));
  } catch (e) {
    if (rawA === null) localStorage.removeItem("assets"); else localStorage.setItem("assets", rawA);
    if (rawT === null) localStorage.removeItem("transactions"); else localStorage.setItem("transactions", rawT);
    throw e;
  }
  window.dispatchEvent(new StorageEvent("storage", { key: "assets", storageArea: localStorage }));
  window.dispatchEvent(new StorageEvent("storage", { key: "transactions", storageArea: localStorage }));
}
