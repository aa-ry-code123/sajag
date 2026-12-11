// SAJAG Companion service worker: schedules drills, holds the pending drill, queues and syncs logs.
import { nextDrillTime, canRunDrill, pickDrill, PENDING_TTL_MS, HOUR } from './lib/schedule.js';
import { validateLog, pruneQueue, backoffMs } from './lib/logs.js';
import { DRILL_IDS, DRILLS } from './lib/drills.js';

/** Drills that practise the skill the child finds hardest in the game (from the server's config). */
const focusIdsFor = (skill) => (skill ? DRILLS.filter((d) => d.skill === skill).map((d) => d.id) : []);

const DEFAULTS = {
  consent: false,
  serverUrl: 'https://sajag-zeta.vercel.app',
  deviceToken: null,
  device: null,
  playerName: null,
  config: { enabled: true, frequency: 3 },
  pausedUntil: 0,
  nextDrillAt: 0,
  lastDrillAt: 0,
  pending: null,         // { drillId, createdAt }
  recentDrills: [],
  queue: [],             // ExtensionLog[]
  syncFailures: 0,
  nextSyncAt: 0,
  lastSyncAt: 0,
  lastSyncError: null,
  drillsDone: 0,
  activeSince: Date.now(),
};

const get = async () => ({ ...DEFAULTS, ...(await chrome.storage.local.get(null)) });
const set = (patch) => chrome.storage.local.set(patch);

async function api(state, path, init = {}) {
  let res;
  try {
    res = await fetch(state.serverUrl.replace(/\/+$/, '') + '/api' + path, {
      ...init,
      headers: { 'content-type': 'application/json', ...(state.deviceToken ? { authorization: 'Bearer ' + state.deviceToken } : {}), ...(init.headers || {}) },
    });
  } catch {
    throw new Error(`Could not reach the SAJAG server (${state.serverUrl}). Check the address and your connection.`);
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(body.error || 'HTTP ' + res.status); e.status = res.status; throw e; }
  return body;
}

async function scheduleNext(state, now = Date.now()) {
  const at = nextDrillTime(now, state.config?.frequency ?? 3, state.lastDrillAt);
  await set({ nextDrillAt: at });
  return at;
}

async function tick() {
  const now = Date.now();
  const s = await get();
  if (s.pending && now - s.pending.createdAt > PENDING_TTL_MS) {
    await set({ pending: null });
    s.pending = null;
    await scheduleNext(s, now);
  }
  if (!s.nextDrillAt) await scheduleNext(s, now);
  else if (!s.pending && now >= s.nextDrillAt) {
    const ok = canRunDrill(s, now);
    if (ok.ok) await makePending(s, now);
    else if (ok.reason !== 'quiet_hours') await scheduleNext(s, now);
    // In quiet hours we simply wait; the next tick after 06:00 picks it up.
  }
  if (now >= s.nextSyncAt) await syncLogs();
}

async function makePending(s, now, forcedId) {
  const longSession = now - (s.activeSince || now) > 90 * 60_000;
  const drillId = forcedId && DRILL_IDS.includes(forcedId) ? forcedId : pickDrill(DRILL_IDS, s.recentDrills, { longSession, focusIds: focusIdsFor(s.focusSkill) });
  await set({ pending: { drillId, createdAt: now } });
}

async function refreshConfig() {
  const s = await get();
  if (!s.deviceToken) return;
  try {
    const cfg = await api(s, '/ext/config');
    await set({ config: { enabled: !!cfg.enabled, frequency: Number(cfg.frequency) || 3 }, playerName: cfg.playerName, focusSkill: cfg.focusSkill || null, story: cfg.story || null, lastSyncError: null });
  } catch (e) {
    if (e.status === 401 || e.status === 404) await unpair('Device was removed by a parent. Please pair again.');
  }
}

async function unpair(reason = null) {
  await set({ deviceToken: null, device: null, playerName: null, story: null, focusSkill: null, pending: null, lastSyncError: reason });
}

let syncing = false;
async function syncLogs() {
  if (syncing) return;
  syncing = true;
  try {
    const now = Date.now();
    const s = await get();
    const queue = pruneQueue(s.queue, now);
    if (queue.length !== s.queue.length) await set({ queue });
    if (!s.deviceToken || !queue.length) return;
    const batch = queue.slice(0, 50);
    try {
      await api(s, '/ext/logs', { method: 'POST', body: JSON.stringify({ logs: batch }) });
      const sent = new Set(batch.map((l) => l.id));
      const latest = await get();
      await set({ queue: latest.queue.filter((l) => !sent.has(l.id)), syncFailures: 0, nextSyncAt: 0, lastSyncAt: now, lastSyncError: null });
    } catch (e) {
      if (e.status === 401) { await unpair('Device was removed by a parent. Please pair again.'); return; }
      const f = s.syncFailures + 1;
      await set({ syncFailures: f, nextSyncAt: now + backoffMs(f), lastSyncError: String(e.message || e) });
    }
  } finally {
    syncing = false;
  }
}

