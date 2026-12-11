// The Black Kite ("Kaali Patang") beats (docs/story.md). These ids (s28..s34) were added after the first
// 27 beats, so they are slotted into the story order in chapters.ts, not appended: s28 closes Act 1,
// s29 and s30 sit in Act 2, s31 to s34 in Act 3. The `number` field is the position in that order.
// Never call them chapters in player-facing text.
import type { Chapter } from './types';
import { PATANG_RAJA } from './saga';

const t = (en: string, hi: string, bn: string, mr: string, te: string, ta: string) => ({ en, hi, bn, mr, te, ta });

// ------------------------------------------------------------------ s28 (Act 1, after s08)
export const S28: Chapter = {
  id: 's28', number: 9, act: 1, skill: 'privacy', npc: 'constable', location: 'auto_stand',
  title: t('Snatched!', 'झपट लिया!', 'ছিনতাই!', 'हिसकावला!', 'లాక్కెళ్లారు!', 'பறிப்பு!'),
  summary: 'At the Junction auto stand two helmeted riders on a scooter snatch Dadaji\'s phone out of his hand. A black kite sticker on the mudguard. Within minutes, his number starts asking the family for money.',
  objective: 'Dadaji is at the Junction auto stand. Something just happened. Run!',
  hook: { thread: 'didi', text: 'CALL ME. no wait don\'t call, Dadaji\'s phone got SNATCHED at the Junction auto stand 😰 he\'s ok, Bhavesh Bhai is with him. Maa\'s in a meeting. can you go?? you\'re closest' },
  intro: [
    { speaker: 'player', text: '(The auto stand. Dadaji is sitting on Bhavesh Bhai\'s auto step, holding his elbow, very red in the face. Not hurt. Furious.)' },
    { speaker: 'dadaji', text: 'Thirty-five years at this station and nobody took so much as my pen! I was telling Shah about the pension SMS, and whoosh, a scooter, two helmets, gone!' },
    { speaker: 'bhavesh', text: 'I saw them, beta. No number plate at the back. Only a sticker on the mudguard: a black kite. Like a Uttarayan patang, but all black.' },
    { speaker: 'constable', text: 'Jai Hind. Constable Jadeja, Junction beat. Third phone this week near the station, uncle. Same scooter, same sticker. Is the phone locked?' },
    { speaker: 'dadaji', text: 'Locked? It has a pattern. An L. For "Lalbhai". My name.' },
    { speaker: 'constable', text: 'Then we have to be faster than them. The phone is not the treasure, uncle. The SIM and the apps on it are. Beta, you have your phone? Good. Let\'s work.' },
  ],
  stages: [{
    engine: 'dilemma', prompt: 'The auto stand, 6:10 PM. Dadaji\'s phone is somewhere in Palanpur with two strangers. Every minute counts.',
    steps: [
      {
        id: 's28a', scene: 'The scooter turned towards the goods yard. Kabir, who just arrived on his cycle, is already pointing it that way.', speaker: 'kabir',
        question: '"I can catch them! Come on!" What do you do first?',
        options: [
          { text: 'Nobody chases. Open "Find my device" on your phone, ring Dadaji\'s phone and lock it with a message: "Lost phone, call this number".', quality: 1, feedback: 'Fast and safe. A locked phone is a brick to the thief, and you stayed out of danger.' },
          { text: 'Chase the scooter on the cycle.', quality: 0, feedback: 'Never chase thieves. A phone can be replaced. You can\'t. Leave that to the police.' },
          { text: 'Post on Reelz: "Phone stolen!! Call Dadaji on his number!"', quality: 0.2, feedback: 'The thieves have that number now. Posting it only helps strangers. Lock it first.' },
        ],
        skill: 'privacy', difficulty: 1,
      },
      {
        id: 's28b', scene: 'Constable Jadeja: "Uncle, which bank and pension apps were on it? Do OTPs come to this SIM?" Dadaji goes pale: "All of them."', speaker: 'constable',
        question: 'What about the SIM card?',
        options: [
          { text: 'Call the mobile operator right now and block the SIM. They can give Dadaji a new SIM with the same number tomorrow.', quality: 1, feedback: 'Blocking the SIM means no OTP for Dadaji\'s pension or bank can reach the thieves.' },
          { text: 'Wait till tomorrow, the shop is closed now.', quality: 0.2, feedback: 'The operator\'s helpline works all night. Thieves move fastest in the first few hours.' },
          { text: 'It\'s an old phone, let them keep it.', quality: 0, feedback: 'The old phone doesn\'t matter. The SIM receives every OTP that unlocks Dadaji\'s money.' },
        ],
        skill: 'passwords', difficulty: 2,
      },
      {
        id: 's28c', scene: 'Your phone buzzes. The Senior Citizens group: a message FROM DADAJI\'S NUMBER: "I am in hospital, urgent, send ₹5,000 to this UPI, don\'t call, can\'t talk." Shah uncle has already replied "sending".', speaker: 'dadaji',
        question: 'Dadaji is sitting right next to you, very much not in hospital. What now?',
        options: [
          { text: 'Post in the group from Dadaji\'s side: "My phone was stolen. Don\'t send money, don\'t click anything from my number." Call Shah uncle directly.', quality: 1, feedback: 'You warned everyone on a channel they trust, and called the one person about to pay.' },
          { text: 'Reply to the thief: "We know it\'s you!"', quality: 0.1, feedback: 'He doesn\'t care. Warn the people he\'s trying to trick instead.' },
          { text: 'Do nothing, people will figure it out.', quality: 0, feedback: 'Shah uncle was already sending. Scams on a stolen phone work because the message comes from a name you trust.' },
        ],
        skill: 'social_engineering', difficulty: 2,
      },
      {
        id: 's28d', scene: 'Constable Jadeja writes everything in his notebook. "Now the paperwork. The boring part that catches thieves."', speaker: 'constable',
        question: 'What should Dadaji do next?',
        options: [
          { text: 'File the police complaint and block the phone\'s IMEI on the government\'s Sanchar Saathi portal, so the phone can\'t be used on any network in India.', quality: 1, feedback: 'With the IMEI blocked the phone is useless to sell, and if it turns up, it can find its way back to Dadaji.' },
          { text: 'It\'s just a phone. Don\'t bother the police.', quality: 0.1, feedback: 'Every report shows the police a pattern. Third phone this week, same scooter: that\'s a gang.' },
          { text: 'Post a blurry photo of the riders online and ask people to "find them".', quality: 0.3, feedback: 'You might accuse the wrong people. Give the photo and the sticker to the police instead.' },
        ],
        skill: 'fraud', difficulty: 2,
      },
    ],
  }],
  outro: [
    { speaker: 'constable', text: 'Locked, SIM blocked, IMEI blocked, group warned, complaint filed. In under half an hour. Beta, I have grown men who take three days.' },
    { speaker: 'dadaji', text: 'And not one rupee lost. Shah got your call just in time. Twelve years old and running my railway for me.' },
    { speaker: 'constable', text: 'One thing bothers me. Snatchers usually sell the phones and forget them. These people use the SIMs the same night, for scams. Somebody is organising them. That kite sticker...' },
    { speaker: 'player', text: '(I took a photo of the sticker Bhavesh Bhai drew on the back of a ticket. A black kite. I\'m pinning it on my Case Board.)' },
  ],
  takeaways: [
    'If a phone is stolen: lock it, block the SIM, block the IMEI on Sanchar Saathi, report it.',
    'A stolen number will message your contacts for money. Warn them on another channel.',
    'Never chase thieves. Things can be replaced; you can\'t.',
  ],
  journal: 'Two helmets on a scooter snatched Dadaji\'s phone. We locked it, blocked the SIM, warned the family group and filed a complaint with Constable Jadeja in half an hour. The scooter had a black kite sticker. Third phone this week, same kite.',
};

