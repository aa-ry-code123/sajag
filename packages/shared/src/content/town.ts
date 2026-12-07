// Town missions: the lessons leave school and walk into real places in the town.
// Each one lives in a building (market, mobile shop, post office, bank, bus stand, police station),
// unlocks after a school chapter, and is played with the same engines as the chapters.
import type { HomeMission } from './types';
import { HOME_MISSIONS } from './home';

const t = (en: string, hi: string, bn: string, mr: string, te: string, ta: string) => ({ en, hi, bn, mr, te, ta });

export const TOWN_MISSIONS: HomeMission[] = [
  {
    id: 't01', skill: 'fraud', npc: 'gupta', location: 'market', unlockAfter: 'c02',
    title: t('The QR Sticker', 'क्यूआर स्टिकर', 'কিউআর স্টিকার', 'क्यूआर स्टिकर', 'QR స్టిక్కర్', 'QR ஸ்டிக்கர்'),
    summary: 'Something is wrong with the payments at Gupta Uncle\'s kirana store.',
    intro: [
      { speaker: 'gupta', text: 'Arre, Prahari! Three customers paid me this morning and not one rupee reached my account. The QR code is right there on the counter!' },
      { speaker: 'gupta', text: 'Come, check my shop like a detective. Toffee is your fee.' },
    ],
    stages: [{
      engine: 'dilemma', prompt: 'Look around Gupta Uncle\'s store.',
      steps: [
        { id: 'q1', skill: 'fraud', difficulty: 1, scene: 'You scan the counter QR code. The payment screen shows the name "Raju Traders", not "Gupta Kirana Store". The sticker edge looks freshly pasted.',
          question: 'What do you tell Gupta Uncle?',
          options: [
            { text: 'Someone pasted their own QR over his. Peel it off, check his real code, and always look at the name before paying', quality: 1, feedback: 'Exactly. A QR code is only a link to a name. The name on the screen is the truth.' },
            { text: 'It\'s fine, the code scans, so payments must be working', quality: 0, feedback: 'A code that scans can still send money to a stranger. The name was the clue.' },
            { text: 'Tell customers to pay in cash only, forever', quality: 0.4, feedback: 'Safe, but the real fix is to remove the fake sticker and check the name.' },
          ] },
        { id: 'q2', skill: 'fraud', difficulty: 2, scene: 'A "customer" on the phone says: "Uncle, I am sending you ₹2,000 advance for a bulk order. Just accept the request and enter your UPI PIN to receive it."',
          question: 'What should Gupta Uncle do?',
          options: [
            { text: 'Decline. You never enter a PIN to RECEIVE money, only to send it', quality: 1, feedback: 'Correct. A UPI PIN always means money leaving your account.' },
            { text: 'Enter the PIN, a bulk order is good business', quality: 0, feedback: 'That "collect request" takes ₹2,000 out of his account.' },
            { text: 'Ask him to send a smaller amount first', quality: 0.3, feedback: 'Any amount with a PIN is a payment from you. Just decline.' },
          ] },
        { id: 'q3', skill: 'fraud', difficulty: 2, scene: 'A boy shows a screenshot: "Payment successful ₹850" and starts walking away with a cricket bat. Gupta Uncle\'s phone made no "payment received" sound.',
          question: 'What is the safe move?',
          options: [
            { text: 'Check the bank app or the payment speaker before handing over anything. Screenshots can be edited', quality: 1, feedback: 'Yes. Only the shop\'s own account is proof.' },
            { text: 'Trust the screenshot, it has a green tick', quality: 0, feedback: 'Fake payment screenshots take seconds to make.' },
          ] },
      ],
    }],
    outro: [{ speaker: 'gupta', text: 'Raju Traders! On MY counter! From today I read the name every time. Here, two toffees. No, three.' }],
  },
  {
    id: 't02', skill: 'malware', npc: 'salim', location: 'mobile_shop', unlockAfter: 'c04',
    title: t('Mobile Point', 'मोबाइल पॉइंट', 'মোবাইল পয়েন্ট', 'मोबाइल पॉइंट', 'మొబైల్ పాయింట్', 'மொபைல் பாயிண்ட்'),
    summary: 'Help Salim Bhai keep his customers safe at the repair shop and cyber café.',
    intro: [
      { speaker: 'salim', text: 'Boss! Busy day. Phones to repair, kids printing homework, and one uncle who wants "free premium apps". Help me out?' },
    ],
    stages: [{
      engine: 'dilemma', prompt: 'A day at Mobile Point.',
      steps: [
        { id: 'm1', skill: 'privacy', difficulty: 1, scene: 'You logged into your email on the cyber café computer to print a project. The print is done.',
          question: 'Before you leave the computer, you…',
          options: [
            { text: 'Log out, close the browser, and never tick "remember me" on a shared computer', quality: 1, feedback: 'Perfect. The next person can\'t open your email.' },
            { text: 'Just close the tab', quality: 0.2, feedback: 'Closing a tab often keeps you logged in. The next user gets your account.' },
            { text: 'Leave it open, you\'ll be back tomorrow', quality: 0, feedback: 'Anyone can read and send email as you.' },
          ] },
        { id: 'm2', skill: 'malware', difficulty: 2, scene: 'An uncle asks Salim Bhai to install "Movie Premium MOD APK, all paid features free" from a website on his phone.',
          question: 'What should Salim Bhai say?',
          options: [
            { text: 'No. Modded apps from websites often hide spyware. Use the official store or the free version', quality: 1, feedback: 'Right. "Free premium" is the bait; your data is the price.' },
            { text: 'Install it but turn off the internet first', quality: 0.2, feedback: 'The app can steal data as soon as the internet is back.' },
            { text: 'Install it, everyone does', quality: 0, feedback: 'Popular doesn\'t mean safe.' },
          ] },
        { id: 'm3', skill: 'privacy', difficulty: 2, scene: 'Your own phone\'s screen is cracked. To repair it, the shop asks you to leave the phone overnight.',
          question: 'What do you do first?',
          options: [
            { text: 'Back up, sign out of important apps, remove the SIM and use the phone\'s repair/maintenance mode instead of giving your passcode', quality: 1, feedback: 'Great. The phone gets fixed; your life stays private.' },
            { text: 'Write the passcode on a sticky note on the phone', quality: 0, feedback: 'Anyone who touches the phone can open everything.' },
            { text: 'Give the passcode only to Salim Bhai, he\'s nice', quality: 0.4, feedback: 'Nice people have helpers and busy shops. Repair mode is safer.' },
          ] },
      ],
    }],
    outro: [{ speaker: 'salim', text: 'You should work here, boss! Log out, no mods, repair mode. I\'m putting that on a poster.' }],
  },
  {
    id: 't03', skill: 'social_engineering', npc: 'postmaster', location: 'post_office', unlockAfter: 'c08',
    title: t('The Parcel That Never Was', 'वो पार्सल जो था ही नहीं', 'যে পার্সেল ছিলই না', 'जे पार्सल कधी नव्हतेच', 'ఎప్పుడూ లేని పార్శిల్', 'இல்லாத பார்சல்'),
    summary: 'A scary "courier call" reaches the post office.',
    intro: [
      { speaker: 'postmaster', text: 'Beta, my neighbour Mrs. Khanna is sitting in my office, crying. A man called her about a parcel "full of illegal items" in her name.' },
      { speaker: 'postmaster', text: 'He is calling again now. Sit with her. Help her answer.' },
    ],
    stages: [{
      engine: 'chat', prompt: 'Mrs. Khanna puts the call on speaker.', contact: { name: 'Courier Customs Dept (+91 70XXX)', status: 'on call • 04:51', color: '#c62828' }, skill: 'social_engineering', difficulty: 3, start: 'a',
      nodes: {
        a: { from: 'them', text: 'Madam, your parcel to Taiwan has drugs and fake passports. I am connecting you to the Police. Do NOT disconnect and do NOT tell anyone, or you will be arrested today.',
          options: [
            { text: '"We will go to the police station ourselves." Then hang up.', next: 'b', quality: 1, feedback: 'Hanging up breaks the trap. Real police never arrest anyone over a phone call.' },
            { text: '"What is the tracking number?"', next: 'c', quality: 0.4, feedback: 'They will invent one. Every question keeps you on their call.' },
            { text: 'Stay quiet and keep listening, it sounds serious', next: 'c', quality: 0.1, feedback: 'Fear and secrecy are exactly what they need.' },
          ] },
        c: { from: 'them', text: 'Tracking FX-88213. Now switch on video call. An officer will verify you. To prove you are innocent, transfer your savings to a "safe RBI account". It will be returned.',
          options: [
            { text: 'No real officer asks for money or a video call. Hang up and report it on 1930.', next: 'b', quality: 1, feedback: 'There is no such thing as a "safe account" or a "digital arrest".' },
            { text: 'Join the video call to clear her name', next: 'd', quality: 0, feedback: 'The video "officer" is an actor in a fake police set.' },
          ] },
        d: { from: 'narrator', text: 'A man in a fake police uniform keeps her on video for three hours and takes ₹40,000. You call 1930 together. Never join such a call; just hang up.', end: true },
        b: { from: 'narrator', text: 'Shyam Lal ji checks the post office records: no parcel in Mrs. Khanna\'s name. You report the number on 1930 and cybercrime.gov.in.', end: true },
      },
    }],
    outro: [
      { speaker: 'postmaster', text: 'India Post, couriers, customs, police: none of them will ever keep you on a call, ask for money, or tell you to hide it from family.' },
      { speaker: 'postmaster', text: 'They call it "digital arrest". There is no such thing. Remember it. You may need it one day.' },
    ],
  },
  {
    id: 't04', skill: 'fraud', npc: 'manager', location: 'bank', unlockAfter: 'c12',
    title: t('Safe at the ATM', 'एटीएम पर सुरक्षित', 'এটিএম-এ নিরাপদ', 'एटीएमवर सुरक्षित', 'ATM వద్ద సురక్షితం', 'ATM-இல் பாதுகாப்பு'),
    summary: 'Mrs. D\'Souza trains young customers at Nagar Bank.',
    intro: [
      { speaker: 'manager', text: 'Ah, Sunita\'s child! Your Maa says you are the family\'s cyber guard. Today is "Safe Banking Day". Show the other children how it\'s done.' },
    ],
    stages: [{
      engine: 'dilemma', prompt: 'Safe Banking Day at Nagar Bank.',
      steps: [
        { id: 'b1', skill: 'fraud', difficulty: 2, scene: 'At the ATM with Papa\'s card, the card reader looks bulky and wobbles. A small camera-like strip sits above the keypad.',
          question: 'What do you do?',
          options: [
            { text: 'Don\'t use it. Tell the bank staff, and use another ATM. Always cover the keypad', quality: 1, feedback: 'Yes. That could be a skimmer that copies cards and records PINs.' },
            { text: 'Use it quickly and cover the PIN', quality: 0.3, feedback: 'Covering helps, but a skimmer still copies the card.' },
            { text: 'Use it, ATMs are always safe', quality: 0, feedback: 'Criminals attach fake parts to real ATMs.' },
          ] },
        { id: 'b2', skill: 'social_engineering', difficulty: 2, scene: 'The card gets stuck. A friendly man behind you says, "This happens. Type your PIN again while I hold the cancel button."',
          question: 'What is safest?',
          options: [
            { text: 'Never type a PIN with a stranger watching. Call the helpline printed in the ATM booth, from your own phone', quality: 1, feedback: 'The "helper" plans to watch the PIN and take the card.' },
            { text: 'Let him help, he knows the machine', quality: 0, feedback: 'This is a classic ATM trick.' },
          ] },
        { id: 'b3', skill: 'phishing', difficulty: 2, scene: 'Back home, an SMS: "Nagar Bank: Your debit card is BLOCKED. Update KYC within 2 hrs at nagarbank-kyc-update.in"',
          question: 'What do you tell Papa?',
          options: [
            { text: 'Don\'t click. KYC is done at the branch or the official app. Ask Maa, she works there!', quality: 1, feedback: 'Exactly. Banks don\'t send KYC links with deadlines.' },
            { text: 'Click it, the bank name is right there', quality: 0, feedback: 'Anyone can type a bank\'s name into an SMS. The link is fake.' },
          ] },
      ],
    }],
    outro: [{ speaker: 'manager', text: 'Excellent. And remember: the bank will never ask for your OTP, PIN or CVV. Not by call, not by SMS, not even me.' }],
  },
  {
    id: 't05', skill: 'malware', npc: 'pillai', location: 'bus_stand', unlockAfter: 'c15',
    title: t('Free Isn\'t Free', 'मुफ़्त, मुफ़्त नहीं', 'বিনামূল্যে মানে বিনামূল্যে নয়', 'मोफत म्हणजे मोफत नाही', 'ఉచితం ఉచితం కాదు', 'இலவசம் இலவசம் அல்ல'),
    summary: 'A school trip waits at the bus stand. Your phone is at 5%.',
    intro: [
      { speaker: 'pillai', text: 'School trip bus leaves at 8:15 sharp. You have twenty minutes, a dying phone, and a station full of "free" things. Choose wisely.' },
    ],
    stages: [{
      engine: 'dilemma', prompt: 'Twenty minutes at the bus stand.',
      steps: [
        { id: 's1', skill: 'malware', difficulty: 2, scene: 'Your phone is at 5%. There is a "FREE PHONE CHARGING" kiosk with loose USB cables. You also have Didi\'s power bank in your bag.',
          question: 'How do you charge?',
          options: [
            { text: 'Use the power bank, or your own charger in a wall socket. Never a public USB cable', quality: 1, feedback: 'Public USB ports can carry data, not just power.' },
            { text: 'Use the kiosk, but tap "Don\'t allow" if the phone asks to share data', quality: 0.6, feedback: 'Good instinct, but your own power is safest.' },
            { text: 'Plug into the kiosk, it\'s free', quality: 0.1, feedback: 'Tampered ports can try to read or infect phones.' },
          ] },
        { id: 's2', skill: 'privacy', difficulty: 2, scene: 'A Wi-Fi called "Free_Station_WiFi" opens a page: "Login with Google to continue" and asks for your email password.',
          question: 'What do you do?',
          options: [
            { text: 'Skip it. Use mobile data, and never type a password into a Wi-Fi login page', quality: 1, feedback: 'Fake hotspots exist only to collect passwords.' },
            { text: 'Log in, just for a minute', quality: 0, feedback: 'A minute is enough to steal an account.' },
          ] },
        { id: 's3', skill: 'social_engineering', difficulty: 2, scene: 'A polite stranger says his phone died and asks to borrow yours "for one urgent call".',
          question: 'What is the kind but safe choice?',
          options: [
            { text: 'Offer to dial the number yourself and hold the phone on speaker, or point him to the station master\'s phone', quality: 1, feedback: 'You help without handing over an unlocked phone.' },
            { text: 'Hand over your unlocked phone', quality: 0.1, feedback: 'He could read OTPs, open apps, or just walk away.' },
            { text: 'Say no rudely', quality: 0.5, feedback: 'Safe, but you can be safe and kind at the same time.' },
          ] },
      ],
    }],
    outro: [{ speaker: 'pillai', text: 'Charged, connected, and still in control of your phone. And the 8:15 leaves at 8:15. As always.' }],
  },
  {
    id: 't06', skill: 'fraud', npc: 'inspector', location: 'police', unlockAfter: 'c19',
    title: t('Report It Right', 'सही तरीके से रिपोर्ट करो', 'ঠিকভাবে রিপোর্ট করো', 'योग्य रीतीने तक्रार करा', 'సరిగ్గా రిపోర్ట్ చేయి', 'சரியாகப் புகார் செய்'),
    summary: 'Visit the real Cyber Cell and learn what police actually need.',
    intro: [
      { speaker: 'inspector', text: 'So you are the student collecting clues about "Chhalia". Sit. I am Inspector Kavita Rawat, Cyber Cell.' },
      { speaker: 'inspector', text: 'You said an "Inspector Vikram Rathore" called your school? There is no officer by that name in this district. Let\'s learn how to report properly, because you may need it soon.' },
    ],
    stages: [{
      engine: 'dilemma', prompt: 'Training at the Cyber Cell.',
      steps: [
        { id: 'r1', skill: 'fraud', difficulty: 2, scene: 'Ramu Kaka just lost ₹3,000 to a fake collect request, ten minutes ago.',
          question: 'What is the FIRST thing to do?',
          options: [
            { text: 'Call 1930 right away. In the first hours the money can often be frozen', quality: 1, feedback: 'Speed matters most. This is the "golden hour".' },
            { text: 'Wait a few days and see if the money comes back', quality: 0, feedback: 'Every hour makes recovery harder.' },
            { text: 'Message the scammer and ask for it back', quality: 0, feedback: 'They will only try to take more.' },
          ] },
        { id: 'r2', skill: 'fraud', difficulty: 2, scene: 'Ramu Kaka wants to delete the whole chat because it makes him feel foolish.',
          question: 'What should he keep?',
          options: [
            { text: 'Everything: screenshots, the phone number, UPI ID, transaction ID, date and time. Don\'t delete the chat', quality: 1, feedback: 'Evidence wins cases. Nobody should feel ashamed of being tricked.' },
            { text: 'Delete it, it\'s embarrassing', quality: 0, feedback: 'The chat is the best evidence police have.' },
          ] },
        { id: 'r3', skill: 'social_engineering', difficulty: 3, scene: 'The next day someone calls: "I am from the Cyber Cell. We recovered your ₹3,000. Pay a ₹500 processing fee to release it."',
          question: 'What is this?',
          options: [
            { text: 'A second scam. Real police never charge a fee to return money. Hang up and tell the officer handling the case', quality: 1, feedback: 'Scammers target victims twice with fake "recovery" calls.' },
            { text: 'Pay ₹500 to get ₹3,000 back, good deal', quality: 0, feedback: 'You lose ₹500 more. There is no fee.' },
          ] },
        { id: 'r4', skill: 'social_engineering', difficulty: 3, scene: 'Inspector Kavita asks: "How do you know a caller is really from the police?"',
          question: 'Which answer is right?',
          options: [
            { text: 'Hang up and call the police station\'s official number yourself. Real police never ask for secrecy, apps, money or video calls', quality: 1, feedback: 'Verify through a channel YOU choose. That beats every trick.' },
            { text: 'If they know my name and school, they must be real', quality: 0, feedback: 'Scammers collect personal details from posts and leaks.' },
          ] },
      ],
    }],
    outro: [
      { speaker: 'inspector', text: 'Good. Now listen carefully. If this "Vikram" ever tells you to keep a secret from your parents, that is not police work. That is a trap.' },
      { speaker: 'inspector', text: 'You tell your parents, and you call 1930. We will be ready.' },
    ],
  },
];

/** Home and town missions together: everything outside the school chapters. */
export const SIDE_MISSIONS: HomeMission[] = [...HOME_MISSIONS, ...TOWN_MISSIONS];
