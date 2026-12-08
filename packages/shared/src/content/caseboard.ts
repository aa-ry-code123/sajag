// The Case Board (docs/story.md, "Join the dots"). Clue cards are earned in beats, side stories and phone
// threads; the player pins red string between cards that belong together. Each correct link reveals an
// insight, and enough insights reveal the Black Kite gang's "who's who". Some beats wait for specific
// links (CASE_GATES). The game state (which links are found) lives in world flags, see
// apps/web/src/state/caseboard.ts. The Safe City hotspots (CITY_HOTSPOTS) are cleared by beats and side
// stories, see apps/web/src/state/safecity.ts.
import type { DialogueLine } from './types';

export type CardKind = 'photo' | 'number' | 'upi' | 'screenshot' | 'plate' | 'voice' | 'note' | 'doc';

export interface CaseCard {
  id: string;
  kind: CardKind;
  title: string;
  /** One or two short sentences. */
  text: string;
  /** The "evidence" drawn big on the card: a number, a UPI ID, a plate, a caption... */
  big: string;
  /** Earned when this beat or side story is done, or when this phone message has arrived. */
  from: { beat?: string; side?: string; msg?: string };
  /** Position on the cork board, in % of its width and height (card centre). */
  x: number; y: number;
  /** A red herring: linking it to anything shows this hint. */
  herring?: string;
}

export interface CaseLink {
  id: string;
  a: string; b: string;
  /** What the red string means once found. */
  insight: { title: string; text: string };
  /** Hint shown when the player tries a wrong link from one of these cards. */
  hint: string;
}

export interface GangMember {
  id: string;
  role: string;
  /** Shown until revealed. */
  unknown: string;
  name: string;
  /** Shown once revealed. */
  text: string;
  /** All of these links reveal the member. */
  by: string[];
  /** Not a gang member but a victim they used (shown in a different colour). */
  victim?: boolean;
  /** A place, not a person. */
  place?: boolean;
}

export interface CaseGate {
  /** The beat that waits for these links. */
  beat: string;
  links: string[];
  /** Objective shown in the HUD while the gate is closed. */
  objective: string;
  /** Short question at the top of the Case Board while the gate is open. */
  question: string;
  /** Played once, when the last link of the gate is found. */
  reveal?: DialogueLine[];
}

