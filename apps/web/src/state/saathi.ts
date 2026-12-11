// Saathi in the game world: what friends reply when you message them, the events a message creates,
// and Story Studio episodes. Pure functions over world flags; GamePage does the wiring.
//   ep:<id> = JSON {t: title, k: topic, g: 1 when the safe ending was chosen, d: game day}
import { checkText, gradeCompose, hasCrisis, type AssessmentEvent, type ComposeGoal, type Skill, type StoryTopic, type WorldState } from '@sajag/shared';
import type { SendHow } from '../ui/phone/Saathi';
import { scriptById } from './phone';

type Flags = WorldState['flags'];
type Ev = Omit<AssessmentEvent, 'id' | 'playerId' | 'ts' | 'source'>;

const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];

/** Events for how a message was sent. Never contains the message text. */
export function sendEvents(how: SendHow): Ev[] {
  switch (how) {
    case 'softened': return [{ scenarioId: 'kind:softened', skill: 'cyberbullying', outcome: 'correct', quality: 1, difficulty: 2, detail: 'Changed a hurtful message before sending it (Saathi)' }];
    case 'hurtful': return [{ scenarioId: 'kind:hurtful', skill: 'cyberbullying', outcome: 'incorrect', quality: 0, difficulty: 2, detail: 'Sent a hurtful message after Saathi\'s warning' }];
    case 'private_kept': return [{ scenarioId: 'kind:private_kept', skill: 'privacy', outcome: 'correct', quality: 1, difficulty: 1, detail: 'Removed private details before sending (Saathi)' }];
    case 'private_shared': return [{ scenarioId: 'kind:private_shared', skill: 'privacy', outcome: 'incorrect', quality: 0, difficulty: 1, detail: 'Shared private details in a chat after Saathi\'s warning' }];
    default: return [];
  }
}

const GOAL_SKILL: Record<ComposeGoal, Skill> = { support: 'cyberbullying', calm: 'cyberbullying', correct: 'misinformation', private: 'privacy' };
const GOAL_NAME: Record<ComposeGoal, string> = { support: 'support a friend', calm: 'calm a fight', correct: 'correct a rumour', private: 'keep details private' };

/** Grades a reply task. Returns the flag to save, the event, and the result. */
export function gradeTask(taskId: string, text: string) {
  const sc = scriptById(taskId);
  if (!sc?.compose) return null;
  const goal = sc.compose.goal;
  const g = gradeCompose(text, goal);
  const ev: Ev = {
    scenarioId: `kind:reply:${taskId}`, skill: sc.skill ?? GOAL_SKILL[goal], outcome: g.ok ? 'correct' : 'incorrect', quality: g.quality, difficulty: 2,
    detail: `Reply task (${GOAL_NAME[goal]}): ${g.ok ? 'written well' : 'needs practice'}`,
  };
  return { flag: { ['pw:' + taskId]: JSON.stringify({ ok: g.ok, f: g.feedback }) }, ev, ok: g.ok };
}

/** What comes back after you message someone. */
const TASK_REPLY: Record<string, { ok: string; no: string }> = {
  k_zoya_low: { ok: '🥹 thank you. really. I\'m going to keep drawing. for me, not for them ✏️💛', no: 'oh. ok.' },
  k_kabir_savage: { ok: 'Kabir: ...fine. you\'re right 😤 reporting it and telling Divyesh Sir tomorrow. still angry tho\nZoya: thank you both 💛', no: 'Kabir: hmm 🤔\nAnanya: Let\'s just report it and tell Divyesh Sir. Fighting back makes it worse.' },
  k_dadaji_van: { ok: 'Sent! 👍 Sharma aunty said sorry to everyone. Verma uncle asked who taught me to check. I said: my grandchild 😎🙏', no: 'Beta, I am confused 😅 Is it true or not? I will ask your Papa.' },
  p_rohan_sorry: { ok: 'thanks. really. maybe I\'ll tell you soon. 🪁', no: 'ok' },
  k_class_directory: { ok: 'Monitor Harsh: ok ok privacy police 😅 deleting the addresses. good point actually\nAnanya: Thank you! 🙏', no: 'Monitor Harsh: added you to the list ✅' },
};
const POOL: Record<string, string[]> = {
  maa: ['❤️', 'Ok beta 😊', 'Come home on time! 🍱', '👍 Love you'],
  papa: ['👍', 'Ok beta.', '😊👍'],
  didi: ['ok 💜', 'lol', 'why are you texting me 💀 (love you)'],
  dadaji: ['🙏👍🌸', 'Jai Shri Krishna beta 🙏', '👍👍👍'],
  zoya: ['😄', 'haha yes!!', '🎨✨'],
  kabir: ['😂👍', 'bro 😂', 'LOL ok'],
  ananya: ['Noted 🙂', 'Agreed.', '👍'],
  rohan: ['🪁', 'ok :)', '👍'],
  crew: ['Zoya: 🙌', 'Kabir: 👍👍', 'Ananya: 🙂'],
  vishal: ['👍 - Vishal Sir'],
  divyesh: ['Noted. - D.S.'],
};
const HURT: Record<string, string> = {
  maa: 'Beta... that hurt. Let\'s talk when you\'re home.', papa: 'I don\'t like how you are talking. We\'ll talk tonight.', didi: 'wow. ok. 😶',
  dadaji: '🙁', zoya: 'that really hurt. 😔', kabir: 'bro what. not cool 😶', ananya: 'That was unkind.', rohan: '...ok.', crew: 'Ananya: Hey. That\'s not okay.\nZoya: 😔',
};

