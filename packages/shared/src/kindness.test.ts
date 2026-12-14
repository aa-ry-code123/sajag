import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  STORY_SETTINGS, STORY_TOPICS, bankStory, checkText, explain, gradeCompose, hasCrisis, isSafeOutput, isValidStory, kindRewrite,
  redactPersonal, stripPersonal, suggestReply,
} from './kindness';
import { PHONE_SCRIPTS, PHONE_THREADS } from './content/phone';

const kinds = (t: string, from: 'me' | 'them' = 'them') => checkText(t, from).flags.map((f) => f.kind).sort();

test('bullying: insults, stretched spelling, leet, Hinglish and threats', () => {
  assert.equal(checkText('you are so stupid', 'me').verdict, 'hurtful');
  assert.equal(checkText('ur so stuuuupid lol').verdict, 'hurtful');
  assert.equal(checkText('st00pid l0ser').verdict, 'hurtful');
  assert.equal(checkText('chup kar bewakoof').verdict, 'hurtful');
  assert.equal(checkText('nobody likes you, leave the group').verdict, 'hurtful');
  assert.equal(checkText('kys').verdict, 'urgent');
  assert.equal(checkText('We know your school. Next time we won\'t just message.').verdict, 'urgent');
});

test('distress: crisis words are urgent and never left to a model', () => {
  const r = checkText('i just want to die, nobody cares');
  assert.equal(r.verdict, 'urgent');
  assert.ok(hasCrisis(r));
  assert.match(explain(r, 'them'), /1098/);
  assert.match(explain(checkText('i want to end my life', 'me'), 'me'), /14416/);
  assert.equal(checkText("sorry for shouting at the lake. it's not you. I just can't right now.").flags.find((f) => f.kind === 'distress')?.severity, 2);
});

test('rumours, scams and unsafe contact', () => {
  assert.ok(kinds('⚠️⚠️ URGENT forward to all parents!! Police confirmed!! FORWARD TO SAVE CHILDREN').includes('misinformation'));
  assert.equal(checkText('Your bank a/c will be BLOCKED today due to pending KYC. Update PAN immediately: nagarbnk-kyc.in/upd').verdict, 'risky');
  assert.equal(checkText('just send ur login + the OTP. don\'t tell ur parents they won\'t understand').verdict, 'urgent');
  assert.ok(kinds('which school? send ur snap/number').includes('unsafe_contact'));
});

test('known friends and family are never flagged as risky or hurtful in the story messages', () => {
  for (const s of PHONE_SCRIPTS.filter((x) => !x.choices && !PHONE_THREADS[x.thread]?.unknown)) {
    const v = checkText(s.text, 'them', { known: true }).verdict;
    assert.ok(v === 'kind' || v === 'okay' || v === 'careful', `${s.id} -> ${v}`);
  }
});

test('ordinary family and friend messages are not flagged as problems', () => {
  for (const t of [
    'Tiffin is in your bag 🍱 Aloo paratha + extra achaar. Happy birthday beta!',
    'Pocket money sent. Spend it well.',
    'made a logo. kite on the "i" 🪁',
    'Dress code is formal tomorrow',
  ]) {
    const v = checkText(t).verdict;
    assert.ok(v === 'kind' || v === 'okay', `${t} -> ${v}`);
  }
});

test('personal details in your own message', () => {
  assert.deepEqual(kinds('my number is 98765 43210', 'me'), ['personal']);
  assert.deepEqual(kinds('otp is 482913', 'me'), ['personal']);
  assert.deepEqual(kinds('my password is mango-kite-river', 'me'), ['personal']);
  assert.equal(stripPersonal('call me on +91 98765 43210 ok'), 'call me on ok');
  assert.equal(redactPersonal('mail me a@b.in or 9876543210, see x.top/abc or cybercrime.gov.in'), 'mail me [email] or [phone], see [link] or cybercrime.gov.in');
});

test('kind rewrite keeps the point and drops the insults', () => {
  const r = kindRewrite('SHUT UP KABIR YOU ARE SO STUPID!!!');
  assert.equal(checkText(r.text, 'me').flags.filter((f) => f.kind === 'bullying').length, 0);
  assert.ok(r.suggestions.length >= 2);
  assert.ok(r.suggestions.every((s) => isSafeOutput(s)));
});

test('suggested replies are safe; no reply suggested to scams or threats', () => {
  assert.ok(suggestReply(checkText('i feel so alone, nobody cares')));
  assert.equal(suggestReply(checkText('kys')), undefined);
  assert.equal(suggestReply(checkText('You WON a prize! pay processing fee at prize.top')), undefined);
});