export const CASE_CARDS: CaseCard[] = [
  // ---- the @sach_bolo mystery (left) ----
  { id: 'c_font', kind: 'note', title: 'Rohan\'s kite-dot font', text: 'Rohan drew our logo himself: a tiny kite flies where the dot on the "i" should be. Nobody else has that font.', big: 'Palanpur Diar🪁es', from: { beat: 's02' }, x: 8, y: 10 },
  { id: 'c_rohan_hack', kind: 'note', title: 'Rohan\'s lost account', text: 'Rohan, very quietly in the lab: "My old Reelz account got hacked in the Diwali holidays. I never got it back."', big: '"hacked in Diwali"', from: { beat: 's03' }, x: 8, y: 38 },
  { id: 'c_unlisted', kind: 'screenshot', title: 'Four minutes after upload', text: 'The first @sach_bolo comment came 4 minutes after we uploaded, while the video was still unlisted. Only the five of us had that link.', big: '🔒 unlisted · 4 min', from: { beat: 's08' }, x: 22, y: 10 },
  { id: 'c_caption', kind: 'screenshot', title: '"Filter queen" caption', text: 'The edited photo of Zoya that @sach_bolo posted had its caption written in the kite-dot font.', big: 'f🪁lter queen 😂', from: { beat: 's09' }, x: 22, y: 38 },
  { id: 'c_diamonds', kind: 'screenshot', title: 'The free-diamonds link', text: 'Kabir remembered: Rohan sent him this "free diamonds generator" months ago, then wrote "don\'t use it, it ate my account".', big: 'fr33-diamondz.xyz', from: { beat: 's10' }, x: 8, y: 66 },
  { id: 'c_meme_frame', kind: 'photo', title: 'The meme\'s raw frame', text: 'The morphed meme of Zoya used a frame from our raw Kirti Stambh footage. It never went online.', big: 'RAW_0412.mp4', from: { beat: 's16' }, x: 22, y: 66 },
  { id: 'c_deleted', kind: 'note', title: '"You don\'t know what he has"', text: 'Rohan deleted all his accounts. That night @sach_bolo posted three times. "You don\'t know what HE has." Who is he?', big: '"what he has"', from: { beat: 's17' }, x: 15, y: 90 },
  // ---- Sameer and the money (middle) ----
  { id: 'c_starfan', kind: 'screenshot', title: 'A very fast fan', text: 'Four minutes after our first teaser, @starmaker.talent liked every single post on the channel.', big: '♥ ×12 @starmaker.talent', from: { beat: 's04' }, x: 38, y: 10 },
  { id: 'c_follows', kind: 'screenshot', title: 'Who @sach_bolo follows', text: 'Didi checked: @sach_bolo follows exactly one account in the whole world.', big: 'Following 1: @starmaker.talent', from: { beat: 's13' }, x: 38, y: 36 },
  { id: 'c_dm', kind: 'screenshot', title: 'Sameer\'s DM', text: '"Talent is patient. My offer stays open, superstar. Keep it a surprise from parents." Signed: Sameer, StarMaker Talent.', big: '"Talent is patient."', from: { beat: 's14' }, x: 52, y: 22 },
  { id: 'c_qr', kind: 'upi', title: 'Raju\'s fake QR', text: 'The sticker someone pasted over Raju\'s real QR paid into this UPI ID. Raju had never heard of it.', big: 'smk.collect@okpay', from: { beat: 's05' }, x: 52, y: 50 },
  { id: 'c_heera_upi', kind: 'upi', title: 'HeeraCoin deposit page', text: 'Nilesh\'s HeeraCoin "deposit" page. Signed "Sameer, Senior Relationship Manager". Pay to:', big: 'smk.collect@okpay', from: { beat: 's11' }, x: 38, y: 64 },
  { id: 'c_wifi', kind: 'screenshot', title: 'The "free" station Wi-Fi', text: 'At the Junction, the free Wi-Fi that wanted our Reelz password was called this.', big: '📶 SMK_Free_WiFi', from: { beat: 's15' }, x: 62, y: 72 },
  { id: 'c_bunty', kind: 'doc', title: 'Karan\'s bank statement', text: '"Easy Earn Bunty" rented Karan\'s account. ₹49,000 came in from 31 people, including "NILESH P.", and all of it went out to one UPI.', big: '31 deposits → smk.collect', from: { beat: 's30' }, x: 48, y: 86 },
  // ---- the street (right) ----
  { id: 'c_scooter', kind: 'photo', title: 'The snatchers\' scooter', text: 'Bhavesh Bhai drew it on a ticket: no plate at the back, and a sticker on the mudguard.', big: '🛵 black kite sticker', from: { beat: 's28' }, x: 70, y: 10 },
  { id: 'c_warn1', kind: 'screenshot', title: 'The first warning', text: '"Kids who play police lose their phones too. Stop filming." A black kite is drawn over the station photo.', big: '"Stop filming." 🪁', from: { msg: 'w1' }, x: 86, y: 10 },
  { id: 'c_cab_plate', kind: 'plate', title: 'The fake cab', text: 'Sameer\'s "free ride" sent a silver car. The app said GJ 08 AB 4521. The car said:', big: 'GJ 08 KP 0711', from: { beat: 's29' }, x: 72, y: 36 },
  { id: 'c_gate_photo', kind: 'photo', title: 'The school-gate photo', text: 'Patang Raja\'s threat: our school gate at 1:40, shot from a car window. Zoya spotted a reflection in the glass.', big: 'reflection: GJ 08 KP 07··', from: { msg: 'w3' }, x: 88, y: 36 },
  { id: 'c_skimmer', kind: 'photo', title: 'ATM CCTV still', text: 'The man who fitted the skimmer on the Nagar Bank ATM got into a silver car that waited 40 minutes outside.', big: '🏧 car: GJ 08 KP 0711', from: { beat: 's31' }, x: 72, y: 60 },
  { id: 'c_rto', kind: 'doc', title: 'RTO registry check', text: 'GJ 08 KP 0711 belongs to a tractor in Deesa: a cloned plate. A camera saw the silver car on the goods-yard road at 11:10 PM, three nights running.', big: 'goods-yard road · 11:10 PM', from: { beat: 's32' }, x: 88, y: 62 },
  { id: 'c_voice', kind: 'voice', title: 'Patang Raja\'s voice note', text: 'A robot voice: "Talent is patient. Kaali Patang flies high." Behind it, faintly: a train horn, two long and one short.', big: '🎤 0:19 · train horn', from: { msg: 'w5' }, x: 92, y: 86 },
  // ---- the call centre (bottom) ----
  { id: 'c_kyc_number', kind: 'number', title: 'The pension KYC caller', text: 'The "pension KYC" call to Dadaji at Mithi Vav came from this number.', big: '+91 98XXX XX413', from: { beat: 's08' }, x: 64, y: 90 },
  { id: 'c_cbi', kind: 'number', title: 'The "CBI officer"', text: 'The midnight "digital arrest" video call came from this number.', big: '+91 98XXX XX413', from: { beat: 's24' }, x: 78, y: 86 },
  // ---- red herrings ----
  { id: 'c_salim', kind: 'note', title: 'Salim Bhai\'s box of phones', text: 'Mobile Point has a box of phones with no bills that people wanted "unlocked". Eleven this month, all from the station side.', big: '📦 11 phones, no bill', from: { beat: 's20' }, x: 58, y: 4,
    herring: 'Salim Bhai is the one who REFUSED to unlock those phones and wrote down every IMEI for the police. A shop that helps the police isn\'t the gang.' },
  { id: 'c_newgirl', kind: 'screenshot', title: 'riya_13_newgirl', text: 'A "new girl" account that wanted our numbers. Made yesterday, follows 900 kids.', big: '👋 riya_13_newgirl', from: { msg: 'p_stranger' }, x: 30, y: 90,
    herring: 'A creepy fake profile, but nothing connects it to the others: no kite, no smk, no shared number. Not every bad account is the gang. Block, report, move on.' },
];

