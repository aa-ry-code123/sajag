// The player's phone. Messages arrive as the story moves on: family chatter, the crew group, the noisy
// class group, Kabir's midnight invites, and scam tests. Scams arrive at night, alone, because that is
// when real scammers strike: the player has to decide with no teacher in the room.
// Story hooks that pull the player to a beat live in Chapter.hook, not here.
import type { Skill } from '../types';
import type { ComposeGoal } from '../kindness';
import { PATANG_RAJA, SACH_BOLO, SAMEER } from './saga';

export interface PhoneThreadDef { name: string; subtitle?: string; color?: string; unknown?: boolean }

export const PHONE_THREADS: Record<string, PhoneThreadDef> = {
  maa: { name: 'Maa', subtitle: 'Family', color: '#c2185b' },
  papa: { name: 'Papa', subtitle: 'Family', color: '#2f6f8f' },
  didi: { name: 'Priya Didi', subtitle: 'Family', color: '#7e57c2' },
  dadaji: { name: 'Dadaji', subtitle: 'Family', color: '#8d6e63' },
  zoya: { name: 'Zoya', subtitle: 'Friend', color: '#e65100' },
  kabir: { name: 'Kabir', subtitle: 'Friend', color: '#1565c0' },
  ananya: { name: 'Ananya', subtitle: 'Friend', color: '#6a1b9a' },
  rohan: { name: 'Rohan', subtitle: 'Friend', color: '#00796b' },
  crew: { name: 'Palanpur Diaries 🎬', subtitle: 'Zoya, Kabir, Ananya, Rohan, you', color: '#d84315' },
  class7b: { name: 'Class 7 B 📚', subtitle: 'Kabir, Ananya, Rohan, Zoya +36', color: '#1f6f4a' },
  vishal: { name: 'Vishal Sir', subtitle: 'Computer teacher · Cyber Prahari Club', color: '#37474f' },
  divyesh: { name: 'Divyesh Sir', subtitle: 'Class teacher, 7 B', color: '#455a64' },
  kavita: { name: 'Inspector Kavita', subtitle: 'Cyber Cell, Palanpur', color: '#283593' },
  sach_bolo: { name: '@sach_bolo', subtitle: 'Reelz · anonymous account', unknown: true, color: '#7a1f3d' },
  sameer: { name: 'Sameer Bhai (StarMaker Talent)', subtitle: 'Reelz DM · ✔ "verified"', unknown: true, color: '#b8860b' },
  unknown: { name: 'Unknown number', subtitle: 'Unknown', unknown: true, color: '#6d6d6d' },
  // the Black Kite gang (docs/story.md): warnings arrive from these
  kite_unknown: { name: '+91 70XXX XX011', subtitle: 'Unknown number', unknown: true, color: '#1b1b1f' },
  patang_bot: { name: 'PatangRaja_bot 🪁', subtitle: 'Reelz DM · no profile photo', unknown: true, color: '#1b1b1f' },
  zoya_hacked: { name: 'zoya.draws ✏️', subtitle: 'Reelz DM', color: '#e65100' },
  bunty: { name: 'Easy Earn Bunty 💸', subtitle: 'WhatsApp · "student income"', unknown: true, color: '#6d6d6d' },
  constable: { name: 'Constable Jadeja', subtitle: 'Junction beat, Palanpur police', color: '#3e4a2a' },
  karan: { name: 'Karan', subtitle: 'Met at Nagar Bank', color: '#00838f' },
  // scam senders
  sms_kyc: { name: 'AX-BNKKYC', subtitle: 'SMS', unknown: true, color: '#6d6d6d' },
  lottery: { name: '+92 3XX XXX 1180', subtitle: 'WhatsApp', unknown: true, color: '#6d6d6d' },
  job: { name: 'HR Neha (Remote Jobs)', subtitle: 'WhatsApp · +84 9XX XXX 221', unknown: true, color: '#6d6d6d' },
  reelz_support: { name: 'Reelz Security Team', subtitle: 'Email · reelz-security-help.co', unknown: true, color: '#6d6d6d' },
  stranger: { name: 'riya_13_newgirl', subtitle: 'Reelz · friend request', unknown: true, color: '#6d6d6d' },
  loan: { name: 'InstaRupee Loan ⚡', subtitle: 'Ad · SMS', unknown: true, color: '#6d6d6d' },
  electricity: { name: 'VM-ELCTBL', subtitle: 'SMS', unknown: true, color: '#6d6d6d' },
  courier: { name: 'VK-DLVRY', subtitle: 'SMS', unknown: true, color: '#6d6d6d' },
  gamer: { name: 'xX_ProSniper_Xx', subtitle: 'Battle Royale X chat', unknown: true, color: '#6d6d6d' },
};

export interface PhoneChoice {
  id: string; label: string; good: boolean; feedback: string;
  /** A follow-up message (a PhoneScript with after: '@then') that arrives right after this choice. */
  then?: string;
  /** Rupees this choice costs (paying a scammer). Taken from the wallet, as much as there is. */
  pay?: number;
}

