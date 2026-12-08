// The main story (docs/story.md): the 27 original beats (s01..s27) plus the Black Kite beats (s28..s34)
// slotted into the order where they happen. The array order IS the story order; `number` is renumbered
// from it, so ids are stable for saves while the order can change.
import type { Chapter } from './types';
import { ACT1 } from './story1';
import { ACT2 } from './story2';
import { ACT3 } from './story3';
import { S28, S29, S30, S31, S32, S33, S34 } from './story4';

const byId = (list: Chapter[]) => (id: string) => {
  const c = list.find((x) => x.id === id);
  if (!c) throw new Error(`story order: unknown beat ${id}`);
  return c;
};
const all = byId([...ACT1, ...ACT2, ...ACT3, S28, S29, S30, S31, S32, S33, S34]);

/** The story order. */
export const STORY_ORDER = [
  // Act 1: new phone, new city (days 1-4)
  's01', 's02', 's03', 's04', 's05', 's06', 's07', 's08', 's28',
  // Act 2: going viral, the web widens (days 5-9)
  's09', 's10', 's11', 's12', 's13', 's14', 's29', 's15', 's16', 's30', 's17', 's18',
  // Act 3: Kaali Patang (days 10-14)
  's19', 's20', 's21', 's22', 's23', 's31', 's32', 's24', 's25', 's26', 's33', 's27', 's34',
] as const;

export const CHAPTERS: Chapter[] = STORY_ORDER.map((id, i) => ({ ...all(id), number: i + 1 }));