export const CASE_LINKS: CaseLink[] = [
  // Act 1 gate: the Black Kite
  { id: 'l_kite', a: 'c_scooter', b: 'c_warn1',
    insight: { title: 'The Black Kite', text: 'The snatchers\' sticker and the warning\'s watermark are the same black kite. Not a prankster: a gang. Kaali Patang.' },
    hint: 'Look for the same mark. Where else have you seen a black kite?' },
  // optional, Act 1-2
  { id: 'l_watch', a: 'c_starfan', b: 'c_follows',
    insight: { title: 'StarMaker is watching', text: '@starmaker.talent liked everything in four minutes, and it is the only account @sach_bolo follows.' },
    hint: 'One account name keeps turning up in our notifications.' },
  { id: 'l_smk_wifi', a: 'c_wifi', b: 'c_qr',
    insight: { title: 'SMK = StarMaKer', text: 'SMK_Free_WiFi at the station, smk.collect on Raju\'s QR. The same three letters: S-M-K.' },
    hint: 'Three letters keep repeating. Find them in a UPI ID.' },
  // Act 2 gate: who is behind HeeraCoin?
  { id: 'l_smk', a: 'c_qr', b: 'c_heera_upi',
    insight: { title: 'One account: smk.collect', text: 'Raju\'s fake QR and the HeeraCoin deposit page pay into the very same UPI ID.' },
    hint: 'Compare where the money goes. Two cards share the same UPI ID.' },
  { id: 'l_sameer', a: 'c_heera_upi', b: 'c_dm',
    insight: { title: 'Sameer wears two masks', text: 'The "Senior Relationship Manager" of HeeraCoin and the "talent manager" of StarMaker are the same Sameer.' },
    hint: 'Who signs the HeeraCoin page? Where else did that name write to us?' },
  { id: 'l_strings', a: 'c_deleted', b: 'c_follows',
    insight: { title: 'Someone holds the strings', text: 'Rohan is terrified of "him", and @sach_bolo follows only StarMaker. Whoever "he" is, he lives behind that account.' },
    hint: 'Rohan is scared of a "he". Which card points at a person behind the posts?' },
  // Act 3 gate: who types @sach_bolo?
  { id: 'l_font', a: 'c_font', b: 'c_caption',
    insight: { title: 'Our own font', text: 'The @sach_bolo caption uses the kite-dot font. Only our editor makes it.' },
    hint: 'Look closely at the letters. Which two cards share a special "i"?' },
  { id: 'l_inside', a: 'c_unlisted', b: 'c_meme_frame',
    insight: { title: 'Someone inside the crew', text: 'The unlisted link and the raw footage: only someone with our project files had both.' },
    hint: 'Two things that never went public. Who had them?' },
  { id: 'l_hack', a: 'c_rohan_hack', b: 'c_diamonds',
    insight: { title: 'How Rohan was caught', text: 'The free-diamonds site stole Rohan\'s account in Diwali. Whoever owns that site got his password, and his private videos.' },
    hint: 'Rohan lost an account. Which link "ate" it?' },
  // Act 3 gate: the who's who
  { id: 'l_plate', a: 'c_cab_plate', b: 'c_gate_photo',
    insight: { title: 'The car at the gate', text: 'The school-gate photo was taken from the fake cab: the reflection shows GJ 08 KP 07.' },
    hint: 'Half a number plate. Which card has the whole one?' },
  { id: 'l_car', a: 'c_cab_plate', b: 'c_skimmer',
    insight: { title: 'One silver car', text: 'The fake cab and the ATM skimmer\'s getaway car: the same plate, GJ 08 KP 0711.' },
    hint: 'A plate number appears on more than one card.' },
  { id: 'l_clone', a: 'c_skimmer', b: 'c_rto',
    insight: { title: 'A cloned plate', text: 'The plate belongs to a tractor in Deesa. The silver car is hiding behind a stolen number, and it drives to the goods yard every night.' },
    hint: 'Who could tell us whose plate that really is?' },
  { id: 'l_yard', a: 'c_voice', b: 'c_rto',
    insight: { title: 'Godown 7', text: 'The 11:10 goods train horn in the voice note, and the car on the goods-yard road at 11:10. Dadaji knows the crossing: Godown 7.' },
    hint: 'Listen to the background of the voice note. What time does that sound happen?' },
  { id: 'l_caller', a: 'c_kyc_number', b: 'c_cbi',
    insight: { title: 'One call centre', text: 'The pension KYC caller and the "CBI officer" used the same number. One call centre, many costumes.' },
    hint: 'Compare the phone numbers.' },
  { id: 'l_mule', a: 'c_bunty', b: 'c_heera_upi',
    insight: { title: 'The mule accounts', text: 'HeeraCoin victims\' money passed through students\' rented accounts on its way to smk.collect.' },
    hint: 'Follow the money: where did the 31 deposits go?' },
  { id: 'l_raja', a: 'c_voice', b: 'c_dm',
    insight: { title: 'Patang Raja is Sameer', text: '"Talent is patient." The scary robot boss and the friendly talent manager use the same words. One man, two voices.' },
    hint: 'Read the words, not the voice. Who else says exactly that?' },
];