// ------------------------------------------------------------------ s29 (Act 2, after s14)
export const S29: Chapter = {
  id: 's29', number: 16, act: 2, skill: 'social_engineering', npc: 'bhavesh', location: 'auto_stand',
  title: t('The Wrong Car', 'ग़लत गाड़ी', 'ভুল গাড়ি', 'चुकीची गाडी', 'తప్పు కారు', 'தவறான கார்'),
  summary: 'After the open day, "StarMaker" offers the crew a free ride home with a partner app. A silver car is waiting at the auto stand. Its number plate doesn\'t match the app.',
  objective: 'It\'s getting dark. A "free ride" is waiting at the Junction auto stand. Check it before you get in.',
  hook: { thread: 'sameer', text: 'Superstars! 🌟 Long day at the police station, haan? StarMaker pays your ride home! Download our partner app QuikCab Lite (quikcab-lite.apk) 🚗 My driver is waiting at the Junction auto stand. Silver car. Don\'t keep him waiting 😉' },
  intro: [
    { speaker: 'kabir', text: 'FREE RIDE. Bro. He\'s still trying, after the police and everything? ...Should we just take the ride though? It\'s free.' },
    { speaker: 'ananya', text: 'He sent an app as an APK file. Not from the app store. That\'s already two red flags and a half.' },
    { speaker: 'zoya', text: 'There. The silver car with the lights flashing. The driver is waving at us like he knows us.' },
    { speaker: 'bhavesh', text: '(leaning out of his auto) Beta! That car has been sitting there forty minutes with the engine running. Not a taxi. No permit sticker. Come here first.' },
    { speaker: 'player', text: '(The message said "partner car GJ 08 AB 4521". I squint at the plate on the silver car.)' },
  ],
  stages: [{
    engine: 'dilemma', prompt: 'The Junction auto stand, 7:20 PM. Street lights flickering on. A silver car, a waving driver, and Bhavesh Bhai\'s auto right beside you.',
    steps: [
      {
        id: 's29a', scene: 'The "QuikCab Lite" file is sitting in your downloads. Kabir: "Install it, we\'ll see where the driver is!"', speaker: 'kabir',
        question: 'What do you do with the app?',
        options: [
          { text: 'Delete it. Ride apps come from the real app store, never as a file in a DM.', quality: 1, feedback: 'An APK from a stranger can read your SMS, contacts and location. Deleting it was the right call.' },
          { text: 'Install it. It\'s just a cab app.', quality: 0, feedback: 'It asks for SMS, contacts and "Accessibility". A ride app needs none of that to drive you home.' },
          { text: 'Forward it to the crew so everyone can try.', quality: 0.1, feedback: 'Now four more phones are at risk. Don\'t share files you wouldn\'t open yourself.' },
        ],
        skill: 'malware', difficulty: 1,
      },
      {
        id: 's29b', scene: 'You read the plate on the silver car: GJ 08 KP 0711. The message said GJ 08 AB 4521. The driver calls out: "Sameer sir sent me! AC car! Hop in, hop in!"', speaker: '"Driver" (silver car)',
        question: 'The plate doesn\'t match. What now?',
        options: [
          { text: 'Don\'t get in. If the plate, the driver\'s name or the photo don\'t match, it isn\'t your ride. Step back to Bhavesh Bhai.', quality: 1, feedback: 'Plate, name, photo, PIN. If any of them doesn\'t match, you don\'t get in. Ever.' },
          { text: 'Get in. He knows Sameer\'s name, so he must be the right car.', quality: 0, feedback: 'Knowing a name proves nothing. Anyone who sent the message knows it.' },
          { text: 'Walk up to his window and ask him to show the app.', quality: 0.3, feedback: 'Checking is good, but not at a stranger\'s car window. Check from where the people are.' },
        ],
        skill: 'privacy', difficulty: 1,
      },
      {
        id: 's29c', scene: 'The driver gets out, smiling: "Arre, your Papa called me also. Tell me your house, Heera Bazaar side, na? I\'ll drop you to the door."', speaker: '"Driver" (silver car)',
        question: 'He\'s walking towards you.',
        options: [
          { text: 'Stay with the crowd and Bhavesh Bhai, and call Papa on speaker: "Did you send a car?"', quality: 1, feedback: 'Papa: "What car? Don\'t move, I\'m coming." The driver suddenly remembers another booking.' },
          { text: 'Tell him your address so he can check it.', quality: 0, feedback: 'Never give your address to someone you don\'t know, especially someone trying to guess it.' },
          { text: 'Argue with him: "You\'re fake!"', quality: 0.3, feedback: 'You\'re right, but arguing keeps you near him. Move to where the people are and call home.' },
        ],
        skill: 'social_engineering', difficulty: 2,
      },
      {
        id: 's29d', scene: 'The silver car pulls out fast, no indicator, and disappears towards the goods yard road.', speaker: 'bhavesh',
        question: 'Kabir grabs his cycle: "Let\'s follow it!" What do you do?',
        options: [
          { text: 'Write down the plate, the time, the colour and the app name, and send it all to Inspector Kavita.', quality: 1, feedback: 'Details, not heroics. That plate number is now evidence.' },
          { text: 'Follow it on cycles.', quality: 0, feedback: 'Never follow a stranger\'s car. Your job is to get home safe and tell an adult.' },
          { text: 'Post the plate on Reelz: "KIDNAPPER CAR, SHARE!"', quality: 0.3, feedback: 'That could start a panic, or get an innocent car owner hurt. Give it to the police.' },
        ],
        skill: 'social_engineering', difficulty: 2,
      },
    ],
  }],
  outro: [
    { speaker: 'bhavesh', text: 'Chalo, my auto. Everyone in, I drop each of you. And you, share the trip with your Maa from your real ride app. My number, my plate, my face. All checkable.' },
    { speaker: 'player', text: '(Maa replies in four seconds: "Seen. Tracking you. Proud of you.")' },
    { speaker: 'inspector', text: '(voice note) Got the plate. GJ 08 KP 0711. Well done for not getting in. Nobody follows that car. Nobody. We will.' },
    { speaker: 'ananya', text: 'KP. Like... Kaali Patang? Black kite? Or am I seeing kites everywhere now?' },
  ],
  takeaways: [
    'Before any ride: the plate, the driver\'s name and photo, and the ride PIN must all match.',
    'Ride apps come from the app store, never as a file in a message.',
    'Share your trip with family, and when in doubt, stay where the people are and call home.',
  ],
  journal: 'Sameer sent us a "free ride" app and a silver car. The plate was wrong: GJ 08 KP 0711. We didn\'t get in. Bhavesh Bhai drove us home and Maa tracked the whole trip. Ananya says KP = Kaali Patang.',
};