/** The reply someone sends back, or null (big groups and some contacts don't answer every message). */
export function replyFor(threadId: string, text: string, how: SendHow, task?: { id: string; ok: boolean }): string | null {
  if (task && TASK_REPLY[task.id]) return task.ok ? TASK_REPLY[task.id].ok : TASK_REPLY[task.id].no;
  if (hasCrisis(checkText(text, 'me'))) {
    return threadId === 'maa' || threadId === 'papa' || threadId === 'dadaji'
      ? 'Beta, I\'m here. Come sit with me, we\'ll talk. Nothing you say will make me angry. ❤️'
      : 'hey... are you okay?? 💛 please talk to your Maa or Papa today. or call 14416. I\'m here, ok?';
  }
  if (how === 'hurtful') return HURT[threadId] ?? null;
  const pool = POOL[threadId];
  return pool ? pick(pool) : null;
}

/** Mood change for the player's own wellbeing meter. */
export const moodFor = (how: SendHow, taskOk?: boolean) => (how === 'hurtful' ? -5 : how === 'softened' ? 3 : taskOk === true ? 4 : taskOk === false ? -1 : 1);

/** The event for checking a message with Saathi (counted once per message, only when there was something to notice). */
export function checkEvent(messageId: string, verdict: string, flagKinds: string[]): Ev | null {
  if (verdict === 'kind' || verdict === 'okay') return null;
  const sc = scriptById(messageId);
  const k = flagKinds[0];
  const skill: Skill = sc?.skill ?? (k === 'bullying' ? 'cyberbullying' : k === 'misinformation' ? 'misinformation' : k === 'scam' ? 'phishing'
    : k === 'unsafe_contact' ? 'social_engineering' : k === 'personal' ? 'privacy' : 'wellbeing');
  return { scenarioId: 'kind:check', skill, outcome: 'correct', quality: 1, difficulty: 1, detail: `Checked a message with Saathi before acting (${verdict})` };
}

// ---------- Story Studio ----------

export interface Episode { id: string; title: string; topic: StoryTopic; good: boolean; day: number }
export function episodes(flags: Flags): Episode[] {
  const out: Episode[] = [];
  for (const [k, v] of Object.entries(flags)) {
    if (!k.startsWith('ep:') || typeof v !== 'string') continue;
    try { const d = JSON.parse(v); out.push({ id: k.slice(3), title: String(d.t ?? ''), topic: d.k, good: !!d.g, day: Number(d.d) || 0 }); } catch { /* ignore */ }
  }
  return out.sort((a, b) => b.day - a.day);
}
export const canPostEpisode = (flags: Flags, day: number) => !episodes(flags).some((e) => e.day === day);
/** Subscribers each episode brings (a safe ending is more popular with parents and teachers). */
export const episodeSubs = (good: boolean) => (good ? 40 : 15);
export const episodeSubsTotal = (flags: Flags) => episodes(flags).reduce((n, e) => n + episodeSubs(e.good), 0);
const TOPIC_SKILL: Record<StoryTopic, Skill> = { cyberbullying: 'cyberbullying', misinformation: 'misinformation', privacy: 'privacy', wellbeing: 'wellbeing', phishing: 'phishing' };
export function episodeEvent(topic: StoryTopic, good: boolean, title: string): Ev {
  return { scenarioId: `story:${topic}`, skill: TOPIC_SKILL[topic], outcome: good ? 'correct' : 'incorrect', quality: good ? 1 : 0.3, difficulty: 1, detail: `Story Studio episode "${title.slice(0, 60)}": ${good ? 'chose the safe ending' : 'chose a risky ending'}` };
}
export const episodeCrewMessage = (title: string, good: boolean) => good
  ? `Zoya: new episode "${title}" is UP 🎬🔥\nAnanya: Three teachers shared it already.\nKabir: my mom commented "very nice beta" 💀`
  : `Zoya: episode "${title}" is up 🎬\nAnanya: Some comments are asking why the ending was the risky one. Next time let\'s show the safe choice?`;
