import type { Npc } from './types';

const SKIN = { a: '#f1c9a5', b: '#d9a47a', c: '#b97d55', d: '#8d5a3b', e: '#6b4229' };
const HAIR = { black: '#1b1512', brown: '#3b2416', grey: '#9a9a9a', white: '#e8e6e0' };
const UNIFORM_TOP = '#f4f6fb';
const UNIFORM_BOTTOM = '#1f2c55';

export const NPCS: Npc[] = [
  // ---- Gruham (home) ----
  {
    id: 'maa', name: 'Maa (Sunita)', role: 'Your mother, an officer at Nagar Bank who works from home on Fridays',
    zone: 'home', location: 'kitchen',
    look: { skin: SKIN.b, hair: HAIR.black, hairStyle: 'bun', top: '#c2185b', bottom: '#f0c05a' },
    personality: 'warm, busy, practical; trusts official-sounding calls a little too quickly',
    idle: ['Beta, have you eaten?', 'Don\'t forget your tiffin!', 'Your Dadaji is asking for you.'],
  },
  {
    id: 'papa', name: 'Papa (Rajesh)', role: 'Your father, a civil engineer who loves gadgets',
    zone: 'home', location: 'living',
    look: { skin: SKIN.c, hair: HAIR.black, hairStyle: 'short', top: '#2f6f8f', bottom: '#3a3a44' },
    personality: 'cheerful, tech-curious, never changes default passwords',
    idle: ['India needs 30 runs off 12 balls!', 'Who changed the TV remote batteries?', 'This router has been running since 2019. Still works!'],
  },
  {
    id: 'didi', name: 'Priya Didi', role: 'Your elder sister, Class 12, loves fashion reels and online sales',
    zone: 'home', location: 'didi_room',
    look: { skin: SKIN.b, hair: HAIR.black, hairStyle: 'long', top: '#7e57c2', bottom: '#263238', height: 1.02 },
    personality: 'smart, funny, a bit impulsive with deals',
    idle: ['Don\'t touch my ring light.', 'Big Diwali sale starts tonight!', 'Have you seen my earphones?'],
  },
  {
    id: 'dadaji', name: 'Dadaji', role: 'Your grandfather, retired schoolteacher, newest member of five family WhatsApp groups',
    zone: 'home', location: 'dadaji_room',
    look: { skin: SKIN.c, hair: HAIR.white, hairStyle: 'bald', top: '#f5f0e1', bottom: '#f5f0e1', height: 0.96 },
    personality: 'wise, loving, forwards every "good morning" and "breaking news" message',
    idle: ['In my day, news came on paper.', 'Come, sit. Tell me about school.', 'This phone is very clever. Too clever.'],
  },

  // ---- Shri Ram Vidyalaya (school) ----
  {
    id: 'principal', name: 'Veena Ma\'am', role: 'Principal (Mrs. Veena Kulkarni)',
    zone: 'school', location: 'principal_office',
    look: { skin: SKIN.c, hair: HAIR.grey, hairStyle: 'bun', top: '#8e2443', bottom: '#8e2443', height: 0.98 },
    personality: 'calm, firm, proud of every student; believes every child can protect their family',
    idle: ['Discipline and curiosity, both are needed.', 'Our Cyber Prahari Club is the pride of this school.', 'Is your homework done, or is it still "loading"?'],
  },
  {
    id: 'deshmukh', name: 'Mr. Deshmukh', role: 'Reception and office staff',
    zone: 'school', location: 'reception',
    look: { skin: SKIN.c, hair: HAIR.black, hairStyle: 'short', top: '#8d6e63', bottom: '#3e2723' },
    personality: 'helpful, overworked, gets a hundred SMS a day',
    idle: ['Sign the visitor register, please.', 'My phone will not stop buzzing today.'],
  },
  {
    id: 'meera', name: 'Vishal Sir', role: 'Computer teacher (Mr. Vishal Mehta), runs the Cyber Prahari Club',
    zone: 'school', location: 'computer_lab',
    look: { skin: SKIN.b, hair: HAIR.black, hairStyle: 'short', top: '#2e6f8e', bottom: '#3b3f4a', height: 1.03 },
    personality: 'sharp, kind, explains with analogies, worked in a bank security team before teaching',
    idle: ['Think like a detective, not a target.', 'Every scam has a story. Find the plot hole.'],
  },
  {
    id: 'arjun', name: 'Anjali Ma\'am', role: 'Science teacher (Ms. Anjali Verma)',
    zone: 'school', location: 'science_lab',
    look: { skin: SKIN.a, hair: HAIR.black, hairStyle: 'long', top: '#ffffff', bottom: '#5c6bc0' },
    personality: 'enthusiastic experimenter, loves evidence and testing claims',
    idle: ['Hypothesis first, conclusion later!', 'Evidence, my friend. Always evidence.'],
  },
  {
    id: 'divyesh', name: 'Divyesh Sir', role: 'Maths teacher (Mr. Divyesh Patel), your class teacher for 7 B',
    zone: 'school', location: 'maths_room',
    look: { skin: SKIN.b, hair: HAIR.black, hairStyle: 'short', top: '#f1e3c4', bottom: '#5d4037', height: 1.0 },
    personality: 'patient, funny, turns everything into a number puzzle; counts the odds of every "lucky prize"',
    idle: ['If a prize is 1 in a crore, why did YOU win it twice this week?', 'Show your working. Scammers never do.', 'Attendance! Present, Sir? Present.'],
  },
  {
    id: 'fatima', name: 'Mrs. Fatima Sheikh', role: 'Librarian',
    zone: 'school', location: 'library',
    look: { skin: SKIN.b, hair: HAIR.black, hairStyle: 'bun', top: '#5d4037', bottom: '#a1887f' },
    personality: 'quiet, precise, has a source for everything',
    idle: ['Shh. Facts like silence.', 'Who wrote it? When? Why? Those are the three keys.'],
  },
  {
    id: 'gurpreet', name: 'Coach Gurpreet Singh', role: 'Physical Education teacher',
    zone: 'school', location: 'playground',
    look: { skin: SKIN.c, hair: HAIR.black, hairStyle: 'bun', top: '#d32f2f', bottom: '#212121', height: 1.06 },
    personality: 'energetic, motivational, believes sleep is a superpower',
    idle: ['One more lap!', 'Phones down, heads up!', 'Hydrate!'],
  },
  {
    id: 'lakshmi', name: 'Ms. Lakshmi Nair', role: 'School counsellor',
    zone: 'school', location: 'teachers_room',
    look: { skin: SKIN.c, hair: HAIR.black, hairStyle: 'long', top: '#4db6ac', bottom: '#004d40' },
    personality: 'gentle, a great listener, never judges',
    idle: ['My door is always open.', 'Feelings are information. Listen to them.'],
  },
  {
    id: 'ramu', name: 'Ramu Kaka', role: 'Cafeteria owner',
    zone: 'school', location: 'cafeteria',
    look: { skin: SKIN.d, hair: HAIR.grey, hairStyle: 'short', top: '#fff3e0', bottom: '#6d4c41' },
    personality: 'jolly, makes the best samosas, new to UPI',
    idle: ['Garam samosa! Fresh!', 'Pay by UPI, beta, no change today.'],
  },
  {
    id: 'kabir', name: 'Kabir', role: 'Your classmate in 7 B, and the class prankster',
    zone: 'school', location: 'class_7b',
    look: { skin: SKIN.b, hair: HAIR.black, hairStyle: 'short', top: UNIFORM_TOP, bottom: UNIFORM_BOTTOM, height: 0.86 },
    personality: 'funny, impulsive, always has a "hack" for free stuff',
    idle: ['Bro, I found a site with free diamonds!', 'Bet you can\'t beat my high score.'],
  },
  {
    id: 'ananya', name: 'Ananya', role: 'Your classmate in 7 B, topper and quiz champion',
    zone: 'school', location: 'library',
    look: { skin: SKIN.a, hair: HAIR.black, hairStyle: 'long', top: UNIFORM_TOP, bottom: UNIFORM_BOTTOM, height: 0.86 },
    personality: 'confident, competitive, secretly anxious about grades',
    idle: ['Quiz finals are next week.', 'I read three newspapers every morning.'],
  },
  {
    id: 'rohan', name: 'Rohan', role: 'Your classmate in 7 B, quiet and loves drawing',
    zone: 'school', location: 'garden',
    look: { skin: SKIN.c, hair: HAIR.black, hairStyle: 'curly', top: UNIFORM_TOP, bottom: UNIFORM_BOTTOM, height: 0.84 },
    personality: 'shy, kind, has been withdrawn lately',
    idle: ['...hi.', 'I like drawing birds. They can just fly away.'],
  },
  {
    id: 'zoya', name: 'Zoya', role: 'Your classmate in 7 B, digital artist and AI fan',
    zone: 'school', location: 'class_7b',
    look: { skin: SKIN.b, hair: HAIR.brown, hairStyle: 'curly', top: UNIFORM_TOP, bottom: UNIFORM_BOTTOM, height: 0.86 },
    personality: 'creative, curious, experiments with every new AI tool',
    idle: ['I made this poster with AI in 10 seconds!', 'Is it still my art if a robot helped?'],
  },

  // ---- Town ----
  {
    id: 'inspector', name: 'Inspector Kavita Rawat', role: 'Cyber Cell officer at the town police station (the real one)',
    zone: 'town', location: 'police',
    look: { skin: SKIN.c, hair: HAIR.black, hairStyle: 'bun', top: '#b8a06a', bottom: '#8a7550', height: 1.02 },
    personality: 'steady, direct, never in a hurry; explains exactly how real police work',
    idle: ['Real police never ask you to keep secrets from your parents.', 'Lost money? Call 1930 within the first hour. Speed matters.', 'Screenshots, numbers, times. Evidence wins cases.'],
  },
  {
    id: 'postmaster', name: 'Shyam Lal ji', role: 'Postmaster at the India Post office',
    zone: 'town', location: 'post_office',
    look: { skin: SKIN.d, hair: HAIR.grey, hairStyle: 'short', top: '#f5e9c8', bottom: '#6d5c3f', height: 0.98 },
    personality: 'slow, careful, has seen every kind of fake parcel call',
    idle: ['India Post never asks for money on WhatsApp.', 'Parcel stuck in customs? Ha. Not from this office.'],
  },
  {
    id: 'gupta', name: 'Gupta Uncle', role: 'Runs the kirana store in the market',
    zone: 'town', location: 'market',
    look: { skin: SKIN.b, hair: HAIR.grey, hairStyle: 'short', top: '#ffe082', bottom: '#5d4037', height: 1.0 },
    personality: 'chatty, generous with toffees, scans every QR code without looking',
    idle: ['Toffee, beta? Take two.', 'Everything is UPI now. Even the bhajiwala!'],
  },
  {
    id: 'manager', name: 'Mrs. D\'Souza', role: 'Branch manager, Nagar Bank (Maa\'s boss)',
    zone: 'town', location: 'bank',
    look: { skin: SKIN.a, hair: HAIR.brown, hairStyle: 'bun', top: '#1f3a5f', bottom: '#1f3a5f', height: 1.0 },
    personality: 'precise, polite, allergic to anyone asking for a PIN',
    idle: ['The bank will never call you for your OTP or PIN.', 'KYC is done at the branch, not through a link.'],
  },
  {
    id: 'salim', name: 'Salim Bhai', role: 'Runs Mobile Point, the repair shop and cyber café',
    zone: 'town', location: 'mobile_shop',
    look: { skin: SKIN.c, hair: HAIR.black, hairStyle: 'curly', top: '#26a69a', bottom: '#37474f', height: 1.02 },
    personality: 'fast-talking tech wizard with a good heart; hates pirated apps',
    idle: ['Screen guard, cover, charger: all original here.', 'Always log out of the café computer, boss.'],
  },
  {
    id: 'pillai', name: 'Mr. Pillai', role: 'Station master at the bus stand and railway halt',
    zone: 'town', location: 'bus_stand',
    look: { skin: SKIN.d, hair: HAIR.black, hairStyle: 'short', top: '#ffffff', bottom: '#263238', height: 1.0 },
    personality: 'punctual to the second, suspicious of free Wi-Fi and free charging',
    idle: ['The 8:15 is always on time. Unlike some people.', 'Carry your own charger. Free ports are not always free.'],
  },

  // ---- Data Center ----
  {
    id: 'kavach', name: 'KAVACH', role: 'Data Center guardian AI',
    zone: 'datacenter', location: 'datacenter',
    look: { skin: '#9fe8ff', hair: '#45e0c0', hairStyle: 'bald', top: '#13224a', bottom: '#0b1530', height: 1.1 },
    personality: 'polite, formal, protective',
    idle: ['Restricted area. Guardian verification required.'],
  },
];

export const npcById = (id: string) => NPCS.find((n) => n.id === id);
