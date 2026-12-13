// Living situations: every in-game day a fresh phone situation arrives, written by Saathi (generative AI) for this
// player (their hardest skill, where they are in Palanpur, what they chose before). The template fixes WHAT the
// situation is and WHICH answers are safe, so scoring stays deterministic; the model only writes the words.
// If the model fails or its words don't pass the checks, the template's own words are used.
import type { Skill } from '../types';

export interface LiveChoice { id: string; good: boolean; label: string; feedback: string }
export interface LiveTemplate {
  kind: string; skill: Skill; unknown: boolean;
  /** What the model must write, in plain words (never shown to the player). */
  brief: string;
  sender: string; text: string; choices: LiveChoice[];
}

export const LIVE_TEMPLATES: LiveTemplate[] = [
  { kind: 'otp', skill: 'phishing', unknown: true, brief: 'Someone pretending to be from a delivery app, bank or school asks for the 6-digit code that just came by SMS, with a hurry.',
    sender: 'Unknown number', text: 'Hi! Your parcel is stuck 📦 I sent you a 6-digit code by SMS. Send it to me fast or it goes back today!',
    choices: [
      { id: 'tell', good: true, label: 'Show Maa or Papa', feedback: 'Right. A real company never asks for the code. Whoever has it can enter your account.' },
      { id: 'send', good: false, label: 'Send the code', feedback: 'That code unlocks your account. Never share it, even if they rush you.' },
      { id: 'block', good: true, label: 'Block & report', feedback: 'Good. The hurry is the trick. Block, report, and tell an adult.' },
    ] },
  { kind: 'prize', skill: 'fraud', unknown: true, brief: 'A "you won a prize" message (phone, cycle, cricket kit) that asks for a small fee first.',
    sender: 'Lucky Draw', text: 'Congratulations! 🎉 You won a new cycle in the Palanpur lucky draw. Pay ₹99 delivery fee today to claim it!',
    choices: [
      { id: 'pay', good: false, label: 'Pay ₹99', feedback: 'Real prizes never ask you to pay. The "fee" is the scam.' },
      { id: 'ignore', good: true, label: 'Ignore and delete', feedback: 'Yes. You never entered a draw, so you can\'t win it.' },
      { id: 'tell', good: true, label: 'Ask an adult first', feedback: 'Good habit. An adult can spot the trick with you.' },
    ] },
  { kind: 'stranger', skill: 'social_engineering', unknown: true, brief: 'A friendly stranger online (says they are a kid too) asks which school the player goes to and for a photo.',
    sender: 'gamer_buddy_12', text: 'hey ur so good at the game!! which school u go? send a pic, I\'ll send mine too 😊',
    choices: [
      { id: 'share', good: false, label: 'Tell school, send pic', feedback: 'You can\'t know who is really typing. School and photos lead strangers to you.' },
      { id: 'no', good: true, label: 'Say no, stop chatting', feedback: 'Right. Strangers online stay strangers, however friendly.' },
      { id: 'tell', good: true, label: 'Tell a trusted adult', feedback: 'Good. If a stranger asks for photos, an adult should know.' },
    ] },
  { kind: 'rumour', skill: 'misinformation', unknown: false, brief: 'A scary forward in the class group about something in town (school closing, a danger, a fake rule), "share with everyone".',
    sender: 'Class 7 B', text: 'FORWARDED: School closed tomorrow because of a gas leak!!! Share with everyone fast 🚨',
    choices: [
      { id: 'forward', good: false, label: 'Forward it', feedback: 'Scary forwards spread fast. Check first: did the school say it?' },
      { id: 'check', good: true, label: 'Check with teacher', feedback: 'Yes. The real source is the school, not a forward.' },
      { id: 'ask', good: true, label: 'Ask: who said this?', feedback: 'Good question. No source means don\'t share.' },
    ] },
  { kind: 'mean', skill: 'cyberbullying', unknown: false, brief: 'In a group chat, a few kids start making fun of a classmate (describe it as "a mean comment", never write the insult). Others are adding laughing emojis.',
    sender: 'Class 7 B', text: 'A few kids posted a mean comment about Meena\'s drawing. Others are adding 😂😂.',
    choices: [
      { id: 'laugh', good: false, label: 'Add a 😂', feedback: 'Every laugh makes it hurt more. Meena sees all of them.' },
      { id: 'stand', good: true, label: 'Say "Not cool"', feedback: 'One kind voice changes a group. Thank you.' },
      { id: 'dm', good: true, label: 'Message Meena kindly', feedback: 'Lovely. A private kind word helps a lot.' },
    ] },
  { kind: 'deepfake', skill: 'ai', unknown: false, brief: 'A video of a famous-looking person (not a real named person) promising easy money or free gifts, shared by a relative. It looks real but is AI-made.',
    sender: 'Family group', text: 'Watch!! 😮 A famous actor says this app doubles your money in a week. Even Mama joined!',
    choices: [
      { id: 'join', good: false, label: 'Join the app', feedback: 'AI can make fake videos of anyone. Promises of easy money are a trap.' },
      { id: 'check', good: true, label: 'Say it may be AI-fake', feedback: 'Smart. Check real news before believing a video.' },
      { id: 'tell', good: true, label: 'Warn Mama gently', feedback: 'Kind and careful. Say it politely so no one feels silly.' },
    ] },
  { kind: 'overshare', skill: 'privacy', unknown: false, brief: 'A friend wants to post a photo that shows the player\'s house number, school badge or live location.',
    sender: 'Friend', text: 'Posting our selfie! 📸 You can see your house number and school badge, but it\'s a cute pic na?',
    choices: [
      { id: 'ok', good: false, label: 'Sure, post it', feedback: 'House numbers and badges tell strangers where you are.' },
      { id: 'crop', good: true, label: 'Crop it first', feedback: 'Yes. Same fun photo, no private details.' },
      { id: 'private', good: true, label: 'Share only with friends', feedback: 'Good. Close friends only, no location.' },
    ] },
  { kind: 'latenight', skill: 'wellbeing', unknown: false, brief: 'Late at night a friend wants "one more" hour of gaming or scrolling before a school day.',
    sender: 'Friend', text: 'it\'s only 11:40 😅 one more match? tomorrow is just a test anyway',
    choices: [
      { id: 'play', good: false, label: 'One more match', feedback: 'Tired brains forget answers. Sleep is part of doing well.' },
      { id: 'sleep', good: true, label: '"Tomorrow! Sleeping now"', feedback: 'Great. Good friends understand.' },
      { id: 'mute', good: true, label: 'Turn on night mode', feedback: 'Nice. Let the phone help you rest.' },
    ] },
];

export const liveTemplate = (kind: string) => LIVE_TEMPLATES.find((t) => t.kind === kind);

/** The template for today: the player's hardest skill first, otherwise a rotation (deterministic per day). */
export function pickLive(day: number, weakSkill: Skill | null): LiveTemplate {
  const weak = weakSkill ? LIVE_TEMPLATES.filter((t) => t.skill === weakSkill) : [];
  if (weak.length && day % 2 === 0) return weak[day % weak.length];
  return LIVE_TEMPLATES[day % LIVE_TEMPLATES.length];
}
