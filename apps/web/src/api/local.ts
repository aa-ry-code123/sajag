// Offline backend: same contract as the server, stored in this browser only.
// Used when no Sajag server is reachable (e.g. the standalone demo build). Passwords are hashed with PBKDF2.
import {
  buildReport, uid, SKILL_META, noModel, saathiCheck, saathiGuard, saathiRewrite, saathiFeel, saathiLive, saathiScene, saathiEpisode, saathiRecap, saathiStory,
  type Account, type Api, type AssessmentEvent, type ChapterProgress, type Player, type PlayerState, type WorldState,
} from '@sajag/shared';
import { ApiError, type Backend } from './backend';

interface DB {
  accounts: (Account & { pwHash: string; salt: string; vaultHash?: string; vaultSalt?: string })[];
  players: Player[];
  progress: Record<string, ChapterProgress[]>;
  events: Record<string, AssessmentEvent[]>;
  world: Record<string, WorldState>;
  sessions: Record<string, { start: number; end: number }[]>;
  current?: string;
  /** Device-only players already copied to an online account. */
  moved?: string[];
  /** Device player id -> its online copy (set as soon as the copy is created). */
  movedTo?: Record<string, string>;
}

const KEY = 'sajag.local.v1';
let memory: DB | null = null;

function load(): DB {
  if (memory) return memory;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return (memory = JSON.parse(raw));
  } catch { /* storage unavailable */ }
  return (memory = { accounts: [], players: [], progress: {}, events: {}, world: {}, sessions: {} });
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch { /* keep in memory only */ }
}

async function hash(pw: string, saltHex?: string) {
  const salt = saltHex ? hexToBytes(saltHex) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' }, key, 256);
  return { hash: bytesToHex(new Uint8Array(bits)), salt: bytesToHex(salt) };
}
const bytesToHex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
const hexToBytes = (h: string) => new Uint8Array(h.match(/../g)!.map((x) => parseInt(x, 16)));

const vaultTokens = new Map<string, { accountId: string; exp: number }>();

export class LocalBackend implements Backend {
  mode = 'local' as const;
  private acct() {
    const db = load();
    const a = db.accounts.find((x) => x.id === db.current);
    if (!a) throw new ApiError('Not logged in', 401);
    return a;
  }
  private pub(a: DB['accounts'][number]): Account {
    const { pwHash: _p, salt: _s, vaultHash: _v, vaultSalt: _vs, ...rest } = a;
    return { ...rest, vaultConfigured: !!a.vaultHash, biometricConfigured: false };
  }
  private meRes(): Api.MeRes {
    const a = this.acct();
    return { account: this.pub(a), players: load().players.filter((p) => p.accountId === a.id) };
  }
  private own(playerId: string) {
    const a = this.acct();
    const p = load().players.find((x) => x.id === playerId && x.accountId === a.id);
    if (!p) throw new ApiError('Player not found', 404);
    return p;
  }
  private vault(token: string) {
    const v = vaultTokens.get(token);
    if (!v || v.exp < Date.now() || v.accountId !== this.acct().id) throw new ApiError('Data Center locked', 401);
  }