export interface PhoneScript {
  id: string;
  thread: string;
  /** Delivered once this beat or side story is completed ('start' = from the first day; '@then' = only as a
   *  follow-up to a choice, see PhoneChoice.then). */
  after: string;
  /** Night messages wait until 9 PM or until the player sleeps. */
  night?: boolean;
  text: string;
  skill?: Skill;
  choices?: PhoneChoice[];
  /** A "write a reply" task: the player types an answer; Saathi checks it and gradeCompose() scores it. */
  compose?: { goal: ComposeGoal; prompt: string };
}

const report = (feedback: string): PhoneChoice => ({ id: 'report', label: 'Block & report', good: true, feedback });
const tell = (feedback: string): PhoneChoice => ({ id: 'tell', label: 'Show Maa or Papa', good: true, feedback });

const BASE_SCRIPTS: PhoneScript[] = [
  // ---------------- Day 1 ----------------
  { id: 'p_maa_tiffin', thread: 'maa', after: 'start', text: 'Tiffin is in your bag 🍱 Aloo paratha + extra achaar. Happy birthday beta, best of luck in 7 B! ❤️ Don\'t give your number to everyone.' },
  { id: 'p_dadaji_gm1', thread: 'dadaji', after: 'start', text: '🌅🌸 [Image: sunrise over a railway track, glitter text "SUPRABHAT, have a blessed day"] Jai Shri Krishna beta. First message from my phone to your phone! I typed it myself. 👍👍' },
  { id: 'p_didi_welcome', thread: 'didi', after: 'start', text: 'welcome to having a phone 💀 rule 1: don\'t add me on Reelz. rule 2: don\'t tell Maa what time I sleep. love you bye' },
  { id: 'p_class_noise1', thread: 'class7b', after: 's01', text: 'Kabir: who has maths hw pg 42?? 😭\nAnanya: It\'s pg 44. And it\'s due TOMORROW.\nSomeone: good morning 🌹🌹🌹 [forwarded many times]\nKabir: ananya ur a legend send pic\nAnanya: Do it yourself, Kabir. 🙂' },
  { id: 'p_kyc', thread: 'sms_kyc', after: 's01', night: true, skill: 'phishing',
    text: 'Dear Customer, your bank a/c will be BLOCKED today due to pending KYC. Update PAN immediately: nagarbnk-kyc.in/upd or call 98XXX XX413. -Nagar Bank',
    choices: [
      tell('Maa reads it and laughs. "I work at Nagar Bank. We never send KYC links by SMS. And our address isn\'t nagarbnk-kyc.in." Good call.'),
      { id: 'click', label: 'Open the link and fill PAN', good: false, feedback: 'The page copies Nagar Bank\'s logo and steals whatever you type. Banks never ask for KYC through SMS links.' },
      report('Correct. The link looks like the bank\'s but isn\'t, and "BLOCKED today" is the pressure trick.'),
    ] },
  // ---------------- Act 1 ----------------
  { id: 'p_crew_name', thread: 'crew', after: 's02', text: 'Zoya: PALANPUR DIARIES it is 🎬🎬\nKabir: i still vote "Kabir and Friends"\nAnanya: No.\nRohan: made a logo. kite on the "i" 🪁\nZoya: ROHAN 😍 this is so good' },
  { id: 'p_vishal_club', thread: 'vishal', after: 's03', text: 'Welcome to the Cyber Prahari Club. One rule: you can always ask me, even at 11 PM, even if you think you messed up. Especially then. - Vishal Sir' },
  { id: 'p_kabir_midnight1', thread: 'kabir', after: 's03', night: true, skill: 'wellbeing',
    text: 'BRO. Battle Royale X new season just dropped 🔥🔥 1 match?? only 1 i promise. it\'s 11:40 who sleeps at 11:40',
    choices: [
      { id: 'sleep', label: '"Tomorrow after school. Going to sleep."', good: true, feedback: 'Kabir sends a sad 😭 and then plays alone. You wake up fresh for the Kirti Stambh shoot.' },
      { id: 'play', label: '"Ok ONE match"', good: false, feedback: 'One match became four. It\'s 1:30 AM. Tomorrow\'s shoot will be blurry and yawny.' },
    ] },
  { id: 'p_zoya_shoot', thread: 'zoya', after: 's04', text: 'raw footage looks SO good 😭 sending it to Rohan for editing. promise we blur the faces na, I don\'t want that uncle to be angry lol' },
  { id: 'p_lottery', thread: 'lottery', after: 's04', night: true, skill: 'fraud',
    text: 'CONGRATULATIONS 🎉🎉 Your mobile number has WON ₹25,00,000 in the National Mobile Lucky Draw 2026! To release prize, pay ₹4,999 GST processing to UPI: luckydraw.release@pay. Offer valid 2 hrs only.',
    choices: [
      report('Right. You never entered any lucky draw, the number is foreign, and "pay to receive a prize" is always a scam.'),
      { id: 'pay', label: 'Pay the ₹4,999 fee', good: false, feedback: 'Next they ask for "income tax" of ₹12,000. Then "RBI clearance". There is no prize. There never was.' },
      { id: 'ask', label: 'Reply "is this real?"', good: false, feedback: 'Replying tells them your number is active. They will call you all night. Don\'t reply, just block.' },
    ] },
  { id: 'p_raju_thanks', thread: 'crew', after: 's05', text: 'Kabir: Raju bhai gave us FREE DABELI for catching the fake QR 🥹🥹 best day of my life\nAnanya: You ate three.\nKabir: and i would eat three again' },
  { id: 'p_class_1am', thread: 'class7b', after: 's05', night: true, skill: 'wellbeing',
    text: '(87 unread) Kabir: anyone awake\nSomeone: 🌙🌙\nSomeone: did u see the new reel\nSomeone: GUYS\nSomeone: [sticker] [sticker] [sticker]\n...it\'s 12:58 AM and the group is still buzzing.',
    choices: [
      { id: 'mute', label: 'Mute the group till morning and sleep', good: true, feedback: 'Mute is not rude. Nothing in a 1 AM class group can\'t wait for 7 AM.' },
      { id: 'scroll', label: 'Read all 87 messages', good: false, feedback: 'Forty minutes of stickers later, you\'re wide awake and nothing happened. Energy will be low tomorrow.' },
    ] },
  { id: 'p_didi_meme', thread: 'didi', after: 's06', text: '[Meme: a cat staring at a phone at 3 AM, text "me: I\'ll sleep early tonight. also me:"] ok fine you were right about the phone charging outside. slept at 11 😤 don\'t say anything' },
  { id: 'p_ananya_sorry', thread: 'ananya', after: 's07', text: 'Sorry I panicked about the "exam moved" circular 😣 I forwarded it to my tuition group also. I sent a correction now. Checking the school website first next time. Promise.' },
  { id: 'p_dadaji_kyc', thread: 'dadaji', after: 's08', text: 'Beta I told the whole Senior Citizens group about the pension KYC SMS. Shah uncle had ALREADY clicked. We called the bank together. Your Dadaji is now a cyber teacher 😎👍🙏' },
  // ---------------- Act 2 ----------------
  { id: 'p_zoya_hurt', thread: 'zoya', after: 's09', text: 'thanks for today. I deleted the app for one day. not because they win. just because I wanted to draw instead 🎨 the kite drawing is for you' },
  { id: 'p_reelz_phish', thread: 'reelz_support', after: 's09', night: true, skill: 'phishing',
    text: 'Reelz Security: We received a COPYRIGHT complaint on your channel "Palanpur Diaries". Your account will be DELETED in 12 hours. To appeal, verify your login: reelz-security-help.co/appeal',
    choices: [
      report('Correct. Real Reelz notices come inside the app, not from reelz-security-help.co. And "deleted in 12 hours" is the hurry trick.'),
      { id: 'login', label: 'Verify login on the link', good: false, feedback: 'You just typed the channel password into a stranger\'s page. Good thing 2-step login is on. Change the password now and tell Vishal Sir.' },
      { id: 'crew', label: 'Forward it to the crew to ask', good: true, feedback: 'Ananya replies instantly: "Fake. Check the app\'s own notifications." Asking before clicking is always smart.' },
    ] },
  { id: 'p_kabir_upi', thread: 'kabir', after: 's10', text: 'told Ammi about the ₹1,800 crates 😬 she was angry for 1 hour then made hot chocolate. she changed her PIN and now only she types it. also uninstalled the diamonds site thing. no more 2 AM. ok 1 AM. ok fine 11 PM' },
  { id: 'p_gamer', thread: 'gamer', after: 's10', night: true, skill: 'social_engineering',
    text: 'gg bro ur aim is crazy 🔥 i\'m pro player, i can level ur account to Diamond rank tonight. just send ur login + the OTP that comes. free. don\'t tell ur parents they won\'t understand gaming lol',
    choices: [
      report('Yes. Nobody needs your login or OTP to "help" you. And "don\'t tell your parents" is the biggest red flag of all.'),
      { id: 'send', label: 'Send login and OTP', good: false, feedback: 'The account is gone in minutes, along with everything on it. Tell a parent, and use "forgot password" now.' },
      tell('Papa doesn\'t play games but he knows a trap: "Free help that wants a secret is not free." Correct.'),
    ] },
  { id: 'p_papa_heera1', thread: 'papa', after: 's11', text: 'Beta, at the workshop everyone is talking about this HeeraCoin. Nilesh is already earning 1% daily! Digital diamonds, modern times 💎 Maybe we also try a little? Don\'t tell Maa yet 😄' },
  { id: 'p_ananya_ai', thread: 'ananya', after: 's12', text: 'I made a rule: AI can help me brainstorm, but every fact gets a real source and every sentence is mine. Mrs. Fatima gave me a sticker. I\'m not even embarrassed. ⭐' },
  { id: 'p_job', thread: 'job', after: 's12', night: true, skill: 'fraud',
    text: 'Hello dear 😊 Part-time job for students! Like 3 Reelz videos = ₹150. Earn ₹3,000-5,000 daily from home. To start, join our Telegram task group and pay ₹500 "VIP task" deposit (100% refundable).',
    choices: [
      report('Correct. Real jobs don\'t pay you to like videos, and they never ask you to pay a deposit first.'),
      { id: 'join', label: 'Join and pay ₹500', good: false, feedback: 'You get ₹150 back to build trust. Then the "VIP" tasks need ₹2,000, then ₹8,000. The refund never comes.' },
      tell('Maa: "Easy money from a stranger at midnight? No." She also checks Didi\'s phone. Good instinct.'),
    ] },
  { id: 'p_didi_limits', thread: 'didi', after: 's13', text: 'app timer kicked me out of Reelz at 10 PM 😤😤 ...then I actually revised chemistry. 2 chapters. who am I. thank you bacha 💜 (don\'t tell anyone I said thank you)' },
  { id: 'p_stranger', thread: 'stranger', after: 's13', night: true, skill: 'social_engineering',
    text: '👋 hiii I\'m new in Palanpur, joining 7th std soon! saw ur channel, ur so talented 😍 which school? can we be friends? send ur snap/number, Reelz DMs are boring',
    choices: [
      { id: 'ignore', label: 'Ignore, don\'t accept, block', good: true, feedback: 'The account was made yesterday, has 3 photos and follows 900 kids. Real new classmates meet you at school.' },
      { id: 'number', label: 'Send your number, she seems nice', good: false, feedback: 'The "new girl" now has your number and asks for photos next. Block, tell an adult, and don\'t feel bad: these accounts are built to seem nice.' },
      tell('Maa looks at the profile: "No mutual friends, new account, wants to move to private chat fast. Block." Exactly.'),
    ] },
  { id: 'p_crew_1000', thread: 'crew', after: 's14', text: 'Zoya: 1,000 SUBSCRIBERS 🎉🎉🎉🎉\nKabir: dabeli party. i\'m not asking.\nAnanya: Inspector Kavita said "proud of you" 🥹\nZoya: @Rohan where are you?? 🥺\n(Rohan has left the chat... no wait, he\'s still here. Seen 9:02 PM.)' },
  { id: 'p_kavita_card', thread: 'kavita', after: 's14', text: 'Good work today, Cyber Praharis. Save this number. If any "talent manager" asks for documents, money or secrets, screenshot it and tell your parents. Helpline 1930. Portal: cybercrime.gov.in. - Insp. Kavita Rawat' },
  { id: 'p_dadaji_station', thread: 'dadaji', after: 's15', text: 'Pillai told me you kids found the fake charging kiosk 😂 In my time the only thing stolen at the station was samosas. Proud of you beta. 🚂' },
  { id: 'p_courier', thread: 'courier', after: 's15', night: true, skill: 'phishing',
    text: 'India Post: Your parcel #IN22094 could not be delivered due to incomplete address. Update address + pay ₹25 redelivery fee within 24 hrs: indiapost-redeliver.top',
    choices: [
      report('Right. India Post doesn\'t send .top links or ask for small fees by SMS. The ₹25 is bait for your card details.'),
      { id: 'pay', label: 'Pay ₹25, it\'s small', good: false, feedback: 'The ₹25 page asked for full card details and the OTP. Then ₹18,000 vanished from Maa\'s card. Small fees are the trap.' },
      { id: 'check', label: 'Ask Shyam Lal ji at the post office', good: true, feedback: 'Shyam Lal ji: "No parcel, no fee, no SMS from us. Fake." Checking another way is always right.' },
    ] },
  { id: 'p_class_meme', thread: 'class7b', after: 's16', night: true, skill: 'cyberbullying',
    text: 'Someone: [image] 😂😂😂 Zoya new look\nSomeone: LMAOOO who made this\nSomeone: send in 7 A group also\n(It\'s the morphed meme again, forwarded into the class group.)',
    choices: [
      { id: 'stop', label: 'Don\'t forward. Report it and tell Divyesh Sir', good: true, feedback: 'You report it, and you reply in the group: "This is fake and it\'s not funny. Delete it." Two people delete it within a minute.' },
      { id: 'laugh', label: 'React 😂 so you don\'t look odd', good: false, feedback: 'Every 😂 is a vote to keep it spreading. Zoya sees every reaction. Remove it and report the image.' },
      { id: 'zoya', label: 'Message Zoya: "I\'m with you"', good: true, feedback: 'Zoya: "thank you. really." Supporting the person matters. Report the image too, and tell an adult.' },
    ] },
  { id: 'p_rohan_sorry', thread: 'rohan', after: 's17', skill: 'wellbeing', text: 'sorry for shouting at the lake. it\'s not you. I just can\'t right now.',
    compose: { goal: 'support', prompt: 'Rohan is struggling with something he won\'t talk about. Write him a reply that lets him know you\'re there, without pushing.' } },
  { id: 'p_loan', thread: 'loan', after: 's18', night: true, skill: 'fraud',
    text: '⚡ InstaRupee: Pre-approved loan ₹50,000 in 5 MIN! No documents, no CIBIL. Just install app + allow contacts & gallery access. Students welcome! 💸',
    choices: [
      report('Correct. A loan app that wants your contacts and photos uses them to threaten and shame you later. Real lenders don\'t lend to children.'),
      { id: 'install', label: 'Install, just to see', good: false, feedback: 'The app copies every contact and photo. Weeks later, it messages them all. Uninstall, and tell a parent now. It isn\'t your fault.' },
    ] },
  { id: 'p_divyesh_streak', thread: 'divyesh', after: 's18', text: 'Remember: if a number doubles every 70 days forever, someone is lying. Homework: explain compounding to one adult at home. Yes, I mean your Papa. - D.S.' },
  // ---------------- Act 3 ----------------
  { id: 'p_maa_codeword', thread: 'maa', after: 's19', text: 'Family code word saved. 🔒 Don\'t write it anywhere. If anyone calls in Papa\'s voice, mine or Didi\'s and asks for money: ask for the word. Love you. Also eat the fruit I packed. ALL of it.' },
  { id: 'p_electricity', thread: 'electricity', after: 's19', night: true, skill: 'phishing',
    text: 'Dear Consumer, your electricity connection will be DISCONNECTED tonight at 9:30 PM as previous bill not updated. Contact electricity officer immediately: 9XXXX XX207',
    choices: [
      tell('Papa: "Bill paid on the 5th, see the receipt." The power company never disconnects by SMS at night. Good call.'),
      { id: 'call', label: 'Call the "officer"', good: false, feedback: 'The "officer" asks you to install a screen-sharing app to "update the bill". That gives him your phone. Hang up and tell a parent.' },
      report('Correct. Urgent tonight + a personal mobile number = scam.'),
    ] },
  { id: 'p_salim_update', thread: 'crew', after: 's20', text: 'Ananya: Updated every app from the real app store. Deleted the "Editor Pro" APK. Salim Bhai says hi and also "never install from WhatsApp".\nKabir: salim bhai said my phone has 41 apps i never open 💀\nZoya: Rohan, want help setting up your old laptop? 🙂' },
  { id: 'p_class_van', thread: 'class7b', after: 's20', night: true, skill: 'misinformation',
    text: 'Someone: ⚠️⚠️ URGENT forward to all parents!! White van kidnappers near Shri Ram Vidyalaya, 3 kids missing!! Police confirmed!! [blurry photo of a van] FORWARD TO SAVE CHILDREN 🙏',
    choices: [
      { id: 'pause', label: 'Don\'t forward. Ask: who confirmed this?', good: true, feedback: 'No police name, no news source, a blurry old photo and "forward to all". Pausing is not uncaring. It stops the panic.' },
      { id: 'forward', label: 'Forward to the family group, just in case', good: false, feedback: '"Just in case" is how rumours win. Dadaji\'s group now has 4 crying aunties. Send a correction once you know the truth.' },
    ] },
  { id: 'p_kabir_midnight2', thread: 'kabir', after: 's21', night: true, skill: 'wellbeing',
    text: 'can\'t sleep. the van thing was so scary even tho it\'s fake. 1 match? to calm down? 🎮',
    choices: [
      { id: 'talk', label: '"No game. Want to just talk for 5 min, then sleep?"', good: true, feedback: 'You talk about dabeli and kites for 5 minutes. Kabir: "ok I feel better. gn bro." Games don\'t fix worry. People do.' },
      { id: 'play', label: '"Ok, let\'s play"', good: false, feedback: 'It\'s 2 AM and you\'re both more wired than before. And tomorrow you need to meet Rohan.' },
    ] },
  { id: 'p_rohan_thanks', thread: 'rohan', after: 's22', text: 'I told Mummy and Papa. Mummy cried. Papa just hugged me for a long time. Nobody shouted. Why did I wait so long. thank you for not posting about me.' },
  { id: 'p_kavita_case', thread: 'kavita', after: 's23', text: 'Complaint registered on cybercrime.gov.in and the 1930 team is moving. Rohan\'s evidence is very good because nobody deleted anything. Stay alert tonight: these gangs get desperate when they feel the net. Any "officer" calls, wake your parents. - K.R.' },
  { id: 'p_maa_proud', thread: 'maa', after: 's24', text: 'You did exactly right last night. You woke me. That\'s all you ever have to do. I\'m keeping your phone charging next to mine for a few days, ok? Not punishment. Company. ❤️' },
  { id: 'p_crew_deepfake', thread: 'crew', after: 's25', text: 'Zoya: Divyesh Sir laughed so hard when he saw his watch change hands in the fake 😂\nAnanya: 300 kids now know how to spot a deepfake.\nKabir: i\'m putting "deepfake detective" in my bio\nRohan: can I come to the screening tomorrow? 🪁\nZoya: ROHAN YOU\'RE IN THE CREDITS. obviously 😭' },
  { id: 'p_papa_sorry', thread: 'papa', after: 's26', text: 'Beta, I was proud of my 20 years in diamonds and still I almost fell. You and Maa saved the house. I am going to tell the whole bazaar what happened. No shame. Shame is the scammer\'s weapon. ❤️ - Papa' },
  { id: 'p_dadaji_kites', thread: 'dadaji', after: 's26', text: '🪁🪁 [Image: glitter kites, "HAPPY UTTARAYAN"] Manja is ready, chikki is ready, undhiyu is ready. Phones go in the basket at 8 AM. Dadaji\'s orders! 🙏😄' },
  { id: 'p_vishal_finale', thread: 'vishal', after: 's34', text: 'Cyber Prahari Club, next term: we\'re running workshops for Class 5 and 6, and Dadaji\'s Senior Citizens group asked for one too. I need trainers. Interested? 😊 - Vishal Sir' },
];

