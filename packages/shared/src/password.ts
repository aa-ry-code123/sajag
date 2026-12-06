// Password strength estimator (no external dictionary). Score 0..4, like common meters.
const COMMON = [
  'password', 'qwerty', 'iloveyou', 'admin', 'welcome', 'letmein', 'india', 'cricket', 'abc123', 'monkey',
  'dragon', 'football', 'sachin', 'virat', 'krishna', 'ganesh', 'shiva', 'jaihind', 'bharat', 'master',
];

export interface PasswordCheck {
  score: 0 | 1 | 2 | 3 | 4;
  entropyBits: number;
  crackTime: string;
  problems: string[];
  good: string[];
}

export function checkPassword(pw: string, personal: string[] = []): PasswordCheck {
  const problems: string[] = [];
  const good: string[] = [];
  const lower = pw.toLowerCase();
  let pool = 0;
  if (/[a-z]/.test(pw)) pool += 26;
  if (/[A-Z]/.test(pw)) pool += 26;
  if (/[0-9]/.test(pw)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(pw)) pool += 33;
  let bits = pw.length * Math.log2(Math.max(pool, 1));

  const words = pw.split(/[^a-zA-Z]+/).filter((w) => w.length >= 3);
  if (words.length >= 3) {
    good.push('Uses several words: a passphrase is long and easy to remember');
    bits = Math.max(bits, words.length * 11 + (pw.length - words.join('').length) * 3);
  }
  if (pw.length < 8) problems.push('Too short: use at least 12 characters');
  else if (pw.length >= 14) good.push('Long: length is the biggest defence');
  if (COMMON.some((c) => lower.includes(c))) { problems.push('Contains a very common word attackers try first'); bits -= 20; }
  for (const p of personal) {
    if (p && p.length >= 3 && lower.includes(p.toLowerCase())) { problems.push(`Contains personal info ("${p}") that others can guess`); bits -= 25; break; }
  }
  if (/(19|20)\d\d/.test(pw)) { problems.push('Contains a year, often a birth year'); bits -= 10; }
  if (/(.)\1\1/.test(pw)) { problems.push('Repeats the same character'); bits -= 8; }
  if (/(0123|1234|2345|3456|4567|5678|6789|abcd|qwer|asdf)/i.test(pw)) { problems.push('Contains a keyboard or number sequence'); bits -= 15; }
  if (pool >= 62 && pw.length >= 10) good.push('Mixes letters, numbers or symbols');
  bits = Math.max(0, bits);
  const score = (bits < 28 ? 0 : bits < 40 ? 1 : bits < 56 ? 2 : bits < 72 ? 3 : 4) as PasswordCheck['score'];
  return { score, entropyBits: Math.round(bits), crackTime: crackTime(bits), problems, good };
}

function crackTime(bits: number): string {
  // Offline attack at 10 billion guesses per second, average case.
  const secs = Math.pow(2, bits) / 2 / 1e10;
  if (secs < 1) return 'instantly';
  if (secs < 60) return `${Math.round(secs)} seconds`;
  if (secs < 3600) return `${Math.round(secs / 60)} minutes`;
  if (secs < 86400) return `${Math.round(secs / 3600)} hours`;
  if (secs < 31536000) return `${Math.round(secs / 86400)} days`;
  const years = secs / 31536000;
  if (years < 1000) return `${Math.round(years)} years`;
  if (years < 1e6) return `${Math.round(years / 1000)} thousand years`;
  return 'millions of years';
}
