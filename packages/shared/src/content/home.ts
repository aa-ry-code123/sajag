// Gruham (home) missions. They unlock as the school chapters are completed, and bring
// the lessons home: the player protects their own family. Bad choices leave consequences in the house.
import type { HomeMission } from './types';

const t = (en: string, hi: string, bn: string, mr: string, te: string, ta: string) => ({ en, hi, bn, mr, te, ta });

export const HOME_MISSIONS: HomeMission[] = [
  {
    id: 'h01', skill: 'fraud', npc: 'maa', location: 'kitchen', unlockAfter: 'c03',
    title: t("Maa's KYC Call", 'माँ का केवाईसी कॉल', 'মায়ের কেওয়াইসি কল', 'आईचा केवायसी कॉल', 'అమ్మకు KYC కాల్', 'அம்மாவின் KYC அழைப்பு'),
    summary: 'A "bank officer" is on the phone with Maa.',
    intro: [
      { speaker: 'maa', text: 'Beta, come here! A man from "head office" says my account KYC has expired. He is sending a link and needs the code.' },
      { speaker: 'maa', text: 'He sounds very official. He even knew my name and branch!' },
    ],
    stages: [{
      engine: 'chat', prompt: 'Maa hands you the phone on speaker.', contact: { name: 'Unknown caller (+91 89XXX)', status: 'on call • 02:14', color: '#ff4d4d' }, skill: 'fraud', difficulty: 2, start: 'a',
      nodes: {
        a: { from: 'them', text: 'Hello? Madam\'s KYC will expire in 30 minutes. Please click the link I sent and tell me the 6-digit code you receive.',
          options: [
            { text: '"We\'ll visit the branch ourselves. Goodbye." Then hang up.', next: 'b', quality: 1, feedback: 'Hang up and verify through the official channel. Perfect.' },
            { text: '"Can you tell me your employee ID?"', next: 'c', quality: 0.4, feedback: 'Scammers invent IDs instantly. Asking questions keeps you on the line.' },
            { text: 'Read out the code to help Maa quickly', next: 'd', quality: 0, feedback: 'The code authorises a transaction or a new device. Never share it.' },
          ] },
        c: { from: 'them', text: 'Employee ID SBI-44721. Madam, if you don\'t do it now, the account will be frozen and salary will not come!',
          options: [
            { text: 'Fear and a deadline: hang up and tell Maa to call the number on her passbook.', next: 'b', quality: 1, feedback: 'You spotted the pressure tactic.' },
            { text: 'Share the code to avoid the account freezing', next: 'd', quality: 0, feedback: 'The threat was the trick.' },
          ] },
        b: { from: 'narrator', text: 'Maa calls the number printed on her passbook. The bank confirms: no KYC issue, and they never call for codes. Maa hugs you.', end: true },
        d: { from: 'narrator', text: '₹18,000 disappears from Maa\'s account. You call 1930 immediately. Fast reporting gives the best chance of freezing the money.', end: true },
      },
    }],
    outro: [{ speaker: 'maa', text: 'I work in a bank and I almost fell for it! From now on, our family rule: no codes on calls, ever.' }],
    failFlag: 'maa_scammed',
  },
  {
    id: 'h02', skill: 'fraud', npc: 'didi', location: 'didi_room', unlockAfter: 'c11',
    title: t("Didi's Dream Sneakers", 'दीदी के सपनों के जूते', 'দিদির স্বপ্নের স্নিকার', 'ताईचे स्वप्नातले शूज', 'అక్క కలల స్నీకర్లు', 'அக்காவின் கனவு ஷூக்கள்'),
    summary: 'Didi found sneakers at 85% off. Check the shop on the computer.',
    intro: [{ speaker: 'didi', text: 'Okay, Mr./Ms. Cyber Expert. These sneakers are ₹1,499 instead of ₹9,999! Check the site on the study computer before I pay?' }],
    stages: [{
      engine: 'classify', prompt: 'Inspect the shop "SneakerVault India". Tap the warning signs.', verdicts: ['Safe to buy', 'Don\'t buy'],
      items: [
        { id: 'hs1', kind: 'link', from: 'Address bar', body: 'https://[[a|sneakervault-india.shop]]/limited-sale', answer: 1, flags: [{ id: 'a', explain: 'A brand-new ".shop" domain with no history.' }], explain: 'Check how old a shop is and search for reviews outside the site.', skill: 'phishing', difficulty: 1 },
        { id: 'hs2', kind: 'ad', from: 'Checkout page', body: '[[b|Cash on delivery unavailable]]. Pay via [[c|UPI to "ramesh.k2291@okaxis"]]. [[d|No returns on sale items]].', answer: 1, flags: [{ id: 'b', explain: 'No COD and no returns: no protection.' }, { id: 'c', explain: 'Paying a personal UPI ID, not a payment gateway.' }, { id: 'd', explain: 'You can\'t get your money back.' }], explain: 'Real stores use payment gateways and offer refunds.', skill: 'fraud', difficulty: 2 },
        { id: 'hs3', kind: 'post', from: 'Contact page', body: '[[e|Only a WhatsApp number]]. [[f|No company address or GST number]].', answer: 1, flags: [{ id: 'e', explain: 'Genuine businesses list proper contact details.' }, { id: 'f', explain: 'Registered businesses show a GSTIN and address.' }], explain: 'No way to hold them accountable.', skill: 'fraud', difficulty: 2 },
      ],
    }],
    outro: [{ speaker: 'didi', text: 'Ugh, you\'re right. I\'ll buy them in the official app during the real sale. Thanks, little genius.' }],
    failFlag: 'didi_scammed',
  },
  {
    id: 'h03', skill: 'misinformation', npc: 'dadaji', location: 'dadaji_room', unlockAfter: 'c12',
    title: t("Dadaji's Forwards", 'दादाजी के फ़ॉरवर्ड', 'দাদুর ফরোয়ার্ড', 'आजोबांचे फॉरवर्ड', 'తాతగారి ఫార్వర్డ్‌లు', 'தாத்தாவின் பகிர்வுகள்'),
    summary: 'Help Dadaji decide which messages to forward to his five groups.',
    intro: [{ speaker: 'dadaji', text: 'Arre, come here. I have important news to forward to all my groups. You check first, you are the expert now.' }],
    stages: [{
      engine: 'classify', prompt: 'Should Dadaji forward these?', verdicts: ['Forward', 'Don\'t forward'],
      items: [
        { id: 'hd1', kind: 'chat', from: '[[a|Forwarded many times]]', body: 'New ₹2000 notes have a [[b|GPS nano chip]] to track black money! [[c|Share with 10 groups]].', answer: 1, flags: [{ id: 'a', explain: 'Chain message.' }, { id: 'b', explain: 'This claim was debunked by the RBI.' }, { id: 'c', explain: 'Share-pressure.' }], explain: 'A famous hoax. RBI denied it.', skill: 'misinformation', difficulty: 1 },
        { id: 'hd2', kind: 'chat', from: 'Family group: cousin Neha', body: 'Neha\'s wedding is on 14 Feb in Pune. Card attached. Please RSVP to Bua!', answer: 0, flags: [], explain: 'Personal family news from a known person. Lovely to share in the family group.', skill: 'misinformation', difficulty: 1 },
        { id: 'hd3', kind: 'chat', from: '[[d|Unknown number]]', body: 'Pensioners: [[e|update Jeevan Pramaan via this link]] [[f|or pension stops on Monday]]. bit.ly/jp-upd', answer: 1, flags: [{ id: 'd', explain: 'Unknown sender.' }, { id: 'e', explain: 'Official life certificates are done at jeevanpramaan.gov.in, banks or post offices.' }, { id: 'f', explain: 'Threat + deadline.' }], explain: 'Targets senior citizens. Use only official portals.', skill: 'fraud', difficulty: 2 },
      ],
    }],
    outro: [{ speaker: 'dadaji', text: 'Hmm. So when it says "share with everyone", I should share with no one! You have taught your teacher-grandfather something today.' }],
    failFlag: 'dadaji_forwarded',
  },
  {
    id: 'h04', skill: 'malware', npc: 'papa', location: 'study', unlockAfter: 'c06',
    title: t('The Free Game', 'मुफ़्त गेम', 'ফ্রি গেম', 'मोफत गेम', 'ఉచిత ఆట', 'இலவச விளையாட்டு'),
    summary: 'A "free full version" game download on the family computer.',
    intro: [{ speaker: 'papa', text: 'Your cousin sent a link: the new cricket game, full version, free! Shall we install it on the study computer? You decide, champ.' }],
    stages: [{
      engine: 'dilemma', prompt: 'The download page is open on the study computer.',
      steps: [
        { id: 'hg1', scene: 'The page says "CricketLegends2026_FULL_CRACK.exe (35 MB)". The real game is 40 GB.', question: 'What does the file size tell you?', skill: 'malware', difficulty: 2,
          options: [
            { text: 'A 35 MB file can\'t be a 40 GB game. It\'s probably malware.', quality: 1, feedback: 'Great detective work.' },
            { text: 'Maybe it\'s compressed really well', quality: 0, feedback: 'No compression shrinks 40 GB to 35 MB.' },
          ] },
        { id: 'hg2', scene: 'The installer asks: "Disable Windows Security to continue installation."', question: 'What now?', skill: 'malware', difficulty: 1,
          options: [
            { text: 'Cancel, delete the file and run a scan', quality: 1, feedback: 'Correct. No real software needs you to disable protection.' },
            { text: 'Disable it just for a minute', quality: 0, feedback: 'One minute is all malware needs.' },
          ] },
        { id: 'hg3', scene: 'Papa asks how to get the game safely.', question: 'Your advice?', skill: 'malware', difficulty: 1,
          options: [
            { text: 'Buy or download it from an official store; wait for a sale', quality: 1, feedback: 'Official stores, official sales.' },
            { text: 'Find a different crack site', quality: 0, feedback: 'All crack sites carry the same risks.' },
          ] },
      ],
    }],
    outro: [{ speaker: 'papa', text: 'Official store it is. There\'s a sale next week anyway! Good thing we have you.' }],
    failFlag: 'pc_infected',
  },
  {
    id: 'h05', skill: 'passwords', npc: 'papa', location: 'living', unlockAfter: 'c04',
    title: t("Papa's Router", 'पापा का राउटर', 'বাবার রাউটার', 'बाबांचा राउटर', 'నాన్న రూటర్', 'அப்பாவின் ரூட்டர்'),
    summary: 'The home Wi-Fi still uses the password printed on the router.',
    intro: [
      { speaker: 'papa', text: 'Why is the internet so slow? ...Oh. The Wi-Fi has 14 devices connected. We only have 6!' },
      { speaker: 'papa', text: 'The password is "admin1234", the one on the sticker. Neighbours must be using it. Help me make a new one?' },
    ],
    stages: [{ engine: 'password', prompt: 'Create a new Wi-Fi password for the family. Long, and easy to read out to guests.', target: 'Home Wi-Fi (Gruham_5G)', personal: ['gruham', 'admin', 'wifi', 'rajesh', 'anjali', 'priya'], minScore: 3, skill: 'passwords' }],
    outro: [{ speaker: 'papa', text: 'Six devices. And everything\'s fast again! I\'ll also update the router\'s admin password, not just the Wi-Fi one.' }],
    failFlag: 'wifi_weak',
  },
  {
    id: 'h06', skill: 'wellbeing', npc: 'maa', location: 'bedroom', unlockAfter: 'c13',
    title: t('The Midnight Scroll', 'आधी रात की स्क्रॉल', 'মাঝরাতের স্ক্রল', 'मध्यरात्रीचे स्क्रोल', 'అర్ధరాత్రి స్క్రోల్', 'நள்ளிரவு ஸ்க்ரோல்'),
    summary: 'It\'s 11:45 pm and your phone is buzzing.',
    intro: [{ speaker: 'maa', text: 'Beta, it\'s nearly midnight and I can see the phone light under your door. School tomorrow!' }],
    stages: [{
      engine: 'dilemma', prompt: 'In your bedroom, late at night.',
      steps: [
        { id: 'hm1', scene: 'Your friends are still sending memes. 47 unread messages.', question: 'What do you do?', skill: 'wellbeing', difficulty: 1,
          options: [
            { text: 'Turn on "Do Not Disturb" and put the phone outside the room', quality: 1, feedback: 'Your friends will still be there in the morning. Sleep won\'t wait.' },
            { text: 'Reply to all 47 first', quality: 0, feedback: 'That\'s another hour gone, and blue light keeps your brain awake.' },
          ] },
        { id: 'hm2', scene: 'You feel anxious you\'ll miss something important.', question: 'What helps?', skill: 'wellbeing', difficulty: 2,
          options: [
            { text: 'Remind yourself it\'s FOMO; important things can wait till morning', quality: 1, feedback: 'Naming the feeling makes it smaller.' },
            { text: 'Keep checking every few minutes', quality: 0, feedback: 'Checking feeds the anxiety loop.' },
          ] },
      ],
    }],
    outro: [{ speaker: 'maa', text: 'Good night, my Prahari. Even guards need sleep.' }],
    failFlag: 'tired',
  },
];

export const homeMissionById = (id: string) => HOME_MISSIONS.find((m) => m.id === id);
