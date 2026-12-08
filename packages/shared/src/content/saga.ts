// The mystery under the whole story (docs/story.md, "The Black Kite").
//
// Three layers, all solved by joining dots on the Case Board (caseboard.ts):
//  1. WHO types the @sach_bolo posts? Rohan, the crew's quiet editor, forced to do it (the kite-dot font,
//     the unlisted link, the raw footage, the "free diamonds" site that ate his account). Solving it does
//     NOT expose him: the player talks to him privately and kindly (REVEAL), which opens s22.
//  2. WHO is behind HeeraCoin, StarMaker and the scams? "Sameer Bhai": the same UPI (smk.collect) on
//     Raju's fake QR, the HeeraCoin deposit page and the money-mule accounts.
//  3. WHAT is the Black Kite ("Kaali Patang")? An organised gang: a scooter crew snatches phones (SIMs for
//     the scams), a cloned silver car runs fake cabs and ATM skimmers, a call centre makes KYC and
//     "digital arrest" calls, "Easy Earn Bunty" recruits students as money mules, and an unseen boss,
//     "Patang Raja", sends distorted warnings. The twist: Patang Raja IS Sameer ("talent is patient").
//
// SAGA[beat].after: lines spoken by SACH_BOLO, SAMEER or PATANG_RAJA arrive on the phone at night (via
// SAGA_THREADS in phone.ts); every other speaker's line is played in person right after the beat's outro.
import type { DialogueLine } from './types';

export const SAMEER = 'Sameer Bhai (StarMaker Talent)';
export const SACH_BOLO = '@sach_bolo';
export const PATANG_RAJA = 'Patang Raja 🪁';

/** Beats whose `after` lines are all played in person, even lines from online speakers (read aloud off a screen). */
export const SAGA_IN_PERSON = new Set<string>([]);
/** Dialogue colours for the online-only characters. */
export const SAGA_SPEAKERS: Record<string, string> = { [SACH_BOLO]: '#7a1f3d', [SAMEER]: '#b8860b', [PATANG_RAJA]: '#1b1b1f' };

/** @deprecated clue cards now live in caseboard.ts (CASE_CARDS); kept for older readers. */
export interface Clue { title: string; text: string; key?: boolean }
export interface CaseEntry { clue?: Clue; after?: DialogueLine[] }

export const SAGA: Record<string, CaseEntry> = {
  // ---------------- Act 1 ----------------
  s01: {
    after: [
      { speaker: 'dadaji', text: 'One more railway rule for your new phone, beta: if a message makes you hurry, that is exactly when you slow down. Fast trains crash. Slow ones reach.' },
    ],
  },
  s02: {
    after: [
      { speaker: 'rohan', text: 'I made the font in my editing app last Diwali. See the little kite on the "i"? It\'s our signature now.' },
    ],
  },
  s08: {
    after: [
      { speaker: 'zoya', text: '312 views! On day four! Wait... who is @sach_bolo? What does that mean, "what Zoya says behind your backs"? I don\'t say anything!' },
      { speaker: SACH_BOLO, text: 'Nice video. Shame about what Zoya says about you all behind your backs 👀' },
    ],
  },
  s28: {
    after: [
      { speaker: 'dadaji', text: 'A black kite. In my day a black kite meant only one thing: somebody had dipped the manja in glass and was cutting everyone else\'s line. Cheaters fly black.' },
    ],
  },
  // ---------------- Act 2 ----------------
  s09: {
    after: [
      { speaker: SACH_BOLO, text: 'Upstanders 😂 Let\'s see how long your little crew stays together. sach bolo = speak the truth.' },
    ],
  },
  s11: {
    after: [
      { speaker: 'nilesh', text: 'Sameer sir is very nice, beta. He calls me personally. He says diamond families should trust digital diamonds first. Deposit goes to "smk.collect", very modern.' },
    ],
  },
  s13: {
    after: [
      { speaker: SACH_BOLO, text: 'Cute family. Your Didi posts a lot, na? 😊' },
    ],
  },
  s14: {
    after: [
      { speaker: SAMEER, text: 'Police open day, haan? 😄 No problem. Talent is patient. My offer stays open, superstar. Just don\'t tell anyone, it ruins the surprise.' },
    ],
  },
  s16: {
    after: [
      { speaker: SACH_BOLO, text: '10k views 🔥 The truth always spreads faster. Who\'s next?' },
    ],
  },
  s17: {
    after: [
      { speaker: 'rohan', text: '...Sorry I snapped. Just... don\'t follow that account. Please. Don\'t even look at it. You don\'t know what he has.' },
    ],
  },
  s18: {
    after: [
      { speaker: SAMEER, text: 'Heard your maths sir is scaring kids about HeeraCoin 😄 Tell your Papa: only a few days left before the doors close. Big families are already inside.' },
    ],
  },
  // ---------------- Act 3 ----------------
  s19: {
    after: [
      { speaker: SAMEER, text: 'Saw your channel\'s workshop episode. Your Papa has a lovely voice 😊 Diamond families are so trusting.' },
    ],
  },
  s20: {
    after: [
      { speaker: 'salim', text: 'One more thing, beta. Every week people bring me phones with no bill and say "unlock it, I forgot the pattern". I say no and write down the IMEI for Constable Jadeja. This month: eleven. All from the station side.' },
      { speaker: SACH_BOLO, text: 'Big news coming tomorrow. Parents of Shri Ram Vidyalaya, stay alert 👀' },
    ],
  },
  s21: {
    after: [
      { speaker: 'editor', text: 'A good reporter checks twice before printing a name. And remembers there is a person behind every story.' },
      { speaker: 'player', text: '(The font. The private link. The free diamonds. The deleted accounts. "You don\'t know what he has." The dots are all on my Case Board. Time to join them.)' },
    ],
  },
  s22: {
    after: [
      { speaker: SAMEER, text: 'Rohan isn\'t answering. Tell your friend that tonight is the last night. 6 OTPs or the videos go everywhere.' },
    ],
  },
  s23: {
    after: [
      { speaker: PATANG_RAJA, text: 'Police station again, little detectives? Kaali Patang flies higher than police jeeps. 🪁' },
    ],
  },
  s25: {
    after: [
      { speaker: SAMEER, text: 'Clever kids. But your Papa is moving his money tomorrow morning 😊 Families always come back to HeeraCoin.' },
    ],
  },
  s26: {
    after: [
      { speaker: 'papa', text: 'Beta... show me your Case Board. All of it. Then we take it to Inspector Kavita. Together.' },
    ],
  },
  s33: {
    after: [
      { speaker: 'dadaji', text: '(at home, turning his rescued phone over in his hands) It came back. Pattern changed. Not an L any more. Don\'t ask me what it is.' },
    ],
  },
};

