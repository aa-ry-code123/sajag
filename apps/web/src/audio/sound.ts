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