// ------------------------------------------------------------------ s30 (Act 2, after s16)
export const S30: Chapter = {
  id: 's30', number: 19, act: 2, skill: 'fraud', npc: 'karan', location: 'bank',
  title: t('Rent-a-Account', 'खाता किराए पर', 'অ্যাকাউন্ট ভাড়া', 'खातं भाड्याने', 'అకౌంట్ అద్దెకు', 'கணக்கு வாடகைக்கு'),
  summary: 'Kabir wants to pay back his Ammi\'s ₹1,800 by "renting" his student bank account to "Easy Earn Bunty" for ₹500 a week. At Nagar Bank, a college student called Karan shows what happened when he did the same.',
  objective: 'Stop Kabir at Nagar Bank before he "rents out" his bank account.',
  hook: { thread: 'kabir', text: 'bro I found how to pay back Ammi\'s ₹1,800 😎 "Easy Earn Bunty" pays students ₹500/week just to USE your bank account. no work!! I\'m at Nagar Bank getting my passbook. legal hai, he said' },
  intro: [
    { speaker: 'kabir', text: 'You came! Look, Bunty bhai says money comes into my account, I send it on, I keep ₹500. I don\'t even touch it. It\'s like being a... postman. For money.' },
    { speaker: 'karan', text: '(from the next chair, quietly) A postman. That\'s what he told me too.' },
    { speaker: 'karan', text: 'Sorry, I heard. I\'m Karan. B.Com second year. Six months ago "Bunty" paid me ₹500 a week for my account. Today my account is frozen, there\'s a police notice at my house, and my college fees are stuck inside.' },
    { speaker: 'manager', text: 'Karan is helping us now. He\'s not a criminal, he\'s a student who was used. The money in his account came from people who were cheated. Kabir, give me that passbook, please.' },
    { speaker: 'kabir', text: 'But... Bunty is messaging right now. He says if I back out, I "waste his time". Can you talk to him? My hands are sweating.' },
  ],
  stages: [{
    engine: 'chat', prompt: 'Kabir hands you his phone. "Easy Earn Bunty" is typing. Karan and Mrs. D\'Souza watch over your shoulder.',
    contact: { name: 'Easy Earn Bunty 💸', status: 'online · "100% legal student income"', color: '#6d6d6d' }, skill: 'fraud', difficulty: 2, start: 'a',
    nodes: {
      a: { from: 'them', text: 'Kabir bro 😎 passbook done? Send me: account number, IFSC, the UPI PIN and the SIM that\'s linked. You keep ₹500 every Friday. Easy money 💸',
        options: [
          { text: 'Why do you need someone else\'s account to move your own money?', next: 'b', quality: 1, feedback: 'The right question. An honest business uses its own account.' },
          { text: 'Ok, sending the PIN now.', next: 'pin', quality: 0, feedback: 'A UPI PIN is like the key to your house. Never, to anyone.' },
          { text: '(Block him without a word)', next: 'block', quality: 0.7, feedback: 'Safe! But Kabir is still scared and Karan\'s evidence matters. Tell the adults too.' },
        ] },
      pin: { from: 'narrator', text: 'Karan puts his hand gently over the screen. "Don\'t. That\'s exactly the message I sent. Ask him something first."',
        options: [
          { text: 'Okay. Why does he need my account at all?', next: 'b', quality: 0.6, feedback: 'Pausing to ask is always allowed.' },
        ] },
      block: { from: 'narrator', text: 'Kabir: "Wait, before you block him, Mrs. D\'Souza says screenshots first. For the police."',
        options: [
          { text: 'Right. Screenshots first, then ask him one question to see what he says.', next: 'b', quality: 0.8, feedback: 'Evidence first, then block.' },
        ] },
      b: { from: 'them', text: 'Arre, tax reasons bro 😅 Big company, too much money, bank limits. Students\' accounts are "clean". Everyone in Palanpur College does it. Totally legal.',
        options: [
          { text: 'Money from strangers going through my account is called being a money mule. It\'s a crime, even if I keep only ₹500.', next: 'c', quality: 1, feedback: 'Exactly. The person whose account it is gets caught, not Bunty.' },
          { text: 'If everyone does it, maybe it\'s fine?', next: 'everyone', quality: 0.2, feedback: '"Everyone does it" is the oldest trick in Palanpur. Look at Karan.' },
        ] },
      everyone: { from: 'narrator', text: 'Karan, very quietly: "Everyone in my class who did it has a frozen account now. Bunty doesn\'t."',
        options: [
          { text: 'Okay. It\'s not fine. It\'s a crime, and it lands on us.', next: 'c', quality: 0.7, feedback: 'Learning from someone else\'s mistake is the cheapest lesson there is.' },
        ] },
      c: { from: 'them', text: 'Hmm. Clever kid 🙂 Listen. Your friend already gave me his name, school and class. If he backs out now, maybe his Ammi gets a call. You understand?',
        options: [
          { text: 'That\'s a threat. I\'m saving this chat and showing it to his Ammi and the police.', next: 'd', quality: 1, feedback: 'Threats are evidence. Saved, shared with adults, reported.' },
          { text: 'Please don\'t call his Ammi, we\'ll do what you say!', next: 'scared', quality: 0.1, feedback: 'Fear is what he\'s selling. Giving in makes the next demand bigger.' },
          { text: 'Threaten him back: "My Papa knows the police!"', next: 'd', quality: 0.4, feedback: 'Fighting him in chat gives him more to play with. Save it and stop replying.' },
        ] },
      scared: { from: 'narrator', text: 'Mrs. D\'Souza leans in: "Beta, he WANTS you scared. Kabir\'s Ammi is on her way here already. Nobody is in trouble except Bunty."',
        options: [
          { text: 'Then no. Save the chat. Show it to his Ammi and the police.', next: 'd', quality: 0.7, feedback: 'Telling the adults takes away his only weapon.' },
        ] },
      d: { from: 'them', text: '... (Bunty is typing) ... (Bunty is typing) ... ok forget it. Wasted my time. 🪁',
        options: [
          { text: 'Screenshot everything, block him, report the number on 1930 with Kabir\'s Ammi and Mrs. D\'Souza.', next: 'e', quality: 1, feedback: 'Screenshot, block, report, with adults. In that order.' },
          { text: 'Delete the chat so Kabir doesn\'t get in trouble.', next: 'e', quality: 0.2, feedback: 'Deleting protects Bunty, not Kabir. Kabir did nothing wrong by stopping.' },
        ] },
      e: { from: 'other', name: 'Karan', text: 'He signed off with a black kite. Same as mine. Look at my statement: ₹49,000 came in from 31 people in two weeks, and every rupee went out to the same UPI ID. smk.collect@okpay.', end: true },
    },
  }],
  outro: [
    { speaker: 'manager', text: 'Kabir, your account is safe and your passbook stays with your Ammi. If you need ₹1,800, you earn it with your hands. Gupta Uncle is always looking for help on Sundays.' },
    { speaker: 'kabir', text: 'Stacking shelves. With my hands. For ₹40. ...Yeah. Okay. Better than a police notice.' },
    { speaker: 'karan', text: 'One of the 31 names on my statement was "Nilesh P." The HeeraCoin money went through MY account. I didn\'t even know. I\'m giving all of it to the Cyber Cell.' },
    { speaker: 'player', text: '(Karan\'s statement goes on my Case Board. HeeraCoin money, through a student\'s account, out to smk.collect. The same UPI as Raju\'s fake QR.)' },
  ],
  takeaways: [
    'Letting strangers move money through your account makes you a "money mule". It is a crime, and you get caught, not them.',
    'Never share an account number with PIN, a UPI PIN, or a linked SIM. Not for ₹500, not for anything.',
    '"Legal, everyone does it" plus a threat when you say no: screenshot, block, tell an adult, report on 1930.',
  ],
  journal: 'Kabir nearly rented his bank account to "Easy Earn Bunty". Karan, a college student, showed us his frozen account and a police notice. His statement showed the HeeraCoin money passing through to smk.collect. Bunty signed off with a black kite.',
};

