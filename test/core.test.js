import test from 'node:test';
import assert from 'node:assert/strict';
import { buildUrl, fetchTrending, TrendError } from '../src/index.js';

// Fixtures below are hand-written to exercise the field mapping; they are NOT TikTok output.
const fake = (body) => async () => ({ status: 200, json: async () => body });

test('buildUrl carries country, period, limit', () => {
  const u = new URL(buildUrl('hashtags', { countryCode: 'GB', period: 30, limit: 5 }));
  assert.equal(u.searchParams.get('country_code'), 'GB');
  assert.equal(u.searchParams.get('period'), '30');
  assert.equal(u.searchParams.get('limit'), '5');
});

test('normalizes a hashtag list', async () => {
  const rows = await fetchTrending('hashtags', { limit: 1 }, fake({ data: { list: [{ hashtag_name: 'x', publish_cnt: 9, video_cnt: 3, rank_change: 2 }] } }));
  assert.equal(rows[0].name, 'x'); assert.equal(rows[0].viewCount, 9); assert.equal(rows[0].rank, 1);
});

test('refusal is an error, never an empty success', async () => {
  await assert.rejects(fetchTrending('sounds', {}, fake({ code: 40101, msg: 'no permission' })), TrendError);
});
