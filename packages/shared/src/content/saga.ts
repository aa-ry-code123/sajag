import type { DialogueLine } from './types';

/**
 * The Chhalia case: the thread that runs through all 24 chapters.
 *
 * Each completed chapter adds a clue to the Case Board and usually ends with a short
 * cliffhanger (a message from Chhalia, or a call from "Inspector Vikram"). Players who
 * read the clues closely can work out before the finale that the friendly inspector who
 * "helps" the club is Chhalia: the same sign-off, the same 2:47 AM timestamps, the same
 * number ending in 4417, the same "vr-" web addresses. The finale asks them to name him.
 *
 * Lesson the twist carries: real police never ask children to keep secrets, install apps,
 * send ID documents or stay on a video call ("digital arrest" does not exist).
 * Dialogue is English-first, like the rest of the story text.
 */

export const CHHALIA = 'Chhalia (unknown number)';
export const VIKRAM = 'Inspector Vikram (phone)';
/** Lines from these speakers that arrive on the phone instead of in person (calls stay in person). */
export const SAGA_IN_PERSON = new Set(['c10', 'c23']);
export const SAGA_SPEAKERS: Record<string, string> = { [CHHALIA]: '#7a1f3d', [VIKRAM]: '#2b4c7e' };

export interface Clue { title: string; text: string; /** Marks a clue that points at the culprit. */ key?: boolean }
export interface CaseEntry { clue?: Clue; after?: DialogueLine[] }

