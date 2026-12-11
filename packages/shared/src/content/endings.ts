// How the story ends depends on what the player chose along the way (remembered choices, licences and the
// companion extension's real-web catches). Deterministic: the same choices always give the same ending.
// Saathi (generative AI, with a built-in line offline) then writes a short personal epilogue on top.
import type { DialogueLine } from './types';
import { choiceFlag } from './choices';

export type EndingId = 'sky' | 'together' | 'quiet' | 'lone';

const KIND = ['stood_up', 'kabir_told', 'saved_proof', 'sat_with'];
const UNKIND = ['laughed_along', 'kabir_hid', 'forwarded', 'walked_off'];

/** +1 for each kind choice, -1 for each unkind one. */
export function kindness(flags: Record<string, unknown>): number {
  return KIND.filter((c) => flags[choiceFlag(c)]).length - UNKIND.filter((c) => flags[choiceFlag(c)]).length;
}

export interface Ending { id: EndingId; title: string; blurb: string; lines: DialogueLine[]; journal: string }

export const ENDINGS: Record<EndingId, Ending> = {
  sky: {
    id: 'sky', title: 'Above the Kites',
    blurb: 'Kind to your friends, careful online and off, and a pilot too.',
    lines: [
      { speaker: 'captain_mehra', text: 'One more flight, co-pilot? The whole city wants to see that banner again.' },
      { speaker: 'zoya', text: 'From up there, Palanpur looks like one big kite festival. Our kite festival. 🪁' },
    ],
    journal: 'We flew over the whole city. Everyone I care about was down there, looking up. Best. Day. Ever. 🪁',
  },
  together: {
    id: 'together', title: 'Sajag Together',
    blurb: 'You chose kindness again and again. The crew is stronger because of you.',
    lines: [
      { speaker: 'rohan', text: 'You stayed when it was hard. That\'s why I\'m standing here.' },
      { speaker: 'zoya', text: 'Group photo! No location tag. Obviously. 📸' },
    ],
    journal: 'Award on the shelf, crew on the terrace. The award is nice. The crew is better.',
  },
  quiet: {
    id: 'quiet', title: 'The Quiet Hero',
    blurb: 'You did a lot right, and learned from the rest.',
    lines: [
      { speaker: 'ananya', text: 'Not perfect. But we checked, we asked, we fixed things. That counts.' },
      { speaker: 'kabir', text: 'Next season of the channel? I\'m bringing snacks. And fewer mistakes.' },
    ],
    journal: 'Some days I got it wrong. Most days I got better. That feels like a win.',
  },
  lone: {
    id: 'lone', title: 'The Lone Detective',
    blurb: 'You solved the case, but some friends got hurt on the way.',
    lines: [
      { speaker: 'zoya', text: 'You solved it. Really. But some days... we needed you, not the case.' },
      { speaker: 'dadaji', text: 'Beta, being right is good. Being kind is better. It\'s never too late to say sorry.' },
    ],
    journal: 'I won the award. Then I sat alone on the terrace. Tomorrow I\'m saying sorry. To all of them.',
  },
};

/** The ending these choices earn. */
export function endingFor(flags: Record<string, unknown>): Ending {
  const k = kindness(flags);
  if (k >= 1 && flags.lic_pilot && Number(flags.ext_caught) > 0) return ENDINGS.sky;
  if (k >= 2) return ENDINGS.together;
  if (k <= -1) return ENDINGS.lone;
  return ENDINGS.quiet;
}
