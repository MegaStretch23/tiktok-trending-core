# tiktok-trending-core

Minimal Node CLI and library that reads TikTok Creative Center's public trends page: trending **hashtags** and the top **creators** behind them, by country, industry and 7, 30 or 90 day window. It is the open-source core of the [TikTok Trending Scraper](https://apify.com/johnveds15/tiktok-trending-scraper) Apify Actor. No dependencies, Node 18+.

## Quickstart

```bash
git clone https://github.com/MegaStretch23/tiktok-trending-core && cd tiktok-trending-core
npm test                                   # offline tests (hand-written fixtures, not TikTok data)
node bin/tiktok-trending.js --country US --period 7
```

Output is one JSON object per line. `--help` lists every country and industry. If TikTok refuses or lists nothing, the CLI prints the reason to stderr and exits 1; it never reports an empty success.

Library use:

```js
import { collect } from './src/index.js';
const { rows, failures } = await collect({ countryCode: 'US', period: 7, industries: [], categories: ['hashtags', 'creators'], limit: 20 });
```

## What it returns

- Hashtag: `rank, category, name, id, viewCount, videoCnt, rankedIn, industries, popularityCurve, url, countryCode, period, scrapedAt`
- Creator: `rank, category, name, id, handle, followers, creatorCountry, hashtag, rankedIn, url, countryCode, period, scrapedAt`

TikTok shows visitors who are not logged in the top 3 hashtags per list, with 3 creators each. This tool returns that and does not try to go past it. `--industries` adds the top 3 of each industry you name.

A real run from 2026-12-24 is in [`examples/actor-run-2026-12-24.json`](examples/actor-run-2026-12-24.json): 3 hashtags and 9 creators.

## Changes

- **0.2.0, 2026-12-24**: TikTok rebuilt Creative Center. The address used by 0.1.0 refuses everyone (the saved refusals from 2026-11-13 are still in [`examples/`](examples/)), so this version reads the new public page. **Trending sounds are gone**, because TikTok no longer publishes them.

## Hosted version

The [Apify Actor](https://apify.com/johnveds15/tiktok-trending-scraper) wraps the same code with scheduling, datasets and an API. Pay per event: **$0.002 per item** (Apify page, 2026-12-24). Runs that return nothing are not charged.

## Notes

Use responsibly and within TikTok's terms. Not affiliated with TikTok. MIT licensed.
