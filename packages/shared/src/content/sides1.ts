// Side stories around Palanpur (see docs/story.md, "Side stories"): q01 to q06.
// Small city stories with their own people. They stand alone, but nod to the main story.
import type { HomeMission } from './types';

const t = (en: string, hi: string, bn: string, mr: string, te: string, ta: string) => ({ en, hi, bn, mr, te, ta });

export const SIDES1: HomeMission[] = [
  // ------------------------------------------------------------------ q01
  {
    id: 'q01', unlockAfter: 's02', skill: 'fraud', npc: 'bhavesh', location: 'auto_stand',
    title: t('The Auto Stand Screenshot', 'ऑटो स्टैंड का स्क्रीनशॉट', 'অটো স্ট্যান্ডের স্ক্রিনশট', 'ऑटो स्टँडचा स्क्रीनशॉट', 'ఆటో స్టాండ్ స్క్రీన్‌షాట్', 'ஆட்டோ ஸ்டாண்ட் ஸ்கிரீன்ஷாட்'),
    summary: "Bhavesh Bhai just got his first UPI QR and he is very proud of it. But a passenger 'paid' with a screenshot and walked off, and now a stranger says he sent too much by mistake.",
    objective: 'Help Bhavesh Bhai at the auto stand. Someone "paid" him with a picture.',
    hook: { thread: 'dadaji', text: "Dadaji: Beta, Bhavesh the auto driver at the station stand has a problem with his new phone money. I told him my grandchild is an expert now. Go help him 🛺" },
    intro: [
      { speaker: 'bhavesh', text: "Arre hero! Come, come. Sit in the auto, Kishore Kumar is playing. See my new QR? Behind the seat, laminated! Very modern." },
      { speaker: 'bhavesh', text: "But listen. A man just showed me his phone, ‘paid, bhaiya, see’, and walked off. My little box said nothing." },
      { speaker: 'player', text: "Your soundbox didn't announce it at all?" },
      { speaker: 'bhavesh', text: "Nothing. And now this one is calling: he says he sent me two thousand by mistake and wants it back. His child is in hospital, he says. My heart is melting, but my pocket is nervous." },
      { speaker: 'bhavesh', text: "You check. Which money is real money?" },
    ],
    stages: [
      {
        engine: 'classify',
        prompt: "Bhavesh Bhai hands you his phone and points at the soundbox on the dashboard. “Real money, or a trick?”",
        verdicts: ['Real money', 'Trick'],
        items: [
          { id: 'b1', kind: 'chat', from: 'Passenger\'s phone, shown from the back seat', body: '“₹150 Paid ✔” in big letters. [[s1|The font on “150” looks different from the rest.]] [[s2|Tiny text at the bottom says “Pending”.]] [[s3|The soundbox stayed silent.]]', answer: 1, flags: [{ id: 's1', explain: 'An edited amount often doesn\'t match the app\'s font.' }, { id: 's2', explain: 'Pending isn\'t paid.' }, { id: 's3', explain: 'The soundbox is linked to Bhavesh\'s account. Silence means no money.' }], explain: 'A screenshot is a picture. Only the soundbox or his own bank app proves the money came.', skill: 'fraud', difficulty: 1 },
          { id: 'b2', kind: 'call', from: 'Soundbox', body: '“Received eighty rupees from Meena P.”', answer: 0, flags: [], explain: 'The soundbox only speaks when money really lands in his account.', skill: 'fraud', difficulty: 1 },
          { id: 'b3', kind: 'sms', from: '[[m0|+91 63XXX 2X9X0]]', body: '[[m1|Rs 2,000 credited to your account]] from Rakesh. Avl bal: Rs 2,140.', answer: 1, flags: [{ id: 'm0', explain: 'A bank alert comes from the bank\'s sender name, not a personal mobile number.' }, { id: 'm1', explain: 'Fake “credited” messages are typed by the scammer. His bank app shows no such money.' }], explain: 'The scammer sends a fake credit SMS first, then calls about the “mistake”. Open the bank app; the money was never there.', skill: 'fraud', difficulty: 2 },
          { id: 'b4', kind: 'call', from: 'Call from the same number', body: 'Bhaiya, I sent 2,000 instead of 200 by mistake! [[r1|Please return 1,800 right now]], [[r2|my son is in hospital]]. [[r3|Don\'t go to the bank, it takes days, just send on this number.]]', answer: 1, flags: [{ id: 'r1', explain: 'Rushing you to send money back before you can check.' }, { id: 'r2', explain: 'A sad story to switch off your thinking.' }, { id: 'r3', explain: 'Keeping you away from the bank is the whole plan.' }], explain: 'The “sent too much, refund me” trick. If money really came by mistake, the bank can reverse it. Never send money back on a stranger\'s word.', skill: 'fraud', difficulty: 2 },
          { id: 'b5', kind: 'app', from: 'UPI app', body: 'Bhavesh\'s passbook: “+₹120 · UPI · from ANJALI V · Ref 30887120”', answer: 0, flags: [], explain: 'In his own bank app, with a reference number. Real, from Anjali Ma\'am, who rides to school every day.', skill: 'fraud', difficulty: 1 },
          { id: 'b6', kind: 'app', from: 'UPI app: collect request', body: '[[q1|“Refund Desk”]] requests ₹1,800. [[q2|Enter your UPI PIN to receive your refund.]]', answer: 1, flags: [{ id: 'q1', explain: 'A name made to sound official.' }, { id: 'q2', explain: 'A PIN is only for SENDING. Entering it here pays them.' }], explain: 'The same scammer, trying the collect-request route. Decline.', skill: 'fraud', difficulty: 2 },
        ],
      },
    ],
    outro: [
      { speaker: 'bhavesh', text: "So the box is the boss. Box speaks, money comes. Box quiet, money is a dream. Ha! I'll remember that." },
      { speaker: 'bhavesh', text: "I'll write it on the back of the seat for the other drivers: ‘Screenshot is a photo. Not money.’ Free rides when you go shooting, hero. Tell your Zoya." },
    ],
    takeaways: [
      'A screenshot is not a payment. Trust your own bank app or soundbox.',
      'A fake “credited” SMS plus a “refund me” call is one trick.',
      'You never need a PIN to receive money.',
    ],
    journal: "Bhavesh Bhai's soundbox is now his boss: if it's quiet, there's no money. He's writing ‘Screenshot is a photo. Not money.’ on the back of his seat, and he promised the crew free rides.",
  },

  // ------------------------------------------------------------------ q02
  {
    id: 'q02', unlockAfter: 's03', skill: 'phishing', npc: 'gupta', location: 'market',
    title: t("Gupta Uncle's Lucky Draw", 'गुप्ता अंकल का लकी ड्रॉ', 'গুপ্তা আঙ্কেলের লাকি ড্র', 'गुप्ता काकांचा लकी ड्रॉ', 'గుప్తా అంకుల్ లక్కీ డ్రా', 'குப்தா அங்கிளின் லக்கி டிரா'),
    summary: 'Gupta Uncle has won a scooter. Also a refund. Also free data. His phone is having the luckiest day in the history of the market, and he is about to forward it all to every customer.',
    objective: "Pick up Maa's order from Gupta Uncle's shop. He says he's won a scooter.",
    hook: { thread: 'maa', text: "Maa: Beta, on the way home pick up the basmati and toor dal from Gupta Uncle. Already paid. And don't eat all the toffees he gives you 😄" },
    intro: [
      { speaker: 'gupta', text: "Beta! Toffee? Take two. Take three, today is my lucky day! I have WON. A SCOOTER." },
      { speaker: 'player', text: "A scooter? From where, Uncle?" },
      { speaker: 'gupta', text: "Uttarayan Mega Lucky Draw! It came on WhatsApp. And the bank is refunding me money also, and free data. Everything is coming to Gupta today." },
      { speaker: 'gupta', text: "I'm forwarding the lucky draw to all my customer groups. Six groups! Everybody should win. Wait... you're the channel kid with the passphrase, no? Vishal Sir's student? Check first, then I forward." },
    ],
    stages: [
      {
        engine: 'classify',
        prompt: "Gupta Uncle turns his phone around on the counter, between the jar of toffees and the weighing scale. “Which ones are lucky, and which are a trap?”",
        verdicts: ['Safe', 'Phishing'],
        items: [
          { id: 'g1', kind: 'chat', from: 'Forward in “Market Traders Group”', body: '🎉 [[l1|Uttarayan Mega Lucky Draw]]: Gupta-ji, you have WON a scooter! [[l2|Claim at lucky-utsav-gift.win]] and [[l3|share with 5 groups to unlock your prize]].', answer: 1, flags: [{ id: 'l1', explain: 'A draw he never entered.' }, { id: 'l2', explain: 'A strange web address, not any real company.' }, { id: 'l3', explain: 'Making you share is how the scam spreads to more people.' }], explain: 'You can\'t win a draw you didn\'t enter. The link collects details and spreads itself.', skill: 'phishing', difficulty: 1 },
          { id: 'g2', kind: 'sms', from: '[[n0|VK-NAGRBNK]]', body: 'Nagar Bank: your refund of Rs 1,245 has FAILED. [[n1|Update your account details at nagarbank-refund.co]] [[n2|within 2 hours]] to receive it.', answer: 1, flags: [{ id: 'n0', explain: 'Look closely: “NAGRBNK”, not “NAGARBK” like the real bank messages.' }, { id: 'n1', explain: 'The real bank\'s website isn\'t “nagarbank-refund.co”.' }, { id: 'n2', explain: 'A two-hour deadline is pressure, not banking.' }], explain: 'A refund he wasn\'t expecting, a lookalike sender and a fake site. Maa\'s bank would never do this.', skill: 'phishing', difficulty: 2 },
          { id: 'g3', kind: 'chat', from: 'Ramesh (Dairy supplier) · saved contact', body: 'Gupta-ji, tomorrow\'s milk at 6 AM as usual. Bill ₹4,200, pay at delivery. Ram Ram.', answer: 0, flags: [], explain: 'A known supplier, a normal order, payment in person. Safe.', skill: 'phishing', difficulty: 1 },
          { id: 'g4', kind: 'email', from: '[[x0|gst.department.india@gmail.com]]', subject: '[[x1|URGENT: GST registration suspended]]', body: 'Your GST number is suspended due to mismatch. [[x2|Download the notice: GST_Notice.zip]] and reply with your bank details.', answer: 1, flags: [{ id: 'x0', explain: 'A government department doesn\'t use a free Gmail address.' }, { id: 'x1', explain: 'Scary subject lines are there to make you panic.' }, { id: 'x2', explain: 'Zip files from strangers can hide harmful apps.' }], explain: 'Phishing dressed as tax trouble. Ask his accountant, using the number he already has.', skill: 'phishing', difficulty: 2 },
          { id: 'g5', kind: 'sms', from: 'NAGARBK', body: 'Rs 3,000 debited from A/c XX7310 at Palanpur ATM. Not you? Call the number on the back of your card or visit your branch. -Nagar Bank', answer: 0, flags: [], explain: 'No link. It tells him to use the card\'s own number or the branch. That\'s what real banks say.', skill: 'phishing', difficulty: 2 },
          { id: 'g6', kind: 'sms', from: '+91 9XXXX XX4X5', body: 'Uttarayan gift! [[d1|FREE 50GB data]] for loyal customers. [[d2|Reply with the OTP you receive to activate.]]', answer: 1, flags: [{ id: 'd1', explain: 'An amazing free gift from a random number.' }, { id: 'd2', explain: 'An OTP can unlock his accounts. It is never for “activating” a gift.' }], explain: 'The OTP is the real prize, for the scammer. Never share it.', skill: 'phishing', difficulty: 1 },
          { id: 'g7', kind: 'chat', from: 'Sunita (Maa) · saved contact', body: 'Gupta-ji, 5 kg basmati and 1 kg toor dal. Paid on UPI just now. My child will pick it up. 🙏', answer: 0, flags: [], explain: 'Maa\'s actual order. Safe, and you\'re the one picking it up.', skill: 'phishing', difficulty: 1 },
        ],
      },
    ],
    outro: [
      { speaker: 'gupta', text: "No scooter? Hmph. Not even a cycle?" },
      { speaker: 'player', text: "Not even a bell, Uncle. But you didn't send it to six groups. That's like saving six hundred people." },
      { speaker: 'gupta', text: "Six hundred! Then I am a hero, not a winner. Better. Here, your Maa's basmati, and ten toffees. Don't tell her it was ten." },
    ],
    takeaways: [
      'You can\'t win a draw you never entered.',
      'Real banks don\'t send links to “update details”. Check sender names letter by letter.',
      'Don\'t forward “lucky” messages; you\'d be passing the trap on.',
    ],
    journal: "Gupta Uncle almost forwarded a fake scooter lucky draw to six groups. Instead he got the title of “hero” and I got ten toffees. Maa must never know it was ten.",
  },

  // ------------------------------------------------------------------ q03
  {
    id: 'q03', unlockAfter: 's04', skill: 'phishing', npc: 'postmaster', location: 'post_office',
    title: t('The Parcel That Never Was', 'वो पार्सल जो था ही नहीं', 'যে পার্সেল কখনও ছিল না', 'जे पार्सल कधी नव्हतंच', 'ఎప్పుడూ లేని పార్సెల్', 'இல்லாத பார்சல்'),
    summary: "Dadaji sends the player to post his chess move to Shyam Lal ji's rival in Ahmedabad. In the queue, a message arrives: a parcel for the player is 'held at customs'.",
    objective: "Post Dadaji's letter at the post office. Shyam Lal ji is waiting for it.",
    hook: { thread: 'dadaji', text: "Dadaji: Beta, take my letter to the post office. It is my chess move for Mehta-ji in Ahmedabad. Shyam Lal ji will try to read it. DON'T let him ♟️" },
    intro: [
      { speaker: 'postmaster', text: "Ah, the station master's grandchild. Is that his chess move? Let me just... no, no, I won't look. Much." },
      { speaker: 'player', text: "Dadaji said you'd say that." },
      { speaker: 'postmaster', text: "Your Dadaji is a cheat at chess and an honest man everywhere else. Stand in the queue, beta. Stamps take time. Good things take time." },
      { speaker: 'player', text: "(phone buzzes) Huh. “Your parcel is held at customs.” I didn't order anything..." },
    ],
    stages: [
      {
        engine: 'chat',
        prompt: 'You are in the post office queue, three people from the counter. Your phone buzzes again. Then again.',
        contact: { name: 'India Post Helpdesk ✔', status: 'online', color: '#c62828' },
        skill: 'phishing', difficulty: 2, start: 'a',
        nodes: {
          a: { from: 'them', text: 'Dear customer, your parcel IN83920 is HELD AT CUSTOMS due to incomplete address. Pay ₹49 redelivery fee within 12 hours: indiapost-redeliver.top/pay',
            options: [
              { text: 'Show the message to Shyam Lal ji. You\'re literally in the post office.', next: 'shyam', quality: 1, feedback: 'Checking with the real post office, in person. Perfect.' },
              { text: '“I didn\'t order anything. Who is this?”', next: 'push', quality: 0.6, feedback: 'Good instinct, but replying tells them your number is active. Better to check with someone real.' },
              { text: 'Tap the link. It\'s only ₹49.', next: 'link', quality: 0.1, feedback: '₹49 is the bait. The page wants much more than ₹49.' },
            ] },
          push: { from: 'them', text: 'It is a gift parcel from abroad, high value. Customs officer will call you. Please DO NOT go to the post office, counter staff cannot help, only online.',
            options: [
              { text: '“Counter staff can\'t help? I\'m standing at the counter.” Show Shyam Lal ji.', next: 'shyam', quality: 1, feedback: '“Don\'t go to the post office” is the giveaway. The real post office is right there.' },
              { text: 'Wait for the officer\'s call.', next: 'call', quality: 0.2, feedback: 'Waiting for a scammer\'s call gives them another chance to scare you.' },
              { text: 'Block and report the number.', next: 'blocked', quality: 0.8, feedback: 'Blocking stops them. Telling an adult would make it complete.' },
            ] },
          link: { from: 'narrator', text: 'A page opens with a red-and-yellow logo. It asks for your name, address, phone number, and “the 6-digit code we just sent you, to confirm delivery”. A code arrives: “Your WhatsApp code is 4X1-X29. Don\'t share this code.”',
            options: [
              { text: 'Type in the code. It said “confirm delivery”...', next: 'hacked', quality: 0, feedback: 'That code was the key to your WhatsApp. The message itself said: don\'t share it.' },
              { text: 'Stop. The code says WhatsApp, not post. Close it and ask Shyam Lal ji.', next: 'shyam', quality: 0.8, feedback: 'You read the code message carefully. That pause saved your account.' },
            ] },
          call: { from: 'other', name: 'Unknown caller', text: '“This is Officer Sharma, Customs. Your parcel contains foreign currency. Pay ₹25,000 clearance or there will be a police case. Do not tell your parents, it will only make things worse for them.”',
            options: [
              { text: 'Hang up and go straight to Shyam Lal ji.', next: 'shyam', quality: 0.8, feedback: 'Hanging up is always allowed. Real officers don\'t threaten children on the phone.' },
              { text: '“Please don\'t file a case! How do I pay?”', next: 'scared', quality: 0, feedback: 'They want you scared and alone. That\'s exactly the moment to tell an adult.' },
            ] },
          scared: { from: 'them', text: 'Good. Ask your mother for her phone and do exactly as I say. Tell no one.',
            options: [
              { text: 'Your hands are shaking. Walk to the counter and tell Shyam Lal ji everything.', next: 'shyam', quality: 0.7, feedback: 'Even when scared, you told someone. That\'s the bravest move there is.' },
              { text: 'Message Maa: “Can I borrow your phone? Don\'t ask why.”', next: 'secret', quality: 0.1, feedback: 'Secrecy is the scammer\'s rule, not yours.' },
            ] },
          secret: { from: 'other', name: 'Maa', text: 'Why? What happened? Beta, call me right now.',
            options: [
              { text: 'Call her and tell her everything.', next: 'recover', quality: 0.6, feedback: 'Telling Maa ends the scam. It doesn\'t matter that it took a moment.' },
            ] },
          hacked: { from: 'narrator', text: 'Ten seconds later: “Your phone number is no longer registered with WhatsApp on this phone.” Someone else has your account. Your crew group, your family group...',
            options: [
              { text: 'Go to Shyam Lal ji and call Maa right away.', next: 'recover', quality: 0.6, feedback: 'Fast and honest. The quicker you tell someone, the less damage.' },
              { text: 'Say nothing. Maybe it will fix itself.', next: 'silent', quality: 0, feedback: 'It won\'t. And they\'re about to message your friends as you.' },
            ] },
          silent: { from: 'other', name: 'Kabir', text: '(on Ananya\'s phone) bro why did “you” just ask me for ₹2,000 for an emergency?? are you ok???',
            options: [
              { text: 'Tell Kabir it isn\'t you, and get Maa and Shyam Lal ji now.', next: 'recover', quality: 0.5, feedback: 'Better late than never. Warn friends, then fix it with an adult.' },
            ] },
          recover: { from: 'narrator', text: 'Maa comes from the bank in ten minutes. Together you re-register WhatsApp with your own number, which kicks the scammer out, and turn on two-step verification with a PIN. You post in the family and crew groups: “Ignore any money requests from me today.” Maa reports it on cybercrime.gov.in.', next: 'shyam' },
          blocked: { from: 'narrator', text: 'Blocked and reported. Shyam Lal ji peers over his glasses at you. “Something is troubling you. Show me.”', next: 'shyam' },
          shyam: { from: 'other', name: 'Shyam Lal ji', text: 'Customs? Redelivery fee on WhatsApp? Ha! Beta, if a parcel is held, the postman leaves a slip, you come HERE, and you pay at THIS counter with a receipt. We never send links. Show me the number.',
            options: [
              { text: 'Block and report it together, and warn Dadaji\'s group.', next: 'end', quality: 1, feedback: 'Block, report, warn the people who might fall for it next. Complete.' },
              { text: 'Reply to the scammer with a rude joke first.', next: 'joke', quality: 0.4, feedback: 'Tempting! But it tells them your number is live, and they\'ll just try again.' },
            ] },
          joke: { from: 'narrator', text: 'Thirty seconds later: five more “customs” messages from five new numbers. Shyam Lal ji sighs. “Now they know you\'re awake. Block, beta. Silence is the best reply.”', next: 'end' },
          end: { from: 'other', name: 'Shyam Lal ji', text: 'India Post has been delivering letters since before your Dadaji was born. We have never once needed your OTP. Now, give me that chess move. I promise not to read it. (He reads it.)', end: true },
        },
      },
    ],
    outro: [
      { speaker: 'postmaster', text: "Bishop to e5? Your Dadaji is getting reckless in his old age. Tell him I said so." },
      { speaker: 'postmaster', text: "And beta, put up a sign on that channel of yours: ‘India Post never asks for money on WhatsApp.’ Free advertising, for both of us." },
    ],
    takeaways: [
      'India Post doesn\'t send payment links. Held parcels are paid for at the counter.',
      'Read every code message. A “delivery” code that says WhatsApp is a trap.',
      'If a stranger says “don\'t tell your parents”, tell them first.',
    ],
    journal: "A fake “customs” message found me in the post office queue, which was very bad planning by the scammer. Shyam Lal ji helped me block and report it, and then he read Dadaji's chess move anyway.",
  },

  // ------------------------------------------------------------------ q04
  {
    id: 'q04', unlockAfter: 's05', skill: 'fraud', npc: 'manager', location: 'bank',
    title: t('Eyes at the ATM', 'एटीएम पर नज़रें', 'এটিএম-এ নজর', 'एटीएमवर नजर', 'ఏటీఎం వద్ద కళ్లు', 'ஏடிஎம்மில் கண்கள்'),
    summary: "Dadaji needs cash for Pillai's retired-staff party. At the Nagar Bank ATM, a helpful stranger stands far too close, the card slot looks strange, and Dadaji's phone lights up with an OTP he didn't ask for.",
    objective: 'Take Dadaji to the Nagar Bank ATM. Maa says to come in and say hi to Mrs. D\'Souza.',
    hook: { thread: 'maa', text: "Maa: Can you go with Dadaji to the ATM outside my bank? He wants cash for Sunday. Come inside after and say hi to Mrs. D'Souza, she keeps asking about her 'junior banker' 😊" },
    intro: [
      { speaker: 'dadaji', text: "Cash, beta. For samosas at Pillai's party. Pillai always says he'll pay, and he never does. Thirty years like this." },
      { speaker: 'player', text: "Dadaji, I'll stand next to you. Just in case." },
      { speaker: 'dadaji', text: "My bodyguard! Very good. Now, which button... this machine has more buttons than a signal cabin." },
      { speaker: 'manager', text: "(from the bank door) Ah, the junior banker! Good. Keep an eye out. That ATM gets visitors I don't like." },
    ],
    stages: [
      {
        engine: 'dilemma',
        prompt: 'The ATM booth outside Nagar Bank. Cool air, a slightly flickering screen, and Dadaji\'s card in his hand.',
        steps: [
          {
            id: 'a1', speaker: 'dadaji', skill: 'fraud', difficulty: 1,
            scene: 'A young man in a cap steps right up behind Dadaji. “Uncle, the machine is tricky. Tell me your PIN, I\'ll do it fast for you.”',
            question: 'What do you do?',
            options: [
              { text: 'Politely ask him to wait outside, stand between him and the keypad, and have Dadaji cover it with his hand', quality: 1, feedback: 'Space, cover, no help from strangers. Shoulder-surfing needs only one look.' },
              { text: 'Let him help. He seems kind and Dadaji is confused', quality: 0, feedback: 'Nobody needs a stranger to know their PIN. Ask the bank staff instead.' },
              { text: 'Say nothing, but try to block his view', quality: 0.5, feedback: 'Good instinct. Saying it out loud and covering the keypad works better.' },
            ],
          },
          {
            id: 'a2', skill: 'fraud', difficulty: 2,
            scene: 'You look at the card slot. It sticks out more than the one next to it, and there\'s a line of fresh glue around the edge. The keypad also feels a bit spongy.',
            question: 'Now what?',
            options: [
              { text: 'Don\'t use this machine. Go inside and tell Mrs. D\'Souza', quality: 1, feedback: 'Bulky slot, glue, spongy keys: classic signs of a skimmer. The bank needs to know.' },
              { text: 'Try to pull the slot cover off yourself', quality: 0.3, feedback: 'Brave, but leave it for the bank. It\'s evidence, and the person who fitted it may be nearby.' },
              { text: 'Use it quickly; it\'s probably fine', quality: 0, feedback: 'A skimmer copies the card while a hidden camera or overlay catches the PIN.' },
            ],
          },
          {
            id: 'a3', speaker: 'dadaji', skill: 'fraud', difficulty: 2,
            scene: 'Inside, Dadaji\'s phone buzzes: “OTP 48X1X2 for a transaction of ₹9,999.” He didn\'t buy anything. Then it rings: “Sir, Nagar Bank here, to cancel that payment, read me the OTP.”',
            question: 'What do you tell Dadaji?',
            options: [
              { text: 'Don\'t read it out. Hang up and walk to Mrs. D\'Souza\'s desk, right here', quality: 1, feedback: 'The bank is ten steps away, and the bank never needs your OTP to cancel anything.' },
              { text: 'Read it out. They\'re cancelling it, after all', quality: 0, feedback: 'The OTP doesn\'t cancel anything. It approves the payment.' },
              { text: 'Ask the caller for their employee ID first', quality: 0.3, feedback: 'They\'ll make one up. Hang up and check through the bank itself.' },
            ],
          },
          {
            id: 'a4', speaker: 'manager', skill: 'fraud', difficulty: 2,
            scene: 'Mrs. D\'Souza blocks the card in thirty seconds and calls security about the ATM. “Well done, both of you. Junior banker, quiz: if money had actually gone, what would you do first?”',
            question: 'Your answer?',
            options: [
              { text: 'Call 1930 straight away and tell the bank to block the card. Speed matters', quality: 1, feedback: 'Exactly. The faster it\'s reported, the better the chance of freezing the money.' },
              { text: 'Wait a few days to see if it comes back', quality: 0, feedback: 'Every hour counts. Scammers move money fast.' },
              { text: 'Post about it on Reelz to warn people', quality: 0.3, feedback: 'Warning people is kind, but report it first. That\'s what can get the money back.' },
            ],
          },
        ],
      },
    ],
    outro: [
      { speaker: 'manager', text: "A skimmer, an OTP caller and a shoulder-surfer, all before lunch. Your Maa will be very proud, junior banker." },
      { speaker: 'dadaji', text: "And I still got my cash, from the machine inside. Pillai is still not paying for the samosas." },
    ],
    takeaways: [
      'Cover the keypad and never accept “help” from strangers at an ATM.',
      'A bulky slot, glue or spongy keys mean: don\'t use it, tell the bank.',
      'Money gone? Call 1930 and your bank immediately.',
    ],
    journal: "Dadaji and I found a skimmer on the ATM outside Maa's bank! Mrs. D'Souza called me the junior banker, again, and blocked the card before the fake OTP caller could do anything.",
  },

  // ------------------------------------------------------------------ q05
  {
    id: 'q05', unlockAfter: 's06', skill: 'fraud', npc: 'pujari', location: 'temple',
    title: t("Donations in Mahadev's Name", 'महादेव के नाम पर दान', 'মহাদেবের নামে দান', 'महादेवाच्या नावाने देणगी', 'మహాదేవుడి పేరుతో విరాళాలు', 'மகாதேவர் பெயரில் நன்கொடை'),
    summary: "Devotees say they donated for the Shivratri feast online. The Mahadev temple received nothing. Someone has built a fake donation page with the temple's own photos.",
    objective: 'Pujari ji at the Mahadev temple needs help. Someone is collecting money in the temple\'s name.',
    hook: { thread: 'dadaji', text: "Dadaji: Beta, Pujari ji at the Mahadev mandir is very upset. People are donating on some page and the temple gets nothing. You and your phone, go help him. Take prasad for me." },
    intro: [
      { speaker: 'pujari', text: "Har Har Mahadev, beta. Take prasad. Sit. I have a problem only young eyes can see." },
      { speaker: 'pujari', text: "Forty families say they donated for the Shivratri annadan. Online, on our ‘official page’. Beta, we have no official page. We have a box. Here. With a lock." },
      { speaker: 'player', text: "Can I see what they sent you?" },
      { speaker: 'pujari', text: "Everything is on this phone. My nephew set it up. I can only answer calls and send blessings with flowers. You look." },
    ],
    stages: [
      {
        engine: 'classify',
        prompt: "Pujari ji's phone, on the temple steps, with the bells ringing behind you. Which of these really belong to the temple?",
        verdicts: ['Genuine', 'Fake'],
        items: [
          { id: 't1', kind: 'post', from: 'Reelz page “Mahadev Mandir Palanpur Official 🙏”', body: '[[f1|Page created 6 days ago]]. All the photos are [[f2|copied from devotees\' posts of the temple]]. “Donate for Shivratri annadan!” [[f3|QR pays to mahadev.seva.trust99@payfast]].', answer: 1, flags: [{ id: 'f1', explain: 'A brand-new page claiming to be “official” for a very old temple.' }, { id: 'f2', explain: 'Borrowed photos make a page look real.' }, { id: 'f3', explain: 'An odd UPI ID with numbers in it. The temple trust\'s real account is printed on its receipt book.' }], explain: 'A fake page using the temple\'s photos. Report it as an impersonation.', skill: 'fraud', difficulty: 2 },
          { id: 't2', kind: 'chat', from: 'Forward in a family group', body: '[[w1|Donate ₹501 within 1 hour]] and Mahadev will fulfil your wish! [[w2|Ignore this and bad luck will follow.]] 🙏🔱', answer: 1, flags: [{ id: 'w1', explain: 'Faith doesn\'t come with a one-hour deadline.' }, { id: 'w2', explain: 'Fear of bad luck is a guilt trick.' }], explain: 'Real temples don\'t threaten anyone. This is pressure, dressed up as devotion.', skill: 'fraud', difficulty: 1 },
          { id: 't3', kind: 'post', from: 'Temple notice board (photo)', body: 'Shivratri annadan: donations at the temple office only, 7 AM to 12 noon. A printed receipt is given for every donation. — Shri Mahadev Mandir Trust', answer: 0, flags: [], explain: 'The temple\'s own notice, in the temple, with receipts. Genuine.', skill: 'fraud', difficulty: 1 },
          { id: 't4', kind: 'ad', from: 'Steel QR plate on the donation box, inside the temple', body: 'Painted steel plate, screwed to the box. Scanning it shows “SHRI MAHADEV MANDIR TRUST”, the same name as on the receipt book.', answer: 0, flags: [], explain: 'Fixed to the real box, and the name matches the trust. Genuine. Still worth a glance each time, like at Raju\'s stall.', skill: 'fraud', difficulty: 2 },
          { id: 't5', kind: 'chat', from: '[[p0|“Pujari ji (new number)”]]', body: 'Jai Mahadev. [[p1|Urgently need ₹5,000 for roof repair]], send on this number. [[p2|Don\'t call, I am in puja.]]', answer: 1, flags: [{ id: 'p0', explain: 'A “new number” for someone you already have saved.' }, { id: 'p1', explain: 'Sudden, urgent money requests.' }, { id: 'p2', explain: '“Don\'t call” stops you checking. Pujari ji is sitting right next to you!' }], explain: 'Someone pretending to be Pujari ji. Always check on the old number, or in person.', skill: 'social_engineering', difficulty: 1 },
          { id: 't6', kind: 'ad', from: 'Sponsored ad', body: '[[v1|Book VIP darshan]] at Mahadev Mandir Palanpur + [[v2|prasad home delivery]]! [[v3|Pay ₹1,100 now, limited slots.]]', answer: 1, flags: [{ id: 'v1', explain: 'This small neighbourhood temple has no VIP darshan at all.' }, { id: 'v2', explain: 'A service the temple has never offered.' }, { id: 'v3', explain: '“Limited slots” is invented scarcity.' }], explain: 'A made-up service for a real temple. Ask the temple before paying anyone in its name.', skill: 'fraud', difficulty: 2 },
        ],
      },
    ],
    outro: [
      { speaker: 'pujari', text: "So the box with the lock is the only real one. I always said so. Bhagwan sees everything. The internet, not so much." },
      { speaker: 'pujari', text: "Write it big for your channel: ‘Mahadev Mandir has one donation box. It is inside.’ And we'll report the fake page with my nephew today." },
    ],
    takeaways: [
      'Check that a donation page is really the temple\'s: ask in person, look for receipts.',
      'Faith never comes with a one-hour deadline or a threat.',
      'A “new number” asking for money: check on the old number first.',
    ],
    journal: "Someone made a fake page for the Mahadev temple using people's own photos. Pujari ji laughed when I said the internet doesn't see everything, and gave me double prasad, one for Dadaji.",
  },

  // ------------------------------------------------------------------ q06
  {
    id: 'q06', unlockAfter: 's07', skill: 'social_engineering', npc: 'dadaji', location: 'dadaji_room',
    title: t("Dadaji's Mystery Callers", 'दादाजी के रहस्यमय कॉलर', 'দাদাজির রহস্যময় কলার', 'दादाजींचे गूढ कॉलर', 'దాదాజీకి వింత కాల్స్', 'தாதாஜியின் மர்ம அழைப்புகள்'),
    summary: "Dadaji is suddenly very popular. Strangers video-call him at night, his college group sends 'forward this or bad luck', and he's been added to a 900-member 'pension benefits' group.",
    objective: 'Dadaji is calling from his room. His phone has "too many friends".',
    hook: { thread: 'dadaji', text: "Dadaji: Beta come to my room. My phone has too many friends today. A lady I don't know is video calling me. Third time! 📞" },
    intro: [
      { speaker: 'dadaji', text: "Come, come, sit. See this? Video call. From ‘Priya Sharma’. I don't know any Priya Sharma. Only our Priya, and she's upstairs ignoring me." },
      { speaker: 'didi', text: "(from upstairs) I can HEAR you, Dadaji!" },
      { speaker: 'dadaji', text: "And my college group says if I don't forward this Shiva photo to ten people, seven years bad luck. Seven! I am seventy-four. I can't afford seven." },
      { speaker: 'player', text: "Let's go through it one by one, Dadaji." },
      { speaker: 'dadaji', text: "Like a signal check. Good. Green, yellow, red. You tell me." },
    ],
    stages: [
      {
        engine: 'dilemma',
        prompt: "Dadaji's room smells of Vicks and old railway timetables. His phone is ringing again.",
        steps: [
          {
            id: 'v1', speaker: 'dadaji', skill: 'social_engineering', difficulty: 2,
            scene: 'A video call from an unknown number. The profile photo is a smiling young woman. Dadaji\'s thumb hovers over the green button.',
            question: 'Answer it?',
            options: [
              { text: 'Don\'t answer. Block and report the number', quality: 1, feedback: 'Strangers sometimes record video calls and edit them to scare people into paying. Not answering is the safest move.' },
              { text: 'Answer with the camera covered, just to see who it is', quality: 0.3, feedback: 'Curiosity is natural, but answering tells them the number is live, and they\'ll keep trying.' },
              { text: 'Answer. Maybe it\'s a relative with a new number', quality: 0.1, feedback: 'A relative would message first, from a number you can check with family.' },
            ],
          },
          {
            id: 'v2', speaker: 'dadaji', skill: 'misinformation', difficulty: 1,
            scene: 'The college group: a glowing Shiva photo. “Forward to 10 people in 10 minutes or 7 years of bad luck. Don\'t break the chain! 🙏”',
            question: 'What should Dadaji do?',
            options: [
              { text: 'Don\'t forward it, and send his friends a kind message: “Mahadev doesn\'t do bad luck chains. Jai shri krishna!”', quality: 1, feedback: 'Breaking the chain kindly. His friends will probably feel relieved.' },
              { text: 'Forward it, just to be safe', quality: 0.1, feedback: 'Chain messages run on fear. Forwarding passes that fear on to ten more people.' },
              { text: 'Leave the college group in protest', quality: 0.3, feedback: 'He\'d lose his old friends over one silly message. Just don\'t forward it.' },
            ],
          },
          {
            id: 'v3', speaker: 'dadaji', skill: 'privacy', difficulty: 2,
            scene: '“Beta, how are these strangers finding me?” You open his settings: profile photo visible to everyone, anyone can add him to groups, calls from unknown numbers ring loudly.',
            question: 'What do you change together?',
            options: [
              { text: 'Profile photo and “about” for contacts only, groups only from contacts, and silence unknown callers', quality: 1, feedback: 'Three small switches, much less noise. He can still see missed calls if someone real phones.' },
              { text: 'Delete WhatsApp', quality: 0.2, feedback: 'He\'d lose his family group and his chess partner. Lock it down instead.' },
              { text: 'Change his profile photo to a flower', quality: 0.4, feedback: 'A nice flower, but strangers can still add him and call him. Change who can reach him.' },
            ],
          },
          {
            id: 'v4', speaker: 'dadaji', skill: 'social_engineering', difficulty: 2,
            scene: 'One more: he\'s been added to “Senior Citizen Pension Benefits 2026 ✅” with 900 members. Someone has pinned: “Register for ₹3,000 extra monthly pension. Fill this form with your Aadhaar and bank details.”',
            question: 'Your advice?',
            options: [
              { text: 'Leave the group, report it, and ask Maa about any real pension scheme', quality: 1, feedback: 'Real schemes come through the bank or official offices. Maa works at one!' },
              { text: 'Stay in the group quietly, in case it\'s real', quality: 0.2, feedback: 'The group exists to collect Aadhaar and bank details. Staying keeps him in the line of fire.' },
              { text: 'Fill the form, but only with his Aadhaar, not bank details', quality: 0, feedback: 'Aadhaar plus a phone number is already a lot for a scammer. Don\'t fill it at all.' },
            ],
          },
        ],
      },
    ],
    outro: [
      { speaker: 'dadaji', text: "Green signal, all clear! Ha! No more Priya Sharma. Only real Priya, who still ignores me." },
      { speaker: 'didi', text: "(from upstairs) STILL HEARING YOU, DADAJI." },
      { speaker: 'dadaji', text: "Thank you, beta. Tomorrow I will teach Shyam Lal ji all this. He'll pretend he knew it already." },
    ],
    takeaways: [
      'Don\'t answer video calls from unknown numbers; block and report.',
      'Chain messages run on fear. Break the chain kindly.',
      'Contacts-only settings keep strangers out of an elder\'s phone.',
    ],
    journal: "I did a full signal check on Dadaji's phone: no more stranger video calls, no more bad-luck chains, and he left a fake pension group with 900 people in it. He's going to teach Shyam Lal ji tomorrow and take all the credit.",
  },
];
