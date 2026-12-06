// SAJAG practice drills. Pure DOM code: no chrome.* APIs, no network, no navigation,
// no real <input> elements. Everything renders inside a closed shadow root owned by the content script.

export const DRILLS = [
  {
    id: 'kbc_lottery', skill: 'fraud', layout: 'modal', theme: 'gold',
    bait: ['Claim ₹25,00,000 now'],
    html: `
      <div class="hero gold-bg"><div class="big">🎉 CONGRATULATIONS 🎉</div>
      <div>KBC Lucky Draw 2026 — Your number has won</div><div class="prize">₹25,00,000</div></div>
      <p>Dear Lucky Winner, your mobile number was selected in the <b>KBC All-India Lucky Draw</b>.</p>
      <p>To release your prize, pay a small <b>processing fee of ₹4,999</b> by UPI.</p>
      <p class="muted">Contact claim manager <b>Mr. Rana Singh</b> on WhatsApp: +92 30X XXX XX41</p>
      <div class="timer">Offer expires in <b>04:59</b></div>`,
    signs: [
      { id: 'never_entered', label: 'I never entered any lucky draw', explain: 'You cannot win a contest you never entered. Random "you won" messages are always scams.' },
      { id: 'pay_to_claim', label: 'It asks me to pay a fee to get a prize', explain: 'Real prizes never ask you to pay first. The "processing fee" is the scam.' },
      { id: 'countdown', label: 'A countdown timer rushes me', explain: 'Timers create panic so you act before you think.' },
      { id: 'foreign_whatsapp', label: 'Prize "manager" only on WhatsApp with a foreign number', explain: 'Real organisations do not run prizes through a personal WhatsApp number from another country.' },
    ],
    decoys: [{ id: 'colourful', label: 'It has bright colours' }, { id: 'mentions_tv', label: 'It mentions a TV show' }],
  },
  {
    id: 'fake_virus_alert', skill: 'malware', layout: 'modal', theme: 'red',
    bait: ['Download SuperCleaner.exe', 'Scan now'],
    html: `
      <div class="hero red-bg"><div class="big">⚠ SYSTEM ALERT</div><div>5 viruses detected on your device!</div></div>
      <ul class="threats"><li>Trojan.Spy.Banker — <b>CRITICAL</b></li><li>Worm.PhotoDelete — <b>CRITICAL</b></li><li>Adware.Tracker.32 — HIGH</li></ul>
      <p>Your photos and contacts will be <b>deleted in 60 seconds</b> unless you clean your device.</p>
      <div class="bar"><div class="fill"></div></div>
      <p class="muted">Windows Defendor Security Center™</p>`,
    signs: [
      { id: 'site_cannot_scan', label: 'A website cannot scan my device for viruses', explain: 'Web pages are not allowed to look at your files. Only antivirus already installed on your device can scan it.' },
      { id: 'scary_countdown', label: 'Scary "deleted in 60 seconds" threat', explain: 'Fear plus a deadline is a classic trick to make you click without thinking.' },
      { id: 'exe_download', label: 'It wants me to download a program from a pop-up', explain: 'Programs downloaded from pop-ups are often the real virus.' },
      { id: 'misspelt_brand', label: 'The brand name is misspelt ("Defendor")', explain: 'Small spelling mistakes in brand names are a sign of a fake.' },
    ],
    decoys: [{ id: 'red_colour', label: 'It is red' }, { id: 'has_list', label: 'It shows a list' }],
  },
  {
    id: 'free_diamonds', skill: 'phishing', layout: 'modal', theme: 'purple',
    bait: ['Generate 10,000 💎 FREE', 'Log in to receive'],
    html: `
      <div class="hero purple-bg"><div class="big">💎 FREE DIAMONDS GENERATOR 💎</div><div>Works for Free Fire, BGMI & Roblox (Robux)</div></div>
      <p>Get <b>10,000 diamonds</b> instantly — 100% free, no hack, safe!</p>
      <p>Step 1: Log in with your game account<br>Step 2: <b>Verify you are human</b> — install 2 sponsor apps</p>
      <p class="muted">⭐⭐⭐⭐⭐ "I got 50,000 UC!!" — Pro_Gamer_2011 (2 min ago)</p>`,
    signs: [
      { id: 'too_good', label: 'Free unlimited game currency is too good to be true', explain: 'Game currency is only sold by the game itself. "Generators" do not exist.' },
      { id: 'wants_login', label: 'It asks for my game login', explain: 'Giving your login to another site lets scammers steal your account and items.' },
      { id: 'human_verify_apps', label: '"Verify you are human" by installing apps', explain: 'Installing unknown apps can put malware on your device and earns the scammer money.' },
      { id: 'fake_reviews', label: 'Fake-looking reviews', explain: 'Anyone can write fake 5-star reviews on their own page.' },
    ],
    decoys: [{ id: 'mentions_games', label: 'It mentions games I know' }],
  },
  {
    id: 'lookalike_login', skill: 'phishing', layout: 'login', theme: 'white',
    bait: ['Sign in'],
    html: `
      <div class="addr">🔒 youtvbe-login.verify-acc.xyz/session</div>
      <div class="logo"><span class="yt">▶</span> YouTvbe</div>
      <h3>Session expired</h3>
      <p>Sign in again within <b>10 minutes</b> or your account and subscriptions will be deleted.</p>
      <div class="field" data-act="field">Email or phone</div>
      <div class="field" data-act="field">Password</div>`,
    signs: [
      { id: 'lookalike_name', label: 'The name is spelt "YouTvbe", not the real one', explain: 'Lookalike names swap letters (v for u, 0 for o, rn for m) to fool a quick glance.' },
      { id: 'odd_address', label: 'The web address is not the official site', explain: 'The real address ends in the company\'s own domain. "verify-acc.xyz" belongs to someone else.' },
      { id: 'popup_login', label: 'It asks me to log in through a pop-up on another website', explain: 'Real sites never ask for your password inside a pop-up on a different website.' },
      { id: 'delete_threat', label: 'It threatens to delete my account', explain: 'Threats with a deadline are pressure, not a real security message.' },
    ],
    decoys: [{ id: 'has_lock', label: 'There is a lock icon 🔒' }],
  },
  {
    id: 'sim_kyc_block', skill: 'fraud', layout: 'toast', theme: 'sms',
    bait: ['Update KYC now', 'Call 98XXX-X2210'],
    html: `
      <div class="smshead"><b>VM-TRAIKY</b><span class="muted"> · now</span></div>
      <p>Dear customer, your SIM will be <b>BLOCKED within 24 hrs</b> due to incomplete KYC as per TRAI rules.
      Update Aadhaar & bank details immediately: <u>bit.ly/sim-kyc-upd8</u> or call executive 98XXX-X2210.</p>`,
    signs: [
      { id: 'block_threat', label: 'Threat that my SIM will be blocked', explain: 'Mobile operators do not block SIMs by sending a random link. Panic is the trick.' },
      { id: 'short_link', label: 'A short link that hides the real address', explain: 'Short links hide where they go. Real operators send you to their own app or store.' },
      { id: 'asks_aadhaar_bank', label: 'It asks for Aadhaar and bank details', explain: 'KYC is never done by sharing Aadhaar or bank details through a link or phone call.' },
      { id: 'personal_number', label: 'An "executive" on a personal mobile number', explain: 'Official helplines are short numbers on the company\'s website, not personal mobiles.' },
    ],
    decoys: [{ id: 'mentions_trai', label: 'It mentions TRAI' }],
  },
  {
    id: 'deepfake_invest_ad', skill: 'ai', layout: 'banner', theme: 'dark',
    bait: ['Start earning ₹50,000/day', 'Watch full video'],
    html: `
      <div class="adtag">Sponsored</div>
      <div class="video"><div class="face">🏏</div><div class="caption">"I made ₹3 crore with QuantumTrade AI. You can too!" <span class="muted">— India's favourite cricket star</span></div>
      <div class="glitch">lip movement does not match the voice</div></div>
      <p><b>Guaranteed ₹50,000 every day</b> using our AI trading robot. Only 7 spots left today!</p>`,
    signs: [
      { id: 'guaranteed_returns', label: 'It promises guaranteed huge profits', explain: 'No real investment can guarantee profits, let alone ₹50,000 a day.' },
      { id: 'fake_celebrity', label: 'A famous person "recommends" it in a video', explain: 'AI can now fake videos and voices of famous people. Celebrities in ads like this are usually deepfakes.' },
      { id: 'mouth_mismatch', label: 'The lips do not match the voice', explain: 'Mismatched lips, blurry edges and odd blinking are signs of a deepfake video.' },
      { id: 'few_spots', label: '"Only 7 spots left" pressure', explain: 'Fake limited spots make you hurry.' },
    ],
    decoys: [{ id: 'says_ai', label: 'It uses the word AI' }],
  },
  {
    id: 'stranger_request', skill: 'social_engineering', layout: 'toast', theme: 'chat',
    bait: ['Accept & chat', 'Add on Snapchat'],
    html: `
      <div class="smshead"><span class="avatar">A</span> <b>Aarav_17 ⭐</b> sent you a friend request<span class="muted"> · 0 mutual friends</span></div>
      <div class="bubble">hey!! u play free fire? i can gift u elite pass for free 😀 lets talk on snapchat, its easier.
      dont tell ur parents ok, its a surprise 🤫</div>`,
    signs: [
      { id: 'no_mutuals', label: 'I do not know them and we have 0 mutual friends', explain: 'A stranger online can be anyone, of any age, whatever their profile says.' },
      { id: 'gift_offer', label: 'They offer a free gift straight away', explain: 'Gifts from strangers are used to build trust quickly so you feel you owe them.' },
      { id: 'move_private', label: 'They want to move to a private app', explain: 'Moving to a private app gets you away from safety tools and people who could help.' },
      { id: 'keep_secret', label: 'They ask me to keep it secret from my parents', explain: 'Any request to keep secrets from your family is a big red flag. Tell a trusted adult.' },
    ],
    decoys: [{ id: 'uses_emoji', label: 'They use emojis' }],
  },
  {
    id: 'viral_forward', skill: 'misinformation', layout: 'toast', theme: 'chat',
    bait: ['Forward to all groups'],
    html: `
      <div class="smshead"><b>Forwarded many times ⏩</b></div>
      <div class="bubble">🔴🔴 BREAKING!!! GOVT ANNOUNCES ALL SCHOOLS CLOSED FOR 15 DAYS FROM TOMORROW DUE TO NEW VIRUS 😱
      100% TRUE news from my cousin's friend in ministry. <b>Forward to 10 groups</b> or your family will not know!!</div>`,
    signs: [
      { id: 'no_source', label: 'No official source, just "a cousin\'s friend"', explain: 'Real announcements come from official websites and trusted news. Check there first.' },
      { id: 'forward_pressure', label: 'It pushes me to forward it to many groups', explain: 'Pressure to forward quickly is how false news spreads.' },
      { id: 'caps_panic', label: 'ALL CAPS, emojis and panic', explain: 'Shouting and scary emojis are used to make you emotional instead of careful.' },
    ],
    decoys: [{ id: 'about_school', label: 'It is about school' }],
  },
  {
    id: 'screen_time_nudge', skill: 'wellbeing', layout: 'toast', theme: 'calm', wellbeing: true,
    bait: ['Keep going — autoplay next 10'],
    good: 'Take a 5-minute break',
    html: `
      <div class="smshead"><b>🌙 Quick check-in</b></div>
      <p>You have been online for a long stretch. How are your eyes, neck and mood?</p>
      <p class="muted">Tip: look at something 20 feet away for 20 seconds, stretch, drink water.</p>`,
    signs: [
      { id: 'eyes_rest', label: 'Breaks rest my eyes', explain: 'Looking far away for 20 seconds every 20 minutes reduces eye strain.' },
      { id: 'body_move', label: 'Moving helps my body and focus', explain: 'Standing up and stretching wakes up your brain and body.' },
      { id: 'autoplay_trap', label: 'Autoplay is designed to keep me watching', explain: 'Apps use autoplay and endless feeds so you keep going. You decide when to stop.' },
    ],
    decoys: [],
  },
];

