import type { Npc } from './types';

const SKIN = { a: '#f1c9a5', b: '#d9a47a', c: '#b97d55', d: '#8d5a3b', e: '#6b4229' };
const HAIR = { black: '#1b1512', brown: '#3b2416', grey: '#9a9a9a', white: '#e8e6e0' };
const UNIFORM_TOP = '#f4f6fb';
const UNIFORM_BOTTOM = '#1f2c55';

export const NPCS: Npc[] = [
  // ---- Gruham (home) ----
  {
    id: 'maa', name: 'Maa (Anjali)', role: 'Your mother, a bank officer who works from home on Fridays',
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
    id: 'principal', name: 'Mr. Venkatesh Rao', role: 'Principal',
    zone: 'school', location: 'reception',
    look: { skin: SKIN.d, hair: HAIR.grey, hairStyle: 'short', top: '#e8e2d0', bottom: '#4b4b55', height: 1.03 },
    personality: 'calm, proud of the school, believes every student can be a protector',
    idle: ['Discipline and curiosity, both are needed.', 'Our Cyber Prahari Club is the pride of this school.'],
  },
  {
    id: 'deshmukh', name: 'Mr. Deshmukh', role: 'Reception and office staff',
    zone: 'school', location: 'reception',
    look: { skin: SKIN.c, hair: HAIR.black, hairStyle: 'short', top: '#8d6e63', bottom: '#3e2723' },
    personality: 'helpful, overworked, gets a hundred SMS a day',
    idle: ['Sign the visitor register, please.', 'My phone will not stop buzzing today.'],
  },
  {
    id: 'meera', name: 'Ms. Meera Iyer', role: 'Computer Science teacher, founder of the Cyber Prahari Club',
    zone: 'school', location: 'computer_lab',
    look: { skin: SKIN.b, hair: HAIR.black, hairStyle: 'long', top: '#00897b', bottom: '#ffb74d' },
    personality: 'sharp, kind, explains with analogies, former security analyst',
    idle: ['Think like a detective, not a target.', 'Every scam has a story. Find the plot hole.'],
  },
  {
    id: 'arjun', name: 'Mr. Arjun Banerjee', role: 'Science teacher',
    zone: 'school', location: 'science_lab',
    look: { skin: SKIN.a, hair: HAIR.brown, hairStyle: 'curly', top: '#ffffff', bottom: '#37474f' },
    personality: 'enthusiastic experimenter, loves evidence and testing claims',
    idle: ['Hypothesis first, conclusion later!', 'Evidence, my friend. Always evidence.'],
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
    id: 'kabir', name: 'Kabir', role: 'Classmate and prankster',
    zone: 'school', location: 'corridor',
    look: { skin: SKIN.b, hair: HAIR.black, hairStyle: 'short', top: UNIFORM_TOP, bottom: UNIFORM_BOTTOM, height: 0.86 },
    personality: 'funny, impulsive, always has a "hack" for free stuff',
    idle: ['Bro, I found a site with free diamonds!', 'Bet you can\'t beat my high score.'],
  },
  {
    id: 'ananya', name: 'Ananya', role: 'Class topper and quiz champion',
    zone: 'school', location: 'library',
    look: { skin: SKIN.a, hair: HAIR.black, hairStyle: 'long', top: UNIFORM_TOP, bottom: UNIFORM_BOTTOM, height: 0.86 },
    personality: 'confident, competitive, secretly anxious about grades',
    idle: ['Quiz finals are next week.', 'I read three newspapers every morning.'],
  },
  {
    id: 'rohan', name: 'Rohan', role: 'Quiet classmate who loves drawing',
    zone: 'school', location: 'garden',
    look: { skin: SKIN.c, hair: HAIR.black, hairStyle: 'curly', top: UNIFORM_TOP, bottom: UNIFORM_BOTTOM, height: 0.84 },
    personality: 'shy, kind, has been withdrawn lately',
    idle: ['...hi.', 'I like drawing birds. They can just fly away.'],
  },
  {
    id: 'zoya', name: 'Zoya', role: 'Classmate, digital artist and AI enthusiast',
    zone: 'school', location: 'classroom_a',
    look: { skin: SKIN.b, hair: HAIR.brown, hairStyle: 'curly', top: UNIFORM_TOP, bottom: UNIFORM_BOTTOM, height: 0.86 },
    personality: 'creative, curious, experiments with every new AI tool',
    idle: ['I made this poster with AI in 10 seconds!', 'Is it still my art if a robot helped?'],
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
