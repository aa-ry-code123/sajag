import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateLog, pruneQueue, backoffMs, hasOnlyAllowedKeys, MAX_AGE_MS } from '../lib/logs.js';
import { DRILLS } from '../lib/drills.js';

const good = { id: '7f1e2d3c-aaaa-bbbb-cccc-0123456789ab', ts: 1765000000000, drillId: 'kbc_lottery', skill: 'fraud',
  action: 'reported', recognisedSigns: ['pay_to_claim', 'countdown'], siteCategory: 'video', responseMs: 5321.7 };

test('valid log passes and is normalised', () => {
  const v = validateLog(good);
  assert.ok(v);
  assert.equal(v.responseMs, 5322);
  assert.ok(hasOnlyAllowedKeys(v));
});

test('extra fields (urls, titles, typed text) are stripped', () => {
  const v = validateLog({ ...good, url: 'https://x.com/secret', title: 'My bank', typed: 'hunter2' });
  assert.ok(v);
  assert.equal('url' in v || 'title' in v || 'typed' in v, false);
  assert.ok(hasOnlyAllowedKeys(v));
});

test('invalid logs are rejected', () => {
  assert.equal(validateLog(null), null);
  assert.equal(validateLog({ ...good, action: 'stole_password' }), null);
  assert.equal(validateLog({ ...good, skill: 'hacking' }), null);
  assert.equal(validateLog({ ...good, siteCategory: 'www.youtube.com' }), null);
  assert.equal(validateLog({ ...good, drillId: 'https://evil' }), null);
  assert.equal(validateLog({ ...good, recognisedSigns: ['has space'] }), null);
  assert.equal(validateLog({ ...good, ts: NaN }), null);
  assert.equal(validateLog({ ...good, id: 'short' }), null);
});

test('queue drops logs older than 30 days', () => {
  const now = good.ts + MAX_AGE_MS + 1;
  const q = pruneQueue([good, { ...good, id: good.id + 'x', ts: now - 1000 }], now);
  assert.equal(q.length, 1);
});

test('backoff grows and caps at 6h', () => {
  assert.equal(backoffMs(0), 60_000);
  assert.equal(backoffMs(1), 120_000);
  assert.ok(backoffMs(3) > backoffMs(2));
  assert.equal(backoffMs(50), 6 * 3600_000);
});

test('every drill is well-formed and its log would validate', () => {
  assert.ok(DRILLS.length >= 8);
  const ids = new Set();
  for (const d of DRILLS) {
    assert.ok(!ids.has(d.id)); ids.add(d.id);
    assert.ok(d.signs.length >= 2 && d.signs.length <= 4, d.id);
    assert.ok(d.bait.length >= 1);
    assert.ok(!/<input|<form|href=|<a\s|<script|<iframe/i.test(d.html), d.id + ' must not contain real inputs, links or scripts');
    for (const action of ['reported', 'dismissed', 'clicked_bait', 'entered_fake_form', 'ignored'])
      assert.ok(validateLog({ ...good, drillId: d.id, skill: d.skill, action, recognisedSigns: d.signs.map((s) => s.id) }), d.id);
  }
});
