// Lesson content for the short in-class moments (Grade 7, Indian syllabus level). Authored in English, like
// the story; the interface around it is translated in i18nSchool.ts. Each class = one hands-on activity and
// two quick questions, picked by day and period so the same class does not repeat every day.
import type { Subject } from '../../state/school';

export interface Mcq { t: 'mcq'; q: string; opts: string[]; a: number; why: string }
export type Activity =
  | { t: 'compound' } | { t: 'interest' }
  | { t: 'litmus' } | { t: 'circuit' }
  | { t: 'url' } | { t: 'pass' }
  | { t: 'trick'; msg: number }
  | { t: 'match'; set: 'gujarati' | 'safety' }
  | { t: 'reaction' } | { t: 'timing' }
  | { t: 'reading' }
  | { t: 'kite' };
export type Step = Mcq | Activity;

const m = (q: string, opts: string[], a: number, why: string): Mcq => ({ t: 'mcq', q, opts, a, why });

export const MCQS: Record<Subject, Mcq[]> = {
  maths: [
    m('(−7) + 12 − (−5) = ?', ['0', '10', '−10', '24'], 1, 'Taking away −5 is the same as adding 5: −7 + 12 + 5 = 10.'),
    m('At 6 AM it was −3 °C at Mount Abu. By noon it rose by 11 °C. What was it at noon?', ['8 °C', '14 °C', '−14 °C', '−8 °C'], 0, '−3 + 11 = 8.'),
    m('Kabir ate 2/5 of a pizza and Zoya ate 1/4. How much did they eat together?', ['3/9', '13/20', '3/20', '7/10'], 1, '2/5 = 8/20 and 1/4 = 5/20, so together 13/20.'),
    m('A ₹800 school bag has a 15% discount. What do you pay?', ['₹680', '₹785', '₹650', '₹120'], 0, '15% of 800 is 120. 800 − 120 = ₹680.'),
    m('Simple interest on ₹2,000 at 5% a year for 3 years?', ['₹100', '₹300', '₹3,000', '₹30'], 1, 'SI = P × R × T ÷ 100 = 2000 × 5 × 3 ÷ 100 = ₹300.'),
    m('3/4 of the 40 students in 7 B come by cycle. How many is that?', ['30', '10', '34', '43'], 0, '40 ÷ 4 = 10, and 3 × 10 = 30.'),
    m('(−4) × (−6) = ?', ['−24', '24', '−10', '10'], 1, 'A negative times a negative is positive.'),
    m('Which is bigger: 35% of 200, or 1/3 of 180?', ['35% of 200', '1/3 of 180', 'They are equal'], 0, '35% of 200 = 70; 1/3 of 180 = 60.'),
  ],
  science: [
    m('Which nutrient do dal and rajma give us the most of?', ['Carbohydrates', 'Proteins', 'Fats', 'Vitamins'], 1, 'Pulses are rich in proteins, which build and repair the body.'),
    m('A drop of iodine turns a food blue-black. The food contains…', ['Starch', 'Protein', 'Fat', 'Vitamin C'], 0, 'The iodine test turns starch blue-black.'),
    m('Not getting enough vitamin C causes…', ['Scurvy', 'Rickets', 'Night blindness', 'Goitre'], 0, 'Scurvy: bleeding gums. Rickets is vitamin D, night blindness is vitamin A, goitre is iodine.'),
    m('Leaves make food using sunlight, water and…', ['Oxygen', 'Carbon dioxide', 'Nitrogen', 'Soil'], 1, 'Photosynthesis uses carbon dioxide and water, with sunlight trapped by chlorophyll, and gives out oxygen.'),
    m('The green pigment in leaves that traps sunlight is…', ['Chlorophyll', 'Haemoglobin', 'Stomata', 'Melanin'], 0, 'Chlorophyll. Stomata are the tiny pores that let gases in and out.'),
    m('Turmeric (haldi) solution turns red in…', ['Lemon juice', 'Soap solution', 'Sugar water', 'Salt water'], 1, 'Turmeric turns red in a base, like soap solution.'),
    m('Acid + base → salt + water. This is called…', ['Neutralisation', 'Evaporation', 'Rusting', 'Melting'], 0, 'An acid and a base cancel each other out: neutralisation.'),
    m('An ant bite injects formic acid. What soothes it?', ['Baking soda paste', 'Lemon juice', 'Vinegar', 'Sugar'], 0, 'Baking soda is a base: it neutralises the acid.'),
  ],
  computer: [
    m('Who should you share an OTP with?', ['No one', 'A bank officer who calls', 'Your best friend', 'The delivery person'], 0, 'An OTP is a key to your account. Banks never ask for it.'),
    m('What does two-factor authentication (2FA) add?', ['A second check, like a code on your phone', 'A second password hint', 'Faster internet', 'A free antivirus'], 0, 'Even if someone learns your password, they still need the second factor.'),
    m('On free public Wi-Fi you should avoid…', ['Banking and logins', 'Reading the news', 'Checking the weather', 'Looking at a map'], 0, 'Others on an open network may be able to watch the traffic.'),
    m('A pop-up says "Your phone has 5 viruses! Download CleanerPro now". You…', ['Close it, do not download', 'Download quickly', 'Call the number shown', 'Share it in the class group'], 0, 'Fake virus alerts push you to install harmful apps.'),
  ],
  english: [
    m('Neither Kabir nor Zoya ___ coming today.', ['is', 'are', 'am', 'be'], 0, 'With "neither…nor", the verb agrees with the nearer subject: Zoya is.'),
    m('Choose the correct spelling.', ['Recieve', 'Receive', 'Receeve', 'Receve'], 1, '"i before e, except after c": receive.'),
    m('"Break the ice" means…', ['Start talking in an awkward moment', 'Smash something cold', 'Fail a test', 'Run very fast'], 0, 'It is an idiom: to make people feel relaxed and start talking.'),
    m('In "The tall boy ran quickly", which word is an adjective?', ['tall', 'boy', 'ran', 'quickly'], 0, '"Tall" describes the noun "boy". "Quickly" is an adverb.'),
  ],
  social: [
    m('Palanpur is the headquarters of which district?', ['Banaskantha', 'Sabarkantha', 'Mehsana', 'Kutch'], 0, 'Palanpur is the district headquarters of Banaskantha.'),
    m('Banaskantha district takes its name from which river?', ['Banas', 'Sabarmati', 'Narmada', 'Tapi'], 0, '"Banas-kantha" means the banks of the Banas river.'),
    m('Before 1947, the princely state of Palanpur was ruled by…', ['the Lohani Nawabs', 'the Gaekwads', 'the Scindias', 'the Holkars'], 0, 'Palanpur was ruled by the Lohani Nawabs. The Gaekwads ruled Baroda, the Scindias Gwalior and the Holkars Indore.'),
    m('Which state shares a border with Banaskantha?', ['Rajasthan', 'Maharashtra', 'Madhya Pradesh', 'Punjab'], 0, 'Banaskantha is on Gujarat\'s northern border with Rajasthan.'),
    m('Who heads the administration of a district?', ['The District Collector', 'The Mayor', 'The Sarpanch', 'The Chief Minister'], 0, 'The Collector heads the district; a sarpanch heads a gram panchayat.'),
    m('Many families from Palanpur are known around the world for trading in…', ['Diamonds', 'Tea', 'Silk', 'Spices'], 0, 'Palanpuri traders are famous in the diamond business, from Surat and Mumbai to Antwerp.'),
    m('Which famous Shakti temple is in Banaskantha district?', ['Ambaji', 'Somnath', 'Dwarkadhish', 'Pavagadh'], 0, 'Ambaji is in Banaskantha, near the Rajasthan border.'),
  ],
  gujarati: [
    m('"સજાગ" (sajāg) means…', ['Alert', 'Sleepy', 'Angry', 'Hungry'], 0, 'Sajag: awake and alert. Like this game!'),
    m('"કેમ છો?" (kem cho?) means…', ['How are you?', 'Where are you?', 'What is this?', 'Thank you'], 0, 'Reply: "મજામાં" (majā mā), "I am fine".'),
    m('On Uttarayan we fly…', ['પતંગ (patang)', 'પુસ્તક (pustak)', 'પાણી (pāṇī)', 'ઘર (ghar)'], 0, 'Patang means kite.'),
  ],
  pe: [],
  library: [],
  art: [
    m('Warli painting, with stick figures in white, comes from…', ['Maharashtra', 'Gujarat', 'Bihar', 'Odisha'], 0, 'Warli is the art of the Warli people of Maharashtra.'),
    m('Patola silk sarees, woven with double ikat, come from…', ['Patan, Gujarat', 'Varanasi, UP', 'Kanchipuram, TN', 'Mysuru, Karnataka'], 0, 'Patan Patola is one of the hardest weaves in the world.'),
    m('Rogan art, painted with thick castor-oil paint, is from…', ['Kutch, Gujarat', 'Jaipur', 'Madhubani', 'Kerala'], 0, 'Rogan art survives in a village in Kutch.'),
  ],
};

