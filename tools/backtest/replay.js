// Replays the dashboard's real ARCA score at past dates: API responses are rebuilt "as of" each date from cache/
// (download.py), the browser clock is frozen at that date. Usage: node replay.js ../../Test.html 2026-01-01,2026-02-01,...
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const C = path.join(__dirname, 'cache');
const key = u => crypto.createHash('md5').update(u).digest('hex');
const mem = {};
function cached(u) {
  if (u in mem) return mem[u];
  const p = path.join(C, key(u)); if (!fs.existsSync(p)) return (mem[u] = null);
  const d = JSON.parse(fs.readFileSync(p, 'utf8'));
  try { d.json = d.status === 200 ? JSON.parse(d.body) : null; } catch (e) { d.json = null; }
  return (mem[u] = d);
}
const mc = id => { const d = cached(`https://api.coingecko.com/api/v3/coins/${id}/market_chart?vs_currency=usd&days=365&interval=daily`); return d && d.json ? d.json : null; };
const at = (s, t) => { let v = null; for (const p of s) if (p[0] <= t) v = p[1]; return v; };
function asofChart(j, Ts) {
  j = { ...j }; const ch = (j.totalDataChart || []).filter(p => p[0] <= Ts); if (!ch.length) return null;
  const vals = ch.map(p => p[1] || 0), sum = a => a.reduce((x, y) => x + y, 0);
  j.totalDataChart = ch; delete j.totalDataChartBreakdown;
  for (const k of ['totalRevenue30d','revenue30d','totalRevenue24h','revenue24h','revenue7d','revenue1y','change_1d','change_7d','change_1m','totalAllTime']) delete j[k];
  j.total24h = vals[vals.length - 1]; j.total7d = sum(vals.slice(-7)); j.total30d = sum(vals.slice(-30)); j.total1y = sum(vals.slice(-365));
  return j;
}
async function runDate(b, D) {
  const Tms = Date.parse(D + 'T00:00:00Z'), Ts = Math.floor(Tms / 1000);
  const ctx = await b.newContext(); const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.clock.setFixedTime(new Date(Tms));
  await pg.route('**/*', async route => {
    const u = route.request().url(); if (u.startsWith('file:')) return route.continue();
    const p = new URL(u), J = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    if (p.hostname === 'api.llama.fi') {
      if (p.pathname.startsWith('/summary/') || p.pathname.startsWith('/overview/fees/')) {
        const d = cached(u); if (!d || !d.json) return J({ error: 'nf' }, 404);
        const j = asofChart(d.json, Ts); return j ? J(j) : J({ error: 'nf' }, 404);
      }
      if (p.pathname.startsWith('/tvl/')) {
        const d = cached('https://api.llama.fi/protocol/' + p.pathname.slice(5)); if (!d || !d.json) return J({ error: 'nf' }, 404);
        const tv = (d.json.tvl || []).filter(x => x.date <= Ts); return tv.length ? J(tv[tv.length - 1].totalLiquidityUSD) : J({ error: 'nf' }, 404);
      }
      if (p.pathname === '/v2/chains') {
        const out = [];
        for (const ch of ['Tron', 'MegaETH']) { const d = cached('https://api.llama.fi/v2/historicalChainTvl/' + ch);
          if (d && d.json) { const tv = d.json.filter(x => x.date <= Ts); if (tv.length) out.push({ name: ch, tvl: tv[tv.length - 1].tvl }); } }
        return J(out);
      }
      return J({ error: 'nf' }, 404);
    }
    if (p.hostname === 'api.coingecko.com') {
      if (p.pathname.endsWith('/coins/markets')) {
        const out = [];
        for (const i of (p.searchParams.get('ids') || '').split(',')) {
          const m = mc(i); if (!m) continue;
          const pr = at(m.prices, Tms), cap = at(m.market_caps, Tms), vol = at(m.total_volumes, Tms); if (!pr || !cap) continue;
          const p7 = at(m.prices, Tms - 7 * 864e5), p30 = at(m.prices, Tms - 30 * 864e5), p1 = at(m.prices, Tms - 864e5);
          out.push({ id: i, current_price: pr, market_cap: cap, fully_diluted_valuation: null, circulating_supply: cap / pr, total_supply: null,
            total_volume: vol || 0, ath: Math.max(...m.prices.filter(x => x[0] <= Tms).map(x => x[1])), ath_date: '', atl: 0,
            price_change_percentage_24h: p1 ? (pr / p1 - 1) * 100 : 0,
            price_change_percentage_7d_in_currency: p7 ? (pr / p7 - 1) * 100 : null, price_change_percentage_30d_in_currency: p30 ? (pr / p30 - 1) * 100 : null,
            sparkline_in_7d: { price: m.prices.filter(x => x[0] >= Tms - 7 * 864e5 && x[0] <= Tms).map(x => x[1]) } });
        }
        return J(out);
      }
      const mm = p.pathname.match(/\/api\/v3\/coins\/([^/]+)\/market_chart/);
      if (mm) { const m = mc(mm[1]); if (!m) return J({ error: 'nf' }, 404);
        const lo = Tms - (+(p.searchParams.get('days') || 120)) * 864e5, f = s => s.filter(x => x[0] >= lo && x[0] <= Tms);
        return J({ prices: f(m.prices), market_caps: f(m.market_caps), total_volumes: f(m.total_volumes) }); }
      return J({ error: 'nf' }, 404);
    }
    if (p.hostname === 'api.hyperliquid.xyz' && (route.request().postData() || '').includes('metaAndAssetCtxs')) {
      const m = mc('hyperliquid'), pr = m ? at(m.prices, Tms) : null; if (!pr) return J({ error: 'nf' }, 500);
      return J([{ universe: [{ name: 'HYPE' }] }, [{ markPx: String(pr), prevDayPx: String(at(m.prices, Tms - 864e5) || pr), dayNtlVlm: String(at(m.total_volumes, Tms) || 0) }]]);
    }
    return route.abort();
  });
  await pg.goto('file://' + path.resolve(process.argv[2])); await pg.waitForTimeout(500);
  await pg.evaluate("showPage('arca')");
  for (let i = 0; i < 60; i++) { await pg.waitForTimeout(1000); if (await pg.evaluate("!document.getElementById('arcaRefreshBtn')?.disabled")) break; }
  const res = await pg.evaluate(() => Object.fromEntries(ARCA_ASSETS.map(a => { const m = calcDynamicMetrics(a), price = arcaPrices[a.id];
    if (!(price > 0) || m.dataCompleteness < 0.4) return [a.id, null];
    const c = getConvictionScore(price, a, m), s = getBuySignal(price, m.dynamicStrike, m.pe, c.total);
    return [a.id, { score: c.total, biz: c.business, val: c.valuation, risk: c.capitalRisk, signal: s.label, pe: m.pe, live: m.liveState, price }]; })));
  await ctx.close(); return { res, errs };
}
(async () => {
  const out = {}; const b = await chromium.launch();
  for (const D of process.argv[3].split(',')) { const { res, errs } = await runDate(b, D); out[D] = res;
    console.log(D, Object.values(res).filter(Boolean).length, 'tokens scored', 'errors:', errs.slice(0, 2)); }
  await b.close(); fs.writeFileSync(path.join(__dirname, 'scores.json'), JSON.stringify(out));
})();