chrome.runtime.onInstalled.addListener(() => {
  // Defaults are merged on every read (get()), so nothing needs writing here.
  chrome.alarms.create('tick', { periodInMinutes: 5 });
  chrome.alarms.create('config', { periodInMinutes: 360 });
});
chrome.runtime.onStartup.addListener(() => {
  chrome.alarms.create('tick', { periodInMinutes: 5 });
  chrome.alarms.create('config', { periodInMinutes: 360 });
});
chrome.alarms.onAlarm.addListener((a) => {
  if (a.name === 'tick') tick();
  if (a.name === 'config') refreshConfig();
});
chrome.idle.setDetectionInterval(15 * 60);
chrome.idle.onStateChanged.addListener((st) => { if (st === 'active') set({ activeSince: Date.now() }); });

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  handle(msg, sender).then(reply, (e) => reply({ ok: false, error: String(e.message || e) }));
  return true;
});

async function handle(msg, sender) {
  const s = await get();
  switch (msg?.type) {
    // ---- from content scripts ----
    case 'claimDrill': {
      // Only top-level tabs, and only if a drill is pending and conditions still hold.
      if (!sender.tab || sender.frameId !== 0) return { drillId: null };
      if (!s.pending) return { drillId: null };
      const ok = canRunDrill(s, Date.now());
      if (!ok.ok && !s.pending.forced) return { drillId: null };
      const drillId = s.pending.drillId;
      const now = Date.now();
      await set({ pending: null, lastDrillAt: now, recentDrills: [...s.recentDrills, drillId].slice(-8) });
      await scheduleNext({ ...s, lastDrillAt: now }, now);
      return { drillId };
    }
    case 'log': {
      const clean = validateLog(msg.log);
      if (!clean) return { ok: false, error: 'invalid log' };
      await set({ queue: [...s.queue, clean].slice(-500), drillsDone: s.drillsDone + 1, nextSyncAt: 0 });
      syncLogs();
      return { ok: true };
    }
    // ---- from popup ----
    case 'status':
      return {
        consent: s.consent, serverUrl: s.serverUrl, paired: !!s.deviceToken, playerName: s.playerName, story: s.story || null, focusSkill: s.focusSkill || null,
        config: s.config, pausedUntil: s.pausedUntil, queued: s.queue.length, lastSyncAt: s.lastSyncAt,
        lastSyncError: s.lastSyncError, drillsDone: s.drillsDone, nextDrillAt: s.nextDrillAt, drillIds: DRILL_IDS,
      };
    case 'consent':
      await set({ consent: !!msg.value });
      return { ok: true };
    case 'setServer':
      await set({ serverUrl: String(msg.url || DEFAULTS.serverUrl) });
      return { ok: true };
    case 'pair': {
      const res = await api({ ...s, deviceToken: null }, '/ext/pair', {
        method: 'POST', body: JSON.stringify({ code: String(msg.code).trim().toUpperCase(), label: msg.label || 'Browser' }),
      });
      await set({ deviceToken: res.deviceToken, device: res.device, playerName: res.playerName,
        config: { enabled: res.device.enabled, frequency: res.device.frequency }, lastSyncError: null });
      await scheduleNext(await get());
      await refreshConfig();
      return { ok: true, playerName: res.playerName };
    }
    case 'unpair':
      await unpair();
      return { ok: true };
    case 'pause':
      await set({ pausedUntil: Date.now() + 24 * HOUR });
      return { ok: true };
    case 'resume':
      await set({ pausedUntil: 0 });
      return { ok: true };
    case 'syncNow':
      await set({ nextSyncAt: 0 });
      await syncLogs();
      return { ok: true };
    case 'demoDrill': {
      // "Try one now" from the popup: the child or parent asks for a drill on the current tab.
      if (!s.consent) return { ok: false, error: 'consent required' };
      await set({ pending: { drillId: msg.drillId && DRILL_IDS.includes(msg.drillId) ? msg.drillId : pickDrill(DRILL_IDS, s.recentDrills, { longSession: true }), createdAt: Date.now(), forced: true } });
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      let shown = null;
      if (tab?.id) shown = await chrome.tabs.sendMessage(tab.id, { type: 'checkDrill' }).catch(() => null);
      if (shown?.shown) return { ok: true };
      await set({ pending: null });
      if (shown?.reason === 'sensitive') return { ok: false, error: 'Drills never appear on banking, payment, email, login or government pages. Open an everyday site, like a news or video site, and try again.' };
      return { ok: false, error: 'Open an everyday website in this tab (a news, video or games site), then try again. Drills cannot appear on browser pages or the new-tab page.' };
    }
    default:
      return { ok: false, error: 'unknown message' };
  }
}
