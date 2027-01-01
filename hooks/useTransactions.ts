"use client";
import { useCallback, useEffect, useState, useSyncExternalStore, type Dispatch, type SetStateAction } from "react";
import type { Transaction } from "@/types/transaction";

// One shared in-tab snapshot, rather than a separate copy for every hook call.
const EMPTY: Transaction[] = [];
let snapshot: Transaction[] = EMPTY;
let loaded = false;
let blocked = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach(listener => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};
const getSnapshot = () => snapshot;
const getServerSnapshot = () => EMPTY;
function read() {
  try {
    const raw = localStorage.getItem("transactions");
    if (raw === null) snapshot = EMPTY;
    else {
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed) || !parsed.every(t => t && typeof t === "object" && typeof t.amount === "number" && Number.isFinite(t.amount) && (["Income", "Expense", "Opening", "Investment"].includes(t.type)) && typeof t.date === "string" && typeof t.category === "string")) throw new Error("Invalid transaction data");
      snapshot = parsed.map(t => ({ ...t, account: t.account ?? "Cash", currency: t.currency ?? "IDR", notes: t.notes ?? "" })) as Transaction[];
    }
    blocked = false;
  } catch (error) {
    blocked = true;
    console.error("Transactions could not be loaded; writes are blocked.", error);
  }
  loaded = true;
  notify();
}
export function useTransactions() {
  const transactions = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    // Refresh on remount after changes made while this hook was unmounted.
    read();
    setMounted(true);
    const onStorage = (event: StorageEvent) => {
      if (event.storageArea === localStorage && (event.key === "transactions" || event.key === null)) read();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  const setTransactions: Dispatch<SetStateAction<Transaction[]>> = useCallback((update) => {
    if (!loaded || blocked) { window.alert("Transactions could not be loaded. Changes were not saved. Keep your backup and reload."); return; }
    const next = typeof update === "function" ? update(snapshot) : update;
    if (snapshot.some(t => t.type === "Investment" && !next.some(n => n.id === t.id && JSON.stringify(n) === JSON.stringify(t)))) { window.alert("Linked investment transactions cannot be edited or deleted here."); return; }
    try {
      localStorage.setItem("transactions", JSON.stringify(next));
      snapshot = next;
      notify();
    } catch (error) {
      console.error("Transaction save failed", error);
      window.alert("Could not save transactions. Your changes were not saved.");
    }
  }, []);
  return { transactions, setTransactions, mounted };
}
