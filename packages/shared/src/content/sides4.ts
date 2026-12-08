// Side stories q19 and q20 (docs/story.md, "Side stories"): street crime around the Junction and the
// Kirti Stambh cycle stand. They clear the last physical-crime hotspots on the Safe City map.
import type { HomeMission } from './types';

const t = (en: string, hi: string, bn: string, mr: string, te: string, ta: string) => ({ en, hi, bn, mr, te, ta });

export const SIDES4: HomeMission[] = [
  // ------------------------------------------------------------------ q19
  {
    id: 'q19', unlockAfter: 's15', skill: 'fraud', npc: 'pillai', location: 'bus_stand',
    title: t('The Tatkal Tout', 'तत्काल वाला दलाल', 'তৎকালের দালাল', 'तत्काळचा दलाल', 'తత్కాల్ దళారి', 'தத்கால் தரகர்'),
    summary: 'A tout outside Palanpur Junction is selling "confirmed tatkal tickets" on WhatsApp, and a friendly stranger keeps offering to carry people\'s bags. Mr. Pillai needs sharp eyes.',
    objective: 'Mr. Pillai at Palanpur Junction says a tout is cheating passengers. Go and help.',
    hook: { thread: 'dadaji', text: 'Pillai called me. A tout at the station is selling fake tickets to families going to Ahmedabad for the festival. He wants "Lalbhai\'s grandchild" to help him make a notice. Go, beta! 🚂' },
    intro: [
      { speaker: 'pillai', text: 'Ah, Lalbhai\'s famous grandchild! Look at that family on the bench. They paid ₹1,500 extra for a "confirmed tatkal ticket" on WhatsApp. The PNR doesn\'t exist.' },
      { speaker: 'pillai', text: 'And that young man in the red cap. Every evening he offers to "help with luggage". By the time the family reaches the platform, one phone is missing.' },
      { speaker: 'constable', text: 'I can catch him with something in his hand. I can\'t catch him for being friendly. I need the passengers to stop trusting him first.' },
      { speaker: 'pillai', text: 'So. A notice for the booking hall, from the Palanpur Diaries crew. But first, tell me which of these are real.' },
    ],
    stages: [{
      engine: 'classify', prompt: 'Mr. Pillai lays out what passengers showed him today on the booking counter. Genuine, or a trick?',
      verdicts: ['Genuine', 'Trick'],
      items: [
        { id: 'tt1', kind: 'chat', from: 'Railway Ticket Help (WhatsApp)', body: '[[conf|Confirmed tatkal to Ahmedabad, guaranteed!]] [[extra|₹1,500 extra service charge]] [[upi|on UPI first]], ticket PDF after payment.', answer: 1, flags: [{ id: 'conf', explain: 'Nobody can "guarantee" a tatkal seat. The railway system decides.' }, { id: 'extra', explain: 'Huge extra charges are the tout\'s profit.' }, { id: 'upi', explain: 'Pay first to a stranger, ticket never comes, or comes fake.' }], explain: 'Book only on the official IRCTC website or app, or at the counter.', skill: 'fraud', difficulty: 1 },
        { id: 'tt2', kind: 'app', from: 'IRCTC Rail Connect (official app)', body: 'PNR 8452136701 · CNF · Coach S4, Berth 32 · Palanpur to Ahmedabad · Paid ₹205.', answer: 0, flags: [], explain: 'The official app, a real PNR you can check, the normal fare.', skill: 'fraud', difficulty: 1 },
        { id: 'tt3', kind: 'media', from: 'Printed ticket, sold by the tout', body: 'A neat printout, but [[pnr|the PNR shows "not found" on the railway site]] and [[name|the passenger name is spelled three different ways]].', answer: 1, flags: [{ id: 'pnr', explain: 'Any real PNR can be checked in seconds.' }, { id: 'name', explain: 'Copy-paste fakes often get names wrong.' }], explain: 'A printer can print anything. Check the PNR yourself.', skill: 'fraud', difficulty: 2 },
        { id: 'tt4', kind: 'media', from: 'Platform 1, 6:40 PM', body: 'The man in the red cap [[help|insists on carrying an aunty\'s bag]] and [[close|walks very close behind her]] while her phone [[pocket|sits in an open side pocket]].', answer: 1, flags: [{ id: 'help', explain: 'Unasked-for "help" that won\'t take no for an answer.' }, { id: 'close', explain: 'Crowding is how pickpockets work.' }, { id: 'pocket', explain: 'Phones in open pockets in crowds are easy pickings.' }], explain: 'Keep phones in a zipped pocket in crowds, and politely refuse strangers\' "help". Ask a porter with a badge or station staff.', skill: 'fraud', difficulty: 2 },
        { id: 'tt5', kind: 'post', from: 'Announcement, Palanpur Junction', body: 'Passengers are advised to buy tickets only at booking counters or on IRCTC. Beware of touts. Licensed porters wear a red shirt and a brass badge with a number.', answer: 0, flags: [], explain: 'The station\'s own announcement, with a way to check who is official.', skill: 'fraud', difficulty: 1 },
        { id: 'tt6', kind: 'sms', from: '+91 98XXX XX413', body: '[[job|Railway job! Ticket checker post]], [[fee|pay ₹25,000 "joining fee"]], [[noexam|no exam needed]].', answer: 1, flags: [{ id: 'job', explain: 'Railway jobs come only through official recruitment boards.' }, { id: 'fee', explain: 'No government job asks for a joining fee.' }, { id: 'noexam', explain: 'Government jobs need exams. "No exam" means no job.' }], explain: 'A fake job offer. And look at that number again.', skill: 'fraud', difficulty: 2 },
      ],
    }],
    outro: [
      { speaker: 'pillai', text: 'Your notice is going up in the booking hall: "Tickets: only counter or IRCTC. Porters: only red shirt and brass badge. Phones: zip them." Short and sharp, like Lalbhai.' },
      { speaker: 'constable', text: 'And the red cap just tried his luggage trick on my cousin, in plain clothes. Caught, with a phone in his hand that isn\'t his. Good evening\'s work.' },
    ],
    takeaways: [
      'Book tickets only on the official app or website, or at the counter. Check the PNR yourself.',
      'In crowds, keep your phone zipped away and politely refuse strangers\' "help".',
      'No real job asks for a fee, and government jobs need an exam.',
    ],
    journal: 'Mr. Pillai and I made a notice for the booking hall about touts and fake tickets. Constable Jadeja caught the red-cap "helper" with someone else\'s phone in his hand. The fake railway-job SMS came from 98XXX XX413 again.',
  },

  // ------------------------------------------------------------------ q20
  {
    id: 'q20', unlockAfter: 's29', skill: 'privacy', npc: 'zoya', location: 'kirti_stambh',
    title: t('Where\'s My Cycle?', 'मेरी साइकिल कहाँ है?', 'আমার সাইকেল কোথায়?', 'माझी सायकल कुठे आहे?', 'నా సైకిల్ ఎక్కడ?', 'என் சைக்கிள் எங்கே?'),
    summary: 'Zoya\'s cycle vanished from the Kirti Stambh stand. Two days later she finds it for sale online: "Used cycle ₹900, meet near the goods yard, after dark".',
    objective: 'Zoya\'s cycle was stolen at Kirti Stambh, and now it\'s for sale online. Meet her at the cycle stand.',
    hook: { thread: 'zoya', text: 'MY CYCLE IS ON SALE ONLINE 😡😡 the one that got stolen from the Kirti Stambh stand. same sticker, same scratch. "meet near goods yard after 9 PM". I\'m at the stand. come??' },
    intro: [
      { speaker: 'zoya', text: 'Look. "Used ladies cycle, good condition, ₹900." That\'s MY cycle. That\'s my kite sticker on the bell!' },
      { speaker: 'zoya', text: 'I\'m going to message him that I\'ll buy it, and then when he comes, I\'ll grab it and ride away. Simple.' },
      { speaker: 'player', text: '(Simple. And dangerous. And "near the goods yard after 9 PM"...)' },
      { speaker: 'constable', text: '(walking up, on his beat) Did I hear "goods yard" and "after 9 PM" from two children? Tell me everything. Slowly.' },
    ],
    stages: [{
      engine: 'dilemma', prompt: 'The Kirti Stambh cycle stand, 5 PM. Zoya is angry, the listing is on her screen, and Constable Jadeja is listening.',
      steps: [
        {
          id: 'q20a', scene: 'Zoya\'s thumb is on "Message seller".', speaker: 'zoya',
          question: 'What should Zoya do?',
          options: [
            { text: 'Don\'t meet the seller. Screenshot the listing and give it to Constable Jadeja and her Ammi.', quality: 1, feedback: 'Let the police meet him. A thief at night by the goods yard is not a buyer and seller situation.' },
            { text: 'Message him angrily: "THIEF, that\'s mine!"', quality: 0.2, feedback: 'He\'ll delete the listing and the cycle disappears for good.' },
            { text: 'Go to the meeting with friends.', quality: 0, feedback: 'Never meet strangers from the internet alone or after dark, even in a group. Adults and police handle this.' },
          ],
          skill: 'social_engineering', difficulty: 1,
        },
        {
          id: 'q20b', scene: 'Constable Jadeja: "How do I prove it\'s yours? Every blue cycle looks the same to a judge."', speaker: 'constable',
          question: 'What proves it?',
          options: [
            { text: 'The frame number stamped under the pedals, written on the bill Zoya\'s Abbu kept, and her old photos of the cycle.', quality: 1, feedback: 'The frame number is the cycle\'s Aadhaar. With the bill, it\'s proof.' },
            { text: 'Zoya can just say it\'s hers.', quality: 0.3, feedback: 'Saying isn\'t proving. Bills and frame numbers are.' },
            { text: 'The kite sticker on the bell.', quality: 0.5, feedback: 'A good clue, but stickers can be peeled off. The frame number can\'t.' },
          ],
          skill: 'privacy', difficulty: 2,
        },
        {
          id: 'q20c', scene: 'Zoya, calming down: "How did they even know where my cycle was?" She scrolls back: she posted "my baby 🚲 waiting for me at Kirti Stambh every day 4-6 PM 💙" last week.', speaker: 'zoya',
          question: 'What does she change?',
          options: [
            { text: 'Delete the post, and stop sharing where her things (and she) will be, and when, in real time.', quality: 1, feedback: 'A place and a time, posted publicly, is a map for thieves. Post the photo after you\'ve left.' },
            { text: 'Make her account public so more people can help find the cycle.', quality: 0.1, feedback: 'More strangers, more information about her. Let the police do the finding.' },
            { text: 'Nothing, it was just a cute post.', quality: 0.2, feedback: 'Cute, and also a timetable for a thief.' },
          ],
          skill: 'privacy', difficulty: 2,
        },
        {
          id: 'q20d', scene: 'Constable Jadeja: "Now, so it doesn\'t happen again..."', speaker: 'constable',
          question: 'Best habit for the new lock?',
          options: [
            { text: 'Lock the frame to the stand, park where people and cameras are, and write the frame number down at home.', quality: 1, feedback: 'Three small habits that beat most cycle thieves.' },
            { text: 'A lock is enough, anywhere.', quality: 0.4, feedback: 'A lock on just the wheel, in a quiet corner, lasts about a minute.' },
            { text: 'Share live location of the cycle with friends online.', quality: 0.1, feedback: 'Live location of your things for everyone online is a gift to thieves.' },
          ],
          skill: 'privacy', difficulty: 1,
        },
      ],
    }],
    outro: [
      { speaker: 'constable', text: 'My plain-clothes man "bought" it at 9:15. Seven cycles in the back of a tempo. Zoya\'s bell with the kite sticker on top. The seller is helping us with our enquiries, as they say.' },
      { speaker: 'zoya', text: 'My baby! ...I\'m posting a picture. AFTER I get home. Without the location. See? I learn.' },
    ],
    takeaways: [
      'Never meet an online seller (or buyer) alone or after dark. If it\'s stolen property, give it to the police.',
      'Keep your cycle\'s bill and frame number; they are its proof of ownership.',
      'Don\'t post where you and your things will be, and when, in real time.',
    ],
    journal: 'Zoya\'s stolen cycle turned up for sale online: "meet near the goods yard after 9 PM". We gave the listing to Constable Jadeja instead. His man "bought" it back with six others. Zoya posted the photo after she got home, without the location.',
  },
];
