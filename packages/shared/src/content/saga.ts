// The mystery thread under the whole story (full content in progress by writer 3).
import type { DialogueLine } from './types';

export const SAMEER = 'Sameer Bhai (StarMaker Talent)';
export const SACH_BOLO = '@sach_bolo';

export const SAGA_IN_PERSON = new Set<string>([]);
export const SAGA_SPEAKERS: Record<string, string> = { [SACH_BOLO]: '#7a1f3d', [SAMEER]: '#b8860b' };

export interface Clue { title: string; text: string; key?: boolean }
export interface CaseEntry { clue?: Clue; after?: DialogueLine[] }

export const SAGA: Record<string, CaseEntry> = {};
export const CASE_FINALE = 's21';
export const CASE_QUESTION = 'Who is really behind @sach_bolo?';
export interface Suspect { id: string; name: string; hint: string; culprit?: boolean }
export const SUSPECTS: Suspect[] = [];
export const REVEAL: DialogueLine[] = [];
