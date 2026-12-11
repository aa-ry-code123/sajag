import type { Skill } from '@sajag/shared';

/** A graded decision reported by an engine; the runner turns it into an AssessmentEvent. */
export interface Graded {
  scenarioId: string;
  skill: Skill;
  correct: boolean;
  quality?: number; // overrides the default grading when set
  redFlagsFound?: number;
  redFlagsTotal?: number;
  difficulty: 1 | 2 | 3;
  detail: string;
  timeMs: number;
  /** Text of the choice, for optional AI explanations. */
  choice: string;
  scenario: string;
  /** A choice the story remembers (CHOICES id). */
  sets?: string;
}

export interface EngineCtx {
  playerName: string;
  explain?: (g: Graded) => Promise<string>;
}

export const stripMarks = (s: string) => s.replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, '$1');
export const short = (s: string, n = 60) => { const t = stripMarks(s); return t.length > n ? t.slice(0, n - 1) + '…' : t; };

export type Seg = { text: string; flag?: string };
export function parseMarks(s: string): Seg[] {
  const out: Seg[] = [];
  const re = /\[\[([^|\]]+)\|([^\]]+)\]\]/g;
  let last = 0; let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push({ text: s.slice(last, m.index) });
    out.push({ text: m[2], flag: m[1] });
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push({ text: s.slice(last) });
  return out;
}
