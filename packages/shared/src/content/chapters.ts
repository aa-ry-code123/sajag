// The 24 chapters of Shri Ram Vidyalaya. Story: you join the school's Cyber Prahari Club ("cyber guards")
// while a mysterious scammer called Chhalia ("the trickster") targets the town. Each chapter teaches one
// skill through a practical challenge; the finale reveals who Chhalia really is.
import type { Chapter } from './types';

const t = (en: string, hi: string, bn: string, mr: string, te: string, ta: string) => ({ en, hi, bn, mr, te, ta });
const SV = ['Safe', 'Suspicious'];

export const CHAPTERS: Chapter[] = [
  {
    id: 'c01', number: 1, skill: 'privacy', npc: 'meera', location: 'computer_lab',
    title: t('Welcome to the Cyber Prahari Club', 'साइबर प्रहरी क्लब में स्वागत', 'সাইবার প্রহরী ক্লাবে স্বাগতম', 'सायबर प्रहरी क्लबमध्ये स्वागत', 'సైబర్ ప్రహరి క్లబ్‌కు స్వాగతం', 'சைபர் பிரஹரி கிளப்புக்கு வரவேற்பு'),
    summary: 'Learn what personal information is and why it is valuable.',
    intro: [
      { speaker: 'meera', text: 'Welcome to the computer lab! I am Vishal Sir, your computer teacher, and this lab is the home of the Cyber Prahari Club.' },
      { speaker: 'meera', text: 'Someone calling themselves "Chhalia" has been sending tricky messages all over town. We need sharp new guards.' },
      { speaker: 'meera', text: 'Lesson one: your personal information is like the keys to your house. Let\'s sort which details are fine to share and which are keys.' },
    ],
    stages: [{
      engine: 'classify', prompt: 'A new gaming website asks for these details. Which are OK to share and which should stay private?',
      verdicts: ['OK to share', 'Keep private'],
      items: [
        { id: 'p1', kind: 'post', from: 'Sign-up form', body: 'Your favourite colour', answer: 0, flags: [], explain: 'A favourite colour does not help anyone find you or get into your accounts.', skill: 'privacy', difficulty: 1 },
        { id: 'p2', kind: 'post', from: 'Sign-up form', body: 'Your home address and pin code', answer: 1, flags: [], explain: 'Your address tells a stranger exactly where to find you.', skill: 'privacy', difficulty: 1 },
        { id: 'p3', kind: 'post', from: 'Sign-up form', body: 'A gamer nickname that is not your real name', answer: 0, flags: [], explain: 'A nickname protects your identity. Good choice!', skill: 'privacy', difficulty: 1 },
        { id: 'p4', kind: 'post', from: 'Sign-up form', body: 'Your Aadhaar number "for age verification"', answer: 1, flags: [], explain: 'A game never needs your Aadhaar. ID numbers can be misused for fraud.', skill: 'privacy', difficulty: 2 },
        { id: 'p5', kind: 'post', from: 'Sign-up form', body: 'Your school name and class section', answer: 1, flags: [], explain: 'School + class lets a stranger know where you are every weekday.', skill: 'privacy', difficulty: 2 },
        { id: 'p6', kind: 'post', from: 'Sign-up form', body: 'Your mother\'s phone number', answer: 1, flags: [], explain: 'Family phone numbers are used in OTP and "relative in trouble" scams.', skill: 'privacy', difficulty: 2 },
      ],
    }],
    outro: [
      { speaker: 'meera', text: 'Excellent. Remember: if a detail helps someone find you, pretend to be you, or get into your accounts, keep it private.' },
      { speaker: 'meera', text: 'Here is your Prahari badge. Chhalia doesn\'t stand a chance.' },
    ],
    takeaways: ['Address, school, phone numbers and ID numbers are private', 'Use a nickname online', 'Ask "who needs this and why?" before sharing'],
  },
  {
    id: 'c02', number: 2, skill: 'phishing', npc: 'meera', location: 'computer_lab',
    title: t('The Bait in the Inbox', 'इनबॉक्स में चारा', 'ইনবক্সে টোপ', 'इनबॉक्समधील आमिष', 'ఇన్‌బాక్స్‌లో ఎర', 'இன்பாக்ஸில் தூண்டில்'),
    summary: 'Spot phishing emails by their warning signs.',
    intro: [
      { speaker: 'meera', text: 'Chhalia\'s favourite trick is phishing: messages that pretend to be someone you trust, to make you click or share.' },
      { speaker: 'meera', text: 'Tap the warning signs you notice in each email, then decide: safe or suspicious? More signs spotted, more points.' },
    ],
    stages: [{
      engine: 'classify', prompt: 'Check each email in the lab inbox. Tap every warning sign, then decide.',
      verdicts: SV,
      items: [
        { id: 'e1', kind: 'email', from: '[[f1|KBC-Lottery Winner Dept <kbc.prize2026@gmail.com>]]', subject: '[[f2|CONGRATULATIONS!!! You won ₹25,00,000]]', body: 'Dear Lucky Winner, your mobile number was selected in KBC lucky draw. [[f3|Pay ₹4,999 processing fee within 2 hours]] to claim. [[f4|Do not tell anyone]] until prize is credited.', answer: 1,
          flags: [{ id: 'f1', explain: 'A real TV show doesn\'t use a free Gmail address.' }, { id: 'f2', explain: 'You can\'t win a lottery you never entered.' }, { id: 'f3', explain: 'Real prizes never ask you to pay a fee first, and never with a countdown.' }, { id: 'f4', explain: 'Secrecy is a trick so no one can warn you.' }],
          explain: 'Classic lottery scam: a prize you never entered, a fee, urgency and secrecy.', skill: 'phishing', difficulty: 1 },
        { id: 'e2', kind: 'email', from: 'Shri Ram Vidyalaya <office@shriramvidyalaya.edu.in>', subject: 'Annual Day rehearsal schedule', body: 'Dear students, rehearsals for Annual Day will be held in the auditorium from Monday, 3:00 to 4:30 pm. Please bring your costumes. Regards, School Office.', answer: 0,
          flags: [], explain: 'Expected sender, the school\'s real domain, no links, no pressure, no request for information. This one is safe.', skill: 'phishing', difficulty: 1 },
        { id: 'e3', kind: 'email', from: '[[g1|Netflix Support <billing@netfIix-account.co>]]', subject: 'Your membership is on hold', body: 'We couldn\'t process your last payment. [[g2|Update your card details within 24 hours]] or your account will be [[g3|permanently deleted]]. [[g4|Click here: bit.ly/nf-upd8]]', answer: 1,
          flags: [{ id: 'g1', explain: 'Look closely: "netfIix" uses a capital I instead of an l, on a strange domain.' }, { id: 'g2', explain: 'Short deadlines are designed to make you panic.' }, { id: 'g3', explain: 'Threats of losing something push you to act without thinking.' }, { id: 'g4', explain: 'A link shortener hides where the link really goes.' }],
          explain: 'A lookalike sender, a threat and a hidden link. Open the app yourself instead of clicking.', skill: 'phishing', difficulty: 2 },
        { id: 'e4', kind: 'email', from: '[[h1|Vishal Sir <vishal.mehta.school@outlook.com>]]', subject: 'Quick favour', body: 'Hi, I\'m in a meeting and can\'t talk. [[h2|Can you send me the club members\' phone numbers]]? [[h3|It\'s urgent, reply fast]]. Don\'t mention it to others.', answer: 1,
          flags: [{ id: 'h1', explain: 'Vishal Sir uses his school address, not a personal Outlook one.' }, { id: 'h2', explain: 'Asking for others\' private data is a big red flag.' }, { id: 'h3', explain: 'Urgency plus "can\'t talk" stops you from checking.' }],
          explain: 'Someone is impersonating a teacher. Check by asking the real person directly, in person.', skill: 'phishing', difficulty: 2 },
        { id: 'e5', kind: 'email', from: 'DigiLocker <noreply@digilocker.gov.in>', subject: 'Your document has been issued', body: 'Your Class 8 marksheet has been issued to your DigiLocker. Log in through the official app or by typing digilocker.gov.in in your browser to view it.', answer: 0,
          flags: [], explain: 'Official .gov.in domain, no link to click, and it tells you to open the official app yourself.', skill: 'phishing', difficulty: 3 },
      ],
    }],
    outro: [
      { speaker: 'meera', text: 'You have the eyes of a detective! Notice how the scams all wanted you to act fast?' },
      { speaker: 'meera', text: 'When in doubt, don\'t click. Open the real app or website yourself, or ask an adult.' },
    ],
    takeaways: ['Check the sender\'s exact address', 'Urgency, threats and secrecy are red flags', 'Never pay to receive a prize', 'Open apps directly instead of clicking links'],
  },
  {
    id: 'c03', number: 3, skill: 'fraud', npc: 'deshmukh', location: 'reception',
    title: t('SMS Sharks', 'एसएमएस शार्क', 'এসএমএস হাঙর', 'एसएमएस शार्क', 'SMS సొరచేపలు', 'SMS சுறாக்கள்'),
    summary: 'Help the school office sort scam SMS messages.',
    intro: [
      { speaker: 'deshmukh', text: 'Ah, you are from the Prahari Club? Please help. My phone is full of messages and I don\'t know which are real!' },
      { speaker: 'deshmukh', text: 'One says my electricity will be cut tonight. Another says my SIM will be blocked. Should I call them?' },
    ],
    stages: [{
      engine: 'classify', prompt: 'Sort Mr. Deshmukh\'s SMS inbox. Tap the warning signs first.',
      verdicts: SV,
      items: [
        { id: 's1', kind: 'sms', from: '[[a1|+91 98XXX 41230]]', body: 'Dear consumer your electricity power will be [[a2|disconnected tonight at 9.30 pm]] because your previous month bill was not update. [[a3|Please immediately contact our electricity officer 87XXXXXX21]]', answer: 1,
          flags: [{ id: 'a1', explain: 'Electricity boards send from official sender IDs, not a personal mobile number.' }, { id: 'a2', explain: 'A same-night disconnection threat is meant to cause panic.' }, { id: 'a3', explain: 'Calling the number connects you to a scammer who will ask for payment or a remote-access app.' }],
          explain: 'This is the well-known electricity bill scam. Check your bill on the official app or website.', skill: 'fraud', difficulty: 1 },
        { id: 's2', kind: 'sms', from: 'VM-SBIBNK', body: 'Rs.2,400.00 debited from A/c XX4821 on 05-12 to SWIGGY. Not you? Call 1800-XXXX (number on the back of your card).', answer: 0,
          flags: [], explain: 'A normal transaction alert from a registered sender ID. It asks you to call the number on your own card, not a link.', skill: 'fraud', difficulty: 2 },
        { id: 's3', kind: 'sms', from: '[[b1|AX-INDPST]]', body: 'Your parcel is held at our warehouse due to [[b2|incomplete address]]. [[b3|Update within 12 hrs: indiapost-redelivery.top]] else it will be returned.', answer: 1,
          flags: [{ id: 'b1', explain: 'Sender IDs can be faked. Were you even expecting a parcel?' }, { id: 'b2', explain: 'A vague problem you can\'t verify.' }, { id: 'b3', explain: '".top" is not India Post\'s domain, and there\'s a deadline.' }],
          explain: 'Fake delivery messages steal card details through "redelivery fees". India Post uses indiapost.gov.in.', skill: 'phishing', difficulty: 2 },
        { id: 's4', kind: 'sms', from: '[[c1|+91 70XXX 88912]]', body: 'Dear customer your [[c2|SIM will be blocked in 24 hours]] due to KYC pending. [[c3|Call our executive and share the OTP]] to complete e-KYC.', answer: 1,
          flags: [{ id: 'c1', explain: 'Telecom companies don\'t text from personal numbers.' }, { id: 'c2', explain: 'Threat + deadline.' }, { id: 'c3', explain: 'Nobody genuine ever asks you to share an OTP.' }],
          explain: 'SIM/KYC scams aim to take over your number. Visit an official store if you\'re unsure.', skill: 'fraud', difficulty: 1 },
        { id: 's5', kind: 'sms', from: 'JD-SRVIDY', body: 'Shri Ram Vidyalaya: School will remain closed on Monday on account of local elections. Classes resume Tuesday.', answer: 0,
          flags: [], explain: 'Informational, from the school\'s registered ID, asks nothing of you.', skill: 'fraud', difficulty: 1 },
      ],
    }],
    outro: [
      { speaker: 'deshmukh', text: 'Wah! So I should never call numbers from these messages. I\'ll check on the official app.' },
      { speaker: 'deshmukh', text: 'And if I am ever cheated, I call 1930, the cyber fraud helpline. I\'m writing it on the notice board right now.' },
    ],
    takeaways: ['Never call numbers or click links in alarming SMS', 'Nobody genuine asks for an OTP', 'Report fraud at 1930 or cybercrime.gov.in'],
  },
  {
    id: 'c04', number: 4, skill: 'passwords', npc: 'meera', location: 'computer_lab',
    title: t('The Passphrase Forge', 'पासफ़्रेज़ की भट्ठी', 'পাসফ্রেজের কারখানা', 'पासफ्रेजची भट्टी', 'పాస్‌ఫ్రేజ్ కొలిమి', 'கடவுச்சொற்றொடர் உலை'),
    summary: 'Forge a strong, memorable passphrase.',
    intro: [
      { speaker: 'meera', text: 'Chhalia just tried to break into the club\'s account. Our old password was "srv@123". Took him four seconds.' },
      { speaker: 'meera', text: 'The secret is length. Join three or four random words with a symbol or number, like "Mango-Rocket-Sitar-42". Long, odd, easy to remember.' },
    ],
    stages: [
      { engine: 'password', prompt: 'Forge a new passphrase for the Cyber Prahari Club account. Make it long and avoid personal details.', target: 'Cyber Prahari Club account', personal: ['srv', 'shriram', 'school', 'prahari', 'club'], minScore: 3, skill: 'passwords' },
      { engine: 'classify', prompt: 'Which of these passwords would survive Chhalia\'s cracking machine?', verdicts: ['Strong', 'Weak'],
        items: [
          { id: 'w1', kind: 'post', from: 'Password', body: 'Rohan@2012', answer: 1, flags: [], explain: 'A name plus a birth year is one of the first things attackers try.', skill: 'passwords', difficulty: 1 },
          { id: 'w2', kind: 'post', from: 'Password', body: 'tiffin-monsoon-kite-velvet', answer: 0, flags: [], explain: 'Four random words: very long and very hard to guess.', skill: 'passwords', difficulty: 1 },
          { id: 'w3', kind: 'post', from: 'Password', body: 'P@$$w0rd!', answer: 1, flags: [], explain: 'Swapping letters for symbols doesn\'t fool cracking tools; they know every swap.', skill: 'passwords', difficulty: 2 },
          { id: 'w4', kind: 'post', from: 'Password', body: 'The same strong password used for every account', answer: 1, flags: [], explain: 'If one site leaks it, attackers try it everywhere. Use a different one for each account, with a password manager.', skill: 'passwords', difficulty: 3 },
        ] },
    ],
    outro: [
      { speaker: 'meera', text: 'Now that is a password. Write it in a password manager, not on a sticky note on the monitor, Kabir!' },
      { speaker: 'kabir', text: 'Hey! ...How did you know?' },
    ],
    takeaways: ['Length beats complexity: use 3-4 random words', 'Never use names, birthdays or "123"', 'A different password for every account', 'Turn on 2-step verification'],
  },
  {
    id: 'c05', number: 5, skill: 'passwords', npc: 'lakshmi', location: 'teachers_room',
    title: t('The OTP Rule', 'ओटीपी का नियम', 'ওটিপির নিয়ম', 'ओटीपीचा नियम', 'OTP నియమం', 'OTP விதி'),
    summary: 'Learn the golden rule: OTPs and passwords are never shared.',
    intro: [
      { speaker: 'lakshmi', text: 'Come in. Some students told me friends keep asking for their game passwords "just to level up their account".' },
      { speaker: 'lakshmi', text: 'Let\'s walk through a few situations together. There is no shame in a wrong answer here, only learning.' },
    ],
    stages: [{
      engine: 'dilemma', prompt: 'What would you do?',
      steps: [
        { id: 'o1', scene: 'Your best friend says: "Give me your game password, I\'ll grind your account to Diamond rank tonight!"', question: 'What do you do?', skill: 'passwords', difficulty: 1,
          options: [
            { text: 'Share it, they\'re my best friend', quality: 0, feedback: 'Friendships change, and friends\' phones get hacked too. Your password is only yours.' },
            { text: 'Say no thanks, and play together instead', quality: 1, feedback: 'Perfect. A real friend will understand.' },
            { text: 'Share it, then change it tomorrow', quality: 0.3, feedback: 'Better than nothing, but a lot can happen in one night (purchases, bans, a locked account).' },
          ] },
        { id: 'o2', scene: 'A call: "I\'m calling from your bank. Your mother\'s account will be frozen. Read me the OTP that just arrived on her phone."', question: 'Your mother is in the shower. What do you do?', skill: 'passwords', difficulty: 2,
          options: [
            { text: 'Read out the OTP quickly so the account isn\'t frozen', quality: 0, feedback: 'That OTP would let the caller take money out. Banks never ask for OTPs.' },
            { text: 'Hang up and tell Maa when she\'s out', quality: 1, feedback: 'Exactly. Hang up, tell an adult, and call the bank on the number printed on the card if needed.' },
            { text: 'Ask the caller to prove they are from the bank', quality: 0.4, feedback: 'Scammers are good at sounding official and can know a few details. Just hang up.' },
          ] },
        { id: 'o3', scene: 'Your gaming account offers "Turn on 2-step verification: get a code on your phone when you log in from a new device."', question: 'Should you turn it on?', skill: 'passwords', difficulty: 1,
          options: [
            { text: 'Yes, so a stolen password alone isn\'t enough', quality: 1, feedback: 'Right! 2-step verification blocks most account takeovers.' },
            { text: 'No, it\'s annoying', quality: 0, feedback: 'A few seconds of effort protects years of progress.' },
          ] },
        { id: 'o4', scene: 'A message from your cousin\'s account: "Hey, I sent a code to your phone by mistake, can you send it to me?"', question: 'What\'s going on?', skill: 'social_engineering', difficulty: 3,
          options: [
            { text: 'Send it, it\'s my cousin', quality: 0, feedback: 'This is a known account-takeover trick: the code is for YOUR account. The cousin\'s account is probably already hacked.' },
            { text: 'Don\'t send it, and call my cousin on the phone to warn them', quality: 1, feedback: 'Brilliant: you protected yourself AND warned them through a different channel.' },
          ] },
      ],
    }],
    outro: [
      { speaker: 'lakshmi', text: 'The golden rule: an OTP is like the key to a locker. You never hand it to anyone, not even someone who sounds kind or official.' },
    ],
    takeaways: ['Never share OTPs or passwords, with anyone', 'Hang up on callers asking for codes', 'Turn on 2-step verification', 'Verify through a different channel'],
  },
  {
    id: 'c06', number: 6, skill: 'malware', npc: 'kabir', location: 'computer_lab',
    title: t('Free Mods, Hidden Costs', 'मुफ़्त मॉड, छिपी क़ीमत', 'ফ্রি মড, লুকানো দাম', 'मोफत मॉड, लपलेली किंमत', 'ఉచిత మోడ్‌లు, దాగిన ఖర్చులు', 'இலவச மாட்கள், மறைந்த விலை'),
    summary: 'Kabir found "free" downloads. Which are safe?',
    intro: [
      { speaker: 'kabir', text: 'Bro! I found unlimited-diamond mods, a free premium music app AND a cracked photo editor. All free!' },
      { speaker: 'kabir', text: 'Help me pick which ones to install on the lab computer before Vishal Sir comes back.' },
    ],
    stages: [{
      engine: 'classify', prompt: 'Inspect each download. Install or avoid?', verdicts: ['Install', 'Avoid'],
      items: [
        { id: 'm1', kind: 'app', from: '[[d1|freediamondz-hack.xyz]]', subject: 'Unlimited Diamonds Mod v9.apk', body: '[[d2|100% working no ban]]. [[d3|Disable your antivirus before installing]]. Requires: [[d4|Contacts, SMS, Accessibility]].', answer: 1,
          flags: [{ id: 'd1', explain: 'Unknown website, not an official app store.' }, { id: 'd2', explain: 'Too good to be true.' }, { id: 'd3', explain: 'Asking you to turn off protection means it is malware.' }, { id: 'd4', explain: 'A game mod has no reason to read SMS (that\'s where OTPs arrive) or use Accessibility (screen control).' }],
          explain: 'Mod APKs from random sites are the most common way phones get infected.', skill: 'malware', difficulty: 1 },
        { id: 'm2', kind: 'app', from: 'Google Play Store', subject: 'DIKSHA (by Ministry of Education)', body: 'Verified developer: Ministry of Education, Govt. of India. 10Cr+ downloads. Requires: Storage (for offline lessons).', answer: 0,
          flags: [], explain: 'Official store, verified developer, permissions that make sense.', skill: 'malware', difficulty: 1 },
        { id: 'm3', kind: 'app', from: '[[e1|premium-apks4u.net]]', subject: 'MusicPremium_UNLOCKED.apk', body: 'All premium features free! [[e2|Install from unknown sources]] to continue.', answer: 1,
          flags: [{ id: 'e1', explain: 'Cracked apps come from unofficial sites.' }, { id: 'e2', explain: 'Turning on "unknown sources" lets anything install.' }],
          explain: '"Free premium" cracks often hide spyware that steals logins.', skill: 'malware', difficulty: 2 },
        { id: 'm4', kind: 'app', from: 'Browser pop-up', subject: '[[k1|⚠ Your PC has 5 viruses!]]', body: 'Your computer is infected. [[k2|Download CleanerPro now]] to remove threats. [[k3|Do not close this window]].', answer: 1,
          flags: [{ id: 'k1', explain: 'Websites can\'t scan your computer. This is a fake alert.' }, { id: 'k2', explain: 'The "cleaner" is the actual malware.' }, { id: 'k3', explain: 'Pressure to stop you closing it.' }],
          explain: 'Scareware. Close the tab; real antivirus warnings don\'t appear inside web pages.', skill: 'malware', difficulty: 2 },
      ],
    }],
    outro: [
      { speaker: 'kabir', text: 'Okay okay... so "free" can cost my whole account. And my mom\'s UPI. Yikes.' },
      { speaker: 'meera', text: 'Well caught, both of you. Official stores, sensible permissions, and never disable protection.' },
    ],
    takeaways: ['Only install from official app stores', 'Never disable antivirus for a download', 'Check if permissions make sense', 'Websites can\'t scan your device'],
  },
  {
    id: 'c07', number: 7, skill: 'privacy', npc: 'zoya', location: 'class_7b',
    title: t('Lock Your Profile', 'अपनी प्रोफ़ाइल लॉक करो', 'প্রোফাইল লক করো', 'तुमचे प्रोफाइल लॉक करा', 'మీ ప్రొఫైల్ లాక్ చేయండి', 'உங்கள் சுயவிவரத்தைப் பூட்டுங்கள்'),
    summary: 'Set up Zoya\'s new art profile safely.',
    intro: [
      { speaker: 'zoya', text: 'I\'m starting an account on Chitrapat to post my digital art! But there are SO many settings.' },
      { speaker: 'zoya', text: 'Can you help me pick the right ones? I want people to see my art, not my whole life.' },
    ],
    stages: [{
      engine: 'toggles', prompt: 'Configure Zoya\'s Chitrapat privacy settings.', app: { name: 'Chitrapat', icon: '🎨', accent: '#ff5d8f' },
      settings: [
        { id: 't1', label: 'Account visibility', desc: 'Who can see your profile and posts', options: ['Public', 'Followers I approve', 'Only me'], safe: [1, 2], initial: 0, why: 'Approving followers lets her share art with people she chooses.', skill: 'privacy' },
        { id: 't2', label: 'Show location on posts', desc: 'Adds where a photo was taken', options: ['Always', 'Never'], safe: [1], initial: 0, why: 'Location tags reveal home and school.', skill: 'privacy' },
        { id: 't3', label: 'Who can message you', desc: 'Direct messages', options: ['Everyone', 'People I follow', 'No one'], safe: [1, 2], initial: 0, why: 'Strangers in DMs are how most grooming and scams start.', skill: 'social_engineering' },
        { id: 't4', label: 'Show in "Suggested accounts"', desc: 'Let the app recommend you to strangers', options: ['On', 'Off'], safe: [1], initial: 0, why: 'Keeps strangers from discovering a young person\'s account.', skill: 'privacy' },
        { id: 't5', label: 'Allow others to download your posts', desc: '', options: ['Allow', 'Don\'t allow'], safe: [1], initial: 0, why: 'Protects her art and her photos from being reused.', skill: 'footprint' },
        { id: 't6', label: 'Login alerts', desc: 'Notify me when someone logs in from a new device', options: ['On', 'Off'], safe: [0], initial: 1, why: 'Alerts you fast if someone gets your password.', skill: 'passwords' },
      ],
    }],
    outro: [
      { speaker: 'zoya', text: 'Perfect. My art can travel the world, but my address stays home.' },
    ],
    takeaways: ['Private or approved-followers accounts', 'Turn off location tags', 'Limit who can message you', 'Turn on login alerts'],
  },
  {
    id: 'c08', number: 8, skill: 'cyberbullying', npc: 'lakshmi', location: 'teachers_room',
    title: t('Stop, Save, Block, Tell', 'रुको, सहेजो, ब्लॉक करो, बताओ', 'থামো, সংরক্ষণ করো, ব্লক করো, জানাও', 'थांबा, जतन करा, ब्लॉक करा, सांगा', 'ఆపు, సేవ్ చేయి, బ్లాక్ చేయి, చెప్పు', 'நிறுத்து, சேமி, தடு, சொல்'),
    summary: 'Rohan is being targeted in a group chat. Respond wisely.',
    intro: [
      { speaker: 'lakshmi', text: 'I need your help with something sensitive. Rohan has been very quiet. I think something is happening in the class group chat.' },
      { speaker: 'lakshmi', text: 'Remember the four steps: Stop (don\'t reply in anger), Save (screenshots), Block, and Tell a trusted adult.' },
    ],
    stages: [{
      engine: 'chat', prompt: 'You open the class group "8B Legends 😎".', contact: { name: '8B Legends 😎', status: '32 members', color: '#ff5d8f', group: true }, skill: 'cyberbullying', difficulty: 2, start: 'n1',
      nodes: {
        n1: { from: 'other', name: 'Unknown (+91 9XXXX)', text: '😂😂 look at Rohan\'s drawing, a 5 year old draws better [edited photo]', next: 'n2' },
        n2: { from: 'other', name: 'Vikram', text: 'hahaha send more. rohan the bird boy 🐦', next: 'n3' },
        n3: { from: 'narrator', text: 'Several people react with laughing emojis. Rohan has seen the messages.',
          options: [
            { text: 'Reply: "Stop it, this isn\'t funny." and message Rohan privately', next: 'n4', quality: 1, feedback: 'Calm, clear, and you checked on Rohan. That\'s an upstander.' },
            { text: 'Reply with an insult about Vikram', next: 'n5', quality: 0.2, feedback: 'Fighting back with insults usually makes it bigger, and can get you in trouble too.' },
            { text: 'Add a laughing emoji so you fit in', next: 'n5', quality: 0, feedback: 'Joining in, even with an emoji, tells the bully it\'s okay. Rohan sees every reaction.' },
            { text: 'Say nothing and leave the chat', next: 'n6', quality: 0.4, feedback: 'Not joining in is good, but Rohan still needs someone on his side.' },
          ] },
        n4: { from: 'them', name: 'Rohan (private chat)', text: 'thanks. it\'s been going on for 2 weeks. please don\'t tell anyone, it will get worse.',
          options: [
            { text: '"I understand, but Ms. Lakshmi can help quietly. Can we go together?"', next: 'n7', quality: 1, feedback: 'Respecting his feelings while still getting adult help is exactly right.' },
            { text: '"Okay, I won\'t tell anyone."', next: 'n8', quality: 0.2, feedback: 'Keeping it secret leaves Rohan alone with it. Bullying rarely stops by itself.' },
          ] },
        n5: { from: 'other', name: 'Vikram', text: 'lol even you agree. send that drawing in the other group too', next: 'n6' },
        n6: { from: 'narrator', text: 'The messages keep coming. What will you do now?',
          options: [
            { text: 'Screenshot the messages, report the unknown number, and tell Ms. Lakshmi', next: 'n7', quality: 1, feedback: 'Save, report and tell. Evidence helps adults act.' },
            { text: 'Delete the chat app so you don\'t have to see it', next: 'n8', quality: 0.1, feedback: 'Deleting removes evidence, and the bullying continues for Rohan.' },
          ] },
        n7: { from: 'narrator', text: 'You and Rohan meet Ms. Lakshmi with the screenshots. She thanks you both and promises to handle it carefully.', end: true },
        n8: { from: 'narrator', text: 'A week later Rohan stops coming to the garden at lunch. Ms. Lakshmi notices and asks what happened. It\'s not too late to tell her.', end: true },
      },
    }],
    outro: [
      { speaker: 'lakshmi', text: 'Thank you. The person behind that unknown number used a fake account. We\'ll deal with it, and with Vikram, properly.' },
      { speaker: 'lakshmi', text: 'If you\'re ever the target: don\'t reply, save evidence, block, and tell. You will never be in trouble for telling.' },
    ],
    takeaways: ['Stop, Save, Block, Tell', 'Don\'t join in, even with an emoji', 'Check on the person being targeted', 'Report to cybercrime.gov.in for serious cases'],
  },
  {
    id: 'c09', number: 9, skill: 'footprint', npc: 'ananya', location: 'library',
    title: t('Footprints in Wet Cement', 'गीले सीमेंट पर पैरों के निशान', 'ভেজা সিমেন্টে পায়ের ছাপ', 'ओल्या सिमेंटवरील ठसे', 'తడి సిమెంట్‌పై పాదముద్రలు', 'ஈர சிமெண்டில் கால்தடங்கள்'),
    summary: 'Decide which posts belong online.',
    intro: [
      { speaker: 'ananya', text: 'I want to post about my quiz win, my holiday and my new phone. My cousin says what you post is like footprints in wet cement.' },
      { speaker: 'ananya', text: 'Once it dries, you can\'t remove it. Help me decide?' },
    ],
    stages: [{
      engine: 'dilemma', prompt: 'Help Ananya decide before she posts.',
      steps: [
        { id: 'fp1', scene: 'A selfie in school uniform at the school gate, captioned "Same place every day 7:30am 😴"', question: 'Post it?', skill: 'footprint', difficulty: 2,
          options: [
            { text: 'Post it, it\'s just a selfie', quality: 0, feedback: 'Uniform + gate + exact time tells a stranger where to find her every morning.' },
            { text: 'Post a selfie without the uniform, gate or timing', quality: 1, feedback: 'Same fun, none of the location clues.' },
          ] },
        { id: 'fp2', scene: 'A photo of the family\'s flight boarding passes: "Off to Goa for 10 days!"', question: 'Post it?', skill: 'footprint', difficulty: 3,
          options: [
            { text: 'Post it now', quality: 0, feedback: 'Boarding pass barcodes contain booking details, and it announces an empty house for 10 days.' },
            { text: 'Post beach photos after coming back, no boarding pass', quality: 1, feedback: 'Smart: share memories later, never travel documents.' },
          ] },
        { id: 'fp3', scene: 'An angry post about a classmate who beat her in the quiz.', question: 'Post it?', skill: 'cyberbullying', difficulty: 1,
          options: [
            { text: 'Post it, she\'s angry and it\'s her right', quality: 0, feedback: 'Angry posts get screenshotted and can follow you for years, to college and job applications.' },
            { text: 'Wait a day and talk to a friend instead', quality: 1, feedback: 'The "24-hour rule" saves a lot of regret.' },
          ] },
        { id: 'fp4', scene: 'A photo of her quiz trophy with the certificate showing full name, date of birth and roll number.', question: 'What should she do?', skill: 'privacy', difficulty: 2,
          options: [
            { text: 'Post the trophy, crop out the certificate details', quality: 1, feedback: 'Celebrate the win, protect the data.' },
            { text: 'Post it as is', quality: 0.1, feedback: 'Name + date of birth + roll number is a lot of identity data for strangers.' },
          ] },
      ],
    }],
    outro: [
      { speaker: 'ananya', text: 'The "Would I be okay with my principal, my grandmother and a stranger seeing this?" test. I\'ll use it every time.' },
    ],
    takeaways: ['Posts are permanent: screenshots last forever', 'No uniforms, boarding passes or live locations', 'Wait 24 hours before posting when angry', 'Post holiday photos after returning'],
  },
  {
    id: 'c10', number: 10, skill: 'social_engineering', npc: 'principal', location: 'reception',
    title: t('The Fake Principal', 'नक़ली प्रिंसिपल', 'নকল প্রিন্সিপাল', 'बनावट मुख्याध्यापक', 'నకిలీ ప్రిన్సిపాల్', 'போலி முதல்வர்'),
    summary: 'Someone is pretending to be the principal on WhatsApp.',
    intro: [
      { speaker: 'principal', text: 'Strange news. Several teachers got WhatsApp messages from "me", asking for gift cards. I sent nothing!' },
      { speaker: 'principal', text: 'Chhalia is impersonating me. Let\'s see how you would handle the message if it came to you.' },
    ],
    stages: [{
      engine: 'chat', prompt: 'A new WhatsApp message arrives.', contact: { name: 'Principal Veena K. 🏫', status: 'online', color: '#5b8cff' }, skill: 'social_engineering', difficulty: 2, start: 'a',
      nodes: {
        a: { from: 'them', text: 'Hello beta, this is your Principal, Veena Kulkarni. This is my new number. Are you free? Need a small urgent help.',
          options: [
            { text: '"Hello sir, I\'ll come to your office to check."', next: 'b2', quality: 1, feedback: 'Verifying in person through a channel you already trust is the best defence.' },
            { text: '"Yes sir! What do you need?"', next: 'b1', quality: 0.4, feedback: 'Polite, but "new number" + "urgent" should already make you careful.' },
          ] },
        b1: { from: 'them', text: 'I am in a meeting with the Education Officer. I need 5 Google Play gift cards of ₹1000 for prizes. Buy with your parents\' UPI and send me the codes. I will return the money tomorrow. Don\'t tell anyone, it\'s a surprise.',
          options: [
            { text: 'Ask Papa to buy them quickly', next: 'c1', quality: 0, feedback: 'A principal never asks a student to buy gift cards. Gift cards are scammers\' favourite: untraceable.' },
            { text: '"Sir, I\'ll ask my parents to call your office number first."', next: 'c2', quality: 1, feedback: 'Verifying with the known number defeats the trick.' },
            { text: 'Ignore and block, then tell a teacher', next: 'c3', quality: 0.9, feedback: 'Good, and telling a teacher helps protect others.' },
          ] },
        b2: { from: 'them', text: 'No no, don\'t come, I am outside. Just do this one thing fast. You are my best student.',
          options: [
            { text: 'Flattery and "don\'t check" = scam. Block and report to the real principal.', next: 'c3', quality: 1, feedback: 'You spotted flattery and the refusal to be verified. Excellent.' },
            { text: '"Okay sir, what is it?"', next: 'b1', quality: 0.2, feedback: 'Scammers flatter to lower your guard.' },
          ] },
        c1: { from: 'narrator', text: 'The "principal" stops replying once the codes are sent. ₹5000 gone. The real Veena Ma\'am never sent any message.', end: true },
        c2: { from: 'them', text: 'No need to call!! Just do it fast.', next: 'c3' },
        c3: { from: 'narrator', text: 'You report the number. Veena Ma\'am sends a school-wide notice: "I will never ask anyone for money or gift cards on WhatsApp."', end: true },
      },
    }],
    outro: [
      { speaker: 'principal', text: 'Impersonation works because we respect authority. But respect also means checking, politely.' },
    ],
    takeaways: ['"New number" + urgency + secrecy = scam', 'Verify using a number or place you already know', 'No one genuine asks for gift cards', 'Report impersonation accounts'],
  },
  {
    id: 'c11', number: 11, skill: 'phishing', npc: 'meera', location: 'computer_lab',
    title: t('Link Detective', 'लिंक जासूस', 'লিঙ্ক গোয়েন্দা', 'लिंक गुप्तहेर', 'లింక్ డిటెక్టివ్', 'இணைப்பு துப்பறிவாளர்'),
    summary: 'Read web addresses like a pro.',
    intro: [
      { speaker: 'meera', text: 'The real name of a website is the part just before the first single slash. Read it right to left: "something.amazon.in" is Amazon; "amazon.in.something.xyz" is not.' },
      { speaker: 'meera', text: 'Chhalia buys lookalike domains. Let\'s catch them.' },
    ],
    stages: [{
      engine: 'classify', prompt: 'Which links really go where they claim?', verdicts: ['Genuine', 'Fake'],
      items: [
        { id: 'l1', kind: 'link', from: 'Claims to be: SBI', body: 'https://[[l1a|onlinesbi.sbi.kyc-update.in]]/login', answer: 1, flags: [{ id: 'l1a', explain: 'The real domain is "kyc-update.in"; "onlinesbi.sbi" is just a decoration in front.' }], explain: 'Read right to left: kyc-update.in owns this site.', skill: 'phishing', difficulty: 2 },
        { id: 'l2', kind: 'link', from: 'Claims to be: Amazon', body: 'https://www.amazon.in/gp/your-orders', answer: 0, flags: [], explain: 'The domain is amazon.in. Genuine.', skill: 'phishing', difficulty: 1 },
        { id: 'l3', kind: 'link', from: 'Claims to be: Flipkart', body: 'https://[[l3a|flipkart-bigbillion-sale.shop]]/iphone-99rs', answer: 1, flags: [{ id: 'l3a', explain: 'Brand name inside a different domain, plus a ".shop" ending.' }], explain: 'Flipkart\'s address is flipkart.com.', skill: 'phishing', difficulty: 1 },
        { id: 'l4', kind: 'link', from: 'Claims to be: Instagram', body: 'https://[[l4a|lnstagram.com]]/verify-badge', answer: 1, flags: [{ id: 'l4a', explain: 'An "l" (L) in place of the "I". Easy to miss!' }], explain: 'Lookalike characters are called typosquatting.', skill: 'phishing', difficulty: 3 },
        { id: 'l5', kind: 'link', from: 'Claims to be: Income Tax Dept', body: 'https://www.incometax.gov.in/iec/foportal/', answer: 0, flags: [], explain: '".gov.in" can only be registered by Indian government bodies.', skill: 'phishing', difficulty: 2 },
        { id: 'l6', kind: 'link', from: 'Claims to be: Google', body: 'https://accounts.google.com.[[l6a|security-check.co]]/signin', answer: 1, flags: [{ id: 'l6a', explain: 'The real owner is "security-check.co" at the end.' }], explain: 'Everything before the last two parts can be faked.', skill: 'phishing', difficulty: 3 },
      ],
    }],
    outro: [{ speaker: 'meera', text: 'You read links better than most adults now. Don\'t forget to teach your family!' }],
    takeaways: ['Find the real domain: right before the first "/"', 'Watch for lookalike letters', '"https" and a padlock don\'t mean a site is honest', '.gov.in is reserved for the government'],
  },
  {
    id: 'c12', number: 12, skill: 'misinformation', npc: 'fatima', location: 'library',
    title: t('Think Before You Forward', 'फ़ॉरवर्ड से पहले सोचो', 'ফরোয়ার্ড করার আগে ভাবো', 'फॉरवर्ड करण्याआधी विचार करा', 'ఫార్వర్డ్ చేసే ముందు ఆలోచించు', 'பகிரும் முன் யோசி'),
    summary: 'Check viral claims before believing or sharing them.',
    intro: [
      { speaker: 'fatima', text: 'Three keys unlock the truth: Who made this? What\'s the evidence? What do other trusted sources say?' },
      { speaker: 'fatima', text: 'Chhalia is spreading rumours to cause panic. Judge each message: Likely true, Likely false, or Can\'t tell yet.' },
    ],
    stages: [{
      engine: 'classify', prompt: 'Evaluate the viral messages on the library noticeboard.', verdicts: ['Likely true', 'Likely false', 'Can\'t tell yet'],
      items: [
        { id: 'n1', kind: 'headline', from: '[[x1|Forwarded many times]]', body: '[[x2|URGENT!!!]] NASA confirms that tonight [[x3|harmful cosmic rays]] will pass Earth from 12:30 to 3:30 am. [[x4|Switch off your phones and forward to everyone you love]].', answer: 1,
          flags: [{ id: 'x1', explain: '"Forwarded many times" means it\'s chain-mail, not news.' }, { id: 'x2', explain: 'Capital letters and "urgent" are emotional hooks.' }, { id: 'x3', explain: 'Vague science words without any link to NASA.' }, { id: 'x4', explain: 'Asking you to forward to everyone is the hallmark of a hoax.' }],
          explain: 'This hoax has circulated for over ten years. NASA has never said it.', skill: 'misinformation', difficulty: 1 },
        { id: 'n2', kind: 'headline', from: 'The Hindu, 4 Dec', body: 'ISRO successfully completes a test of its crew module parachute system, according to an official ISRO press release.', answer: 0,
          flags: [], explain: 'Established newspaper, names its source (official press release), calm language.', skill: 'misinformation', difficulty: 2 },
        { id: 'n3', kind: 'headline', from: 'Instagram reel, 2M views', body: 'Drinking [[y1|hot water with lemon cures all viruses]] in 3 days, [[y2|doctors don\'t want you to know]]!', answer: 1,
          flags: [{ id: 'y1', explain: '"Cures all" is never true in medicine.' }, { id: 'y2', explain: 'Conspiracy hook to make you distrust real experts.' }],
          explain: 'Health misinformation can be dangerous. Ask a doctor.', skill: 'misinformation', difficulty: 1 },
        { id: 'n4', kind: 'headline', from: 'WhatsApp, from a neighbour', body: 'Heard the market road will be closed tomorrow for repairs. [[z1|No source given]].', answer: 2,
          flags: [{ id: 'z1', explain: 'Could be true, but there\'s no source yet. Check before you act or forward.' }],
          explain: '"Can\'t tell yet" is a smart answer. Check the municipal corporation\'s page or local news.', skill: 'misinformation', difficulty: 3 },
        { id: 'n5', kind: 'media', from: 'Viral photo', body: 'Photo of a flooded street captioned "[[w1|Today in our city!!]]" (A reverse image search shows it was [[w2|first posted in 2015 from another country]].)', answer: 1,
          flags: [{ id: 'w1', explain: 'Old photos are often re-captioned as "today".' }, { id: 'w2', explain: 'Reverse image search reveals the original.' }],
          explain: 'Real photo, false context. Reverse image search catches these.', skill: 'misinformation', difficulty: 2 },
      ],
    }],
    outro: [{ speaker: 'fatima', text: 'When unsure, don\'t forward. A rumour stops with you. Fact-check sites like PIB Fact Check help too.' }],
    takeaways: ['Who made it? What evidence? What do others say?', '"Forwarded many times" is a warning sign', 'Old photos get new captions', 'When unsure, don\'t forward'],
  },
  {
    id: 'c13', number: 13, skill: 'wellbeing', npc: 'gurpreet', location: 'playground',
    title: t('Balance Your Day', 'अपना दिन संतुलित करो', 'দিনটা ভারসাম্যে রাখো', 'तुमचा दिवस संतुलित करा', 'మీ రోజును సమతుల్యం చేయండి', 'உங்கள் நாளைச் சமநிலைப்படுத்துங்கள்'),
    summary: 'Plan a balanced day with Coach Gurpreet.',
    intro: [
      { speaker: 'gurpreet', text: 'Half the class fell asleep in my warm-up today! Phones till 1 am, right? Not on my watch!' },
      { speaker: 'gurpreet', text: 'Plan your perfect day from after school till morning. Fun screens are allowed, but balance is the champion\'s secret.' },
    ],
    stages: [{
      engine: 'planner', prompt: 'Fill each hour from 4 pm to 7 am. Tap an activity, then tap an hour.', startHour: 16, slots: 15,
      fixed: { 20: 'dinner' },
      activities: [
        { id: 'homework', label: 'Homework', icon: '📚', screen: false },
        { id: 'play', label: 'Outdoor play', icon: '⚽', screen: false, physical: true },
        { id: 'gaming', label: 'Gaming', icon: '🎮', screen: true },
        { id: 'videos', label: 'Videos / reels', icon: '📱', screen: true },
        { id: 'family', label: 'Family time', icon: '👨‍👩‍👧', screen: false },
        { id: 'reading', label: 'Reading', icon: '📖', screen: false },
        { id: 'dinner', label: 'Dinner', icon: '🍛', screen: false },
        { id: 'sleep', label: 'Sleep', icon: '😴', screen: false, sleep: true },
      ],
      rules: [
        { id: 'sleep9', text: 'At least 9 hours of sleep' },
        { id: 'screen2', text: 'No more than 2 hours of fun screen time' },
        { id: 'nobedscreen', text: 'No screens in the hour before sleep' },
        { id: 'active1', text: 'At least 1 hour of physical activity' },
        { id: 'homework1', text: 'Time for homework' },
      ],
    }],
    outro: [{ speaker: 'gurpreet', text: 'Now THAT is a champion\'s schedule. Sleep is when your brain saves the day\'s learning. Phones charge outside the bedroom!' }],
    takeaways: ['9-11 hours of sleep for your age', 'Screen-free hour before bed', 'Move for at least an hour a day', 'Phones charge outside the bedroom'],
  },
  {
    id: 'c14', number: 14, skill: 'social_engineering', npc: 'kabir', location: 'classroom_b',
    title: t('Stranger in the Game', 'खेल में अजनबी', 'খেলায় অচেনা', 'खेळातील अनोळखी', 'ఆటలో అపరిచితుడు', 'விளையாட்டில் அந்நியர்'),
    summary: 'An online "friend" is getting too friendly.',
    intro: [
      { speaker: 'kabir', text: 'There\'s this pro player, "AceSniper", who\'s been gifting me skins. He wants to talk to you too. Says he\'s 14.' },
      { speaker: 'kabir', text: 'He\'s really cool... right?' },
    ],
    stages: [{
      engine: 'chat', prompt: 'AceSniper messages you in the game chat.', contact: { name: 'AceSniper_14', status: 'Level 87 • online', color: '#c06bff' }, skill: 'social_engineering', difficulty: 3, start: 'a',
      nodes: {
        a: { from: 'them', text: 'hey!! kabir said ur really good. want a free legendary skin? 🎁 just tell me ur school so i know ur legit lol',
          options: [
            { text: '"Thanks, but I don\'t share my school online."', next: 'b', quality: 1, feedback: 'Polite and firm. Gifts in exchange for personal details are a trap.' },
            { text: '"Shri Ram Vidyalaya!"', next: 'b', quality: 0, feedback: 'Now a stranger knows where you are every day. Gifts are a common grooming tactic.' },
          ] },
        b: { from: 'them', text: 'ok cool cool. ur mature for ur age. lets talk on snapchat instead, this chat is so laggy. dont tell kabir, he gets jealous 😅',
          options: [
            { text: 'Moving to a private app + "don\'t tell" = big red flag. Say no and tell a trusted adult.', next: 'c', quality: 1, feedback: 'Exactly. Flattery, moving platforms and secrecy are classic grooming steps.' },
            { text: 'Share my Snapchat', next: 'd', quality: 0, feedback: 'Moving to private apps away from friends is how groomers isolate young people.' },
          ] },
        d: { from: 'them', text: 'send a pic so i know who im talking to 😊 and where do u live? maybe we can meet at the mall, ill bring a gift card',
          options: [
            { text: 'Stop replying, screenshot, block, report, and tell my parents', next: 'c', quality: 1, feedback: 'Never too late to stop. You did the right thing.' },
            { text: 'Agree to meet but bring a friend', next: 'e', quality: 0, feedback: 'Never meet someone you only know online without a parent. Bringing a friend doesn\'t make it safe.' },
          ] },
        e: { from: 'narrator', text: 'Kabir\'s mum overhears and calls the school. Ms. Lakshmi helps you report the account. "AceSniper" turns out to be an adult using several fake profiles.', end: true },
        c: { from: 'narrator', text: 'You report the account and tell Kabir too. The game\'s safety team bans "AceSniper", who was an adult using several fake profiles.', end: true },
      },
    }],
    outro: [
      { speaker: 'kabir', text: 'He wanted my school AND a photo? I feel so dumb.' },
      { speaker: 'lakshmi', text: 'You\'re not dumb, Kabir. These people are skilled at being liked. What matters is you told someone.' },
    ],
    takeaways: ['People online may not be who they say', 'Gifts, flattery, secrecy and moving apps are grooming signs', 'Never share photos or location with strangers', 'Never meet online friends without a parent'],
  },
  {
    id: 'c15', number: 15, skill: 'fraud', npc: 'ramu', location: 'cafeteria',
    title: t('UPI Traps', 'यूपीआई के जाल', 'ইউপিআই ফাঁদ', 'यूपीआय सापळे', 'UPI ఉచ్చులు', 'UPI பொறிகள்'),
    summary: 'Protect Ramu Kaka\'s cafeteria from UPI scams.',
    intro: [
      { speaker: 'ramu', text: 'Beta, a customer sent me a "request" on my phone and said to enter my PIN to receive ₹500. And someone stuck a new QR code on my counter!' },
      { speaker: 'ramu', text: 'I\'m new to this UPI. Help your Ramu Kaka.' },
    ],
    stages: [{
      engine: 'dilemma', prompt: 'Help Ramu Kaka with each situation.',
      steps: [
        { id: 'u1', scene: 'A notification: "Collect request from SamosaLover@ybl: ₹500. Enter UPI PIN to receive."', question: 'Should Ramu Kaka enter his PIN?', skill: 'fraud', difficulty: 1,
          options: [
            { text: 'Yes, to receive the money', quality: 0, feedback: 'Entering your PIN SENDS money. You never need a PIN to receive.' },
            { text: 'No: a PIN is only for paying. Decline the request.', quality: 1, feedback: 'The number-one UPI rule: PIN means money leaves your account.' },
          ] },
        { id: 'u2', scene: 'A new QR sticker appears on top of the old one on the counter. Payments go to "Rahul Traders".', question: 'What\'s happening?', skill: 'fraud', difficulty: 2,
          options: [
            { text: 'Someone pasted their own QR to steal payments. Remove it and check the name shown on screen when paying.', quality: 1, feedback: 'QR swapping is real. Always check the payee name before paying.' },
            { text: 'Probably the bank updated it', quality: 0, feedback: 'Banks don\'t paste stickers. Customers would be paying a thief.' },
          ] },
        { id: 'u3', scene: 'Caller: "Sir, I sent ₹5000 to you by mistake, please return it." No new money appears in Ramu Kaka\'s bank app.', question: 'What should he do?', skill: 'fraud', difficulty: 2,
          options: [
            { text: 'Check the bank app balance; it\'s just a fake SMS. Don\'t send anything.', quality: 1, feedback: 'The "wrong transfer" scam uses fake SMS. Trust only your bank app.' },
            { text: 'Return the money to be honest', quality: 0.1, feedback: 'Honesty is lovely, but always confirm in your bank app first. No money arrived.' },
          ] },
        { id: 'u4', scene: 'A "customer care" number found on a search engine asks Ramu Kaka to install a screen-sharing app to fix a failed payment.', question: 'Install it?', skill: 'malware', difficulty: 3,
          options: [
            { text: 'Never: screen-sharing lets them see OTPs and PINs', quality: 1, feedback: 'Correct. Get support numbers only from the official app.' },
            { text: 'Yes, they\'re customer care', quality: 0, feedback: 'Fake helpline numbers are planted in search results. Screen sharing = full access.' },
          ] },
      ],
    }],
    outro: [{ speaker: 'ramu', text: 'PIN only for paying, check the name, trust the bank app. Free samosa for my teacher!' }],
    takeaways: ['A UPI PIN is only ever for paying', 'Check the payee name before paying', 'Trust your bank app, not SMS', 'Never install screen-sharing apps for "support"'],
  },
  {
    id: 'c16', number: 16, skill: 'fraud', npc: 'divyesh', location: 'maths_room',
    title: t('Too Good to Be True', 'सच होने के लिए बहुत अच्छा', 'এত ভালো যে সত্যি নয়', 'खरं वाटण्याइतकं चांगलं नाही', 'నమ్మలేనంత మంచిది', 'நம்ப முடியாத அளவு நல்லது'),
    summary: 'Sort real deals from fake shopping offers.',
    intro: [
      { speaker: 'divyesh', text: 'Maths period! Ananya has ₹2,000 of Diwali savings and a feed full of "deals". Today we calculate which ones are possible.' },
      { speaker: 'divyesh', text: 'An iPhone at ₹4,999 is a 95% discount. If a deal needs impossible maths, it is not a deal. It is bait.' },
    ],
    stages: [{
      engine: 'classify', prompt: 'Review the ads in Ananya\'s feed.', verdicts: ['Looks genuine', 'Scam'],
      items: [
        { id: 'ad1', kind: 'ad', from: '[[q1|Sponsored • iPhoneDeals_India]]', body: 'iPhone 16 Pro at [[q2|₹4,999 only!!]] [[q3|Only 3 left, offer ends in 09:59]]. [[q4|Pay advance via UPI, COD not available]].', answer: 1,
          flags: [{ id: 'q1', explain: 'Unknown seller page, not an official store.' }, { id: 'q2', explain: 'A 95% discount on a new phone is impossible.' }, { id: 'q3', explain: 'Fake countdown timers create panic.' }, { id: 'q4', explain: 'Advance payment only, no cash on delivery: no way to get your money back.' }],
          explain: 'Impossible price, urgency, advance payment only. Classic fake store.', skill: 'fraud', difficulty: 1 },
        { id: 'ad2', kind: 'ad', from: 'Sponsored • Myntra', body: 'Diwali sale: up to 50% off on ethnic wear. Shop in the Myntra app.', answer: 0,
          flags: [], explain: 'Known brand, realistic discount, sends you to its own app.', skill: 'fraud', difficulty: 1 },
        { id: 'ad3', kind: 'ad', from: '[[r1|Sponsored • BrandOutlet Official]]', body: 'Nike shoes clearance [[r2|90% off]]. Site: [[r3|nike-outlet-india.store]]. Reviews: [[r4|5.0 ★ (12,000 reviews, all posted this week)]]', answer: 1,
          flags: [{ id: 'r1', explain: 'Saying "Official" doesn\'t make it official.' }, { id: 'r2', explain: 'Unrealistic discount.' }, { id: 'r3', explain: 'Not nike.com.' }, { id: 'r4', explain: 'Perfect scores all posted recently are fake reviews.' }],
          explain: 'Fake brand outlet stores disappear after taking payments.', skill: 'fraud', difficulty: 2 },
        { id: 'ad4', kind: 'ad', from: 'Sponsored • QuickEarn', body: 'Earn ₹5000/day by [[s1|liking YouTube videos]]! [[s2|Join Telegram, small deposit to unlock VIP tasks]].', answer: 1,
          flags: [{ id: 's1', explain: 'No one pays big money for likes.' }, { id: 's2', explain: '"Deposit to unlock" is the task scam: they pay small amounts first, then take your deposits.' }],
          explain: 'The "task scam" has stolen crores in India.', skill: 'fraud', difficulty: 2 },
      ],
    }],
    outro: [{ speaker: 'ananya', text: 'So if the price makes me gasp, I should gasp... and close the tab.' }],
    takeaways: ['Impossible discounts are scams', 'Shop only on official sites and apps', 'Be wary of advance-payment-only sellers', 'Fake reviews look too perfect'],
  },
  {
    id: 'c17', number: 17, skill: 'ai', npc: 'arjun', location: 'science_lab',
    title: t('Deepfake Detectives', 'डीपफ़ेक जासूस', 'ডিপফেক গোয়েন্দা', 'डीपफेक गुप्तहेर', 'డీప్‌ఫేక్ డిటెక్టివ్‌లు', 'டீப்ஃபேக் துப்பறிவாளர்கள்'),
    summary: 'Use evidence to spot AI-generated fakes.',
    intro: [
      { speaker: 'arjun', text: 'Experiment time! AI can now make fake videos, voices and photos. We call them deepfakes.' },
      { speaker: 'arjun', text: 'Our method: look for glitches, check the source, and confirm through another channel. Let\'s test some samples!' },
    ],
    stages: [{
      engine: 'classify', prompt: 'Analyse each sample from the lab\'s evidence tray.', verdicts: ['Probably real', 'Probably fake'],
      items: [
        { id: 'df1', kind: 'media', from: 'Video ad on social media', body: 'A famous cricketer says: "I [[v1|invested ₹10,000 in this app and earned ₹5 lakh]] in a week!" [[v2|Lips don\'t quite match the words]], and the link goes to [[v3|an unknown trading site]].', answer: 1,
          flags: [{ id: 'v1', explain: 'Impossible returns.' }, { id: 'v2', explain: 'Lip-sync mismatch is a common deepfake sign.' }, { id: 'v3', explain: 'Celebrities don\'t promote unknown apps through random links.' }],
          explain: 'Deepfake celebrity endorsements are used for investment scams.', skill: 'ai', difficulty: 2 },
        { id: 'df2', kind: 'call', from: 'Voice call, unknown number', body: 'A voice exactly like your uncle\'s: "[[u1|I\'ve had an accident, send ₹20,000 now]], [[u2|don\'t tell Mummy]]." [[u3|The call quality is strange and he doesn\'t answer questions]].', answer: 1,
          flags: [{ id: 'u1', explain: 'Emergency + money demand.' }, { id: 'u2', explain: 'Secrecy again.' }, { id: 'u3', explain: 'Cloned voices struggle with back-and-forth conversation.' }],
          explain: 'AI voice cloning needs only a few seconds of audio. Hang up and call your uncle on his known number, or use the family code word.', skill: 'ai', difficulty: 3 },
        { id: 'df3', kind: 'media', from: 'PIB official account', body: 'Video of the Prime Minister\'s Independence Day speech, livestreamed from the official channel and covered by all major news outlets.', answer: 0,
          flags: [], explain: 'Official source, live, confirmed by multiple trusted outlets.', skill: 'ai', difficulty: 1 },
        { id: 'df4', kind: 'media', from: 'Forwarded image', body: 'Photo of a "shark swimming on a flooded highway". [[t1|The shark\'s fins blend into the water strangely]] and [[t2|the car number plates are gibberish]].', answer: 1,
          flags: [{ id: 't1', explain: 'AI often blends edges oddly.' }, { id: 't2', explain: 'AI image generators often scramble text.' }],
          explain: 'AI images often get text, hands and edges wrong. But they\'re improving, so always check the source too.', skill: 'misinformation', difficulty: 2 },
      ],
    }],
    outro: [{ speaker: 'arjun', text: 'Glitches help, but the strongest test is always: confirm with the real person or a trusted source. Science!' }],
    takeaways: ['Deepfakes can copy faces and voices', 'Look for lip-sync, edge and text glitches', 'Verify by calling back on a known number', 'Agree on a family code word'],
  },
  {
    id: 'c18', number: 18, skill: 'ai', npc: 'zoya', location: 'class_7b',
    title: t('AI: Helper, Not Cheater', 'एआई: सहायक, नक़लची नहीं', 'এআই: সহায়ক, প্রতারক নয়', 'एआय: मदतनीस, कॉपी नव्हे', 'AI: సహాయకుడు, మోసగాడు కాదు', 'AI: உதவியாளர், ஏமாற்றுக்காரர் அல்ல'),
    summary: 'Use AI tools honestly and safely.',
    intro: [
      { speaker: 'zoya', text: 'I love AI tools! But Vishal Sir says some ways of using them are fine and some are not. Where\'s the line?' },
    ],
    stages: [{
      engine: 'dilemma', prompt: 'Help Zoya use AI responsibly.',
      steps: [
        { id: 'ai1', scene: 'Essay due tomorrow: "My Favourite Festival". Zoya could ask an AI to write the whole thing.', question: 'Best approach?', skill: 'ai', difficulty: 1,
          options: [
            { text: 'Ask AI to write it and submit it as hers', quality: 0, feedback: 'That\'s passing off someone else\'s work as yours, and she learns nothing.' },
            { text: 'Write it herself, then ask AI for feedback on grammar and structure, and tell the teacher', quality: 1, feedback: 'AI as a coach, with honesty. That\'s the line.' },
          ] },
        { id: 'ai2', scene: 'The AI says "The Taj Mahal was built in 1820 by Akbar."', question: 'What should Zoya do?', skill: 'ai', difficulty: 2,
          options: [
            { text: 'Trust it, AI knows everything', quality: 0, feedback: 'AI can confidently make mistakes ("hallucinations"). Shah Jahan built it, completed around 1653.' },
            { text: 'Check facts in a textbook or reliable source', quality: 1, feedback: 'Always verify AI facts, especially dates, numbers and quotes.' },
          ] },
        { id: 'ai3', scene: 'A chatbot app asks Zoya to upload her photo and share her full name and school "to personalise your experience".', question: 'Should she?', skill: 'privacy', difficulty: 2,
          options: [
            { text: 'No: don\'t share personal info or photos with chatbots', quality: 1, feedback: 'What you type into AI may be stored and used. Keep it general.' },
            { text: 'Yes, it\'s just a computer', quality: 0, feedback: 'Your data may be stored, used for training or leaked.' },
          ] },
        { id: 'ai4', scene: 'A classmate uses an AI app to put Rohan\'s face onto a silly dancing video "as a joke".', question: 'Is this okay?', skill: 'cyberbullying', difficulty: 2,
          options: [
            { text: 'It\'s fine if it\'s funny', quality: 0, feedback: 'Using someone\'s face without consent is harmful and can be illegal. It\'s a deepfake used for bullying.' },
            { text: 'No: using someone\'s face without consent is harmful. Don\'t share it and tell a teacher.', quality: 1, feedback: 'Consent matters online too.' },
          ] },
      ],
    }],
    outro: [{ speaker: 'zoya', text: 'AI is my brush, but the painting is mine. And other people\'s faces are not my canvas!' }],
    takeaways: ['Use AI to learn, not to cheat; be open about it', 'Fact-check AI answers', 'Don\'t share personal info with chatbots', 'Never use others\' faces without consent'],
  },
  {
    id: 'c19', number: 19, skill: 'malware', npc: 'arjun', location: 'science_lab',
    title: t('The Permission Audit', 'अनुमतियों की जाँच', 'অনুমতির নিরীক্ষা', 'परवानग्यांची तपासणी', 'అనుమతుల తనిఖీ', 'அனுமதி தணிக்கை'),
    summary: 'Audit what a "simple" app wants to access.',
    intro: [{ speaker: 'arjun', text: 'Hypothesis: a torch app needs only the torch. Let\'s test what "SuperBright Torch" is asking for!' }],
    stages: [{
      engine: 'toggles', prompt: 'Allow or deny each permission requested by SuperBright Torch.', app: { name: 'SuperBright Torch', icon: '🔦', accent: '#ffd23d' },
      settings: [
        { id: 'pm1', label: 'Camera / Flash', desc: 'Needed to turn on the flash LED', options: ['Allow', 'Deny'], safe: [0], initial: 1, why: 'The flash is part of the camera system. This one makes sense.', skill: 'malware' },
        { id: 'pm2', label: 'Contacts', desc: 'Read your contact list', options: ['Allow', 'Deny'], safe: [1], initial: 0, why: 'A torch has no reason to read your contacts. Data sellers love contact lists.', skill: 'malware' },
        { id: 'pm3', label: 'SMS', desc: 'Read and send text messages', options: ['Allow', 'Deny'], safe: [1], initial: 0, why: 'SMS access means OTP access. Huge red flag.', skill: 'malware' },
        { id: 'pm4', label: 'Precise location', desc: 'Your exact location, always', options: ['Allow', 'Only while using', 'Deny'], safe: [2], initial: 0, why: 'Not needed for a torch.', skill: 'privacy' },
        { id: 'pm5', label: 'Microphone', desc: 'Record audio', options: ['Allow', 'Deny'], safe: [1], initial: 0, why: 'Not needed for a torch.', skill: 'privacy' },
        { id: 'pm6', label: 'Display over other apps', desc: 'Draw on top of other apps', options: ['Allow', 'Deny'], safe: [1], initial: 0, why: 'Used by malware to show fake login screens over banking apps.', skill: 'malware' },
      ],
    }],
    outro: [{ speaker: 'arjun', text: 'Conclusion: this "torch" was a data vacuum. Better: use the phone\'s built-in torch!' }],
    takeaways: ['Permissions should match what the app does', 'SMS, contacts and "display over apps" are high-risk', 'Prefer "only while using" for location', 'Review permissions every month'],
  },
  {
    id: 'c20', number: 20, skill: 'malware', npc: 'deshmukh', location: 'corridor',
    title: t('Wi-Fi in the Wild', 'बाहर का वाई-फ़ाई', 'বাইরের ওয়াই-ফাই', 'बाहेरचे वाय-फाय', 'బయటి Wi-Fi', 'வெளியே Wi-Fi'),
    summary: 'Public Wi-Fi, found pen drives and charging stations.',
    intro: [{ speaker: 'deshmukh', text: 'Somebody left a pen drive labelled "EXAM ANSWERS 2026" in the corridor. And the auditorium has a new free Wi-Fi called "SRV_Free_FAST". Neither is ours!' }],
    stages: [{
      engine: 'dilemma', prompt: 'What\'s the safe move?',
      steps: [
        { id: 'wf1', scene: 'The pen drive labelled "EXAM ANSWERS 2026" sits on the floor.', question: 'What do you do?', skill: 'social_engineering', difficulty: 2,
          options: [
            { text: 'Plug it into the lab computer to see', quality: 0, feedback: 'Dropped USB drives are a classic attack ("baiting"). Curiosity is the bait. It may auto-install malware.' },
            { text: 'Hand it to Mr. Deshmukh without plugging it in', quality: 1, feedback: 'Never plug in unknown drives. The tempting label is the trick.' },
          ] },
        { id: 'wf2', scene: 'You\'re at a café. Two open networks: "Cafe_Chai_Guest" and "Cafe_Chai_Guest_FREE".', question: 'You want to check your school portal. What\'s safest?', skill: 'malware', difficulty: 3,
          options: [
            { text: 'Use mobile data for logins; avoid entering passwords on public Wi-Fi', quality: 1, feedback: 'Anyone can create a network with a convincing name ("evil twin").' },
            { text: 'Join the one with FREE in the name', quality: 0, feedback: 'Fake hotspots often add tempting words.' },
            { text: 'Ask staff which is theirs, then browse but not log in', quality: 0.7, feedback: 'Good habit! Still avoid logging into accounts on public Wi-Fi.' },
          ] },
        { id: 'wf3', scene: 'At the railway station, a free USB charging port is next to a "Free Charging" sign.', question: 'Your phone is at 5%.', skill: 'malware', difficulty: 2,
          options: [
            { text: 'Use your own charger in a wall socket, or a power bank', quality: 1, feedback: 'Public USB ports can transfer data ("juice jacking"). A wall socket only gives power.' },
            { text: 'Plug into the USB port', quality: 0.2, feedback: 'Risky: USB carries data as well as power.' },
          ] },
      ],
    }],
    outro: [{ speaker: 'deshmukh', text: 'IT checked the pen drive: it contained malware, not answers. You saved our lab!' }],
    takeaways: ['Never plug in unknown USB drives', 'Avoid logins on public Wi-Fi', 'Beware "evil twin" networks', 'Charge from wall sockets, not public USB'],
  },
  {
    id: 'c21', number: 21, skill: 'wellbeing', npc: 'rohan', location: 'garden',
    title: t('Dark Patterns', 'डार्क पैटर्न', 'ডার্ক প্যাটার্ন', 'डार्क पॅटर्न', 'డార్క్ ప్యాటర్న్‌లు', 'இருண்ட வடிவங்கள்'),
    summary: 'Recognise designs that make you scroll and spend more.',
    intro: [
      { speaker: 'rohan', text: 'Thanks for helping me last time. I\'ve been thinking: why do apps make it so hard to stop?' },
      { speaker: 'rohan', text: 'I counted. I opened reels 63 times yesterday. Can you help me figure out the tricks?' },
    ],
    stages: [{
      engine: 'dilemma', prompt: 'Spot the trick and choose a healthy response.',
      steps: [
        { id: 'dp1', scene: 'The next video autoplays the moment one ends. There\'s no end to the feed.', question: 'What\'s a healthy move?', skill: 'wellbeing', difficulty: 1,
          options: [
            { text: 'Turn off autoplay and set a timer before opening the app', quality: 1, feedback: 'Infinite feeds are designed with no natural stopping point. You create one.' },
            { text: 'Just keep watching until bored', quality: 0, feedback: 'The feed is designed so you never get "bored enough".' },
          ] },
        { id: 'dp2', scene: '"Your 200-day streak will be LOST in 2 hours! 🔥" The notification arrives at 11:30 pm.', question: 'What do you do?', skill: 'wellbeing', difficulty: 2,
          options: [
            { text: 'Let the streak go and sleep. Turn off streak notifications.', quality: 1, feedback: 'Streaks use fear of losing to keep you hooked. Sleep wins.' },
            { text: 'Stay up to keep the streak', quality: 0, feedback: 'The app is trading your sleep for its engagement numbers.' },
          ] },
        { id: 'dp3', scene: 'A game offers a "Mystery Chest: 1 in 1000 chance of Legendary! Only ₹99!"', question: 'What is this?', skill: 'fraud', difficulty: 2,
          options: [
            { text: 'A loot box: gambling-like design. Skip it or set a spending limit with parents.', quality: 1, feedback: 'Random rewards work like slot machines on the brain.' },
            { text: 'Buy a few, someone has to win', quality: 0, feedback: '1 in 1000 means about ₹99,000 on average for one Legendary.' },
          ] },
        { id: 'dp4', scene: 'Cancelling a subscription takes 6 screens, and the last button says "No, I don\'t want to save money".', question: 'What\'s this trick called?', skill: 'wellbeing', difficulty: 3,
          options: [
            { text: 'Confirmshaming and a "roach motel": easy in, hard out. Keep going and cancel.', quality: 1, feedback: 'Naming the trick takes away its power.' },
            { text: 'Give up, it\'s too complicated', quality: 0, feedback: 'That\'s exactly what the design wants.' },
          ] },
      ],
    }],
    outro: [{ speaker: 'rohan', text: 'I moved reels off my home screen and I\'m drawing again. 63 to 12! Maybe I\'ll draw the app designers being tricked by birds.' }],
    takeaways: ['Infinite feeds and autoplay remove stopping points', 'Streaks and notifications use fear of missing out', 'Loot boxes work like gambling', 'Name the trick to beat it'],
  },
  {
    id: 'c22', number: 22, skill: 'fraud', npc: 'lakshmi', location: 'teachers_room',
    title: t('Scholarship Scams', 'छात्रवृत्ति घोटाले', 'বৃত্তি প্রতারণা', 'शिष्यवृत्ती घोटाळे', 'స్కాలర్‌షిప్ మోసాలు', 'உதவித்தொகை மோசடிகள்'),
    summary: 'Fake scholarships, exams and part-time jobs.',
    intro: [{ speaker: 'lakshmi', text: 'Your Didi\'s age group is being targeted now: fake scholarships, exam leaks and "work from home" jobs. Let\'s check these before I warn the senior classes.' }],
    stages: [{
      engine: 'classify', prompt: 'Check each offer the senior students received.', verdicts: ['Genuine', 'Scam'],
      items: [
        { id: 'sc1', kind: 'sms', from: '[[p1|+91 63XXX 10293]]', body: 'Congratulations! You are selected for PM Merit Scholarship ₹50,000. [[p2|Pay ₹1,200 registration fee]] at [[p3|pm-scholarship-india.online]] [[p4|before tonight]].', answer: 1,
          flags: [{ id: 'p1', explain: 'Government schemes don\'t message from personal numbers.' }, { id: 'p2', explain: 'Real scholarships don\'t charge fees to receive money.' }, { id: 'p3', explain: 'Not a .gov.in site. Real ones are on the National Scholarship Portal (scholarships.gov.in).' }, { id: 'p4', explain: 'Deadline pressure.' }],
          explain: 'Apply only through scholarships.gov.in or your school.', skill: 'fraud', difficulty: 1 },
        { id: 'sc2', kind: 'post', from: 'School notice board (signed by Principal)', body: 'Applications for the National Means-cum-Merit Scholarship are open on scholarships.gov.in. Contact the office for help with forms. No fee.', answer: 0,
          flags: [], explain: 'Official portal, verified in person at school, no fee.', skill: 'fraud', difficulty: 1 },
        { id: 'sc3', kind: 'chat', from: '[[j1|Telegram: Board Exam Leaks 2026 📄]]', body: '[[j2|100% real Class 10 & 12 papers]] before exam. [[j3|Pay ₹499 via UPI to join VIP channel]].', answer: 1,
          flags: [{ id: 'j1', explain: 'Anonymous channel.' }, { id: 'j2', explain: 'Leaked papers are almost always fake, and trying to buy them is an offence.' }, { id: 'j3', explain: 'Pay-to-join channels vanish after collecting money.' }],
          explain: 'Exam "leak" channels are scams and can get students into legal trouble.', skill: 'fraud', difficulty: 2 },
        { id: 'sc4', kind: 'email', from: '[[k1|HR Amazon <amazon.hr.jobs2026@gmail.com>]]', subject: 'Work from home, ₹30,000/month, students welcome', body: 'No interview needed! [[k2|Pay ₹2,000 for your ID card and training kit]]. Send [[k3|Aadhaar and bank details]] to start.', answer: 1,
          flags: [{ id: 'k1', explain: 'Big companies don\'t hire from Gmail addresses.' }, { id: 'k2', explain: 'Real jobs pay you; they don\'t charge you.' }, { id: 'k3', explain: 'Identity documents can be misused to open accounts in your name.' }],
          explain: 'Fake job offers steal fees and identity documents.', skill: 'fraud', difficulty: 2 },
      ],
    }],
    outro: [{ speaker: 'lakshmi', text: 'If you have to pay to get paid, it\'s a scam. I\'ll share this list in the senior assembly.' }],
    takeaways: ['Real scholarships and jobs never charge fees', 'Use scholarships.gov.in and official notices', 'Exam leak channels are scams', 'Never send ID documents to strangers'],
  },
  {
    id: 'c23', number: 23, skill: 'cyberbullying', npc: 'rohan', location: 'auditorium',
    title: t('Be an Upstander', 'साथ खड़े हो', 'পাশে দাঁড়াও', 'पाठीशी उभे राहा', 'అండగా నిలబడు', 'துணை நில்'),
    summary: 'A meme about a new student is going viral.',
    intro: [{ speaker: 'rohan', text: 'There\'s a new girl, Meenal. Someone made a meme about her accent and it\'s everywhere. I know how she feels. What do we do?' }],
    stages: [{
      engine: 'chat', prompt: 'Your friends\' group shares the meme.', contact: { name: 'Squad 🔥', status: '6 members', color: '#ffa94d', group: true }, skill: 'cyberbullying', difficulty: 2, start: 'a',
      nodes: {
        a: { from: 'other', name: 'Kabir', text: '😂😂 this meme about the new girl is so funny, should I post it on my story?',
          options: [
            { text: '"Please don\'t. Imagine if it was about you. She\'s new and alone."', next: 'b', quality: 1, feedback: 'Empathy said simply. That changes minds.' },
            { text: '"Lol post it"', next: 'c', quality: 0, feedback: 'Encouraging it spreads the harm further.' },
            { text: 'React with 😐 and say nothing', next: 'c', quality: 0.3, feedback: 'Silence often looks like approval.' },
          ] },
        b: { from: 'other', name: 'Kabir', text: 'hmm ok fair. it\'s already in like 10 groups though',
          options: [
            { text: '"Let\'s report the original post and sit with Meenal at lunch."', next: 'd', quality: 1, feedback: 'Report the content AND support the person. Double upstander!' },
            { text: '"Nothing we can do now."', next: 'e', quality: 0.3, feedback: 'There\'s always something: report, support, tell an adult.' },
          ] },
        c: { from: 'narrator', text: 'The meme spreads further. Meenal doesn\'t come to school the next day. Ms. Lakshmi asks everyone who saw it to speak to her.',
          options: [
            { text: 'Go to Ms. Lakshmi, share what you saw, and apologise to Meenal', next: 'd', quality: 0.8, feedback: 'It takes courage to fix a mistake. Well done.' },
            { text: 'Stay quiet so you don\'t get in trouble', next: 'e', quality: 0, feedback: 'Speaking up helps Meenal and helps you too.' },
          ] },
        d: { from: 'narrator', text: 'At lunch, Meenal sits with you, Rohan and Kabir. She teaches everyone a word in Malayalam. The meme gets taken down after reports.', end: true },
        e: { from: 'narrator', text: 'The meme stays up. Rohan sits with Meenal alone. You can still join them.', end: true },
      },
    }],
    outro: [{ speaker: 'rohan', text: 'Bystanders watch. Upstanders act. Thanks for acting.' }],
    takeaways: ['Don\'t share hurtful content', 'Report the post, support the person', 'Silence can look like approval', 'It\'s never too late to make it right'],
  },
  {
    id: 'c24', number: 24, skill: 'social_engineering', npc: 'meera', location: 'auditorium',
    title: t('Unmasking Chhalia', 'छलिया का पर्दाफ़ाश', 'ছলিয়ার মুখোশ খোলা', 'छलियाचा पर्दाफाश', 'ఛలియా ముసుగు తీయడం', 'சலியாவின் முகமூடியை அகற்றுதல்'),
    summary: 'The final challenge: everything you have learned.',
    intro: [
      { speaker: 'meera', text: 'Annual Day. Chhalia knows the police are close, so he is sending one last wave of tricks to every phone in the auditorium, all at once.' },
      { speaker: 'meera', text: 'Stop this wave, and then look at your Case Board. You have collected enough clues to name him.' },
      { speaker: 'principal', text: 'The whole school is watching. Make us proud, Prahari!' },
    ],
    stages: [{
      engine: 'classify', prompt: 'Chhalia\'s final wave. Tap the warning signs, then decide.', verdicts: SV,
      items: [
        { id: 'z1', kind: 'sms', from: '[[za|+91 9XXXX 77001]]', body: 'Annual Day lucky draw! [[zb|You won a laptop]]. [[zc|Share the OTP we sent]] to confirm delivery.', answer: 1, flags: [{ id: 'za', explain: 'Unknown number.' }, { id: 'zb', explain: 'Prize you didn\'t enter.' }, { id: 'zc', explain: 'OTP request: always a scam.' }], explain: 'Prize + OTP request.', skill: 'passwords', difficulty: 1 },
        { id: 'z2', kind: 'link', from: 'QR code on Annual Day poster', body: 'Scan for photos: https://[[zd|srv-annualday-photos.login-verify.site]]', answer: 1, flags: [{ id: 'zd', explain: 'Real domain: login-verify.site.' }], explain: 'QR codes can hide phishing links. Check the domain after scanning.', skill: 'phishing', difficulty: 2 },
        { id: 'z3', kind: 'post', from: 'Vishal Sir, in person on stage', body: 'Photos of Annual Day will be on the school website shriramvidyalaya.edu.in/gallery next week.', answer: 0, flags: [], explain: 'Said in person, official domain.', skill: 'phishing', difficulty: 1 },
        { id: 'z4', kind: 'chat', from: '[[ze|"Kabir" (new account)]]', body: 'bro my account got hacked this is my new one. [[zf|send me ₹500 on UPI urgently]], [[zg|will return tmrw, don\'t call I can\'t talk]]', answer: 1, flags: [{ id: 'ze', explain: 'New account claiming to be a friend.' }, { id: 'zf', explain: 'Urgent money request.' }, { id: 'zg', explain: 'Refuses to be verified.' }], explain: 'Impersonation. Check with the real Kabir face to face.', skill: 'social_engineering', difficulty: 2 },
        { id: 'z5', kind: 'headline', from: '[[zh|Forwarded many times]]', body: '[[zi|BREAKING: School to be closed for one month]] due to virus, [[zj|says unnamed official]].', answer: 1, flags: [{ id: 'zh', explain: 'Chain message.' }, { id: 'zi', explain: 'Alarming headline.' }, { id: 'zj', explain: 'No named source.' }], explain: 'Check the school\'s official channels.', skill: 'misinformation', difficulty: 2 },
        { id: 'z6', kind: 'app', from: 'Play Store', body: '"Annual Day AR Filter" by [[zk|unknown developer]], 50 downloads, requests [[zl|SMS and Contacts]].', answer: 1, flags: [{ id: 'zk', explain: 'Unknown developer, tiny download count.' }, { id: 'zl', explain: 'A camera filter doesn\'t need SMS or contacts.' }], explain: 'Even official stores can host bad apps. Check permissions and developer.', skill: 'malware', difficulty: 3 },
      ],
    }],
    outro: [
      { speaker: 'meera', text: 'Wave stopped! Not one parent or student fell for it.' },
      { speaker: 'meera', text: 'Now, detective. Look at everything on the Case Board. Who is Chhalia?' },
    ],
    takeaways: ['Scams share the same tricks: urgency, fear, greed, secrecy, impersonation', 'Pause, check, and ask', 'Teach your family what you learned', 'Report fraud at 1930 / cybercrime.gov.in'],
  },
];

export const chapterById = (id: string) => CHAPTERS.find((c) => c.id === id);
