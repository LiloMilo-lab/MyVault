import PurchaseHistory from "@/components/portfolio/PurchaseHistory";
import FormattedAmountInput from "@/components/FormattedAmountInput";
import { useState, useEffect } from "react";
import { useAccounts } from "@/hooks/useAccounts";
import { useExchangeRates } from "@/hooks/useExchangeRates";
import { buyAsset } from "@/lib/portfolio/buyAsset";
import { Asset, type Purchase } from "@/hooks/useAssets";

type AssetModalProps = {
  isOpen: boolean;

  setIsOpen: React.Dispatch<
    React.SetStateAction<boolean>
  >;

  assets: Asset[];

  setAssets: React.Dispatch<
    React.SetStateAction<Asset[]>
  >;

  editingId: number | null;

  setEditingId: React.Dispatch<
    React.SetStateAction<number | null>
  >;
};

export default function AssetModal({
    isOpen,
    setIsOpen,
    assets,
    setAssets,
    editingId,
    setEditingId,
}: AssetModalProps) {

    const { accounts, mounted: accountsLoaded } = useAccounts();
    const { rates } = useExchangeRates();
    const [mode, setMode] = useState<"existing" | "buy">("existing");
    const [accountName, setAccountName] = useState("");
    const [name, setName] = useState("");
    const [type, setType] = useState("Gold");
    const [value, setValue] = useState("");
    const [ticker, setTicker] = useState("");
    const [quantity, setQuantity] = useState("");
    const [quoteAt, setQuoteAt] = useState<string | undefined>();
    const [quoteMessage, setQuoteMessage] = useState("");
    const [busy, setBusy] = useState(false);
    const [purchasePrice, setPurchasePrice] = useState("");
    const [purchaseDate, setPurchaseDate] = useState("");
    const [purchaseFees, setPurchaseFees] = useState("");
    async function getMarketQuote() {
      const units = Number(quantity);
      if (!Number.isFinite(units) || units <= 0 || (type === "Crypto" && !/^[a-z0-9-]+$/.test(ticker))) {
        setQuoteMessage("Enter a positive quantity and a supported coin ID for crypto."); return;
      }
      setBusy(true); setQuoteMessage("");
      try {
        const params = new URLSearchParams({kind: type === "Gold" ? "gold" : "crypto", id: ticker});
        const res = await fetch(`/api/market-quote?${params}`, {cache:"no-store"});
        const data = await res.json();
        if (!res.ok || typeof data.price !== "number" || !Number.isFinite(data.price) || data.price <= 0) throw new Error(data.error || "Quote unavailable");
        setValue(String(Math.round(data.price * units))); setQuoteAt(data.timestamp);
        setQuoteMessage(`Rp${data.price.toLocaleString("id-ID")} ${data.unit} · ${data.timestamp}`);
      } catch(e) { setQuoteMessage(e instanceof Error ? e.message : "Quote unavailable"); }
      finally { setBusy(false); }
    }
    async function getQuote() {
      if (!/^[A-Z]{4}$/.test(ticker) || !Number.isFinite(Number(quantity)) || Number(quantity) <= 0) {
        setQuoteMessage("Enter a 4-letter IDX ticker and number of shares (not lots)."); return;
      }
      setBusy(true); setQuoteMessage("");
      try {
        const res = await fetch(`/api/stock-quote?symbol=${encodeURIComponent(ticker)}`, { cache: "no-store" });
        const data = await res.json();
        if (!res.ok || typeof data.price !== "number") throw new Error(data.error || "Quote unavailable");
        setValue(String(Math.round(data.price * Number(quantity))));
        setQuoteAt(data.timestamp); setQuoteMessage(`Price: Rp${data.price.toLocaleString("id-ID")} · ${data.timestamp}`);
      } catch (e) { setQuoteMessage(e instanceof Error ? e.message : "Quote unavailable"); }
      finally { setBusy(false); }
    }

    useEffect(() => {

        if (!isOpen) return;
        setMode("existing"); setAccountName("");
        const editingAsset = assets.find(
            (asset) => asset.id === editingId
        );

        if (editingId !== null && editingAsset) {

            setPurchasePrice(editingAsset.purchasePrice?.toString() ?? "");
            setPurchaseDate(editingAsset.purchaseDate ?? "");
            setPurchaseFees(editingAsset.purchaseFees?.toString() ?? "");
            setName(editingAsset.name);
            setTicker(editingAsset.ticker ?? ""); setQuantity(editingAsset.quantity?.toString() ?? "");
            setQuoteAt(editingAsset.quoteAt); setQuoteMessage("");

            setType(editingAsset.type);

            setValue(
                editingAsset.value.toString()
            );

        } else {

            setPurchasePrice(""); setPurchaseDate(""); setPurchaseFees("");
            setTicker(""); setQuantity(""); setQuoteAt(undefined); setQuoteMessage("");
            setName("");

            setType("Gold");

            setValue("");

        }

    }, [editingId, assets, isOpen]);
    function handleClose() {

        setEditingId(null);

        setIsOpen(false);

    }

    function handleSave() {
        const tracked = ["Stock", "Crypto", "Gold"].includes(type);
        const units = Number(quantity);
        if (!name.trim() || value === "" || !Number.isFinite(Number(value)) || Number(value) < 0) { setQuoteMessage("Enter asset name and valid current value."); return; }
        if (editingId === null && mode === "buy" && !tracked) { setQuoteMessage("Buy asset supports stock, gold and crypto only."); return; }
        if (tracked && (!Number.isFinite(units) || units <= 0 || (purchasePrice === "" && (mode === "buy" || type !== "Gold")) || !Number.isFinite(Number(purchasePrice)) || Number(purchasePrice) < 0 || !Number.isFinite(Number(purchaseFees)) || Number(purchaseFees) < 0)) {
          setQuoteMessage("Enter a positive quantity and valid buy price and fees."); return;
        }
        if (editingId === null && mode === "buy" && Number(purchasePrice) <= 0) { setQuoteMessage("Enter a positive purchase price."); return; }
        if (type === "Stock" && (!Number.isInteger(units) || !/^[A-Z]{4}$/.test(ticker))) { setQuoteMessage("Enter a valid IDX ticker and whole shares."); return; }
        if (type === "Crypto" && !/^[a-z0-9-]+$/.test(ticker)) { setQuoteMessage("Enter a supported coin ID."); return; }
        const key = (a: Pick<Asset, "type" | "ticker" | "name">) => a.type + ":" + (a.type === "Gold" ? a.name.trim().toLowerCase() : (a.ticker || "").trim().toLowerCase());
        const entry: Purchase = {quantity: units, price: Number(purchasePrice), fees: Number(purchaseFees || 0), date: purchaseDate || undefined};
        const fields = {name: name.trim(), type, value: Number(value), ticker: tracked ? ticker : undefined, quantity: tracked ? units : undefined, quoteAt: tracked ? quoteAt : undefined, purchasePrice: tracked && purchasePrice !== "" ? entry.price : undefined, purchaseFees: tracked ? entry.fees : undefined, purchaseDate: tracked ? entry.date : undefined};
        if (editingId !== null) {
          const linked = assets.find(a => a.id === editingId && a.linkedPurchase);
          if (linked && (name.trim() !== linked.name || type !== linked.type || ticker !== (linked.ticker ?? "") || units !== linked.quantity || Number(purchasePrice) !== linked.purchasePrice || Number(purchaseFees || 0) !== (linked.purchaseFees || 0) || (purchaseDate || undefined) !== linked.purchaseDate)) {
            setQuoteMessage("Linked position: name, quantity and cost cannot be edited here."); return;
          }
          // Editing a position changes its aggregate, not its historical purchases.
          const old = assets.find(a => a.id === editingId);
          if (old?.purchases && old.purchases.length > 1 && (units !== old.quantity || Number(purchasePrice) !== old.purchasePrice || Number(purchaseFees || 0) !== (old.purchaseFees || 0))) {
            setQuoteMessage("This position has multiple purchases. Edit its purchase history separately; only name and market value can be changed here."); return;
          }
          setAssets(prev => prev.map(a => a.id === editingId ? {...a, ...fields, purchases: tracked && purchasePrice !== "" && (!a.purchases || a.purchases.length <= 1) ? [entry] : a.purchases} : a));
        } else {
          const match = tracked ? assets.find(a => key(a) === key(fields)) : undefined;
          if (match && purchasePrice === "") { setQuoteMessage("Cannot merge unknown-cost gold. Use a different asset name, or enter the known total cost in the existing position."); return; }
          if (match && (!(match.quantity && match.quantity > 0) || match.purchasePrice === undefined)) {
            setQuoteMessage("Existing position has unknown cost. Use a different name for this purchase, or fill in the existing cost first."); return;
          }
          const update = (prev: Asset[]): Asset[] => {
            const existing = tracked ? prev.find(a => key(a) === key(fields)) : undefined;
            if (!existing) return [...prev, {id: Date.now(), ...fields, linkedPurchase: mode === "buy" || undefined, purchases: tracked && purchasePrice !== "" ? [entry] : undefined}];
            const oldQty = existing.quantity!;
            const totalQty = oldQty + units;
            const prior: Purchase[] = existing.purchases ?? [{quantity: oldQty, price: existing.purchasePrice!, fees: existing.purchaseFees ?? 0, date: existing.purchaseDate}];
            return prev.map(a => a.id !== existing.id ? a : {...a, quantity: totalQty, purchasePrice: (oldQty * existing.purchasePrice! + units * entry.price) / totalQty, purchaseFees: (existing.purchaseFees ?? 0) + entry.fees, purchaseDate: undefined, purchases: [...prior, entry], value: existing.value + Number(value), quoteAt: undefined, linkedPurchase: a.linkedPurchase || mode === "buy" || undefined});
          };
          if (mode === "buy") {
            const account = accounts.find(a => a.name === accountName && a.currency === "IDR");
            if (!tracked || !accountsLoaded || !account || !purchaseDate) { setQuoteMessage("Choose an IDR account and purchase date for a new stock, gold or crypto purchase."); return; }
            try { buyAsset(account, rates, units * entry.price + entry.fees, purchaseDate, update, name.trim()); }
            catch (e) { setQuoteMessage(e instanceof Error ? e.message : "Purchase could not be saved."); return; }
          } else setAssets(update);
        }

        setName("");
        setType("Gold");
        setValue("");

        setEditingId(null);

        setIsOpen(false);

    }

  if (!isOpen) return null;

  return (
    <div
        onClick={handleClose}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
    >
        <div 
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-neutral-900 p-6"
        >
            <h2 className="mb-6 text-2xl font-bold">

                {editingId !== null
                    ? "Edit Asset"
                    : "Add Asset"}

            </h2>

            {editingId === null && <div className="mb-5 space-y-3">
              <label className="block text-sm">Add method</label>
              <select className="w-full rounded-xl bg-neutral-800 p-3" value={mode} onChange={e => {setMode(e.target.value as "existing" | "buy"); setQuoteMessage("");}}>
                <option value="existing">Existing asset (already owned)</option><option value="buy">Buy asset (deduct account cash)</option>
              </select>
              {mode === "buy" ? <><label className="block text-sm">Pay from (IDR account)</label>
                <select className="w-full rounded-xl bg-neutral-800 p-3" value={accountName} onChange={e => setAccountName(e.target.value)}><option value="">Choose account</option>{accounts.filter(a => a.currency === "IDR").map(a => <option key={a.id} value={a.name}>{a.name} · Rp{a.balance.toLocaleString("id-ID")}</option>)}</select>
                <p className="text-xs text-neutral-400">Cash is deducted once, including fees. This is not an expense. Stock, gold and crypto only. Linked purchases are read-only.</p></> : <p className="text-xs text-neutral-400">Already owned: does not change account cash. Enter purchase details to track cost and P/L.</p>}
            </div>}
            {editingId !== null && (() => { const a = assets.find(x => x.id === editingId); return a && ["Stock", "Crypto", "Gold"].includes(a.type) ? <PurchaseHistory key={a.id} asset={a} setAssets={setAssets} onClose={handleClose} /> : null; })()}
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    handleSave();
                }}
            >

                <div className="mb-5">

                    <label className="mb-2 block text-sm">
                        Asset Name
                    </label>

                    <input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="
                        w-full
                        rounded-xl
                        border
                        border-neutral-700
                        bg-neutral-800
                        p-3
                        transition-all
                        duration-300
                        focus:outline-none
                        focus:ring-2
                        focus:ring-emerald-500
                        focus:border-emerald-500
                        "                    
                        placeholder="e.g. BBCA, Bitcoin, Gold"
                    />

                    <div className="mb-5">
                        <label className="mb-2 block text-sm">
                            Asset Type 
                        </label>
        
                        <select
                            value={type}
                            onChange={(e) => setType(e.target.value)}
                            className="
                            w-full
                            rounded-xl
                            border
                            border-neutral-700
                            bg-neutral-800
                            p-3
                            transition-all
                            duration-300
                            focus:outline-none
                            focus:ring-2
                            focus:ring-emerald-500
                            focus:border-emerald-500
                            "                
                        >

                            <option>Gold</option>
                            <option>Crypto</option>
                            <option>Cash</option>
                            <option>Stock</option>
                            <option>Bank</option>

                        </select>

                    </div>

                    {(type === "Crypto" || type === "Gold") && <div className="mb-5 space-y-2">
                      {type === "Crypto" && <><label className="block text-sm">Yahoo coin ID (not ticker)</label>
                      <input className="w-full rounded bg-neutral-800 p-3" value={ticker} placeholder="bitcoin, ethereum" onChange={e => {setTicker(e.target.value.toLowerCase().trim()); setQuoteAt(undefined);}} /></>}
                      <label className="block text-sm">{type === "Gold" ? "Weight (grams, pure gold equivalent)" : "Quantity (coins)"}</label>
                      <input className="w-full rounded bg-neutral-800 p-3" inputMode="decimal" value={quantity} onChange={e => {setQuantity(e.target.value); setQuoteAt(undefined);}} placeholder="e.g. 0.5" />
                      <label className="block text-sm">Buy price per {type === "Gold" ? "gram" : "coin"} (IDR){type === "Gold" && mode === "existing" ? " · optional if unknown" : ""}</label>
                      <FormattedAmountInput value={purchasePrice} onValueChange={setPurchasePrice} className="w-full rounded bg-neutral-800 p-3" />
                      <label className="block text-sm">Purchase date</label>
                      <input type="date" value={purchaseDate} onChange={e => setPurchaseDate(e.target.value)} className="w-full rounded bg-neutral-800 p-3" />
                      <label className="block text-sm">Total buy fees (IDR, optional)</label>
                      <FormattedAmountInput value={purchaseFees} onValueChange={setPurchaseFees} className="w-full rounded bg-neutral-800 p-3" />
                      <button type="button" disabled={busy} onClick={getMarketQuote} className="rounded bg-neutral-700 px-3 py-2">{busy ? "Loading…" : "Fetch quote"}</button>
                      <p className="text-xs text-neutral-400">{type === "Gold" ? "Spot gold estimate, not Antam retail or buyback price." : "Supported IDs: bitcoin, ethereum, solana, binancecoin, ripple, dogecoin, tether, usd-coin, cardano, tron, avalanche-2, chainlink. Yahoo Finance, converted from USD."} Same asset purchases merge on save. Value is for this purchase only. Refresh manually.</p>
                      {quoteMessage && <p role="status" className="text-sm">{quoteMessage}</p>}
                    </div>}
                    {type === "Stock" && <div className="mb-5 space-y-2">
                      <label className="block text-sm">IDX ticker (optional)</label>
                      <input className="w-full rounded bg-neutral-800 p-3" value={ticker} placeholder="BBCA" onChange={e => { setTicker(e.target.value.toUpperCase()); setQuoteAt(undefined); }} />
                      <label className="block text-sm">Number of shares (not lots)</label>
                      <input className="w-full rounded bg-neutral-800 p-3" type="number" min="1" step="1" value={quantity} onChange={e => { setQuantity(e.target.value); setQuoteAt(undefined); }} />
                      <label className="block text-sm">Buy price per share (IDR)</label>
                      <FormattedAmountInput value={purchasePrice} onValueChange={setPurchasePrice} className="w-full rounded bg-neutral-800 p-3" placeholder="Purchase price per share" />
                      <label className="block text-sm">Purchase date</label>
                      <input type="date" value={purchaseDate} onChange={e => setPurchaseDate(e.target.value)} className="w-full rounded bg-neutral-800 p-3" />
                      <label className="block text-sm">Total buy fees (IDR, optional)</label>
                      <FormattedAmountInput value={purchaseFees} onValueChange={setPurchaseFees} className="w-full rounded bg-neutral-800 p-3" placeholder="Buy fees" />
                      <p className="text-xs text-neutral-400">Cost basis is separate from current value. Adding the same ticker again merges purchases using weighted average cost. Value is for this purchase only.</p>
                      <button type="button" disabled={busy} onClick={getQuote} className="rounded bg-neutral-700 px-3 py-2">{busy ? "Loading…" : "Fetch quote"}</button>
                      <p className="text-xs text-neutral-400">Yahoo Finance · IDX quote may be delayed. Save to apply.</p>
                      {quoteMessage && <p role="status" className="text-sm">{quoteMessage}</p>}
                    </div>}
                    {quoteMessage && !["Stock", "Crypto", "Gold"].includes(type) && <p role="alert">{quoteMessage}</p>}
                    <div className="mb-6">

                        <label className="mb-2 block text-sm">
                            Value
                        </label>

                        <FormattedAmountInput
                            value={value}
                            onValueChange={setValue}
                            className="
                            w-full
                            rounded-xl
                            border
                            border-neutral-700
                            bg-neutral-800
                            p-3
                            transition-all
                            duration-300
                            focus:outline-none
                            focus:ring-2
                            focus:ring-emerald-500
                            focus:border-emerald-500
                            "                    
                            placeholder="Enter value in IDR"
                        />

                    </div>

                    <div className="flex justify-end gap-3">

                        <button
                            type="submit"
                            className="rounded-xl bg-emerald-500 px-5 py-3 font-semibold text-black"
                        >
                            {editingId !== null
                                ? "Update Asset"
                                : "+Add Asset"}
                                
                        </button>

                    </div>

                </div>

            </form>

        </div>

    </div>
  );
}