export const SAGA: Record<string, CaseEntry> = {
  c01: {
    clue: { title: 'The sign-off', text: 'Every Chhalia message the seniors saved ends the same way: "Kindly do the needful 🙏".', key: true },
    after: [
      { speaker: 'meera', text: 'Careful. Chhalia watches who joins this club. If something strange reaches your phone tonight, don\'t answer it. Note the sign-off. Detectives collect patterns.' },
      { speaker: CHHALIA, text: 'Welcome to the club, little detective. I have been watching your school for a long time. Kindly do the needful 🙏' },
    ],
  },
  c02: {
    clue: { title: '2:47 AM', text: 'The fake "scholarship" email reached 300 inboxes at 2:47 AM, when everyone is asleep.', key: true },
    after: [
      { speaker: 'meera', text: 'Look at the timestamp on every bait email: 2:47 AM. Chhalia works the night shift.' },
      { speaker: CHHALIA, text: 'Clever. But you only stopped one net. I have many. 😊' },
    ],
  },
  c03: {
    clue: { title: 'Number ending 4417', text: 'All the "SIM will be blocked" texts in Mr. Deshmukh\'s list came from numbers ending in 4417.', key: true },
    after: [
      { speaker: 'deshmukh', text: 'Different numbers every time, but always ending in 4417. Lazy crooks reuse things.' },
      { speaker: 'deshmukh', text: 'One more thing. Your mother called the school office. She got one of these texts this morning. Go home and check on her.' },
    ],
  },
  c04: {
    clue: { title: 'He reads what we post', text: 'Chhalia tried to break into the club account with "Mittu2019", the name of Vishal Sir\'s parrot from an old public post.' },
    after: [
      { speaker: 'meera', text: 'Last night someone tried to log in to the club account. Fifty tries. Guess the password they tried most? "Mittu2019". My parrot. From a photo I posted years ago.' },
      { speaker: 'meera', text: 'Thank goodness our new passphrase is not on any photo. Chhalia studies us. Remember that.' },
    ],
  },
  c05: {
    clue: { title: 'He knew Dadaji\'s bank', text: 'A caller asked Dadaji for an OTP and named his pension bank correctly. Chhalia collects family details before he strikes.' },
    after: [
      { speaker: 'lakshmi', text: 'Your Dadaji phoned me, very proud. A man called him "Uncle-ji", named his pension bank, and asked for an OTP. Dadaji said "my grandchild says never share it" and hung up!' },
      { speaker: 'lakshmi', text: 'But how did the caller know which bank? Think about who could have found that out.' },
    ],
  },
  c06: {
    clue: { title: 'vr-helpdesk.site', text: 'The "free mod" secretly sent contacts to a server called vr-helpdesk.site.', key: true },
    after: [
      { speaker: 'kabir', text: 'My cousin\'s phone had that mod. The spy part was sending his contacts to a website: vr-helpdesk.site.' },
      { speaker: 'kabir', text: 'So that\'s how Chhalia gets everyone\'s numbers. VR... what does VR stand for?' },
    ],
  },
  c07: {
    clue: { title: 'The police-photo account', text: 'A new account that asked to follow Zoya used a stock photo of a police officer.' },
    after: [
      { speaker: 'zoya', text: 'Weird. Right after I locked my profile, a request came from an account with a police officer\'s photo. I did a reverse image search. It\'s a stock photo.' },
    ],
  },
  c08: {
    clue: { title: 'Divide the class', text: 'The account that started the mean comments was created at 2:47 AM. Chhalia wants the class fighting, not talking to each other.', key: true },
    after: [
      { speaker: 'lakshmi', text: 'The account that started the bullying was made at 2:47 AM, two days ago. Does that time ring a bell?' },
      { speaker: 'lakshmi', text: 'When children are busy fighting each other, they stop telling adults things. That is exactly what a trickster wants.' },
    ],
  },
  c09: {
    clue: { title: 'The gate code', text: 'An old public post showed the school\'s side-gate code. Someone used it at night last week.' },
    after: [
      { speaker: 'ananya', text: 'Found it. A 2019 post by an old student shows the side-gate keypad code, clear as day. The guard says someone opened that gate at night last week.' },
      { speaker: 'ananya', text: 'Chhalia isn\'t only online. He came here.' },
    ],
  },
  c10: {
    clue: { title: 'A new ally?', text: '"Inspector Vikram Rathore" of the "Cyber Cell" called to help the club. He asked for every Chhalia message on his personal WhatsApp.' },
    after: [
      { speaker: 'principal', text: 'Good news! A police officer called. Inspector Vikram Rathore from the Cyber Cell. He is hunting Chhalia too.' },
      { speaker: VIKRAM, text: 'Hello Prahari! Very impressive work. Send every Chhalia message you find to my personal WhatsApp. And no need to tell your parents, it is a secret operation. Kindly do the needful 🙏' },
      { speaker: 'principal', text: 'He sounded very official. I put him on speaker so the whole office could hear.' },
    ],
  },
  c11: {
    clue: { title: 'All roads lead to vr-', text: 'Every short link in the phishing wave redirected through vr-login.site or vr-pay.site.', key: true },
    after: [
      { speaker: 'meera', text: 'I unshortened all of them. Every link passes through vr-login.site or vr-pay.site. The same "vr-" as Kabir\'s spy mod.' },
      { speaker: VIKRAM, text: 'Excellent, Prahari! Forward me all those links. I will take care of everything. 🙏' },
    ],
  },
  c12: {
    clue: { title: '"Chhalia arrested!"', text: 'A viral forward claimed Chhalia was arrested, so everyone could relax. It started from an account called VR_Official.', key: true },
    after: [
      { speaker: 'fatima', text: 'That forward saying "Chhalia ARRESTED, stay calm" started from an account called VR_Official. Who wants us to stop being careful?' },
    ],
  },
  c13: {
    clue: { title: 'Tired minds click', text: 'Chhalia sends his messages at night because sleepy people make fast, bad decisions.' },
    after: [
      { speaker: 'gurpreet', text: 'Late at night your brain is tired, and tired brains click without thinking. That is why someone keeps sending messages at 2:47 AM.' },
    ],
  },
  c14: {
    clue: { title: 'Vicky_Pro', text: 'The gaming "friend" who asked Kabir for his address was called Vicky_Pro. Vicky is short for Vikram.', key: true },
    after: [
      { speaker: 'kabir', text: 'The stranger in my game was "Vicky_Pro". He said he was a policeman who could get me free skins if I sent my address.' },
      { speaker: 'kabir', text: 'Vicky. Like... Vikram? No. That\'s crazy. Right?' },
    ],
  },
  c15: {
    clue: { title: 'The UPI handle', text: 'The collect request at the canteen came from vikr.help@okpay.', key: true },
    after: [
      { speaker: 'ramu', text: 'The fake collect request on my scanner came from "vikr.help@okpay". I wrote it on my hand so I wouldn\'t forget.' },
      { speaker: VIKRAM, text: 'Prahari, you are asking too many questions. A good guard follows orders. Kindly do the needful 🙏' },
    ],
  },
  c16: {
    after: [
      { speaker: 'ananya', text: 'The fake prize website had a helpline number at the bottom. Guess how it ends. 4417.' },
    ],
  },
  c17: {
    clue: { title: 'The voice clone', text: 'The deepfake of Principal Veena Ma\'am used her voice. Who had a long recording of her? The "inspector" who was on speaker phone in chapter 10.', key: true },
    after: [
      { speaker: 'arjun', text: 'To clone a voice you need a clean recording, a few minutes long. Has anyone recorded Veena Ma\'am talking on the phone recently?' },
      { speaker: 'arjun', text: 'He was on speaker phone with that "Inspector Vikram" for ten minutes...' },
    ],
  },
  c18: {
    clue: { title: 'Same writer', text: 'Zoya\'s writing-pattern check: Chhalia\'s messages and Inspector Vikram\'s messages share the same phrases and the same 🙏.', key: true },
    after: [
      { speaker: 'zoya', text: 'I used AI the right way: to compare writing patterns, not to do my homework. Chhalia\'s messages and the inspector\'s messages share the same phrases. "Kindly do the needful 🙏". Every time.' },
    ],
  },
  c19: {
    clue: { title: 'The "Cyber Cell Safety" app', text: 'Inspector Vikram asked every club member to install his app. It wanted SMS, contacts and screen recording.', key: true },
    after: [
      { speaker: VIKRAM, text: 'New order, Prahari. Every club member must install my "Cyber Cell Safety" app tonight. Link: vr-helpdesk.site/app. Don\'t tell your teachers.' },
      { speaker: 'arjun', text: 'A safety app that wants to read your SMS, your contacts and record your screen? From vr-helpdesk.site? We just did a permission audit. This is a spy app.' },
    ],
  },
  c20: {
    clue: { title: 'The fake hotspot', text: 'A free Wi-Fi called "CyberCell_Free" appeared outside the school gate.' },
    after: [
      { speaker: 'deshmukh', text: 'That "CyberCell_Free" Wi-Fi outside the gate? A real cyber cell does not hand out free Wi-Fi to children. It was set up to catch our passwords.' },
    ],
  },
  c21: {
    after: [
      { speaker: 'rohan', text: 'Even the "Join the Junior Cyber Police" page that the inspector shared had a countdown timer and a hidden ₹99 fee. Same dark tricks.' },
    ],
  },
  c22: {
    clue: { title: 'Aadhaar request', text: '"Inspector Vikram" asked Ms. Lakshmi for every student\'s Aadhaar number for a "scholarship". His caller ID ended in 4417.', key: true },
    after: [
      { speaker: 'lakshmi', text: 'The inspector called me. He wanted every student\'s Aadhaar number for a "police scholarship". I said I would call the police station back first.' },
      { speaker: 'lakshmi', text: 'Then I looked at my phone. His number ended in 4417.' },
    ],
  },
  c23: {
    clue: { title: 'The "digital arrest"', text: 'Vikram video-called you, said you were under "digital arrest" and must not tell anyone. Real police never do this. You told your parents.', key: true },
    after: [
      { speaker: VIKRAM, text: 'Prahari. You have been interfering with a police operation. You are now under DIGITAL ARREST. Stay on this video call. Tell no one. Not your parents. Not your teachers.' },
      { speaker: 'rohan', text: 'There is no such thing as a "digital arrest". Real police never keep you on a video call or tell you to hide things from your parents. We\'re telling them. All of us. Together.' },
      { speaker: 'maa', text: 'I heard everything. I have already called 1930. Tomorrow is Annual Day. Let\'s finish this.' },
    ],
  },
};

