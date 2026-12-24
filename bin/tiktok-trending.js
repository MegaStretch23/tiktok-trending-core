#!/usr/bin/env node
import { collect, COUNTRIES, INDUSTRIES, PERIODS } from '../src/index.js';

const a = process.argv.slice(2);
const get = (k, d) => { const i = a.indexOf(`--${k}`); return i >= 0 ? a[i + 1] : d; };
const list = (k, d) => get(k, d).split(',').filter(Boolean);
if (a.includes('--help')) {
  console.log(`usage: tiktok-trending [--country US] [--period 7|30|90] [--categories hashtags,creators] [--industries 19000000000,...] [--limit 20]
Prints JSON lines. Exit 1 if TikTok refuses or lists nothing (the reason goes to stderr).
countries:  ${COUNTRIES.join(' ')}
industries: ${Object.entries(INDUSTRIES).map(([id, n]) => `${id} ${n}`).join('\n            ')}`);
  process.exit(0);
}
const opts = { countryCode: get('country', 'US'), period: Number(get('period', 7)), categories: list('categories', 'hashtags,creators'),
  industries: list('industries', ''), limit: Math.min(50, Math.max(1, Number(get('limit', 20)))) };
if (!COUNTRIES.includes(opts.countryCode) || !PERIODS.includes(opts.period)) { console.error('FAILED: unknown country or period, see --help'); process.exit(1); }
const { rows, failures } = await collect(opts);
for (const r of rows) console.log(JSON.stringify(r));
for (const f of failures) console.error(`FAILED ${f}`);
if (!rows.length && !failures.length) console.error('FAILED: nothing to return for these categories (TikTok no longer publishes sounds)');
process.exit(rows.length && !failures.length ? 0 : 1);
