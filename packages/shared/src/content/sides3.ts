// Side stories around Palanpur (see docs/story.md, "Side stories"): q13 to q18.
import type { HomeMission } from './types';

const t = (en: string, hi: string, bn: string, mr: string, te: string, ta: string) => ({ en, hi, bn, mr, te, ta });

export const SIDES3: HomeMission[] = [
  // ------------------------------------------------------------------ q13
  {
    id: 'q13', unlockAfter: 's14', skill: 'footprint', npc: 'guide', location: 'palace',
    title: t('Whose Song Is It Anyway?', 'गाना किसका है?', 'গানটা কার?', 'गाणं कोणाचं?', 'పాట ఎవరిది?', 'பாட்டு யாருடையது?'),
    summary: 'Filming the Nawab\'s Palace, the crew wants a famous film song and other people\'s drone photos. Firoz Bhai, the heritage guide, asks whose work it really is.',
    objective: 'Firoz Bhai wants a word about your palace episode at the Nawab\'s Palace.',
    hook: { thread: 'zoya', text: 'palace episode tomorrow!! I found the PERFECT song, that superhit one from the film 😍 and amazing drone pics on Reelz we can use. Firoz Bhai at the palace said he\'ll help us.' },
    intro: [
      { speaker: 'guide', text: 'Welcome to the Nawab\'s Palace! Shoes there, cameras... wait. What is that song playing from your phone?' },
      { speaker: 'zoya', text: 'Our background music! It\'s the biggest song of the year. And look, these drone shots of the palace are SO good, I found them on Reelz.' },
      { speaker: 'guide', text: 'Hmm. In this palace, every painting has a little card: who painted it, which year, who gave permission to hang it. Even the Nawab gave credit.' },
      { speaker: 'kabir', text: 'So... we put a card on our video?' },
      { speaker: 'guide', text: 'Something like that. Come, let\'s walk, and you decide what belongs in your film.' },
    ],
    stages: [{
      engine: 'dilemma', prompt: 'Walking through the palace corridors with Firoz Bhai, deciding what goes into the episode.',
      steps: [
        {
          id: 'q13a', scene: 'Zoya hums the superhit film song. "Thirty seconds only. Everyone uses it."', speaker: 'zoya',
          question: 'What music do we use?',
          options: [
            { text: 'Free-to-use music from the app\'s library, or Rohan makes a tune himself.', quality: 1, feedback: 'Safe, legal, and ours. A famous song can get the video muted or taken down.' },
            { text: 'The famous song. Thirty seconds is fine.', quality: 0.2, feedback: '"Only thirty seconds" is a myth. Using someone\'s music without a licence can get the video muted or removed.' },
            { text: 'The song, but with "no copyright intended" in the caption.', quality: 0.1, feedback: 'That line doesn\'t give you permission. It just admits you didn\'t ask.' },
          ],
          skill: 'footprint', difficulty: 2,
        },
        {
          id: 'q13b', scene: 'The drone shots are gorgeous. They belong to an account called @skyview_guj.', speaker: 'zoya',
          question: 'Can we use them?',
          options: [
            { text: 'Message @skyview_guj, ask permission, and credit them on screen if they say yes.', quality: 1, feedback: 'Asking turns "stealing" into "collaborating". Many creators say yes happily.' },
            { text: 'Use them. They\'re public on Reelz.', quality: 0.1, feedback: 'Public to see isn\'t free to use. Someone made those photos.' },
            { text: 'Crop off their watermark and use them.', quality: 0, feedback: 'Removing a watermark is taking credit for someone else\'s work.' },
          ],
          skill: 'footprint', difficulty: 2,
        },
        {
          id: 'q13c', scene: 'Inside the gallery, a sign: "No flash photography. Paintings may be filmed for personal use."', speaker: 'guide',
          question: 'Rohan wants a close-up of the old Nawab\'s portrait for the channel. What do you do?',
          options: [
            { text: 'Ask Firoz Bhai or the museum office if filming for our channel is allowed.', quality: 1, feedback: 'Firoz Bhai gets the museum\'s yes, and a fact about the painter for your caption.' },
            { text: 'Film it with flash, quickly, while nobody\'s looking.', quality: 0, feedback: 'Flash can damage old paint, and sneaking breaks the museum\'s trust.' },
            { text: 'Skip the painting completely.', quality: 0.5, feedback: 'Safe, but asking might have got you a yes.' },
          ],
          skill: 'footprint', difficulty: 1,
        },
        {
          id: 'q13d', scene: 'Editing night. Firoz Bhai told you three great stories about the palace.', speaker: 'rohan',
          question: 'How do we use Firoz Bhai\'s stories in the video?',
          options: [
            { text: 'Put his name on screen and in the description: "Stories by Firoz Bhai, heritage guide".', quality: 1, feedback: 'Credit is free and makes people proud to help you again.' },
            { text: 'Say the stories in our own voice, as if we found them.', quality: 0.2, feedback: 'Taking credit for someone\'s knowledge isn\'t fair, even when it\'s spoken.' },
          ],
          skill: 'footprint', difficulty: 1,
        },
      ],
    }],
    outro: [
      { speaker: 'guide', text: 'Shabaash! @skyview_guj said yes, and asked for a shout-out back. See? Credit makes friends.' },
      { speaker: 'zoya', text: 'Rohan\'s tune is honestly better than the film song. Don\'t tell him I said that.' },
      { speaker: 'guide', text: 'Every card in this palace says: someone made this. Make your channel the same.' },
    ],
    takeaways: [
      'Public to see doesn\'t mean free to use.',
      'Ask permission, and credit the creator on screen.',
      'Use free-to-use music or make your own.',
    ],
    journal: 'Firoz Bhai showed us the little cards next to every painting. Now our video has cards too, and @skyview_guj follows us back.',
  },

  // ------------------------------------------------------------------ q14
  {
    id: 'q14', unlockAfter: 's15', skill: 'social_engineering', npc: 'tanvi', location: 'game_zone',
    title: t('The Pro Who Wanted Everything', 'वो प्रो जो सब कुछ चाहता था', 'যে প্রো সব কিছু চাইত', 'सगळं मागणारा प्रो', 'అన్నీ కోరిన ప్రో', 'எல்லாம் கேட்ட ப்ரோ'),
    summary: 'At the Game Zone, a "pro gamer" in Battle Royale X chat befriends the player and slowly asks for their account and a private chat.',
    objective: 'Tanvi at the Game Zone is worried about a "pro" in the game chat.',
    hook: { thread: 'kabir', text: 'bro tanvi didi at game zone said some "pro" is adding all the kids. come play the new map with me, and also check this guy out?' },
    intro: [
      { speaker: 'tanvi', text: 'Hi! Machine 4 is free. Listen, before you start... three kids this week came to me crying. Lost accounts. Same "pro player" every time.' },
      { speaker: 'kabir', text: 'He has the golden skin and a 98% win rate! Everyone wants to be in his squad.' },
      { speaker: 'tanvi', text: 'Play. Just keep an eye on the chat. If he messages you, I\'ll be right here at the counter.' },
      { speaker: 'player', text: '(Match one. We win. A message pops up from someone with a golden skin.)' },
    ],
    stages: [{
      engine: 'chat', prompt: 'Battle Royale X, squad chat. A player with a golden skin and a crown badge messages you.',
      contact: { name: 'xX_ProSniper_Xx 👑', status: 'Level 99 · online', color: '#b8860b' }, skill: 'social_engineering', difficulty: 2, start: 'a',
      nodes: {
        a: { from: 'them', text: 'yo that last shot was INSANE 🔥 ur a natural. wanna join my pro squad? we do tournaments, real prizes',
          options: [
            { text: 'Thanks! I\'ll play in public lobbies with my friends for now.', next: 'b', quality: 1, feedback: 'Friendly but careful. You don\'t owe a stranger a squad spot.' },
            { text: 'YES!! Add me!', next: 'b', quality: 0.5, feedback: 'Excitement is normal. Just keep your guard up from here.' },
          ] },
        b: { from: 'them', text: 'cool cool. btw u can rank up way faster if i play on ur account 1 night. i\'ll get u to Diamond. just send ur login 😎',
          options: [
            { text: 'No. Nobody plays on my account.', next: 'c', quality: 1, feedback: 'Your login is yours alone. "I\'ll rank you up" is how accounts get stolen.' },
            { text: 'Ok here\'s my username... and password', next: 'stolen', quality: 0, feedback: 'He changes the password in seconds. The account is gone.' },
            { text: 'Ask Tanvi what she thinks.', next: 'tanvi', quality: 0.9, feedback: 'Checking with an adult is always a good move.' },
          ] },
        stolen: { from: 'narrator', text: 'Thirty seconds later: "Your password was changed." Your skins, your rank, everything, gone. Your stomach flips.',
          options: [
            { text: 'Walk to Tanvi\'s counter and tell her straight away.', next: 'recover', quality: 0.6, feedback: 'Telling fast is the best recovery. Shame wastes time.' },
          ] },
        recover: { from: 'other', name: 'Tanvi', text: 'Okay, breathe. We report it to the game\'s support right now, use "account recovery" with your email, and tell your parents tonight. Happens to adults too.', next: 'c' },
        tanvi: { from: 'other', name: 'Tanvi', text: '(leaning over) "Send your login"? That\'s him. That\'s exactly what he said to the other three kids. Don\'t send anything.', next: 'c' },
        c: { from: 'them', text: 'chill bro lol. ok forget it. let\'s talk on Chatsy instead, this game chat is so laggy. what\'s ur number? how old r u btw',
          options: [
            { text: 'No. I don\'t move to private chats with people I don\'t know.', next: 'd', quality: 1, feedback: 'Moving you to a private app, away from the game\'s safety tools, is a big red flag.' },
            { text: 'I\'m 12. Here\'s my number.', next: 'd2', quality: 0, feedback: 'Age plus number tells a stranger exactly who you are and how to reach you alone.' },
          ] },
        d2: { from: 'them', text: 'nice 😊 ur mature for 12. don\'t tell ur parents abt our squad ok? they won\'t get gaming',
          options: [
            { text: 'Show Tanvi and block him. "Don\'t tell your parents" means tell your parents.', next: 'e', quality: 0.7, feedback: 'You spotted the biggest alarm of all and acted. Change your number settings and tell Maa.' },
          ] },
        d: { from: 'them', text: 'wow ok. ur no fun. ur friends r more chill, they all gave me their logins 🙄',
          options: [
            { text: 'Screenshot the chat, block and report him in the game, and show Tanvi.', next: 'e', quality: 1, feedback: 'Save, block, report, tell. And "your friends did it" is pressure, not proof.' },
            { text: 'Ok fine, I don\'t want to be the only one. Send login.', next: 'stolen', quality: 0, feedback: '"Everyone did it" is a trick. Even if they did, it went badly for them.' },
          ] },
        e: { from: 'narrator', text: 'Tanvi takes the screenshots and reports the account from the Game Zone\'s official page too. By evening, xX_ProSniper_Xx is banned.', end: true },
      },
    }],
    outro: [
      { speaker: 'tanvi', text: 'Banned! And two of the kids got their accounts back through support. Your screenshots helped.' },
      { speaker: 'kabir', text: 'He said I was a natural too. I\'m less of a natural now. Emotionally.' },
      { speaker: 'tanvi', text: 'You\'re both good players. Real pros never need your password. Free game on machine 4, on me.' },
    ],
    takeaways: [
      'Nobody needs your login to "help" you. Not friends, not pros.',
      'Moving you to a private chat and asking your age are warning signs.',
      '"Don\'t tell your parents" means: tell your parents.',
    ],
    journal: 'A Level 99 player called me a natural and then asked for my password. Tanvi got him banned, and Kabir got a free game, which he says makes up for his feelings.',
  },

  // ------------------------------------------------------------------ q15
  {
    id: 'q15', unlockAfter: 's16', skill: 'privacy', npc: 'gurpreet', location: 'playground',
    title: t('The Map That Ran Home', 'वो नक्शा जो घर तक दौड़ा', 'যে ম্যাপ বাড়ি পর্যন্ত দৌড়েছিল', 'घरापर्यंत धावलेला नकाशा', 'ఇంటి దాకా పరుగెత్తిన మ్యాప్', 'வீடு வரை ஓடிய வரைபடம்'),
    summary: 'Coach Gurpreet\'s running club uses a fitness app that shares every runner\'s route, start point and name with everyone. Fix it, then put the phones down and run.',
    objective: 'Coach Gurpreet is shouting for you on the playground. Bring your phone.',
    hook: { thread: 'class7b', text: 'Coach Gurpreet: RUNNING CLUB 6:30 AM tomorrow. Bring your phone ONE LAST TIME. Then never again on my track. 😤🏃' },
    intro: [
      { speaker: 'gurpreet', text: 'Oye! Come here. Look at this. My running app\'s "community map".' },
      { speaker: 'gurpreet', text: 'Fifteen of my students. Every route starts at their front door. I can see which gali, which house, what time every morning. So can anyone in the world.' },
      { speaker: 'ananya', text: 'Mine shows my full name and "Age 12" and my school. And I run alone at 6 AM.' },
      { speaker: 'gurpreet', text: 'Exactly what I\'m worried about. Fix the settings, all of you. Then we run, and the phones sit on that bench.' },
    ],
    stages: [{
      engine: 'toggles', prompt: 'Coach Gurpreet hands you his phone: "Show me the safe settings. Then everyone copies you."',
      app: { name: 'RunMate', icon: '🏃', accent: '#f4511e' },
      settings: [
        { id: 'map', label: 'Who can see your runs', desc: 'Routes, times and maps.', options: ['Only me', 'Followers I approve', 'Everyone'], safe: [0, 1], initial: 2, why: 'A public route map shows where you live and when you\'re alone.', skill: 'privacy' },
        { id: 'zone', label: 'Hide start and end of runs', desc: 'Hides the area around chosen addresses.', options: ['On, 500 m around home', 'Off'], safe: [0], initial: 1, why: 'Hides your front door, even from people you allow.', skill: 'privacy' },
        { id: 'name', label: 'Display name', desc: 'Shown on leaderboards.', options: ['Nickname', 'Full name + school'], safe: [0], initial: 1, why: 'A nickname lets you race without telling strangers who you are.', skill: 'privacy' },
        { id: 'age', label: 'Show age on profile', desc: '', options: ['Hidden', 'Visible'], safe: [0], initial: 1, why: 'Your age helps strangers target you. It\'s nobody\'s business.', skill: 'privacy' },
        { id: 'autoshare', label: 'Auto-post every run to Reelz', desc: 'Posts the map as soon as you stop.', options: ['Off', 'On'], safe: [0], initial: 1, why: 'Live posting tells people where you are right now.', skill: 'footprint' },
        { id: 'contacts', label: 'Find friends from contacts', desc: 'Uploads your phone contacts.', options: ['Off', 'On'], safe: [0], initial: 1, why: 'Your contacts\' numbers aren\'t yours to share.', skill: 'privacy' },
      ],
    }],
    outro: [
      { speaker: 'gurpreet', text: 'Shabaash! Now: phones on the bench. Four laps. No tracking, no leaderboard. Just lungs.' },
      { speaker: 'ananya', text: '(after lap four, flat on the grass) I forgot to check my time. I don\'t even care. I feel amazing.' },
      { speaker: 'gurpreet', text: 'That\'s the best app. It\'s called "outside". Same time tomorrow.' },
    ],
    takeaways: [
      'Fitness maps can show where you live and when you\'re alone.',
      'Hide start and end points; use a nickname; keep runs to approved people.',
      'Some of the best things are screen-free.',
    ],
    journal: 'Coach could see everyone\'s front door on his running app. We fixed it, then ran four laps with no phones, and Ananya lay on the grass laughing.',
  },

  // ------------------------------------------------------------------ q16
  {
    id: 'q16', unlockAfter: 's17', skill: 'wellbeing', npc: 'lakshmi', location: 'teachers_room',
    title: t('The Worry Chat', 'चिंता वाली चैट', 'দুশ্চিন্তার চ্যাট', 'काळजीची चॅट', 'ఆందోళన చాట్', 'கவலை அரட்டை'),
    summary: 'Ananya is spiralling: exams, a party photo she wasn\'t in, no sleep. Ms. Lakshmi asks the player to sit with her while she types it out.',
    objective: 'Ms. Lakshmi asked you to come to the teachers\' room. It\'s about Ananya.',
    hook: { thread: 'ananya', text: 'are you free? I\'m in the teachers\' room with Ms. Lakshmi. I can\'t stop crying and I don\'t even know why. can you come' },
    intro: [
      { speaker: 'lakshmi', text: 'Thank you for coming. Ananya asked for you. She finds it easier to type than to talk today, and that\'s completely fine.' },
      { speaker: 'ananya', text: 'Sorry. This is so stupid. I\'m fine.' },
      { speaker: 'lakshmi', text: 'It isn\'t stupid. I\'ll be right here, at my desk, making very loud tea. You two talk. Call me whenever you want.' },
      { speaker: 'player', text: '(Ananya picks up her phone, and mine buzzes.)' },
    ],
    stages: [{
      engine: 'chat', prompt: 'Ananya, one chair away, typing. Ms. Lakshmi is at her desk across the room.',
      contact: { name: 'Ananya', status: 'one chair away, typing...', color: '#6a1b9a' }, skill: 'wellbeing', difficulty: 2, start: 'a',
      nodes: {
        a: { from: 'them', text: 'everyone was at Kinjal\'s birthday on Sunday. there are 40 photos. I was studying. nobody even asked if I was coming',
          options: [
            { text: 'That sounds really lonely. I\'d feel left out too.', next: 'b', quality: 1, feedback: 'You named the feeling without fixing it. That\'s what listening sounds like.' },
            { text: 'It\'s just photos, don\'t worry about it.', next: 'b2', quality: 0.2, feedback: 'Meant kindly, but it tells her the feeling is silly.' },
            { text: 'I wasn\'t invited either! Let\'s be angry together.', next: 'b', quality: 0.5, feedback: 'Relatable, but now the chat is about you.' },
          ] },
        b2: { from: 'them', text: 'see this is why I don\'t tell people things.',
          options: [
            { text: 'Sorry. That came out wrong. Tell me more?', next: 'b', quality: 0.7, feedback: 'Quick repair. She keeps typing.' },
          ] },
        b: { from: 'them', text: 'and it\'s not just that. I check Reelz every 5 mins to see what I\'m missing. then I study till 2. then I can\'t sleep. then the test goes bad. and everyone else looks so happy',
          options: [
            { text: 'Photos only show the best 3 seconds of a day. Nobody posts "studying till 2 and sad".', next: 'c', quality: 1, feedback: 'Comparing your whole day to everyone\'s highlight reel is never fair.' },
            { text: 'Just delete Reelz forever.', next: 'c2', quality: 0.4, feedback: 'Could help, but big all-or-nothing rules are hard to keep.' },
          ] },
        c2: { from: 'them', text: 'I can\'t. then I really will miss everything.',
          options: [
            { text: 'Okay. Not forever. What about an app timer, and no Reelz after 9?', next: 'c', quality: 0.8, feedback: 'Small, doable changes stick better.' },
          ] },
        c: { from: 'them', text: 'maybe. but my chest feels tight all the time. is that normal? should I just handle it myself, everyone has exams',
          options: [
            { text: 'Tight chest all the time is a sign to get help, not to push harder. Ms. Lakshmi is right there. Want me to call her over?', next: 'd', quality: 1, feedback: 'Knowing when to bring in an adult is the most important part.' },
            { text: 'Yes, everyone feels like that, just push through.', next: 'd2', quality: 0.1, feedback: 'Stress that doesn\'t go away isn\'t something to handle alone.' },
          ] },
        d2: { from: 'narrator', text: 'Ananya nods and goes quiet. Her hands are shaking a bit. Ms. Lakshmi looks over from her desk.',
          options: [
            { text: 'Wave Ms. Lakshmi over: "Ma\'am, can you sit with us?"', next: 'd', quality: 0.6, feedback: 'Good. It\'s never too late to ask.' },
          ] },
        d: { from: 'other', name: 'Ms. Lakshmi', text: '(pulling up a chair) Ananya, thank you for telling us. Missing out, comparing, no sleep: they feed each other. Shall we make a small plan? Sleep first. Then we talk to your parents about the pressure, together.', next: 'e' },
        e: { from: 'them', text: 'ok. and can we go for dabeli after. like, all of us. no photos.', end: true },
      },
    }],
    outro: [
      { speaker: 'lakshmi', text: 'You did something brave by listening, and Ananya did something braver by asking. Come to me any time, both of you. Or the crew. Or a helpline like 1098, at any hour.' },
      { speaker: 'ananya', text: 'Lights off by 10:30. No Reelz after 9. And I\'m telling Kinjal I felt left out. Calmly.' },
      { speaker: 'kabir', text: '(appearing from nowhere) Someone said dabeli?' },
    ],
    takeaways: [
      'Fear of missing out grows when we compare our worst moments to others\' best posts.',
      'Listen first. Name the feeling. Don\'t rush to fix it.',
      'When worry won\'t go away, ask a trusted adult. Childline is 1098.',
    ],
    journal: 'Ananya always seems so sure of everything, but today she was scared. I just listened, and then we asked Ms. Lakshmi in. We had dabeli after. No photos.',
  },

  // ------------------------------------------------------------------ q17
  {
    id: 'q17', unlockAfter: 's19', skill: 'fraud', npc: 'didi', location: 'didi_room',
    title: t('Like, Earn, Lose', 'लाइक करो, कमाओ, गँवाओ', 'লাইক করো, আয় করো, হারাও', 'लाइक करा, कमवा, गमवा', 'లైక్ చెయ్, సంపాదించు, పోగొట్టుకో', 'லைக் செய், சம்பாதி, இழ'),
    summary: 'Didi has joined a "work from home: like videos, earn ₹5,000 a day" group. She has already earned ₹150, and now the group wants a ₹3,000 "merchant task" deposit.',
    objective: 'Didi is weirdly excited in her room. Find out why.',
    hook: { thread: 'didi', text: 'come to my room. I\'m literally getting PAID to like videos 🤑 ₹150 already!! I\'m going to buy my own ring light' },
    intro: [
      { speaker: 'didi', text: 'Look! Like three videos, screenshot, send. ₹50 each. Real money, in my UPI! HR Neha is so sweet.' },
      { speaker: 'player', text: 'Who\'s HR Neha?' },
      { speaker: 'didi', text: 'The task manager. Now there\'s a "merchant task": I deposit ₹3,000, do 10 tasks, and get back ₹4,800. I\'m in the VIP group now. Everyone there is earning.' },
      { speaker: 'didi', text: 'Don\'t look at me like that. You and your Cyber Prahari face. Just read the chat.' },
    ],
    stages: [{
      engine: 'chat', prompt: 'Didi shoves her phone at you. The "VIP Task Group" is scrolling fast.',
      contact: { name: 'Didi', status: 'next to you, already opening her UPI app', color: '#7e57c2' }, skill: 'fraud', difficulty: 2, start: 'a',
      nodes: {
        a: { from: 'them', text: 'see? 47 people posting payment screenshots. ₹4,800, ₹9,600... I just need ₹3,000. I\'ll use my board-exam fees envelope and put it back tomorrow',
          options: [
            { text: 'Didi, wait. Why would a job need YOU to pay THEM?', next: 'b', quality: 1, feedback: 'The simplest question breaks the spell: real jobs pay you, they never charge you.' },
            { text: 'Wow, can I join too?', next: 'join', quality: 0, feedback: 'The ₹150 was bait. The deposit is where the money vanishes.' },
            { text: 'You\'re so dumb, it\'s obviously a scam.', next: 'mad', quality: 0.1, feedback: 'True, but now Didi wants to prove you wrong.' },
          ] },
        mad: { from: 'them', text: 'dumb?? I\'m in class 12, you\'re in 7. get out of my room.',
          options: [
            { text: 'Sorry, Didi. You\'re not dumb. These groups are built to fool smart people. Can I show you one thing?', next: 'b', quality: 0.6, feedback: 'A sincere sorry gets you back in the room.' },
          ] },
        join: { from: 'narrator', text: 'Didi pays ₹3,000. The screen says "Task 7 frozen: pay ₹6,000 to unlock your ₹4,800". Didi goes pale.',
          options: [
            { text: 'Stop paying. Screenshot everything. Call 1930 now, and tell Maa.', next: 'e', quality: 0.6, feedback: 'Stopping and reporting fast is the best rescue.' },
          ] },
        b: { from: 'them', text: 'it\'s a "deposit". everyone pays it. look at all these happy screenshots',
          options: [
            { text: 'Anyone can fake a screenshot. And 47 "people" could be 3 scammers with many phones.', next: 'c', quality: 1, feedback: 'Social proof in a group you can\'t check proves nothing.' },
            { text: 'Ask HR Neha for her company\'s registered office address and a video call.', next: 'c2', quality: 0.6, feedback: 'A useful test, but they\'re practised at excuses.' },
          ] },
        c2: { from: 'them', text: 'she says "company policy, no calls, we are a remote international firm" 🙄 ok that\'s a bit weird',
          options: [
            { text: 'A firm with no address, no calls, and a deposit. That\'s not a job, Didi.', next: 'c', quality: 0.8, feedback: 'Put the clues together for her.' },
          ] },
        c: { from: 'them', text: 'but I got ₹150. that was REAL money.',
          options: [
            { text: 'That ₹150 was bait so you\'d trust them with ₹3,000. Then they\'ll ask for ₹6,000 to "unlock" it. Nilesh had the same with HeeraCoin.', next: 'd', quality: 1, feedback: 'Small payouts first, bigger deposits later: the task-scam pattern.' },
            { text: 'Maybe it\'s real then. Pay only half?', next: 'join', quality: 0, feedback: 'Half a trap is still a trap.' },
          ] },
        d: { from: 'them', text: '...my exam fees. I almost. okay. what do I do now. they have my UPI and my number',
          options: [
            { text: 'Leave the group, block HR Neha, report the group, and tell Maa. Your UPI ID alone can\'t take money; never share a PIN or OTP.', next: 'e', quality: 1, feedback: 'Clean exit, and the right adult in the loop.' },
            { text: 'Just leave quietly and never tell Maa.', next: 'e', quality: 0.4, feedback: 'Leaving is good, but Maa works at a bank and can help check your account.' },
          ] },
        e: { from: 'narrator', text: 'Maa listens without one word of scolding, checks Didi\'s UPI history, and reports the group number on cybercrime.gov.in. Then she makes Didi a cup of chai.', end: true },
      },
    }],
    outro: [
      { speaker: 'maa', text: 'Easy money that comes from a stranger is the most expensive money in the world.' },
      { speaker: 'didi', text: 'I was going to use my exam fees. My EXAM fees. ...Thank you, bacha. Don\'t tell anyone I said thank you. Again.' },
      { speaker: 'didi', text: 'Ring light can wait. I\'ll save for it the boring way.' },
    ],
    takeaways: [
      'Real jobs pay you. They never ask you to pay a deposit.',
      'A small first payout is bait for a bigger loss.',
      'Screenshots in a group are easy to fake. Check outside the group.',
    ],
    journal: 'Didi got ₹150 for liking videos and nearly lost her exam fees. Maa didn\'t scold her at all, just made chai. Didi thanked me twice in one week.',
  },

  // ------------------------------------------------------------------ q18
  {
    id: 'q18', unlockAfter: 's20', skill: 'fraud', npc: 'nilesh', location: 'papa_workshop',
    title: t('The Recovery Agent', 'रिकवरी एजेंट', 'রিকভারি এজেন্ট', 'रिकव्हरी एजंट', 'రికవరీ ఏజెంట్', 'ரிகவரி ஏஜென்ட்'),
    summary: 'Nilesh lost his savings to HeeraCoin. Now a "recovery agent" promises to get it all back, for a fee. The player helps him see the second scam and find the real help.',
    objective: 'Nilesh at Papa\'s workshop has "good news". Go and check.',
    hook: { thread: 'papa', text: 'Beta, Nilesh is very excited today, some agent will get his HeeraCoin money back. Can you come to the workshop? I don\'t understand these online things.' },
    intro: [
      { speaker: 'nilesh', text: 'Beta! Good news! A man called. "Cyber Fund Recovery Department". He knows exactly how much I lost: ₹85,000. He can get it all back!' },
      { speaker: 'player', text: 'How did he know the amount?' },
      { speaker: 'nilesh', text: 'He said the government has a list. I only need to pay ₹15,000 "processing fee". Today. Small money to get big money back, na?' },
      { speaker: 'papa', text: 'Nilesh has been crying in the back room for two days. Let him have some hope.' },
      { speaker: 'nilesh', text: '(quietly) I was so foolish with HeeraCoin. My wife doesn\'t even know yet.' },
    ],
    stages: [{
      engine: 'dilemma', prompt: 'Papa\'s workshop. The polishing wheels hum. Nilesh\'s phone rings again: "Recovery Officer".',
      steps: [
        {
          id: 'q18a', scene: 'Nilesh puts his head in his hands: "I was so foolish."', speaker: 'nilesh',
          question: 'What do you say first?',
          options: [
            { text: '"You weren\'t foolish, Nilesh Kaka. You were tricked by professionals. It happens to bank officers and doctors too."', quality: 1, feedback: 'Shame keeps victims silent, and silence helps scammers. You lifted it.' },
            { text: '"Yes, you should have known better."', quality: 0, feedback: 'Blame makes people hide their losses, and that makes them easier targets for the next scam.' },
            { text: 'Say nothing and look at his phone.', quality: 0.4, feedback: 'Helping is good, but he needs a kind word first.' },
          ],
          skill: 'fraud', difficulty: 1,
        },
        {
          id: 'q18b', scene: 'The "Recovery Officer" on speaker: "Sir, pay ₹15,000 processing fee in 1 hour or your file will be closed."', speaker: 'Recovery Officer (phone)',
          question: 'Is this real recovery?',
          options: [
            { text: 'No. Real police and banks never charge a fee to return stolen money. He knows the amount because he\'s part of the same gang.', quality: 1, feedback: 'Recovery scams target people who just lost money. Often it\'s the same criminals.' },
            { text: 'Maybe. He knew the exact amount.', quality: 0.2, feedback: 'Knowing your loss isn\'t proof of help. It\'s proof he has the scammer\'s records.' },
            { text: 'Pay half to test if he\'s real.', quality: 0, feedback: 'There\'s no safe "test payment". It\'s just more loss.' },
          ],
          skill: 'fraud', difficulty: 2,
        },
        {
          id: 'q18c', scene: 'The officer: "Sir, also install SupportDesk app so I can do the transfer from your phone. Don\'t tell family, it slows the process."', speaker: 'Recovery Officer (phone)',
          question: 'What do you tell Nilesh?',
          options: [
            { text: '"Hang up. A screen-sharing app lets him see your bank. And \'don\'t tell family\' is the alarm bell."', quality: 1, feedback: 'Exactly. Remote-access apps plus secrecy is how accounts get emptied.' },
            { text: '"Install it but don\'t open your bank app."', quality: 0.2, feedback: 'He\'d see everything on the screen, including OTPs.' },
          ],
          skill: 'malware', difficulty: 2,
        },
        {
          id: 'q18d', scene: 'Nilesh hangs up. "Then where do I go? I want my money back, properly."', speaker: 'nilesh',
          question: 'What actually helps?',
          options: [
            { text: 'Report on 1930 and cybercrime.gov.in with every HeeraCoin screenshot and payment ID, tell his bank, and tell his wife tonight. Papa goes with him.', quality: 1, feedback: 'The real path. No fee. And no one should carry this alone.' },
            { text: 'Find another recovery company online with better reviews.', quality: 0.1, feedback: 'Recovery "companies" that charge fees are almost always more scammers.' },
            { text: 'Give up and keep it a secret.', quality: 0.2, feedback: 'Reporting can help freeze money and catch the gang. And family support matters.' },
          ],
          skill: 'fraud', difficulty: 1,
        },
      ],
    }],
    outro: [
      { speaker: 'nilesh', text: 'Two scams in one month. And the second one wore a "help" costume.' },
      { speaker: 'papa', text: 'Tomorrow morning, Cyber Cell, both of us. And tonight you tell bhabhi. I\'ll come with you if you want.' },
      { speaker: 'papa', text: '(to you, quieter) ...HeeraCoin. Hm. Sameer sir keeps calling me too. Let me think about it.' },
    ],
    takeaways: [
      'After a scam, watch for "recovery" scams. Real help never charges a fee.',
      'Never install screen-sharing apps for a caller.',
      'Victims aren\'t foolish. Report on 1930 and tell family.',
    ],
    journal: 'Nilesh Kaka almost lost money twice, the second time to someone pretending to help. He isn\'t foolish. He\'s kind, and they used that. Papa still talks about HeeraCoin. I\'m worried.',
  },
];