  async me() { try { return this.meRes(); } catch { return null; } }
  async register(r: Api.RegisterReq) {
    const db = load();
    const email = r.email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new ApiError('Enter a valid email', 400);
    if (r.password.length < 8) throw new ApiError('Password must be at least 8 characters', 400);
    if (db.accounts.some((a) => a.email === email)) throw new ApiError('An account with this email already exists on this device', 409);
    const h = await hash(r.password);
    const a = { id: uid(), email, guardianName: r.guardianName.trim(), vaultConfigured: false, biometricConfigured: false, createdAt: Date.now(), pwHash: h.hash, salt: h.salt };
    db.accounts.push(a);
    db.current = a.id;
    save();
    return this.meRes();
  }
  async login(r: Api.LoginReq) {
    const db = load();
    const a = db.accounts.find((x) => x.email === r.email.trim().toLowerCase());
    if (!a || (await hash(r.password, a.salt)).hash !== a.pwHash) throw new ApiError('Email or password is incorrect', 401);
    db.current = a.id;
    save();
    return this.meRes();
  }
  async logout() { const db = load(); db.current = undefined; save(); }
  async deleteAccount(password: string) {
    const a = this.acct();
    if ((await hash(password, a.salt)).hash !== a.pwHash) throw new ApiError('Password is incorrect', 403);
    const db = load();
    const ids = db.players.filter((p) => p.accountId === a.id).map((p) => p.id);
    db.players = db.players.filter((p) => p.accountId !== a.id);
    for (const id of ids) { delete db.progress[id]; delete db.events[id]; delete db.world[id]; delete db.sessions[id]; }
    db.accounts = db.accounts.filter((x) => x.id !== a.id);
    db.current = undefined;
    save();
  }
  async createPlayer(r: Api.CreatePlayerReq) {
    const a = this.acct();
    const p: Player = { id: uid(), accountId: a.id, createdAt: Date.now(), ...r, name: r.name.trim().slice(0, 24) };
    load().players.push(p);
    save();
    return p;
  }
  async updatePlayer(id: string, patch: Partial<Api.CreatePlayerReq>) {
    const p = this.own(id);
    Object.assign(p, patch);
    save();
    return p;
  }
  async state(id: string): Promise<PlayerState> {
    const db = load();
    const player = this.own(id);
    return {
      player,
      progress: db.progress[id] ?? [],
      world: db.world[id] ?? { flags: {}, xp: 0, coins: 0 },
      recentEvents: [...(db.events[id] ?? [])].sort((a, b) => b.ts - a.ts).slice(0, 50),
    };
  }
  async saveProgress(id: string, p: ChapterProgress) {
    this.own(id);
    const db = load();
    const list = (db.progress[id] ??= []);
    const old = list.find((x) => x.chapterId === p.chapterId);
    if (old) {
      old.attempts = Math.max(old.attempts, p.attempts);
      old.bestScore = Math.max(old.bestScore, p.bestScore);
      old.stars = Math.max(old.stars, p.stars) as ChapterProgress['stars'];
      if (old.status !== 'completed') old.status = p.status;
      old.updatedAt = p.updatedAt;
    } else list.push({ ...p });
    save();
  }
  async postEvents(id: string, events: AssessmentEvent[]) {
    this.own(id);
    const db = load();
    const list = (db.events[id] ??= []);
    const seen = new Set(list.map((e) => e.id));
    for (const e of events) if (!seen.has(e.id)) list.push(e);
    if (list.length > 2000) list.splice(0, list.length - 2000);
    save();
  }
  async saveWorld(id: string, w: WorldState) { this.own(id); load().world[id] = w; save(); }
  async session(id: string, s: Api.SessionReq) {
    this.own(id);
    const list = (load().sessions[id] ??= []);
    const last = list.at(-1);
    if (last && last.start === s.start) last.end = s.end; else list.push(s);
    save();
  }
  async setVault(r: Api.SetVaultReq) {
    const a = this.acct();
    if ((await hash(r.accountPassword, a.salt)).hash !== a.pwHash) throw new ApiError('Account password is incorrect', 403);
    if (r.vaultPassword.length < 6) throw new ApiError('Data Center password must be at least 6 characters', 400);
    if (r.vaultPassword === r.accountPassword) throw new ApiError('Use a different password from your account password', 400);
    const h = await hash(r.vaultPassword);
    a.vaultHash = h.hash; a.vaultSalt = h.salt;
    save();
  }
  async unlockVault(vaultPassword: string) {
    const a = this.acct();
    if (!a.vaultHash) throw new ApiError('No Data Center password has been set yet', 400, 'vault_not_configured');
    if ((await hash(vaultPassword, a.vaultSalt)).hash !== a.vaultHash) throw new ApiError('Incorrect Data Center password', 401);
    const vaultToken = uid();
    const expiresAt = Date.now() + 15 * 60000;
    vaultTokens.set(vaultToken, { accountId: a.id, exp: expiresAt });
    return { vaultToken, expiresAt };
  }
  async report(id: string, token: string) {
    this.vault(token);
    const p = this.own(id);
    const db = load();
    return buildReport({ playerId: id, playerName: p.name, events: db.events[id] ?? [], progress: db.progress[id] ?? [], devices: [], extensionLogs: [], sessions: db.sessions[id] ?? [] });
  }
  biometricAvailable() { return false; }
  async registerBiometric() { throw new ApiError('Biometric unlock needs the Sajag server', 400); }
  async unlockBiometric(): Promise<Api.VaultTokenRes> { throw new ApiError('Biometric unlock needs the Sajag server', 400); }
  async pairCode(): Promise<Api.PairCodeRes> { throw new ApiError('The browser extension needs the Sajag server to sync. Run the server to pair it.', 400, 'offline'); }
  async devices() { return []; }
  async updateDevice(): Promise<never> { throw new ApiError('Offline', 400); }
  async deleteDevice() { throw new ApiError('Offline', 400); }
  async explain(r: Api.ExplainReq): Promise<Api.ExplainRes> {
    const m = SKILL_META[r.skill as keyof typeof SKILL_META];
    return {
      source: 'template',
      text: r.correct
        ? `Nice work! You chose "${r.choice}". ${m ? `That's a strong ${m.name.en.toLowerCase()} habit: ${m.short.toLowerCase()}.` : ''}`
        : `You chose "${r.choice}". ${m ? `Remember: ${m.short.toLowerCase()}. ` : ''}Pause, look for warning signs like urgency, secrecy or requests for codes, and ask a trusted adult.`,
    };
  }
  async ask(r: Api.AskReq): Promise<Api.AskRes> { return saathiGuard(r.question, async () => null, faq(r.question)); }
  // Saathi offline: the same pipeline as the server, with no model, so the built-in checker answers.
  async check(r: Api.CheckReq) { this.own(r.playerId); return saathiCheck(r, noModel); }
  async rewrite(r: Api.RewriteReq) { this.own(r.playerId); return saathiRewrite(r, noModel); }
  async authConfig() { return { googleClientId: null }; }
  async google(): Promise<Api.MeRes> { throw new ApiError('Google sign-in needs the Sajag server', 503); }
  async feel(r: Api.FeelReq) { this.own(r.playerId); return saathiFeel(r, noModel); }
  async episode(r: Api.EpisodeReq) { this.own(r.playerId); return saathiEpisode(r, noModel); }
  async scene(r: Api.SceneReq) { this.own(r.playerId); return saathiScene(r, noModel); }
  async live(r: Api.LiveReq) { this.own(r.playerId); return saathiLive(r, noModel); }
  async recap(r: Api.RecapReq) { this.own(r.playerId); return saathiRecap(r, noModel); }
  async story(r: Api.StoryReq) { this.own(r.playerId); return saathiStory(r, noModel); }
}

