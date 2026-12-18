import { Router } from 'express';
import Anthropic from '@anthropic-ai/sdk';
import { NPCS, SKILL_META, SKILLS, saathiCheck, saathiGuard, liveTemplate, saathiFeel, saathiLive, saathiRecap, saathiRewrite, saathiScene, saathiEpisode, saathiStory, type Api, type Lang, type Skill } from '@sajag/shared';
import { config } from '../config';
import { HttpError, parse } from '../http';
import { assertPlayer, requireSession } from '../auth';
import { zAsk, zCheck, zExplain, zFeel, zLive, zRecap, zRewrite, zScene, zEpisode, zStory } from '../schemas';
import { aiLimiter } from '../limits';

const LANG_NAMES: Record<Lang, string> = {
  en: 'English',
  hi: 'Hindi',
  bn: 'Bengali',
  mr: 'Marathi',
  te: 'Telugu',
  ta: 'Tamil',
};

const AI_TIMEOUT_MS = 8000;
const client = config.anthropicKey ? new Anthropic({ apiKey: config.anthropicKey, timeout: AI_TIMEOUT_MS, maxRetries: 1 }) : null;
export const aiEnabled = () => client !== null || !!config.geminiKey || !!config.tokenHarborKey;

function systemPrompt(ageBand: string, language: Lang, persona: string) {
  return [
    `You are ${persona} in Sajag, a game that teaches children aged ${ageBand} about cybersecurity, online safety and digital well-being in India.`,
    `Reply in ${LANG_NAMES[language]}, in simple words suited to a ${ageBand} year old, in at most 80 words. Be warm, encouraging and concrete.`,
    'Stay on online safety, privacy, scams, passwords, cyberbullying, misinformation, responsible AI use and healthy screen habits.',
    'If the question is about anything else, kindly say you can only help with staying safe and healthy online, and suggest a related question.',
    'Never ask for or encourage sharing personal information (full name, address, school, phone, passwords, OTPs, photos).',
    'If the child describes being harmed, threatened, bullied or scared, tell them to talk to a trusted adult right away, and mention the Childline number 1098 and the cyber-crime helpline 1930 (cybercrime.gov.in).',
    'Do not include links other than cybercrime.gov.in. Plain text only, no markdown.',
  ].join('\n');
}

async function callClaude(system: string, user: string, maxTokens = 1024): Promise<string | null> {
  if (!client) return null;
  try {
    // Server-side refusal fallback: a declined request is re-run on a fallback model in the same call.
    const res = await client.beta.messages.create({
      model: config.aiModel,
      max_tokens: maxTokens,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low' },
      system,
      messages: [{ role: 'user', content: user }],
    });
    if (res.stop_reason === 'refusal') return null;
    const text = res.content
      .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text')
      .map((b) => b.text)
      .join('')
      .trim();
    return text || null;
  } catch (e) {
    if (e instanceof Anthropic.APIError) console.warn('AI unavailable:', e.status, e.message);
    else console.warn('AI unavailable:', (e as Error).message);
    return null;
  }
}

