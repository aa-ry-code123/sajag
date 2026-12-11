// Choices the story remembers. A chat or dilemma option with `sets: 'id'` stores the world flag 'ch:<id>' the
// first time a beat is cleared. Later dialogue lines use `if` / `unless` to react, and Saathi's recap (saathi.ts)
// retells them. Facts are short, second person, and never contain anything the child typed.
import type { DialogueLine } from './types';

export const CHOICES: Record<string, string> = {
  stood_up: 'you stood up for Zoya in the class group',
  laughed_along: 'you sent a laughing emoji when Zoya was mocked',
  kabir_told: 'you helped Kabir tell his Ammi about the game money',
  kabir_hid: 'you told Kabir to hide the payment SMS',
  saved_proof: 'you saved screenshots of the edited photo instead of forwarding it',
  forwarded: 'you forwarded the edited photo of Zoya to the crew',
  sat_with: 'you sat with Rohan by the lake without asking questions',
  walked_off: 'you walked away when Rohan asked to be left alone',
};

export const choiceFlag = (id: string) => 'ch:' + id;

/** The lines a player should see, given the world flags (drops lines whose `if` / `unless` don't match). */
export function linesFor<L extends DialogueLine>(lines: L[], flags: Record<string, unknown>): L[] {
  return lines.filter((l) => (!l.if || !!flags[l.if]) && (!l.unless || !flags[l.unless]));
}
