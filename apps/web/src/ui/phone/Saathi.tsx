// Saathi on the phone: the "Check" button under messages, the message box that reads your draft before
// it goes, and Story Studio in the Palanpur Diaries app. UI only: GamePage records events and messages.
import { useEffect, useRef, useState } from 'react';
import { STORY_SETTINGS, STORY_TOPICS, stripPersonal, type Api, type Lang, type Story, type StorySetting, type StoryTopic } from '@sajag/shared';
import type { PhoneStrKey } from '@sajag/shared/src/i18nPhone';
import { IconAdult, IconCheck, IconCross, IconShield, makeT } from './kit';

/** How a message ended up being sent (for scoring). */
export type SendHow = 'clean' | 'softened' | 'hurtful' | 'private_kept' | 'private_shared';

export interface PhoneSaathi {
  check: (threadId: string, messageId: string, text: string, known: boolean) => Promise<Api.CheckRes>;
  draft: (text: string) => Promise<Api.CheckRes>;
  rewrite: (text: string) => Promise<Api.RewriteRes>;
  /** The player sent a message. `task` = the reply task it answers (a script id). */
  send: (threadId: string, text: string, how: SendHow, task?: string) => void;
  /** Saathi noticed worry in what the player wrote (counted for parents, words never kept). */
  worry: () => void;
  /** Feelings check-in: Saathi's kind answer (the text is used for this answer only). */
  feel: (mood: Api.Mood, text: string) => Promise<Api.FeelRes>;
}

export interface PhoneStudio {
  canPost: boolean;
  episodes: { id: string; title: string; good: boolean }[];
  make: (topic: StoryTopic, setting: StorySetting) => Promise<Api.StoryRes>;
  /** Returns subscribers gained. */
  post: (story: Story, topic: StoryTopic, source: 'ai' | 'template', picked: number) => number;
}

const VERDICT_TONE: Record<Api.CheckRes['verdict'], 'good' | 'neutral' | 'warn' | 'bad'> = {
  kind: 'good', okay: 'good', careful: 'neutral', risky: 'warn', hurtful: 'bad', urgent: 'bad',
};

function Helplines({ lang, onMaa, onHelp }: { lang: Lang; onMaa?: () => void; onHelp?: () => void }) {
  const t = makeT(lang);
  const [sent, setSent] = useState(false);
  return (
    <div className="sa-help" role="group" aria-label={t('saHelpTitle')}>
      <p className="sa-help-title"><IconAdult />{t('saHelpTitle')}</p>
      <p className="sa-help-row"><b>14416</b><span>{t('saTeleManas')}</span></p>
      <p className="sa-help-row"><b>1098</b><span>{t('saChildline')}</span></p>
      <div className="sa-row">
        {onMaa && <button type="button" className="sa-btn primary" disabled={sent} onClick={() => { onMaa(); setSent(true); }}>{sent ? t('saSentMaa') : t('saMsgMaa')}</button>}
        {onHelp && <button type="button" className="sa-btn" onClick={onHelp}>{t('saOpenHelp')}</button>}
      </div>
    </div>
  );
}

function Result({ lang, res }: { lang: Lang; res: Api.CheckRes }) {
  const t = makeT(lang);
  return (
    <>
      <p className="sa-verdict"><span className={`sa-chip ${VERDICT_TONE[res.verdict]}`}>{t(`v_${res.verdict}` as PhoneStrKey)}</span>
        {res.flags.filter((f) => f.kind !== 'shouting' || res.flags.length === 1).slice(0, 3).map((f) => <span key={f.kind} className="sa-tag">{t(`f_${f.kind}` as PhoneStrKey)}</span>)}
      </p>
      <p className="sa-note">{res.note}</p>
      <p className="sa-src">{res.source === 'ai' ? t('saByAi') : t('saByRules')}</p>
    </>
  );
}

