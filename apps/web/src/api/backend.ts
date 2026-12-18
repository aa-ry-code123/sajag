import type {
  Api, AssessmentEvent, ChapterProgress, ExtensionDevice, ParentReport, Player, PlayerState, WorldState,
} from '@sajag/shared';

export interface Backend {
  mode: 'server' | 'local';
  me(): Promise<Api.MeRes | null>;
  register(r: Api.RegisterReq): Promise<Api.MeRes>;
  login(r: Api.LoginReq): Promise<Api.MeRes>;
  logout(): Promise<void>;
  deleteAccount(password: string, googleCredential?: string): Promise<void>;
  createPlayer(r: Api.CreatePlayerReq): Promise<Player>;
  updatePlayer(id: string, patch: Partial<Api.CreatePlayerReq>): Promise<Player>;
  state(playerId: string): Promise<PlayerState>;
  saveProgress(playerId: string, p: ChapterProgress): Promise<void>;
  postEvents(playerId: string, events: AssessmentEvent[]): Promise<void>;
  saveWorld(playerId: string, w: WorldState): Promise<void>;
  session(playerId: string, s: Api.SessionReq): Promise<void>;
  setVault(r: Api.SetVaultReq): Promise<void>;
  unlockVault(vaultPassword: string): Promise<Api.VaultTokenRes>;
  report(playerId: string, vaultToken: string): Promise<ParentReport>;
  biometricAvailable(): boolean;
  registerBiometric(vaultToken: string): Promise<void>;
  unlockBiometric(): Promise<Api.VaultTokenRes>;
  pairCode(playerId: string, vaultToken: string): Promise<Api.PairCodeRes>;
  devices(vaultToken: string): Promise<ExtensionDevice[]>;
  updateDevice(vaultToken: string, id: string, patch: { enabled?: boolean; frequency?: number }): Promise<ExtensionDevice>;
  deleteDevice(vaultToken: string, id: string): Promise<void>;
  explain(r: Api.ExplainReq): Promise<Api.ExplainRes>;
  ask(r: Api.AskReq): Promise<Api.AskRes>;
  /** Saathi: check a message, say it kindly, make a story episode. Always answer (built-in when offline). */
  check(r: Api.CheckReq): Promise<Api.CheckRes>;
  rewrite(r: Api.RewriteReq): Promise<Api.RewriteRes>;
  story(r: Api.StoryReq): Promise<Api.StoryRes>;
  recap(r: Api.RecapReq): Promise<Api.RecapRes>;
  live(r: Api.LiveReq): Promise<Api.LiveRes>;
  scene(r: Api.SceneReq): Promise<Api.SceneRes>;
  episode(r: Api.EpisodeReq): Promise<Api.EpisodeRes>;
  feel(r: Api.FeelReq): Promise<Api.FeelRes>;
  /** Google sign-in client id, or null when it is off (always null on-device). */
  authConfig(): Promise<Api.AuthConfigRes>;
  google(r: Api.GoogleReq): Promise<Api.MeRes>;
}

export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string) { super(message); }
}
