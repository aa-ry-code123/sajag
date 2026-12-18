// Synthesised audio: UI sounds, footsteps and a gentle generative score in Raag Yaman
// (Sa Re Ga Ma# Pa Dha Ni), so the game ships without audio files.
let ctx: AudioContext | null = null;
let master: GainNode;
let musicGain: GainNode;
let sfxGain: GainNode;
let reverb: ConvolverNode;
let musicTimer: number | null = null;
let soundOn = true;
let musicOn = true;

function ensure() {
  if (ctx) return ctx;
  try {
    ctx = new AudioContext();
  } catch { return null; }
  master = ctx.createGain(); master.gain.value = 0.8; master.connect(ctx.destination);
  musicGain = ctx.createGain(); musicGain.gain.value = musicOn ? 0.16 : 0;
  sfxGain = ctx.createGain(); sfxGain.gain.value = soundOn ? 0.5 : 0;
  reverb = ctx.createConvolver();
  const len = ctx.sampleRate * 2.6;
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
  reverb.buffer = buf;
  const wet = ctx.createGain(); wet.gain.value = 0.5;
  musicGain.connect(master); musicGain.connect(reverb); reverb.connect(wet); wet.connect(master);
  sfxGain.connect(master);
  return ctx;
}

/** Call from a user gesture (browsers block audio until then). */
export function unlockAudio() {
  const c = ensure();
  if (c?.state === 'suspended') c.resume().catch(() => {});
  if (musicOn) startMusic();
}

export function setAudio(opts: { sound: boolean; music: boolean }) {
  soundOn = opts.sound; musicOn = opts.music;
  if (!ctx) return;
  sfxGain.gain.value = soundOn ? 0.5 : 0;
  musicGain.gain.setTargetAtTime(musicOn ? 0.16 : 0, ctx.currentTime, 0.4);
  if (musicOn) startMusic(); else stopMusic();
}

function tone(freq: number, dur: number, type: OscillatorType, gain: number, when = 0, dest?: AudioNode) {
  const c = ensure(); if (!c) return;
  const t = c.currentTime + when;
  const o = c.createOscillator(); const g = c.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest ?? sfxGain);
  o.start(t); o.stop(t + dur + 0.05);
}

export const sfx = {
  click: () => tone(880, 0.06, 'triangle', 0.25),
  hover: () => tone(1320, 0.03, 'sine', 0.08),
  flag: () => { tone(988, 0.08, 'triangle', 0.3); tone(1318, 0.12, 'triangle', 0.25, 0.06); },
  good: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', 0.25, i * 0.08)),
  bad: () => { tone(220, 0.35, 'sawtooth', 0.12); tone(196, 0.4, 'sawtooth', 0.1, 0.12); },
  open: () => { tone(440, 0.1, 'sine', 0.2); tone(660, 0.14, 'sine', 0.2, 0.07); },
  talk: () => tone(500 + Math.random() * 300, 0.04, 'square', 0.04),
  fanfare: () => [392, 523, 659, 784, 659, 1046].forEach((f, i) => tone(f, 0.45, 'triangle', 0.22, i * 0.12)),
  /** A quiet two-tone vehicle horn; volume 0..1 (fades with distance). */
  honk: (volume = 0.6) => {
    const c = ensure(); if (!c || !soundOn || volume <= 0.02) return;
    const v = Math.min(1, volume) * 0.06;
    for (const [f, d] of [[392, 0], [440, 0.18]] as const) {
      const t = c.currentTime + d;
      const o1 = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
      o1.type = 'square'; o2.type = 'sawtooth'; o1.frequency.value = f; o2.frequency.value = f * 1.26;
      lp.type = 'lowpass'; lp.frequency.value = 1600;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.02); g.gain.setValueAtTime(v, t + 0.14); g.gain.linearRampToValueAtTime(0, t + 0.17);
      o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(sfxGain);
      o1.start(t); o2.start(t); o1.stop(t + 0.2); o2.stop(t + 0.2);
    }
  },
  step: () => {
    const c = ensure(); if (!c || !soundOn) return;
    const len = 0.05 * c.sampleRate;
    const b = c.createBuffer(1, len, c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
    const s = c.createBufferSource(); s.buffer = b;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
    const g = c.createGain(); g.gain.value = 0.18;
    s.connect(f); f.connect(g); g.connect(sfxGain); s.start();
  },
};

