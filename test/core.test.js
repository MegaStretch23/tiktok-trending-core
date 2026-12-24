import test from 'node:test';
import assert from 'node:assert/strict';
import { collect, fetchHashtags } from '../src/index.js';

// Hand-written fixtures, not TikTok output.
const item = (id, name) => ({ hashtagID: id, hashtagName: name, rankIndex: 1, vv: 900, publishCnt: 9, industryIDs: [19000000000],
    popularityCurve: [{ timestamp: '1797379200', value: 8.7179 }], topCreators: [{ creatorRank: 1, handleName: 'h' + id, nickname: '', ttUID: 'u' + id, followedCnt: 5 }] });
const answer = (body, status = 200) => ({ ok: status < 400, status, text: async () => JSON.stringify(body) });
const good = (items) => answer({ BaseResp: { StatusCode: 0 }, items });
const base = { countryCode: 'US', period: 7, industries: [], categories: ['hashtags', 'creators'], limit: 20 };

test('views and posts are not swapped, one row per hashtag and creator', async () => {
    const { rows, failures } = await collect({ ...base, industries: ['19000000000'] }, async () => good([item('1', 'a')]));
    assert.equal(failures.length, 0); assert.equal(rows.length, 2);
    assert.equal(rows[0].viewCount, 900); assert.equal(rows[0].videoCnt, 9);
    assert.deepEqual(rows[0].industries, ['Pets']); assert.equal(rows[0].popularityCurve[0].date, '2026-12-16');
    assert.equal(rows[1].url, 'https://www.tiktok.com/@h1'); assert.equal(rows[1].name, 'h1');
});
test('industry goes out as a number', async () => {
    const sent = [];
    await collect({ ...base, industries: ['19000000000'] }, async (_u, o) => { sent.push(JSON.parse(o.body).industryID); return good([item('1', 'a')]); });
    assert.deepEqual(sent, [undefined, 19000000000]);
});
test('a refusal and an empty list are both named, never a silent success', async () => {
    await assert.rejects(fetchHashtags(base, async () => answer({ code: 40101, msg: 'no permission' })), /no permission/);
    const { rows, failures } = await collect(base, async () => good([]));
    assert.equal(rows.length, 0); assert.match(failures[0], /lists nothing/);
});