/** Gemini through Google's REST API. Same contract as callClaude: the text, or null on any failure. */
async function callGemini(system: string, user: string, maxTokens = 1024): Promise<string | null> {
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.geminiModel)}:generateContent`;
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': config.geminiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        // Room for the model's own thinking on top of the answer.
        generationConfig: { maxOutputTokens: maxTokens + 1024, temperature: 0.7 },
      }),
      signal: AbortSignal.timeout(AI_TIMEOUT_MS),
    });
    if (!r.ok) { console.warn('AI unavailable:', r.status, (await r.text()).slice(0, 200)); return null; }
    const d = (await r.json()) as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
    const text = (d.candidates?.[0]?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? '').join('').trim();
    return text || null;
  } catch (e) {
    console.warn('AI unavailable:', (e as Error).message);
    return null;
  }
}

/** Token Harbor (OpenAI-compatible chat completions). Same contract: the text, or null on any failure. */
async function callTokenHarbor(system: string, user: string, maxTokens = 1024): Promise<string | null> {
  try {
    const r = await fetch(`${config.tokenHarborUrl.replace(/\/+$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${config.tokenHarborKey}` },
      body: JSON.stringify({
        model: config.tokenHarborModel,
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
        max_tokens: maxTokens,
        temperature: 0.8,
      }),
      signal: AbortSignal.timeout(AI_TIMEOUT_MS),
    });
    if (!r.ok) { console.warn('AI unavailable:', r.status, (await r.text()).slice(0, 200)); return null; }
    const d = (await r.json()) as { choices?: { message?: { content?: string | null } }[] };
    // Some reasoning models wrap their thinking in <think> tags before the answer.
    const text = (d.choices?.[0]?.message?.content ?? '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
    return text || null;
  } catch (e) {
    console.warn('AI unavailable:', (e as Error).message);
    return null;
  }
}

/**
 * Token Harbor first, then Gemini, then Claude: whichever keys are set, in that order, falling through to the
 * next one when a call fails. Every call still goes through the Saathi checks.
 */
const callAI = async (system: string, user: string, maxTokens?: number) => {
  if (config.tokenHarborKey) { const t = await callTokenHarbor(system, user, maxTokens); if (t) return t; }
  if (config.geminiKey) { const t = await callGemini(system, user, maxTokens); if (t) return t; }
  return callClaude(system, user, maxTokens);
};

// ---------- Template fallbacks (gameplay never depends on AI) ----------

const EXPLAIN_RIGHT: Record<Skill, string> = {
  phishing: 'Great catch! Fake messages rush you, promise prizes or threaten you. Checking the sender and not clicking the link kept you safe.',
  passwords: 'Well done! Long passphrases and never sharing OTPs keep your accounts locked tight.',
  privacy: 'Nice! Keeping personal details private means strangers cannot find out where you live or study.',
  social_engineering: 'Smart move! Tricksters pretend to be someone you trust. Checking with the real person first stops them.',
  cyberbullying: 'That was kind and brave. Stop, Save, Block, Tell: not replying, saving proof and telling an adult really helps.',
  misinformation: 'Good thinking! Checking the source before believing or forwarding stops rumours from spreading.',
  footprint: 'Wise choice! What you post can stay online for years, so thinking first protects your future self.',
  fraud: 'Spot on! You never need to enter a UPI PIN or pay a fee to receive money or a prize.',
  malware: 'Good call! Apps and files from unofficial sites can hide viruses. Official stores are safer.',
  ai: 'Well done! AI is a helper, not a replacement for your own thinking, and its answers need checking.',
  wellbeing: 'Great balance! Breaks, sleep and time offline keep your mind and body healthy.',
};

const EXPLAIN_WRONG: Record<Skill, string> = {
  phishing: 'This one was a trick. Look for urgency, prizes, spelling mistakes and odd sender addresses, and never click links in unexpected messages.',
  passwords: 'Not quite. Never share passwords or OTPs with anyone, even friends. Use a long passphrase that others cannot guess.',
  privacy: 'Careful! Your address, school, phone number and photos can help strangers find you. Keep them private.',
  social_engineering: 'This was a trick to win your trust. When someone pressures you or asks for secrets, stop and check with a trusted adult.',
  cyberbullying: 'Not the best choice. Replying angrily or sharing hurtful posts makes things worse. Stop, Save, Block, Tell is safer.',
  misinformation: 'This one fooled you. Shocking news with no trusted source is often fake. Check before you believe or forward it.',
  footprint: 'Think again. Posts, photos and comments can be copied and stay online forever, even after you delete them.',
  fraud: 'That was a scam. Real prizes and refunds never ask you to pay a fee or enter your UPI PIN.',
  malware: 'Risky! Free mods and cracked apps often hide malware. Download only from official app stores.',
  ai: 'Not quite. AI can make mistakes and copying its answers is not fair. Use it to learn, then check and write in your own words.',
  wellbeing: 'Hmm. Late-night scrolling and no breaks can hurt sleep and mood. Try a screen-free hour before bed.',
};

const FAQ: { keys: string[]; answer: string }[] = [
  { keys: ['my number', 'phone number', 'address', 'birthday', 'location'], answer: 'Keep your phone number, address, school, birthday and location private, even in class groups. Friends can ask you at school. If someone online keeps asking, tell a trusted adult.' },
  { keys: ['otp', 'one time', 'pin', 'upi'], answer: 'Never share an OTP or UPI PIN with anyone, not even someone saying they are from the bank. You only enter your PIN to send money, never to receive it.' },
  { keys: ['password', 'passphrase'], answer: 'Use a long passphrase of three or four random words, like "mango-kite-river-blue". Use a different one for each account and never share it.' },
  { keys: ['phish', 'email', 'link', 'sms', 'message'], answer: 'Before clicking, ask: Did I expect this? Is it rushing me? Does the sender address look right? When in doubt, open the official app or website yourself instead.' },
  { keys: ['bully', 'bullying', 'troll', 'mean', 'hurt'], answer: 'If someone is mean online: Stop (do not reply), Save (take a screenshot), Block, and Tell a trusted adult. It is never your fault. You can also call 1098.' },
  { keys: ['stranger', 'meet', 'photo', 'picture', 'address'], answer: 'Never share photos, your address or school with people you only know online, and never meet them alone. Tell a trusted adult if someone asks.' },
  { keys: ['fake news', 'forward', 'rumour', 'rumor', 'true'], answer: 'Before forwarding, check: Who made this? Is it on a trusted news site? Is it old? A quick check on a fact-checking site stops rumours.' },
  { keys: ['download', 'app', 'virus', 'mod', 'hack'], answer: 'Download apps only from official stores. Free mods and cracked games often hide viruses that steal accounts.' },
  { keys: ['ai', 'chatgpt', 'chatbot', 'deepfake', 'homework'], answer: 'AI can help you learn, but it can be wrong. Check its answers, write in your own words, and never share personal details with chatbots. Deepfakes can copy faces and voices, so verify surprising videos.' },
  { keys: ['screen', 'sleep', 'game', 'time', 'tired'], answer: 'Take a break every 30 to 45 minutes, keep phones out of the bedroom at night, and mix screen time with play, reading and time with family.' },
  { keys: ['privacy', 'private', 'profile', 'settings'], answer: 'Set your profiles to private, turn off location sharing, and only accept requests from people you know in real life.' },
  { keys: ['scam', 'fraud', 'prize', 'lottery', 'cybercrime', 'report'], answer: 'If something offers a prize you never entered, it is a scam. If money is lost, tell an adult quickly: call 1930 or report at cybercrime.gov.in.' },
];

export function templateExplain(skill: string, correct: boolean): string {
  const s = (SKILLS as readonly string[]).includes(skill) ? (skill as Skill) : 'phishing';
  return (correct ? EXPLAIN_RIGHT : EXPLAIN_WRONG)[s];
}

export function templateAsk(question: string): string {
  const ql = question.toLowerCase();
  let best: { score: number; answer: string } | null = null;
  for (const f of FAQ) {
    const score = f.keys.filter((k) => ql.includes(k)).length;
    if (score > 0 && (!best || score > best.score)) best = { score, answer: f.answer };
  }
  return (
    best?.answer ??
    'That is a good question! I can help with staying safe online: passwords, scams, privacy, cyberbullying, fake news, AI and healthy screen time. Try asking about one of those.'
  );
}

export const aiRouter = Router();
aiRouter.use(requireSession, aiLimiter);

aiRouter.post('/explain', async (req, res) => {
  const body: Api.ExplainReq = parse(zExplain, req.body);
  await assertPlayer(req.accountId!, body.playerId);
  const meta = SKILL_META[body.skill as Skill];
  // Only game text goes in here (no child's words), so the guard's job is the output filter.
  const out: Api.ExplainRes = await saathiGuard('', () => callAI(
    systemPrompt('11-13', body.language, 'Vishal Sir, the friendly computer teacher'),
    [
      `Topic: ${meta ? meta.name.en : body.skill}.`,
      `Scenario: ${body.scenario}`,
      `The child chose: ${body.choice}`,
      `This choice was ${body.correct ? 'the safe one' : 'not safe'}.`,
      `In two or three sentences, explain why${body.correct ? ' it was a good choice' : ' it was risky and what to do instead'}.`,
    ].join('\n'),
  ), templateExplain(body.skill, body.correct));
  res.json(out);
});

/** "Vishal Sir, Computer teacher (...)" from the shared cast, so the reply speaks as that character. */
function persona(npcId: string) {
  const n = NPCS.find((x) => x.id === npcId);
  return n ? `${n.name}, ${n.role}. Personality: ${n.personality}` : 'a friendly teacher at Shri Ram Vidyalaya';
}

aiRouter.post('/ask', async (req, res) => {
  const body: Api.AskReq = parse(zAsk, req.body);
  await assertPlayer(req.accountId!, body.playerId);
  // Saathi guards the free question too: crisis gate, redaction before the model, output filter after.
  const out: Api.AskRes = await saathiGuard(body.question, (q) => callAI(systemPrompt(body.ageBand, body.language, persona(body.npc)), q), templateAsk(body.question));
  res.json(out);
});

// ---------- Saathi: check, say it kindly, Story Studio (see packages/shared/src/saathi.ts) ----------

aiRouter.post('/check', async (req, res) => {
  const body: Api.CheckReq = parse(zCheck, req.body);
  await assertPlayer(req.accountId!, body.playerId);
  const out: Api.CheckRes = await saathiCheck(body, callAI);
  res.json(out);
});

aiRouter.post('/rewrite', async (req, res) => {
  const body: Api.RewriteReq = parse(zRewrite, req.body);
  await assertPlayer(req.accountId!, body.playerId);
  const out: Api.RewriteRes = await saathiRewrite(body, callAI);
  res.json(out);
});

aiRouter.post('/live', async (req, res) => {
  const body: Api.LiveReq = parse(zLive, req.body);
  await assertPlayer(req.accountId!, body.playerId);
  if (!liveTemplate(body.kind)) throw new HttpError(400, 'Unknown situation', 'bad_request');
  const out: Api.LiveRes = await saathiLive(body, callAI);
  res.json(out);
});

aiRouter.post('/scene', async (req, res) => {
  const body: Api.SceneReq = parse(zScene, req.body);
  await assertPlayer(req.accountId!, body.playerId);
  const out: Api.SceneRes = await saathiScene(body, callAI);
  res.json(out);
});

aiRouter.post('/episode', async (req, res) => {
  const body: Api.EpisodeReq = parse(zEpisode, req.body);
  await assertPlayer(req.accountId!, body.playerId);
  if (!liveTemplate(body.kind)) throw new HttpError(400, 'Unknown situation', 'bad_request');
  const out: Api.EpisodeRes = await saathiEpisode(body, callAI);
  res.json(out);
});

aiRouter.post('/feel', async (req, res) => {
  const body: Api.FeelReq = parse(zFeel, req.body);
  await assertPlayer(req.accountId!, body.playerId);
  // What the child typed is used for this answer only and never stored or logged.
  const out: Api.FeelRes = await saathiFeel(body, callAI);
  res.json(out);
});

aiRouter.post('/recap', async (req, res) => {
  const body: Api.RecapReq = parse(zRecap, req.body);
  await assertPlayer(req.accountId!, body.playerId);
  const out: Api.RecapRes = await saathiRecap(body, callAI);
  res.json(out);
});

aiRouter.post('/story', async (req, res) => {
  const body: Api.StoryReq = parse(zStory, req.body);
  await assertPlayer(req.accountId!, body.playerId);
  const out: Api.StoryRes = await saathiStory(body, callAI);
  res.json(out);
});
