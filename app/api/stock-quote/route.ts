import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";

// Unofficial Yahoo Finance chart endpoint. No API key; availability is not guaranteed.
export async function GET(request: Request) {
  const symbol = new URL(request.url).searchParams.get("symbol")?.trim().toUpperCase() ?? "";
  if (!/^[A-Z]{4}$/.test(symbol)) return NextResponse.json({error:"Invalid IDX ticker"}, {status:400});
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}.JK?interval=1d&range=5d`;
    const r = await fetch(url, {cache:"no-store", headers:{"User-Agent":"Mozilla/5.0", "Accept":"application/json"}, signal:AbortSignal.timeout(12000)});
    if (!r.ok) return NextResponse.json({error:`Yahoo Finance HTTP ${r.status}. Try again later or enter Value manually.`}, {status:502});
    const body = await r.json();
    const result = body?.chart?.result?.[0];
    const meta = result?.meta;
    const price = meta?.regularMarketPrice;
    const time = meta?.regularMarketTime;
    if (body?.chart?.error || meta?.symbol?.toUpperCase() !== `${symbol}.JK` ||
        meta?.currency !== "IDR" || typeof price !== "number" || !Number.isFinite(price) || price <= 0 ||
        typeof time !== "number" || !Number.isFinite(time) || time <= 0) {
      return NextResponse.json({error:"No valid IDR quote from Yahoo Finance. Check ticker or enter Value manually."}, {status:502});
    }
    const date = new Date(time * 1000);
    if (!Number.isFinite(date.getTime())) return NextResponse.json({error:"Invalid quote timestamp"}, {status:502});
    return NextResponse.json({price, timestamp:date.toISOString(), provider:"Yahoo Finance", symbol:`${symbol}.JK`});
  } catch {
    return NextResponse.json({error:"Could not reach Yahoo Finance. Try again later or enter Value manually."}, {status:502});
  }
}
