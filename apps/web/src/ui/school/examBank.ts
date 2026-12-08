// Unit test papers: 10 questions each, 2 marks each (20 marks). Mixed types like a real Class 7 paper.
import type { ExamId } from '../../state/school';

export type ExamQ =
  | { t: 'mcq'; q: string; opts: string[]; a: number; hint: string }
  | { t: 'tf'; q: string; a: boolean; hint: string }
  | { t: 'num'; q: string; a: number; unit?: string; hint: string }
  | { t: 'fill'; q: string; opts: string[]; a: number; hint: string };

export const SECTIONS = [
  { title: 'Section A: Choose the correct answer', types: ['mcq'] },
  { title: 'Section B: True or false', types: ['tf'] },
  { title: 'Section C: Fill in the blank', types: ['fill'] },
  { title: 'Section D: Work it out', types: ['num'] },
] as const;

export const PAPERS: Record<ExamId, ExamQ[]> = {
  ut1_maths: [
    { t: 'mcq', q: '(−9) + (−6) = ?', opts: ['15', '−15', '3', '−3'], a: 1, hint: 'Two negatives added stay negative.' },
    { t: 'mcq', q: 'Which fraction is the largest?', opts: ['2/3', '3/5', '5/8', '1/2'], a: 0, hint: 'Turn them into decimals: 0.67, 0.6, 0.625, 0.5.' },
    { t: 'mcq', q: '25% of 360 is…', opts: ['90', '36', '25', '120'], a: 0, hint: '25% is one quarter.' },
    { t: 'tf', q: 'The product of two negative integers is negative.', a: false, hint: 'Negative × negative = positive.' },
    { t: 'tf', q: '0.5 and 1/2 are equal.', a: true, hint: 'Half of one.' },
    { t: 'fill', q: 'Simple interest = (P × R × T) ÷ ____', opts: ['100', '10', '12', '365'], a: 0, hint: 'R is a percentage.' },
    { t: 'fill', q: '3/4 + 1/8 = ____', opts: ['7/8', '4/12', '1', '5/8'], a: 0, hint: '3/4 = 6/8.' },
    { t: 'num', q: 'A cycle costs ₹4,000. It is sold at a 10% discount. Selling price in ₹?', a: 3600, unit: '₹', hint: '10% of 4000 is 400.' },
    { t: 'num', q: 'Simple interest on ₹1,500 at 4% a year for 2 years, in ₹?', a: 120, unit: '₹', hint: '1500 × 4 × 2 ÷ 100.' },
    { t: 'num', q: 'A scheme says "1% a day". In 10 days, about how many % does ₹100 grow by (nearest whole number)?', a: 10, unit: '%', hint: '1.01 ten times is about 1.105: roughly 10%. And in a year it would be 3,678%: impossible.' },
  ],
  ut1_science: [
    { t: 'mcq', q: 'Blue litmus turns red in…', opts: ['an acid', 'a base', 'a neutral solution', 'pure water'], a: 0, hint: 'Acid: red. Base: blue.' },
    { t: 'mcq', q: 'Which food is rich in carbohydrates?', opts: ['Rice', 'Paneer', 'Dal', 'Egg white'], a: 0, hint: 'Energy-giving cereals.' },
    { t: 'mcq', q: 'Which of these is a good conductor of electricity?', opts: ['Copper', 'Rubber', 'Plastic', 'Wood'], a: 0, hint: 'Metals conduct.' },
    { t: 'tf', q: 'Plants take in oxygen to make food by photosynthesis.', a: false, hint: 'They take in carbon dioxide and give out oxygen.' },
    { t: 'tf', q: 'A bulb glows only when the circuit is closed.', a: true, hint: 'Current needs a complete path.' },
    { t: 'fill', q: 'The tiny pores on leaves are called ____.', opts: ['stomata', 'roots', 'veins', 'petals'], a: 0, hint: 'They let gases in and out.' },
    { t: 'fill', q: 'Lack of vitamin D causes ____.', opts: ['rickets', 'scurvy', 'goitre', 'anaemia'], a: 0, hint: 'Soft, weak bones.' },
    { t: 'fill', q: 'Acid + base gives salt + water. This is ____.', opts: ['neutralisation', 'condensation', 'rusting', 'filtration'], a: 0, hint: 'They cancel each other out.' },
    { t: 'num', q: 'A torch uses 2 cells of 1.5 volts each in series. Total voltage?', a: 3, unit: 'V', hint: 'In series, voltages add.' },
    { t: 'num', q: 'Out of 5 solutions, 2 are acids and 1 is neutral. How many are bases?', a: 2, hint: '5 − 2 − 1.' },
  ],
  ut2_english: [
    { t: 'mcq', q: 'Pick the correct sentence.', opts: ['She don\'t like spam calls.', 'She doesn\'t like spam calls.', 'She not like spam calls.', 'She didn\'t liked spam calls.'], a: 1, hint: 'She + does not.' },
    { t: 'mcq', q: 'The opposite of "genuine" is…', opts: ['fake', 'true', 'honest', 'real'], a: 0, hint: 'A genuine website is real.' },
    { t: 'mcq', q: '"URGENT!! Act now or lose your account!" The writer wants you to feel…', opts: ['panic', 'calm', 'bored', 'proud'], a: 0, hint: 'Scammers rush you.' },
    { t: 'tf', q: '"Its" (without an apostrophe) shows belonging, as in "The kite lost its tail."', a: true, hint: '"It\'s" means "it is".' },
    { t: 'tf', q: 'A message full of spelling mistakes from a "bank" is more likely to be real.', a: false, hint: 'Real banks proof-read.' },
    { t: 'fill', q: 'Kabir and Zoya ____ making a video.', opts: ['are', 'is', 'am', 'was'], a: 0, hint: 'Two people: plural.' },
    { t: 'fill', q: 'I have lived in Palanpur ____ 2019.', opts: ['since', 'for', 'from', 'at'], a: 0, hint: 'A point in time.' },
    { t: 'fill', q: 'Please ____ the link before you click it.', opts: ['check', 'checks', 'checking', 'checked'], a: 0, hint: 'An instruction uses the base verb.' },
    { t: 'num', q: 'How many vowels are in the word "PASSWORD"?', a: 2, hint: 'A and O.' },
    { t: 'num', q: 'How many words are in: "Never share your OTP with anyone"?', a: 6, hint: 'Count them one by one.' },
  ],
  ut2_social: [
    { t: 'mcq', q: 'Palanpur is the headquarters of…', opts: ['Banaskantha district', 'Kutch district', 'Patan district', 'Mehsana district'], a: 0, hint: 'Named after the Banas river.' },
    { t: 'mcq', q: 'Who heads a district\'s administration?', opts: ['District Collector', 'Sarpanch', 'Governor', 'Mayor'], a: 0, hint: 'An IAS officer.' },
    { t: 'mcq', q: 'For a broken streetlight in Palanpur, you complain to the…', opts: ['Nagarpalika', 'Railway', 'Post office', 'Bank'], a: 0, hint: 'The municipality looks after streets.' },
    { t: 'tf', q: 'Banaskantha shares a border with Rajasthan.', a: true, hint: 'North of Gujarat.' },
    { t: 'tf', q: '1930 is the national helpline for reporting cyber fraud.', a: true, hint: 'Call it quickly after money is lost.' },
    { t: 'fill', q: 'Before 1947, Palanpur state was ruled by the Lohani ____.', opts: ['Nawabs', 'Peshwas', 'Chola kings', 'Rajputs'], a: 0, hint: 'Their palace still stands in the city.' },
    { t: 'fill', q: 'The famous Shakti temple in Banaskantha is ____.', opts: ['Ambaji', 'Somnath', 'Dwarka', 'Palitana'], a: 0, hint: 'Near the Aravalli hills.' },
    { t: 'fill', q: 'A gram panchayat is headed by the ____.', opts: ['sarpanch', 'collector', 'mayor', 'MLA'], a: 0, hint: 'Village level.' },
    { t: 'num', q: 'Which number do you dial for an ambulance in Gujarat?', a: 108, hint: 'One-zero-eight.' },
    { t: 'num', q: 'India\'s single emergency number for police, fire and ambulance is…', a: 112, hint: 'Like the European 112.' },
  ],
};
