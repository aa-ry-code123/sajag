// The player's phone. Messages arrive as the story moves on. Scam tests come at night, alone,
// because that is when real scammers strike: the player has to decide with no teacher in the room.
import type { Skill } from '../types';

export interface PhoneThreadDef { name: string; subtitle?: string; color?: string; unknown?: boolean }

export const PHONE_THREADS: Record<string, PhoneThreadDef> = {
  maa: { name: 'Maa', subtitle: 'Family', color: '#c2185b' },
  papa: { name: 'Papa', subtitle: 'Family', color: '#2f6f8f' },
  didi: { name: 'Priya Didi', subtitle: 'Family', color: '#7e57c2' },
  dadaji: { name: 'Dadaji', subtitle: 'Family', color: '#8d6e63' },
  class7b: { name: 'Class 7 B 📚', subtitle: 'Kabir, Ananya, Rohan, Zoya +36', color: '#1f6f4a' },
  sms_sim: { name: 'VM-SIMKYC', subtitle: 'SMS', unknown: true, color: '#6d6d6d' },
  lottery: { name: '+92 3XX XXX 1180', subtitle: 'WhatsApp', unknown: true, color: '#6d6d6d' },
  riya: { name: '+91 77XXX X0912', subtitle: 'Instagram DM · "riya_13_newgirl"', unknown: true, color: '#6d6d6d' },
  insta: { name: 'lnstagram Support', subtitle: 'Email', unknown: true, color: '#6d6d6d' },
  vicky: { name: 'Vicky_Pro', subtitle: 'In-game chat', unknown: true, color: '#6d6d6d' },
  papa_voice: { name: '+91 98XXX X4417', subtitle: 'Voice note', unknown: true, color: '#6d6d6d' },
  scholarship: { name: 'VK-PMSCHL', subtitle: 'SMS', unknown: true, color: '#6d6d6d' },
  chhalia: { name: '+91 98XXX X4417', subtitle: 'Unknown number', unknown: true, color: '#7a1f3d' },
  vikram: { name: 'Insp. Vikram (Cyber Cell)', subtitle: 'Saved by the principal', color: '#2b4c7e' },
};

export interface PhoneChoice { id: string; label: string; good: boolean; feedback: string }

export interface PhoneScript {
  id: string;
  thread: string;
  /** Delivered once this chapter is completed ('start' = from the first day). */
  after: string;
  /** Night messages wait until 9 PM or until the player sleeps. */
  night?: boolean;
  text: string;
  skill?: Skill;
  choices?: PhoneChoice[];
}

const report = (feedback: string): PhoneChoice => ({ id: 'report', label: 'Block & report', good: true, feedback });
const tell = (feedback: string): PhoneChoice => ({ id: 'tell', label: 'Show Maa or Papa', good: true, feedback });

