// The player's phone. Messages arrive as the story moves on. Scam tests come at night, alone,
// because that is when real scammers strike: the player has to decide with no teacher in the room.
import type { Skill } from '../types';
import { SACH_BOLO, SAMEER } from './saga';

export interface PhoneThreadDef { name: string; subtitle?: string; color?: string; unknown?: boolean }

export const PHONE_THREADS: Record<string, PhoneThreadDef> = {
  maa: { name: 'Maa', subtitle: 'Family', color: '#c2185b' },
  papa: { name: 'Papa', subtitle: 'Family', color: '#2f6f8f' },
  didi: { name: 'Priya Didi', subtitle: 'Family', color: '#7e57c2' },
  dadaji: { name: 'Dadaji', subtitle: 'Family', color: '#8d6e63' },
  zoya: { name: 'Zoya', subtitle: 'Friend', color: '#e65100' },
  kabir: { name: 'Kabir', subtitle: 'Friend', color: '#1565c0' },
  ananya: { name: 'Ananya', subtitle: 'Friend', color: '#6a1b9a' },
  rohan: { name: 'Rohan', subtitle: 'Friend', color: '#00796b' },
  crew: { name: 'Palanpur Diaries 🎬', subtitle: 'Zoya, Kabir, Ananya, Rohan, you', color: '#d84315' },
  class7b: { name: 'Class 7 B 📚', subtitle: 'Kabir, Ananya, Rohan, Zoya +36', color: '#1f6f4a' },
  vishal: { name: 'Vishal Sir', subtitle: 'Computer teacher', color: '#37474f' },
  divyesh: { name: 'Divyesh Sir', subtitle: 'Class teacher', color: '#455a64' },
  kavita: { name: 'Inspector Kavita', subtitle: 'Cyber Cell, Palanpur', color: '#283593' },
  sach_bolo: { name: '@sach_bolo', subtitle: 'Reelz · anonymous account', unknown: true, color: '#7a1f3d' },
  sameer: { name: 'Sameer Bhai (StarMaker Talent)', subtitle: 'Reelz DM · ✔ "verified"', unknown: true, color: '#b8860b' },
  unknown: { name: 'Unknown number', subtitle: 'Unknown', unknown: true, color: '#6d6d6d' },
};

export interface PhoneChoice { id: string; label: string; good: boolean; feedback: string }

export interface PhoneScript {
  id: string;
  thread: string;
  /** Delivered once this chapter is completed ('start' = from the first day). */
  after: string;
  /** Night messages wait until 9 PM or until the player sleeps. */
  night?: boolean;
  text: string;
  skill?: Skill;
  choices?: PhoneChoice[];
}

const report = (feedback: string): PhoneChoice => ({ id: 'report', label: 'Block & report', good: true, feedback });
const tell = (feedback: string): PhoneChoice => ({ id: 'tell', label: 'Show Maa or Papa', good: true, feedback });

export const PHONE_SCRIPTS: PhoneScript[] = [];

/** Story messages from Chhalia and "Inspector Vikram" (see saga.ts) are turned into phone messages too. */
export const SAGA_THREADS: Record<string, string> = { [SACH_BOLO]: 'sach_bolo', [SAMEER]: 'sameer' };
