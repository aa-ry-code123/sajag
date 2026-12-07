// The Reelz feed: short "videos" drawn as gradients and emoji, with creators and captions that feel
// like a real Indian short-video app. Some are fun, some are comparison bait, some are misinformation,
// and HeeraCoin advertises here too (it is the scam behind the main story).
export interface Reel {
  id: string;
  kind: 'fun' | 'compare' | 'fake' | 'ad';
  creator: string;
  verified?: boolean;
  caption: string;
  tags: string;
  sound: string;
  emoji: string;
  bg: [string, string];
  likes: number;
  /** A tiny overlay text burned into the "video". */
  overlay?: string;
}

export const REELS: Reel[] = [
  { id: 'r01', kind: 'fun', creator: 'chai.with.chintan', caption: 'Rating every cutting chai in Palanpur. Raju bhai, 10/10 again 🫖', tags: '#palanpur #chai', sound: 'original audio', emoji: '🫖', bg: ['#f3b04a', '#a2541b'], likes: 18400, overlay: 'stall no. 7' },
  { id: 'r02', kind: 'compare', creator: 'glow.with.tanya', verified: true, caption: 'woke up like this ✨ #nofilter', tags: '#nofilter #morningroutine', sound: 'aesthetic lofi', emoji: '💅', bg: ['#f7c6d9', '#b96b9a'], likes: 412000, overlay: 'filter: Peach Glow 3' },
  { id: 'r03', kind: 'fun', creator: 'kite.kings.gj', caption: 'Uttarayan practice started already. Manjha check! 🪁', tags: '#uttarayan #kites', sound: 'Dhol beat 2.0', emoji: '🪁', bg: ['#4fb0e6', '#f6a623'], likes: 63200 },
  { id: 'r04', kind: 'fake', creator: 'breaking.news.247', caption: 'BIG NEWS: Schools closed for 2 weeks from Monday! Share fast before they delete 🚨', tags: '#breaking #forward', sound: 'news alert', emoji: '🚨', bg: ['#c81d25', '#3a0a0c'], likes: 9100, overlay: 'NO SOURCE' },
  { id: 'r05', kind: 'ad', creator: 'HeeraCoin Official', verified: true, caption: 'Digital diamonds 💎 1% DAILY returns. Palanpur families already earning. Join before it closes!', tags: '#heeracoin #invest', sound: 'Sponsored', emoji: '💎', bg: ['#1d2a6b', '#7ad3ff'], likes: 2300, overlay: 'limited slots' },
  { id: 'r06', kind: 'fun', creator: 'dadi.ki.rasoi', caption: 'Khaman in 10 minutes. My grandson ate 14 pieces.', tags: '#gujaratifood', sound: 'original audio', emoji: '🟨', bg: ['#ffe066', '#e0a21b'], likes: 97000 },
  { id: 'r07', kind: 'compare', creator: 'rich.kid.diaries', caption: 'my birthday gift from papa 🙈 (it\'s my 3rd phone this year)', tags: '#blessed #unboxing', sound: 'trending sound', emoji: '📱', bg: ['#2b2b2b', '#c9a227'], likes: 230000 },
  { id: 'r08', kind: 'fun', creator: 'stepwell.stories', caption: 'Mithi Vav at 6 AM. No one around. Just pigeons and history.', tags: '#mithivav #heritage', sound: 'flute calm', emoji: '🕊️', bg: ['#d8b98a', '#6e5332'], likes: 15400 },
  { id: 'r09', kind: 'fake', creator: 'health.tips.desi', caption: 'Drink hot water with lemon every hour and you will NEVER get sick. Doctors hate this!', tags: '#health #share', sound: 'motivational', emoji: '🍋', bg: ['#c6e86b', '#4d7a1f'], likes: 54000, overlay: 'trust me' },
  { id: 'r10', kind: 'fun', creator: 'cricket.galli', caption: 'One tip one hand. Society rules apply. 🏏', tags: '#gullycricket', sound: 'commentary remix', emoji: '🏏', bg: ['#6fcf97', '#1e6b40'], likes: 72000 },
  { id: 'r11', kind: 'compare', creator: 'topper.aesthetic', caption: '14 hours of study today 📚 sleep is for the weak', tags: '#boards #studygram', sound: 'study with me', emoji: '📚', bg: ['#e7e2d3', '#7d6f55'], likes: 88000 },
  { id: 'r12', kind: 'fun', creator: 'auto.wala.bhavesh', caption: 'Passenger: "Bhaiya, AC chalu karo." Me: 👀', tags: '#autorickshaw #comedy', sound: 'original audio', emoji: '🛺', bg: ['#ffd23d', '#2c7a3f'], likes: 140000 },
  { id: 'r13', kind: 'ad', creator: 'StarMaker Talent', verified: true, caption: 'Kids! Want to be famous? Send your reel + phone number. Free audition, no parents needed 🌟', tags: '#starmaker #audition', sound: 'Sponsored', emoji: '🌟', bg: ['#b8860b', '#3a2a00'], likes: 1200, overlay: 'DM now' },
  { id: 'r14', kind: 'fake', creator: 'viral.video.india', caption: 'This video of a "UFO over Kirti Stambh" is 100% real 😱😱', tags: '#viral #ufo', sound: 'spooky', emoji: '🛸', bg: ['#14213d', '#5c677d'], likes: 31000, overlay: 'edited?' },
  { id: 'r15', kind: 'fun', creator: 'palanpur.diaries', caption: 'Behind the scenes: Zoya fell in the garden lake. Again.', tags: '#palanpurdiaries', sound: 'original audio', emoji: '🎬', bg: ['#e65100', '#ffb74d'], likes: 402 },
  { id: 'r16', kind: 'compare', creator: 'fitfam.vlogs', caption: 'POV: you finally have abs at 15 💪 what\'s your excuse?', tags: '#fitness #nofilter', sound: 'gym phonk', emoji: '💪', bg: ['#202020', '#e2463c'], likes: 305000, overlay: 'edited in app' },
];