export const GANG: GangMember[] = [
  { id: 'raja', role: 'The boss', unknown: '"Patang Raja": a robot voice nobody has seen', name: 'Patang Raja = Sameer', text: 'The scary boss and the friendly face were one man with a voice-changer.', by: ['l_raja'] },
  { id: 'sameer', role: 'The friendly face', unknown: 'Someone who signs very friendly messages', name: 'Sameer Bhai', text: 'StarMaker Talent and HeeraCoin. Flattery for kids, "digital diamonds" for parents.', by: ['l_sameer'] },
  { id: 'callers', role: 'The call centre', unknown: 'Voices on the phone: bank, pension, police...', name: 'The call-centre crew', text: 'Fake KYC, fake bank alerts, fake "CBI officers". One number: 98XXX XX413.', by: ['l_caller'] },
  { id: 'snatchers', role: 'The street crew', unknown: 'Two helmets on a scooter', name: 'The scooter crew', text: 'They snatch phones near the Junction. The SIMs feed the scams the same night.', by: ['l_kite'] },
  { id: 'skimmers', role: 'The car crew', unknown: 'A silver car', name: 'The cloned-car crew', text: 'Fake cabs and ATM skimmers, in one silver car with a stolen plate.', by: ['l_car', 'l_clone'] },
  { id: 'mules', role: 'The recruiter', unknown: 'An "easy money" ad for students', name: 'Easy Earn Bunty', text: 'Rents students\' bank accounts to hide where the money goes.', by: ['l_mule'] },
  { id: 'hideout', role: 'The hideout', unknown: 'Somewhere in Palanpur', name: 'Godown 7, goods yard', text: 'Behind the railway goods yard, where the 11:10 train brakes.', by: ['l_yard'], place: true },
  { id: 'puppet', role: '@sach_bolo', unknown: 'An anonymous account', name: 'Rohan: forced, not a member', text: 'Sameer stole Rohan\'s account and videos and forced him to post. Rohan is a victim.', by: ['l_font', 'l_inside', 'l_hack'], victim: true },
];

