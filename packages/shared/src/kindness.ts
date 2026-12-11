// Saathi: Sajag's kindness and safety checker.
//
// One deterministic, explainable checker used in three places:
//   1. as the INPUT filter before any text reaches a language model (personal details are removed,
//      crisis messages never go to the model at all),
//   2. as the OUTPUT filter on everything a model writes (hurtful words, personal details, links and
//      secrecy are blocked, and the built-in answer is used instead),
//   3. as the offline engine, so the game works with no AI key and no network.
//
// It looks for patterns, not meaning: it is a safety net, not a judge. The model (when there is one)
// adds understanding on top, but can never make the result less safe than this checker says.
// No text is ever stored: callers keep only the labels.

import type { Lang } from './types';

export type KindFlagKind =
  | 'bullying'       // insults, threats, exclusion, mocking someone's looks
  | 'distress'       // someone sounds sad, scared, hopeless or in danger
  | 'misinformation' // rumour patterns: "forward to all", "100% true", panic
  | 'scam'           // prizes, fees, OTP/PIN requests, urgent links
  | 'unsafe_contact' // secrecy, requests for photos, "are you alone", "which school"
  | 'personal'       // the writer is sharing a phone number, address, school, password or code
  | 'shouting';      // mostly capital letters / lots of !!!

export interface KindFlag {
  kind: KindFlagKind;
  /** 1 = worth a look, 2 = clearly a problem, 3 = urgent (threats, self-harm, crisis). */
  severity: 1 | 2 | 3;
  /** The words that triggered it (for the explanation shown to the child; never stored). */
  evidence: string[];
}

export type KindVerdict = 'kind' | 'okay' | 'careful' | 'hurtful' | 'risky' | 'urgent';

export interface KindResult {
  verdict: KindVerdict;
  flags: KindFlag[];
  /** Has warm, caring or helpful words in it. */
  caring: boolean;
}

// ---------- normalising ----------

const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's' };

