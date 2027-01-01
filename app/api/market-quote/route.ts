import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";

// Yahoo chart endpoint is unofficial; keep the last saved value on failure.
const coins: Record<string, string> = {
  bitcoin: "BTC-USD", ethereum: "ETH-USD", solana: "SOL-USD", binancecoin: "BNB-USD",
  ripple: "XRP-USD", dogecoin: "DOGE-USD", tether: "USDT-USD", "usd-coin": "USDC-USD",
  cardano: "ADA-USD", tron: "TRX-USD", "avalanche-2": "AVAX-USD", chainlink: "LINK-USD"
};
async function quote(symbol: string, currency: string) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=5d`;
  const r = await fetch(url, {cache:"no-store", headers:{"User-Agent":"Mozilla/5.0", Accept:"application/json"}, signal:AbortSignal.timeout(12000)});
  if (!r.ok) throw new Error(`Yahoo Finance HTTP ${r.status}. Try later or enter Value manually.`);
  const body = await r.json(), meta = body?.chart?.result?.[0]?.meta;
  if (body?.chart?.error || meta?.symbol !== symbol || meta?.currency !== currency ||
      typeof meta?.regularMarketPrice !== "number" || !Number.isFinite(meta.regularMarketPrice) || meta.regularMarketPrice <= 0 ||
      typeof meta?.regularMarketTime !== "number" || !Number.isFinite(meta.regularMarketTime) || meta.regularMarketTime <= 0) throw new Error(`Invalid Yahoo quote for ${symbol}.`);
  const date = new Date(meta.regularMarketTime * 1000);
  if (!Number.isFinite(date.getTime())) throw new Error("Invalid quote timestamp.");
  return {price: meta.regularMarketPrice as number, timestamp: date.toISOString()};
}
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams, kind = p.get("kind"), id = p.get("id") || "";
  const symbol = kind === "gold" ? "GC=F" : kind === "crypto" && Object.hasOwn(coins, id) ? coins[id] : undefined;
  if (!symbol) return NextResponse.json({error:"Unsupported coin ID. Use a supported coin or enter Value manually."}, {status:400});
  try {
    const [asset, fx] = await Promise.all([quote(symbol, "USD"), quote("IDR=X", "IDR")]);
    const price = asset.price * fx.price / (kind === "gold" ? 31.1034768 : 1);
    if (!Number.isFinite(price) || price <= 0) throw new Error("Invalid converted price.");
    return NextResponse.json({price, timestamp:`${symbol}: ${asset.timestamp}; USD/IDR: ${fx.timestamp}`, unit:kind === "gold" ? "IDR/gram (gold futures estimate)" : "IDR/coin", provider:"Yahoo Finance"});
  } catch (e) { return NextResponse.json({error:e instanceof Error ? e.message : "Yahoo Finance unavailable."}, {status:502}); }
}