export const CASE_GATES: CaseGate[] = [
  { beat: 's09', links: ['l_kite'],
    objective: 'Connect the dots on your Case Board: who sent that warning? Find the same mark on two clues.',
    question: 'Who sent the warning? Find the same mark on two clues.' },
  { beat: 's18', links: ['l_smk', 'l_sameer'],
    objective: 'Connect the dots on your Case Board: who is behind HeeraCoin? Follow the money.',
    question: 'Who is behind HeeraCoin? Follow the money, then the name.' },
  { beat: 's22', links: ['l_font', 'l_inside', 'l_hack'],
    objective: 'Connect the dots on your Case Board: who types the @sach_bolo posts, and why?',
    question: 'Who types the @sach_bolo posts? The font, the private link, the lost account.',
    reveal: [] /* filled with REVEAL by the game (saga.ts) */ },
  { beat: 's33', links: ['l_car', 'l_clone', 'l_yard', 'l_caller', 'l_mule', 'l_raja'],
    objective: 'Connect the dots on your Case Board: Kaali Patang\'s who\'s who, and where they hide.',
    question: 'The whole gang: the car, the hideout, the callers, the mules, and the boss.',
    reveal: [
      { speaker: 'player', text: '(The silver car, the cloned plate, the goods yard. The same number for the pension call and the "CBI officer". Bunty\'s mule accounts. And "talent is patient".)' },
      { speaker: 'player', text: '(Patang Raja and Sameer Bhai are the same man. And they\'re in Godown 7.)' },
      { speaker: 'inspector', text: '(phone) You\'ve finished the board? Send me a photo. ...Beta. That\'s it. That\'s the whole gang. Come to the station tonight, with your parents.' },
    ] },
];

export type HotspotKind = 'cyber' | 'physical';
export interface CityHotspot {
  id: string;
  kind: HotspotKind;
  label: string;
  /** What is going on there, before it is cleared. */
  text: string;
  /** World location id; dx/dz nudge it on the map so two hotspots at one place don't overlap. */
  location: string; dx?: number; dz?: number;
  /** The beat or side story that clears it. */
  clearedBy: string;
}

