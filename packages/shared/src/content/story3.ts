// Act 3 of the story (see docs/story.md): "Truth before Uttarayan", days 10-14.
// Beats flow into each other; never call them chapters in player-facing text.
import type { Chapter } from './types';

const t = (en: string, hi: string, bn: string, mr: string, te: string, ta: string) => ({ en, hi, bn, mr, te, ta });

export const ACT3: Chapter[] = [
  // ------------------------------------------------------------------ s19
  {
    id: 's19', number: 19, act: 3, skill: 'ai', npc: 'maa', location: 'kitchen',
    title: t('Papa\'s Voice, Not Papa', 'पापा की आवाज़, पर पापा नहीं', 'বাবার গলা, কিন্তু বাবা নন', 'बाबांचा आवाज, पण बाबा नाहीत', 'నాన్న గొంతు, కానీ నాన్న కాదు', 'அப்பாவின் குரல், ஆனால் அப்பா இல்லை'),
    summary: 'A crying voice note in Papa\'s voice asks Maa for ₹40,000. The family checks another way and sets a code word.',
    objective: 'Get to the kitchen. Maa is shaking over a voice note.',
    hook: { thread: 'didi', text: 'COME DOWN NOW. kitchen. Maa got a voice note from Papa, he\'s crying?? I\'m scared' },
    intro: [
      { speaker: 'maa', text: 'Listen. Listen to this. My hands won\'t stop.' },
      { speaker: 'Voice note from unknown caller', text: '"Sunita... it\'s me. Accident near the highway. Hospital won\'t start without ₹40,000. Send to this UPI. Don\'t call, my phone is broken. Arre, slowly, slowly... please hurry."' },
      { speaker: 'didi', text: 'That\'s Papa. That is literally Papa\'s voice. Maa, send it, SEND IT.' },
      { speaker: 'dadaji', text: 'Wait. In thirty years at the Junction, every real emergency came with a second telephone line. Only the hoax calls said "don\'t call back".' },
      { speaker: 'player', text: '"Arre, slowly, slowly." Papa said exactly that in our workshop episode. Same words. Same little laugh.' },
      { speaker: 'maa', text: 'I check fraud at the bank every single day, and still my heart is running. Help me think, beta. What do we do?' },
    ],
    stages: [{
      engine: 'dilemma', prompt: 'The kitchen. Maa\'s phone buzzes again: "10 minutes Sunita. PLEASE."',
      steps: [
        {
          id: 's19a', scene: 'The voice is perfect. The crying is perfect. A new message: "Why are you delaying? Doctors are waiting."', speaker: 'maa',
          question: 'What do we do first?',
          options: [
            { text: 'Send the ₹40,000. It\'s Papa\'s voice, there\'s no time.', quality: 0, feedback: 'Voices can be cloned from a few seconds of video. Rushing you is the whole trick.' },
            { text: 'Call Papa on the number saved in Maa\'s phone.', quality: 1, feedback: 'Yes. Verify on a channel you already trust, not the one the message came from.' },
            { text: 'Reply to the voice note: "Is it really you?"', quality: 0.3, feedback: 'The scammer will just say "Yes! Hurry!" Don\'t ask the liar if he\'s lying.' },
          ],
          skill: 'ai', difficulty: 1,
        },
        {
          id: 's19b', scene: 'Papa\'s phone rings and rings. No answer. Didi starts crying. The scammer: "Last chance."', speaker: 'didi',
          question: 'Papa isn\'t picking up. Now what?',
          options: [
            { text: 'It must be real then. Send the money.', quality: 0, feedback: 'A missed call proves nothing. Phones die, workshops are noisy. Keep checking.' },
            { text: 'Call Nilesh at the workshop and ask if Papa is there.', quality: 1, feedback: 'Another trusted line. That\'s exactly what Dadaji\'s "second telephone" means.' },
            { text: 'Ask the voice note something only Papa would know.', quality: 0.6, feedback: 'Smart, but the scammer can dodge or guess. Calling someone who can see Papa is surer.' },
            { text: 'Do nothing and hope it goes away.', quality: 0.3, feedback: 'Not paying is good, but Maa is still terrified. Check, so everyone can breathe.' },
          ],
          skill: 'ai', difficulty: 2,
        },
        {
          id: 's19c', scene: 'Nilesh picks up: "Rajesh bhai? He\'s right here, polishing! His battery is dead." Then Papa\'s real voice, laughing, then going very quiet.', speaker: 'papa',
          question: 'How did they make a voice that sounded exactly like Papa?',
          options: [
            { text: 'AI copied it from Papa speaking in our channel video. A few seconds is enough.', quality: 1, feedback: 'Right. Any public clip of someone talking can be used to clone their voice.' },
            { text: 'They hacked Papa\'s phone and recorded his calls.', quality: 0.3, feedback: 'Possible, but much harder. The easy source was public: our own video.' },
            { text: 'It was a real recording of Papa in trouble.', quality: 0, feedback: 'Papa was safe at the workshop. The words were stitched from the episode.' },
          ],
          skill: 'ai', difficulty: 2,
        },
        {
          id: 's19d', scene: 'Dinner. Papa is home, eating very slowly. Maa puts her phone in the middle of the table.', speaker: 'maa',
          question: 'What will this family do so it never works on us again?',
          options: [
            { text: 'A secret family code word, never typed online, plus always call back on saved numbers. And report the number on 1930.', quality: 1, feedback: 'A code word beats a cloned voice every time. Reporting helps the next family.' },
            { text: 'Delete the channel and never post anyone\'s voice again.', quality: 0.4, feedback: 'Understandable, but hiding forever isn\'t needed. Family rules work better than fear.' },
            { text: 'Only trust voice notes that sound really upset.', quality: 0, feedback: 'Fake crying is the easiest thing to fake. Emotion is the scammer\'s tool.' },
          ],
          skill: 'ai', difficulty: 1,
        },
      ],
    }],
    outro: [
      { speaker: 'papa', text: 'My own voice. Begging for money. From the video I was so proud of.' },
      { speaker: 'maa', text: 'Code word is chosen. Nobody writes it anywhere. Not even in your diary, beta.' },
      { speaker: 'dadaji', text: 'Second telephone line. I told you. Railway rules are always right.' },
      { speaker: 'didi', text: 'Okay but... who even KNOWS our channel has Papa in it? And Zoya just messaged: someone sent the crew an "editor app" this evening.' },
    ],
    takeaways: [
      'Voices and faces can be cloned from a few seconds of video.',
      'Verify on a channel you already trust: call back on the saved number.',
      'Set a family code word. Never type it online.',
    ],
    journal: 'Tonight I heard Papa beg for money, and it wasn\'t Papa. Our family has a secret word now, and Dadaji says it\'s the best railway rule yet.',
  },

  // ------------------------------------------------------------------ s20
  {
    id: 's20', number: 20, act: 3, skill: 'malware', npc: 'salim', location: 'mobile_shop',
    title: t('The Editor That Edits You', 'वो एडिटर जो तुम्हें एडिट करे', 'যে এডিটর তোমাকেই এডিট করে', 'तुम्हालाच एडिट करणारा एडिटर', 'నిన్నే ఎడిట్ చేసే ఎడిటర్', 'உன்னையே எடிட் செய்யும் எடிட்டர்'),
    summary: 'Sameer sends the crew "Palanpur Diaries Editor Pro.apk". At Mobile Point, Salim Bhai opens it on a test phone and shows what it would have stolen.',
    objective: 'Take the "Editor Pro" app to Salim Bhai at Mobile Point before anyone installs it.',
    hook: { thread: 'crew', text: 'Kabir: Sameer Bhai sent us an EDITOR PRO app for free 😍 ".apk" whatever that is. installing now\nAnanya: KABIR NO. Wait. Take it to Salim Bhai first. Mobile Point. Now.' },
    intro: [
      { speaker: 'salim', text: 'Aavo, aavo! Kabir already called me in a panic. Show me this famous app.' },
      { speaker: 'kabir', text: 'I didn\'t install it! Okay, I pressed install. Then the phone said "unknown source" and I got scared and pressed cancel. Is that a yes or a no?' },
      { speaker: 'salim', text: 'That\'s a "you got lucky". This test phone has nothing on it. Let\'s let the app show us its true face here.' },
      { speaker: 'zoya', text: 'How did Sameer even know which editing app we use? And that Rohan\'s laptop broke on Monday? We never posted that.' },
      { speaker: 'salim', text: 'Good question for later. First: every screen this app shows, you tell me. Fine, or trap?' },
    ],
    stages: [
      {
        engine: 'classify', prompt: 'Salim Bhai taps through "Editor Pro" on his test phone, then a few real screens for comparison. Safe, or a trap?',
        verdicts: ['Safe', 'Trap'],
        items: [
          { id: 's20_1', kind: 'chat', from: 'Sameer Bhai (StarMaker Talent)', body: '🎁 Exclusive for our creators! Palanpur Diaries Editor Pro.apk (38 MB). [[apk|Install directly from this file]], [[skip|skip the app store, it\'s faster]] 😊 [[secret|Only for you 5, don\'t share]]', answer: 1, flags: [{ id: 'apk', explain: 'An .apk file sent in chat bypasses the app store\'s safety checks.' }, { id: 'skip', explain: 'Anyone telling you to skip the store is skipping the checks on purpose.' }, { id: 'secret', explain: '"Don\'t share" keeps you from asking someone who would warn you.' }], explain: 'Apps sent as files in chats are the most common way spyware reaches phones.', skill: 'malware', difficulty: 1 },
          { id: 's20_2', kind: 'app', from: 'Editor Pro · permission request', body: 'Allow Editor Pro to [[sms|send and view SMS messages]]? [Allow] [Deny]', answer: 1, flags: [{ id: 'sms', explain: 'A video editor has no reason to read SMS. That\'s where your OTPs arrive.' }], explain: 'Reading SMS means reading every OTP. That is how accounts and bank money get stolen.', skill: 'malware', difficulty: 1 },
          { id: 's20_3', kind: 'app', from: 'Editor Pro · setup', body: 'For smoother editing, turn on [[access|Accessibility service]] for Editor Pro. It will [[screen|view and control your screen]].', answer: 1, flags: [{ id: 'access', explain: 'Accessibility is for people who need help using a phone. Spyware abuses it.' }, { id: 'screen', explain: 'An app that controls your screen can tap "Pay" and read your passwords.' }], explain: 'Accessibility access lets an app see and tap anything. Only give it to tools you truly need, from trusted makers.', skill: 'malware', difficulty: 2 },
          { id: 's20_4', kind: 'app', from: 'App store listing', body: 'VidKatha Video Editor · VidKatha Labs · 1 Cr+ downloads · ★4.4 · 2.1 lakh reviews · Asks for: Photos and videos, Microphone', answer: 0, flags: [], explain: 'Official store, known developer, many reviews, and permissions that match what an editor needs. Looks fine.', skill: 'malware', difficulty: 1 },
          { id: 's20_5', kind: 'app', from: 'Editor Pro · setup', body: '[[admin|Activate device admin app]] "Editor Pro Service". [[lock|This app will be able to lock the screen and stop being uninstalled.]]', answer: 1, flags: [{ id: 'admin', explain: 'Device admin is for school or company phones, not a video editor.' }, { id: 'lock', explain: 'An app that stops you from uninstalling it wants to stay hidden on your phone.' }], explain: 'Malware asks to be device admin so you can\'t remove it.', skill: 'malware', difficulty: 2 },
          { id: 's20_6', kind: 'app', from: 'Settings › System', body: 'System update: Security patch, December 2026 (84 MB). Fixes security problems. [Download and install]', answer: 0, flags: [], explain: 'Updates from your phone\'s own Settings close the holes that malware uses. Install them.', skill: 'malware', difficulty: 2 },
          { id: 's20_7', kind: 'ad', from: 'Pop-up while browsing', body: '[[scare|⚠️ Your phone is 87% DAMAGED by 3 viruses!]] [[download|Download PhoneCleaner Max NOW]] to repair. [[timer|Battery will fail in 00:59]]', answer: 1, flags: [{ id: 'scare', explain: 'Websites can\'t scan your phone. Scary numbers are made up.' }, { id: 'download', explain: 'The "cleaner" is the virus.' }, { id: 'timer', explain: 'A countdown is pressure, not proof.' }], explain: 'Fake virus warnings push you to install the very thing that harms you. Close the tab.', skill: 'malware', difficulty: 2 },
        ],
      },
      {
        engine: 'toggles', prompt: 'Salim Bhai: "Now your own phone. Two minutes, and you shut the door Editor Pro tried to open."',
        app: { name: 'Settings › Security', icon: '🛡️', accent: '#2e7d32' },
        settings: [
          { id: 'unknown', label: 'Install unknown apps (WhatsApp, browser)', desc: 'Lets apps install other apps from files.', options: ['Not allowed', 'Allowed'], safe: [0], initial: 1, why: 'Keep it off. Then an .apk from chat can\'t slip in.', skill: 'malware' },
          { id: 'auto', label: 'Auto-update apps', desc: 'Keep apps updated automatically.', options: ['Over Wi-Fi', 'Over any network', 'Off'], safe: [0, 1], initial: 2, why: 'Updates fix security holes. Wi-Fi saves your data pack.', skill: 'malware' },
          { id: 'scan', label: 'Scan apps for harmful behaviour', desc: 'The phone\'s built-in app check.', options: ['On', 'Off'], safe: [0], initial: 1, why: 'A free guard that catches known spyware.', skill: 'malware' },
          { id: 'torch', label: 'Torch app: Contacts and Location', desc: 'A torch app you installed last year.', options: ['Deny', 'Allow'], safe: [0], initial: 1, why: 'A torch needs light, not your contacts. Better still, uninstall apps you never use.', skill: 'privacy' },
        ],
      },
    ],
    outro: [
      { speaker: 'salim', text: 'If you had pressed Allow on all of that, Sameer would be reading your OTPs before you could. Your whole phone, his.' },
      { speaker: 'ananya', text: 'Deleted. From all five phones. Except Rohan\'s. He isn\'t answering.' },
      { speaker: 'zoya', text: 'Sameer knew our editing app and Rohan\'s broken laptop. Only Rohan knew both. I don\'t want to think what I\'m thinking.' },
      { speaker: 'kabir', text: 'Guys. Look at Reelz. @sach_bolo just posted "Big news coming tomorrow. Parents, stay alert."' },
    ],
    takeaways: [
      'Install apps only from the official store, never from a file in a chat.',
      'If the permissions don\'t match the job, the app is not what it says.',
      'Update your phone; delete apps you don\'t use.',
    ],
    journal: 'An "editor" that wanted my SMS, my screen and to never be uninstalled. Salim Bhai says the most dangerous apps are the ones that come as gifts.',
  },

  // ------------------------------------------------------------------ s21
  {
    id: 's21', number: 21, act: 3, skill: 'misinformation', npc: 'editor', location: 'newspaper',
    title: t('The White Van That Wasn\'t', 'सफ़ेद वैन जो थी ही नहीं', 'যে সাদা ভ্যান ছিলই না', 'जी पांढरी व्हॅन नव्हतीच', 'లేని తెల్ల వ్యాన్', 'இல்லாத வெள்ளை வேன்'),
    summary: '@sach_bolo posts that "child kidnappers in a white van" are near the school. The city panics. At Banas Samachar, editor Hasmukh Patel shows how a newsroom checks before printing.',
    objective: 'Run to the Banas Samachar office. The whole city is sharing the white van post.',
    hook: { thread: 'maa', text: 'Beta where are you?? Everyone in my office is forwarding a "white van kidnapper" message near your school. Stay with your friends. Call me.' },
    intro: [
      { speaker: 'editor', text: 'Sit, sit, but don\'t touch the chai, it\'s mine. Phones have been ringing since 7 AM. Mothers crying. Two men chased a vegetable van down Station Road.' },
      { speaker: 'rohan', text: '...' },
      { speaker: 'ananya', text: 'Rohan came with us. He\'s been really quiet. Rohan, are you okay?' },
      { speaker: 'rohan', text: 'Phone\'s switched off. I just... want to sit here.' },
      { speaker: 'editor', text: 'You kids want to be journalists? Good. Tomorrow\'s front page closes at 10 PM. Before that, every claim on my desk gets checked. Two sources, or it doesn\'t print.' },
      { speaker: 'editor', text: 'Help me sort the pile. Real, or rumour? People\'s fear depends on what we print.' },
    ],
    stages: [{
      engine: 'classify', prompt: 'Hasmukh Patel spreads printouts across his desk. Which can go on the front page as verified, and which are rumours?',
      verdicts: ['Verified', 'Rumour'],
      items: [
        { id: 's21_1', kind: 'post', from: '@sach_bolo · Reelz', body: '⚠️ WHITE VAN KIDNAPPERS near Shri Ram Vidyalaya!! [[count|3 kids missing]], [[police|police confirmed]]!! [[photo|(blurry photo of a white van)]] [[fwd|FORWARD TO ALL PARENTS]] 🙏', answer: 1, flags: [{ id: 'count', explain: 'Which kids? Which day? No names, no details.' }, { id: 'police', explain: '"Police confirmed" without saying who, where or how.' }, { id: 'photo', explain: 'A blurry van could be anywhere, any year.' }, { id: 'fwd', explain: 'Begging you to forward is how rumours spread faster than checks.' }], explain: 'An anonymous account, no sources, and pressure to forward. Classic rumour.', skill: 'misinformation', difficulty: 1 },
        { id: 's21_2', kind: 'media', from: 'Reverse image search', body: 'Same van photo found online. [[old|First posted: 2017]]. Original caption: [[place|"Stolen car recovered, highway checkpost, another state"]].', answer: 1, flags: [{ id: 'old', explain: 'The photo is years older than the "news".' }, { id: 'place', explain: 'It\'s from a different place and a different story.' }], explain: 'Old photos with new captions are the most common fake. A reverse image search finds where a picture first appeared.', skill: 'misinformation', difficulty: 2 },
        { id: 's21_3', kind: 'headline', from: 'Palanpur Police (official page, verified)', body: 'No kidnapping or missing child has been reported in Palanpur. The viral "white van" message is false. Please do not forward. In an emergency, call 112.', answer: 0, flags: [], explain: 'The police\'s own official page, with a clear statement and what to do. A strong source.', skill: 'misinformation', difficulty: 1 },
        { id: 's21_4', kind: 'call', from: 'Forwarded voice note', body: '"Bhai, [[chain|my cousin\'s friend\'s neighbour]] saw it with her own eyes! [[nowhere|Somewhere near the school]], [[emotion|I\'m shaking, please forward]]..."', answer: 1, flags: [{ id: 'chain', explain: 'A chain of people nobody can ask isn\'t a witness.' }, { id: 'nowhere', explain: 'No exact place or time to check.' }, { id: 'emotion', explain: 'Fear spreads faster than facts.' }], explain: 'Hearsay that sounds personal is still hearsay.', skill: 'misinformation', difficulty: 1 },
        { id: 's21_5', kind: 'headline', from: 'Reporter\'s notes, Banas Samachar', body: 'Spoke to the station house officer, Palanpur City: no complaint filed. Called three schools: all children accounted for. Two sources, on record, names noted.', answer: 0, flags: [], explain: 'Named sources, more than one, who can be checked again. That\'s how a newsroom verifies.', skill: 'misinformation', difficulty: 2 },
        { id: 's21_6', kind: 'media', from: '"BREAKING CCTV" video, 40k shares', body: 'Grainy video of a man pulling a child into a van. [[clap|At 0:14 a film clapperboard is visible]]. [[lang|Shop signs are in another language]].', answer: 1, flags: [{ id: 'clap', explain: 'It\'s from a film shoot or a staged awareness video.' }, { id: 'lang', explain: 'Not Palanpur at all.' }], explain: 'Watch the whole clip and look at the background. Details give fakes away.', skill: 'misinformation', difficulty: 3 },
        { id: 's21_7', kind: 'sms', from: 'SRVIDY (school\'s official SMS sender)', body: 'Dear parents, school is running normally. Palanpur Police have confirmed the van message is false. Kindly do not forward unverified messages. Pickup timings unchanged. - Principal, Shri Ram Vidyalaya', answer: 0, flags: [], explain: 'Matches the police statement, from the school\'s usual sender, and asks for nothing. Calm, checkable, verified.', skill: 'misinformation', difficulty: 2 },
      ],
    }],
    outro: [
      { speaker: 'editor', text: 'Front page: "No kidnappers. Rumour causes panic. Here\'s how to check." Your crew gets a credit line.' },
      { speaker: 'kabir', text: 'Wait. @sach_bolo posted that at 11:11 last night. Like always. Rohan was on a video call with me at 11:11, he was falling asleep.' },
      { speaker: 'ananya', text: 'Scheduled. Like Mrs. Fatima said. And look at the caption. The little kite over the "i".' },
      { speaker: 'rohan', text: 'I have to go. Sorry. I have to go.' },
      { speaker: 'player', text: '(He left his chai untouched, and his hands were shaking. I need to look at the Case Board. Properly. Before I say anything to anyone.)' },
    ],
    takeaways: [
      'Fear makes us forward. Pause first, especially when a message says "forward to all".',
      'Old photo, new caption: reverse image search finds where a picture first appeared.',
      'Verified means named sources you can check, more than one.',
    ],
    journal: 'The whole city was scared of a van that was never there. Mr. Patel says checking isn\'t slow, it\'s kind. And now I can\'t stop thinking about Rohan\'s shaking hands.',
  },

  // ------------------------------------------------------------------ s22
  {
    id: 's22', number: 22, act: 3, skill: 'social_engineering', npc: 'rohan', location: 'chaman_bagh',
    title: t('By the Lake', 'झील के किनारे', 'লেকের ধারে', 'तलावाकाठी', 'సరస్సు ఒడ్డున', 'ஏரிக்கரையில்'),
    summary: 'At Chaman Bagh, Rohan finally tells the truth: Sameer has his private, embarrassing videos and is forcing him to run @sach_bolo. What the player says next decides whether Rohan stays alone with it.',
    objective: 'Meet Rohan by the lake at Chaman Bagh. Just listen.',
    recalls: ['sat_with', 'walked_off'],
    hook: { thread: 'rohan', text: 'i\'m at the lake. the bench near the paddle boats. you don\'t have to come.' },
    intro: [
      { speaker: 'player', text: '(He\'s on the bench by the paddle boats, hood up, feeding bits of a biscuit to a duck that doesn\'t want it.)' },
      { speaker: 'rohan', text: 'You came.' },
      { speaker: 'rohan', text: 'Last time you just sat with me. No questions. That\'s why I can talk today.', if: 'ch:sat_with' },
      { speaker: 'rohan', text: 'Last time you walked off. I almost didn\'t come.', if: 'ch:walked_off', unless: 'ch:sat_with' },
      { speaker: 'player', text: 'Of course I came.' },
      { speaker: 'rohan', text: 'I can\'t... I can\'t say it out loud. If I say it, it becomes real.' },
      { speaker: 'rohan', text: 'Can I type it? Like last time. You\'re right here. Just... read it on your phone. Don\'t look at me while you read.' },
    ],
    stages: [{
      engine: 'chat', prompt: 'Rohan sits half a metre away, typing with his thumbs. Your phone buzzes.',
      contact: { name: 'Rohan', status: 'sitting next to you, typing...', color: '#00796b' }, skill: 'social_engineering', difficulty: 3, start: 'a',
      nodes: {
        a: { from: 'them', text: 'promise you won\'t hate me',
          options: [
            { text: 'I promise. I\'m not going anywhere. Take your time.', next: 'b', quality: 1, feedback: 'Calm and patient. He can feel it\'s safe to keep going.' },
            { text: 'Is this about @sach_bolo? I already know it\'s you.', next: 'b2', quality: 0.5, feedback: 'True, but it lands like an accusation. He freezes.' },
            { text: 'Just tell me fast, I have tuition at 6.', next: 'b3', quality: 0.1, feedback: 'Rushing someone who is scared makes them close the door.' },
          ] },
        b: { from: 'them', text: 'it\'s me. i\'m @sach_bolo. i typed all of it. zoya\'s photo. the van. i hate myself so much',
          options: [
            { text: 'That\'s not who you are. Is someone making you do this?', next: 'c', quality: 1, feedback: 'You separated Rohan from what he was forced to do. That opens the real story.' },
            { text: 'WHY would you do that to Zoya?!', next: 'hurt', quality: 0.3, feedback: 'Your anger is fair, but right now it tells him he was right to hide.' },
          ] },
        b2: { from: 'them', text: 'so you know. so everyone will know. it\'s over.',
          options: [
            { text: 'Nobody knows. I haven\'t told anyone and I won\'t post anything. I think someone\'s forcing you.', next: 'c', quality: 0.9, feedback: 'You showed you came to help, not to expose him.' },
            { text: 'Everyone deserves to know what you did.', next: 'hurt', quality: 0, feedback: 'Exposing a scared friend is exactly what the bully behind this wants.' },
          ] },
        b3: { from: 'them', text: 'forget it. it\'s nothing. go to tuition.',
          options: [
            { text: 'Sorry. That was a rotten thing to say. Tuition can wait. I\'m here.', next: 'b', quality: 0.8, feedback: 'Owning a mistake quickly rebuilds trust.' },
            { text: 'Okay, text me later then.', next: 'lost', quality: 0.1, feedback: 'He needed you to stay. People in trouble often say "it\'s nothing".' },
          ] },
        lost: { from: 'narrator', text: 'Rohan walks off. At 11:11 PM @sach_bolo posts again. You feel sick. It isn\'t too late.',
          options: [
            { text: 'Message him: "I was wrong to leave. Can I come to your building? I\'ll wait downstairs."', next: 'back', quality: 0.6, feedback: 'Going back is brave. He comes down in his slippers.' },
          ] },
        back: { from: 'them', text: 'ok. you came back. it\'s me. i\'m @sach_bolo. i didn\'t want to do any of it.',
          options: [
            { text: 'I\'m here now. Is someone making you do this?', next: 'c', quality: 0.8, feedback: 'Coming back and listening is what lets him tell the truth.' },
          ] },
        hurt: { from: 'them', text: 'see. this is why i didn\'t tell anyone. everyone will hate me.',
          options: [
            { text: 'I\'m sorry. I\'m upset, but I\'m still your friend. What\'s really going on?', next: 'c', quality: 0.7, feedback: 'You can be upset and still be kind. He keeps typing.' },
            { text: 'Maybe they should.', next: 'lost', quality: 0, feedback: 'Shame makes people hide deeper. And hiding is what the scammer needs.' },
          ] },
        c: { from: 'them', text: 'it\'s Sameer. StarMaker guy. in diwali i tried a free diamonds site for Battle Royale X. it took my password. he got into my old account and my cloud backup. he has videos. private, embarrassing ones. he says if i don\'t run @sach_bolo he\'ll send them to the whole school', next: 'c2' },
        c2: { from: 'them', text: 'tonight he wants 6 OTPs. the crew\'s. yours too. i was going to ask you today. i\'m so sorry',
          options: [
            { text: 'None of this is your fault. You were tricked, like Dadaji with the SMS, like Nilesh with HeeraCoin.', next: 'd', quality: 1, feedback: 'Exactly. Blaming the victim is the scammer\'s favourite weapon. You just took it away.' },
            { text: 'If it makes him stop, I\'ll give you my OTP.', next: 'otp', quality: 0, feedback: 'Obeying never makes a blackmailer stop. It shows him it works.' },
            { text: 'Let\'s pay him to delete the videos. I have ₹2,000 saved.', next: 'pay', quality: 0.1, feedback: 'Paying doesn\'t delete anything. It just proves you\'ll pay again.' },
            { text: 'Let\'s hack him back and expose HIM.', next: 'hack', quality: 0.2, feedback: 'Fighting a crook on his own ground is dangerous, and can spoil the evidence.' },
          ] },
        otp: { from: 'narrator', text: 'You open your messages and start typing the OTP... then stop. With it he gets your account. Then Kabir\'s. Then Ananya\'s. Blackmailers never stop at "just one more".',
          options: [
            { text: 'Delete it. "We don\'t obey him. Not one OTP."', next: 'd', quality: 0.6, feedback: 'Good recovery. Don\'t pay, don\'t obey.' },
          ] },
        pay: { from: 'them', text: 'i already paid him. ₹1,500 from my piggy bank in december. he just asked for more the next day.',
          options: [
            { text: 'Then paying doesn\'t work. We stop feeding him.', next: 'd', quality: 0.6, feedback: 'Right. Paying never ends it.' },
          ] },
        hack: { from: 'them', text: 'he has like 40 phones and i have one. if we poke him he\'ll post everything just to punish me.',
          options: [
            { text: 'You\'re right. This needs grown-ups with real power. The police can actually stop him.', next: 'd', quality: 0.6, feedback: 'Yes. This is not a fight for two kids.' },
          ] },
        d: { from: 'them', text: 'but what do i do. i can\'t tell mummy papa. they\'ll see the videos. they\'ll hate me',
          options: [
            { text: 'They won\'t hate you. Let\'s tell them together, today. I\'ll sit with you the whole time.', next: 'e', quality: 1, feedback: 'You didn\'t ask him to be brave alone. You offered to be there.' },
            { text: 'Let\'s go to Vishal Sir or Ms. Lakshmi first. They\'ll help us tell your parents.', next: 'e', quality: 0.9, feedback: 'Also right: a trusted adult at school can help start the hardest conversation.' },
            { text: 'Okay. I\'ll keep it secret. We\'ll handle it ourselves.', next: 'secret', quality: 0, feedback: 'Keeping this secret leaves two kids against a call centre.' },
            { text: 'Just block him and delete everything. Then it\'s over.', next: 'delete', quality: 0.2, feedback: 'Deleting throws away the proof the police need, and he still has the videos.' },
          ] },
        secret: { from: 'narrator', text: 'That night neither of you sleeps. Sameer messages Rohan 14 times. A secret like this isn\'t loyalty. It leaves Rohan alone, and you too.',
          options: [
            { text: 'Call Rohan: "Tomorrow morning we tell your parents. Together. I\'ll come at 7."', next: 'e', quality: 0.5, feedback: 'Late, but right. It\'s never too late to tell.' },
          ] },
        delete: { from: 'them', text: 'if i delete it all there\'s no proof. and he still has the videos anyway.',
          options: [
            { text: 'Right. Keep every chat. Block him only after the police have seen it all.', next: 'e', quality: 0.6, feedback: 'Evidence first. Block after.' },
          ] },
        e: { from: 'them', text: 'and the videos? what if he posts them anyway?',
          options: [
            { text: 'Then it\'s his crime, not your shame. The police and the app can get them taken down fast. Don\'t pay, don\'t obey, keep the evidence, report on 1930.', next: 'f', quality: 1, feedback: 'Honest and steady. He knows the plan, and he knows it isn\'t his fault.' },
            { text: 'He won\'t. Don\'t worry about it.', next: 'f', quality: 0.4, feedback: 'Kind, but you can\'t promise that. The truth, plus a plan, is more comforting.' },
          ] },
        f: { from: 'narrator', text: 'Rohan wipes his face on his sleeve. "Mummy\'s home now. Will you come?" You walk with him, his chats saved, his phone off in his pocket. His mother opens the door, sees his face, and pulls him into a hug before he says a word.', end: true },
      },
    }],
    outro: [
      { speaker: 'player', text: '(Rohan\'s mummy holds his face in both hands: "Beta, look at me. You did nothing wrong. Nothing. A grown man did this to you.")' },
      { speaker: 'rohan', text: 'I made the account say horrible things about Zoya. I have to tell her too.' },
      { speaker: 'player', text: '(His papa, already dialling: "You will. Tomorrow. Tonight we call Inspector Kavita. And nobody deletes anything.")' },
      { speaker: 'rohan', text: '(to you, very quietly) Thank you for not posting about me.' },
    ],
    takeaways: [
      'If someone threatens to share private videos: don\'t pay, don\'t obey, keep evidence.',
      'Tell a trusted adult. Report on 1930 or cybercrime.gov.in. It is never the victim\'s fault.',
      'When a friend is in trouble, listen first, don\'t blame, and never handle it alone.',
    ],
    journal: 'Rohan was never the villain. He was the one being hurt the most. I just sat next to him and didn\'t leave, and then we told the grown-ups together.',
  },

  // ------------------------------------------------------------------ s23
  {
    id: 's23', number: 23, act: 3, skill: 'social_engineering', npc: 'inspector', location: 'police',
    title: t('Evidence, Not Revenge', 'सबूत, बदला नहीं', 'প্রমাণ, প্রতিশোধ নয়', 'पुरावा, सूड नाही', 'సాక్ష్యం, ప్రతీకారం కాదు', 'சான்று, பழிவாங்கல் இல்லை'),
    summary: 'With Rohan and his parents at the Cyber Cell, the player helps collect the evidence properly and report Sameer on 1930 and cybercrime.gov.in.',
    objective: 'Go with Rohan\'s family to Inspector Kavita at the Cyber Cell.',
    recalls: ['saved_proof', 'forwarded'],
    hook: { thread: 'kavita', text: 'Rohan\'s father called me. Bring Rohan\'s phone exactly as it is, don\'t delete anything. I\'m at the Cyber Cell till late. You did the right thing. - K.R.' },
    intro: [
      { speaker: 'inspector', text: 'Rohan. Sit. First thing, and listen properly: you are not in trouble. The man who did this is.' },
      { speaker: 'rohan', text: 'Even for @sach_bolo? For the van?' },
      { speaker: 'inspector', text: 'And your screenshots of Zoya\'s edited photo? They gave us the first account. Good work.', if: 'ch:saved_proof' },
      { speaker: 'inspector', text: 'Zoya\'s photo was forwarded so many times, we lost where it started. Remember that.', if: 'ch:forwarded', unless: 'ch:saved_proof' },
      { speaker: 'inspector', text: 'You were forced. We\'ll handle that gently, with your school. Now. This man runs on fear and silence. We run on evidence.' },
      { speaker: 'kabir', text: '(bursting in) I can post a thread RIGHT NOW. "@sach_bolo was forced by Sameer Bhai." Everyone will understand!' },
      { speaker: 'inspector', text: 'Kabir, sit. Nobody posts anything about Rohan. His story is his. Your job tonight is to help me build a case that holds.' },
      { speaker: 'player', text: '(Rohan\'s mummy twists her dupatta: "I just want all of it gone. Every message. Can\'t we just delete it all?")' },
    ],
    stages: [{
      engine: 'dilemma', prompt: 'The Cyber Cell, 7 PM. Inspector Kavita turns Rohan\'s phone face-up on the desk.',
      steps: [
        {
          id: 's23a', scene: 'Inspector Kavita opens a fresh complaint form.', speaker: 'inspector',
          question: 'What evidence should Rohan collect first?',
          options: [
            { text: 'Screenshots of every chat showing Sameer\'s username, profile link, dates and times, plus the payment receipt.', quality: 1, feedback: 'Exactly. Who, what, when, and where the money went.' },
            { text: 'Just a screenshot of Sameer\'s profile picture.', quality: 0.2, feedback: 'A photo can be fake. The chats, IDs and times are what prove it.' },
            { text: 'Forward the private videos to the police so they can see what he has.', quality: 0, feedback: 'Never share those videos with anyone, not even to help. Police get them from the platform properly.' },
          ],
          skill: 'social_engineering', difficulty: 2,
        },
        {
          id: 's23b', scene: 'Rohan\'s Mummy reaches for the phone, crying. "Delete it. Please, beta, just delete it."',
          question: 'What do you say to her, gently?',
          options: [
            { text: '"Aunty, if we delete it, he gets away. Let\'s save it all, then block, together with the police."', quality: 1, feedback: 'Kind, and right. Evidence first, block after.' },
            { text: 'Say nothing. It\'s her decision.', quality: 0.3, feedback: 'You can respectfully share what you know. Silence could cost the case.' },
            { text: '"Yes, delete everything, it\'s too painful."', quality: 0, feedback: 'Deleting removes the proof and doesn\'t remove the videos from Sameer.' },
          ],
          skill: 'social_engineering', difficulty: 2,
        },
        {
          id: 's23c', scene: 'Rohan\'s phone lights up. Sameer: "Last chance. 1 hour. 6 OTPs or everything goes out."', speaker: 'rohan',
          question: 'Rohan\'s thumbs hover. What should he do?',
          options: [
            { text: 'Don\'t reply at all. Screenshot it and let the police handle it.', quality: 1, feedback: 'Silence gives him nothing. The screenshot gives the police one more proof.' },
            { text: 'Reply: "Police are coming for you!"', quality: 0.2, feedback: 'Warning him helps him delete his trail and run. Let the police surprise him.' },
            { text: 'Reply begging: "Please don\'t, I\'ll do anything."', quality: 0.1, feedback: 'Begging tells him the threat is working.' },
            { text: 'Pay ₹5,000 to buy time.', quality: 0, feedback: 'Paying only proves you\'ll pay again. Never pay a blackmailer.' },
          ],
          skill: 'social_engineering', difficulty: 3,
        },
        {
          id: 's23d', scene: 'Inspector Kavita turns her screen around. "Last step. Where do we report?"', speaker: 'inspector',
          question: 'Where should this be reported?',
          options: [
            { text: 'Call 1930, file on cybercrime.gov.in, and report the accounts inside the app too.', quality: 1, feedback: 'All three. Helpline, portal and platform, so the accounts and the content come down.' },
            { text: 'Only report it inside the app.', quality: 0.5, feedback: 'Good, but the app can\'t arrest anyone. The police need the complaint.' },
            { text: 'Post on Reelz that Sameer is a criminal.', quality: 0.2, feedback: 'It warns him, and can pull Rohan\'s name into the spotlight. Report, don\'t post.' },
            { text: 'Nowhere. It\'s too embarrassing.', quality: 0, feedback: 'The embarrassment belongs to the criminal. Reporting protects Rohan and the next child.' },
          ],
          skill: 'social_engineering', difficulty: 1,
        },
      ],
    }],
    outro: [
      { speaker: 'inspector', text: 'Complaint registered. And look what your Case Board gave me: smk.collect on Raju\'s QR and on HeeraCoin, Sameer\'s name on both, a black kite on a snatcher\'s scooter, a silver car with a wrong plate.' },
      { speaker: 'inspector', text: 'This is not one man. It\'s a network: street crew, cars, callers, mule accounts. Kaali Patang. Keep pinning, keep telling me, and never go near any of them.' },
      { speaker: 'rohan', text: 'Zoya is outside. I\'m going to tell her. Myself.' },
      { speaker: 'zoya', text: '(through the door) I heard. Idiot. Come here. You\'re still our editor.' },
      { speaker: 'inspector', text: 'One more thing. When these gangs feel the net, they get desperate. If any "officer" calls you tonight, you wake your parents. Promise me.' },
    ],
    takeaways: [
      'Save evidence before blocking: usernames, links, dates, times, payments.',
      'Never reply to a blackmailer, never pay, never warn him.',
      'Report three ways: 1930, cybercrime.gov.in, and inside the app.',
    ],
    journal: 'Rohan\'s mummy wanted to delete everything, and I understood why. But we saved it all, and Inspector Kavita said our Case Board was the best evidence she\'d seen from anyone under forty.',
  },

  // ------------------------------------------------------------------ s24
  {
    id: 's24', number: 24, act: 3, skill: 'social_engineering', npc: 'maa', location: 'bedroom',
    title: t('The Midnight "Officer"', 'आधी रात का "अफ़सर"', 'মাঝরাতের "অফিসার"', 'मध्यरात्रीचा "अधिकारी"', 'అర్ధరాత్రి "ఆఫీసర్"', 'நள்ளிரவு "அதிகாரி"'),
    summary: 'At night, a "CBI officer" video-calls the player: "your number is linked to a crime, you are under digital arrest, tell no one". The player breaks the spell by waking Maa.',
    objective: 'Get some sleep. Tomorrow is festival eve.',
    hook: { thread: 'maa', text: 'Lights off by 10:30, beta. Big days ahead. Phone charging outside the room, ok? 🌙' },
    intro: [
      { speaker: 'player', text: '(11:48 PM. I can\'t sleep. Rohan, the Cyber Cell, Sameer... The phone buzzes on the shelf outside my door.)' },
      { speaker: 'player', text: '(Video call. Unknown number. The profile picture is a government emblem and "CBI HEADQUARTERS".)' },
      { speaker: '"CBI officer" (video caller)', text: 'Hello. Am I speaking to the owner of this number? I am Senior Inspector R. Malhotra, CBI, New Delhi. Your number is linked to a serious money-laundering case.' },
      { speaker: '"CBI officer" (video caller)', text: 'Do not disconnect. You are now under digital arrest. Do not tell your parents. If you tell anyone, they will also be arrested. Stay on camera.' },
      { speaker: 'player', text: '(There\'s an office behind him, a flag, a uniform. My heart is in my ears.)' },
    ],
    stages: [{
      engine: 'dilemma', prompt: 'Midnight. A man in a uniform is staring at you through the screen.',
      steps: [
        {
          id: 's24a', scene: '"Stay on camera. Go into your room and close the door. Speak softly so nobody wakes up."', speaker: '"CBI officer" (video caller)',
          question: 'What do you do?',
          options: [
            { text: 'Walk straight to Maa\'s room and wake her up, call still running.', quality: 1, feedback: 'You did the one thing he fears most: you told a trusted adult.' },
            { text: 'Close the door and do what he says. He\'s a CBI officer.', quality: 0, feedback: 'Real officers never ask a child to hide from their parents. "Digital arrest" doesn\'t exist.' },
            { text: 'Cut the call, but tell nobody, it\'s too scary.', quality: 0.4, feedback: 'Cutting the call is good. But tell someone, so you aren\'t alone with the fear.' },
          ],
          skill: 'social_engineering', difficulty: 2,
        },
        {
          id: 's24b', scene: 'Maa sits up, hair everywhere, and takes the phone. The "officer" shouts: "Madam, your child is involved in crime! Pay ₹1,50,000 security deposit now or we arrest them tonight!"', speaker: 'maa',
          question: 'Maa looks at you. What do you tell her?',
          options: [
            { text: '"Maa, Inspector Kavita warned us. Real police never ask for money or secrecy on a video call."', quality: 1, feedback: 'You connected the warning to the moment. That\'s exactly what it was for.' },
            { text: '"Maybe pay a little to be safe?"', quality: 0, feedback: 'Any payment is the scam. "Security deposits" over video call are not a thing.' },
            { text: '"Ask for his badge number."', quality: 0.4, feedback: 'He\'ll read out a fake one. Ending the call is better than arguing.' },
          ],
          skill: 'social_engineering', difficulty: 2,
        },
        {
          id: 's24c', scene: 'Maa says, very calmly: "I will come to the CBI office in person tomorrow with my lawyer." The screen goes black. The call is cut.', speaker: 'maa',
          question: 'It\'s 12:03 AM. What now?',
          options: [
            { text: 'Screenshot the number and call log, report on 1930 and cybercrime.gov.in, and block it.', quality: 1, feedback: 'Evidence, report, block, in that order.' },
            { text: 'Call the number back to scold him.', quality: 0.1, feedback: 'Calling back gives them another chance to scare you. Don\'t engage.' },
            { text: 'Delete the call log and forget it.', quality: 0.3, feedback: 'You\'re safe, but the report could help the Cyber Cell catch him.' },
          ],
          skill: 'social_engineering', difficulty: 1,
        },
      ],
    }],
    outro: [
      { speaker: 'maa', text: 'Come here. You were so brave. Do you know what brave was? Opening my door.' },
      { speaker: 'maa', text: 'There is no "digital arrest". Police come to the door, in daylight, with papers. They never ask for money on a video call, and never ask you to hide from me.' },
      { speaker: 'player', text: 'His number was +91 98XXX XX413. Maa... I\'ve seen that number before. Somewhere on my Case Board.' },
      { speaker: 'maa', text: 'Then Inspector Kavita gets that screenshot first thing. Now sleep. In my room tonight. Assembly tomorrow, and I hear something strange is going on with your Divyesh Sir.' },
    ],
    takeaways: [
      '"Digital arrest" is not real. No officer arrests you over a video call.',
      'Anyone who says "don\'t tell your parents" is the danger.',
      'Wake an adult. End the call. Save evidence. Report on 1930.',
    ],
    journal: 'A man in a uniform told me to tell no one. So I told Maa. That\'s it. That\'s the whole trick to beating them.',
  },

  // ------------------------------------------------------------------ s25
  {
    id: 's25', number: 25, act: 3, skill: 'ai', npc: 'principal', location: 'auditorium',
    title: t('Divyesh Sir Never Said That', 'दिव्येश सर ने ऐसा कभी नहीं कहा', 'দিব্যেশ স্যার কখনো এটা বলেননি', 'दिव्येश सर असं कधीच म्हणाले नाहीत', 'దివ్యేష్ సర్ అలా ఎప్పుడూ అనలేదు', 'திவ்யேஷ் சார் அப்படி சொல்லவே இல்லை'),
    summary: 'Festival eve. A deepfake of Divyesh Sir "admitting the contest is rigged" is everywhere. At assembly, with Veena Ma\'am, the player shows 300 students how to spot it.',
    objective: 'Get to the auditorium. The whole school is watching a video of Divyesh Sir.',
    hook: { thread: 'class7b', text: 'Someone: DIVYESH SIR CONFESSED 😱😱 "Digital Yuva Utsav is fixed, Shri Ram team will lose" [video]\nSomeone: no wayyy\nAnanya: DON\'T FORWARD. Everyone to the auditorium, Veena Ma\'am called assembly.' },
    intro: [
      { speaker: 'principal', text: 'Silence, please. Phones down. Yes, Kabir, also yours.' },
      { speaker: 'divyesh', text: 'I have been teaching for nineteen years, and this morning my own mother called asking why I "cheated children". I didn\'t record any such video.' },
      { speaker: 'player', text: '(A boy in row 3 shouts: "But Sir, it\'s your face! Your voice! Even your chalo, chalo, chalo!")' },
      { speaker: 'principal', text: 'Our Cyber Praharis found something in it. Come up on stage, please. Show the school.' },
      { speaker: 'zoya', text: '(whispering) It\'s built from his Annual Day speech. I filmed that. I know every frame.' },
    ],
    stages: [{
      engine: 'classify', prompt: 'The big screen behind you shows the clips going around. Real, or fake? Tap what gives the fakes away.',
      verdicts: ['Real', 'Fake'],
      items: [
        { id: 's25_1', kind: 'media', from: '"Confession" video, 6k shares', body: 'Divyesh Sir says "the contest is fixed". [[lips|His lips move a moment after the words]]. [[watch|His watch is on his right wrist]]. [[blink|He barely blinks for 40 seconds]].', answer: 1, flags: [{ id: 'lips', explain: 'Lip-sync drift is a common deepfake sign.' }, { id: 'watch', explain: 'Divyesh Sir always wears his watch on the left. The video was flipped and stitched.' }, { id: 'blink', explain: 'Real people blink every few seconds.' }], explain: 'A deepfake stitched from his Annual Day speech. Small details don\'t match the real person.', skill: 'ai', difficulty: 2 },
        { id: 's25_2', kind: 'media', from: 'Zoya\'s original Annual Day footage', body: 'Divyesh Sir at the Annual Day mic: "Chalo, chalo, chalo, our 7 B will make Palanpur proud!" Watch on the left wrist. Full 4-minute file, with the crowd and the date in the metadata.', answer: 0, flags: [], explain: 'The original source, with the full context. This is what the fake was cut from.', skill: 'ai', difficulty: 1 },
        { id: 's25_3', kind: 'post', from: '@utsav_truth_247 · joined 2 days ago', body: '[[new|New account]] posts the "confession" with [[caption|"MUST WATCH before they delete!!"]] and [[tag|tags 40 school pages]].', answer: 1, flags: [{ id: 'new', explain: 'A 2-day-old account with no history.' }, { id: 'caption', explain: '"Before they delete" creates panic and urgency.' }, { id: 'tag', explain: 'Mass-tagging is about spreading, not informing.' }], explain: 'Look at who posted first. Brand-new accounts that push shocking videos are a warning sign.', skill: 'misinformation', difficulty: 1 },
        { id: 's25_4', kind: 'headline', from: 'District Education Office (official site)', body: 'Digital Yuva Utsav: judging by an independent jury of five. Results announced live at the Uttarayan Kite Festival. Viral videos claiming otherwise are false.', answer: 0, flags: [], explain: 'The organiser\'s own official page. Check the source the claim is about.', skill: 'misinformation', difficulty: 1 },
        { id: 's25_5', kind: 'call', from: 'Audio clip, "Divyesh Sir on phone"', body: '"Hello, it is me. [[flat|Send the contest answers to this number]]..." [[breath|No breathing between sentences]], [[sss|the "s" sounds hiss oddly]].', answer: 1, flags: [{ id: 'flat', explain: 'A request that makes no sense for a teacher.' }, { id: 'breath', explain: 'Cloned voices often have no natural breaths.' }, { id: 'sss', explain: 'Sharp, metallic "s" sounds are a clue too.' }], explain: 'A cloned voice, like the one that faked Papa. Odd sounds and odd requests give it away.', skill: 'ai', difficulty: 3 },
        { id: 's25_6', kind: 'media', from: 'Photo, this morning\'s assembly', body: 'Divyesh Sir on stage today, shaking hands with Veena Ma\'am, 300 students behind them. Posted by the school\'s official page, same angle as the CCTV.', answer: 0, flags: [], explain: 'Many witnesses, the school\'s own page, and it matches what we can see. Real.', skill: 'ai', difficulty: 1 },
      ],
    }],
    outro: [
      { speaker: 'principal', text: 'Lips that lag, a watch on the wrong hand, a two-day-old account. Remember those three things, and remember to pause before you share.' },
      { speaker: 'divyesh', text: '(laughing for the first time all day) My watch has been on the left since 2007. My wife would have caught it in one second.' },
      { speaker: 'player', text: '(The boy from row 3 puts his hand up: "Sir, sorry. I forwarded it to my tuition group. I\'ll send a correction now.")' },
      { speaker: 'divyesh', text: 'That\'s the best maths I\'ve seen today: one correction is worth ten forwards.' },
      { speaker: 'didi', text: '(on the phone, breathless) Where are you? Papa is at Heera Bazaar and he isn\'t picking up. Maa says he\'s about to move ALL our savings into HeeraCoin. Today.' },
    ],
    takeaways: [
      'Deepfakes trip on details: lip-sync, blinking, hands, jewellery, breathing.',
      'Find the original source and check who posted first.',
      'Pause before you share. A correction later is good; not forwarding is better.',
    ],
    journal: 'I stood on the stage in front of the whole school and showed them Divyesh Sir\'s watch. Three hundred people learned to look twice. Then Didi called, and my stomach dropped.',
  },

  // ------------------------------------------------------------------ s26
  {
    id: 's26', number: 26, act: 3, skill: 'fraud', npc: 'papa', location: 'heera_bazaar',
    title: t('Four Minutes, Papa', 'चार मिनट, पापा', 'চার মিনিট, বাবা', 'चार मिनिटं, बाबा', 'నాలుగు నిమిషాలు, నాన్నా', 'நான்கு நிமிடங்கள், அப்பா'),
    summary: 'Papa is about to move the family savings into HeeraCoin "before it closes". The player talks to him, Maa joins, and when "Sameer sir" calls, Papa hangs up on him.',
    objective: 'Find Papa at Heera Bazaar before noon. Hurry!',
    recalls: ['kabir_told', 'kabir_hid'],
    hook: { thread: 'papa', text: 'Beta, don\'t tell Maa yet. HeeraCoin closes new deposits at 12 today. I\'m doing it. For all of us. 💎 Big surprise tonight!' },
    intro: [
      { speaker: 'player', text: '(11:52 AM. Heera Bazaar is loud: brokers shouting, scooters, diamond dust glinting on the steps. Papa is outside the workshop, staring at his phone.)' },
      { speaker: 'kabir', text: '(running in) Ammi came too! Since I told her about the game money, she trusts us. She\'s warning the shops.', if: 'ch:kabir_told' },
      { speaker: 'kabir', text: '(on the phone) Ammi found the hidden SMS. I\'m grounded. Can\'t come. Sorry.', if: 'ch:kabir_hid', unless: 'ch:kabir_told' },
      { speaker: 'papa', text: 'Arre, you\'re here? Good. Watch. History. Six lakh rupees. Our savings and Didi\'s college money. In six months, double.' },
      { speaker: 'nilesh', text: '(from the doorway, quietly) Rajesh bhai... I still can\'t take out my money. They say pay 20% "tax" first.' },
      { speaker: 'papa', text: 'Technical problem, Nilesh. Sameer sir said so. Big company, big systems.' },
      { speaker: 'player', text: '(The screen: "CONFIRM TRANSFER ₹6,00,000". A red timer: 00:07:41. Maa is still at the bank. It\'s up to me to keep him talking.)' },
    ],
    stages: [{
      engine: 'chat', prompt: 'You sit next to Papa on the workshop steps. His thumb hovers over the button.',
      contact: { name: 'Papa', status: 'on the workshop steps, thumb over "Confirm"', color: '#2f6f8f' }, skill: 'fraud', difficulty: 3, start: 'a',
      nodes: {
        a: { from: 'them', text: 'Seven minutes, beta. Then the doors close forever. Mehta-bhai\'s whole family is in. Even the tea boy is in.',
          options: [
            { text: 'Papa, wait. Can I show you something first? It takes four minutes.', next: 'b', quality: 1, feedback: 'You slowed him down without attacking him. Time is the scammer\'s enemy.' },
            { text: 'Papa, that\'s a SCAM. How can you be so stupid?', next: 'angry', quality: 0, feedback: 'Calling him stupid makes him defend the scam to defend himself.' },
            { text: 'Okay, Papa. You know business better.', next: 'silent', quality: 0.1, feedback: 'He does know business. But this isn\'t business, and you know something he doesn\'t.' },
          ] },
        angry: { from: 'them', text: 'Stupid? I have run this workshop for twenty years. I fed this family. You\'re twelve. Don\'t teach me business.',
          options: [
            { text: 'Sorry, Papa. You\'re not stupid. Smart people get tricked, that\'s why these scams work. Please, four minutes.', next: 'b', quality: 0.6, feedback: 'Apologising and respecting him opened the door again.' },
          ] },
        silent: { from: 'narrator', text: 'Papa\'s thumb moves towards Confirm. You think of Nilesh in the doorway, and Divyesh Sir\'s graph shooting off the whiteboard.',
          options: [
            { text: 'Papa, STOP. Please. Just give me four minutes.', next: 'b', quality: 0.6, feedback: 'Speaking up late is still speaking up.' },
          ] },
        b: { from: 'them', text: 'Hm. Okay. Four minutes. Show me.',
          options: [
            { text: 'That timer. Real investments don\'t vanish at noon. The countdown is there so you don\'t ask anyone.', next: 'c', quality: 1, feedback: 'You named the pressure trick. He looks at the timer differently now.' },
            { text: 'Divyesh Sir\'s maths: 1% a day is 37 times in a year. No business does that. New people\'s money pays the old people.', next: 'c', quality: 1, feedback: 'The maths doesn\'t lie. Papa knows real profit margins.' },
            { text: 'Nilesh can\'t take out his money. They want a "tax" first. That\'s the trap closing.', next: 'c', quality: 0.9, feedback: 'Real evidence from someone he trusts.' },
          ] },
        c: { from: 'them', text: 'But Nilesh withdrew ₹2,000! Real money, in his bank. His balance says ₹53,000. And everybody is in. Am I the only fool left outside?',
          options: [
            { text: 'The ₹2,000 was bait, Papa. The ₹53,000 is only a number on their screen, and now they want a "tax" to release it. And "everyone\'s in" is exactly the feeling they sell.', next: 'd', quality: 1, feedback: 'A number on a screen isn\'t money. Fear of missing out is their best salesman.' },
            { text: 'Mehta uncle is also being foolish.', next: 'elders', quality: 0.3, feedback: 'Insulting others won\'t help Papa feel less foolish.' },
          ] },
        elders: { from: 'them', text: 'Don\'t speak like that about elders.',
          options: [
            { text: 'Sorry. He\'s not foolish either. He was tricked by the same feeling: "everyone else is in".', next: 'd', quality: 0.7, feedback: 'Respect brought him back to listening.' },
          ] },
        d: { from: 'them', text: '...Beta, I only wanted to give you all more. Didi\'s college. A new phone for you, not my old one. The workshop is so slow these days. I\'m tired.',
          options: [
            { text: 'Papa, we don\'t need more. We need you. Can we call Maa together before you press anything?', next: 'e', quality: 1, feedback: 'A big money decision is a family decision. You brought Maa in.' },
            { text: 'I love your old phone, Papa. It\'s the best phone, because it\'s yours. Let\'s call Maa.', next: 'e', quality: 1, feedback: 'He laughs and wipes his eyes. Love, not lectures.' },
            { text: 'Fine, do what you want then.', next: 'late', quality: 0, feedback: 'Walking away leaves him alone with the pressure.' },
          ] },
        late: { from: 'narrator', text: 'Papa presses Confirm. "Processing..." Your heart drops. But it isn\'t over: if a fraud is reported fast, banks can sometimes freeze the money.',
          options: [
            { text: 'Call Maa at the bank and dial 1930, right now, together.', next: 'freeze', quality: 0.5, feedback: 'Fast reporting is the best second chance.' },
          ] },
        freeze: { from: 'narrator', text: 'Maa\'s team flags the transfer in minutes and the 1930 complaint goes through. Most of the money is held. It was far too close.', next: 'tv' },
        e: { from: 'narrator', text: 'Papa calls Maa on speaker. Maa: "Rajesh. Don\'t move a rupee. Mrs. D\'Souza checked: HeeraCoin isn\'t registered anywhere, and its money goes through students\' rented accounts. The Cyber Cell is on it."', next: 'tv' },
        tv: { from: 'other', name: 'Papa\'s phone', text: '📞 Incoming call: "Sameer sir (HeeraCoin) 💎". Papa looks at the name for a long time. Then he presses the red button.', next: 'end' },
        end: { from: 'them', text: 'Five times he called me this week. "Sameer sir." ...Come here, beta. Show me everything you have on this man.', end: true },
      },
    }],
    outro: [
      { speaker: 'papa', text: '(holding you very tight, smelling of chai and diamond dust) Twenty years polishing stones, and I couldn\'t see a fake one.' },
      { speaker: 'nilesh', text: 'Rajesh bhai, my money...' },
      { speaker: 'papa', text: 'We go to the Cyber Cell together, Nilesh. Today. And I tell the whole bazaar what happened. No shame. Shame is their weapon.' },
      { speaker: 'inspector', text: '(on Papa\'s phone, on speaker) Don\'t answer him, don\'t warn him. We\'re close. Beta, finish your Case Board: the car, the callers, the mules, the voice. Then bring it to me.' },
    ],
    takeaways: [
      'Countdown timers and "everyone is in" are pressure, not proof.',
      'Big money decisions are family decisions. Talk before you click.',
      'Fraud reported fast on 1930 can sometimes be frozen.',
    ],
    journal: 'I thought Papa knew everything about diamonds. Today he let me show him the fake one. Then he hugged me on the steps in front of the whole bazaar.',
  },

  // ------------------------------------------------------------------ s27
  {
    id: 's27', number: 27, act: 3, skill: 'wellbeing', npc: 'zoya', location: 'ground',
    title: t('Kai Po Che!', 'काई पो छे!', 'কাই পো ছে!', 'काई पो छे!', 'కాయ్ పో చే!', 'காய் போ சே!'),
    summary: 'Uttarayan. The whole city at the Kite Ground; the screening of the crew\'s honest series; Rohan back with the crew; kites; and the jury\'s verdict.',
    objective: 'Uttarayan! Meet the crew at the Kite Ground for the screening.',
    needs: { lic: 'pilot', why: 'Captain Mehra is flying a "Don\'t share your OTP" banner over Uttarayan and needs a licensed co-pilot. Get your pilot licence at the flying school.' },
    hook: { thread: 'crew', text: 'Zoya: KITE GROUND. 4 PM. SCREENING. ALL OF US. 🪁🎬\nRohan: i\'m coming. i finished the edit last night. at 10:30. then i slept. 🙂\nKabir: dabeli on me. ok, on my Ammi.' },
    intro: [
      { speaker: 'captain_mehra', text: 'Co-pilot, look down. Fifty thousand kites, and our banner above them all. "Don\'t share your OTP." Best flight of my life.', if: 'lic_pilot' },
      { speaker: 'zoya', text: 'There you are! Look. LOOK. The whole city. Kites everywhere. And our name on the giant screen schedule, right after the Collector\'s speech!' },
      { speaker: 'kabir', text: '(mouth full) Raju bhai set up a stall here. I have had four dabelis. Four. For energy.' },
      { speaker: 'ananya', text: 'The other team\'s series has 2 lakh views. They used "SHOCKING" in every thumbnail. We have 18,400 subscribers. I checked. Twice.' },
      { speaker: 'rohan', text: '(arriving, shy, a kite under his arm) Hi. Is... is it still okay if I sit with you?' },
      { speaker: 'zoya', text: 'Rohan. You\'re in the credits. Editor. Biggest font. With the kite on the "i".' },
      { speaker: 'meera', text: 'Cyber Praharis! Veena Ma\'am, Inspector Kavita and the jury are in the front row. You have ten minutes. Breathe.' },
    ],
    stages: [{
      engine: 'dilemma', prompt: 'Uttarayan at the Kite Ground. The sky is full of colour. Small choices, all afternoon.',
      steps: [
        {
          id: 's27a', scene: 'A man with a lanyard leans over: "Kids, I can push your series to 1 lakh views before the results. ₹999, instant. Everyone does it."',
          question: 'Ananya looks tempted. What does the crew do?',
          options: [
            { text: 'No thanks. Our 18,400 are real people. We\'d rather lose honestly.', quality: 1, feedback: 'Bought views are fake, and often a scam. Real people matter more than big numbers.' },
            { text: 'Pay, just this once. Everyone does it.', quality: 0, feedback: 'Fake views break platform rules and the money usually just disappears.' },
            { text: 'Ask Vishal Sir first.', quality: 0.7, feedback: 'Asking is always good. He says exactly what you already knew: no.' },
          ],
          skill: 'fraud', difficulty: 1,
        },
        {
          id: 's27b', scene: 'Two kids from another school point at Rohan and whisper: "Isn\'t that the @sach_bolo boy? I heard he..."', speaker: 'rohan',
          question: 'Rohan goes stiff. What do you do?',
          options: [
            { text: 'Stand next to Rohan and say, friendly but firm: "He\'s our editor. Come watch his work at 4."', quality: 1, feedback: 'You protected him without a fight. His story is his to tell, not theirs.' },
            { text: 'Explain the whole Sameer story loudly so they understand.', quality: 0.3, feedback: 'Kindly meant, but Rohan\'s private story isn\'t yours to share.' },
            { text: 'Pretend not to hear.', quality: 0.2, feedback: 'Silence can feel like agreement. A small word of support is enough.' },
          ],
          skill: 'cyberbullying', difficulty: 2,
        },
        {
          id: 's27c', scene: 'The screening. "Palanpur Diaries" fills the giant screen: Mithi Vav, Dadaji\'s railway stories, Raju\'s dabeli, and a final episode on how the crew learned to check. The crowd goes quiet, then cheers. Kabir starts a livestream.', speaker: 'kabir',
          question: 'Kabir: "Let\'s livestream everything! The whole festival! Till midnight!"',
          options: [
            { text: 'Film one great shot of the sky, then phones away and fly kites properly.', quality: 1, feedback: 'Capture the moment, then live it. The best Uttarayan is the one you remember with your eyes.' },
            { text: 'Livestream till midnight. More content!', quality: 0.2, feedback: 'You\'d watch the whole festival through a screen. And your manja would be tangled.' },
            { text: 'No phones at all today, not even one picture.', quality: 0.7, feedback: 'Fine too! One photo for Dadaji would make him very happy, though.' },
          ],
          skill: 'wellbeing', difficulty: 1,
        },
        {
          id: 's27d', scene: 'An announcement crackles over the loudspeakers: "Lost child near the dabeli stalls, blue frock, name Pinky!" Within seconds a blurry photo is in every group: "CHILD KIDNAPPED AT KITE GROUND!!"', speaker: 'ananya',
          question: 'Ananya: "People are panicking. What do we do?"',
          options: [
            { text: 'Don\'t forward the scary version. Help look nearby, and point people to the announcement desk.', quality: 1, feedback: 'Ten minutes later Pinky is found eating candyfloss with her cousin. The real news travelled by loudspeaker; the panic travelled by forwards.' },
            { text: 'Forward it to every group, just in case.', quality: 0.1, feedback: '"Just in case" turned a lost child into a kidnapping rumour across the city.' },
            { text: 'Livestream the search.', quality: 0.2, feedback: 'A lost child\'s face on a stranger\'s livestream is not help. The desk and the police have it.' },
          ],
          skill: 'misinformation', difficulty: 1,
        },
      ],
    }],
    outro: [
      { speaker: 'meera', text: 'Results, on the giant screen: "Jury\'s choice: Palanpur Diaries, Shri Ram Vidyalaya. For honesty, for courage, and for teaching a city to check." Not the most views. The best series.' },
      { speaker: 'zoya', text: 'WE WON?! Kabir, stop crying into the dabeli.' },
      { speaker: 'kabir', text: 'I\'m not crying, it\'s the chutney. ...Okay I\'m crying.' },
      { speaker: 'inspector', text: 'Don\'t go anywhere, Praharis. At sunset the Collector has something for you. But first, check your Safe City map: is every corner of Palanpur green?' },
    ],
    takeaways: [
      'Real people over big numbers: honesty wins the people who matter.',
      'Capture the moment, then live it.',
      'A scary forward in a crowd: don\'t share it, go to the official desk.',
    ],
    journal: 'We didn\'t get the most views. We got the jury, the city, and Rohan back. A lost little girl was found in ten minutes because nobody forwarded the panic. And Inspector Kavita says the Collector wants to see us at sunset.',
  },
];
