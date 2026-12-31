import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const kind = p.get("kind"), id = p.get("id") || "";
  try {
    if (kind === "crypto") {
      if (!/^[a-z0-9-]{1,100}$/.test(id)) return NextResponse.json({error:"Enter a CoinGecko coin ID (e.g. bitcoin)."}, {status:400});
      const key = process.env.COINGECKO_DEMO_API_KEY;
      if (!key) return NextResponse.json({error:"Set COINGECKO_DEMO_API_KEY in .env.local and restart."}, {status:503});
      const url = new URL("https://api.coingecko.com/api/v3/simple/price");
      url.searchParams.set("ids", id); url.searchParams.set("vs_currencies", "idr"); url.searchParams.set("include_last_updated_at", "true");
      const r = await fetch(url, {headers:{"x-cg-demo-api-key":key}, cache:"no-store", signal:AbortSignal.timeout(10000)});
      if (!r.ok) return NextResponse.json({error:`CoinGecko returned HTTP ${r.status}.`}, {status:502});
      const data = await r.json(); const price = data[id]?.idr, t = data[id]?.last_updated_at;
      if (typeof price !== "number" || !Number.isFinite(price) || price <= 0) return NextResponse.json({error:"Coin not found or ID unsupported."}, {status:404});
      return NextResponse.json({price, timestamp:typeof t === "number" ? new Date(t*1000).toISOString() : "Unknown", unit:"IDR/coin"});
    }
    if (kind === "gold") {
      const [g, f] = await Promise.all([
        fetch("https://api.gold-api.com/price/XAU", {cache:"no-store", signal:AbortSignal.timeout(10000)}),
        fetch("https://api.frankfurter.dev/v2/rates?base=USD&quotes=IDR", {cache:"no-store", signal:AbortSignal.timeout(10000)})
      ]);
      if (!g.ok || !f.ok) throw new Error("Gold or FX provider unavailable.");
      const gold = await g.json(), fx = await f.json();
      const rate = Array.isArray(fx) ? fx.find(x => x.base === "USD" && x.quote === "IDR") : null;
      const price = Number(gold.price) * Number(rate?.rate) / 31.1034768;
      if (gold.currency !== "USD" || !Number.isFinite(price) || price <= 0) throw new Error("No valid USD gold / IDR exchange rate.");
      return NextResponse.json({price, timestamp:`Gold: ${gold.updatedAt || "unknown"}; FX: ${rate.date || "unknown"}`, unit:"IDR/gram (spot)"});
    }
    return NextResponse.json({error:"Unknown asset type."}, {status:400});
  } catch { return NextResponse.json({error:"Price provider unavailable. Try again later."}, {status:502}); }
}