export interface Suspect { id: string; name: string; hint: string; culprit?: boolean }

/** Who is Chhalia? Asked at the end of chapter 24. */
export const SUSPECTS: Suspect[] = [
  { id: 'vicky', name: 'Vicky_Pro, the gaming stranger', hint: 'Close! But Vicky_Pro was only one of his disguises. Who else signs off with "Kindly do the needful 🙏"?' },
  { id: 'kabir', name: 'The "new account" pretending to be Kabir', hint: 'That account copied Kabir, but the real Kabir helped you find clues. Look at the 4417 number and the 2:47 AM times.' },
  { id: 'vikram', name: 'Inspector Vikram Rathore', hint: '', culprit: true },
  { id: 'nobody', name: 'Nobody. Chhalia is just a trick, not a person.', hint: 'The tricks are real, but this time a real person sent them. Check the Case Board: the same sign-off, number and "vr-" websites keep coming back.' },
];

export const REVEAL: DialogueLine[] = [
  { speaker: 'meera', text: 'Inspector Vikram. Say it with me: "Kindly do the needful 🙏". 2:47 AM. Numbers ending in 4417. vr-helpdesk, vr-login, vr-pay. Vicky_Pro. vikr.help.' },
  { speaker: 'principal', text: 'And I let him record my voice on speaker phone. He used it to make the deepfake.' },
  { speaker: 'inspector', text: 'Cyber Cell here. Your 1930 complaint reached my desk last night. There is no Inspector Vikram Rathore. "Vikram" was a fake name used by a man running a scam call centre.' },
  { speaker: 'inspector', text: 'He was arrested an hour ago, with the SIM cards ending in 4417. Your Case Board was in the complaint. Every single clue.' },
  { speaker: 'meera', text: 'Remember how he did it: he pretended to be the one person you would trust most, a police officer helping you. Then he asked for secrets, apps, ID numbers and silence.' },
  { speaker: 'meera', text: 'Real police never ask a child to keep secrets from parents, install an app, share ID numbers, pay money, or stay on a video call. Never.' },
  { speaker: 'principal', text: 'Today you are a full Cyber Prahari of Shri Ram Vidyalaya. The town is safer because you paused, checked, and told someone.' },
];
