// "Palanpur Live": the town's radio and news feed on the player's phone. The news is built from the player's own
// story (chapters done, choices, people helped, licences), so what they did is what the town talks about.
// Each day also brings three local adverts; some are scams to spot.
import type { ChapterProgress, Skill } from '../types';
import { CHAPTERS } from './chapters';

export interface TownAd { id: string; text: string; fake: boolean; skill: Skill; why: string }

export const TOWN_ADS: TownAd[] = [
  { id: 'dabeli', text: '🥙 Raju\'s Dabeli, near Kirti Stambh: buy 2, get a free nimbu soda this week!', fake: false, skill: 'fraud', why: 'A normal shop offer: no fee, no link, no hurry.' },
  { id: 'job', text: '💼 WORK FROM HOME! Like videos, earn ₹5,000 a day. Pay ₹499 joining fee on WhatsApp.', fake: true, skill: 'fraud', why: 'Paying to get a job and "earn by liking videos" is a well-known scam.' },
  { id: 'library', text: '📚 Town library: free story hour for kids, Sunday 11 AM. No booking needed.', fake: false, skill: 'misinformation', why: 'Free, public, nothing asked from you.' },
  { id: 'loan', text: '💸 Instant loan in 5 minutes! No documents. Just allow contacts and photos access.', fake: true, skill: 'privacy', why: 'Loan apps that want your contacts and photos use them to threaten people later.' },
  { id: 'kite', text: '🪁 Uttarayan kite mela at the Kite Ground. Cotton string only, no glass manja please!', fake: false, skill: 'wellbeing', why: 'A real event, and a safety message too.' },
  { id: 'phone', text: '📱 iPhone for ₹999! Only 3 left! Pay by UPI to book. Offer ends in 10 minutes.', fake: true, skill: 'fraud', why: 'Too good to be true, plus a countdown: the classic trap.' },
  { id: 'dairy', text: '🥛 Milk cooperative meeting, Thursday 6 PM at the society office. Bonus list on the notice board.', fake: false, skill: 'phishing', why: 'Real bonuses are shown at the society office, not sent as links.' },
  { id: 'exam', text: '📝 Class 7 exam paper LEAKED! Get it for ₹200, DM now before it\'s deleted!', fake: true, skill: 'misinformation', why: 'Leaked-paper sellers take money and send nothing. It\'s also cheating.' },
  { id: 'cricket', text: '🏏 Shri Ram vs Vidyamandir friendly match, Saturday 4 PM. All welcome!', fake: false, skill: 'misinformation', why: 'A real local event, nothing asked from you.' },
  { id: 'diamonds', text: '💎 Free 10,000 game diamonds! Log in with your game ID and password here.', fake: true, skill: 'phishing', why: 'Nobody gives free diamonds. They want your password.' },
];

/** Three adverts for this day (always at least one real and one fake), deterministic per day. */
export function adsForDay(day: number): TownAd[] {
  const real = TOWN_ADS.filter((a) => !a.fake), fake = TOWN_ADS.filter((a) => a.fake);
  const pick = [real[day % real.length], fake[(day * 3) % fake.length], (day % 2 ? real : fake)[(day * 7 + 1) % (day % 2 ? real.length : fake.length)]];
  return [...new Map(pick.map((a) => [a.id, a])).values()];
}

/** Today's bulletins, from the player's own story. Short lines, newest first. */
export function townNews(progress: ChapterProgress[], flags: Record<string, unknown>, day: number): string[] {
  const done = new Set(progress.filter((p) => p.status === 'completed').map((p) => p.chapterId));
  const out: string[] = [];
  const last = [...CHAPTERS].reverse().find((c) => done.has(c.id));
  if (last) out.push(`📻 Talk of the town: "${last.title.en}". Neighbours say local kids handled it well.`);
  const helped = Number(flags.enc_helped) || 0;
  if (helped) out.push(`🙏 ${helped} grown-up${helped > 1 ? 's' : ''} in Palanpur say a child helped them with a tricky phone message.`);
  if (Number(flags.ext_caught) > 0) out.push('🛡️ A Palanpur student is catching scams on the real internet too, say teachers.');
  if (flags['ch:saved_proof']) out.push('👮 Cyber Cell: "A child\'s screenshots gave us our first lead." Saving proof matters!');
  if (flags['ch:forwarded']) out.push('📣 Police appeal: stop forwarding edited photos. Every forward hurts someone.');
  if (flags['ch:stood_up']) out.push('💛 Shri Ram Vidyalaya teachers praise students who stand up for classmates online.');
  if (flags.lic_pilot) out.push('✈️ Flying school welcomes its youngest co-pilot. "Steady hands, careful mind."');
  else if (flags.lic_car) out.push('🚗 RTO: new licence holders reminded: one number plate per vehicle, always.');
  const toKites = Math.max(0, 14 - (day % 15));
  out.push(toKites ? `🪁 Uttarayan in ${toKites} day${toKites > 1 ? 's' : ''}. Kite shops say: cotton string only!` : '🪁 Happy Uttarayan, Palanpur! Kai po che!');
  out.push(['🌤️ Weather: sunny, cool breeze. Good kite weather.', '🌫️ Weather: misty morning, clear by noon.', '☀️ Weather: warm afternoon. Drink water!'][day % 3]);
  return out;
}
