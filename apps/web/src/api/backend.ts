import type {
  Api, AssessmentEvent, ChapterProgress, ExtensionDevice, ParentReport, Player, PlayerState, WorldState,
} from '@sajag/shared';

export interface Backend {
  mode: 'server' | 'local';
  me(): Promise<Api.MeRes | null>;
  register(r: Api.RegisterReq): Promise<Api.MeRes>;
  login(r: Api.LoginReq): Promise<Api.MeRes>;
  logout(): Promise<void>;
  deleteAccount(password: string): Promise<void>;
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
}

export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string) { super(message); }
}