export interface Suspect { id: string; name: string; hint: string; culprit?: boolean }

/** The beat after which the player works out who types the @sach_bolo posts (on the Case Board). */
export const CASE_FINALE = 's21';
export const CASE_QUESTION = 'Who is really behind @sach_bolo? Join the dots on the Case Board: the font, the private link, the free diamonds.';

/** Who types the @sach_bolo posts? (The dialogue fallback for the Case Board's s22 gate.) */
export const SUSPECTS: Suspect[] = [
  {
    id: 'kabir', name: 'Kabir, he jokes about everyone',
    hint: 'Kabir jokes, but he never hides. And the free diamonds link wasn\'t his idea: someone sent it to him. Who made the kite-dot font?',
  },
  {
    id: 'stranger', name: 'A random troll from another school',
    hint: 'A random troll couldn\'t have our unlisted link, four minutes after upload, or our raw Kirti Stambh footage. It is someone inside the crew.',
  },
  {
    id: 'sameer', name: 'Sameer Bhai of StarMaker Talent',
    hint: 'Sameer is behind it all: @sach_bolo follows only StarMaker. But he never had our font, our project files or our private link. Someone is typing the posts for him. Who would he have power over?',
  },
  { id: 'rohan', name: 'Rohan, our editor', hint: '', culprit: true },
];

/** Played when the player names Rohan. The player chooses kindness over exposing him; leads into s22. */
export const REVEAL: DialogueLine[] = [
  { speaker: 'player', text: '(Rohan. The kite-dot font. The unlisted link. The free diamonds site that "ate his account". Our raw footage in the meme.)' },
  { speaker: 'player', text: '(But Rohan isn\'t cruel. He\'s been grey and shaky for a week. "You don\'t know what he has." Someone is making him do this. And @sach_bolo follows only one account: StarMaker.)' },
  { speaker: 'player', text: '(I could post a screenshot thread tonight and the whole school would turn on him. That would make me just another @sach_bolo.)' },
  { speaker: 'player', text: '(No. I\'m not exposing him. I\'m going to talk to him, alone, kindly. And then we get grown-ups who can actually stop Sameer.)' },
  { speaker: 'player', text: 'Message to Rohan: "Can we meet at Chaman Bagh, by the lake? Just us. I\'m not angry. I think you\'re in trouble and I want to help."' },
  { speaker: 'rohan', text: '...ok. 5 o\'clock. just you for now, please.' },
];
