// The mystery under the whole story (docs/story.md, "The antagonists").
//
// Two layers:
//  1. WHO types the @sach_bolo posts? Rohan, the crew's quiet editor, forced to do it. Clues marked `key`
//     point at him: the kite-dot title font only he makes, the private upload link only the crew had,
//     posts that go up while he is "offline" (scheduled from an editing app), the "free diamonds" link
//     that ate his account, his deleted accounts, and things only the editor would know.
//  2. WHO is behind it all? "Sameer Bhai" of StarMaker Talent, whose call centre also runs HeeraCoin.
//     His fingerprint is the tag "SMK" (StarMaKer): smk.collect on Raju's swapped QR, smk-pension links
//     to Dadaji, the SMK_Free_WiFi hotspot at the station, SMK Digital Solutions behind HeeraCoin.
//
// The deduction comes at the end of s21 (CASE_FINALE). Naming Rohan does NOT expose him: the player
// decides to talk to him privately and kindly, which opens s22. Sameer is caught by the adults, with the
// evidence, in s23 to s26.
//
// SAGA[beat].after: lines spoken by SACH_BOLO or SAMEER arrive on the phone at night (via SAGA_THREADS
// in phone.ts); every other speaker's line is played in person right after the beat's outro.
import type { DialogueLine } from './types';

export const SAMEER = 'Sameer Bhai (StarMaker Talent)';
export const SACH_BOLO = '@sach_bolo';

/** Beats whose `after` lines are all played in person, even lines from online speakers (read aloud off a screen). */
export const SAGA_IN_PERSON = new Set<string>([]);
/** Dialogue colours for the online-only characters. */
export const SAGA_SPEAKERS: Record<string, string> = { [SACH_BOLO]: '#7a1f3d', [SAMEER]: '#b8860b' };

export interface Clue { title: string; text: string; /** Marks a clue that points at the person typing the @sach_bolo posts. */ key?: boolean }
export interface CaseEntry { clue?: Clue; after?: DialogueLine[] }