// ------------------------------------------------------------------ s31 (Act 3, after s23)
export const S31: Chapter = {
  id: 's31', number: 27, act: 3, skill: 'fraud', npc: 'manager', location: 'bank',
  title: t('The ATM Watcher', 'एटीएम पर नज़र', 'এটিএম-এর পাহারাদার', 'एटीएमवर पाळत', 'ఏటీఎం కాపలా', 'ஏடிஎம் கண்காணிப்பு'),
  summary: 'Mrs. D\'Souza found a skimmer on the Nagar Bank ATM. The CCTV shows who fitted it, and who waited outside. The crew helps sort the footage.',
  objective: 'Nagar Bank. Mrs. D\'Souza found something on the ATM and wants you to see the CCTV.',
  hook: { thread: 'maa', text: 'Beta, come to the bank after school. Mrs. D\'Souza found a card skimmer on our ATM this morning 😠 She wants the Cyber Praharis to look at the CCTV with her. Bring your sharp eyes. And your Case Board.' },
  intro: [
    { speaker: 'manager', text: 'Look at this. A plastic sleeve that fits over the card slot and copies every card. And this, hidden in the leaflet holder: a camera the size of a shirt button, pointed at the keypad.' },
    { speaker: 'maa', text: 'Fourteen customers used the machine since last night. Their cards are being blocked and replaced. Nobody will lose a rupee, because Sushila aunty wiggled the slot and called us.' },
    { speaker: 'manager', text: 'Inspector Kavita has the device. She sent me this: "Ask the children to go through the CCTV stills. They have a good eye." So. Sharp eyes, please.' },
    { speaker: 'zoya', text: 'I always said ATMs were just cameras with money inside.' },
  ],
  stages: [{
    engine: 'classify', prompt: 'Mrs. D\'Souza spreads printed CCTV stills and customer messages across her desk. Normal, or suspicious?',
    verdicts: ['Normal', 'Suspicious'],
    items: [
      { id: 'at1', kind: 'media', from: 'CCTV · ATM lobby, 5:52 AM', body: 'A man in a cap [[cap|keeps his face turned from the camera]] and [[sleeve|presses something onto the card slot]]. [[time|He is in the lobby for 4 minutes and never takes out money.]]', answer: 1, flags: [{ id: 'cap', explain: 'Hiding from the camera at 5:52 AM is not normal banking.' }, { id: 'sleeve', explain: 'That is the skimmer going on.' }, { id: 'time', explain: 'A long visit with no transaction.' }], explain: 'This is the moment the skimmer was fitted.', skill: 'fraud', difficulty: 1 },
      { id: 'at2', kind: 'media', from: 'CCTV · ATM lobby, 9:14 AM', body: 'Sushila aunty covers the keypad with her hand while typing her PIN, then wiggles the card slot, frowns, and walks inside to the counter.', answer: 0, flags: [], explain: 'Perfect ATM habits: cover the PIN, check the slot, tell the bank if something feels loose.', skill: 'fraud', difficulty: 1 },
      { id: 'at3', kind: 'media', from: 'CCTV · street camera, 5:40 to 6:20 AM', body: 'A silver car [[engine|parked with the engine running for 40 minutes]] right outside, [[plate|number plate GJ 08 KP 0711]]. [[pick|The man in the cap gets into it.]]', answer: 1, flags: [{ id: 'engine', explain: 'Waiting, engine on, at dawn: a getaway car.' }, { id: 'plate', explain: 'Where have you seen this plate before?' }, { id: 'pick', explain: 'The skimmer man and the car are together.' }], explain: 'The same silver car from the auto stand. The fake cab and the ATM skimmer are the same crew.', skill: 'fraud', difficulty: 2 },
      { id: 'at4', kind: 'sms', from: 'VM-NGRBNK', body: 'Nagar Bank: Your card ending 4471 has been blocked as a precaution. A new card will reach your branch in 5 days. For help, call the number on the back of your card or visit the branch.', answer: 0, flags: [], explain: 'No link, no request for PIN or OTP, points you to the number on your card. Real.', skill: 'phishing', difficulty: 2 },
      { id: 'at5', kind: 'sms', from: '+91 98XXX XX413', body: 'NAGAR BANK ALERT: [[link|suspicious use on your card. To STOP it click nagarbank-secure.in/stop]] and [[otp|enter the OTP you receive]]. [[hurry|Act in 10 minutes.]]', answer: 1, flags: [{ id: 'link', explain: 'A lookalike website, not the bank\'s.' }, { id: 'otp', explain: 'No bank ever asks for your OTP.' }, { id: 'hurry', explain: 'A ten-minute timer stops you calling the branch.' }], explain: 'The skimmer gang follows up with a fake "stop the fraud" SMS to steal OTPs too. Notice the number.', skill: 'phishing', difficulty: 2 },
      { id: 'at6', kind: 'media', from: 'CCTV · ATM lobby, 7:30 AM', body: 'A young man [[help|stands close behind an old uncle and offers to "help with the buttons"]], then [[swap|hands him back a card that looks a bit different]].', answer: 1, flags: [{ id: 'help', explain: 'A stranger "helping" at an ATM is watching your PIN.' }, { id: 'swap', explain: 'Card swapping: you leave with his card, he leaves with yours.' }], explain: 'Never accept help from strangers at an ATM. Ask the bank staff inside.', skill: 'fraud', difficulty: 2 },
    ],
  }],
  outro: [
    { speaker: 'manager', text: 'The silver car. Your Maa told me about the "free ride". Same plate. GJ 08 KP 0711.' },
    { speaker: 'maa', text: 'The phone snatchers, the fake cab, the ATM. And that SMS came from 98XXX XX413. I\'ve seen that number before. In Dadaji\'s pension message.' },
    { speaker: 'manager', text: 'A plate is a name for a car. If Inspector Kavita can find who the plate belongs to... Inspector Parmar at the RTO office on Civil Lines. He can check any plate in the country.' },
    { speaker: 'player', text: '(CCTV still, pinned. Next to the fake cab. Same car. Is this one crew, or one gang with many hands?)' },
  ],
  takeaways: [
    'At an ATM: wiggle the slot, cover the keypad, and never take help from strangers.',
    'If your card may be copied, block it at once by calling the number on the card or the branch, and report on 1930.',
    'A bank never sends links to "stop fraud" or asks for an OTP.',
  ],
  journal: 'Mrs. D\'Souza showed us a skimmer and a button camera from the Nagar Bank ATM. On the CCTV: the silver car, GJ 08 KP 0711, waiting with the engine running. The fake cab and the skimmers are the same people.',
};