const FAQ: [RegExp, string][] = [
  [/(my )?(number|address|phone no|school name|birthday|location)|share (my|it)/i, 'Keep your phone number, address, school, birthday and location private, even in class groups. Friends can ask you at school. If someone online keeps asking, tell a trusted adult.'],
  [/otp|code|pin/i, 'An OTP or PIN is like the key to your locker. Never share it with anyone: not callers, not friends, not even someone saying they are from the bank. Real banks never ask for it.'],
  [/password|passphrase/i, 'Use a long passphrase of 3-4 random words, like "mango-rocket-sitar-42". Use a different one for every account and turn on 2-step verification.'],
  [/bull|troll|mean|tease/i, 'If someone is being mean online: Stop (don\'t reply in anger), Save (take screenshots), Block, and Tell a trusted adult. You will never be in trouble for telling.'],
  [/stranger|meet|friend request|groom/i, 'People online may not be who they say. Never share your school, address or photos with someone you only know online, and never meet them without a parent.'],
  [/fake|news|forward|rumou?r/i, 'Ask three questions: Who made this? What is the evidence? What do other trusted sources say? When unsure, don\'t forward.'],
  [/upi|qr|money|pay/i, 'A UPI PIN is only for paying, never for receiving. Always check the name shown before you pay, and trust your bank app, not SMS.'],
  [/link|url|website|phish/i, 'Find the real website name just before the first "/" and read it right to left. Lookalike letters and extra words are warning signs. When in doubt, open the app yourself.'],
  [/ai|chatgpt|chatbot|deepfake/i, 'AI can be a great helper, but it can make mistakes and can be used to fake voices and faces. Check facts, don\'t share personal info with chatbots, and be honest when you use AI for schoolwork.'],
  [/sleep|screen|reel|addict|game time/i, 'Aim for 9 or more hours of sleep, a screen-free hour before bed, and at least an hour of moving your body each day. Turn off autoplay and streak notifications.'],
  [/report|help|1930|police/i, 'In India you can report cyber fraud by calling 1930 or at cybercrime.gov.in. Tell a parent or teacher first: they can help you report it.'],
];
function faq(q: string) {
  for (const [re, a] of FAQ) if (re.test(q)) return a;
  return 'Great question! I can help with online safety: passwords, scams, privacy, bullying, fake news, AI and healthy screen habits. Try asking about one of those, and always talk to a trusted adult about anything worrying.';
}

// ---------- moving a device-only save to the online account ----------

export interface DeviceSave { player: Player; progress: ChapterProgress[]; events: AssessmentEvent[]; world?: WorldState }

/** Children saved only in this browser (created while the server could not be reached) and not moved online yet. */
export function deviceSaves(): DeviceSave[] {
  const db = load();
  const moved = new Set(db.moved ?? []);
  return db.players.filter((p) => !moved.has(p.id)).map((p) => ({ player: p, progress: db.progress[p.id] ?? [], events: db.events[p.id] ?? [], world: db.world[p.id] }));
}

/** Copies device-only children into the signed-in online account, then marks them moved (kept, never deleted). */
export async function moveOnline(online: Backend, saves: DeviceSave[]): Promise<Player[]> {
  const out: Player[] = [];
  for (const s of saves) {
    const { name, avatar, ageBand, language } = s.player;
    // Remember the online copy as soon as it exists, so a retry after a network error never makes a duplicate.
    let db = load();
    const known = db.movedTo?.[s.player.id];
    const id = known ?? (await online.createPlayer({ name, avatar, ageBand, language })).id;
    if (!known) { db.movedTo = { ...(db.movedTo ?? {}), [s.player.id]: id }; save(); }
    for (const pr of s.progress) await online.saveProgress(id, pr);
    if (s.world) await online.saveWorld(id, s.world);
    const ev = s.events.map((e) => ({ ...e, playerId: id }));
    for (let i = 0; i < ev.length; i += 500) await online.postEvents(id, ev.slice(i, i + 500));
    db = load();
    db.moved = [...(db.moved ?? []), s.player.id];
    save();
    out.push({ ...s.player, id, accountId: '' });
  }
  return out;
}
