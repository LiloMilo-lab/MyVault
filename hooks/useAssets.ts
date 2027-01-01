"use client";
import { useCallback, useEffect, useState, useSyncExternalStore, type Dispatch, type SetStateAction } from "react";
export type Purchase = { quantity: number; price: number; fees: number; date?: string };
export type Asset = { id: number; name: string; type: string; value: number; notes?: string; ticker?: string; quantity?: number; quoteAt?: string; purchasePrice?: number; purchaseDate?: string; purchaseFees?: number; purchases?: Purchase[]; linkedPurchase?: boolean };
const empty: Asset[] = [];
let snapshot: Asset[] = empty;
let loaded = false, blocked = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach(fn => fn());
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
const getSnapshot = () => snapshot;
const serverSnapshot = () => empty;
function read() {
  try {
    const raw = localStorage.getItem("assets");
    const parsed: unknown = raw === null ? [] : JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.every(a => a && typeof a.id === "number" && typeof a.name === "string" && typeof a.type === "string" && typeof a.value === "number" && Number.isFinite(a.value))) throw new Error("Invalid assets");
    snapshot = parsed; blocked = false;
  } catch (e) { blocked = true; console.error("Could not load assets", e); }
  loaded = true; notify();
}
export function useAssets() {
  const assets = useSyncExternalStore(subscribe, getSnapshot, serverSnapshot);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    read(); setMounted(true);
    const onStorage = (e: StorageEvent) => { if (e.storageArea === localStorage && (e.key === "assets" || e.key === null)) read(); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  const setAssets: Dispatch<SetStateAction<Asset[]>> = useCallback(update => {
    if (!loaded || blocked) { window.alert("Assets could not be loaded. Changes were not saved."); return; }
    const next = typeof update === "function" ? update(snapshot) : update;
    try { localStorage.setItem("assets", JSON.stringify(next)); snapshot = next; notify(); }
    catch (e) { console.error(e); window.alert("Could not save assets."); }
  }, []);
  return { assets, setAssets, totalAssetValue: assets.reduce((sum, a) => sum + a.value, 0), mounted };
}