export const SAGA: Record<string, CaseEntry> = {
  // ---------------- Act 1 ----------------
  s01: {
    after: [
      { speaker: 'dadaji', text: 'One more railway rule for your new phone, beta: if a message makes you hurry, that is exactly when you slow down. Fast trains crash. Slow ones reach.' },
    ],
  },
  s02: {
    clue: { title: 'The kite-dot font', text: 'Rohan drew our channel logo himself. His title font is special: a tiny kite flies where the dot on every "i" should be. Nobody else has it.', key: true },
    after: [
      { speaker: 'rohan', text: 'I made the font in my editing app last Diwali. See the little kite on the "i"? It\'s our signature now.' },
    ],
  },
  s03: {
    clue: { title: 'Rohan\'s old account', text: 'While Vishal Sir set up 2-step login, Rohan said very quietly: "My old Reelz account got hacked in the Diwali holidays. I never got it back."', key: true },
  },
  s04: {
    clue: { title: 'A very fast fan', text: 'Four minutes after our Kirti Stambh teaser went up, an account called @starmaker.talent liked every single post on the channel, even the old ones.' },
  },
  s05: {
    clue: { title: '"smk"', text: 'The fake QR sticker on Raju\'s stall paid into a UPI ID starting with "smk.collect". Raju had never heard of it.' },
  },
  s06: {
    clue: { title: 'Online at 1:12 AM', text: 'Rohan said "good night, sleeping at 10" in the crew group. At 1:12 AM his status still said online, and he never answered anyone.', key: true },
  },
  s07: {
    clue: { title: 'Post and vanish', text: 'The fake "exams moved" circular was first posted in Class 7 B by a number that left the group a minute later. Rumours, then gone. Someone is practising.' },
  },
  s08: {
    clue: { title: 'Only the crew had the link', text: 'The first @sach_bolo comment came 4 minutes after we uploaded, while the video was still "unlisted". Only the five of us had that link.', key: true },
    after: [
      { speaker: 'zoya', text: '312 views! On day four! Wait... who is @sach_bolo? What does that mean, "what Zoya says behind your backs"? I don\'t say anything!' },
      { speaker: SACH_BOLO, text: 'Nice video. Shame about what Zoya says about you all behind your backs 👀' },
    ],
  },
  // ---------------- Act 2 ----------------
  s09: {
    clue: { title: 'The same font', text: 'The edited "filter queen" photo of Zoya that @sach_bolo posted had its caption in the kite-dot font. Our font.', key: true },
    after: [
      { speaker: SACH_BOLO, text: 'Upstanders 😂 Let\'s see how long your little crew stays together. sach bolo = speak the truth.' },
    ],
  },
  s10: {
    clue: { title: 'The free diamonds link', text: 'Kabir remembered: Rohan sent him the same "free diamonds generator" link months ago, then a day later wrote "don\'t use it, it ate my account".', key: true },
  },
  s11: {
    clue: { title: 'Sameer, Senior Relationship Manager', text: 'Every HeeraCoin "welcome" message Nilesh got was signed "Sameer, Senior Relationship Manager". The referral code started with SMK.' },
    after: [
      { speaker: 'nilesh', text: 'Sameer sir is very nice, beta. He calls me personally. He says diamond families should trust digital diamonds first.' },
    ],
  },
  s12: {
    clue: { title: 'Posts on a timer', text: 'Every @sach_bolo post goes up at exactly 11:11 PM. Mrs. Fatima says that looks like scheduled posting, a feature in video-editing apps.', key: true },
  },
  s13: {
    clue: { title: 'Who @sach_bolo follows', text: 'Didi checked: @sach_bolo follows only one account in the whole world. @starmaker.talent.' },
    after: [
      { speaker: SACH_BOLO, text: 'Cute family. Your Didi posts a lot, na? 😊' },
    ],
  },
  s14: {
    clue: { title: '"Your editor already signed"', text: 'Sameer\'s DM said: "Your editor Rohan already signed with us 😉". Rohan never told the crew about any deal.', key: true },
    after: [
      { speaker: SAMEER, text: 'Police open day, haan? 😄 No problem. Talent is patient. My offer stays open, superstar. Just don\'t tell anyone, it ruins the surprise.' },
    ],
  },
  s15: {
    clue: { title: 'Everyone\'s numbers, tonight', text: 'At the station, the "free" Wi-Fi that wanted our Reelz login was called SMK_Free_WiFi. And Rohan, silent for two days, suddenly asked for all 40 numbers in 7 B. "Need it tonight."', key: true },
  },
  s16: {
    clue: { title: 'Made with our footage', text: 'The morphed meme of Zoya used a frame from our Kirti Stambh raw footage, a clip that never went online. Only someone with our project files had it.', key: true },
    after: [
      { speaker: SACH_BOLO, text: '10k views 🔥 The truth always spreads faster. Who\'s next?' },
    ],
  },
  s17: {
    clue: { title: 'Deleted, but busier', text: 'Rohan deleted all his accounts. That same night @sach_bolo posted three times. He said "You don\'t know what he has", and his screen lit up: "S.B.: tonight. don\'t forget." Who is "he"?', key: true },
    after: [
      { speaker: 'rohan', text: '...Sorry I snapped. Just... don\'t follow that account. Please. Don\'t even look at it.' },
    ],
  },
  s18: {
    clue: { title: 'SMK Digital Solutions', text: 'HeeraCoin\'s app page lists its developer as "SMK Digital Solutions". The same SMK as the QR, the pension SMS and the station Wi-Fi.' },
    after: [
      { speaker: SAMEER, text: 'Heard your maths sir is scaring kids about HeeraCoin 😄 Tell your Papa: only 3 days left before the doors close. Big families are already inside.' },
    ],
  },
  // ---------------- Act 3 ----------------
  s19: {
    clue: { title: 'Papa\'s voice, from our video', text: 'The fake voice note used Papa\'s exact words from our workshop episode: "Arre, slowly, slowly". Someone cut his voice out of our channel.' },
    after: [
      { speaker: SAMEER, text: 'Saw your channel\'s workshop episode. Your Papa has a lovely voice 😊 Diamond families are so trusting.' },
    ],
  },
  s20: {
    clue: { title: 'He knew our editing app', text: 'The fake "Editor Pro" app was built for the exact editing app we use, sent the day after Rohan\'s laptop broke. Only our editor knew both things.', key: true },
    after: [
      { speaker: SACH_BOLO, text: 'Big news coming tomorrow. Parents of Shri Ram Vidyalaya, stay alert 👀' },
    ],
  },
  s21: {
    clue: { title: 'Posted while he was asleep', text: 'The white-van rumour went up at 11:11 PM, while Rohan was half asleep on a video call with Kabir. Scheduled in advance, in the kite-dot font. And at the newspaper today his hands would not stop shaking.', key: true },
    after: [
      { speaker: 'editor', text: 'A good reporter checks twice before printing a name. And remembers there is a person behind every story.' },
      { speaker: 'player', text: '(The font. The private link. The free diamonds. The deleted accounts. "You don\'t know what he has." I think I know who types those posts. And I think he\'s scared.)' },
    ],
  },
  s22: {
    clue: { title: 'The real voice', text: 'Rohan showed us the chats: "Sameer Bhai" got his password through the free diamonds site, took his private videos, and forced him to run @sach_bolo and collect OTPs. Rohan is the victim, not the villain.', key: true },
    after: [
      { speaker: SAMEER, text: 'Rohan isn\'t answering. Tell your friend that tonight is the last night. 6 OTPs or the videos go everywhere.' },
    ],
  },
  s23: {
    clue: { title: 'All roads lead to SMK', text: 'Inspector Kavita pinned every SMK clue on one board: the QR, the pension SMS, the station Wi-Fi, HeeraCoin, StarMaker Talent. One call centre. One complaint number on 1930.' },
  },
  s24: {
    clue: { title: 'The "CBI officer"', text: 'The "CBI officer" who video-called at night wanted me to stay alone and silent. His screen showed the same SMK-style logo as HeeraCoin. Real officers never do this.' },
  },
  s25: {
    clue: { title: 'Lip-sync from Annual Day', text: 'The deepfake of Divyesh Sir was built from his Annual Day speech video. His lips and his voice did not match, and his watch changed hands.' },
    after: [
      { speaker: SAMEER, text: 'Clever kids. But your Papa is moving his money tomorrow morning 😊 Families always come back to HeeraCoin.' },
    ],
  },
  s26: {
    clue: { title: 'Raid', text: 'The Cyber Cell raided a rented office behind the highway: 40 SIM cards, a "StarMaker" ring light, a whiteboard of HeeraCoin targets, and the name "Sameer" on everything. Our evidence led them there.' },
    after: [
      { speaker: 'papa', text: 'On TV... that\'s the man. "Sameer sir". He called me five times this week. Arre bhagwan.' },
      { speaker: 'maa', text: 'And he will never call again. Come home, both of you. Tomorrow is Uttarayan.' },
    ],
  },
};