// ------------------------------------------------------------------ s32 (Act 3, after s31)
export const S32: Chapter = {
  id: 's32', number: 28, act: 3, skill: 'phishing', npc: 'parmar', location: 'rto',
  title: t('Plates Don\'t Lie', 'नंबर प्लेट झूठ नहीं बोलती', 'নম্বর প্লেট মিথ্যে বলে না', 'नंबर प्लेट खोटं बोलत नाही', 'నంబర్ ప్లేట్ అబద్ధం చెప్పదు', 'எண் பலகை பொய் சொல்லாது'),
  summary: 'At the RTO office on Civil Lines, Inspector Parmar shows the crew how vehicles, licences and e-challans really work, and how scammers fake them. Then he runs GJ 08 KP 0711 through the national registry.',
  objective: 'Go to the RTO office on Civil Lines. Inspector Parmar can check the silver car\'s number plate.',
  needs: { lic: 'car', why: 'Inspector Parmar checks plates with people who know cars. Pass your car test at the RTO first.' },
  hook: { thread: 'kavita', text: 'Inspector Parmar at the RTO office on Civil Lines has the vehicle registry. He can check GJ 08 KP 0711 in the national vehicle registry. He knows you\'re coming; he\'s a fan of your channel. Take the Case Board photos. Go with an adult or in daylight. - K.R.' },
  intro: [
    { speaker: 'parmar', text: 'Palanpur Diaries! My daughter watches you. Come, come. Licence questions first, or the plate? ...Plate. I can see it in your faces.' },
    { speaker: 'parmar', text: 'You passed the car test this morning, so you know: every vehicle has ONE number. Two cars, one plate? Something is wrong.', if: 'lic_car' },
    { speaker: 'kabir', text: 'Sir, my cousin says you can get a licence "without test" for ₹2,500 on WhatsApp.' },
    { speaker: 'parmar', text: 'Your cousin is about to lose ₹2,500. Look at what lands on people\'s phones every day. Then we check your plate.' },
  ],
  stages: [{
    engine: 'classify', prompt: 'Inspector Parmar turns his monitor around: messages that Palanpur\'s drivers forwarded to the RTO this month. Real, or fake?',
    verdicts: ['Real', 'Fake'],
    items: [
      { id: 'rt1', kind: 'sms', from: 'VK-ECHALN', body: 'Your vehicle GJ08XX2231 has a pending e-challan of ₹500. [[link|Pay now at echallan-parivahan.in.net]] [[fine|or a ₹5,000 penalty and licence suspension applies TODAY]].', answer: 1, flags: [{ id: 'link', explain: 'A lookalike address. Real e-challans are paid only on the official Parivahan site or app.' }, { id: 'fine', explain: 'A huge penalty "today" is the hurry trick.' }], explain: 'Fake e-challan links steal card details. Check challans yourself on the official Parivahan website.', skill: 'phishing', difficulty: 2 },
      { id: 'rt2', kind: 'link', from: 'echallan.parivahan.gov.in', body: 'Check challan status: enter vehicle number or challan number. Pay through the official payment gateway. No messages with links are needed.', answer: 0, flags: [], explain: 'The official government site, typed in yourself. That\'s where challans are checked.', skill: 'phishing', difficulty: 1 },
      { id: 'rt3', kind: 'chat', from: 'Licence Agent Sanjay (WhatsApp)', body: '[[notest|Driving licence WITHOUT test]], [[age|any age, even 15]], home delivery. [[pay|₹2,500 advance on UPI]]. 100% genuine 👍', answer: 1, flags: [{ id: 'notest', explain: 'A licence without a test is either fake or illegal. Either way, no.' }, { id: 'age', explain: 'There is no licence for a 15-year-old to drive a car. Anyone offering one is lying.' }, { id: 'pay', explain: 'Advance payment to a stranger: the money is gone.' }], explain: 'Licences come only from the RTO, after a real test.', skill: 'fraud', difficulty: 1 },
      { id: 'rt4', kind: 'sms', from: 'AX-FSTAGK', body: 'Dear user, [[kyc|your FASTag KYC is expiring]]. [[call|Call 98XXX XX413 to update]] or your FASTag will be blocked.', answer: 1, flags: [{ id: 'kyc', explain: 'KYC panic again, in a new costume.' }, { id: 'call', explain: 'A private mobile number. Where have you seen it before?' }], explain: 'Same number as the pension SMS and the fake bank alert. It\'s one call centre.', skill: 'phishing', difficulty: 2 },
      { id: 'rt5', kind: 'post', from: 'RTO Palanpur (official page)', body: 'Learner\'s licence tests for the cycle & road-safety card for students: every Saturday, 10 AM to 1 PM. Bring a school ID. No agents. No fee for the student card.', answer: 0, flags: [], explain: 'The RTO\'s own page, a clear process, and it warns you about agents.', skill: 'phishing', difficulty: 1 },
      { id: 'rt6', kind: 'ad', from: 'Sponsored · "VIP Number Auction"', body: '[[vip|Sell your vehicle number as a VIP number for ₹50,000!]] [[docs|Send RC photo, Aadhaar and OTP]] to list it.', answer: 1, flags: [{ id: 'vip', explain: 'Too good to be true. Real fancy-number auctions are run by the transport department, not ads.' }, { id: 'docs', explain: 'RC, Aadhaar and an OTP together are enough to steal your identity.' }], explain: 'An identity-theft trap dressed up as easy money.', skill: 'fraud', difficulty: 2 },
    ],
  }],
  outro: [
    { speaker: 'parmar', text: 'Now. GJ 08 KP 0711. (types) Registered to... a green tractor. In Deesa. Owned by a farmer called Dhulabhai who has not come to Palanpur since 2019.' },
    { speaker: 'parmar', text: 'A cloned plate. Somebody copied a real number onto a silver car. But cameras don\'t care whose plate it is: the goods-yard road camera saw this plate at 11:10 PM, three nights in a row.' },
    { speaker: 'ananya', text: 'The goods yard. The snatchers turned that way. The fake cab drove that way. Everything goes towards the goods yard.' },
    { speaker: 'parmar', text: 'I\'m sending this to Inspector Kavita now. And you five: no "investigating" near that road. Promise me, or I fail you in the cycle test.' },
  ],
  takeaways: [
    'Check e-challans and licences only on the official Parivahan website or the RTO. Never through SMS links.',
    'No licence without a test, no licence before the legal age: anyone offering one is scamming you.',
    'A cloned plate can be traced. Note plates and report them; let the police follow up.',
  ],
  journal: 'At the police station, Inspector Parmar from the RTO showed us fake e-challans and "licence without test" scams. Then he checked the plate: GJ 08 KP 0711 belongs to a tractor in Deesa. Cloned! A camera saw the silver car on the goods-yard road at 11:10 PM, three nights running.',
};

