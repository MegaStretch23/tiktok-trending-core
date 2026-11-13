// Core of the tiktok-trending-scraper Apify Actor: fetch + normalize TikTok Creative Center trend lists.
const BASE = 'https://ads.tiktok.com/creative_radar_api/v1/popular_trend';
export const ENDPOINTS = { hashtags: '/hashtag/list', sounds: '/music/list', creators: '/creator/list' };
const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
  Referer: 'https://ads.tiktok.com/creative-center/inspiration/popular-hashtag/pc/en',
  Accept: 'application/json, text/plain, */*',
};

export function buildUrl(category, { countryCode = 'US', period = 7, limit = 20, page = 1 } = {}) {
  const path = ENDPOINTS[category];
  if (!path) throw new Error(`unknown category: ${category}`);
  const q = new URLSearchParams({ country_code: countryCode, period: String(period), page: String(page), limit: String(limit) });
  return `${BASE}${path}?${q}`;
}

export const normalizers = {
  hashtags: (i, rank) => ({ rank, category: 'hashtag', name: i.hashtag_name ?? i.name ?? '', id: i.hashtag_id ?? i.id ?? '',
    viewCount: i.publish_cnt ?? i.view_count ?? 0, videoCnt: i.video_cnt ?? 0, trendScore: i.trend_rank ?? null,
    trendChange: i.rank_change ?? null, url: `https://www.tiktok.com/tag/${i.hashtag_name ?? ''}` }),
  sounds: (i, rank) => ({ rank, category: 'sound', name: i.music_name ?? i.name ?? '', id: i.music_id ?? i.id ?? '',
    artist: i.author ?? '', usageCnt: i.video_cnt ?? i.usage_cnt ?? 0, trendScore: i.trend_rank ?? null,
    trendChange: i.rank_change ?? null, url: `https://www.tiktok.com/music/${i.music_id ?? ''}` }),
  creators: (i, rank) => ({ rank, category: 'creator', name: i.nick_name ?? i.name ?? '', handle: i.unique_id ?? '',
    followers: i.follower_cnt ?? 0, avgViews: i.avg_play_cnt ?? 0, trendScore: i.trend_rank ?? null,
    trendChange: i.rank_change ?? null, url: `https://www.tiktok.com/@${i.unique_id ?? ''}` }),
};

export function extractList(body) {
  return body?.data?.list ?? body?.data?.creators ?? body?.data?.sounds ?? [];
}

/** Fetch one category. Throws TrendError (with .upstream = parsed body) when TikTok refuses or returns nothing. */
export class TrendError extends Error {
  constructor(message, upstream) { super(message); this.name = 'TrendError'; this.upstream = upstream; }
}

export async function fetchTrending(category, opts = {}, fetchImpl = fetch) {
  const url = buildUrl(category, opts);
  const res = await fetchImpl(url, { headers: HEADERS, signal: AbortSignal.timeout(20_000) });
  let body;
  try { body = await res.json(); } catch { throw new TrendError(`HTTP ${res.status}, non-JSON body`, null); }
  const list = extractList(body);
  if (!Array.isArray(list) || list.length === 0) {
    throw new TrendError(`${category}: no items (upstream code=${body?.code} msg=${body?.msg})`, body);
  }
  const scrapedAt = new Date().toISOString();
  return list.map((it, n) => ({ ...normalizers[category](it, n + 1), countryCode: opts.countryCode ?? 'US', period: opts.period ?? 7, scrapedAt }));
}
