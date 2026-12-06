import type { L10n, Skill } from './types';

export interface SkillMeta {
  name: L10n;
  short: string;
  color: string;
  /** Advice shown to parents when this skill is a gap. */
  parentTip: string;
  /** Replay this chapter when the skill is weak. */
  practiceChapter: string;
}

export const SKILL_META: Record<Skill, SkillMeta> = {
  phishing: {
    name: { en: 'Phishing', hi: 'फ़िशिंग', bn: 'ফিশিং', mr: 'फिशिंग', te: 'ఫిషింగ్', ta: 'ஃபிஷிங்' },
    short: 'Spotting fake emails, SMS and links',
    color: '#ff8a3d',
    parentTip:
      'Look at a real promotional SMS together and ask: who sent it, what does it want me to do, and what happens if I wait a day?',
    practiceChapter: 'c02',
  },
  passwords: {
    name: { en: 'Passwords', hi: 'पासवर्ड', bn: 'পাসওয়ার্ড', mr: 'पासवर्ड', te: 'పాస్‌వర్డ్‌లు', ta: 'கடவுச்சொற்கள்' },
    short: 'Strong passphrases, OTPs and 2-step login',
    color: '#ffd23d',
    parentTip:
      'Make a family rule: OTPs and passwords are never shared, not even with family members on the phone. Set up a password manager together.',
    practiceChapter: 'c04',
  },
  privacy: {
    name: { en: 'Privacy', hi: 'निजता', bn: 'গোপনীয়তা', mr: 'गोपनीयता', te: 'గోప్యత', ta: 'தனியுரிமை' },
    short: 'Protecting personal information and settings',
    color: '#3dd6ff',
    parentTip:
      'Review the privacy settings of one app your child uses each week. Let them explain each setting to you.',
    practiceChapter: 'c07',
  },
  social_engineering: {
    name: { en: 'Social engineering', hi: 'सोशल इंजीनियरिंग', bn: 'সোশ্যাল ইঞ্জিনিয়ারিং', mr: 'सोशल इंजिनिअरिंग', te: 'సోషల్ ఇంజనీరింగ్', ta: 'சமூகப் பொறியியல்' },
    short: 'Resisting pressure, fake identities and tricks',
    color: '#c06bff',
    parentTip:
      'Agree on a family code word to verify urgent calls or messages that claim to be from a relative.',
    practiceChapter: 'c10',
  },
  cyberbullying: {
    name: { en: 'Cyberbullying', hi: 'साइबर बुलिंग', bn: 'সাইবার বুলিং', mr: 'सायबर बुलिंग', te: 'సైబర్ బెదిరింపు', ta: 'இணையக் கொடுமைப்படுத்தல்' },
    short: 'Responding to and reporting online harm',
    color: '#ff5d8f',
    parentTip:
      'Tell your child clearly that they will never lose their phone for reporting something upsetting. Practise Stop, Save, Block, Tell.',
    practiceChapter: 'c08',
  },
  misinformation: {
    name: { en: 'Misinformation', hi: 'भ्रामक जानकारी', bn: 'ভুল তথ্য', mr: 'चुकीची माहिती', te: 'తప్పుడు సమాచారం', ta: 'தவறான தகவல்' },
    short: 'Checking sources before believing or forwarding',
    color: '#7bdc5b',
    parentTip:
      'Before forwarding anything in the family group, pause and check it together on a fact-checking site.',
    practiceChapter: 'c12',
  },
  footprint: {
    name: { en: 'Digital footprint', hi: 'डिजिटल पदचिह्न', bn: 'ডিজিটাল পদচিহ্ন', mr: 'डिजिटल ठसा', te: 'డిజిటల్ పాదముద్ర', ta: 'டிஜிட்டல் தடம்' },
    short: 'Thinking before posting; what stays online',
    color: '#5b8cff',
    parentTip: 'Search your own names together and talk about what a stranger could learn.',
    practiceChapter: 'c09',
  },
  fraud: {
    name: { en: 'Online fraud', hi: 'ऑनलाइन धोखाधड़ी', bn: 'অনলাইন প্রতারণা', mr: 'ऑनलाइन फसवणूक', te: 'ఆన్‌లైన్ మోసం', ta: 'இணைய மோசடி' },
    short: 'UPI, shopping, lottery and job scams',
    color: '#ff4d4d',
    parentTip:
      'Explain that you never need to enter a UPI PIN to receive money. Show them where to report fraud (cybercrime.gov.in, helpline 1930).',
    practiceChapter: 'c15',
  },
  malware: {
    name: { en: 'Unsafe downloads', hi: 'असुरक्षित डाउनलोड', bn: 'অনিরাপদ ডাউনলোড', mr: 'असुरक्षित डाउनलोड', te: 'అసురక్షిత డౌన్‌లోడ్‌లు', ta: 'பாதுகாப்பற்ற பதிவிறக்கங்கள்' },
    short: 'Apps, mods, cracks and permissions',
    color: '#ffa94d',
    parentTip: 'Install apps only from official stores, and review app permissions with your child.',
    practiceChapter: 'c06',
  },
  ai: {
    name: { en: 'Responsible AI', hi: 'ज़िम्मेदार एआई', bn: 'দায়িত্বশীল এআই', mr: 'जबाबदार एआय', te: 'బాధ్యతాయుత AI', ta: 'பொறுப்பான AI' },
    short: 'Using AI honestly; spotting deepfakes',
    color: '#45e0c0',
    parentTip:
      'Use an AI assistant together and check one of its answers against a textbook. Talk about when using AI for homework is fair.',
    practiceChapter: 'c18',
  },
  wellbeing: {
    name: { en: 'Digital well-being', hi: 'डिजिटल कल्याण', bn: 'ডিজিটাল সুস্থতা', mr: 'डिजिटल आरोग्य', te: 'డిజిటల్ శ్రేయస్సు', ta: 'டிஜிட்டல் நல்வாழ்வு' },
    short: 'Healthy screen habits, sleep and balance',
    color: '#9bd36a',
    parentTip:
      'Agree on a screen-free hour before bed for the whole family, with phones charging outside bedrooms.',
    practiceChapter: 'c13',
  },
};
