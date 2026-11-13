# tiktok-trending-core

Minimal Node CLI and library that reads TikTok Creative Center's trending **hashtags**, **sounds** and **creators** by country and 7/30-day window, and normalizes each item (rank, name, counts, rank change). It is the open-source core of the [TikTok Trending Scraper](https://apify.com/johnveds15/tiktok-trending-scraper) Apify Actor. No dependencies, Node 18+.

## Quickstart

```bash
git clone https://github.com/MegaStretch23/tiktok-trending-core && cd tiktok-trending-core
npm test                                   # 3 offline tests (hand-written fixtures, not TikTok data)
node bin/tiktok-trending.js --country US --period 7 --categories hashtags --limit 5
```

Output is one JSON object per line. Flags: `--country` (ISO code), `--period` (7 or 30), `--categories` (`hashtags,sounds,creators`), `--limit` (1-50). If TikTok refuses or returns nothing, the CLI prints the upstream reason to stderr and exits 1; it never reports an empty success.

Library use:

```js
import { fetchTrending } from './src/index.js';
const rows = await fetchTrending('hashtags', { countryCode: 'US', period: 7, limit: 10 });
```

Item shape (hashtag): `rank, category, name, id, viewCount, videoCnt, trendScore, trendChange, url, countryCode, period, scrapedAt`.

## Saved run, 2026-11-13 (real output, and it is a failure)

The core calls TikTok's unauthenticated Creative Center API. On 2026-11-13 from a Hetzner (Nuremberg) server, that endpoint answered every request with a refusal, so the CLI produced no trend rows. Saved verbatim in [`examples/`](examples/):

```
FAILED hashtags: hashtags: no items (upstream code=40101 msg=no permission)
FAILED sounds: HTTP 404, non-JSON body
FAILED creators: creators: no items (upstream code=40101 msg=no permission)
```

So this repo does not claim the endpoint currently serves anonymous requests. It may depend on IP, region or headers; try it from your own network. We have no sample of successful TikTok data from this date, and none is shown here.

## Hosted version

The [Apify Actor](https://apify.com/johnveds15/tiktok-trending-scraper) wraps the same code with scheduling, datasets and an API. Pricing is pay per event: **$0.002 per trending item** (Apify page, 2026-11-13). Per the Actor's own event description, blocked or empty runs are not charged.

## Notes

Use responsibly and within TikTok's terms. Not affiliated with TikTok. MIT licensed.
