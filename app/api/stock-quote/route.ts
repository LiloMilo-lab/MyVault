import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  const symbol = new URL(request.url).searchParams.get('symbol')?.trim().toUpperCase() ?? '';
  if (!/^[A-Z]{4}$/.test(symbol)) return NextResponse.json({error:'Invalid IDX ticker'}, {status:400});
  const key = process.env.API_CO_ID_KEY;
  if (!key) return NextResponse.json({error:'Set API_CO_ID_KEY in .env.local and restart.'}, {status:503});
  try {
    const r = await fetch(`https://use.api.co.id/idx/v2/chart/quote/${symbol}`, {headers:{'x-api-co-id':key}, cache:'no-store', signal:AbortSignal.timeout(10000)});
    if (!r.ok) return NextResponse.json({error:`API.co.id returned HTTP ${r.status}. Check key, plan or quota.`}, {status:502});
    const body = await r.json(); const q = body?.data?.data;
    if (body.is_success !== true || q?.symbol?.toUpperCase() !== symbol || typeof q.last !== 'number' || !Number.isFinite(q.last) || q.last <= 0) return NextResponse.json({error:'No valid quote returned for this ticker.'}, {status:502});
    return NextResponse.json({price:q.last, timestamp:q.date || body.data?.meta?.as_of || 'Timestamp unavailable', marketStatus:q.market_status || 'unknown', provider:'API.co.id'});
  } catch { return NextResponse.json({error:'Could not reach API.co.id.'}, {status:502}); }
}