/** Safe City: crime around Palanpur, both online and on the street. Each is cleared by a beat or side story. */
export const CITY_HOTSPOTS: CityHotspot[] = [
  { id: 'h_qr', kind: 'cyber', label: 'Fake QR stickers', text: 'Payment QR codes on food stalls are being swapped.', location: 'food_street', clearedBy: 's05' },
  { id: 'h_pension', kind: 'cyber', label: 'Pension KYC calls', text: 'Elders get "your pension stops today" calls and SMS.', location: 'mithi_vav', clearedBy: 's08' },
  { id: 'h_diamonds', kind: 'cyber', label: '"Free diamonds" site', text: 'A game hack that steals accounts is going round the arcade.', location: 'game_zone', clearedBy: 's10' },
  { id: 'h_wifi', kind: 'cyber', label: 'Fake station Wi-Fi', text: 'A "free" Wi-Fi and a charging kiosk at the Junction steal logins.', location: 'bus_stand', dx: -6, clearedBy: 's15' },
  { id: 'h_cab', kind: 'cyber', label: 'Fake cab app', text: 'A "free ride" app and a silver car with the wrong plate.', location: 'auto_stand', clearedBy: 's29' },
  { id: 'h_mule', kind: 'cyber', label: 'Money-mule recruiters', text: 'Students are offered ₹500 a week to "rent" their bank accounts.', location: 'bank', dx: -5, clearedBy: 's30' },
  { id: 'h_skimmer', kind: 'physical', label: 'ATM skimmer', text: 'Cards are being copied at the Nagar Bank ATM.', location: 'bank', dx: 5, clearedBy: 's31' },
  { id: 'h_echallan', kind: 'cyber', label: 'Fake e-challans', text: 'Drivers get fake traffic-fine links by SMS.', location: 'police', clearedBy: 's32' },
  { id: 'h_heera', kind: 'cyber', label: 'HeeraCoin', text: '"1% a day" digital diamonds are eating the bazaar\'s savings.', location: 'heera_bazaar', clearedBy: 's26' },
  { id: 'h_callcentre', kind: 'cyber', label: 'Scam call centre', text: 'Somewhere in the city, a room full of SIM cards never stops calling.', location: 'bus_stand', dx: -30, dz: -24, clearedBy: 's33' },
  { id: 'h_snatch', kind: 'physical', label: 'Phone snatching', text: 'Two helmets on a scooter grab phones near the Junction.', location: 'bus_stand', dx: 6, dz: 6, clearedBy: 's33' },
  { id: 'h_luckydraw', kind: 'cyber', label: 'Lucky-draw forwards', text: 'Fake festival lucky draws spread through the market.', location: 'market', clearedBy: 'q02' },
  { id: 'h_temple', kind: 'cyber', label: 'Fake temple donations', text: 'A fake donation page uses the temple\'s photos.', location: 'temple', clearedBy: 'q05' },
  { id: 'h_shop', kind: 'cyber', label: 'Fake phone shop', text: '"iPhone for ₹4,999" ads that never deliver.', location: 'mall', clearedBy: 'q11' },
  { id: 'h_recovery', kind: 'cyber', label: '"Recovery agents"', text: 'Scam victims are scammed again by fake money-recovery agents.', location: 'papa_workshop', clearedBy: 'q18' },
  { id: 'h_tout', kind: 'physical', label: 'Ticket tout', text: 'A tout sells fake "confirmed" tickets outside the station.', location: 'bus_stand', dx: 12, dz: -4, clearedBy: 'q19' },
  { id: 'h_cycles', kind: 'physical', label: 'Stolen bicycles', text: 'Cycles vanish from the Kirti Stambh stand and reappear online.', location: 'kirti_stambh', clearedBy: 'q20' },
];

/** The beat that gives the award once the gang is gone and every hotspot is clear. */
export const AWARD_BEAT = 's34';
/** The takedown beat. */
export const TAKEDOWN_BEAT = 's33';
