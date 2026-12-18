// All SAJAG text lives here, the same as the Kinetiq site and the SAJAG_Project_Docs folder.

export const SAJAG_URL = 'https://sajag-game.vercel.app'
export const SAJAG_REPO = 'https://github.com/aa-ry-code123/sajag'

export type Feature = { value: string; title: string; text: string }

export const sajag = {
  name: 'SAJAG',
  native: 'सजग',
  statusLabel: 'Live now · play in your browser',
  tagline: 'A 3D story game where children live through the internet, safely.',
  summary:
    'A child gets their first phone in a small Indian town, and the internet happens to them: fake prizes, mean comments, strangers in game chats, a deepfake call that sounds like Papa. They make real choices, and the story remembers.',
  facts: ['Ages 8–16', '6 languages', '34 chapters', 'Free, works offline'],
  features: [
    { value: 'world', title: 'A whole town', text: 'Home, school, market, railway station, Cyber Cell and an airstrip. Walk, cycle, drive or fly, with 44 characters who remember what you did.' },
    { value: 'story', title: '34 chapters', text: 'Three acts on privacy, scams, bullying, deepfakes and well-being, each played as a mission, never a quiz.' },
    { value: 'saathi', title: 'Saathi, the AI friend', text: 'Checks messages, rewrites angry words kindly and runs a feelings check-in. AI writes words; fixed rules decide what is right.' },
    { value: 'endings', title: 'Four endings', text: 'Your kind and unkind choices come back later and decide which of four endings you earn.' },
    { value: 'extension', title: 'Companion extension', text: 'Safe practice drills in the real browser, after a parent pairs it. It never reads page text, forms or URLs.' },
    { value: 'parents', title: 'For parents', text: 'A locked Data Center with skills, gaps and well-being, behind its own password. Labels and counts only, never the child’s words.' },
  ] as Feature[],
}

export const faqs = [
  { value: 'what', question: 'What is SAJAG?', answer: 'A free 3D story game for children aged 8 to 16 about staying safe and kind online. SAJAG (सजग) means alert, watchful, wide awake.' },
  { value: 'cost', question: 'What does SAJAG cost?', answer: 'Nothing. It plays free in any modern browser on a phone, tablet or computer, and can be installed as an app that also works offline.' },
  { value: 'who', question: 'Who is SAJAG for?', answer: 'Children aged 8 to 16, with a parent or guardian who creates the family account. Up to 8 children can play under one account, and they never need an email address.' },
  { value: 'privacy', question: 'Does SAJAG read children’s chats?', answer: 'No. SAJAG stores labels and counts, never what a child types. There are no ads and no chat with strangers.' },
  { value: 'languages', question: 'Which languages does SAJAG speak?', answer: 'English, Hindi, Bengali, Marathi, Telugu and Tamil. Menus, the in-game phone and headings change language; the story dialogue is in English for now.' },
  { value: 'parents-see', question: 'What can parents see?', answer: 'A locked Data Center shows progress, mistakes, learning gaps and advice, behind its own password that locks after 15 minutes.' },
  { value: 'ai', question: 'Does SAJAG need AI?', answer: 'No. All scoring runs on fixed, transparent rules. AI is only an optional helper that explains mistakes, and the child’s name is never sent to it.' },
  { value: 'extension', question: 'What does the Companion extension do?', answer: 'It shows short practice drills on everyday websites in desktop Chrome, Edge or Brave. Never on banking, payment, email, login or government pages, and never between 10 PM and 6 AM.' },
  { value: 'help', question: 'Where can a child get help right now?', answer: 'In India, call 1930 to report cyber fraud, report online crime at cybercrime.gov.in, or call Childline on 1098.' },
]