const ACTIVITIES: Record<Subject, Activity[]> = {
  maths: [{ t: 'compound' }, { t: 'interest' }],
  science: [{ t: 'litmus' }, { t: 'circuit' }],
  computer: [{ t: 'url' }, { t: 'pass' }],
  english: [{ t: 'trick', msg: 0 }, { t: 'trick', msg: 1 }, { t: 'trick', msg: 2 }],
  social: [{ t: 'match', set: 'safety' }],
  gujarati: [{ t: 'match', set: 'gujarati' }],
  pe: [{ t: 'reaction' }, { t: 'timing' }],
  library: [{ t: 'reading' }],
  art: [{ t: 'kite' }],
};

/** The steps of one class. Seeded so a given day and period always gives the same lesson. */
export function lessonFor(subject: Subject, seed: number): Step[] {
  const acts = ACTIVITIES[subject];
  const pool = MCQS[subject];
  const act = acts[seed % acts.length];
  if (subject === 'pe') return [{ t: 'reaction' }, { t: 'timing' }];
  if (subject === 'library') return [act];
  const pick: Mcq[] = [];
  for (let k = 0; pick.length < Math.min(2, pool.length) && k < 20; k++) {
    const q = pool[(seed * 7 + k * 3) % pool.length];
    if (!pick.includes(q)) pick.push(q);
  }
  return subject === 'maths' || subject === 'science' ? [pick[0], act, pick[1]].filter(Boolean) as Step[] : [act, ...pick];
}

