// Act 1 of the story (see docs/story.md): "New phone, new city", days 1 to 4.
// Beats flow into each other; never call them chapters in player-facing text.
import type { Chapter } from './types';

const t = (en: string, hi: string, bn: string, mr: string, te: string, ta: string) => ({ en, hi, bn, mr, te, ta });

export const ACT1: Chapter[] = [
  // ------------------------------------------------------------------ s01
  {
    id: 's01', number: 1, act: 1, skill: 'privacy', npc: 'papa', location: 'living',
    title: t('The Birthday Phone', 'जन्मदिन का फ़ोन', 'জন্মদিনের ফোন', 'वाढदिवसाचा फोन', 'పుట్టినరోజు ఫోన్', 'பிறந்தநாள் போன்'),
    summary: "Birthday morning. Papa hands over his old phone, wrapped in yesterday's newspaper, and the whole family sets it up together on the sofa.",
    objective: 'Birthday breakfast! Everyone is waiting in the living room.',
    intro: [
      { speaker: 'maa', text: "Happy birthday, beta! Twelve! Sit, sit. First thepla, then everything else. Extra ghee today. Birthday rules." },
      { speaker: 'didi', text: "Twelve years old and still eats thepla like a baby goat. Happy birthday, chhotu. My gift is not telling Maa who finished the chocolate." },
      { speaker: 'dadaji', text: "Come here. See this watch? Thirty-five years it kept the trains of Palanpur Junction honest. It says 8:12. That is the exact minute you were born. I checked. Twice." },
      { speaker: 'papa', text: "And from me... careful, careful! Wrapped in yesterday's Banas Samachar. Best gift paper in Gujarat." },
      { speaker: 'player', text: "Papa... this is YOUR phone!" },
      { speaker: 'papa', text: "WAS my phone. The workshop clients wanted me on a new one. Battery like a camel, camera not bad. It's yours now." },
      { speaker: 'maa', text: "But we set it up together, properly. And one family rule from today: at night it sleeps in the basket in the living room. Not under your pillow." },
      { speaker: 'dadaji', text: "Like an engine in the yard. Even engines rest, beta. Chalo, switch it on!" },
    ],
    stages: [
      {
        engine: 'toggles',
        prompt: "Papa's old phone wakes up: “Welcome! Let's get you set up.” Four heads crowd around the screen on the sofa. Choose each setting together.",
        app: { name: 'Phone setup', icon: '📱', accent: '#2f6f8f' },
        settings: [
          { id: 'lock', label: 'Screen lock', desc: 'What stops anyone who picks up the phone', options: ['None', 'Swipe to open', 'PIN: your birthday', '6-digit PIN only you know'], safe: [3], initial: 0, why: "Didi guessed Papa's old PIN (1234) in one try. A birthday is the second thing anyone tries. A PIN only you know keeps your photos and chats yours.", skill: 'privacy' },
          { id: 'preview', label: 'Message previews on lock screen', desc: 'Show full messages before unlocking', options: ['Show full message', 'Hide content until unlocked'], safe: [1], initial: 0, why: 'Codes, OTPs and private chats pop up on a locked screen for anyone at the table to read.', skill: 'privacy' },
          { id: 'find', label: 'Find my phone', desc: 'Locate, ring or lock the phone if it is lost', options: ['Off', 'On'], safe: [1], initial: 0, why: 'If the phone falls out of your bag in an auto, Maa can ring it or lock it from her phone.', skill: 'privacy' },
          { id: 'loc', label: 'Location for apps', desc: 'Which apps can know where you are', options: ['Always, for every app', 'Only while using, and only for maps', 'Off'], safe: [1, 2], initial: 0, why: 'A game or a photo app does not need to know where you sleep. Maps can ask when they need it.', skill: 'privacy' },
          { id: 'perm', label: 'Camera and microphone for new apps', desc: 'When a new app wants them', options: ['Allow automatically', 'Ask me every time'], safe: [1], initial: 0, why: 'Asking each time lets you say no to a torch app that wants your microphone.', skill: 'privacy' },
          { id: 'unknown', label: 'Install apps from unknown sources', desc: 'Apps from links and forwards, outside the app store', options: ['Allowed', 'Blocked'], safe: [1], initial: 0, why: 'Fake apps travel as files on WhatsApp. Blocking unknown sources shuts that door.', skill: 'malware' },
          { id: 'bed', label: 'Bedtime mode', desc: 'Grey screen and silence at night', options: ['Off', '10 PM to 6:30 AM'], safe: [1], initial: 0, why: "Maa's basket rule, with backup. The phone goes quiet so you can sleep.", skill: 'wellbeing' },
        ],
      },
    ],
    outro: [
      { speaker: 'papa', text: "Done! Honestly, it is safer now than when I had it. My PIN was 1234." },
      { speaker: 'maa', text: "Rajesh! You handle diamonds all day with a 1234 phone?" },
      { speaker: 'didi', text: "Ooh, it buzzed. “Kabir added you to Class 7 B 📚.” Forty-two unread already. Welcome to your new life, chhotu." },
      { speaker: 'maa', text: "Forty-two can wait. Tiffin, bag, shoes! First day in 7 B and you will NOT be late." },
    ],
    takeaways: [
      'A screen lock only works if nobody can guess it: not 1234, not your birthday.',
      'Apps get your location, camera and mic only when they really need them.',
      'Family rule: the phone sleeps in the living room, not in your bed.',
    ],
    journal: "I'm twelve! Papa gave me his old phone wrapped in Banas Samachar, and the whole family set it up with me on the sofa. Dadaji's watch said 8:12, and my phone now sleeps in the basket like an engine in the yard.",
  },

  // ------------------------------------------------------------------ s02
  {
    id: 's02', number: 2, act: 1, skill: 'footprint', npc: 'divyesh', location: 'class_7b',
    title: t('Meet the Crew', 'क्रू से मुलाक़ात', 'ক্রুর সাথে আলাপ', 'क्रूची ओळख', 'క్రూని కలవండి', 'குழுவைச் சந்திப்போம்'),
    summary: 'First day in 7 B. Divyesh Sir announces the Digital Yuva Utsav, a district video contest. Four classmates grab the player, and a crew is born: Palanpur Diaries.',
    objective: 'Get to Class 7 B. Divyesh Sir has a big announcement.',
    hook: { thread: 'class7b', text: "Kabir: guys Divyesh Sir has a SURPRISE today. he smiled in the corridor. HE SMILED. 😱 come fast" },
    intro: [
      { speaker: 'divyesh', text: "Settle, settle. Kabir, the bench is for sitting. Big news: the district is holding the Digital Yuva Utsav. Teams make a video series, “Show us your Palanpur”. The best one plays on the giant screen at the Uttarayan kite festival." },
      { speaker: 'kabir', text: "GIANT screen? Bro. BRO. My face, ten feet tall, at Uttarayan. Mummy will finally be proud." },
      { speaker: 'zoya', text: "Your face ten feet tall is a horror film, Kabir. I'm doing camera. Look, look, I'm framing you already." },
      { speaker: 'ananya', text: "I've made a shoot timetable. Colour-coded. We need a scriptwriter, so... me. And a name. And a profile. By Friday." },
      { speaker: 'rohan', text: "...I made a logo. If you want. The little kite is the dot on the “i”." },
      { speaker: 'zoya', text: "Rohan, that's gorgeous. Okay, five of us. You too, new phone. You'll host. We're Palanpur Diaries!" },
      { speaker: 'divyesh', text: "Good team. One condition from your class teacher: before you post anything, show me the channel profile. Ananya, hand over your draft." },
    ],
    stages: [
      {
        engine: 'classify',
        prompt: "Ananya passes you her notebook: the channel profile draft, with everyone's “ideas” scribbled in. Divyesh Sir waits. What goes on a public profile, and what stays off it?",
        verdicts: ['Put it on the profile', 'Keep it off'],
        items: [
          { id: 'p1', kind: 'post', from: 'Channel bio (Ananya)', body: 'Palanpur Diaries 🎬 Five friends filming our city, one landmark at a time. New episode every Sunday!', answer: 0, flags: [], explain: 'Fun, true and tells viewers what to expect, without telling strangers where to find you.', skill: 'footprint', difficulty: 1 },
          { id: 'p2', kind: 'post', from: 'Profile photo idea (Zoya)', body: 'All five of us in uniform, with the [[u1|Shri Ram Vidyalaya badge clear on every pocket]] and [[u2|the school gate and its name board right behind us]].', answer: 1, flags: [{ id: 'u1', explain: 'The badge tells any stranger which school you go to.' }, { id: 'u2', explain: 'The gate shows exactly where you will be at 1:40 every afternoon.' }], explain: 'A great photo, wrong place. Use Rohan\'s logo, or a shot at Kirti Stambh in your own clothes.', skill: 'privacy', difficulty: 1 },
          { id: 'p3', kind: 'post', from: 'Contact line (Kabir)', body: 'For collabs and fan mail, WhatsApp Kabir directly: [[c1|98250 4XXXX]] 😎 [[c2|Reply guaranteed, any time!]]', answer: 1, flags: [{ id: 'c1', explain: 'A personal phone number on a public page reaches anyone, including scammers.' }, { id: 'c2', explain: 'Promising to answer anyone at any time invites strangers into your DMs.' }], explain: 'Kabir\'s mother would get calls from strangers by evening. Business questions can go to a teacher-checked email instead.', skill: 'privacy', difficulty: 1 },
          { id: 'p4', kind: 'post', from: 'Location line (Ananya)', body: 'Based in: Palanpur, Gujarat 🇮🇳', answer: 0, flags: [], explain: 'The city is fine. It\'s the whole point of the channel. Streets, schools and homes are not.', skill: 'footprint', difficulty: 2 },
          { id: 'p5', kind: 'post', from: 'Meet the crew (Kabir\'s version)', body: 'Meet us! [[n1|Kabir Mehta, Zoya Shaikh, Ananya Joshi, Rohan Desai]] of [[n2|Class 7 B]]. [[n3|We take bus no. 4 home and get down at the Kirti Stambh stop at 1:52.]]', answer: 1, flags: [{ id: 'n1', explain: 'Full names make every one of you easy to search for.' }, { id: 'n2', explain: 'Class and section narrow it down to one room.' }, { id: 'n3', explain: 'A daily route and time tells a stranger exactly where to wait.' }], explain: 'First names and roles are enough: “Zoya on camera, Kabir on jokes”. Never your route.', skill: 'privacy', difficulty: 2 },
          { id: 'p6', kind: 'post', from: 'Birthday post (Kabir)', body: 'And our host turns 12 TODAY! 🎂 [[b1|Born 8:12 AM, 1 January]], lives [[b2|near the Heera Bazaar post box, blue gate]]!', answer: 1, flags: [{ id: 'b1', explain: 'A full birth date is a favourite “security question” and password guess.' }, { id: 'b2', explain: 'That is basically a home address.' }], explain: 'Sweet of Kabir, but a birthday wish belongs in the crew group, not on a public page.', skill: 'footprint', difficulty: 2 },
          { id: 'p7', kind: 'post', from: 'Channel logo (Rohan)', body: 'Rohan\'s hand-drawn logo: “Palanpur Diaries”, with a tiny kite flying where the dot on the “i” should be.', answer: 0, flags: [], explain: 'A logo says who you are as a team without giving away a single face or address. Perfect profile picture.', skill: 'footprint', difficulty: 1 },
        ],
      },
    ],
    outro: [
      { speaker: 'divyesh', text: "Public enough to be found, private enough to be safe. Approved. Kabir, your phone number stays in your pocket." },
      { speaker: 'kabir', text: "Fine, fine. But I'm still the face of the channel. Dabeli at Raju's to celebrate? I'm buying. Ananya's paying." },
      { speaker: 'ananya', text: "I am NOT paying. Also, who makes the actual account? It needs a password. A good one." },
      { speaker: 'divyesh', text: "Vishal Sir. Computer lab, first period tomorrow. He loves this sort of thing far too much." },
    ],
    takeaways: [
      'A public profile can show what you do, not where you are.',
      'Full names, school, route, phone number and birthday stay off it.',
      'A logo or an art shot makes a great profile picture.',
    ],
    journal: "I'm in a crew now! Zoya on camera, Kabir on jokes, Ananya on script, Rohan on editing, and me hosting. Rohan's logo has a tiny kite for the dot on the “i” and it's the best thing I've ever seen.",
  },

  // ------------------------------------------------------------------ s03
  {
    id: 's03', number: 3, act: 1, skill: 'passwords', npc: 'meera', location: 'computer_lab',
    title: t('One Key for the Channel', 'चैनल की एक चाबी', 'চ্যানেলের একটাই চাবি', 'चॅनलची एकच किल्ली', 'ఛానెల్‌కు ఒకే తాళం', 'சேனலுக்கு ஒரே சாவி'),
    summary: 'Vishal Sir helps the crew create the Palanpur Diaries account on Reelz. Everyone has a password idea, and all of them are terrible.',
    objective: 'Computer lab, first period. Vishal Sir is making the channel account with you.',
    hook: { thread: 'crew', text: "Ananya: COMPUTER LAB. FIRST PERIOD. Vishal Sir said bring the logo. Kabir do NOT bring dabeli into the lab again" },
    intro: [
      { speaker: 'meera', text: "Ah, the famous Palanpur Diaries! Sit. Rohan, logo on the pen drive? Good. Now, the most important box on this screen." },
      { speaker: 'kabir', text: "Password: kabir123. Easy to remember, sir. Done." },
      { speaker: 'zoya', text: "No! PalanpurDiaries2026. It's literally our name. Nobody would guess." },
      { speaker: 'meera', text: "Zoya, it is printed on your own profile. Kabir, kabir123 is guessed by a computer before you finish saying it. In cricket terms, that's a no-ball and a free hit." },
      { speaker: 'rohan', text: "(very quietly) My old Reelz account got hacked in the Diwali holidays. I never got it back." },
      { speaker: 'meera', text: "Then you know better than anyone. A passphrase: four random words, a number, a symbol. Long beats clever. And one admin holds it. Our host, I think." },
    ],
    stages: [
      {
        engine: 'password',
        prompt: "Vishal Sir slides the keyboard to you. The whole crew leans in, so cover the screen with your hand. Make a passphrase for the channel: random words, long, nothing anyone could guess about you or the crew.",
        target: 'Palanpur Diaries channel on Reelz',
        personal: ['palanpur', 'diaries', 'kabir', 'zoya', 'ananya', 'rohan', 'kirti', 'stambh', 'dabeli', 'shriram', 'reelz', '7b', 'kite', 'uttarayan'],
        minScore: 3,
        skill: 'passwords',
      },
      {
        engine: 'toggles',
        prompt: 'Account made! Now the Reelz security page. Vishal Sir points at each switch: “Your call, admin.”',
        app: { name: 'Reelz · Security', icon: '🎬', accent: '#d84315' },
        settings: [
          { id: '2sv', label: '2-step login', desc: 'A code on the admin\'s phone at every new login', options: ['Off', 'On'], safe: [1], initial: 0, why: 'Even if someone steals the password, they still need your phone.', skill: 'passwords' },
          { id: 'alerts', label: 'Login alerts', desc: 'Tell me when someone logs in from a new device', options: ['Off', 'On'], safe: [1], initial: 0, why: 'If Rohan had had this, he would have known the moment someone else got in.', skill: 'passwords' },
          { id: 'admin', label: 'Who logs in', desc: 'How the crew shares the account', options: ['Everyone shares the password', 'One admin; the others are added as editors'], safe: [1], initial: 0, why: 'Five people with one password means five chances to leak it. Editors can upload without ever knowing it.', skill: 'passwords' },
          { id: 'recovery', label: 'Recovery email', desc: 'Where the reset link goes if you forget', options: ["Kabir's cousin's email", "A parent's email"], safe: [1], initial: 0, why: 'Recovery goes to someone you trust and see every day, not a cousin in Surat.', skill: 'passwords' },
          { id: 'dm', label: 'Who can send the channel messages', desc: 'Direct messages from viewers', options: ['Everyone', 'Only accounts we follow'], safe: [1], initial: 0, why: 'A new channel gets lots of strangers in its DMs. Start closed; open later if you need to.', skill: 'social_engineering' },
        ],
      },
    ],
    outro: [
      { speaker: 'meera', text: "Lovely. A lock only you can open, with a second lock behind it. Now: Cyber Prahari Club, Thursdays, 3:30. Detectives only. You five are in." },
      { speaker: 'kabir', text: "Detectives? Like with badges?" },
      { speaker: 'meera', text: "Paper badges. Very serious paper." },
      { speaker: 'zoya', text: "Guys! Light check: golden hour at Kirti Stambh is at 5:20 today. First shoot. Nobody be late. Kabir." },
    ],
    takeaways: [
      'A passphrase of random words beats a short “clever” password.',
      '2-step login and login alerts are the second lock.',
      'One admin holds the password; others get editor access.',
    ],
    journal: "I'm the admin of Palanpur Diaries! Vishal Sir made us a passphrase and 2-step login, and invited us to the Cyber Prahari Club. Rohan said his old account was hacked in Diwali. He went quiet after that.",
  },

  // ------------------------------------------------------------------ s04
  {
    id: 's04', number: 4, act: 1, skill: 'privacy', npc: 'zoya', location: 'kirti_stambh',
    title: t('Lights, Camera, Kirti Stambh', 'लाइट्स, कैमरा, कीर्ति स्तंभ', 'লাইট, ক্যামেরা, কীর্তি স্তম্ভ', 'लाइट्स, कॅमेरा, कीर्ती स्तंभ', 'లైట్స్, కెమెరా, కీర్తి స్తంభం', 'லைட்ஸ், கேமரா, கீர்த்தி ஸ்தம்பம்'),
    summary: "The first shoot, at golden hour around the Kirti Stambh roundabout. Strangers walk into every frame, Kabir wants to go live, and nobody has noticed the school badges.",
    objective: 'Meet Zoya at Kirti Stambh. First shoot, golden hour!',
    hook: { thread: 'zoya', text: "Zoya: I'm ALREADY HERE. The light is doing the thing. Kirti Stambh, NOW. bring Kabir if you find him (he's at Raju's, obviously)" },
    intro: [
      { speaker: 'zoya', text: "Quick, quick, the light is perfect! Stand there. No, there. Tower behind you, sky going orange. Rolling!" },
      { speaker: 'player', text: "Welcome to Palanpur Diaries! This is Kirti Stambh, right in the heart of our city, and..." },
      { speaker: 'kabir', text: "(with a dabeli in each hand) Wait, wait! Let's go LIVE. Live is where the views are, bro. Location on, everything." },
      { speaker: 'ananya', text: "That's not in the script. Also, there's a whole family eating ice cream in the shot." },
      { speaker: 'rohan', text: "I can blur things in the edit. Faces, badges. Just tell me what." },
      { speaker: 'zoya', text: "Okay, director's meeting, thirty seconds. Host decides. Go!" },
    ],
    stages: [
      {
        engine: 'dilemma',
        prompt: 'The sun is dropping fast. Make the calls before the light goes.',
        steps: [
          {
            id: 'k1', speaker: 'ananya', skill: 'privacy', difficulty: 1,
            scene: 'Behind you, a family is sharing kulfi. A little girl waves at the camera, and her mother pulls her back.',
            question: 'What do you do about the strangers in the frame?',
            options: [
              { text: 'Reframe the shot so they are out of it, and ask Rohan to blur any faces that slip in', quality: 1, feedback: 'The mother already told you her answer. Strangers didn\'t sign up for your channel.' },
              { text: 'Ask the family if it\'s okay, and leave them out if they hesitate', quality: 0.8, feedback: 'Asking is respectful. Hesitation is a no.' },
              { text: 'Keep them in. It\'s a public place, so it\'s fine', quality: 0.2, feedback: 'Being in public isn\'t the same as agreeing to be on a channel forever.' },
              { text: 'Zoom in on the kid waving. Cute gets views!', quality: 0, feedback: 'Her mother pulled her back for a reason. A child\'s face is not content.' },
            ],
          },
          {
            id: 'k2', speaker: 'kabir', skill: 'privacy', difficulty: 2,
            scene: 'Kabir has the Reelz Live button ready: “📍 LIVE at Kirti Stambh! We\'re here till 7, come say hi!”',
            question: 'Go live with the location?',
            options: [
              { text: 'No live. Post the video after we\'ve left, tagged just “Palanpur”', quality: 1, feedback: 'Post later, tag the city. Viewers get the place; nobody gets your exact time and spot.' },
              { text: 'Go live, but without the location tag or the “till 7”', quality: 0.6, feedback: 'Better, but the tower is the location. Anyone in town knows exactly where you are, right now.' },
              { text: 'Go live with everything. More people will come!', quality: 0, feedback: '“More people will come” is exactly the problem. Not all of them are fans.' },
            ],
          },
          {
            id: 'k3', speaker: 'rohan', skill: 'footprint', difficulty: 2,
            scene: 'Rohan plays back the clip. Ananya\'s school badge is sharp in every frame, and Kabir\'s bag still has the name tag Maa wrote: “KABIR M., 7 B”.',
            question: 'What do you tell Rohan?',
            options: [
              { text: 'Blur the badge and the name tag; next shoot, we wear our own clothes', quality: 1, feedback: 'Badges and name tags are tiny, and they say “school, class, name” to anyone who pauses the video.' },
              { text: 'Blur only the name tag. The badge is too small to matter', quality: 0.5, feedback: 'Phones zoom. A screenshot makes a small badge big.' },
              { text: 'Leave it. Nobody pauses videos', quality: 0.1, feedback: 'People pause everything. Especially people looking for details.' },
            ],
          },
          {
            id: 'k4', speaker: 'kabir', skill: 'privacy', difficulty: 3,
            scene: 'A balloon seller uncle has been dancing to someone\'s ringtone. Kabir is in tears laughing. When he sees the camera, the uncle waves his hand: “Arre, no video, no video please.”',
            question: 'Kabir says the clip is gold. What now?',
            options: [
              { text: 'Delete it, say sorry to uncle, and maybe buy a balloon', quality: 1, feedback: 'He said no. That\'s the whole answer. The balloon is a nice touch.' },
              { text: 'Keep it but blur his face', quality: 0.4, feedback: 'He\'d still know it\'s him, and so would everyone at the roundabout. He said no to the video, not just his face.' },
              { text: 'Keep it. He\'ll never see our channel', quality: 0, feedback: 'Palanpur is small. And even if he never sees it, he still said no.' },
            ],
          },
        ],
      },
    ],
    outro: [
      { speaker: 'zoya', text: "That's a wrap! Light's gone, but we got it. Rohan, can you cut a teaser tonight?" },
      { speaker: 'rohan', text: "Already started. Blurred everything you said. Teaser up in an hour." },
      { speaker: 'kabir', text: "(holding a pink balloon) For the record, I bought this because I wanted to. Not because I felt bad." },
      { speaker: 'zoya', text: "Teaser's up! Ooh, someone already liked every single post. Our first fan! Next episode: food street. Kabir, you're on dabeli duty." },
    ],
    takeaways: [
      'Ask before you film people, and keep them out if they say no.',
      'Post after you leave, and tag the city, not the spot.',
      'Badges, name tags and uniforms say where you study. Blur them.',
    ],
    journal: "Our first shoot at Kirti Stambh! The sky went orange, Kabir bought a balloon from the uncle we didn't film, and Rohan blurred everything perfectly. Someone liked all our posts four minutes after the teaser went up. A fan already?",
  },

  // ------------------------------------------------------------------ s05
  {
    id: 's05', number: 5, act: 1, skill: 'fraud', npc: 'raju', location: 'food_street',
    title: t('The Dabeli Detective', 'दाबेली जासूस', 'দাবেলি গোয়েন্দা', 'दाबेली गुप्तहेर', 'దాబేలీ డిటెక్టివ్', 'டபேலி துப்பறிவாளர்'),
    summary: "Episode two: food street. But Raju's money keeps vanishing. Someone has pasted a new QR sticker over his old one, and a customer is waving a 'payment successful' screenshot.",
    objective: "Food street episode! Kabir is waiting at Raju's dabeli stall.",
    needs: { lic: 'cycle', why: "Raju's stall is across town and closes at 7. Get your cycle licence at the RTO, then ride there." },
    hook: { thread: 'kabir', text: "Kabir: bro come to Raju's NOW. something weird. his soundbox is silent and he's losing money. also I ordered you a dabeli, I may eat it" },
    intro: [
      { speaker: 'raju', text: "Dabeli, extra sev, extra masala! Who wants? Arre, my channel friends! Come, come. But first, can you look at something? My head is spinning." },
      { speaker: 'kabir', text: "He's lost money all evening. People pay, the soundbox says nothing, and the bank shows zero." },
      { speaker: 'raju', text: "Six customers today! All said ‘paid’. My soundbox: silent. Like Dadaji's radio." },
      { speaker: 'zoya', text: "(still filming) Raju bhai, is that your QR? It looks... shinier than the rest of your stall." },
      { speaker: 'raju', text: "Mine? Yes. I think so? Someone said the bank was ‘upgrading stickers’. Here, my phone too. Messages are coming like the monsoon. You check, I'll make dabeli." },
    ],
    stages: [
      {
        engine: 'classify',
        prompt: "Raju hands you his phone with greasy, masala-covered fingers. “Which of these is my real money, and which is a trick?”",
        verdicts: ['Real', 'Trick'],
        items: [
          { id: 'r1', kind: 'ad', from: 'The QR sticker on the stall', body: 'A brand-new glossy sticker [[q1|pasted over the old faded one]]. Scanning it shows: Pay to [[q2|smk.collect@payfast]], name [[q3|“SMK Collect Services”]], not “Raju Dabeli Centre”.', answer: 1, flags: [{ id: 'q1', explain: 'A sticker on top of another sticker is the classic QR swap.' }, { id: 'q2', explain: 'The UPI ID has nothing to do with Raju.' }, { id: 'q3', explain: 'Before paying, the payer\'s app shows the name. It should be the shop\'s.' }], explain: 'Someone swapped Raju\'s QR. Every “payment” today went to a stranger. Peel it off and keep it as evidence.', skill: 'fraud', difficulty: 1 },
          { id: 'r2', kind: 'chat', from: 'Customer\'s phone screenshot', body: '“Payment Successful ✔ ₹240 to Raju Dabeli”, shown from a distance. [[s1|The time in the corner says 7:42 PM; it\'s 6:15 now.]] [[s2|There\'s no UPI reference number.]] [[s3|The soundbox stayed silent.]]', answer: 1, flags: [{ id: 's1', explain: 'An old or edited screenshot has the wrong time.' }, { id: 's2', explain: 'A real receipt always has a reference number.' }, { id: 's3', explain: 'The soundbox is the shop\'s real confirmation, not the customer\'s phone.' }], explain: 'Screenshots are pictures, not payments. Raju should trust his soundbox or his own bank app.', skill: 'fraud', difficulty: 2 },
          { id: 'r3', kind: 'call', from: 'Soundbox announcement', body: '“Received sixty rupees from Kabir M.”', answer: 0, flags: [], explain: 'The soundbox is linked to Raju\'s own account. This one is real. Kabir actually paid.', skill: 'fraud', difficulty: 1 },
          { id: 'r4', kind: 'sms', from: '+91 70XXX 1X8X2', body: 'Dear merchant, ₹5,000 is waiting in your UPI account. [[p1|To RECEIVE the amount, enter your UPI PIN]] on the next screen. [[p2|Offer valid 10 minutes.]]', answer: 1, flags: [{ id: 'p1', explain: 'A UPI PIN is only ever used to SEND money. You never need it to receive.' }, { id: 'p2', explain: 'A countdown is there to stop you thinking.' }], explain: 'Entering a PIN to “receive” money is how the money leaves. Never.', skill: 'fraud', difficulty: 2 },
          { id: 'r5', kind: 'app', from: 'UPI app: collect request', body: '[[c1|“Dabeli Lovers Club”]] is requesting ₹2,000. [[c2|Approve to get your cashback!]]', answer: 1, flags: [{ id: 'c1', explain: 'An unknown name asking Raju for money.' }, { id: 'c2', explain: 'Approving a collect request PAYS them. Cashback is the bait.' }], explain: 'A collect request takes money from you if you approve it. Decline and block.', skill: 'fraud', difficulty: 2 },
          { id: 'r6', kind: 'sms', from: 'NAGARBK', body: '₹40 credited to A/c XX4471 by UPI from KABIR M. Ref 4471882310. -Nagar Bank', answer: 0, flags: [], explain: 'No link, no request, a reference number, and it matches the soundbox. Real.', skill: 'fraud', difficulty: 1 },
          { id: 'r7', kind: 'call', from: '“Soundbox Customer Care”', body: 'Hello sir, your soundbox [[k1|KYC is expired]], that\'s why it is silent. [[k2|Tell me the OTP]] I\'m sending and I\'ll restart it. [[k3|Quickly, sir, or your account will be blocked.]]', answer: 1, flags: [{ id: 'k1', explain: 'KYC is done with your bank, in person, not over a random call.' }, { id: 'k2', explain: 'No real support person ever asks for an OTP.' }, { id: 'k3', explain: 'Panic plus a deadline is the scammer\'s favourite tool.' }], explain: 'The soundbox was silent because the money went to the fake QR, not because of KYC. The “care” call is the second half of the same trick.', skill: 'fraud', difficulty: 3 },
        ],
      },
    ],
    outro: [
      { speaker: 'raju', text: "Smk.collect? Who is this smk? I've never heard the name in my life!" },
      { speaker: 'kabir', text: "(peeling the sticker off) Evidence, bro. Like detectives. Vishal Sir will be proud." },
      { speaker: 'raju', text: "From today, everyone gets this free: before you pay, check the name on your screen says Raju Dabeli Centre. Dabeli on the house, for my detectives!" },
      { speaker: 'ananya', text: "This is the best footage we have. But it's 9:40. I have revision. And the class group is going crazy tonight." },
    ],
    takeaways: [
      'Before you pay, check that the name on the screen is the shop\'s.',
      'A screenshot is a picture, not a payment. A UPI PIN is only for sending.',
      'Collect requests take money from you if you approve them.',
    ],
    journal: "We caught a fake QR on Raju's stall! It paid into someone called “smk.collect”. Raju gave us free dabeli, and Kabir kept the sticker as evidence like a real detective.",
  },

  // ------------------------------------------------------------------ s06
  {
    id: 's06', number: 6, act: 1, skill: 'wellbeing', npc: 'didi', location: 'bedroom',
    title: t("Who's Awake at 1 AM?", 'रात 1 बजे कौन जाग रहा है?', 'রাত ১টায় কে জেগে?', 'रात्री १ वाजता कोण जागं आहे?', 'రాత్రి 1 గంటకు ఎవరు మేల్కొని ఉన్నారు?', 'நள்ளிரவு 1 மணிக்கு யார் விழித்திருக்கிறார்கள்?'),
    summary: 'Night. The phone never made it to the basket. The class group pings, Kabir sends game invites, and Didi walks in at 12:40, eyes red from reels, with boards in eight weeks.',
    objective: "It's late. Didi is knocking. Your phone is still buzzing.",
    hook: { thread: 'didi', text: "Didi: chhotu your phone is buzzing THROUGH THE WALL. i can hear it. it's 12:40. open the door" },
    intro: [
      { speaker: 'kabir', text: "(on the phone) who's awake 🦉 battle royale x, one match, ONE. I'll carry you" },
      { speaker: 'didi', text: "Hi. Can't sleep. Can I sit? I'm not scrolling. (scrolls) Okay, I am. This reel is about ‘how toppers study’ and I've watched eleven of them instead of studying." },
      { speaker: 'player', text: "Didi, your eyes are completely red." },
      { speaker: 'didi', text: "Boards in eight weeks. And Maa's basket rule? I broke it first. Look at us. Two owls." },
      { speaker: 'rohan', text: "(crew group) good night guys, sleeping at 10 👋" },
      { speaker: 'didi', text: "Your Rohan said ‘sleeping at 10’... and he's online right now. 1:12. Huh. Anyway. Deal: we plan tomorrow properly. Both of us. You help me, I help you." },
    ],
    stages: [
      {
        engine: 'planner',
        prompt: "Didi grabs a notebook and draws boxes from 4 PM to 7 AM. “Tomorrow. A real plan. Fill it in for both of us: homework, the shoot, outside time, Maa's dinner, and actual sleep.”",
        startHour: 16,
        slots: 15,
        fixed: { 20: 'dinner' },
        activities: [
          { id: 'homework', label: 'Homework / revision', icon: '📚', screen: false },
          { id: 'shoot', label: 'Shoot or edit with the crew', icon: '🎬', screen: true },
          { id: 'cycle', label: 'Cycle to Chaman Bagh', icon: '🚲', screen: false, physical: true },
          { id: 'reels', label: 'Reels', icon: '📱', screen: true },
          { id: 'game', label: 'Battle Royale X with Kabir', icon: '🎮', screen: true },
          { id: 'dadaji', label: 'Chai and stories with Dadaji', icon: '🫖', screen: false },
          { id: 'dinner', label: "Maa's dinner", icon: '🍛', screen: false },
          { id: 'read', label: 'Read a book', icon: '📖', screen: false },
          { id: 'sleep', label: 'Sleep (phone in the basket)', icon: '😴', screen: false, sleep: true },
        ],
        rules: [
          { id: 'sleep9', text: 'At least 9 hours of sleep' },
          { id: 'screen2', text: 'No more than 2 hours of fun screen time' },
          { id: 'nobedscreen', text: 'No screens in the hour before sleep' },
          { id: 'active1', text: 'At least 1 hour of moving outside' },
          { id: 'homework1', text: 'Time for homework and revision' },
        ],
      },
    ],
    outro: [
      { speaker: 'didi', text: "Okay. That actually looks... possible. I'm putting my phone in the basket. You first." },
      { speaker: 'player', text: "Together. On three. One, two..." },
      { speaker: 'didi', text: "Fine, fine. And chhotu? Mute the class group at night. Forty people deciding nothing at 1 AM is not friendship." },
      { speaker: 'ananya', text: "(class group, 6:02 AM) GUYS. URGENT. OFFICIAL CIRCULAR. EXAMS MOVED. WHY IS NOBODY AWAKE" },
    ],
    takeaways: [
      'Sleep is when your brain saves the day. Kids need 9 or more hours.',
      'Phones charge outside the bedroom; mute groups at night.',
      'A plan made with someone is easier to keep.',
    ],
    journal: "Didi and I were both awake at 1 AM, so we made a plan for tomorrow together and put our phones in the basket. Funny thing: Rohan said goodnight at 10 but was still online at 1:12.",
  },

  // ------------------------------------------------------------------ s07
  {
    id: 's07', number: 7, act: 1, skill: 'misinformation', npc: 'ananya', location: 'cafeteria',
    title: t('Exams Moved?!', 'परीक्षा बदल गई?!', 'পরীক্ষা পিছিয়ে গেল?!', 'परीक्षा पुढे ढकलली?!', 'పరీక్షలు మారాయా?!', 'தேர்வு மாறிவிட்டதா?!'),
    summary: "Ananya is panicking in the canteen over an 'official circular' that moves the exams to this Saturday. Kabir is forwarding it everywhere, along with a video saying Kirti Stambh will be demolished.",
    objective: 'Find Ananya in the canteen. She is panicking about the exams.',
    hook: { thread: 'ananya', text: "Ananya: I'm in the canteen. I can't breathe. Exams are on SATURDAY. I have a 14-day timetable. come please" },
    intro: [
      { speaker: 'ananya', text: "Saturday! It says Saturday! I planned fourteen days. Fourteen! Look, it's official, there's a logo and everything!" },
      { speaker: 'ramu', text: "Beta, eat a samosa first. Nobody ever failed an exam on a full stomach." },
      { speaker: 'kabir', text: "I already forwarded it to my mom, my cousin's group and the building group. Also, did you see this? They're demolishing Kirti Stambh for a flyover! We filmed it just in time!" },
      { speaker: 'zoya', text: "WHAT? Our first episode is a… goodbye video?" },
      { speaker: 'player', text: "Wait. Everyone, stop forwarding. Ananya, give me your phone." },
      { speaker: 'ananya', text: "(handing it over) It came from the class group. The number that posted it left the group a minute later. That's normal, right? Right?" },
    ],
    stages: [
      {
        engine: 'classify',
        prompt: "Ananya's phone is full of forwards. Ramu Kaka's samosas go cold while you go through them. Which can you trust, and which need checking before anyone believes them?",
        verdicts: ['Trustworthy', 'Fake or unverified'],
        items: [
          { id: 'm1', kind: 'post', from: '[[a0|+91 7XXXX XXX21 (left the group)]]', subject: 'OFFICIAL CIRCULAR', body: '[[a1|Forwarded many times]] · “All Class 7 unit tests PREPONED to this Saturday by order.” [[a2|Blurry logo, no date, no signature, no school name.]] [[a3|Share before it gets deleted!!]]', answer: 1, flags: [{ id: 'a0', explain: 'An unsaved number that left right after posting. Who is that?' }, { id: 'a1', explain: '“Forwarded many times” means nobody knows where it started.' }, { id: 'a2', explain: 'Real circulars name the school, have a date and a signature.' }, { id: 'a3', explain: 'Real notices don\'t get deleted. Urgency is there to stop you checking.' }], explain: 'Your school announces exams through the school, not through an anonymous forward. Ask Divyesh Sir.', skill: 'misinformation', difficulty: 1 },
          { id: 'm2', kind: 'media', from: 'Video forward', body: '[[v1|🚨 BREAKING 🚨]] “Kirti Stambh to be DEMOLISHED next week for a flyover!” [[v2|The video shows a bulldozer near a different, taller tower with hills behind it.]] [[v3|No date, no source, no news channel.]]', answer: 1, flags: [{ id: 'v1', explain: 'All caps and sirens are there to make you feel, not think.' }, { id: 'v2', explain: 'Palanpur has no hills behind Kirti Stambh. Old video, different place.' }, { id: 'v3', explain: 'A real plan like this would be in the newspaper and on official pages.' }], explain: 'An old video from somewhere else with a scary new caption. A big claim needs a real source.', skill: 'misinformation', difficulty: 2 },
          { id: 'm3', kind: 'post', from: 'Shri Ram Vidyalaya notice board (also on the school app)', body: 'Half day on Friday for the Parent-Teacher Meeting. Classes end at 11:30. — Principal, Shri Ram Vidyalaya', answer: 0, flags: [], explain: 'It\'s on the real notice board AND the school\'s own app. Two places, same message. Trustworthy.', skill: 'misinformation', difficulty: 1 },
          { id: 'm4', kind: 'chat', from: 'Divyesh Sir (saved contact)', body: 'Class 7 B: the science project submission moves from Thursday to Monday. I will confirm in class tomorrow. No need to panic. 🙂', answer: 0, flags: [], explain: 'From your class teacher\'s own saved number, and he\'ll confirm in person. That\'s how real changes come.', skill: 'misinformation', difficulty: 1 },
          { id: 'm5', kind: 'post', from: 'Forward in the parents\' group', body: '[[d1|“Doctors confirm]]: eating 5 soaked almonds at 5 AM [[d2|raises exam marks by 30%]]!” [[d3|Forward to every student you love ❤️]]', answer: 1, flags: [{ id: 'd1', explain: 'Which doctors? Where? A claim with no name has no source.' }, { id: 'd2', explain: 'An exact magic number like 30% is a sign it was made up.' }, { id: 'd3', explain: 'Guilt-tripping you into forwarding is how rumours spread.' }], explain: 'Almonds are tasty. They are not a 30% marks booster. Sleep is closer to that.', skill: 'misinformation', difficulty: 1 },
          { id: 'm6', kind: 'headline', from: 'Screenshot of a “news post”', body: '[[h1|“Banas Samacher”]]: [[h2|School holiday in Palanpur TOMORROW due to cold wave]]. [[h3|The post has no link; it\'s only a screenshot.]]', answer: 1, flags: [{ id: 'h1', explain: 'The paper is Banas Samachar. A misspelt name is a fake.' }, { id: 'h2', explain: 'Holidays are announced by the school or the district, not by a screenshot.' }, { id: 'h3', explain: 'A screenshot can\'t be clicked or checked. Look for the real post.' }], explain: 'A fake news screenshot. Open the newspaper\'s real page and it isn\'t there.', skill: 'misinformation', difficulty: 2 },
          { id: 'm7', kind: 'headline', from: 'Banas Samachar website', body: 'Digital Yuva Utsav: district invites school teams to submit “Show us your Palanpur” series by 10 January; screening at the Uttarayan kite festival.', answer: 0, flags: [], explain: 'The newspaper\'s real site, and it matches exactly what Divyesh Sir told the class. Two sources agree.', skill: 'misinformation', difficulty: 2 },
        ],
      },
    ],
    outro: [
      { speaker: 'divyesh', text: "(walking in for chai) Saturday? Ananya, the unit tests are on the 16th. As they always were. Who told you Saturday?" },
      { speaker: 'ananya', text: "A circular. From... a number. That left. Oh no. I believed a number that left." },
      { speaker: 'kabir', text: "I'm un-forwarding everything. Can you un-forward? Mummy's building group is already planning a protest for Kirti Stambh." },
      { speaker: 'player', text: "Send a correction to every group you forwarded it to. That's the un-forward." },
      { speaker: 'zoya', text: "Okay, crisis over. Dadaji just messaged the crew group. He wants to tell the story of Mithi Vav on camera. Today!" },
    ],
    takeaways: [
      'Check where it came from: a real source, a name, a date.',
      'Ask the person who would actually know, like your teacher.',
      'If you forwarded something false, send a correction to the same groups.',
    ],
    journal: "Ananya almost cried over a fake circular from a number that left the group a minute later. Divyesh Sir laughed so hard he spilled his chai. Kabir had to send corrections to five groups, including his mummy's building group.",
  },

  // ------------------------------------------------------------------ s08
  {
    id: 's08', number: 8, act: 1, skill: 'phishing', npc: 'dadaji', location: 'mithi_vav',
    title: t('Dadaji at the Stepwell', 'बावड़ी पर दादाजी', 'বাওলিতে দাদাজি', 'बारवेवर दादाजी', 'మెట్ల బావి వద్ద దాదాజీ', 'படிக்கிணற்றில் தாதாஜி'),
    summary: "Filming Mithi Vav with Dadaji, the best storyteller in Palanpur. Mid-take, his phone buzzes: “Your pension KYC expires TODAY”. Then it rings.",
    objective: 'Get to Mithi Vav. Dadaji is ready for his close-up.',
    hook: { thread: 'dadaji', text: "Dadaji: Beta I am at Mithi Vav with Hemant Kaka. Bring your crew. Best story in Palanpur, free of charge! 🚂 Come before 5, the light is good (Zoya taught me)" },
    intro: [
      { speaker: 'hemant', text: "Mind the steps. They are older than all of us. And no climbing on the carvings for photos, please." },
      { speaker: 'dadaji', text: "(to the camera, very proud) In summer, children, the bottom of this vav is the coolest place in Palanpur. When I was a young clerk at the Junction, we used to..." },
      { speaker: 'zoya', text: "Perfect, Dadaji, keep going. Rolling, rolling..." },
      { speaker: 'dadaji', text: "...we used to... one minute. My phone. “Dear Pensioner, your pension KYC expires TODAY.” Arre baap re. Today?" },
      { speaker: 'dadaji', text: "And now it's ringing. ‘Pension Department’. Beta, I was about to press that link. Is my pension going to stop?" },
      { speaker: 'player', text: "Dadaji, don't press anything yet. Can I look? Let's check them together." },
      { speaker: 'dadaji', text: "(handing over the phone) Thirty-five years I checked every signal before I let a train go. Check these signals for me. Which of these are real, beta?" },
    ],
    stages: [
      {
        engine: 'classify',
        prompt: "Dadaji's phone, at the bottom of Mithi Vav. The crew gathers round. Go through his messages and the call, one by one.",
        verdicts: ['Real', 'Scam'],
        items: [
          { id: 'd1', kind: 'sms', from: '[[k0|+91 81XXX 4X2X1]]', body: '[[k1|Dear Pensioner, your pension KYC expires TODAY.]] Update now at [[k2|smk-pension.in/kyc]] [[k3|or your pension will be STOPPED from tomorrow.]]', answer: 1, flags: [{ id: 'k0', explain: 'An ordinary mobile number, not a bank or government sender.' }, { id: 'k1', explain: 'KYC doesn\'t “expire today” by surprise. That\'s the hurry trick.' }, { id: 'k2', explain: 'Not a government or bank website. And there\'s “smk” again, like Raju\'s QR!' }, { id: 'k3', explain: 'Threatening to stop a pension is fear, used to make him click.' }], explain: 'A phishing SMS aimed at elders. The link steals bank details. Delete, block and report the number.', skill: 'phishing', difficulty: 1 },
          { id: 'd2', kind: 'call', from: 'Call: “Pension Department”', body: 'Namaste uncle-ji, I am calling from the pension department about your KYC. [[c1|You will get an OTP now; just read it out to me]] and your pension will continue. [[c2|Don\'t cut the call, and don\'t tell your family, they will only confuse you.]]', answer: 1, flags: [{ id: 'c1', explain: 'An OTP is the key to his account. Nobody genuine ever asks for it.' }, { id: 'c2', explain: '“Don\'t tell your family” is the loudest warning sign there is.' }], explain: 'Same scam, now by voice. Hang up. If you\'re worried, call the bank on the number printed in the passbook.', skill: 'phishing', difficulty: 1 },
          { id: 'd3', kind: 'sms', from: 'NAGARBK', body: 'Pension of Rs 28,450 credited to A/c XX9021 on 01-01. For queries, visit your branch. -Nagar Bank', answer: 0, flags: [], explain: 'From the bank\'s sender name, no link, nothing asked. It just tells him the money came. Real.', skill: 'phishing', difficulty: 1 },
          { id: 'd4', kind: 'chat', from: 'Pillai (Junction) · saved contact', body: 'Bade Sahab! Retired staff get-together on Sunday, 5 PM, Junction canteen. Samosas on me. You must tell the 1987 signal story again!', answer: 0, flags: [], explain: 'A saved contact Dadaji knows, inviting him to something real, asking for nothing. Real, and sweet.', skill: 'phishing', difficulty: 1 },
          { id: 'd5', kind: 'chat', from: '[[l0|Unknown number]]', body: 'Pensioners! Submit your Life Certificate from home. [[l1|Download “Pension LifeCert Pro.apk”]] [[l2|Last date today.]]', answer: 1, flags: [{ id: 'l0', explain: 'An unknown number sending official-sounding files.' }, { id: 'l1', explain: 'An .apk file from a chat installs an app from outside the store. Fake apps can read his SMS and OTPs.' }, { id: 'l2', explain: 'Another “today only” deadline.' }], explain: 'Real services don\'t send app files over WhatsApp. This app would read every OTP on his phone.', skill: 'malware', difficulty: 2 },
          { id: 'd6', kind: 'sms', from: '+91 9XXXX XXX07', body: 'Dear Customer, your [[e1|electricity will be DISCONNECTED tonight at 9:30 PM]] as last month\'s bill is not updated. [[e2|Call officer immediately at 9XXXX XXX07.]]', answer: 1, flags: [{ id: 'e1', explain: 'Tonight, 9:30: a scary, exact deadline.' }, { id: 'e2', explain: 'A personal mobile number for an “officer”. Real bills come with the electricity board\'s official number.' }], explain: 'Another fear-and-hurry SMS. Dadaji paid the bill last week at the counter; he has the receipt.', skill: 'phishing', difficulty: 2 },
          { id: 'd7', kind: 'chat', from: 'Sunita (Maa) · saved contact', body: 'Papa, if anyone sends a pension KYC link, don\'t open it. Our bank never sends KYC links. Come to my branch tomorrow, I will do it in two minutes. 🙏', answer: 0, flags: [], explain: 'Maa, from her own saved number, telling him to come to the branch. That\'s exactly how real KYC works.', skill: 'phishing', difficulty: 2 },
        ],
      },
      {
        engine: 'dilemma',
        prompt: 'Dadaji sits down heavily on a step. He looks smaller than usual.',
        steps: [
          {
            id: 'h1', speaker: 'dadaji', skill: 'phishing', difficulty: 2,
            scene: '“I almost pressed it. Thirty-five years a station master, and I almost pressed it. Don\'t tell your Maa. She\'ll think her father-in-law is an old fool.”',
            question: 'What do you say?',
            options: [
              { text: '“They make these to fool smart people. You stopped and checked, that\'s what matters. And Maa should know; she\'ll help, not laugh.”', quality: 1, feedback: 'No shame, and no secrets. Scammers count on people being too embarrassed to tell.' },
              { text: '“Okay Dadaji, it\'ll be our secret.”', quality: 0.3, feedback: 'Kind, but secrets are what scammers want. The next message might come when you\'re not around.' },
              { text: '“Dadaji, how could you nearly fall for something so obvious?”', quality: 0, feedback: 'Shame makes people hide the next scam instead of asking. Nobody is stupid for being targeted.' },
            ],
          },
          {
            id: 'h2', speaker: 'dadaji', skill: 'phishing', difficulty: 2,
            scene: '“But what if one of them WAS real? What if my pension really stops?”',
            question: 'How do you check for sure?',
            options: [
              { text: 'Call the bank on the number printed in his passbook, or visit Maa\'s branch', quality: 1, feedback: 'Check another way, through a number you already trust. Never through the message itself.' },
              { text: 'Call back the number that called him', quality: 0, feedback: 'That just takes you back to the scammer.' },
              { text: 'Reply to the SMS asking “Is this real?”', quality: 0.1, feedback: 'A scammer will always say yes. Replying also tells them the number is active.' },
            ],
          },
          {
            id: 'h3', speaker: 'hemant', skill: 'phishing', difficulty: 2,
            scene: 'Hemant Kaka, leaning on his broom: “I get these too, beta. Every week. What should we old people do so it doesn\'t happen again?”',
            question: 'Your best advice?',
            options: [
              { text: 'Block and report the numbers, and make a rule: any message that says “urgent” or asks for an OTP, call family first', quality: 1, feedback: 'A simple rule beats remembering a hundred scams. Slow down, call family.' },
              { text: 'Stop using smartphones', quality: 0.2, feedback: 'Dadaji loves his phone, and it keeps him close to family. Use it safely; don\'t give it up.' },
              { text: 'Just ignore everything from unknown numbers', quality: 0.6, feedback: 'Good start. Blocking, reporting and calling family make it stronger.' },
            ],
          },
        ],
      },
    ],
    outro: [
      { speaker: 'dadaji', text: "Fast trains crash, slow ones reach. I said that to my staff for thirty years. Today my grandchild said it to me. Ha!" },
      { speaker: 'zoya', text: "Dadaji, that's going in the episode. And the vav at golden hour? Chef's kiss." },
      { speaker: 'rohan', text: "I'll edit tonight. I'll put the unlisted link in the crew group so you can all check it before it goes public. Only us five." },
      { speaker: 'kabir', text: "(three hours later, crew group) guys. GUYS. it's live. check the views. and... check the comments." },
    ],
    takeaways: [
      'Urgent + a link or an OTP = stop. Real banks never ask for either.',
      'Check another way: the passbook number, or the branch.',
      'Help elders without shaming them. Anyone can be targeted.',
    ],
    journal: "Dadaji nearly tapped a fake pension link at Mithi Vav, and we went through his phone together. Our first episode went up that night: 312 views! But the first comment was from someone called @sach_bolo, and it was about Zoya.",
  },
];
