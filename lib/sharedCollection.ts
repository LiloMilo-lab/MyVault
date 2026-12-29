"use client";
import { useCallback, useEffect, useState, useSyncExternalStore, type Dispatch, type SetStateAction } from "react";

// One snapshot per collection per browser tab. Never overwrite unreadable data.
export function createCollection<T>(key: string, initial: T[], valid: (row: unknown) => row is T) {
  const empty: T[] = [];
  let snapshot: T[] = empty;
  let loaded = false;
  let blocked = false;
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach(listener => listener());
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  };
  const getSnapshot = () => snapshot;
  const getServerSnapshot = () => empty;
  function read() {
    try {
      const raw = localStorage.getItem(key);
      const data: unknown = raw === null ? initial.map(row => ({ ...row })) : JSON.parse(raw);
      if (!Array.isArray(data) || !data.every(valid)) throw new Error(`Invalid ${key} data`);
      snapshot = data;
      blocked = false;
    } catch (error) {
      blocked = true;
      console.error(`Could not load ${key}; writes blocked.`, error);
    }
    loaded = true;
    notify();
  }
  const set: Dispatch<SetStateAction<T[]>> = update => {
    if (!loaded || blocked) {
      window.alert(`Could not load ${key}. Changes were not saved. Keep a backup and reload.`);
      return;
    }
    const next = typeof update === "function" ? (update as (prev: T[]) => T[])(snapshot) : update;
    if (!Array.isArray(next) || !next.every(valid)) {
      window.alert(`Invalid ${key} data. Changes were not saved.`);
      return;
    }
    try {
      localStorage.setItem(key, JSON.stringify(next));
      snapshot = next;
      notify();
    } catch (error) {
      console.error(`Could not save ${key}`, error);
      window.alert(`Could not save ${key}. Changes were not saved.`);
    }
  };
  function useCollection() {
    const items = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
    const [mounted, setMounted] = useState(false);
    useEffect(() => {
      // Refresh on remount: storage events may have occurred while no hook was mounted.
      read();
      setMounted(true);
      const onStorage = (event: StorageEvent) => {
        if (event.storageArea === localStorage && (event.key === key || event.key === null)) read();
      };
      window.addEventListener("storage", onStorage);
      return () => window.removeEventListener("storage", onStorage);
    }, []);
    const setItems = useCallback(set, []);
    return { items, setItems, mounted };
  }
  return useCollection;
}
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
export function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}
