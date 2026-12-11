// The Case Board's state (content: packages/shared/src/content/caseboard.ts). Everything lives in world flags:
//   cb:<linkId>   = absolute game minute the link was found
//   cbw           = how many wrong links were tried (no penalty, just a counter)
//   cbseen        = how many cards the player has seen (for the "new clues" badge)
//   gate:<beat>   = the gate's reveal dialogue has played
// A card is earned when its beat / side story is done (or skipped by a save migration, `skip:<id>`),
// or when its phone message has arrived (pm:<scriptId>).
import {
  CASE_CARDS, CASE_GATES, CASE_LINKS, GANG, PHONE_SCRIPTS, REVEAL,
  type CaseCard, type CaseGate, type CaseLink, type ChapterProgress, type DialogueLine, type GangMember, type WorldState,
} from '@sajag/shared';

import { BEATS, SIDES } from './content';

type Flags = WorldState['flags'];

export const isDoneOrSkipped = (progress: ChapterProgress[], flags: Flags, id: string) =>
  !!flags['skip:' + id] || progress.some((p) => p.chapterId === id && p.status === 'completed');

export function cardEarned(c: CaseCard, progress: ChapterProgress[], flags: Flags): boolean {
  if (c.from.beat) return isDoneOrSkipped(progress, flags, c.from.beat);
  if (c.from.side) return isDoneOrSkipped(progress, flags, c.from.side);
  if (c.from.msg) {
    if (typeof flags['pm:' + c.from.msg] === 'number') return true;
    // A skipped beat's messages never arrived: count them as earned so gates stay reachable.
    const sc = PHONE_SCRIPTS.find((s) => s.id === c.from.msg);
    return !!sc && !!flags['skip:' + sc.after];
  }
  return false;
}

export const earnedCards = (progress: ChapterProgress[], flags: Flags) => CASE_CARDS.filter((c) => cardEarned(c, progress, flags));
export const linkFound = (flags: Flags, id: string) => typeof flags['cb:' + id] === 'number';
export const foundLinks = (flags: Flags) => CASE_LINKS.filter((l) => linkFound(flags, l.id));

export type LinkTry =
  | { kind: 'new'; link: CaseLink; gateOpened?: CaseGate; members: GangMember[] }
  | { kind: 'known'; link: CaseLink }
  | { kind: 'wrong'; hint: string };

const pairKey = (a: string, b: string) => [a, b].sort().join('|');
const LINK_BY_PAIR = new Map(CASE_LINKS.map((l) => [pairKey(l.a, l.b), l]));

/** Works out what joining two cards means. Pure: the caller stores `cb:<id>` for a new link. */
export function tryLink(a: string, b: string, flags: Flags): LinkTry {
  const link = LINK_BY_PAIR.get(pairKey(a, b));
  if (link) {
    if (linkFound(flags, link.id)) return { kind: 'known', link };
    const after = { ...flags, ['cb:' + link.id]: 1 };
    const gateOpened = CASE_GATES.find((g) => g.links.includes(link.id) && g.links.every((id) => linkFound(after, id)));
    const members = GANG.filter((m) => m.by.includes(link.id) && m.by.every((id) => linkFound(after, id)));
    return { kind: 'new', link, gateOpened, members };
  }
  const ca = CASE_CARDS.find((c) => c.id === a), cb = CASE_CARDS.find((c) => c.id === b);
  const herring = ca?.herring ?? cb?.herring;
  if (herring) return { kind: 'wrong', hint: herring };
  // Point at a link the first card still belongs to.
  for (const c of [a, b]) {
    const open = CASE_LINKS.find((l) => (l.a === c || l.b === c) && !linkFound(flags, l.id));
    if (open) return { kind: 'wrong', hint: open.hint };
  }
  return { kind: 'wrong', hint: 'These two don\'t connect. Read both cards again: look for the same number, name, mark or time.' };
}

export const memberRevealed = (m: GangMember, flags: Flags) => m.by.every((id) => linkFound(flags, id));
/**
 * For a gang member the player can't unmask yet because a needed evidence card comes later in the story:
 * the chapter number after which to come back (null when every card is already on the board).
 */
export function memberWaitsFor(m: GangMember, progress: ChapterProgress[], flags: Flags): number | null {
  let wait = 0;
  for (const id of m.by) {
    const l = CASE_LINKS.find((x) => x.id === id);
    if (!l) continue;
    for (const cid of [l.a, l.b]) {
      const c = CASE_CARDS.find((x) => x.id === cid);
      if (!c || cardEarned(c, progress, flags)) continue;
      const beat = c.from.beat ?? SIDES().find((q) => q.id === c.from.side)?.unlockAfter;
      const n = beat ? BEATS().find((b) => b.id === beat)?.number ?? 0 : 0;
      wait = Math.max(wait, n);
    }
  }
  return wait || null;
}

/** The gate that holds back this beat, if it is still closed. */
export function closedGate(beatId: string, flags: Flags): CaseGate | null {
  const g = CASE_GATES.find((x) => x.beat === beatId);
  return g && !g.links.every((id) => linkFound(flags, id)) ? g : null;
}

/** The gate the player is working on now: the first closed gate whose beat is the pending one. */
export function activeGate(pendingBeatId: string | undefined, flags: Flags): CaseGate | null {
  return pendingBeatId ? closedGate(pendingBeatId, flags) : null;
}

/** A gate opened but its reveal dialogue has not played yet. */
export function pendingReveal(flags: Flags, progress: ChapterProgress[] = []): { gate: CaseGate; lines: DialogueLine[] } | null {
  for (const g of CASE_GATES) {
    if (flags['gate:' + g.beat] || isDoneOrSkipped(progress, flags, g.beat) || !g.links.every((id) => linkFound(flags, id))) continue;
    const lines = g.beat === 's22' ? REVEAL : g.reveal ?? [];
    if (lines.length) return { gate: g, lines };
  }
  return null;
}

/** Flags that mark a whole gate as solved (the dialogue fallback in GamePage's accuse()). */
export function solveGateFlags(beatId: string, at: number): Record<string, number> {
  const g = CASE_GATES.find((x) => x.beat === beatId);
  return Object.fromEntries((g?.links ?? []).map((id) => ['cb:' + id, at]));
}

/** Cards earned since the player last opened the board. */
export const newCardCount = (progress: ChapterProgress[], flags: Flags) => Math.max(0, earnedCards(progress, flags).length - Number(flags.cbseen ?? 0));