// ---------------- The Black Kite: warnings and the people around the gang ----------------
// Warnings are interactive: the right moves are don't reply, don't pay, screenshot, block, tell an adult,
// report on 1930. Wrong moves have consequences in the story (a follow-up message via `then`, money lost
// via `pay`), never violence.
const block = (label: string, feedback: string): PhoneChoice => ({ id: 'tell', label, good: true, feedback });
export const KITE_SCRIPTS: PhoneScript[] = [
  // --- after s28: the first warning ---
  { id: 'p_dadaji_snatch', thread: 'dadaji', after: 's28', text: 'Beta, I am typing from Didi\'s old phone 😅 Shah says thank you for the call, he nearly sent ₹5,000 to "me". Constable Jadeja says I am the fastest complainant of the year. 🚂👍' },
  { id: 'w1', thread: 'kite_unknown', after: 's28', skill: 'social_engineering',
    text: '[Photo: Palanpur Junction auto stand, with a black kite drawn over it in marker]\nSaw you at the station today, little reporter 📷 Kids who play police lose their phones too. Stop filming. 🪁',
    choices: [
      block('Don\'t reply. Screenshot, block, show Papa', 'Papa reads it twice, then calls Constable Jadeja. "You did it right: no reply, proof saved, and you told us." The screenshot goes on your Case Board.'),
      { id: 'reply', label: 'Reply: "We\'re NOT scared of you!"', good: false, then: 'w1b', feedback: 'Replying tells them this number is alive and that they got to you. That\'s exactly what a threat is for.' },
      { id: 'hide', label: 'Delete it and tell nobody', good: false, feedback: 'Deleting it deletes the evidence, and secrecy leaves you alone with the fear. Luckily Zoya got the same message and screenshotted it. Tell Papa in the morning.' },
    ] },
  { id: 'w1b', thread: 'kite_unknown', after: '@then', skill: 'social_engineering',
    text: '😂 brave. We know your channel. We know your school. Next time we won\'t just message. 🪁',
    choices: [
      block('Stop. Screenshot, block, tell Papa now', 'Papa takes the phone, blocks the number and sits with you till you sleep. "They want you scared and alone. You are neither."'),
      { id: 'fight', label: 'Reply with a threat back', good: false, feedback: 'This is the fight they want. Grown-ups and the police deal with them. You just stop replying and tell someone.' },
    ] },
  // --- after s14: a friend's account is hacked ---
  { id: 'w2', thread: 'zoya_hacked', after: 's14', night: true, skill: 'passwords',
    text: 'hiii 🙏 sorry I sent a 6-digit code to ur number by mistake!! pls send it back fast, my account is getting locked 😭😭',
    choices: [
      { id: 'call', label: 'Call Zoya on her real number first', good: true, feedback: 'Zoya, confused: "I\'m at home drawing! I didn\'t send anything." Her account was hacked, and the code was for YOUR account. She resets her password with Vishal Sir.' },
      { id: 'send', label: 'Send the code, she\'s my friend', good: false, then: 'w2b', feedback: 'That code was the key to YOUR account, not hers. A hacked friend\'s account is the most trusted mask there is.' },
      { id: 'ignore', label: 'Don\'t reply, and tell Zoya her account is hacked', good: true, feedback: 'Safe, and kind: Zoya gets her account back before it messages all 300 of her friends.' },
    ] },
  { id: 'w2b', thread: 'zoya_hacked', after: '@then', skill: 'passwords',
    text: '[Reelz Security] New login to "Palanpur Diaries" from an unknown device in another state. Password changed. A post was published: "HeeraCoin 💎 1% daily! Link in bio"',
    choices: [
      { id: 'recover', label: 'Tell Vishal Sir and use the backup codes to recover it now', good: true, feedback: 'Back in 20 minutes thanks to 2-step login and the backup codes. The HeeraCoin post is deleted and every device is logged out. Lesson learned: an OTP is never "sent by mistake".' },
      { id: 'newacc', label: 'Make a new channel and say nothing', good: false, feedback: 'The old channel keeps posting scams to 1,000 people in your name. Tell an adult and recover it.' },
    ] },
  // --- after s16: the school-gate photo ---
  { id: 'w3', thread: 'patang_bot', after: 's16', night: true, skill: 'social_engineering',
    text: '[Photo: the Shri Ram Vidyalaya gate at 1:40 PM, shot through a car window. Faces blurred. One small figure circled in red.]\nWe know when school ends. Stop asking questions about Sameer Bhai. Last warning. — Patang Raja 🪁',
    choices: [
      block('Don\'t reply. Screenshot, show Maa, Papa and Divyesh Sir', 'Maa holds you for a long time. Divyesh Sir tells Veena Ma\'am, and a constable stands at the gate at 1:40 all week. In the photo, Zoya spots a reflection in the window glass: a plate starting GJ 08 KP 07.'),
      { id: 'report', label: 'Report it on 1930 with a parent', good: true, feedback: 'Maa files it with you that night: screenshot, time, account name. The complaint number goes on your Case Board, next to the photo.' },
      { id: 'quit', label: 'Quit the channel and tell no one', good: false, feedback: 'Going silent and alone is exactly what a threat is for. Zoya notices you\'re scared and makes you tell your Maa. Nobody quits. Everybody gets safer.' },
      { id: 'reply', label: 'Reply: "Who are you??"', good: false, then: 'w3b', feedback: 'Every reply tells them you\'re reading and you\'re scared.' },
    ] },
  { id: 'w3b', thread: 'patang_bot', after: '@then', skill: 'social_engineering',
    text: 'Someone who sees everything. 🪁 [typing...] [typing...]',
    choices: [
      block('Stop replying. Screenshot, block, wake Maa', 'Maa reads it, screenshots it again, and reports it on 1930 with you. "Seeing everything" is a costume. They saw one gate, once.'),
      { id: 'more', label: 'Keep asking questions', good: false, feedback: 'They will keep typing as long as you keep reading. Put the phone down and tell an adult.' },
    ] },
  // --- after s30: Bunty wants a "penalty" ---
  { id: 'w4', thread: 'bunty', after: 's30', night: true, skill: 'fraud',
    text: 'Your friend backed out because of YOU. That account was worth ₹50,000 to us. Pay ₹100 "penalty" to bunty.easy@okpay by morning, or your Papa gets a call from "CBI" about his child\'s friend laundering money 😈🪁',
    choices: [
      block('Don\'t pay. Screenshot, block, tell Papa and Inspector Kavita', 'Papa: "A penalty for NOT committing a crime? Ha." Inspector Kavita adds the UPI ID to the case. Paying never ends a threat. It just proves you\'ll pay.'),
      { id: 'pay', label: 'Pay ₹100 so it ends', good: false, pay: 100, then: 'w4b', feedback: 'The ₹100 leaves your wallet. And it doesn\'t end.' },
      { id: 'argue', label: 'Argue: "You can\'t scare me"', good: false, feedback: 'Arguing keeps the conversation going, and that\'s what they need. Screenshot, block, tell.' },
    ] },
  { id: 'w4b', thread: 'bunty', after: '@then', skill: 'fraud',
    text: 'Received 👍 Now ₹500 more by tonight. You paid a mule account, so now you\'re one of us. Don\'t tell anyone, or we tell them first 😈',
    choices: [
      block('Stop paying. Tell Papa and report on 1930 now', 'Papa doesn\'t shout. He reports it on 1930 with you, with the payment screenshot. "You paid once because you were scared. That doesn\'t make you one of them. Telling me makes you one of us."'),
      { id: 'pay2', label: 'Pay again, quietly', good: false, pay: 100, feedback: 'Another ₹100 gone, and tomorrow they\'ll want ₹1,000. Paying never ends it. Tell an adult now; it\'s not your fault.' },
    ] },
  { id: 'p_karan_thanks', thread: 'karan', after: 's30', text: 'Hi, it\'s Karan from the bank. I gave my whole statement to the Cyber Cell today. Feels like putting down a heavy bag. If your friends ever see "easy money for students" ads, send them to me. I\'ll tell them my story. 🙏' },
  // --- after s32: Patang Raja\'s voice note ---
  { id: 'w5', thread: 'patang_bot', after: 's32', skill: 'ai',
    text: '🎤 Voice note · 0:19\n[A deep, robotic voice:] "Little detectives. You talked to the RTO man today. Clever. But talent is patient. Kaali Patang flies high. Stop now."\n(Behind the voice, very faint: a long train horn. Two long, one short.)',
    choices: [
      { id: 'save', label: 'Don\'t reply. Save it, send it to Inspector Kavita, play it to Dadaji', good: true, feedback: 'Dadaji listens three times with his eyes closed. "Two long, one short. That\'s the 11:10 goods train braking at the yard crossing. I gave that signal for thirty years." The voice note goes on your Case Board.' },
      { id: 'voice', label: 'Reply with your own voice note: "We\'re not scared"', good: false, feedback: 'Now they have 20 seconds of YOUR voice. Remember Papa\'s cloned voice? Never send your voice to a scammer.' },
      { id: 'delete', label: 'Delete it. It\'s creepy.', good: false, feedback: 'Deleted is gone, and that horn was a clue. Luckily Rohan\'s phone got the same note and the Cyber Cell kept it. Next time: save, then tell.' },
    ] },
  { id: 'p_constable_plate', thread: 'constable', after: 's32', text: 'Jai Hind beta. Inspector Kavita told me about the cloned plate. My men will watch the goods-yard road. YOU will watch your cycle test. No detective work after dark. - Jadeja' },
  // --- after s33: the network is down ---
  { id: 'w6', thread: 'patang_bot', after: 's33', text: '⚠️ This account has been suspended for violating community guidelines.' },
  { id: 'p_constable_phone', thread: 'constable', after: 's33', text: 'Dadaji\'s phone is at the station, IMEI matched. Sixty phones going home this week. Tell Dadaji to come and collect it, and please, a new pattern. Not an L. 😄' },
  { id: 'p_crew_raid', thread: 'crew', after: 's33', text: 'Kabir: I DIDN\'T FILM THE RAID. I want credit for that.\nAnanya: Credit given. 🏅\nZoya: Rohan are you ok?\nRohan: I slept 9 hours. first time in a month. 🪁\nZoya: 😭😭😭' },
  // --- after s34: the city says thank you ---
  { id: 'p_didi_award', thread: 'didi', after: 's34', text: 'my sibling. a NATIONAL HERO. ok district hero. ok fine I cried a little. don\'t tell anyone. also I put my phone in the basket before you. I WIN 💜' },
  { id: 'p_karan_award', thread: 'karan', after: 's34', text: 'Account unfrozen today. College fees paid. Bunty is in custody. I\'m going to talk at Palanpur College next week about mule accounts. Thank you, Prahari. 🙏' },
];