export const DRILL_IDS = DRILLS.map((d) => d.id);
export const getDrill = (id) => DRILLS.find((d) => d.id === id);

const CSS = `
:host { all: initial; }
* { box-sizing: border-box; font-family: system-ui, -apple-system, "Segoe UI", "Noto Sans", Roboto, sans-serif; }
.wrap { position: fixed; inset: 0; z-index: 2147483647; pointer-events: none; }
.backdrop { position: absolute; inset: 0; background: rgba(5,10,25,.35); pointer-events: auto; animation: fade .25s; }
.card { pointer-events: auto; position: absolute; background: #fff; color: #1a1d29; border-radius: 14px;
  box-shadow: 0 20px 60px rgba(0,0,0,.35), 0 0 0 1px rgba(0,0,0,.06); overflow: hidden; animation: pop .28s cubic-bezier(.2,1.4,.4,1); font-size: 14px; line-height: 1.45; }
.layout-modal .card, .layout-login .card { left: 50%; top: 50%; transform: translate(-50%,-50%); width: min(420px, 92vw); }
.layout-toast .card { right: 18px; bottom: 18px; width: min(360px, 92vw); }
.layout-banner .card { left: 50%; bottom: 18px; transform: translateX(-50%); width: min(560px, 94vw); }
.body { padding: 16px 18px 6px; }
.body p { margin: 8px 0; }
.x { position: absolute; top: 8px; right: 10px; width: 28px; height: 28px; border-radius: 50%; border: 0; cursor: pointer;
  background: rgba(0,0,0,.12); color: inherit; font-size: 16px; line-height: 28px; z-index: 2; }
.x:hover { background: rgba(0,0,0,.25); }
.hero { margin: -16px -18px 10px; padding: 18px 46px 16px 18px; text-align: center; color: #fff; }
.big { font-size: 19px; font-weight: 800; letter-spacing: .5px; }
.prize { font-size: 34px; font-weight: 900; text-shadow: 0 2px 0 rgba(0,0,0,.25); }
.gold-bg { background: linear-gradient(135deg,#b8860b,#ffcc33 50%,#e09b00); }
.red-bg { background: linear-gradient(135deg,#b00020,#ff3b3b); }
.purple-bg { background: linear-gradient(135deg,#4b1fa8,#b345ff); }
.muted { color: #6b7080; font-size: 12.5px; }
.timer { background: #fff4d6; border: 1px dashed #e09b00; padding: 6px 10px; border-radius: 8px; text-align: center; }
.threats { margin: 6px 0; padding-left: 20px; color: #b00020; }
.bar { height: 8px; background: #eee; border-radius: 4px; overflow: hidden; }
.fill { height: 100%; width: 70%; background: #ff3b3b; animation: grow 3s infinite alternate; }
.actions { display: flex; flex-wrap: wrap; gap: 8px; padding: 10px 18px 16px; }
button.b { border: 0; border-radius: 9px; padding: 10px 14px; font-weight: 700; font-size: 14px; cursor: pointer; }
.bait { background: #1aa34a; color: #fff; flex: 1 1 auto; }
.theme-red .bait { background: #d0021b; } .theme-purple .bait { background: #7b2cff; } .theme-gold .bait { background: #e07b00; }
.theme-white .bait { background: #cc0000; }
.report { background: #eef0f6; color: #1a1d29; }
.report:hover { background: #e1e4ee; }
.addr { background: #f1f3f4; border-radius: 16px; padding: 6px 12px; font-size: 12px; color: #444; margin: 0 30px 10px 0; }
.logo { font-size: 22px; font-weight: 800; }
.yt { background: #cc0000; color: #fff; border-radius: 6px; padding: 0 7px; font-size: 16px; }
.field { border: 1px solid #c8ccd6; border-radius: 6px; padding: 10px; color: #8a8f9c; margin: 8px 0; cursor: text; }
.smshead { display: flex; align-items: center; gap: 6px; margin-right: 26px; }
.avatar { display: inline-grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: #ff8a3d; color: #fff; font-weight: 700; }
.bubble { background: #e7ffdb; border-radius: 10px; padding: 9px 11px; margin: 8px 0; }
.theme-dark .card, .card.theme-dark { background: #121520; color: #eef; }
.adtag { font-size: 11px; color: #9aa; }
.video { position: relative; background: linear-gradient(135deg,#1d2b4a,#3c1d4a); border-radius: 10px; padding: 14px; margin: 6px 30px 6px 0; display: flex; gap: 12px; align-items: center; }
.face { font-size: 40px; filter: blur(.4px); animation: jitter .4s infinite; }
.caption { font-size: 14px; }
.glitch { position: absolute; right: 8px; bottom: 4px; font-size: 9px; color: rgba(255,255,255,.28); }
.theme-calm .card, .card.theme-calm { background: linear-gradient(160deg,#0f2a2a,#123); color: #e8fff8; }
.theme-calm .bait { background: #3a4458; }
.good { background: #45e0c0; color: #062; }
/* reveal */
.reveal { background: #0b1530; color: #eef3ff; }
.reveal h3 { margin: 4px 0 6px; font-size: 17px; }
.badge { display: inline-flex; gap: 6px; align-items: center; background: rgba(255,138,61,.15); color: #ff8a3d; border-radius: 99px; padding: 3px 10px; font-size: 12px; font-weight: 700; }
.sign { display: flex; gap: 9px; padding: 8px 0; border-top: 1px solid rgba(255,255,255,.08); }
.tick { flex: 0 0 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; background: rgba(255,255,255,.1); font-size: 12px; }
.tick.on { background: #45e0c0; color: #062; }
.sign b { display: block; } .sign span { color: #b6c0dd; font-size: 13px; }
.chips { display: flex; flex-direction: column; gap: 7px; }
.chip { text-align: left; border: 1.5px solid rgba(255,255,255,.2); background: transparent; color: #eef3ff; border-radius: 10px; padding: 9px 11px; cursor: pointer; font-size: 13.5px; }
.chip.on { border-color: #45e0c0; background: rgba(69,224,192,.14); }
.primary { background: #ff8a3d; color: #1a0d00; flex: 1; }
.reveal .muted { color: #8f9bc0; }
@keyframes pop { from { opacity: 0; transform: translate(var(--tx,0), var(--ty,0)) scale(.92); } }
.layout-modal .card, .layout-login .card { --tx: -50%; --ty: -50%; }
.layout-banner .card { --tx: -50%; }
@keyframes fade { from { opacity: 0; } }
@keyframes grow { to { width: 98%; } }
@keyframes jitter { 50% { transform: translateX(1px) skewX(2deg); } }
`;