export const PHONE_SCRIPTS: PhoneScript[] = [
  // ---- Day 1 ----
  { id: 'p_maa1', thread: 'maa', after: 'start', text: 'Tiffin is in your bag 🍱. Aloo paratha. Best of luck on the first day, beta! ❤️' },
  { id: 'p_class1', thread: 'class7b', after: 'start', text: 'Kabir: Welcome to 7 B new kid 😎 Divyesh Sir gives surprise tests on Mondays. You have been warned.' },
  { id: 'p_sim', thread: 'sms_sim', after: 'start', night: true, skill: 'phishing',
    text: 'Dear user, your SIM will be BLOCKED in 24 hrs due to incomplete KYC. Update now: bit.ly/sim-kyc-24. Kindly do the needful.',
    choices: [
      report('Correct. Phone companies don\'t send KYC links from short URLs. And that sign-off again: "Kindly do the needful".'),
      { id: 'click', label: 'Open the link', good: false, feedback: 'The link leads to a fake form that steals your number and OTPs. Never open KYC links in SMS.' },
      tell('Good choice. Maa confirms it\'s fake. Asking a grown-up is always allowed.'),
    ] },
  // ---- after chapter 1 ----
  { id: 'p_class2', thread: 'class7b', after: 'c01', night: true, skill: 'phishing',
    text: 'Kabir: GUYS 10,000 FREE DIAMONDS 💎💎 just login with your game ID + password: ff-diamonds-free.club',
    choices: [
      { id: 'warn', label: 'Warn the group: it\'s a scam', good: true, feedback: 'You protected 40 classmates. Real games never ask for your password on another site.' },
      { id: 'click', label: 'Try it, free diamonds!', good: false, feedback: 'Your game account gets stolen within minutes. Free diamonds are the oldest trick.' },
      { id: 'ignore', label: 'Ignore it', good: true, feedback: 'Safe for you. Warning the group would protect your friends too.' },
    ] },
  // ---- after chapter 2 ----
  { id: 'p_lottery', thread: 'lottery', after: 'c02', night: true, skill: 'fraud',
    text: 'CONGRATULATIONS!! Your number won ₹25,00,000 in KBC Lucky Draw 2026. Pay ₹4,999 processing fee to claim. Contact Mr. Rana on WhatsApp only.',
    choices: [
      report('Yes. You can\'t win a draw you never entered, and real prizes never ask for a fee.'),
      { id: 'reply', label: 'Reply "How do I claim?"', good: false, feedback: 'Replying tells them your number is active. Expect many more scam messages.' },
      tell('Papa laughs: "KBC? You haven\'t even watched it!" Good call.'),
    ] },
  // ---- after chapter 3 ----
  { id: 'p_maa2', thread: 'maa', after: 'c03', night: true, skill: 'phishing',
    text: 'Beta, I got this: "Nagar Bank: KYC expired. Update at ngrbank-kyc.in within 1 hour or account will be frozen." I work there and even I got scared. Is it real?',
    choices: [
      { id: 'fake', label: 'It\'s fake, Maa. Don\'t click', good: true, feedback: 'Maa: "Of course! Wrong website, scary deadline. Thank you, my little Prahari."' },
      { id: 'real', label: 'Maybe click and check?', good: false, feedback: 'The site would ask for her login and OTP. A deadline plus a link is always a warning sign.' },
    ] },
  // ---- after chapter 5 ----
  { id: 'p_riya', thread: 'riya', after: 'c05', night: true, skill: 'privacy',
    text: 'hiii 😊 I\'m Riya, 13, just moved to your city!! u look so cool in ur school pic. which school? send a selfie na, let\'s be besties 💕',
    choices: [
      { id: 'block', label: 'Don\'t reply, block, tell a parent', good: true, feedback: 'Right. You don\'t know who is really behind this profile. Strangers who rush to get photos and your school are a red flag.' },
      { id: 'selfie', label: 'Send a selfie', good: false, feedback: 'Photos can be misused, and now they know your face and school.' },
      { id: 'school', label: 'Tell her your school name', good: false, feedback: 'Your school tells a stranger where to find you every day.' },
    ] },
  // ---- after chapter 7 ----
  { id: 'p_insta', thread: 'insta', after: 'c07', night: true, skill: 'phishing',
    text: 'Your account has been reported for copyright violation and will be DELETED in 12 hours. Appeal here: lnstagram-help-center.com/appeal',
    choices: [
      report('Spotted it: "lnstagram" starts with a small L, not an I. Check warnings inside the real app only.'),
      { id: 'appeal', label: 'Appeal on the link', good: false, feedback: 'The "appeal" page steals your password. Look-alike spelling is the trick.' },
    ] },
  // ---- after chapter 9 ----
  { id: 'p_didi', thread: 'didi', after: 'c09', night: true, skill: 'passwords',
    text: 'Hey, an OTP just came on YOUR phone for my account, I used your number by mistake 🙈 send it fast pls, I\'m in a hurry',
    choices: [
      { id: 'ask', label: 'Walk to Didi\'s room and ask her', good: true, feedback: 'Didi is right there. She says: "I never sent that!" Her account was being hacked. Asking in person saved it.' },
      { id: 'send', label: 'Send the OTP', good: false, feedback: 'It wasn\'t Didi. Someone had her password and needed your OTP. Never share an OTP in a message, even with family.' },
    ] },
  // ---- after chapter 12 ----
  { id: 'p_dadaji', thread: 'dadaji', after: 'c12', night: true, skill: 'misinformation',
    text: '🙏 BREAKING NEWS 🙏 Drinking hot water with lemon at 3 AM kills all viruses. WHO confirmed. Forward to 10 groups to save lives!!',
    choices: [
      { id: 'kind', label: 'Gently tell Dadaji it\'s not true', good: true, feedback: 'Dadaji: "You are right. No source, just big words. I will not forward it."' },
      { id: 'forward', label: 'Forward it to Class 7 B', good: false, feedback: 'Now 40 families believe it. Check before you forward.' },
    ] },
  // ---- after chapter 14 ----
  { id: 'p_vicky', thread: 'vicky', after: 'c14', night: true, skill: 'social_engineering',
    text: 'bro ur so good at this game 🔥 i\'m actually a police officer lol. send ur home address, i\'ll courier u a free skin card. don\'t tell ur parents, it\'s a surprise 😉',
    choices: [
      { id: 'block', label: 'Block, report and tell a parent', good: true, feedback: '"Don\'t tell your parents" is the loudest alarm there is. Vicky_Pro is now on your Case Board.' },
      { id: 'address', label: 'Send the address', good: false, feedback: 'A stranger now knows where you live. Tell a parent right now.' },
    ] },
  // ---- after chapter 17 ----
  { id: 'p_voice', thread: 'papa_voice', after: 'c17', night: true, skill: 'ai',
    text: '🎙️ Voice note (0:12): "Beta, it\'s Papa. I\'m in trouble, my phone broke. Send ₹10,000 to this UPI quickly and don\'t tell Maa, she will worry."',
    choices: [
      { id: 'call', label: 'Call Papa on his saved number', good: true, feedback: 'Papa answers from the living room, watching cricket. The voice was a clone. The number ended in 4417.' },
      { id: 'pay', label: 'Send the money', good: false, feedback: 'Voices can be cloned from a few seconds of video. Always call back on the number you already have.' },
    ] },
  // ---- after chapter 19 ----
  { id: 'p_vikram_app', thread: 'vikram', after: 'c19', night: true, skill: 'malware',
    text: 'Prahari, URGENT. Install "Cyber Cell Safety" tonight: vr-helpdesk.site/app. Do not tell your teachers or parents, the operation is secret. Kindly do the needful 🙏',
    choices: [
      { id: 'refuse', label: 'Don\'t install. Tell Maa and Papa', good: true, feedback: 'Real police never ask children for secrecy. The address is vr-helpdesk.site, the same as Kabir\'s spy mod.' },
      { id: 'install', label: 'Install it, he\'s police', good: false, feedback: 'The app asks for your SMS and screen. That is a spy app. Uninstall it and tell your parents now.' },
    ] },
  // ---- after chapter 22 ----
  { id: 'p_scholar', thread: 'scholarship', after: 'c22', night: true, skill: 'fraud',
    text: 'PM Scholarship 2026: ₹50,000 for every Class 7 student! Pay ₹199 registration at pm-scholar-yojana.in before midnight.',
    choices: [
      report('Real scholarships are on official .gov.in portals and never charge a fee to apply.'),
      { id: 'pay', label: 'Pay ₹199', good: false, feedback: 'The ₹199 and your card details are gone. "Before midnight" was the pressure.' },
    ] },
];

/** Story messages from Chhalia and "Inspector Vikram" (see saga.ts) are turned into phone messages too. */
export const SAGA_THREADS: Record<string, string> = { 'Chhalia (unknown number)': 'chhalia', 'Inspector Vikram (phone)': 'vikram' };