// Raag Yaman, around Sa = C4. Ma is tivra (F#).
const SA = 261.63;
const YAMAN = [0, 2, 4, 6, 7, 9, 11, 12, 14, 16];
function startMusic() {
  const c = ensure(); if (!c || musicTimer !== null) return;
  let step = 0;
  let idx = 4;
  const tick = () => {
    const t = c.currentTime;
    if (step % 8 === 0) {
      // tanpura-like drone: Pa and Sa
      for (const [f, gn] of [[SA / 2, 0.35], [SA * 0.75, 0.25], [SA, 0.2]] as const) {
        const o = c.createOscillator(); const g = c.createGain();
        o.type = 'sawtooth'; o.frequency.value = f;
        const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gn * 0.25, t + 0.6); g.gain.linearRampToValueAtTime(0, t + 5.5);
        o.connect(lp); lp.connect(g); g.connect(musicGain); o.start(t); o.stop(t + 6);
      }
    }
    if (Math.random() < 0.72) {
      idx = Math.max(0, Math.min(YAMAN.length - 1, idx + Math.round((Math.random() - 0.5) * 3)));
      const f = SA * Math.pow(2, YAMAN[idx] / 12);
      tone(f, 1.4, 'sine', 0.35, 0, musicGain);
      tone(f * 2, 0.8, 'triangle', 0.05, 0, musicGain);
    }
    step++;
  };
  tick();
  musicTimer = window.setInterval(tick, 700);
}
function stopMusic() { if (musicTimer !== null) { clearInterval(musicTimer); musicTimer = null; } }

// ---------------- People and the town: voices, crowd murmur, engines ----------------

let voicesOn = true;
export function setVoices(on: boolean) { voicesOn = on; if (!on) try { speechSynthesis.cancel(); } catch { /* no speech */ } }

const BCP: Record<string, string> = { en: 'en-IN', hi: 'hi-IN', bn: 'bn-IN', mr: 'mr-IN', te: 'te-IN', ta: 'ta-IN' };
/** A steady voice per character: the same person always sounds the same (pitch and speed from their id). */
function voiceShape(who: string) {
  let h = 0; for (const ch of who) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return { pitch: 0.8 + (h % 9) / 16, rate: 0.95 + ((h >> 4) % 5) / 40, pick: h };
}
/**
 * Says a line out loud with the browser's own speech voices (Indian English or the Indian language when the
 * device has one). Emoji and stage marks are left out. A new line cuts off the one before.
 */
export function speak(text: string, who: string, lang: string, opts: { child?: boolean; female?: boolean } = {}) {
  if (!voicesOn || !soundOn || typeof speechSynthesis === 'undefined') return;
  const clean = text.replace(/[\p{Extended_Pictographic}\u200d\ufe0f]/gu, '').replace(/[*_~]/g, '').trim();
  if (!clean || clean === '…') return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(clean);
    const want = BCP[lang] ?? 'en-IN';
    const all = speechSynthesis.getVoices();
    const same = all.filter((v) => v.lang === want);
    const pool = same.length ? same : all.filter((v) => v.lang.startsWith(want.slice(0, 2))).concat(all.filter((v) => v.lang === 'en-IN'));
    const s = voiceShape(who);
    if (pool.length) u.voice = pool[s.pick % pool.length];
    u.lang = u.voice?.lang ?? want;
    u.pitch = Math.min(2, s.pitch + (opts.child ? 0.35 : 0) + (opts.female ? 0.15 : 0));
    u.rate = s.rate;
    u.volume = 0.9;
    speechSynthesis.speak(u);
  } catch { /* speech not available */ }
}
export function stopSpeaking() { try { speechSynthesis.cancel(); } catch { /* none */ } }