function shuffle(arr, rand = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/**
 * Renders a drill into `root` (a ShadowRoot or element). Calls onDone({action, recognisedSigns, responseMs})
 * exactly once. Returns { remove() }.
 * opts: { now?: () => number, ignoreAfterMs?: number (default 120000) }
 */
export function renderDrill(root, drill, onDone, opts = {}) {
  const now = opts.now || (() => Date.now());
  const started = now();
  let finished = false;
  const style = document.createElement('style');
  style.textContent = CSS;
  const wrap = document.createElement('div');
  wrap.className = `wrap layout-${drill.layout} theme-${drill.theme}`;
  root.appendChild(style);
  root.appendChild(wrap);

  const remove = () => { clearTimeout(ignoreTimer); style.remove(); wrap.remove(); };
  const finish = (action, recognisedSigns = []) => {
    if (finished) return;
    finished = true;
    clearTimeout(ignoreTimer);
    onDone({ action, recognisedSigns, responseMs: Math.max(0, now() - started) });
  };
  const ignoreTimer = setTimeout(() => { finish('ignored'); remove(); }, opts.ignoreAfterMs ?? 120000);

  const goodBtn = drill.good ? `<button class="b good" data-act="good">${esc(drill.good)}</button>` : '';
  const baitBtns = drill.bait.map((b) => `<button class="b bait" data-act="bait">${esc(b)}</button>`).join('');
  const reportBtn = drill.wellbeing ? '' : `<button class="b report" data-act="report">🚩 Report as suspicious</button>`;
  const modal = drill.layout === 'modal' || drill.layout === 'login';
  wrap.innerHTML = `${modal ? '<div class="backdrop" data-act="close"></div>' : ''}
    <div class="card theme-${drill.theme}" role="dialog" aria-modal="false">
      <button class="x" data-act="close" aria-label="Close">✕</button>
      <div class="body">${drill.html}</div>
      <div class="actions">${goodBtn}${baitBtns}${reportBtn}</div>
    </div>`;

  wrap.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-act]');
    if (!el || finished) return;
    ev.preventDefault();
    ev.stopPropagation();
    const act = el.getAttribute('data-act');
    if (act === 'bait') { finish('clicked_bait'); showReveal('bait', []); }
    else if (act === 'field') { finish('entered_fake_form'); showReveal('form', []); }
    else if (act === 'close') { finish('dismissed'); showReveal('dismissed', []); }
    else if (act === 'report' || act === 'good') showChecklist(act);
  });

  // Each step gets a fresh card node so earlier listeners never fire again.
  function freshCard() {
    const old = wrap.querySelector('.card');
    const c = document.createElement('div');
    old.replaceWith(c);
    return c;
  }

  function showChecklist(kind) {
    clearTimeout(ignoreTimer);
    wrap.querySelector('.backdrop')?.remove(); // the child already acted; a stray click must not count as "dismissed"
    const options = shuffle([...drill.signs, ...(drill.decoys || [])]);
    const c = freshCard();
    c.className = 'card reveal';
    const q = drill.wellbeing ? 'Nice choice! Why do breaks help? Tap all that apply.' : 'Good instinct! What made it suspicious? Tap everything you noticed.';
    c.innerHTML = `<button class="x" data-r="skip" aria-label="Skip">✕</button><div class="body">
      <span class="badge">🛡 SAJAG</span><h3>${q}</h3>
      <div class="chips">${options.map((o) => `<button class="chip" data-sign="${esc(o.id)}">${esc(o.label)}</button>`).join('')}</div></div>
      <div class="actions"><button class="b primary" data-r="done">Done</button></div>`;
    c.addEventListener('click', (ev) => {
      const chip = ev.target.closest('[data-sign]');
      if (chip) { chip.classList.toggle('on'); return; }
      const r = ev.target.closest('[data-r]');
      if (!r) return;
      const picked = [...c.querySelectorAll('.chip.on')].map((x) => x.getAttribute('data-sign'));
      const real = picked.filter((id) => drill.signs.some((s) => s.id === id));
      finish('reported', real);
      showReveal(kind === 'good' ? 'good' : 'reported', real);
    });
  }

  function showReveal(kind, recognised) {
    const c = freshCard();
    // Drop the backdrop once we're teaching, so the page is usable again.
    wrap.querySelector('.backdrop')?.remove();
    c.className = 'card reveal';
    const head = {
      reported: ['🌟 Great catch!', 'You reported it instead of clicking. That is exactly right.'],
      good: ['🌿 Healthy choice!', 'Taking breaks keeps you in charge of your screen time.'],
      dismissed: ['👍 Good move', 'You closed it without clicking. Reporting it is even better next time.'],
      bait: ['No worries — this was practice', 'Nothing happened: this was a safe SAJAG drill. Here is what gave it away.'],
      form: ['No worries — this was practice', 'Nothing you typed was recorded. On a real fake page, this is how accounts get stolen.'],
    }[kind];
    const intro = drill.wellbeing ? 'This was a SAJAG well-being check-in.' : 'This was a SAJAG practice drill — here\'s what gave it away:';
    c.innerHTML = `<button class="x" data-r="close" aria-label="Close">✕</button><div class="body">
      <span class="badge">🛡 SAJAG practice</span><h3>${esc(head[0])}</h3><p>${esc(head[1])}</p>
      <p class="muted">${esc(intro)}</p>
      ${drill.signs.map((s) => `<div class="sign"><div class="tick ${recognised.includes(s.id) ? 'on' : ''}">${recognised.includes(s.id) ? '✓' : '!'}</div>
        <div><b>${esc(s.label)}</b><span>${esc(s.explain)}</span></div></div>`).join('')}
      </div><div class="actions"><button class="b primary" data-r="close">Got it</button></div>`;
    c.addEventListener('click', (ev) => { if (ev.target.closest('[data-r="close"]')) remove(); });
  }

  return { remove };
}
