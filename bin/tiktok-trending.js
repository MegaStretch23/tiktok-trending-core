#!/usr/bin/env node
import { fetchTrending, ENDPOINTS, TrendError } from '../src/index.js';

const a = process.argv.slice(2);
const get = (k, d) => { const i = a.indexOf(`--${k}`); return i >= 0 ? a[i + 1] : d; };
if (a.includes('--help')) {
  console.log('usage: tiktok-trending [--country US] [--period 7|30] [--categories hashtags,sounds,creators] [--limit 20]\nPrints JSON lines. Exit 1 if any category is refused/empty (the reason goes to stderr).');
  process.exit(0);
}
const opts = { countryCode: get('country', 'US'), period: Number(get('period', 7)), limit: Math.min(50, Math.max(1, Number(get('limit', 20)))) };
const cats = get('categories', Object.keys(ENDPOINTS).join(',')).split(',');
let failed = 0;
for (const c of cats) {
  try { for (const row of await fetchTrending(c, opts)) console.log(JSON.stringify(row)); }
  catch (e) { failed++; console.error(`FAILED ${c}: ${e.message}`); if (e instanceof TrendError && e.upstream) console.error(JSON.stringify(e.upstream)); }
}
process.exit(failed ? 1 : 0);
