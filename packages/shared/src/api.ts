// HTTP API contract. All routes are under /api, JSON in and out.
// Auth: an httpOnly cookie "sajag_session" (JWT) set by /auth/register and /auth/login.
// Data Center (parent area): a short-lived vault token from /vault/unlock or the WebAuthn flow,
// sent as header "x-vault-token". Extension: header "authorization: Bearer <deviceToken>".
// Errors: non-2xx with body { error: string, code?: string }.

import type {
  Account,
  AgeBand,
  AssessmentEvent,
  AvatarConfig,
  ChapterProgress,
  ExtensionDevice,
  ExtensionLog,
  Lang,
  ParentReport,
  Player,
  PlayerState,
  Skill,
  WorldState,
} from './types';
import type { KindFlag, KindVerdict, Story, StorySetting, StoryTopic } from './kindness';

export interface ApiError {
  error: string;
  code?: string;
}

export namespace Api {
  // POST /api/auth/register
  export interface RegisterReq { email: string; password: string; guardianName: string; consent: true }
  // POST /api/auth/login
  export interface LoginReq { email: string; password: string }
  // POST /api/auth/register, POST /api/auth/login, GET /api/auth/me
  export interface MeRes { account: Account; players: Player[] }
  // POST /api/auth/logout -> { ok: true }
  // DELETE /api/auth/account { password } -> { ok: true }  (deletes account and all data)

  // POST /api/players
  export interface CreatePlayerReq { name: string; avatar: AvatarConfig; ageBand: AgeBand; language: Lang }
  // PATCH /api/players/:id  (any subset of CreatePlayerReq) -> Player
  // GET /api/players/:id/state -> PlayerState
  export type StateRes = PlayerState;
  // PUT /api/players/:id/progress -> { ok: true }
  export interface ProgressReq { progress: ChapterProgress }
  // POST /api/players/:id/events -> { ok: true, accepted: number }
  export interface EventsReq { events: AssessmentEvent[] }
  // PUT /api/players/:id/world -> { ok: true }
  export interface WorldReq { world: WorldState }
  // POST /api/players/:id/session -> { ok: true }   (play-session heartbeat for well-being stats)
  export interface SessionReq { start: number; end: number }

  // ---- Data Center (parent vault) ----
  // POST /api/vault/password  (requires account session; re-checks account password) -> { ok: true }
  export interface SetVaultReq { accountPassword: string; vaultPassword: string }
  // POST /api/vault/unlock -> VaultTokenRes
  export interface UnlockReq { vaultPassword: string }
  export interface VaultTokenRes { vaultToken: string; expiresAt: number }
  // GET /api/vault/report/:playerId (x-vault-token) -> ParentReport
  export type ReportRes = ParentReport;
  // WebAuthn (optional biometric):
  // POST /api/vault/webauthn/register/options (x-vault-token) -> PublicKeyCredentialCreationOptionsJSON
  // POST /api/vault/webauthn/register/verify  (x-vault-token) body: RegistrationResponseJSON -> { ok: true }
  // POST /api/vault/webauthn/auth/options -> PublicKeyCredentialRequestOptionsJSON
  // POST /api/vault/webauthn/auth/verify  body: AuthenticationResponseJSON -> VaultTokenRes

  // ---- Extension management (parent, x-vault-token) ----
  // POST /api/vault/extension/pair-code -> PairCodeRes
  export interface PairCodeReq { playerId: string }
  export interface PairCodeRes { code: string; expiresAt: number }
  // GET /api/vault/extension/devices -> { devices: ExtensionDevice[] }
  // PATCH /api/vault/extension/devices/:id { enabled?, frequency? } -> ExtensionDevice
  // DELETE /api/vault/extension/devices/:id -> { ok: true }

  // ---- Extension (device token) ----
  // POST /api/ext/pair -> ExtPairRes   (no auth; code is single-use, 10 min)
  export interface ExtPairReq { code: string; label: string }
  export interface ExtPairRes { deviceToken: string; device: ExtensionDevice; playerName: string }
  // GET /api/ext/config -> ExtConfigRes
  export interface ExtConfigRes {
    enabled: boolean; frequency: number; playerName: string; language: Lang;
    /** The skill the child finds hardest so far (game + drills), so drills practise it more often; null if too few answers. */
    focusSkill?: Skill | null;
    /** Where the child is in the game story, for the popup. */
    story?: { done: number; total: number; next: string | null };
  }
  // POST /api/ext/logs -> { ok: true, accepted: number }
  export interface ExtLogsReq { logs: ExtensionLog[] }

