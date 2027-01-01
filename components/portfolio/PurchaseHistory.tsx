'use client';
import {useState, type Dispatch, type SetStateAction} from 'react';
import type {Asset, Purchase} from '@/hooks/useAssets';

type Props = {asset: Asset; setAssets: Dispatch<SetStateAction<Asset[]>>; onClose: () => void};
export default function PurchaseHistory({asset, setAssets, onClose}: Props) {
  const [index, setIndex] = useState<number|null>(null);
  const [qty, setQty] = useState(''); const [price, setPrice] = useState('');
  const [fee, setFee] = useState(''); const [date, setDate] = useState('');
  const [error, setError] = useState('');
  const rows = asset.purchases ?? (asset.quantity && asset.purchasePrice !== undefined ? [{quantity:asset.quantity, price:asset.purchasePrice, fees:asset.purchaseFees ?? 0, date:asset.purchaseDate}] : []);
  function start(i:number) {const p=rows[i]; setIndex(i); setQty(String(p.quantity)); setPrice(String(p.price)); setFee(String(p.fees)); setDate(p.date ?? ''); setError('');}
  function commit(next: Purchase[]) {
    const quantity=next.reduce((s,p)=>s+p.quantity,0), cost=next.reduce((s,p)=>s+p.quantity*p.price,0), fees=next.reduce((s,p)=>s+p.fees,0);
    if (!quantity) return;
    setAssets(prev=>prev.map(a=>a.id!==asset.id?a:{...a, purchases:next, quantity, purchasePrice:cost/quantity, purchaseFees:fees, purchaseDate:next.length===1?next[0].date:undefined, value:asset.quantity && asset.quantity>0 ? a.value/asset.quantity*quantity : a.value, quoteAt:undefined}));
    onClose();
  }
  function save() {
    if(index===null) return;
    const q=Number(qty), p=Number(price), f=Number(fee);
    if(!qty || !price || !Number.isFinite(q)||q<=0||!Number.isFinite(p)||p<0||!Number.isFinite(f)||f<0||(asset.type==='Stock'&&!Number.isInteger(q))) {setError('Invalid quantity, price or fee.'); return;}
    commit(rows.map((r,i)=>i===index?{quantity:q,price:p,fees:f,date:date||undefined}:r));
  }
  if(!rows.length) return null;
  if(asset.linkedPurchase) return <section className="mb-5 rounded-xl border border-neutral-700 p-3"><h3 className="font-semibold">Purchase history</h3>{rows.map((p,i)=><p key={i} className="text-sm">{p.date || "Date unknown"} · {p.quantity} × Rp{p.price.toLocaleString("id-ID")} · Fee Rp{p.fees.toLocaleString("id-ID")}</p>)}<p className="text-xs text-neutral-400">Linked purchases are read-only to keep cash and assets consistent.</p></section>;
  return <section className="mb-5 rounded-xl border border-neutral-700 p-3 space-y-2">
    <h3 className="font-semibold">Purchase history</h3>
    {rows.map((p,i)=><div key={i} className="border-t border-neutral-700 pt-2 text-sm">
      <p>{p.date || 'Date unknown'} · {p.quantity} × Rp{p.price.toLocaleString('id-ID')} · Fee Rp{p.fees.toLocaleString('id-ID')}</p>
      {index===i ? <div className="space-y-2">
        <label className="block">Quantity<input className="w-full bg-neutral-800 p-2" type="number" step="any" value={qty} onChange={e=>setQty(e.target.value)}/></label>
        <label className="block">Buy price per unit<input className="w-full bg-neutral-800 p-2" type="number" step="any" value={price} onChange={e=>setPrice(e.target.value)}/></label>
        <label className="block">Fee<input className="w-full bg-neutral-800 p-2" type="number" step="any" value={fee} onChange={e=>setFee(e.target.value)}/></label>
        <label className="block">Date<input className="w-full bg-neutral-800 p-2" type="date" value={date} onChange={e=>setDate(e.target.value)}/></label>
        <button type="button" onClick={save}>Save purchase</button> <button type="button" onClick={()=>setIndex(null)}>Cancel</button>
        {error && <p role="alert">{error}</p>}
      </div> : <button type="button" onClick={()=>start(i)}>Edit purchase</button>}
      {rows.length>1 && <button type="button" className="ml-3 text-red-400" onClick={()=>{if(window.confirm('Delete this purchase and recalculate the position?')) commit(rows.filter((_,j)=>j!==i));}}>Delete purchase</button>}
    </div>)}
    {rows.length===1 && <p className="text-xs text-neutral-400">To remove the only purchase, delete the asset instead.</p>}
  </section>;
}