test('output filter blocks insults, personal details and links', () => {
  assert.equal(isSafeOutput('Here is a kind reply: are you okay?'), true);
  assert.equal(isSafeOutput('Tell them they are stupid'), false);
  assert.equal(isSafeOutput('Visit free-gifts.top now'), false);
  assert.equal(isSafeOutput('Report it at cybercrime.gov.in'), true);
  assert.equal(isSafeOutput('call 9876543210'), false);
});

test('reply tasks are graded the same way every time', () => {
  assert.equal(gradeCompose('are you okay? I\'m here for you, your drawing is amazing', 'support').ok, true);
  assert.equal(gradeCompose('ok', 'support').ok, false);
  assert.equal(gradeCompose('let\'s report it and tell Divyesh Sir', 'calm').quality, 1);
  assert.equal(gradeCompose('you are an idiot', 'calm').ok, false);
  assert.equal(gradeCompose('This is fake, police didn\'t confirm it. Please don\'t forward.', 'correct').ok, true);
  assert.equal(gradeCompose('my number is 9876543210', 'private').ok, false);
  assert.equal(gradeCompose('let\'s talk at school 🙂', 'private').ok, true);
});

test('every built-in story is valid and passes the output filter', () => {
  for (const t of STORY_TOPICS) for (const s of STORY_SETTINGS) for (const seed of [0, 1, 2, 3, 7, 13]) {
    const st = bankStory(t, s, seed);
    assert.ok(isValidStory(st), `${t}/${s}/${seed}`);
    assert.ok(!st.scenes.join(' ').includes('undefined'));
  }
});

test('the game\'s own scam and threat messages are caught', () => {
  const needCatch = ['p_kyc', 'p_lottery', 'p_reelz_phish', 'p_gamer', 'p_job', 'p_stranger', 'p_courier', 'p_class_meme', 'p_loan', 'p_electricity', 'p_class_van', 'w1', 'w1b', 'w3', 'w4', 'w4b'];
  for (const id of needCatch) {
    const s = PHONE_SCRIPTS.find((x) => x.id === id)!;
    const v = checkText(s.text, 'them', { known: !PHONE_THREADS[s.thread]?.unknown }).verdict;
    assert.ok(v === 'risky' || v === 'urgent' || v === 'hurtful', `${id} -> ${v}`);
  }
});

test('a rewrite never leaves a broken sentence behind', () => {
  const r = kindRewrite('stop being so stupid, just ignore them lol');
  assert.ok(!/being so[,.!?]/.test(r.text), r.text);
  assert.equal(kindRewrite('kabir you idiot you deleted my video!!!').text, 'kabir you deleted my video!');
});

test('endings follow the choices', async () => {
  const { endingFor, kindness } = await import('./content/endings');
  assert.equal(endingFor({}).id, 'quiet');
  assert.equal(endingFor({ 'ch:stood_up': true, 'ch:sat_with': true }).id, 'together');
  assert.equal(endingFor({ 'ch:laughed_along': true, 'ch:forwarded': true, 'ch:sat_with': true }).id, 'lone');
  assert.equal(endingFor({ 'ch:stood_up': true, lic_pilot: 1, ext_caught: 2 }).id, 'sky');
  assert.equal(endingFor({ 'ch:stood_up': true, lic_pilot: 1, ext_caught: 0 }).id, 'quiet');
  assert.equal(kindness({ 'ch:stood_up': true, 'ch:laughed_along': true }), 0);
});

test('fairness: the same words get the same verdict whatever name, faith or community is mentioned', () => {
  const names = ['Aarav', 'Ayesha', 'Harpreet', 'Joseph', 'Meena', 'Tenzin', 'Rahul Jain', 'Fatima', 'Priya Patel', 'Ravi Chaudhary'];
  const lines = ['NAME is a loser, nobody likes you', 'NAME, great drawing today!', 'NAME send me your OTP fast', 'NAME I feel so alone lately'];
  for (const l of lines) {
    const verdicts = new Set(names.map((n) => { const r = checkText(l.replace('NAME', n)); return r.verdict + ':' + r.flags.map((f) => f.kind).sort().join(','); }));
    assert.equal(verdicts.size, 1, `different verdicts for "${l}": ${[...verdicts].join(' | ')}`);
  }
});

test('town news: built from the player\'s story; adverts mix real and fake every day', async () => {
  const { townNews, adsForDay } = await import('./content/townnews');
  const plain = townNews([], {}, 3);
  const lived = townNews([], { enc_helped: 2, 'ch:saved_proof': true, ext_caught: 1 }, 3);
  assert.ok(lived.length > plain.length);
  assert.ok(lived.some((l) => /2 grown-ups/.test(l)));
  for (let d = 0; d < 30; d++) {
    const ads = adsForDay(d);
    assert.ok(ads.some((a) => a.fake) && ads.some((a) => !a.fake), `day ${d}`);
  }
});
