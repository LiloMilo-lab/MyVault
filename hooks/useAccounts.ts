"use client";
import { useEffect, useMemo, useState, useSyncExternalStore, useCallback, type Dispatch, type SetStateAction } from "react";
import { useTransactions } from "./useTransactions";
import { useExchangeRates } from "./useExchangeRates";
import { Account } from "@/types/account";
import { calculateAccountBalances } from "@/lib/accounts/calculateAccountBalances";

const empty: Account[] = [];
let snapshot: Account[] = empty;
let loaded = false, blocked = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach(fn => fn());
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
const getSnapshot = () => snapshot;
const serverSnapshot = () => empty;
function read() {
  try {
    const raw = localStorage.getItem("accounts");
    const parsed: unknown = raw === null ? [] : JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.every(a => a && typeof a.id === "number" && typeof a.name === "string" && typeof a.type === "string")) throw new Error("Invalid accounts");
    snapshot = parsed.map(a => ({ ...a, currency: a.currency ?? "IDR", balance: a.balance ?? 0 }));
    blocked = false;
  } catch (e) { blocked = true; console.error("Could not load accounts", e); }
  loaded = true; notify();
}
export function useAccounts() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, serverSnapshot);
  const [mounted, setMounted] = useState(false);
  const { transactions } = useTransactions();
  const { rates } = useExchangeRates();
  useEffect(() => {
    read(); setMounted(true);
    const onStorage = (e: StorageEvent) => { if (e.storageArea === localStorage && (e.key === "accounts" || e.key === null)) read(); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  const accounts = useMemo(() => calculateAccountBalances(raw, transactions, rates), [raw, transactions, rates]);
  const setAccounts: Dispatch<SetStateAction<Account[]>> = useCallback(update => {
    if (!loaded || blocked) { window.alert("Accounts could not be loaded. Changes were not saved."); return; }
    const current = calculateAccountBalances(snapshot, transactions, rates);
    const next = typeof update === "function" ? update(current) : update;
    try { localStorage.setItem("accounts", JSON.stringify(next)); snapshot = next; notify(); }
    catch (e) { console.error(e); window.alert("Could not save accounts."); }
  }, [transactions, rates]);
  return { accounts, setAccounts, mounted };
}