// ------------------------------------------------------------------ s33 (Act 3, after s26)
export const S33: Chapter = {
  id: 's33', number: 32, act: 3, skill: 'social_engineering', npc: 'inspector', location: 'police',
  title: t('Operation Kaali Patang', 'ऑपरेशन काली पतंग', 'অপারেশন কালী পতঙ্গ', 'ऑपरेशन काळी पतंग', 'ఆపరేషన్ కాళీ పతంగ్', 'ஆபரேஷன் காளி பதங்'),
  summary: 'The Case Board is complete. Inspector Kavita turns it into a raid on Godown 7 by the goods yard, while the crew stays safe in the police control room. Who is Patang Raja?',
  objective: 'Take your Case Board to Inspector Kavita. Tonight, Operation Kaali Patang.',
  hook: { thread: 'kavita', text: 'Your who\'s who is on my wall now. Come to the station at 9 PM with a parent. You will be in the control room, nowhere near the raid. That\'s an order. 🪁 - K.R.' },
  intro: [
    { speaker: 'inspector', text: 'Sit. Look at the wall. Your Case Board, printed big. The scooter crew, the silver car, the skimmers, the call centre, Bunty\'s mule accounts. One gang. Kaali Patang.' },
    { speaker: 'inspector', text: 'And this: Godown 7, behind the goods yard. Rented to "SMK Digital Solutions". The voice notes with the 11:10 train horn. The plate camera. All of it points to one door.' },
    { speaker: 'dadaji', text: '(with Papa, by the door) The 11:10 goods train brakes at the yard crossing every night. Two long horns, one short. I knew that horn before I knew your Papa.' },
    { speaker: 'constable', text: 'Teams in position, madam. We go at 11:05, before the train covers the noise.' },
    { speaker: 'inspector', text: 'Crew, you stay here, in this control room, with tea and your parents. You did the thinking. We do the door. Clear?' },
  ],
  stages: [{
    engine: 'dilemma', prompt: 'The police control room, 10:40 PM. A radio crackles. Tea in paper cups. Nobody can sit still.',
    steps: [
      {
        id: 's33a', scene: 'Kabir, whispering: "Bro. What if we film it? From the footbridge. Live! Biggest episode ever!"', speaker: 'kabir',
        question: 'What do you say?',
        options: [
          { text: '"No. We stay here. A livestream could warn them, and it\'s dangerous. Our part is done."', quality: 1, feedback: 'Knowing when your part is done is a skill too. Safety and secrecy first.' },
          { text: '"Yes! Let\'s sneak out."', quality: 0, feedback: 'Never go near a crime scene. The police plan for criminals, not for kids on a footbridge.' },
          { text: '"Let\'s just post that something big is happening tonight."', quality: 0.2, feedback: 'Even a hint online could reach the gang. Some things wait until it\'s over.' },
        ],
        skill: 'privacy', difficulty: 1,
      },
      {
        id: 's33b', scene: '10:52 PM. Your phone lights up. PatangRaja_bot: "Come to the goods yard ALONE in 10 minutes or Rohan\'s videos go everywhere. 🪁"', speaker: PATANG_RAJA,
        question: 'Rohan, beside you, goes white. What do you do?',
        options: [
          { text: 'Don\'t reply, don\'t go. Hand the phone to Inspector Kavita right now.', quality: 1, feedback: 'A threat is information. Inspector Kavita now knows they are inside and panicking.' },
          { text: 'Go alone to protect Rohan.', quality: 0, feedback: 'That is exactly what the threat is for: getting you alone. The adults protect Rohan.' },
          { text: 'Reply: "Please don\'t, we\'ll stop."', quality: 0.2, feedback: 'Bargaining tells them the threat worked. Show an adult instead.' },
        ],
        skill: 'social_engineering', difficulty: 2,
      },
      {
        id: 's33c', scene: 'Radio: "Godown 7 secure. Fourteen people. Two hundred SIM cards, sixty phones, a card skimmer kit, a whiteboard of HeeraCoin targets. And a voice-changer microphone with a sticker: RAJA. The man at that desk says his name is Sameer."', speaker: 'inspector',
        question: 'Inspector Kavita turns to you: "So. Who is Patang Raja?"',
        options: [
          { text: 'Sameer himself. The voice note said "talent is patient", word for word his DM. The friendly face and the scary boss were one man.', quality: 1, feedback: 'The twist was in the words. He invented a big scary boss so nobody would look at the friendly one.' },
          { text: 'A bigger boss in another country. Sameer is just a worker.', quality: 0.3, feedback: 'That\'s exactly what he wanted everyone to think. Look at the voice note again.' },
          { text: 'Salim Bhai from Mobile Point.', quality: 0, feedback: 'Salim Bhai refused to unlock stolen phones and logged them for the police. A red herring.' },
        ],
        skill: 'social_engineering', difficulty: 3,
      },
      {
        id: 's33d', scene: 'Midnight. Outside the station, a TV reporter spots the crew: "You\'re the kids! Tell us the victims\' names! Is it true a schoolboy ran @sach_bolo? Show us his chats!"', speaker: '"Reporter" (Banas TV)',
        question: 'The camera light is on you.',
        options: [
          { text: '"We won\'t name anyone who was tricked. Tell everyone: if a message scares you, don\'t reply, save it, tell an adult, call 1930."', quality: 1, feedback: 'You protected the victims and turned the camera into a helpline advert.' },
          { text: 'Tell Rohan\'s story. It\'ll be the biggest news ever.', quality: 0, feedback: 'Rohan\'s story is his. Victims are never content.' },
          { text: 'Say nothing at all and run.', quality: 0.5, feedback: 'Safe! But you had a chance to help a city stay alert.' },
        ],
        skill: 'privacy', difficulty: 2,
      },
    ],
  }],
  outro: [
    { speaker: 'inspector', text: 'Sameer Bhai. Patang Raja. Same man, one voice-changer app. He scared his own gang with a "boss" who didn\'t exist.' },
    { speaker: 'inspector', text: 'The sixty phones go back to their owners through Sanchar Saathi. Dadaji\'s is in that box. And the HeeraCoin money in the mule accounts is frozen; families will get most of it back.' },
    { speaker: 'rohan', text: 'And my videos?' },
    { speaker: 'inspector', text: 'Seized, and they will be deleted under court order. Nobody will ever see them. You were brave, Rohan. All five of you were. Now go home and sleep. Tomorrow is Uttarayan.' },
    { speaker: 'papa', text: '(in the jeep home, very quietly) Twenty years cutting diamonds. Tonight I watched five children cut a gang. Kai po che.' },
  ],
  takeaways: [
    'When your part is done, let the adults and police do theirs. Never go near a crime scene.',
    'A last-minute threat is a sign the criminal is losing. Show it to an adult; never go alone.',
    'Victims\' names and stories are private. Never share them for views.',
  ],
  journal: 'Operation Kaali Patang! We stayed in the control room while the police opened Godown 7: 200 SIMs, 60 phones, a skimmer kit and a voice-changer mic labelled RAJA. Patang Raja was Sameer all along. Dadaji\'s phone is coming home.',
};

