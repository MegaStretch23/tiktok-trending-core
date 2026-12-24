// Reads the public Trends page of TikTok Creative Center (ads.tiktok.com/creative/creativeCenter/trends/hashtag).
// TikTok shows a visitor who is not logged in the top 3 hashtags per country, period and industry, with 3 creators each.
// This asks for exactly that and does not try to go past it. No login, cookies or signed headers.
export const LIST_URL = 'https://ads.tiktok.com/CreativeOne/KnowledgeAPI/GetHashtagList';
export const COUNTRIES = ['US', 'FR', 'DE', 'IT', 'ES', 'GB', 'AR', 'AU', 'BR', 'CA', 'CO', 'EG', 'ID', 'IL', 'JP', 'KR', 'MY', 'MX', 'PH', 'SA', 'SG', 'ZA', 'TW', 'TH', 'TR', 'AE', 'VN'];
export const PERIODS = [7, 30, 90];
export const INDUSTRIES = {
    10000000000: 'Education', 11000000000: 'Vehicle & Transportation', 12000000000: 'Baby, Kids & Maternity',
    14000000000: 'Beauty & Personal Care', 15000000000: 'Tech & Electronics', 17000000000: 'Travel',
    18000000000: 'Household Products', 19000000000: 'Pets', 21000000000: 'Home Improvement',
    22000000000: 'Apparel & Accessories', 23000000000: 'News & Entertainment', 25000000000: 'Games',
    27000000000: 'Food & Beverage', 28000000000: 'Sports & Outdoor', 29000000000: 'Health',
};

const industryName = (id) => INDUSTRIES[id] ?? String(id);

/** One list. Throws with TikTok's own answer when it refuses; an empty list is returned as []. */
export async function fetchHashtags({ countryCode, period, industry }, fetchImpl = fetch) {
    const body = { timeRange: period, countryCode, page: 1, limit: 20 };
    if (industry) body.industryID = Number(industry);
    const res = await fetchImpl(LIST_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(20_000),
    });
    const text = await res.text();
    let json;
    try { json = JSON.parse(text); } catch { throw new Error(`HTTP ${res.status}, not JSON`); }
    if (!res.ok || json?.BaseResp?.StatusCode !== 0 || !Array.isArray(json.items)) {
        throw new Error(`HTTP ${res.status}: ${text.slice(0, 160)}`);
    }
    return json.items;
}

export function hashtagRow(item, { countryCode, period, industry, scrapedAt }) {
    return {
        rank: item.rankIndex,
        category: 'hashtag',
        name: item.hashtagName,
        id: item.hashtagID,
        viewCount: item.vv ?? null,
        videoCnt: item.publishCnt ?? null,
        rankedIn: industry ? industryName(industry) : 'All industries',
        industries: (item.industryIDs ?? []).map(industryName),
        popularityCurve: (item.popularityCurve ?? []).map((p) => ({
            date: new Date(Number(p.timestamp) * 1000).toISOString().slice(0, 10),
            value: Math.round(p.value * 100) / 100,
        })),
        url: `https://www.tiktok.com/tag/${encodeURIComponent(item.hashtagName)}`,
        countryCode, period, scrapedAt,
    };
}

export function creatorRows(item, { countryCode, period, industry, scrapedAt }) {
    return (item.topCreators ?? []).filter((c) => c.handleName).map((c) => ({
        rank: c.creatorRank,
        category: 'creator',
        name: c.nickname || c.handleName,
        id: c.ttUID,
        handle: c.handleName,
        followers: c.followedCnt ?? null,
        creatorCountry: c.countryCode || null,
        hashtag: item.hashtagName,
        rankedIn: industry ? industryName(industry) : 'All industries',
        url: `https://www.tiktok.com/@${c.handleName}`,
        countryCode, period, scrapedAt,
    }));
}

/** Everything the input asks for, each hashtag and creator once. -> { rows, failures } */
export async function collect({ countryCode, period, industries, categories, limit }, fetchImpl = fetch) {
    const scrapedAt = new Date().toISOString();
    const hashtags = new Map();
    const creators = new Map();
    const failures = [];
    for (const industry of [null, ...new Set(industries)]) {
        const ctx = { countryCode, period, industry, scrapedAt };
        const label = industry ? industryName(industry) : 'All industries';
        try {
            const items = await fetchHashtags(ctx, fetchImpl);
            if (!items.length) failures.push(`${label}: TikTok lists nothing for ${countryCode}, ${period} days`);
            for (const item of items) {
                if (!hashtags.has(item.hashtagID)) hashtags.set(item.hashtagID, hashtagRow(item, ctx));
                for (const c of creatorRows(item, ctx)) if (!creators.has(c.id)) creators.set(c.id, c);
            }
        } catch (err) {
            failures.push(`${label}: ${err.message}`);
        }
    }
    const rows = [];
    if (categories.includes('hashtags')) rows.push(...[...hashtags.values()].slice(0, limit));
    if (categories.includes('creators')) rows.push(...[...creators.values()].slice(0, limit));
    return { rows, failures };
}