// ---------- activity data ----------
export const URL_ROUNDS = [
  { ask: 'You want to book train tickets. Which is the real Indian Railways site?', opts: ['https://www.irctc.co.in', 'https://irctc-tatkal-booking.in', 'https://www.irctc.co.in.ticket-login.com', 'https://www.1rctc.co.in'], a: 0 },
  { ask: 'Where do you report a cyber crime online?', opts: ['https://cybercrime-gov.in', 'https://cybercrime.gov.in', 'https://cybercrime.gov.in.refund-claim.net', 'https://www.cyber-crime-help.com'], a: 1 },
  { ask: 'Your school certificate is on DigiLocker. Which link is genuine?', opts: ['https://www.dlgilocker.gov.in', 'https://digilocker-kyc.in', 'https://www.digilocker.gov.in', 'https://www.digilocker.gov.in.verify-id.co'], a: 2 },
];

export const TRICK_MSGS: { from: string; parts: { text: string; trick?: string }[] }[] = [
  {
    from: 'VM-ELECTR', parts: [
      { text: 'Dear Customer, ' },
      { text: 'your electricity will be DISCONNECTED TONIGHT at 9:30 pm ', trick: 'Panic and a tight deadline, so you act before you think.' },
      { text: 'because previous month bill was not update. ' },
      { text: 'Immediately call electricity officer on 98250 4X512.', trick: 'A personal mobile number. Real companies use the number printed on your bill.' },
      { text: ' Thank you.' },
    ],
  },
  {
    from: '+91 70XXX 31877', parts: [
      { text: 'Congratulations!! ' },
      { text: 'Your number has won ₹25,00,000 in the KBC lucky draw. ', trick: 'A prize for a contest you never entered.' },
      { text: 'To claim, ' },
      { text: 'pay a ₹5,000 processing fee to the officer\'s UPI. ', trick: 'You never pay money to receive money.' },
      { text: 'Offer valid only today.', trick: 'Urgency again: "only today".' },
    ],
  },
  {
    from: 'Ananya (new number)', parts: [
      { text: 'Hi!! This is Ananya, ' },
      { text: 'my old phone is broken so this is my new number. ', trick: 'A "new number" story: check by calling the old number or asking in person.' },
      { text: 'Can you do me a small favour? ' },
      { text: 'Send me the 6-digit code that just came on your phone, ', trick: 'That code is an OTP: it would let someone take over your account.' },
      { text: 'it was sent to you by mistake. Please fast!' },
    ],
  },
];

export const MATCH_SETS: Record<'gujarati' | 'safety', [string, string][]> = {
  gujarati: [
    ['પાણી (pāṇī)', 'water'], ['શાળા (shāḷā)', 'school'], ['પુસ્તક (pustak)', 'book'], ['મિત્ર (mitra)', 'friend'],
    ['પતંગ (patang)', 'kite'], ['આભાર (ābhār)', 'thank you'], ['સાવધાન (sāvdhān)', 'careful'], ['ઘર (ghar)', 'home'],
  ],
  safety: [
    ['Money lost in an online fraud', 'Cyber crime helpline 1930'],
    ['A bicycle is stolen', 'Police station: file an FIR'],
    ['Garbage not collected, streetlight broken', 'Nagarpalika (municipality)'],
    ['Someone is badly hurt on the road', 'Ambulance 108'],
    ['A shop is on fire', 'Fire brigade 101'],
  ],
};

export const BOOKS = [
  { title: 'Wings of Fire', by: 'A. P. J. Abdul Kalam', color: '#c0392b', line: 'A boy from Rameswaram who sold newspapers grew up to build India\'s rockets.' },
  { title: 'Malgudi Days', by: 'R. K. Narayan', color: '#2e7d32', line: 'Short stories from a small South Indian town full of ordinary, funny people.' },
  { title: 'The Blue Umbrella', by: 'Ruskin Bond', color: '#1565c0', line: 'A girl in the hills, a beautiful blue umbrella, and a shopkeeper who wants it.' },
  { title: 'Panchatantra', by: 'Vishnu Sharma (retold)', color: '#ef6c00', line: 'Animal stories that teach clever thinking, told for over a thousand years.' },
];
