import { Account } from "@/types/account";
import { formatCurrency } from "@/lib/format";
import { calculateAccountBalanceInIDR } from "@/lib/accounts/calculateAccountBalanceInIDR";
import {
  CurrencyCode,
  DEFAULT_CURRENCY,
  SUPPORTED_CURRENCIES,
} from "@/types/currency";
import { useState, useRef, useLayoutEffect } from "react";
import { useTransactions } from "@/hooks/useTransactions";
import { useExchangeRates } from "@/hooks/useExchangeRates";

type AccountSummaryProps = {
  accounts: Account[];

  setAccounts: React.Dispatch<
    React.SetStateAction<Account[]>
  >;
};

export default function AccountSummary({
  accounts,
  setAccounts,
}: AccountSummaryProps) {
  const { transactions, setTransactions, mounted: transactionsLoaded } = useTransactions();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  function renameAccount(id: number) {
    const account = accounts.find(a => a.id === id);
    const next = editName.trim();
    if (!account || !next || !transactionsLoaded) return;
    if (accounts.some(a => a.id !== id && a.name.toLowerCase() === next.toLowerCase())) { setError("Account name already exists."); return; }
    if (next !== account.name && transactions.some(t => t.account === account.name && t.type === "Investment")) { setError("Account has linked purchases; rename is disabled."); return; }
    if (next !== account.name) {
      setTransactions(prev => prev.map(t => t.account === account.name ? { ...t, account: next } : t));
      setAccounts(prev => prev.map(a => a.id === id ? { ...a, name: next } : a));
    }
    setEditingId(null); setError("");
  }
  const [dragId, setDragId] = useState<number | null>(null);
  const dragRef = useRef<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const positions = useRef(new Map<number, number>());
  useLayoutEffect(() => {
    const next = new Map<number, number>();
    listRef.current?.querySelectorAll<HTMLElement>("[data-account-id]").forEach(el => {
      const id = Number(el.dataset.accountId), top = el.getBoundingClientRect().top;
      const old = positions.current.get(id);
      if (old !== undefined && old !== top && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        el.animate([{ transform: `translateY(${old - top}px)` }, { transform: "translateY(0)" }], { duration: 180, easing: "ease-out" });
      }
      next.set(id, top);
    });
    positions.current = next;
  }, [accounts]);
  function reorderAccount(from: number, to: number) {
    if (from === to) return;
    setAccounts(prev => {
      const i = prev.findIndex(a => a.id === from), j = prev.findIndex(a => a.id === to);
      if (i < 0 || j < 0) return prev;
      const next = [...prev]; const [item] = next.splice(i, 1); next.splice(j, 0, item); return next;
    });
  }
  function moveAccount(id: number, offset: number) {
    setAccounts(prev => {
      const i = prev.findIndex(a => a.id === id), j = i + offset;
      if (i < 0 || j < 0 || j >= prev.length) return prev;
      const next = [...prev]; [next[i], next[j]] = [next[j], next[i]]; return next;
    });
  }

  const [type, setType] =
    useState<Account["type"]>("Bank");

  const [currency, setCurrency] =
    useState<CurrencyCode>(DEFAULT_CURRENCY);
  const addAccount = () => {
    const trimmedName = name.trim();

    if (!trimmedName) { setError("Enter an account name."); return; }

    const alreadyExists = accounts.some(
      (account) =>
        account.name.toLowerCase() ===
        trimmedName.toLowerCase()
    );

    if (alreadyExists) { setError("Account name already exists."); return; }
    setError("");

    const newAccount: Account = {
      id: Date.now(),
      name: trimmedName,
      type,
      balance: 0,
      currency,
      color: "#10B981",
    };

    setAccounts((prev) => [
      ...prev,
      newAccount,
    ]);

    setName("");
    setType("Bank");
    setCurrency(DEFAULT_CURRENCY);
  };

  const {
      rates,
      updatedAt,
      status: exchangeRateStatus,
    } = useExchangeRates();

  return (
    <div
      className="
        rounded-2xl
        border
        border-neutral-800
        bg-neutral-900
        p-6
      "
    >
      <h2 className="text-xl font-bold">
        💳 Accounts
      </h2>

      <div ref={listRef} className="mt-6 space-y-4">
        {accounts.map((account, index) => (
          <div
            key={account.id}
            data-account-id={account.id}
            className="
              flex
              items-center
              justify-between
              rounded-xl
              border
              border-neutral-800
              p-4
            "
          >
            <div>
              {editingId === account.id ? (
                <div className="flex flex-wrap gap-2">
                  <input aria-label="New account name" value={editName} onChange={e => setEditName(e.target.value)} className="rounded bg-neutral-800 p-2" />
                  <button onClick={() => renameAccount(account.id)}>Save</button>
                  <button onClick={() => { setEditingId(null); setError(""); }}>Cancel</button>
                  {error && <p role="alert">{error}</p>}
                </div>
              ) : <p className="font-semibold">{account.name}</p>}
              <p className="text-xs text-neutral-400">{account.type}</p>
              <div className="mt-2 flex gap-3 text-sm">
                <button type="button" aria-label={`Drag ${account.name} to reorder; use arrow buttons for keyboard`} title="Hold and drag to reorder" className="cursor-grab touch-none select-none rounded px-2 active:cursor-grabbing" style={{ opacity: dragId === account.id ? 0.5 : 1 }}
                  onPointerDown={e => { if (e.button !== 0) return; dragRef.current = account.id; setDragId(account.id); e.currentTarget.setPointerCapture(e.pointerId); }}
                  onPointerMove={e => {
                    if (dragRef.current === null) return;
                    const target = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-account-id]");
                    if (target && listRef.current?.contains(target)) reorderAccount(dragRef.current, Number(target.dataset.accountId));
                  }}
                  onPointerUp={() => { dragRef.current = null; setDragId(null); }}
                  onPointerCancel={() => { dragRef.current = null; setDragId(null); }}
                  onLostPointerCapture={() => { dragRef.current = null; setDragId(null); }}>⠿</button>
                <button disabled={index === 0} onClick={() => moveAccount(account.id, -1)} aria-label={`Move ${account.name} up`} className="disabled:opacity-30">↑</button>
                <button disabled={index === accounts.length - 1} onClick={() => moveAccount(account.id, 1)} aria-label={`Move ${account.name} down`} className="disabled:opacity-30">↓</button>
                <button onClick={() => { setEditingId(account.id); setEditName(account.name); setError(""); }}>Rename</button>
                <button className="text-red-400" onClick={() => {
                  if (!transactionsLoaded) return;
                  if (transactions.some(t => t.account === account.name)) {
                    window.alert("This account has transactions. Move or delete its transactions first."); return;
                  }
                  if (window.confirm(`Delete account ${account.name}?`)) {
                    setAccounts(prev => prev.filter(a => a.id !== account.id));
                    if (editingId === account.id) setEditingId(null);
                  }
                }}>Delete</button>
              </div>

              <p className="text-sm text-neutral-500">
                {account.currency}
              </p>
            </div>

            <div className="text-right">
              <p className="font-bold text-emerald-400">
                {account.currency}{" "}
                {account.balance.toLocaleString("en-US")}
              </p>

              <p className="mt-1 text-sm text-neutral-500">
                ≈{" "}
                {formatCurrency(
                  calculateAccountBalanceInIDR(account, rates)
                )}
              </p>
            </div>
          </div>
        ))}

        <div className="mt-4 text-xs text-neutral-600">
          FX:{" "}
          {exchangeRateStatus === "live"
            ? "Live"
            : exchangeRateStatus === "cached"
            ? "Cached"
            : exchangeRateStatus === "fallback"
            ? "Fallback"
            : "Loading"}
          {updatedAt
            ? ` • ${new Date(updatedAt).toLocaleString("en-US")}`
            : ""}
        </div>
      </div>

      <div className="mt-6 border-t border-neutral-800 pt-6">

        <h3 className="font-semibold">
          Add Account
        </h3>

        <div className="mt-4 grid gap-3 md:grid-cols-2">

          <input
            value={name}
            onChange={(e) =>
              setName(e.target.value)
            }
            placeholder="Account name"
            className="
              rounded-xl
              border
              border-neutral-700
              bg-neutral-800
              p-3
              outline-none
              focus:border-emerald-500
            "
          />

          <select
            value={type}
            onChange={(e) =>
              setType(
                e.target.value as Account["type"]
              )
            }
            className="
              rounded-xl
              border
              border-neutral-700
              bg-neutral-800
              p-3
            "
          >
            <option value="Cash">Cash</option>
            <option value="Bank">Bank</option>
            <option value="E-Wallet">
              E-Wallet
            </option>
            <option value="Crypto">
              Crypto
            </option>
            <option value="Stock">Stock</option>
            <option value="Investment">
              Investment
            </option>
          </select>

          <select
            value={currency}
            onChange={(e) =>
              setCurrency(e.target.value as CurrencyCode)
            }
            className="
              rounded-xl
              border
              border-neutral-700
              bg-neutral-800
              p-3
            "
          >
            {SUPPORTED_CURRENCIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

        </div>

        {editingId === null && error && <p role="alert">{error}</p>}
        <button
          onClick={addAccount}
          className="
            mt-4
            rounded-xl
            bg-emerald-500
            px-5
            py-2
            font-semibold
            text-black
            transition
            hover:bg-emerald-400
          "
        >
          + Add Account
        </button>

      </div>

    </div>
  );
}