// ------------------------------------------------------------------ s34 (Act 3, the final beat)
export const S34: Chapter = {
  id: 's34', number: 34, act: 3, skill: 'wellbeing', npc: 'collector', location: 'ground',
  title: t('Sajag Nagrik Samman', 'सजग नागरिक सम्मान', 'সজাগ নাগরিক সম্মান', 'सजग नागरिक सन्मान', 'సజగ్ నాగరిక్ సమ్మాన్', 'சஜக் நாகரிக் சம்மான்'),
  summary: 'Sunset at the Kite Ground. With the gang gone and every hotspot in the city cleared, the District Collector and Inspector Kavita give the player the Sajag Nagrik Samman, the vigilant citizen award. Then home, to the terrace.',
  objective: 'Sunset at the Kite Ground: the District Collector is waiting with Inspector Kavita.',
  hook: { thread: 'kavita', text: 'The District Collector wants to meet the Cyber Praharis at the Kite Ground at sunset. Bring your family. Wear something nice. Kabir, that means a CLEAN shirt. 🏅 - K.R.' },
  intro: [
    { speaker: 'collector', text: 'So these are the famous Cyber Praharis. Come, come, stand here, the whole city wants to see you.' },
    { speaker: 'inspector', text: 'Madam Collector, in two weeks these children connected a phone snatching, a fake cab, an ATM skimmer, a mule account and a HeeraCoin app into one gang. With string. On a cork board.' },
    { speaker: 'collector', text: 'And not one of them went near the criminals. That is the part I like best. Palanpur is safer tonight, street and screen.' },
    { speaker: 'player', text: '(Raju has a stall. Bhavesh Bhai brought his whole auto union. Karan is here. Nilesh is here. Dadaji is wearing his station-master cap.)' },
    { speaker: 'collector', text: 'Before I give the award, I want to ask a few things. The children of this city are listening.' },
  ],
  stages: [{
    engine: 'dilemma', prompt: 'The Kite Ground at sunset. A small stage, a microphone, and half of Palanpur on the grass.',
    steps: [
      {
        id: 's34a', scene: 'The Collector holds the mic out to you: "What should a child in Palanpur do when a message makes them afraid?"', speaker: 'collector',
        question: 'The whole ground goes quiet.',
        options: [
          { text: '"Pause. Don\'t reply, don\'t pay. Save it. Tell an adult you trust. Report on 1930. And remember, it\'s never your fault."', quality: 1, feedback: 'Five steps the whole ground can remember. Kavita mouths "perfect".' },
          { text: '"Be brave and fight the hackers yourself."', quality: 0.2, feedback: 'Bravery is telling someone. Fighting them is the police\'s job.' },
          { text: '"Never use a phone."', quality: 0.3, feedback: 'Phones aren\'t the enemy. Being alone and rushed is.' },
        ],
        skill: 'social_engineering', difficulty: 1,
      },
      {
        id: 's34b', scene: 'The award comes with ₹5,000 for the crew. Kabir whispers: "We could buy ten thousand followers!"', speaker: 'kabir',
        question: 'What does the crew do with it?',
        options: [
          { text: 'Fund Cyber Prahari Club workshops: Class 5 and 6, and Dadaji\'s Senior Citizens group.', quality: 1, feedback: 'You turned a prize into a hundred more Praharis.' },
          { text: 'Buy followers for the channel.', quality: 0, feedback: 'Fake followers are fake. And after everything, Kabir, really?' },
          { text: 'Split it five ways.', quality: 0.6, feedback: 'Fair! Though Ananya is already drawing up a workshop timetable.' },
        ],
        skill: 'fraud', difficulty: 1,
      },
      {
        id: 's34c', scene: 'The Collector calls each of the crew to the mic. Rohan stands there, frozen. He looks at you.', speaker: 'rohan',
        question: 'What do you do?',
        options: [
          { text: 'Walk up and stand next to him. Let him decide whether to say anything.', quality: 1, feedback: 'Rohan says one sentence: "If someone is scaring you, tell someone. I waited too long." The ground claps for a full minute.' },
          { text: 'Take the mic and tell his story for him.', quality: 0.2, feedback: 'His story is his to tell, or not tell.' },
          { text: 'Signal him to step off quickly.', quality: 0.4, feedback: 'Kind, but he might have wanted to speak. Ask, don\'t decide for him.' },
        ],
        skill: 'cyberbullying', difficulty: 2,
      },
      {
        id: 's34d', scene: 'Night. Home. On the terrace, Dadaji holds out a cane basket. "Phones in. Dadaji\'s orders." Your phone buzzes: 400 new followers, and a video of the award going viral.', speaker: 'dadaji',
        question: 'What do you do?',
        options: [
          { text: 'Put the phone in the basket. The followers can wait. The family can\'t.', quality: 1, feedback: 'The notifications will still be there tomorrow. This night won\'t.' },
          { text: 'One quick look, then the basket.', quality: 0.6, feedback: 'Fair! One look, and then really put it down.' },
          { text: 'Keep the phone and watch the numbers climb all night.', quality: 0.1, feedback: 'The best moment of the year is right here, on the terrace.' },
        ],
        skill: 'wellbeing', difficulty: 1,
      },
    ],
  }],
  outro: [
    { speaker: 'collector', text: 'For keeping Palanpur safe, on its streets and on its screens: the Sajag Nagrik Samman. A vigilant citizen. At twelve.' },
    { speaker: 'inspector', text: 'Seventeen hotspots on my map, all green. Thank you, Prahari.' },
    { speaker: 'inspector', text: 'And not just in the game. Saathi says you caught real tricks on the real internet too. That\'s the real award.', if: 'ext_caught' },
    { speaker: 'dadaji', text: '(on the terrace, later) In 1979 a kite cut my signal wire and a train waited forty minutes for a bird and a boy. Tonight I would wait forty years for this. Kai po che!' },
    { speaker: 'maa', text: 'Phones in a basket, a medal on the shelf, and all of us on one terrace. This is the picture I\'ll keep.' },
  ],
  takeaways: [
    'Pause, don\'t reply, don\'t pay, save it, tell an adult, report on 1930.',
    'Turn what you learned into help for others: little kids, grandparents, friends.',
    'Be the same kind, careful person online as offline, and know when to put the phone down.',
  ],
  journal: 'The Collector put the Sajag Nagrik Samman around my neck at the Kite Ground. Rohan spoke one sentence and the whole city clapped. Every hotspot on Kavita\'s map is green. Then: the terrace, the basket, the kites. Kai po che!',
};