// ---------------- Saathi: the kindness and safety helper on the Club phones ----------------
// Vishal Sir installs it after the Club starts; from then on the player can check any message (🛡) and
// Saathi reads what the player types before it is sent. Reply tasks use it in the story.
export const SAATHI_SCRIPTS: PhoneScript[] = [
  { id: 'k_saathi_intro', thread: 'vishal', after: 's03',
    text: 'Club update 🛡 I\'ve switched on Saathi on your phone. Tap "Check" under any message and Saathi tells you if it looks like bullying, a rumour, a scam or someone who needs help. When you type a message, Saathi reads it first and warns you if it might hurt someone or shares private details. It\'s a helper, not a boss: you decide. And it never replaces telling a grown-up. - Vishal Sir' },
  { id: 'k_class_directory', thread: 'class7b', after: 's02', skill: 'privacy',
    text: 'Monitor Harsh: making a CLASS DIRECTORY 📋✨ everyone reply with full name + phone number + home address + birthday. Ma\'am didn\'t ask, I\'m just making it for fun 😅\nSomeone: done ✅ [shared their address]\nSomeone: me too',
    compose: { goal: 'private', prompt: 'Reply to the class group. Be friendly, but don\'t share anything private.' } },
  { id: 'k_studio_intro', thread: 'crew', after: 's05',
    text: 'Ananya: idea 💡 between big shoots we post short "What would YOU do?" story episodes on the channel. Saathi can draft one in seconds and we choose the ending.\nZoya: and we check every word before posting!! ✏️\nKabir: i will voice the villain\nAnanya: There is no villain, Kabir. There\'s a lesson.\n(Open the Palanpur Diaries app → New episode)' },
  { id: 'k_zoya_low', thread: 'zoya', after: 's10', night: true, skill: 'cyberbullying',
    text: 'back on the app today. they\'re still leaving mean comments on my drawings. maybe I should just stop posting. maybe they\'re right 😞',
    compose: { goal: 'support', prompt: 'Zoya is feeling low because of the comments. Write back to her.' } },
  { id: 'k_kabir_savage', thread: 'crew', after: 's16', skill: 'cyberbullying',
    text: 'Kabir: whoever made that meme of Zoya, I\'m going to write something SO savage under their post 😡😡 you\'re good with words, write it for me. make it HURT',
    compose: { goal: 'calm', prompt: 'Kabir wants a "savage" reply. Write what you\'ll send to the crew instead.' } },
  { id: 'k_dadaji_van', thread: 'dadaji', after: 's20', skill: 'misinformation',
    text: 'Beta, Sharma aunty sent that WHITE VAN message in our Senior Citizens group. Everyone is scared and forwarding it 😟 You know these things. What should I write to everyone? Type it, I will copy-paste 🙏',
    compose: { goal: 'correct', prompt: 'Write a short, polite message Dadaji can send to his group about the van rumour.' } },
  { id: 'k_kavita_saathi', thread: 'kavita', after: 's14',
    text: 'One more thing. Vishal Sir showed me your Saathi checker. Good habit: check, then tell. But if a message ever scares you, don\'t wait for any app. Wake your parents. - K.R.' },
];

export const PHONE_SCRIPTS: PhoneScript[] = [...BASE_SCRIPTS, ...KITE_SCRIPTS, ...SAATHI_SCRIPTS];

/** Story lines from @sach_bolo, Sameer and Patang Raja (see saga.ts) become night phone messages on these threads. */
export const SAGA_THREADS: Record<string, string> = { [SACH_BOLO]: 'sach_bolo', [SAMEER]: 'sameer', [PATANG_RAJA]: 'patang_bot' };