/** Looping beds: crowd murmur (filtered noise with talking-like wobble) and the player's engine. */
let bed: { murmur: GainNode; murmurF: BiquadFilterNode; engine: GainNode; engineO: OscillatorNode; engineO2: OscillatorNode; engineF: BiquadFilterNode; babble: number } | null = null;
function ensureBed() {
  const c = ensure(); if (!c || bed) return bed;
  const len = c.sampleRate * 4;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  let b = 0; for (let i = 0; i < len; i++) { b = b * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = b * 6; }
  const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
  const murmurF = c.createBiquadFilter(); murmurF.type = 'bandpass'; murmurF.frequency.value = 420; murmurF.Q.value = 0.9;
  const murmur = c.createGain(); murmur.gain.value = 0;
  src.connect(murmurF); murmurF.connect(murmur); murmur.connect(sfxGain); src.start();
  const engineO = c.createOscillator(), engineO2 = c.createOscillator(); engineO.type = 'sawtooth'; engineO2.type = 'square';
  const engineF = c.createBiquadFilter(); engineF.type = 'lowpass'; engineF.frequency.value = 500;
  const engine = c.createGain(); engine.gain.value = 0;
  engineO.connect(engineF); engineO2.connect(engineF); engineF.connect(engine); engine.connect(sfxGain);
  engineO.frequency.value = 40; engineO2.frequency.value = 41; engineO.start(); engineO2.start();
  bed = { murmur, murmurF, engine, engineO, engineO2, engineF, babble: 0 };
  return bed;
}

/** A short voiced syllable, like a word heard across the market. */
function babble(vol: number) {
  const c = ensure(); if (!c) return;
  const t = c.currentTime;
  const o = c.createOscillator(), f1 = c.createBiquadFilter(), g = c.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(140 + Math.random() * 120, t); o.frequency.linearRampToValueAtTime(110 + Math.random() * 160, t + 0.25);
  f1.type = 'bandpass'; f1.frequency.setValueAtTime(500 + Math.random() * 900, t); f1.frequency.linearRampToValueAtTime(400 + Math.random() * 1400, t + 0.25); f1.Q.value = 6;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.04); g.gain.linearRampToValueAtTime(0, t + 0.22 + Math.random() * 0.15);
  o.connect(f1); f1.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + 0.45);
}

/**
 * Called a few times a second by the game: how many people are near, and the player's engine (kind and speed).
 * Crowds murmur and now and then a voice carries; engines rise in pitch with speed.
 */
export function ambience(a: { people: number; indoors: boolean; engine: 'none' | 'ecycle' | 'scooter' | 'car' | 'plane'; speed: number }) {
  if (!ctx || ctx.state !== 'running') return;
  const b = ensureBed(); if (!b) return;
  const t = ctx.currentTime;
  const crowd = soundOn ? Math.min(1, a.people / 14) : 0;
  b.murmur.gain.setTargetAtTime(crowd * (a.indoors ? 0.05 : 0.09), t, 0.6);
  b.murmurF.frequency.setTargetAtTime(380 + Math.random() * 160, t, 0.2);
  if (crowd > 0.05 && Math.random() < crowd * 0.55) { for (let i = 0, n = 1 + Math.floor(Math.random() * 3); i < n; i++) setTimeout(() => babble(0.012 + crowd * 0.02), i * 160); }
  const base = { none: 0, ecycle: 70, scooter: 55, car: 38, plane: 90 }[a.engine];
  const on = soundOn && a.engine !== 'none';
  const sp = Math.min(1, Math.abs(a.speed) / 15);
  b.engine.gain.setTargetAtTime(on ? (a.engine === 'ecycle' ? 0.015 : 0.035) + sp * 0.03 : 0, t, 0.15);
  b.engineO.frequency.setTargetAtTime(base * (1 + sp * 2.2), t, 0.12);
  b.engineO2.frequency.setTargetAtTime(base * (1 + sp * 2.2) * 1.02, t, 0.12);
  b.engineF.frequency.setTargetAtTime(300 + sp * 1400, t, 0.15);
}

/** A thud for bumps and crashes (louder for harder hits). */
export function bump(strength: number) {
  const c = ensure(); if (!c || !soundOn) return;
  tone(70 + Math.random() * 20, 0.25, 'sine', Math.min(0.5, 0.12 + strength * 0.08));
  sfx.step();
}
