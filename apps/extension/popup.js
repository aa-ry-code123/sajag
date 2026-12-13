const $ = (id) => document.getElementById(id);
const send = (msg) => chrome.runtime.sendMessage(msg);
const DRILL_NAMES = {
  kbc_lottery: 'Lottery prize pop-up', notify_spam: '"Allow notifications" trick', mod_apk: 'Game mod app download', upi_collect: 'UPI "enter PIN to receive"', fake_captcha: 'Fake robot check', vote_hack: 'Hacked friend asking for a vote', fake_virus_alert: 'Fake virus alert', free_diamonds: 'Free diamonds generator',
  lookalike_login: 'Lookalike login', sim_kyc_block: 'SIM/KYC block SMS', deepfake_invest_ad: 'Deepfake investment ad',
  stranger_request: 'Stranger friend request', viral_forward: 'Viral fake forward', screen_time_nudge: 'Screen-time check-in',
};

function show(id) { for (const s of ['consent', 'pair', 'main']) $(s).hidden = s !== id; }
const DEFAULT_SERVER = 'https://sajag-zeta.vercel.app';
const isLocal = (url) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?$/.test(url || '');

async function render() {
  const st = await send({ type: 'status' });
  if (!st.consent) return show('consent');
  if (!st.paired) {
    show('pair');
    $('server').value = st.serverUrl;
    if (st.lastSyncError) $('pairMsg').textContent = st.lastSyncError;
    $('demoPairBtn').hidden = false;
    return;
  }
  show('main');
  $('player').textContent = st.playerName || 'Paired';
  $('avatar').textContent = (st.playerName || '?').trim()[0]?.toUpperCase() || '?';
  const paused = st.pausedUntil > Date.now();
  const disabled = st.config && st.config.enabled === false;
  $('state').textContent = disabled ? 'Drills turned off by parent' : paused ? `Paused until ${new Date(st.pausedUntil).toLocaleString()}` : 'Active — drills can appear any time';
  $('state').className = paused || disabled ? 'paused' : '';
  $('pauseBtn').textContent = paused ? 'Resume now' : 'Pause for 24h';
  $('drills').textContent = st.drillsDone;
  $('queued').textContent = st.queued;
  $('freq').textContent = st.config?.frequency ?? '—';
  const SKILL = { phishing: 'spotting fake messages', fraud: 'money scams', malware: 'fake apps and alerts', passwords: 'passwords', privacy: 'privacy', social_engineering: 'tricks by strangers', misinformation: 'fake news', ai: 'AI and deepfakes', cyberbullying: 'kindness online' };
  const g = st.story;
  $('story').hidden = !g;
  if (g) $('story').textContent = `In the game: ${g.done} of ${g.total} chapters${g.next ? ` · next: ${g.next}` : ''}${st.focusSkill ? ` · practising ${SKILL[st.focusSkill] || st.focusSkill}` : ''}`;
  $('sync').textContent = st.lastSyncError ? `Sync problem: ${st.lastSyncError}` : st.lastSyncAt ? `Last synced ${new Date(st.lastSyncAt).toLocaleString()}` : 'Not synced yet';
  $('demo').hidden = false;
  if ($('demoSel').options.length === 1) for (const id of st.drillIds) $('demoSel').add(new Option(DRILL_NAMES[id] || id, id));
}

$('consentBox').addEventListener('change', (e) => { $('consentBtn').disabled = !e.target.checked; });
$('consentBtn').addEventListener('click', async () => { await send({ type: 'consent', value: true }); render(); });

$('pairBtn').addEventListener('click', async () => {
  const msg = $('pairMsg');
  msg.className = 'msg'; msg.textContent = '';
  const code = $('code').value.trim().toUpperCase();
  if (!/^[A-Z0-9]{6,8}$/.test(code)) { msg.textContent = 'Enter the 6–8 character code from the Data Center.'; return; }
  let url = $('server').value.trim().replace(/\/+$/, '');
  try { url = new URL(url).origin; } catch { msg.textContent = 'Server address is not valid.'; return; }
  if (!isLocal(url) && url !== DEFAULT_SERVER) {
    const granted = await chrome.permissions.request({ origins: [url + '/*'] });
    if (!granted) { msg.textContent = 'Permission to reach the SAJAG server is needed.'; return; }
  }
  await send({ type: 'setServer', url });
  $('pairBtn').disabled = true;
  const res = await send({ type: 'pair', code, label: navigator.userAgent.includes('Edg/') ? 'Edge browser' : 'Chrome browser' });
  $('pairBtn').disabled = false;
  if (!res.ok) { msg.textContent = res.error || 'Pairing failed'; return; }
  render();
});

$('pauseBtn').addEventListener('click', async () => {
  const st = await send({ type: 'status' });
  await send({ type: st.pausedUntil > Date.now() ? 'resume' : 'pause' });
  render();
});
$('syncBtn').addEventListener('click', async () => { await send({ type: 'syncNow' }); render(); });
$('unpairBtn').addEventListener('click', async () => {
  if (!confirm('Unpair this browser? A parent will need to create a new pairing code to pair again.')) return;
  await send({ type: 'unpair' });
  render();
});

// "Try one now": shows a practice drill on the current tab straight away (the tab must be an ordinary web page).
const tryNow = async (drillId, msgEl) => {
  const res = await send({ type: 'demoDrill', drillId });
  if (res.ok) window.close(); else msgEl.textContent = res.error || 'Could not start a drill on this tab.';
};
$('demoBtn').addEventListener('click', () => tryNow($('demoSel').value || undefined, $('sync')));
$('demoPairBtn').addEventListener('click', () => tryNow(undefined, $('pairMsg')));

render();