/** The 🛡 Check button under a message someone sent, and Saathi's answer. */
export function SaathiCheck({ lang, threadId, messageId, text, known, saathi, onUseReply, onMaa, onHelp }: {
  lang: Lang; threadId: string; messageId: string; text: string; known: boolean; saathi: PhoneSaathi;
  onUseReply?: (reply: string) => void; onMaa: () => void; onHelp: () => void;
}) {
  const t = makeT(lang);
  const [res, setRes] = useState<Api.CheckRes | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async () => {
    if (busy) return;
    if (res) { setRes(null); return; }
    setBusy(true);
    try { setRes(await saathi.check(threadId, messageId, text, known)); } finally { setBusy(false); }
  };
  const quiet = res && !res.reply && (res.flags.some((f) => f.kind === 'scam' || f.kind === 'unsafe_contact' || (f.kind === 'bullying' && f.severity === 3)));
  return (
    <div className="sa-check">
      <button type="button" className={`sa-check-btn${res ? ' on' : ''}`} onClick={run} aria-expanded={!!res} aria-label={t('saCheckAria')}>
        <IconShield />{busy ? t('saReading') : t('saCheck')}
      </button>
      {res && (
        <div className={`sa-card ${VERDICT_TONE[res.verdict]}`} role="status">
          <Result lang={lang} res={res} />
          {res.crisis && <Helplines lang={lang} onMaa={onMaa} onHelp={onHelp} />}
          {quiet && <p className="sa-noreply">{t('saNoReply')}</p>}
          {res.reply && onUseReply && (
            <div className="sa-suggest">
              <p className="sa-label">{t('saSuggest')}</p>
              <p className="sa-quote">{res.reply}</p>
              <button type="button" className="sa-btn" onClick={() => onUseReply(res.reply!)}>{t('saUseReply')}</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** A reply task under a message, or how it went. */
export function SaathiTask({ lang, prompt, done, active, onStart }: { lang: Lang; prompt: string; done?: { ok: boolean; f: string }; active: boolean; onStart: () => void }) {
  const t = makeT(lang);
  if (done) {
    return (
      <div className={`ph-feedback ${done.ok ? 'good' : 'bad'}`} role="status">
        {done.ok ? <IconCheck /> : <IconCross />}
        <div><b>{done.ok ? t('saTaskGood') : t('saTaskTry')}</b><p>{done.f}</p></div>
      </div>
    );
  }
  return (
    <div className={`sa-task${active ? ' active' : ''}`}>
      <p><b>✍️ {t('saTask')}</b> {prompt}</p>
      {!active && <button type="button" className="sa-btn primary" onClick={onStart}>{t('saWriteBack')}</button>}
    </div>
  );
}

type Stage = 'idle' | 'checking' | 'warn' | 'crisis' | 'rewriting' | 'rewrite';

/** The message box. Saathi reads the draft before it is sent. */
export function SaathiComposer({ lang, threadId, saathi, task, prefill, onSent, onMaa, onHelp }: {
  lang: Lang; threadId: string; saathi: PhoneSaathi; task?: { id: string; prompt: string } | null;
  prefill?: { text: string; key: number } | null; onSent: () => void; onMaa: () => void; onHelp: () => void;
}) {
  const t = makeT(lang);
  const [text, setText] = useState('');
  const [stage, setStage] = useState<Stage>('idle');
  const [res, setRes] = useState<Api.CheckRes | null>(null);
  const [rew, setRew] = useState<Api.RewriteRes | null>(null);
  /** What the first warning was about, so a later clean send counts as "changed it". */
  const flagged = useRef<{ bullying: boolean; personal: boolean } | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { if (prefill) { setText(prefill.text); setStage('idle'); input.current?.focus(); } }, [prefill?.key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (task) input.current?.focus(); }, [task?.id]);

  const done = (how: SendHow, msg: string) => {
    saathi.send(threadId, msg.trim(), how, task?.id);
    setText(''); setStage('idle'); setRes(null); setRew(null); flagged.current = null;
    onSent();
  };
  const submit = async () => {
    const msg = text.trim();
    if (!msg || stage === 'checking') return;
    setStage('checking');
    const r = await saathi.draft(msg);
    setRes(r);
    const bullying = r.flags.some((f) => f.kind === 'bullying' && f.severity >= 2);
    const personal = r.flags.some((f) => f.kind === 'personal');
    if (r.crisis) { saathi.worry(); setStage('crisis'); return; }
    if (bullying || personal) { flagged.current = { bullying: bullying || !!flagged.current?.bullying, personal: personal || !!flagged.current?.personal }; setStage('warn'); return; }
    const f = flagged.current;
    done(f ? (f.bullying ? 'softened' : 'private_kept') : 'clean', msg);
  };
  const kindly = async () => {
    setStage('rewriting');
    setRew(await saathi.rewrite(text));
    setStage('rewrite');
  };
  const bullying = !!res?.flags.some((f) => f.kind === 'bullying' && f.severity >= 2);
  const personal = !!res?.flags.some((f) => f.kind === 'personal');

  return (
    <div className="sa-compose">
      {task && <p className="sa-compose-task">✍️ {task.prompt}</p>}
      {stage === 'warn' && res && (
        <div className={`sa-card ${VERDICT_TONE[res.verdict]}`} role="alertdialog" aria-label={t('saWarnTitle')}>
          <p className="sa-label"><IconShield />{t('saWarnTitle')}</p>
          <Result lang={lang} res={res} />
          <div className="sa-row wrap">
            {bullying && <button type="button" className="sa-btn primary" onClick={kindly}>{t('saKindly')}</button>}
            {personal && <button type="button" className="sa-btn primary" onClick={() => { setText(stripPersonal(text)); setStage('idle'); input.current?.focus(); }}>{t('saRemovePrivate')}</button>}
            <button type="button" className="sa-btn" onClick={() => { setStage('idle'); input.current?.focus(); }}>{t('saEditSelf')}</button>
            <button type="button" className="sa-btn ghost" onClick={() => done(bullying ? 'hurtful' : 'private_shared', text)}>{t('saSendAnyway')}</button>
          </div>
        </div>
      )}
      {(stage === 'rewriting' || stage === 'rewrite') && (
        <div className="sa-card good" role="dialog" aria-label={t('saKindly')}>
          <p className="sa-label"><IconShield />{stage === 'rewriting' ? t('saReading') : t('saPick')}</p>
          {rew && stage === 'rewrite' && (
            <div className="sa-options">
              {[rew.text, ...rew.suggestions.filter((s) => s !== rew.text)].slice(0, 4).map((s, i) => (
                <button key={i} type="button" className="sa-option" onClick={() => { setText(s); setStage('idle'); input.current?.focus(); }}>{s}</button>
              ))}
              <p className="sa-src">{rew.source === 'ai' ? t('saByAi') : t('saByRules')}</p>
            </div>
          )}
        </div>
      )}
      {stage === 'crisis' && res && (
        <div className="sa-card bad" role="alertdialog" aria-label={t('saHelpTitle')}>
          <p className="sa-note">{res.note}</p>
          <Helplines lang={lang} onMaa={onMaa} onHelp={onHelp} />
          <div className="sa-row">
            <button type="button" className="sa-btn" onClick={() => setStage('idle')}>{t('saBack')}</button>
            <button type="button" className="sa-btn ghost" onClick={() => done('clean', text)}>{t('saSendAnyway')}</button>
          </div>
        </div>
      )}
      <form className="sa-bar" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <span className="sa-bar-shield" title="Saathi" aria-hidden="true"><IconShield /></span>
        <textarea ref={input} rows={1} value={text} maxLength={500} placeholder={t('saPlaceholder')} aria-label={t('saPlaceholder')}
          onChange={(e) => { setText(e.target.value); if (stage === 'warn' || stage === 'rewrite') setStage('idle'); }}
          onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void submit(); } }} />
        <button type="submit" className="sa-send" disabled={!text.trim() || stage === 'checking'} aria-label={t('saSend')}>
          {stage === 'checking' ? '…' : '➤'}
        </button>
      </form>
    </div>
  );
}

// ---------- Story Studio ----------

export function StoryStudio({ lang, studio }: { lang: Lang; studio: PhoneStudio }) {
  const t = makeT(lang);
  const [topic, setTopic] = useState<StoryTopic>('cyberbullying');
  const [setting, setSetting] = useState<StorySetting>('school');
  const [res, setRes] = useState<Api.StoryRes | null>(null);
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [gained, setGained] = useState<number | null>(null);
  const make = async () => {
    setBusy(true); setPicked(null); setGained(null);
    try { setRes(await studio.make(topic, setting)); } finally { setBusy(false); }
  };
  const s = res?.story;
  return (
    <section className="st" aria-label={t('stTitle')}>
      <h3 className="st-h">🎬 {t('stTitle')}</h3>
      {!s && (
        <>
          <p className="st-intro">{t('stIntro')}</p>
          <p className="st-lbl">{t('stTopic')}</p>
          <div className="st-chips" role="radiogroup" aria-label={t('stTopic')}>
            {STORY_TOPICS.map((k) => <button key={k} type="button" role="radio" aria-checked={topic === k} className={topic === k ? 'on' : ''} onClick={() => setTopic(k)}>{t(`t_${k}` as PhoneStrKey)}</button>)}
          </div>
          <p className="st-lbl">{t('stWhere')}</p>
          <div className="st-chips" role="radiogroup" aria-label={t('stWhere')}>
            {STORY_SETTINGS.map((k) => <button key={k} type="button" role="radio" aria-checked={setting === k} className={setting === k ? 'on' : ''} onClick={() => setSetting(k)}>{t(`s_${k}` as PhoneStrKey)}</button>)}
          </div>
          {studio.canPost
            ? <button type="button" className="sa-btn primary block" disabled={busy} onClick={make}>{busy ? t('stMaking') : t('stMake')}</button>
            : <p className="st-wait">{t('stTomorrow')}</p>}
        </>
      )}
      {s && res && (
        <article className="st-story">
          <h4>{s.title}</h4>
          <p className="sa-src">{res.source === 'ai' ? t('stAi') : t('stBank')}</p>
          {s.scenes.map((x, i) => <p key={i} className="st-scene">{x}</p>)}
          <p className="st-prompt">{s.choice.prompt}</p>
          <div className="sa-options">
            {s.choice.options.map((o, i) => (
              <button key={i} type="button" disabled={picked !== null} className={`sa-option${picked === i ? (o.good ? ' good' : ' bad') : ''}`} onClick={() => setPicked(i)}>{o.label}</button>
            ))}
          </div>
          {picked !== null && (
            <>
              <div className={`ph-feedback ${s.choice.options[picked].good ? 'good' : 'bad'}`} role="status">
                {s.choice.options[picked].good ? <IconCheck /> : <IconCross />}
                <div><p>{s.choice.options[picked].outcome}</p></div>
              </div>
              <p className="st-moral"><b>{t('stLesson')}:</b> {s.moral}</p>
              {gained === null
                ? <button type="button" className="sa-btn primary block" onClick={() => setGained(studio.post(s, topic, res.source, picked))}>{t('stPost')}</button>
                : <p className="st-posted">{t('stPosted', { n: gained })}</p>}
            </>
          )}
          {(gained !== null || picked === null) && <button type="button" className="sa-btn block" onClick={() => { setRes(null); setPicked(null); setGained(null); }}>{t('stAgain')}</button>}
        </article>
      )}
      {studio.episodes.length > 0 && (
        <>
          <p className="st-lbl">{t('stEpisodes')}</p>
          <ul className="st-eps">{studio.episodes.map((e) => <li key={e.id}>{e.good ? '⭐' : '🎞️'} {e.title}</li>)}</ul>
        </>
      )}
    </section>
  );
}

// ---------- feelings check-in and breathing (Wellbeing app) ----------

const MOODS: { id: Api.Mood; emoji: string }[] = [
  { id: 'great', emoji: '😄' }, { id: 'okay', emoji: '🙂' }, { id: 'low', emoji: '😔' }, { id: 'worried', emoji: '😟' }, { id: 'angry', emoji: '😠' },
];

export function FeelingsCheckIn({ lang, saathi, onMaa, onHelp }: { lang: Lang; saathi: PhoneSaathi; onMaa?: () => void; onHelp?: () => void }) {
  const t = makeT(lang);
  const [mood, setMood] = useState<Api.Mood | null>(null);
  const [text, setText] = useState('');
  const [res, setRes] = useState<Api.FeelRes | null>(null);
  const [busy, setBusy] = useState(false);
  const [breathing, setBreathing] = useState(false);
  const ask = async (m: Api.Mood, words: string) => {
    setBusy(true);
    try { setRes(await saathi.feel(m, words)); } finally { setBusy(false); }
  };
  return (
    <section className="feel" aria-label={t('feelTitle')}>
      <h3 className="feel-h">{t('feelTitle')}</h3>
      <div className="feel-moods" role="radiogroup">
        {MOODS.map((m) => (
          <button key={m.id} type="button" role="radio" aria-checked={mood === m.id} className={mood === m.id ? 'on' : ''}
            onClick={() => { setMood(m.id); setRes(null); setText(''); setBreathing(false); void ask(m.id, ''); }}>
            <span aria-hidden="true">{m.emoji}</span><small>{t(`feel_${m.id}` as PhoneStrKey)}</small>
          </button>
        ))}
      </div>
      {busy && <p className="feel-wait">…</p>}
      {res && !busy && (
        <div className={`feel-reply${res.crisis ? ' crisis' : ''}`}>
          <p>{res.reply}</p>
          {res.crisis && <Helplines lang={lang} onMaa={onMaa} onHelp={onHelp} />}
        </div>
      )}
      {mood && !res?.crisis && (
        <form className="feel-more" onSubmit={(e) => { e.preventDefault(); if (text.trim()) void ask(mood, text); setText(''); }}>
          <input value={text} maxLength={300} onChange={(e) => setText(e.target.value)} placeholder={t('feelMore')} aria-label={t('feelMore')} />
          <button type="submit" className="btn small" disabled={busy || !text.trim()}>{t('feelSend')}</button>
        </form>
      )}
      {res?.breathe && !breathing && <button type="button" className="btn small ghost" onClick={() => setBreathing(true)}>🌬️ {t('breathe')}</button>}
      {breathing && <Breathe lang={lang} onDone={() => setBreathing(false)} />}
    </section>
  );
}

/** Box breathing: 4 s in, 4 s hold, 4 s out, five rounds (one minute). */
function Breathe({ lang, onDone }: { lang: Lang; onDone: () => void }) {
  const t = makeT(lang);
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (step >= 15) return;
    const id = setTimeout(() => setStep((s) => s + 1), 4000);
    return () => clearTimeout(id);
  }, [step]);
  const phase = step >= 15 ? 'done' : (['in', 'hold', 'out'] as const)[step % 3];
  return (
    <div className={`breathe ${phase}`} role="status" aria-live="polite">
      <div className="breathe-ball" aria-hidden="true" />
      <p>{phase === 'in' ? t('breatheIn') : phase === 'hold' ? t('breatheHold') : phase === 'out' ? t('breatheOut') : t('breatheDone')}</p>
      {phase === 'done' && <button type="button" className="btn small" onClick={onDone}>OK</button>}
    </div>
  );
}
