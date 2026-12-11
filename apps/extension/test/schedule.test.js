import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextDrillTime, isQuietHour, canRunDrill, pickDrill, MIN_GAP_MS, HOUR, DAY } from '../lib/schedule.js';

const at = (h, m = 0) => { const d = new Date(2026, 11, 7, h, m, 0, 0); return d.getTime(); };
const seq = (...xs) => { let i = 0; return () => xs[i++ % xs.length]; };

test('quiet hours are 22:00-06:00 local', () => {
  assert.equal(isQuietHour(at(22)), true);
  assert.equal(isQuietHour(at(3)), true);
  assert.equal(isQuietHour(at(5, 59)), true);
  assert.equal(isQuietHour(at(6)), false);
  assert.equal(isQuietHour(at(21, 59)), false);
});

test('next drill never lands in quiet hours, across many random draws', () => {
  for (let i = 0; i < 2000; i++) {
    const now = at(0) + Math.random() * DAY;
    const t = nextDrillTime(now, 1 + Math.random() * 13, now - Math.random() * DAY);
    assert.equal(isQuietHour(t), false, new Date(t).toString());
    assert.ok(t > now);
  }
});

test('next drill respects the 4h minimum gap after the last drill', () => {
  const now = at(10);
  const t = nextDrillTime(now, 14, now - HOUR, () => 0); // very frequent, smallest jitter
  assert.ok(t >= now - HOUR + MIN_GAP_MS);
});

test('mean interval follows frequency (drills per week)', () => {
  let r = 0.5; // middle of jitter range -> exactly mean
  const now = at(9);
  const t = nextDrillTime(now, 7, 0, () => r);
  // 1/day mean -> ~24h later (then possibly shifted out of quiet hours; 09:00 next day is fine)
  assert.ok(Math.abs(t - (now + DAY)) < 1000);
});

test('canRunDrill gates on consent, pairing, parent switch, pause, quiet hours, gap', () => {
  const base = { consent: true, deviceToken: 't', config: { enabled: true }, pausedUntil: 0, lastDrillAt: 0 };
  const now = at(15);
  assert.deepEqual(canRunDrill(base, now), { ok: true });
  assert.equal(canRunDrill({ ...base, consent: false }, now).reason, 'no_consent');
  assert.equal(canRunDrill({ ...base, deviceToken: null }, now).reason, 'not_paired');
  assert.equal(canRunDrill({ ...base, config: { enabled: false } }, now).reason, 'disabled');
  assert.equal(canRunDrill({ ...base, pausedUntil: now + 1000 }, now).reason, 'paused');
  assert.equal(canRunDrill(base, at(23)).reason, 'quiet_hours');
  assert.equal(canRunDrill({ ...base, lastDrillAt: now - HOUR }, now).reason, 'too_soon');
});

test('pickDrill avoids recent drills and holds back the well-being drill unless long session', () => {
  const ids = ['a', 'b', 'c', 'screen_time_nudge'];
  for (let i = 0; i < 200; i++) {
    const id = pickDrill(ids, ['a', 'b']);
    assert.equal(id, 'c');
  }
  assert.equal(pickDrill(ids, [], { longSession: true }, seq(0.1)), 'screen_time_nudge');
  for (let i = 0; i < 100; i++) assert.notEqual(pickDrill(ids, []), 'screen_time_nudge');
});

test('pickDrill practises the focus skill about half the time, and never repeats a recent drill', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  let focus = 0;
  for (let i = 0; i < 400; i++) {
    const r = ((i * 7919) % 1000) / 1000;
    let k = 0; const rand = () => ((r + 0.37 * k++) % 1);
    const id = pickDrill(ids, ['a'], { focusIds: ['a', 'b'] }, rand);
    assert.notEqual(id, 'a');
    if (id === 'b') focus++;
  }
  assert.ok(focus > 120 && focus < 300, `focus picks: ${focus}`);
});