  // ---- AI (optional; always answers, falling back to templates) ----
  // POST /api/ai/explain
  export interface ExplainReq { playerId: string; skill: string; scenario: string; choice: string; correct: boolean; language: Lang }
  export interface ExplainRes { text: string; source: 'ai' | 'template' }
  // POST /api/ai/ask   (ask a teacher NPC a free question about online safety)
  export interface AskReq { playerId: string; npc: string; question: string; language: Lang; ageBand: AgeBand }
  export interface AskRes { text: string; source: 'ai' | 'template' }

  // ---- Saathi: kindness and safety (AI with a filter before and after; always answers) ----
  // Every request is checked by the shared checker first. Personal details are removed before text reaches a
  // model, crisis messages never reach a model, and everything a model writes is checked again.
  // POST /api/ai/check   (check a message someone sent, or the player's own draft before sending)
  export interface CheckReq { playerId: string; text: string; from: 'me' | 'them'; known: boolean; language: Lang; ageBand: AgeBand }
  export interface CheckRes { verdict: KindVerdict; flags: KindFlag[]; note: string; reply?: string; crisis: boolean; source: 'ai' | 'template' }
  // POST /api/ai/rewrite (say it kindly)
  export interface RewriteReq { playerId: string; text: string; language: Lang; ageBand: AgeBand }
  export interface RewriteRes { text: string; suggestions: string[]; source: 'ai' | 'template' }
  // GET /api/auth/config  -> what the sign-in page may show
  export interface AuthConfigRes { googleClientId: string | null }
  // POST /api/auth/google  (parents) -> MeRes; 409 consent_needed for a new family without consent
  export interface GoogleReq { credential: string; consent?: boolean; guardianName?: string }

  // POST /api/ai/live   (a fresh situation for today: AI writes the words, the template decides what is safe)
  export interface LiveReq { playerId: string; kind: string; place: string; choices: string[]; day: number; language: Lang; ageBand: AgeBand }
  export interface LiveRes { sender: string; text: string; choices: { id: string; good: boolean; label: string; feedback: string }[]; source: 'ai' | 'template' }

  // POST /api/ai/feel   (feelings check-in: a kind, short answer and a small step; crisis words get helplines, no model)
  export type Mood = 'great' | 'okay' | 'low' | 'worried' | 'angry';
  export interface FeelReq { playerId: string; mood: Mood; text?: string; language: Lang; ageBand: AgeBand }
  export interface FeelRes { reply: string; breathe: boolean; crisis: boolean; source: 'ai' | 'template' }

  // POST /api/ai/scene   (generative core: the model writes every spoken line of a scene from the script's brief)
  export interface SceneLine { speaker: string; text: string }
  export interface SceneReq { playerId: string; lines: SceneLine[]; place: string; day: number; hour: number; beat?: string; choices: string[]; language: Lang; ageBand: AgeBand }
  export interface SceneRes { lines: string[]; source: 'ai' | 'template' }

  // POST /api/ai/episode   (after the finale: Saathi plans a new episode each day; the safety situation comes from a template)
  export interface EpisodeReq { playerId: string; n: number; kind: string; people: string[]; places: string[]; past: string[]; choices: string[]; language: Lang; ageBand: AgeBand }
  export interface EpisodeRes { title: string; who: string; place: string; intro: string[]; good: string; bad: string; source: 'ai' | 'template' }

  // POST /api/ai/recap   (Saathi retells the player's remembered choices as a new beat starts)
  export interface RecapReq { playerId: string; beat: string; choices: string[]; language: Lang; ageBand: AgeBand; /** At the award: write the epilogue for this ending. */ ending?: string }
  export interface RecapRes { line: string; source: 'ai' | 'template' }

  // POST /api/ai/story   (Story Studio: a short interactive episode for the channel)
  export interface StoryReq { playerId: string; topic: StoryTopic; setting: StorySetting; seed: number; language: Lang; ageBand: AgeBand }
  export interface StoryRes { story: Story; source: 'ai' | 'template' }

  // GET /api/health -> { ok: true, db: boolean, ai: boolean }
}

export type { ExtensionDevice };