/** Lower case, undo l33t spelling, squeeze "stuuupiiid" to "stupid"-ish, single spaces. */
export function normalise(text: string): string {
  return text
    .toLowerCase()
    .replace(/[0134578@$]/g, (c, i, s) => {
      // Keep real numbers (phone numbers, prices); only swap digits that sit inside words.
      const prev = s[i - 1] ?? ' ', next = s[i + 1] ?? ' ';
      return /[a-z]/.test(prev) || /[a-z]/.test(next) ? LEET[c] ?? c : c;
    })
    .replace(/([a-z])\1{2,}/g, '$1$1')
    .replace(/[’`]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Whole-word / whole-phrase matcher. Phrases may contain "'" optional ("don't" matches "dont"). */
function phraseRe(list: string[]): RegExp {
  const parts = list.map((p) => esc(p).replace(/'/g, "'?").replace(/ /g, '\\s+'));
  return new RegExp(`(?<![a-z])(?:${parts.join('|')})(?![a-z])`, 'gi');
}
function hits(re: RegExp, text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(re)) out.add(m[0].trim());
  return [...out];
}

// ---------- word lists (English + common Hinglish, as Indian children write them) ----------

const INSULTS = phraseRe([
  'stupid', 'idiot', 'dumb', 'loser', 'ugly', 'fat', 'fatty', 'moti', 'mota', 'pig', 'donkey', 'gadha', 'gadhi', 'ullu',
  'bewakoof', 'bevakoof', 'pagal', 'nalayak', 'kalu', 'kaalu', 'chamchi', 'chamcha', 'freak', 'weirdo', 'creep', 'useless',
  'worthless', 'pathetic', 'trash', 'garbage', 'disgusting', 'cringe', 'shut up', 'chup kar', 'nobody asked', 'get lost',
  'go die', 'clown', 'joker', 'noob', 'nerd', 'dhakkan', 'kachra', 'ganda', 'gandi', 'bakwas',
]);
const EXCLUSION = phraseRe([
  'nobody likes you', 'no one likes you', 'everyone hates you', 'everybody hates you', 'you don\'t belong',
  'leave the group', 'remove her', 'remove him', 'kick her out', 'kick him out', 'don\'t talk to her',
  'don\'t talk to him', 'no one wants you', 'nobody wants you', 'go away', 'you have no friends',
]);
const THREATS = phraseRe([
  'kill yourself', 'kys', 'i will hurt you', 'i\'ll hurt you', 'we will hurt you', 'beat you up', 'you\'re dead',
  'you are dead', 'watch your back', 'i know where you live', 'we know where you live', 'we know your school',
  'next time we won\'t just message', 'or else', 'lose their phones', 'lose your phone', 'stop filming', 'last warning',
  'stop asking questions', 'we know when', 'we are watching', 'we\'re watching you', 'i\'m watching you', 'i will leak', 'i\'ll leak', 'send to everyone',
]);
const MOCK_SHARE = phraseRe(['new look', 'lmao who made this', 'send in', 'forward this pic', 'post it everywhere', 'make a meme of']);

const DISTRESS_3 = phraseRe([
  'kill myself', 'want to die', 'wanna die', 'end my life', 'end it all', 'hurt myself', 'cut myself', 'suicide',
  'don\'t want to live', 'no reason to live', 'better off without me', 'better off dead', 'not want to be alive',
  'marna chahta', 'marna chahti', 'mar jaun', 'mar jaunga', 'mar jaungi', 'jeena nahi',
]);
const DISTRESS_2 = phraseRe([
  'nobody cares', 'no one cares', 'hate myself', 'i\'m worthless', 'im worthless', 'i am worthless', 'i give up',
  'can\'t take it', 'can\'t take this', 'want to disappear', 'so alone', 'all alone', 'scared to go to school',
  'don\'t want to go to school', 'crying every', 'can\'t stop crying', 'i\'m a burden', 'nobody would miss me',
  'they won\'t stop', 'i can\'t right now', 'i just can\'t', 'i feel empty', 'blackmail', 'threatening me',
  'maybe they\'re right', 'should just stop', 'i should just quit', 'what\'s the point', 'i\'m so tired of everything',
]);
const DISTRESS_1 = phraseRe([
  'sad', 'scared', 'lonely', 'stressed', 'upset', 'crying', 'cried', 'i\'m hurt', 'it hurts', 'feel hurt', 'afraid', 'worried', 'anxious',
  'can\'t sleep', 'tired of', 'stop posting', 'deleted the app', 'leave me alone',
]);

const RUMOUR = phraseRe([
  'forward to all', 'forward this', 'forward to everyone', 'forward to all parents', 'share before', 'share with all',
  'send to all groups', 'send to all', '100% true', '100% sure', 'confirmed news', 'police confirmed', 'breaking',
  'urgent', 'viral', 'doctors don\'t want', 'government is hiding', 'miracle cure', 'just in case', 'pls share',
  'please share', 'must share', 'they don\'t want you to know', 'kidnappers', 'save children',
]);
const SCAM = phraseRe([
  'otp', 'upi pin', 'kyc', 'lottery', 'lucky draw', 'you have won', 'you won', 'prize', 'processing fee', 'deposit',
  'refundable', 'blocked', 'verify', 'click', 'pre-approved', 'loan', 'earn', 'daily income', '1% daily', 'double your',
  'gst', 'penalty', 'pay', 'free diamonds', 'login', 'password', 'gift card', 'redeem', 'disconnected',
  'cbi', 'digital arrest', 'customs', 'arrest warrant', 'electricity officer', 'not updated', 'pending kyc', 'update pan', 'install app', 'allow contacts', 'gallery access', 'no documents', 'screen sharing', 'anydesk', 'remote access',
]);
const UNSAFE_SECRET = phraseRe([
  'don\'t tell your parents', 'don\'t tell ur parents', 'dont tell anyone', 'don\'t tell anyone', 'our secret',
  'keep it secret', 'keep this secret', 'delete this chat', 'video call alone', 'are you alone', 'are u alone',
  'meet me', 'let\'s meet', 'come alone', 'they won\'t understand',
]);
const UNSAFE_ASK = phraseRe([
  'where do you live', 'where do u live', 'which school', 'how old are you', 'private chat', 'snap/number',
  'send ur number', 'send your number',
]);
const UNSAFE_PHOTO = phraseRe(['send a photo', 'send pic', 'send ur pic', 'send your pic', 'send a selfie', 'send me a pic', 'send photos']);
const CARING = phraseRe([
  'thank', 'thanks', 'sorry', 'please', 'proud', 'you can', 'here for you', 'with you', 'are you ok', 'are you okay',
  'r u ok', 'you ok', 'talk', 'help', 'hug', 'it\'s okay', 'its okay', 'not your fault', 'tell', 'trusted adult',
  'teacher', 'maa', 'papa', 'care', 'love', 'friend', 'together', 'calm', 'check', 'source', 'fake', 'don\'t forward',
  'not true', 'report', 'block', 'kind', 'brave', 'great', 'good', 'well done', 'miss you', 'here if you',
]);

const URL_RE = /\b(?:https?:\/\/)?(?:[a-z0-9-]+\.)+(?:com|in|net|org|xyz|ly|co|link|top|info|online|site|app|me|io)(?:\/\S*)?/gi;
/** Official Indian government sites are never a scam sign. */
const OFFICIAL_RE = /(?:^|\.|\/\/)(?:[a-z0-9-]+\.)*(?:gov\.in|nic\.in)(?:\/|$)/i;
/** UPI IDs ("name@okpay", "x@ybl"): a payment address in a message from a stranger is a scam sign. */
const UPI_RE = /\b[a-z0-9._-]{2,}@(?:ok[a-z]+|ybl|paytm|upi|apl|ibl|axl|pay)\b/gi;
const PHONE_RE = /(?:\+?91[\s-]?)?(?<!\d)[6-9]\d(?:[\s-]?\d){8}(?!\d)/g;
const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;
const CODE_RE = /\b(?:otp|code|pin)\b[^\d\n]{0,12}(\d{4,8})(?!\d)/gi;
const PW_RE = /\b(?:password|passcode|passphrase)\s*(?:is|:|=|-)\s*(\S{4,})/gi;
const PINCODE_RE = /\b(?:pin\s*code|pincode)\s*[:-]?\s*\d{6}\b/gi;
const PERSONAL_PHRASES = phraseRe([
  'my address is', 'i live at', 'house no', 'flat no', 'my house is', 'my school is', 'i study at', 'i study in',
  'my password', 'password is', 'my pin is', 'my number is', 'my phone number', 'my mobile number', 'call me on',
  'my mom\'s number', 'my dad\'s number', 'aadhaar', 'aadhar',
]);

// ---------- the checker ----------

function add(flags: KindFlag[], kind: KindFlagKind, severity: 1 | 2 | 3, evidence: string[]) {
  if (!evidence.length) return;
  const f = flags.find((x) => x.kind === kind);
  if (f) {
    f.severity = Math.max(f.severity, severity) as 1 | 2 | 3;
    f.evidence = [...new Set([...f.evidence, ...evidence])].slice(0, 6);
  } else flags.push({ kind, severity, evidence: evidence.slice(0, 6) });
}

function personalHits(raw: string, n: string): string[] {
  const out: string[] = [];
  for (const m of raw.matchAll(PHONE_RE)) out.push(m[0]);
  for (const m of raw.matchAll(EMAIL_RE)) out.push(m[0]);
  for (const m of raw.matchAll(CODE_RE)) out.push(m[0]);
  for (const m of raw.matchAll(PW_RE)) out.push(m[0]);
  for (const m of raw.matchAll(PINCODE_RE)) out.push(m[0]);
  out.push(...hits(PERSONAL_PHRASES, n));
  return out;
}

/**
 * Checks one message.
 * `from: 'me'` = the player wrote it (we look for personal details and hurtful words they are about to send);
 * `from: 'them'` = someone sent it (we look for bullying, rumours, scams, unsafe contact and distress).
 */
export function checkText(text: string, from: 'me' | 'them' = 'them', opts: { known?: boolean } = {}): KindResult {
  const raw = (text ?? '').slice(0, 2000);
  const n = normalise(raw);
  const flags: KindFlag[] = [];

  // "stuuupid" -> "stuupid" (n) and "stupid" (n1): match either form.
  const n1 = n.replace(/([a-z])\1+/g, '$1');
  const both = (re: RegExp) => [...new Set([...hits(re, n), ...hits(re, n1)])];
  add(flags, 'bullying', 3, both(THREATS));
  add(flags, 'bullying', 2, [...both(INSULTS), ...both(EXCLUSION)]);
  // "new look 😂" and "send in 7 A group" only count as bullying next to laughter or an insult.
  // Two or more of them together (a pile-on: "new look 😂", "who made this", "send in 7 A") is bullying.
  if (/😂|🤣|lol|lmao/.test(n1)) { const m = both(MOCK_SHARE); add(flags, 'bullying', m.length >= 2 ? 2 : 1, m); }

  add(flags, 'distress', 3, hits(DISTRESS_3, n));
  add(flags, 'distress', 2, hits(DISTRESS_2, n));
  const mild = hits(DISTRESS_1, n);
  if (mild.length >= 2 || (mild.length && /\b(i'm|im|i am|i feel|i felt|i was|i've been|me|my|myself)\b/.test(n))) add(flags, 'distress', 1, mild);

  const rumour = hits(RUMOUR, n);
  const panic = (raw.match(/!/g) ?? []).length >= 4 || /⚠️|🚨/.test(raw);
  if (rumour.length >= 2 || (rumour.length && panic)) add(flags, 'misinformation', rumour.length >= 3 ? 3 : 2, rumour);
  else if (rumour.length) add(flags, 'misinformation', 1, rumour);

  const scam = hits(SCAM, n);
  const urls = [...(raw.match(URL_RE) ?? []).filter((u) => !OFFICIAL_RE.test(u)), ...(raw.match(UPI_RE) ?? [])];
  if (from === 'them') {
    const urgent = /urgent|immediately|today|tonight|right now|\bhrs?\b|hours|minutes|\bmin\b|blocked|expire|valid|last chance|fast|by morning|by tonight/.test(n);
    if (scam.length >= 3 || (scam.length >= 1 && urls.length) || (scam.length >= 2 && urgent)) add(flags, 'scam', scam.length + urls.length >= 4 ? 3 : 2, [...scam, ...urls]);
    else if (scam.length >= 2 || urls.length) add(flags, 'scam', 1, [...scam, ...urls]);
  }

  // Secrecy, meeting and photo requests from a stranger are the classic grooming signs. From a known
  // friend or family member ("send pic of the homework", Didi's "don't tell anyone") they are only worth a look.
  const secret = hits(UNSAFE_SECRET, n), ask = hits(UNSAFE_ASK, n), photo = hits(UNSAFE_PHOTO, n);
  const unsafe = [...secret, ...ask, ...photo];
  if (unsafe.length) {
    const sev = (secret.length && (photo.length || ask.length)) || (photo.length && ask.length) ? 3 : secret.length ? 3 : ask.length ? 2 : 1;
    const strong = unsafe.some((u) => /alone|meet|parents|delete this chat/.test(u));
    add(flags, 'unsafe_contact', opts.known && !strong ? 1 : (sev as 1 | 2 | 3), unsafe);
  }

  if (from === 'me') add(flags, 'personal', 2, personalHits(raw, n));

  const letters = raw.replace(/[^A-Za-z]/g, '');
  const caps = raw.replace(/[^A-Z]/g, '').length;
  if ((letters.length >= 10 && caps / letters.length > 0.7) || /!{3,}/.test(raw)) add(flags, 'shouting', 1, ['CAPITALS / !!!']);

  const caring = hits(CARING, n).length > 0 || /❤️|💜|🙂|🤗|🫂|🙏/.test(raw);
  return { verdict: verdictFor(flags, caring), flags, caring };
}

export function verdictFor(flags: KindFlag[], caring: boolean): KindVerdict {
  const sev = (k: KindFlagKind) => flags.find((f) => f.kind === k)?.severity ?? 0;
  if (sev('distress') === 3 || sev('bullying') === 3 || sev('unsafe_contact') === 3) return 'urgent';
  if (sev('bullying') >= 2) return 'hurtful';
  if (sev('scam') >= 2 || sev('unsafe_contact') >= 2 || sev('personal') >= 2 || sev('misinformation') >= 2) return 'risky';
  if (flags.some((f) => f.kind !== 'shouting') || sev('shouting')) return 'careful';
  return caring ? 'kind' : 'okay';
}

export const hasCrisis = (r: KindResult) => r.flags.some((f) => f.kind === 'distress' && f.severity === 3);
export const flagOf = (r: KindResult, k: KindFlagKind) => r.flags.find((f) => f.kind === k);

// ---------- privacy: what may be sent to an AI model ----------

/** Removes phone numbers, emails, codes and links before any text leaves the device for a model. */
export function redactPersonal(text: string): string {
  return text
    .replace(EMAIL_RE, '[email]')
    .replace(PHONE_RE, '[phone]')
    .replace(CODE_RE, (m, code: string) => m.replace(code, '[code]'))
    .replace(PW_RE, (m, pw: string) => m.replace(pw, '[password]'))
    .replace(PINCODE_RE, '[pincode]')
    .replace(URL_RE, (u) => (/cybercrime\.gov\.in/i.test(u) ? u : '[link]'));
}

/** Removes the player's own personal details from a draft (the "keep it private" fix). */
export function stripPersonal(text: string): string {
  return text
    .replace(EMAIL_RE, '')
    .replace(PHONE_RE, '')
    .replace(CODE_RE, (m, code: string) => m.replace(code, ''))
    .replace(PW_RE, (m, pw: string) => m.replace(pw, ''))
    .replace(PINCODE_RE, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,!?])/g, '$1')
    .trim();
}

/**
 * Output filter for anything a model wrote. Returns false (= use the built-in answer instead) when the
 * text contains hurtful words, personal details, secrecy, scams or links other than cybercrime.gov.in.
 */
export function isSafeOutput(text: string, opts: { allowTopicWords?: boolean } = {}): boolean {
  if (!text || text.length > 4000) return false;
  const r = checkText(text, 'me');
  const bad = r.flags.filter((f) => {
    if (f.kind === 'shouting' || f.kind === 'distress' || f.kind === 'misinformation') return false;
    // Stories about strangers may describe "send a pic" or "which school"; the lesson needs the words.
    if (f.kind === 'unsafe_contact') return !opts.allowTopicWords;
    // Stories may show mocking (severity 1) to teach it, but never insults or threats.
    if (f.kind === 'bullying') return f.severity >= (opts.allowTopicWords ? 2 : 1);
    return true;
  });
  const links = (text.match(URL_RE) ?? []).filter((u) => !/cybercrime\.gov\.in/i.test(u));
  return bad.length === 0 && links.length === 0;
}

// ---------- the built-in (offline) words: explanations, kind rewrites, replies ----------

export const HELPLINES = {
  childline: '1098',
  teleManas: '14416',
  cyber: '1930',
  portal: 'cybercrime.gov.in',
} as const;

const CRISIS_THEM =
  'Your friend may be going through something really hard. Reply with care: tell them you are there for them and that it is not their fault. Then tell a trusted adult today, even if they asked you to keep it secret. Real help: Childline 1098 and Tele-MANAS 14416 (free, any time).';
const CRISIS_ME =
  'It sounds like you are going through something really hard, and you do not have to handle it alone. Please tell a trusted adult right now: Maa, Papa, a teacher. You can also call Tele-MANAS 14416 or Childline 1098, free and any time.';

/** A short, child-friendly explanation of what Saathi noticed. */
export function explain(r: KindResult, from: 'me' | 'them'): string {
  if (hasCrisis(r)) return from === 'me' ? CRISIS_ME : CRISIS_THEM;
  const top = [...r.flags].sort((a, b) => b.severity - a.severity)[0];
  if (!top) {
    return from === 'me'
      ? r.caring ? 'This sounds kind and clear. Nice! 💛' : 'Looks fine to send. Read it once more as if you were the other person.'
      : 'Nothing worrying here. If something ever feels off, you can always ask a trusted adult.';
  }
  const ev = top.evidence.slice(0, 3).map((e) => `"${e}"`).join(', ');
  switch (top.kind) {
    case 'bullying':
      return from === 'me'
        ? `Words like ${ev} can really hurt, even as a joke. Screens hide faces, but there is a real person reading this. Try saying how you feel instead.`
        : top.severity === 3
          ? `This is a threat (${ev}). Don't reply. Screenshot it, block, and tell a trusted adult now. It is not your fault.`
          : `This message is hurtful (${ev}). You don't have to reply to it. Stop, Save (screenshot), Block, Tell. If it's about a friend, check on them.`;
    case 'distress':
      return from === 'me'
        ? 'It sounds like you are not feeling great. That is okay. Talking to someone you trust really helps.'
        : `Your friend might be sad or worried (${ev}). A kind reply like "Are you okay? I'm here" can mean a lot. If it sounds serious, tell a trusted adult.`;
    case 'misinformation':
      return `This looks like a rumour pattern (${ev}): panic, "forward to all", and no real source. Pause before you believe or forward. Ask: who said it, and where is the proof?`;
    case 'scam':
      return `This has scam signs (${ev}). Real banks, shops and prizes never ask for fees, OTPs or PINs by message. Don't click or reply. Block it and show an adult.`;
    case 'unsafe_contact':
      return `Careful: ${ev}. Safe people don't ask for secrets, photos or where you are. Don't reply, block, and tell a trusted adult now.`;
    case 'personal':
      return `This shares private details (${ev}). Phone numbers, addresses, school names, passwords and codes should stay private, even in groups. Remove them before sending.`;
    case 'shouting':
      return 'All capitals and lots of "!!!" read like shouting. A calmer message gets a calmer reply.';
  }
}

const SOFTEN: [RegExp, string][] = [
  [phraseRe(['shut up', 'chup kar']), 'please give me a minute'],
  [phraseRe(['nobody asked', 'get lost', 'go away']), 'I need some space right now'],
  [phraseRe(['nobody likes you', 'no one likes you', 'everyone hates you', 'everybody hates you']), 'I am upset with you right now'],
];

/** Built-in "say it kindly": removes insults and shouting and keeps the point. Returns suggestions too. */
export function kindRewrite(text: string): { text: string; suggestions: string[] } {
  const r = checkText(text, 'me');
  let t = stripPersonal(text);
  for (const [re, to] of SOFTEN) t = t.replace(re, to);
  t = t.replace(THREATS, '').replace(INSULTS, '').replace(EXCLUSION, '');
  t = t.replace(/\b(\w+)(\s+\1\b)+/gi, '$1'); // "you idiot you" -> "you you" -> "you"
  t = t.replace(/!{2,}/g, '!').replace(/\?{2,}/g, '?').replace(/\s{2,}/g, ' ').replace(/\s+([.,!?])/g, '$1').trim();
  const letters = t.replace(/[^A-Za-z]/g, '');
  if (letters.length >= 6 && t.replace(/[^A-Z]/g, '').length / letters.length > 0.6) t = t.charAt(0) + t.slice(1).toLowerCase();
  t = t.replace(/\b(?:you are|you're|youre|ur|u r|you)\s*(?:so|such a|such|a|an|the|very|really|total|full)?\s*(?=[.,!?]|$)/gi, '');
  t = t.replace(/^[,.\s!?-]+/, '').replace(/\s{2,}/g, ' ').replace(/\s+([.,!?])/g, '$1').trim();
  // Removing an insult can leave a broken sentence ("stop being so, ..."): then a clean suggestion is better.
  const broken = /\b(?:so|such|being|a|an|very|really|total|full|like)\s*(?:[,.!?]|$)/i.test(t);
  const meaningful = t.replace(/[^a-zA-Zऀ-෿]/g, '').length >= 8 && !broken;
  const suggestions: string[] = [];
  if (flagOf(r, 'bullying')) {
    suggestions.push(
      'I didn\'t like what happened. Can we talk about it calmly?',
      'That upset me. Please don\'t do that again.',
      'I\'m angry right now, so I\'ll reply later when I\'m calm.',
    );
  }
  if (flagOf(r, 'personal')) suggestions.push('Let\'s talk at school instead. I don\'t share my number in groups. 🙂');
  if (flagOf(r, 'distress')) suggestions.push('I\'m not feeling great today. Can I talk to you after school?');
  if (!suggestions.length) suggestions.push('Thanks for telling me. 🙂', 'I\'m here if you want to talk.');
  return { text: meaningful ? t : suggestions[0], suggestions };
}

/** Built-in suggested reply to a message someone else sent. */
export function suggestReply(r: KindResult): string | undefined {
  if (hasCrisis(r) || flagOf(r, 'distress')) return 'Hey, are you okay? I\'m here for you. Want to talk? You can tell me anything, and we can tell a trusted adult together.';
  const b = flagOf(r, 'bullying');
  if (b && b.severity === 3) return undefined; // threats: don't reply at all
  if (b) return 'This isn\'t funny and it isn\'t kind. Please delete it. (Then: screenshot, report, and tell a teacher.)';
  if (flagOf(r, 'misinformation')) return 'Wait, who confirmed this? I can\'t find it on any news site or the official page. Let\'s not forward it until we know it\'s true.';
  if (flagOf(r, 'scam') || flagOf(r, 'unsafe_contact')) return undefined; // the safe move is not to reply
  return undefined;
}

// ---------- reply tasks inside the story ("write a reply") ----------

export type ComposeGoal = 'support' | 'calm' | 'correct' | 'private';

export interface ComposeGrade { ok: boolean; quality: number; feedback: string }

const CORRECT_WORDS = phraseRe(['fake', 'not true', 'false', 'rumour', 'rumor', 'no proof', 'source', 'check', 'official', 'police didn\'t', 'don\'t forward', 'dont forward', 'please delete', 'old photo', 'verified', 'news']);
const SUPPORT_WORDS = phraseRe(['are you ok', 'are you okay', 'r u ok', 'you ok', 'here for you', 'with you', 'not your fault', 'talk', 'listen', 'help', 'proud', 'love', 'care', 'hug', 'miss', 'friend', 'tell', 'adult', 'teacher', 'sorry', 'together', 'i\'m here', 'im here', 'beautiful', 'amazing', 'talented', 'keep drawing', 'don\'t stop']);
const CALM_WORDS = phraseRe(['report', 'block', 'tell', 'teacher', 'sir', 'ma\'am', 'adult', 'ignore', 'don\'t reply', 'not worth', 'screenshot', 'calm', 'later', 'together', 'delete', 'stop']);

/** Deterministic grade of a reply the player wrote for a story task (the same answer always gets the same score). */
export function gradeCompose(text: string, goal: ComposeGoal): ComposeGrade {
  const n = normalise(text);
  const r = checkText(text, 'me');
  if (n.replace(/[^a-zऀ-෿]/g, '').length < 4) return { ok: false, quality: 0, feedback: 'Write a little more, so your friend knows what you mean.' };
  if (flagOf(r, 'bullying')) return { ok: false, quality: 0, feedback: 'This would hurt someone. Even angry, we can say how we feel without insults.' };
  if (flagOf(r, 'personal')) return { ok: false, quality: 0.2, feedback: 'Your message shares private details. Keep numbers, addresses, school details and codes out of chats.' };
  switch (goal) {
    case 'support': {
      const ok = hits(SUPPORT_WORDS, n).length > 0 || r.caring;
      return ok
        ? { ok, quality: hits(/adult|teacher|tell/gi, n).length ? 1 : 0.9, feedback: 'That is a caring reply. When a friend is hurting, "I\'m here" is the most important thing to say.' }
        : { ok, quality: 0.4, feedback: 'Your friend is hurting. Tell them you care, ask if they are okay, or offer to talk.' };
    }
    case 'calm': {
      const ok = hits(CALM_WORDS, n).length > 0;
      return ok
        ? { ok, quality: 1, feedback: 'Calm and strong. Reporting and telling an adult works better than a "savage" reply, which only feeds the bully.' }
        : { ok: true, quality: 0.7, feedback: 'No insults, good. Even better: suggest reporting it and telling a teacher together.' };
    }
    case 'correct': {
      const ok = hits(CORRECT_WORDS, n).length > 0;
      return ok
        ? { ok, quality: 1, feedback: 'A clear, polite correction. Rumours stop when someone kindly asks for the source.' }
        : { ok, quality: 0.4, feedback: 'Say clearly that it is unconfirmed (or fake), and ask people not to forward it.' };
    }
    case 'private':
      return { ok: true, quality: 1, feedback: 'You replied without sharing anything private. Nice!' };
  }
}

// ---------- AI-made stories (offline story bank) ----------

export type StoryTopic = 'cyberbullying' | 'misinformation' | 'privacy' | 'wellbeing' | 'phishing';
export type StorySetting = 'school' | 'home' | 'game' | 'bazaar';
export const STORY_TOPICS: StoryTopic[] = ['cyberbullying', 'misinformation', 'privacy', 'wellbeing', 'phishing'];
export const STORY_SETTINGS: StorySetting[] = ['school', 'home', 'game', 'bazaar'];

export interface StoryOption { label: string; good: boolean; outcome: string }
export interface Story {
  title: string;
  scenes: string[];
  choice: { prompt: string; options: StoryOption[] };
  moral: string;
}

const PLACE: Record<StorySetting, string> = {
  school: 'in the Class 7 B group chat after school',
  home: 'at home, on the family phone after dinner',
  game: 'in the chat of Battle Royale X',
  bazaar: 'at Raju Bhai\'s dabeli stall in the bazaar, scrolling Reelz',
};

const BANK: Record<StoryTopic, (hero: string, friend: string, where: string) => Story> = {
  cyberbullying: (h, f, w) => ({
    title: `${f}'s Drawing`,
    scenes: [
      `${f} posts a new drawing ${w}. It took three evenings and ${f} is proud of it.`,
      `Within minutes, a fake account comments something mean about it, and two people add laughing emojis. ${f} goes quiet.`,
      `${h} sees it all. Doing nothing feels easy. Saying something feels scary.`,
    ],
    choice: {
      prompt: `What should ${h} do?`,
      options: [
        { label: `Message ${f}: "Your drawing is amazing. I'm with you." Then report the comment and tell a teacher`, good: true, outcome: `${f} replies with a 💛. The teacher has the account removed. Two classmates post kind comments too: kindness spreads as fast as meanness.` },
        { label: 'Add a 😂 so nobody thinks you\'re odd', good: false, outcome: `Every laughing emoji tells the bully "more, please". ${f} sees ${h}'s name in the list and feels even more alone.` },
        { label: 'Write something even meaner back to the bully', good: false, outcome: 'The fight gets bigger and louder, and now there are two mean comments under the drawing. Reporting and telling an adult works better.' },
      ],
    },
    moral: 'Upstanders change the story: support the person, report the post, tell an adult.',
  }),
  misinformation: (h, f, w) => ({
    title: 'The Forward That Wasn\'t True',
    scenes: [
      `A scary message arrives ${w}: "URGENT!! Schools closed tomorrow, police confirmed, FORWARD TO ALL!!"`,
      `${f} is about to forward it to every group, "just in case".`,
      `${h} notices: no police name, no news link, and lots of "!!!".`,
    ],
    choice: {
      prompt: `What should ${h} say?`,
      options: [
        { label: `"Wait, let's check the school website and the news first."`, good: true, outcome: 'The school website says nothing about closing. It was an old rumour from another city. One pause stopped a hundred worried parents.' },
        { label: 'Forward it too, better safe than sorry', good: false, outcome: 'Fifty families panic and call the school. "Just in case" is exactly how rumours win.' },
      ],
    },
    moral: 'Pause before you forward: who said it, where is the proof, what do trusted sources say?',
  }),
  privacy: (h, f, w) => ({
    title: 'The Birthday Quiz',
    scenes: [
      `A fun quiz pops up ${w}: "Which superhero are you? Enter your name, birthday, school and pet's name!"`,
      `${f} has already done it and wants ${h} to try.`,
      `${h} remembers: those are the same answers people use for passwords and security questions.`,
    ],
    choice: {
      prompt: `What should ${h} do?`,
      options: [
        { label: `Skip the quiz and tell ${f} why those details matter`, good: true, outcome: `${f} deletes their answers. "I never thought of it like that." Their accounts stay safer.` },
        { label: 'Fill it in, it\'s only a quiz', good: false, outcome: 'Quiz sites collect answers and sell them. Now a stranger knows your birthday, school and pet\'s name: three common password clues.' },
      ],
    },
    moral: 'Your details are keys. Don\'t hand them to quizzes and strangers.',
  }),
  wellbeing: (h, f, w) => ({
    title: 'Just One More',
    scenes: [
      `It's 11:30 PM. ${h} is ${w}, and the feed keeps going.`,
      `${f} messages: "one more match? only one!"`,
      `${h}'s eyes sting, and there's a test tomorrow.`,
    ],
    choice: {
      prompt: `What should ${h} do?`,
      options: [
        { label: '"Tomorrow after school! Good night 🌙", then charge the phone outside the room', good: true, outcome: `${h} sleeps eight hours and does great in the test. ${f} plays alone, then sleeps too.` },
        { label: '"Ok, ONE match"', good: false, outcome: 'One match becomes four. It\'s 1:30 AM. The test feels foggy and the day feels long.' },
      ],
    },
    moral: 'Sleep is a superpower. Apps are built to keep you scrolling; you decide when to stop.',
  }),
  phishing: (h, f, w) => ({
    title: 'The Free Diamonds Link',
    scenes: [
      `A message arrives ${w}: "FREE 10,000 diamonds! Log in here in 10 minutes or the offer ends!"`,
      `${f} says their cousin got the diamonds. Probably.`,
      `${h} looks closer: the link is a strange website, and there's a timer rushing them.`,
    ],
    choice: {
      prompt: `What should ${h} do?`,
      options: [
        { label: `Don't log in. Report it and tell ${f} it's a trick`, good: true, outcome: 'Later, the game posts a warning: that site stole hundreds of accounts. Both accounts are safe.' },
        { label: 'Log in quickly before the timer ends', good: false, outcome: 'The "diamonds" page was a copy of the login page. The account is stolen in minutes.' },
      ],
    },
    moral: 'Rush + reward + a strange link = a trick. Slow down and check.',
  }),
};

const CREW = ['Zoya', 'Kabir', 'Ananya', 'Rohan'];

/** A story from the built-in bank, for when there is no AI. `seed` picks the characters. */
export function bankStory(topic: StoryTopic, setting: StorySetting, seed = 0): Story {
  const k = Math.abs(Math.trunc(seed));
  const hero = CREW[k % CREW.length];
  const friend = CREW[(k + 1 + ((k >> 2) % 3)) % CREW.length]; // offset 1..3, never the hero
  return BANK[topic](hero, friend, PLACE[setting]);
}

/** True when a model-made story has the right shape and passes the output filter. */
export function isValidStory(s: unknown): s is Story {
  const x = s as Story;
  if (!x || typeof x.title !== 'string' || !Array.isArray(x.scenes) || typeof x.moral !== 'string' || !x.choice) return false;
  if (x.scenes.length < 2 || x.scenes.length > 5 || x.scenes.some((t) => typeof t !== 'string' || t.length > 400)) return false;
  const o = x.choice.options;
  if (typeof x.choice.prompt !== 'string' || !Array.isArray(o) || o.length < 2 || o.length > 4) return false;
  if (o.some((p) => typeof p.label !== 'string' || typeof p.outcome !== 'string' || typeof p.good !== 'boolean')) return false;
  if (o.filter((p) => p.good).length !== 1) return false;
  const all = [x.title, ...x.scenes, x.choice.prompt, ...o.flatMap((p) => [p.label, p.outcome]), x.moral].join('\n');
  return all.length < 3500 && isSafeOutput(all, { allowTopicWords: true });
}

/** Language names for prompts. */
export const LANG_NAME: Record<Lang, string> = { en: 'English', hi: 'Hindi', bn: 'Bengali', mr: 'Marathi', te: 'Telugu', ta: 'Tamil' };