export interface Suspect { id: string; name: string; hint: string; culprit?: boolean }

/** The beat after which the player names who is behind @sach_bolo. */
export const CASE_FINALE = 's21';
export const CASE_QUESTION = 'Who is really behind @sach_bolo? Look at the Case Board: the font, the private link, the free diamonds, the timing.';

/** Who types the @sach_bolo posts? */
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
    hint: 'Sameer is behind it all: SMK is everywhere. But he never had our font, our project files or our private link. Someone is typing the posts for him. Who would he have power over?',
  },
  { id: 'rohan', name: 'Rohan, our editor', hint: '', culprit: true },
];

/** Played when the player names Rohan. The player chooses kindness over exposing him; leads into s22. */
export const REVEAL: DialogueLine[] = [
  { speaker: 'player', text: '(Rohan. The kite-dot font. The unlisted link. The free diamonds site that "ate his account". Posts at 11:11 while he was half asleep on a call with Kabir.)' },
  { speaker: 'player', text: '(But Rohan isn\'t cruel. He\'s been grey and shaky for a week. "You don\'t know what he has." Someone is making him do this. And @sach_bolo follows only one account: StarMaker.)' },
  { speaker: 'player', text: '(I could post a screenshot thread tonight and the whole school would turn on him. That would make me just another @sach_bolo.)' },
  { speaker: 'player', text: '(No. I\'m not exposing him. I\'m going to talk to him, alone, kindly. And then we get grown-ups who can actually stop Sameer.)' },
  { speaker: 'player', text: 'Message to Rohan: "Can we meet at Chaman Bagh, by the lake? Just us. I\'m not angry. I think you\'re in trouble and I want to help."' },
  { speaker: 'rohan', text: '...ok. 5 o\'clock. just you for now, please.' },
];
