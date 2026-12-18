import { useEffect, useState } from 'react';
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
  /** Generative core: Saathi rewrites a screen's words (same meaning, same order); resolves to the script on any failure. */
  write?: (lines: { speaker: string; text: string }[]) => Promise<string[]>;
}

/**
 * The words a screen shows, written fresh by Saathi. `ready` turns true once the words are in (or after the
 * script is used as a fallback), and `w(text)` gives the written version of a scripted line.
 */
export function useWritten(ctx: EngineCtx, lines: { speaker: string; text: string }[]) {
  const [map, setMap] = useState<Map<string, string> | null>(ctx.write ? null : new Map());
  useEffect(() => {
    if (!ctx.write) return;
    let live = true;
    void ctx.write(lines).then((out) => {
      if (!live) return;
      const m = new Map<string, string>();
      lines.forEach((l, i) => { if (out[i] && out[i] !== l.text) m.set(l.text, out[i]); });
      setMap(m);
    }).catch(() => live && setMap(new Map()));
    return () => { live = false; };
    // Written once per screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return { ready: map !== null, w: (t: string) => map?.get(t) ?? t };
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
