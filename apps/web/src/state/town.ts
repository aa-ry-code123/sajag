// Small talk that makes Palanpur feel lived in: what people in the crowd say when you say hello, and what a
// friend walking with you chats about. Lines depend on the time of day and how far the story has got.
import type { ChapterProgress } from '@sajag/shared';

const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];
const done = (p: ChapterProgress[], id: string) => p.some((x) => x.chapterId === id && x.status === 'completed');

export function crowdLine(kid: boolean, minutes: number, progress: ChapterProgress[], flags: Record<string, unknown> = {}): string {
  const h = minutes / 60;
  const lines: string[] = [];
  if (kid) {
    lines.push('Hi! Are you going to the ground later? Cricket at 5!', 'My Ma says no phone till homework is done. 😩', 'Did you see the kite festival poster? Uttarayan is coming!', 'I got 9 out of 10 in the maths test! 😁', 'My cousin got a "free diamonds" link. I told him it\'s a trick!');
    if (done(progress, 's14')) lines.push('You\'re from Palanpur Diaries! Can I be in a video? 🥹', 'My whole class watched your channel\'s scam episode!');
    if (h >= 20) lines.push('I should be home. Ma will ask where I was.');
    // What the player chose, the town talks about.
    if (flags['ch:stood_up']) lines.push('You stood up for Zoya in the group, na? Everyone saw. Respect. 🙌');
    if (flags['ch:laughed_along']) lines.push('Someone sent a 😂 when Zoya got teased... not cool, whoever it was.');
    if (flags['ch:forwarded']) lines.push('That edited photo went everywhere. People should stop forwarding stuff.');
    if (flags.lic_pilot) lines.push('Is it true you can FLY a plane?! Take me next time! ✈️');
    if (flags.ending === 'lone') lines.push('You won the award... but where\'s your crew?');
  } else {
    lines.push('Kem cho, beta! All well at school?', 'Careful crossing the road, beta. Look both ways.', 'Arre, have you eaten? Growing children must eat.', 'These SMS offers... "you won a lottery"! I just delete them now.', 'Jai Shri Krishna! Say namaste to your Dadaji for me.', 'Bank never asks for OTP. My grandson taught me that!');
    if (h < 10) lines.push('Good morning! Off to school? Don\'t be late.');
    if (h >= 12 && h < 16) lines.push('So hot today! Drink water, beta.');
    if (h >= 20 || h < 5) lines.push('It\'s late, beta. Go home, your Maa will worry.');
    if (done(progress, 's08')) lines.push('Your Dadaji told our whole group about the pension KYC trick. Smart family!');
    if (done(progress, 's14')) lines.push('My daughter watches your channel. She checks every forward now! 👍');
    if (done(progress, 's21')) lines.push('That white van rumour... I almost forwarded it. Thank you, children.');
    if (done(progress, 's33')) lines.push('The police caught that kite gang! The whole town is talking about it.');
    if (flags['ch:saved_proof']) lines.push('Inspector Kavita said a child\'s screenshots cracked the case. Was that you?');
    if (flags['ch:kabir_told']) lines.push('Kabir\'s Ammi says her son finally tells her everything. Your doing, I hear.');
    if (Number(flags.ext_caught) > 0) lines.push('My grandson says you catch scams on the real internet too. Shabash!');
    if (flags.ending === 'together') lines.push('You four are always together. That\'s real friendship, beta.');
  }
  return pick(lines);
}

const FRIEND: Record<string, string[]> = {
  zoya: ['Look at that wall! I want to paint a mural there one day. 🎨', 'Let\'s film a postcard here? The light is perfect.', 'Thanks for walking with me. Seriously.', 'If we see a dog, I\'m petting it. No discussion.'],
  kabir: ['Dabeli break? Just one. Okay two.', 'Bro, imagine a Battle Royale map of Palanpur. I\'d win.', 'My legs are tired. Can we take an auto? Kidding. Mostly.', 'Did you see Vishal Sir\'s face when the quiz crashed? 😂'],
  ananya: ['Fun fact: this road is older than the railway station.', 'I made a checklist for our next episode. It has sub-points.', 'Let\'s not forward anything today without checking. Deal?', 'Walking is good for thinking. I\'m thinking a lot.'],
  rohan: ['...it\'s nice, just walking. No phone.', 'I\'ll edit the next video tonight. Maybe.', 'Thanks for not asking too many questions. 🪁', 'That kite up there. See it?'],
};
const PLACE: Record<string, string> = {
  home: 'Your Maa makes the best thepla. Just saying.',
  school: 'School again! At least we\'re together.',
  town: 'The bazaar smells amazing at this hour.',
};

/** Friends remember what you did for (or to) them. */
const REMEMBERS: Record<string, [string, string][]> = {
  zoya: [['ch:stood_up', 'You stood up for me that day. I still think about it. 💛'], ['ch:laughed_along', 'That 😂 you sent... it still stings a bit. Just saying.']],
  kabir: [['ch:kabir_told', 'Ammi trusts me again. Because you came with me. Thanks, bro.'], ['ch:kabir_hid', 'Hiding that SMS was a bad idea. Ammi found it anyway. 😬']],
  rohan: [['ch:sat_with', 'You just sat with me by the lake. Nobody else did.'], ['ch:walked_off', 'When you walked off by the lake... I get it. But I needed someone.']],
  ananya: [['ch:saved_proof', 'Your screenshots were perfect evidence. Proud of you.'], ['ch:forwarded', 'Forwarding Zoya\'s photo was a mistake. Let\'s never do that again.']],
};
/** What a friend remembers about the player's choices (for their character card). */
export const memoriesOf = (id: string, flags: Record<string, unknown>) => (REMEMBERS[id] ?? []).filter(([f]) => flags[f]).map(([, l]) => l);

export function friendLine(id: string, zone?: string, flags: Record<string, unknown> = {}): string {
  const memory = (REMEMBERS[id] ?? []).filter(([f]) => flags[f]).map(([, l]) => l);
  if (memory.length && Math.random() < 0.4) return pick(memory);
  if (zone && PLACE[zone] && Math.random() < 0.5) return PLACE[zone];
  return pick(FRIEND[id] ?? ['🙂']);
}
