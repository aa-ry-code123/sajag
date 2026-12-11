import type { L10n, Skill } from '../types';

/**
 * Body text in classify items can mark warning signs with [[flagId|visible text]].
 * The renderer turns each into a clickable span; finding them raises the decision's quality.
 */
export interface RedFlag {
  id: string;
  explain: string;
}

export type ItemKind = 'email' | 'sms' | 'link' | 'headline' | 'ad' | 'post' | 'app' | 'call' | 'media' | 'chat';

export interface ClassifyItem {
  id: string;
  kind: ItemKind;
  from: string;
  subject?: string;
  body: string;
  /** Index into the challenge's verdict list. */
  answer: number;
  flags: RedFlag[];
  explain: string;
  skill: Skill;
  difficulty: 1 | 2 | 3;
}

export interface ClassifyChallenge {
  engine: 'classify';
  prompt: string;
  verdicts: string[];
  items: ClassifyItem[];
}

export interface ToggleSetting {
  id: string;
  label: string;
  desc: string;
  options: string[];
  /** Option indexes that count as safe. First is best. */
  safe: number[];
  initial: number;
  why: string;
  skill: Skill;
}

export interface TogglesChallenge {
  engine: 'toggles';
  prompt: string;
  app: { name: string; icon: string; accent: string };
  settings: ToggleSetting[];
}

export interface ChatOption {
  text: string;
  next: string;
  quality: number; // 0..1
  feedback: string;
  /** A choice the story remembers (an id in CHOICES); later lines can react to it. */
  sets?: string;
}

export interface ChatNode {
  from: 'them' | 'narrator' | 'other';
  /** Display name override for group chats. */
  name?: string;
  text: string;
  options?: ChatOption[];
  /** For nodes without options: next node id, or end. */
  next?: string;
  end?: boolean;
}

export interface ChatChallenge {
  engine: 'chat';
  prompt: string;
  contact: { name: string; status: string; color: string; group?: boolean };
  skill: Skill;
  difficulty: 1 | 2 | 3;
  start: string;
  nodes: Record<string, ChatNode>;
}

export interface PasswordChallenge {
  engine: 'password';
  prompt: string;
  /** What the password is for, shown in the UI. */
  target: string;
  /** Personal words the player must avoid (name, pet, city...). The player's own name is added at runtime. */
  personal: string[];
  minScore: number; // 0..4
  skill: Skill;
}

export interface DilemmaOption {
  text: string;
  quality: number;
  feedback: string;
  /** A choice the story remembers (an id in CHOICES); later lines can react to it. */
  sets?: string;
}

export interface DilemmaStep {
  id: string;
  scene: string;
  speaker?: string;
  question: string;
  options: DilemmaOption[];
  skill: Skill;
  difficulty: 1 | 2 | 3;
}

export interface DilemmaChallenge {
  engine: 'dilemma';
  prompt: string;
  steps: DilemmaStep[];
}

export interface PlannerActivity {
  id: string;
  label: string;
  icon: string;
  screen: boolean;
  physical?: boolean;
  sleep?: boolean;
}

export interface PlannerChallenge {
  engine: 'planner';
  prompt: string;
  /** Hours from startHour to startHour + slots - 1 (wraps past midnight). */
  startHour: number;
  slots: number;
  fixed: Record<number, string>; // hour -> activity id (cannot change)
  activities: PlannerActivity[];
  rules: { id: string; text: string }[];
}

export type Challenge =
  | ClassifyChallenge
  | TogglesChallenge
  | ChatChallenge
  | PasswordChallenge
  | DilemmaChallenge
  | PlannerChallenge;

export interface DialogueLine {
  speaker: string; // npc id, or 'player'
  text: string;
  /** Show only if this world flag is set: a remembered choice ('ch:<id>') or a licence ('lic_pilot'). */
  if?: string;
  /** Show only if this world flag is NOT set. */
  unless?: string;
}

export interface Chapter {
  id: string;
  number: number;
  title: L10n;
  skill: Skill;
  /** NPC who gives the chapter. */
  npc: string;
  /** Location id in the world (room). */
  location: string;
  summary: string;
  intro: DialogueLine[];
  stages: Challenge[];
  outro: DialogueLine[];
  takeaways: string[];
  /** Act of the story (1-3). */
  act: 1 | 2 | 3;
  /** Story-phrased objective shown in the HUD, e.g. "Meet Zoya at Kirti Stambh for the first shoot". Never "Chapter N". */
  objective: string;
  /** Optional phone message that arrives when this beat becomes available, to pull the player there. */
  hook?: { thread: string; text: string };
  /** One or two sentences in the player's diary (Journal) once the beat is done, first person. */
  journal: string;
  /** The beat waits until the player holds this licence; `why` is the story reason shown as the objective. */
  needs?: { lic: 'cycle' | 'scooter' | 'car' | 'pilot'; why: string };
  /** Remembered choices (ids in CHOICES) that Saathi recaps when this beat starts. */
  recalls?: string[];
}

export interface HomeMission {
  id: string;
  title: L10n;
  skill: Skill;
  npc: string;
  location: string;
  /** Unlocks when this chapter is completed. */
  unlockAfter: string;
  summary: string;
  intro: DialogueLine[];
  stages: Challenge[];
  outro: DialogueLine[];
  /** Consequence flag set in the world when the player does badly (e.g. 'pc_infected'). */
  failFlag?: string;
  /** Story-phrased objective for the HUD and Journal, e.g. "Help Bhavesh Bhai at the auto stand". */
  objective: string;
  /** Optional phone message that announces this side story. */
  hook?: { thread: string; text: string };
  /** Diary line once done. */
  journal: string;
  takeaways: string[];
}

export interface Npc {
  id: string;
  name: string;
  role: string;
  zone: 'home' | 'school' | 'datacenter' | 'town';
  location: string;
  look: { skin: string; hair: string; hairStyle: 'short' | 'long' | 'bun' | 'curly' | 'bald'; top: string; bottom: string; height?: number };
  personality: string;
  idle: string[];
}
