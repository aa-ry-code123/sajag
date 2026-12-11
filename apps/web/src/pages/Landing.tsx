import { useEffect, useRef, useState } from 'react';
import { CHAPTERS, LANGUAGES, LANGUAGE_NAMES, SKILL_META, npcById, fmt, fmtParts, tr, loc, type Lang } from '@sajag/shared';
import { store, useStore, useLang } from '../state/store';
import { Logo } from '../components/Logo';
import { goPlay } from '../App';
import { unlockAudio } from '../audio/sound';

export function LangSelect() {
  const lang = useLang();
  const settings = useStore((s) => s.settings);
  return (
    <span className="lang-wrap">
      <select className="lang-select" aria-label={tr('language', lang)} title={tr('langNote', lang)} value={lang} onChange={(e) => store.set({ settings: { ...settings, lang: e.target.value as Lang } })}>
        {LANGUAGES.map((l) => <option key={l} value={l}>{LANGUAGE_NAMES[l]}</option>)}
      </select>
      {lang !== 'en' && <small className="lang-note">{tr('langNote', lang)}</small>}
    </span>
  );
}

/*
 * Landing page: an Indian school exercise notebook. The peacock front cover carries the promise, the
 * scam message a visitor can judge, and the two ways in (sign up or log in). Inside, ruled pages show how
 * it starts, the 3D town and the chapter index; the back cover is the parents' promise.
 * Every screen keeps one way in within reach: a sticky top bar with Log in, and on phones a bottom bar
 * with the sign-up button whenever the hero buttons are out of view.
 */
export function Landing() {
  const lang = useLang();
  const account = useStore((s) => s.account);
  const mode = useStore((s) => s.backend?.mode);
  const play = () => { unlockAudio(); goPlay(); };
  const register = () => store.set({ route: 'auth', authMode: 'register' });
  const login = () => store.set({ route: 'auth', authMode: 'login' });
  const half = Math.ceil(CHAPTERS.length / 2);
  const heroCta = useRef<HTMLDivElement>(null);
  const [barOn, setBarOn] = useState(false);

  useEffect(() => {
    const el = heroCta.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setBarOn(!e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const primary = account
    ? <button className="btn" onClick={play}>{tr('continuePlaying', lang)}</button>
    : <button className="btn" onClick={register}>{tr('ctaCreate', lang)}</button>;

  return (
    <div className={'nb' + (barOn ? ' bar-on' : '')}>
      <nav className="nb-nav">
        <div className="nb-brand"><Logo size={34} /> SAJAG</div>
        <div className="nb-nav-end">
          <LangSelect />
          {account ? (
            <>
              <button className="btn small ghost nb-hide-s" onClick={() => store.set({ route: 'settings' })}>{tr('settings', lang)}</button>
              <button className="btn small" onClick={play}>{tr('continuePlaying', lang)}</button>
            </>
          ) : (
            <>
              <button className="btn small ghost" onClick={login}>{tr('login', lang)}</button>
              <button className="btn small nb-hide-s" onClick={register}>{tr('regShort', lang)}</button>
            </>
          )}
        </div>
      </nav>

      <header className="nb-hero">
        <div className="nb-hero-text">
          <h1>{tr('heroTitle', lang)}</h1>
          <p className="nb-meaning"><span lang="hi">सजग</span>{tr('meaningRest', lang)}</p>
          <p className="nb-lead">{tr('tagline', lang)} {tr('leadRest', lang)}</p>
          <div className="ctas" ref={heroCta}>
            {primary}
            {!account && <button className="btn ghost" onClick={login}>{tr('haveAccount', lang)}</button>}
          </div>
          {account && <p className="nb-signed">{fmt(tr('signedInAs', lang), { name: account.guardianName })}</p>}
          <ul className="nb-facts">
            {(['factFree', 'factAges', 'factLangs', 'factNoAds', ...(account ? [] : ['factMinute'] as const)] as const).map((k) => <li key={k}>{tr(k, lang)}</li>)}
          </ul>
          {mode === 'local' && <p className="note nb-offline">{tr('offlineMode', lang)}</p>}
        </div>
        <div className="nb-hero-side">
          <TryIt />
          {!account && <KidNote />}
        </div>
      </header>

      <div className="nb-page">
        {!account && (
          <section className="nb-steps" aria-labelledby="steps-h">
            <h2 id="steps-h">{tr('stepsTitle', lang)}</h2>
            <ol>
              <li><h3>{tr('step1T', lang)}</h3><p>{tr('step1D', lang)}</p></li>
              <li><h3>{tr('step2T', lang)}</h3><p>{fmt(tr('step2D', lang), { n: 8 })}</p></li>
              <li><h3>{tr('step3T', lang)}</h3><p>{tr('step3D', lang)}</p></li>
            </ol>
            <div className="ctas">
              <button className="btn" onClick={register}>{tr('ctaCreate', lang)}</button>
              <button className="btn ghost" onClick={login}>{tr('haveAccount', lang)}</button>
            </div>
          </section>
        )}

        <section className="nb-town" aria-labelledby="town-h">
          <h2 id="town-h">{tr('townTitle', lang)}</h2>
          <p className="nb-sub">{tr('townSub', lang)}</p>
          <div className="nb-photos">
            <figure className="nb-photo">
              <img src={`${import.meta.env.BASE_URL}landing/gruham.webp`} width="1120" height="672" loading="lazy" alt="Inside the Gruham home: Maa in the kitchen next to the dining table, with the player standing beside her" />
              <figcaption><b>{fmt(tr('yourHome', lang), { place: loc({ en: 'Gruham', hi: 'गृहम', bn: 'গৃহম', mr: 'गृहम', te: 'గృహం', ta: 'க்ருஹம்' }, lang) })}</b>{tr('gruhamCap', lang)}</figcaption>
            </figure>
            <figure className="nb-photo">
              <img src={`${import.meta.env.BASE_URL}landing/school.webp`} width="1120" height="672" loading="lazy" alt="Classroom 8 A at Shri Ram Vidyalaya, with rows of wooden desks and classmates" />
              <figcaption><b>{tr('school', lang)}</b>{fmt(tr('schoolCap', lang), { n: CHAPTERS.length })}</figcaption>
            </figure>
            <figure className="nb-photo">
              <img src={`${import.meta.env.BASE_URL}landing/datacenter.webp`} width="1120" height="672" loading="lazy" alt="The Data Center: a dark building with glowing teal strips and a sign reading Authorised guardians only" />
              <figcaption><b>{tr('datacenter', lang)}</b>{tr('dcCap', lang)}</figcaption>
            </figure>
          </div>
        </section>

        <section className="nb-index" aria-labelledby="index-h">
          <h2 id="index-h">{tr('indexTitle', lang)}</h2>
          <p className="nb-sub">{tr('indexSub', lang)}</p>
          <div className="nb-index-cols">
            {[CHAPTERS.slice(0, half), CHAPTERS.slice(half)].map((list, i) => (
              <table key={i}>
                <thead><tr><th scope="col">{tr('colNo', lang)}</th><th scope="col">{tr('chapter', lang)}</th><th scope="col" className="nb-teacher">{tr('colTeacher', lang)}</th><th scope="col">{tr('colSkill', lang)}</th></tr></thead>
                <tbody>
                  {list.map((c) => (
                    <tr key={c.id}>
                      <td>{c.number}</td>
                      <td>{loc(c.title, lang)}</td>
                      <td className="nb-teacher">{npcById(c.npc)?.name}</td>
                      <td><span className="nb-skill" style={{ ['--c' as string]: SKILL_META[c.skill].color }}>{loc(SKILL_META[c.skill].name, lang)}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ))}
          </div>
        </section>
      </div>

      <section className="nb-cover" aria-labelledby="parents-h">
        <div className="nb-cover-in">
          <div className="nb-label">
            <h2 id="parents-h">{tr('forParents', lang)}</h2>
            <dl>
              <div><dt>{tr('keepsT', lang)}</dt><dd>{tr('keepsD', lang)}</dd></div>
              <div><dt>{tr('neverT', lang)}</dt><dd>{tr('neverD', lang)}</dd></div>
            </dl>
          </div>
          <div className="nb-cover-notes">
            <div><h3>{tr('note1T', lang)}</h3><p>{tr('note1D', lang)}</p></div>
            <div><h3>{tr('note2T', lang)}</h3><p>{tr('note2D', lang)} <button type="button" className="link nb-ext-link" onClick={() => store.set({ route: 'extension' })}>{tr('getExtension', lang)}</button></p></div>
            <div><h3>{tr('note3T', lang)}</h3><p>{tr('note3D', lang)}</p></div>
            <div className="ctas">
              {primary}
              {!account && <button className="btn ghost" onClick={login}>{tr('login', lang)}</button>}
            </div>
          </div>
        </div>
      </section>

      <footer className="nb-foot">
        <p>{fmtParts(tr('footHelp', lang), {
          a: <a key="a" href="tel:1930">1930</a>,
          b: <a key="b" href="https://cybercrime.gov.in" target="_blank" rel="noreferrer">cybercrime.gov.in</a>,
          c: <a key="c" href="tel:1098">1098</a>,
        })}</p>
        <p className="nb-langs">{LANGUAGES.map((l) => <span key={l}>{LANGUAGE_NAMES[l]}</span>)}</p>
      </footer>

      <div className="nb-bar" aria-hidden={!barOn}>
        {account
          ? <button className="btn" onClick={play}>{tr('continuePlaying', lang)}</button>
          : <button className="btn" onClick={register}>{tr('ctaCreate', lang)}</button>}
      </div>
    </div>
  );
}

/** For a child who arrived first: the account is a parent's job, so hand them the link instead of a form. */
function KidNote() {
  const lang = useLang();
  const [copied, setCopied] = useState(false);
  const send = async () => {
    const url = `${location.origin}${location.pathname}#/register`;
    const text = tr('shareText', lang);
    try {
      if (navigator.share) { await navigator.share({ title: 'SAJAG', text, url }); return; }
    } catch (e) { if ((e as Error).name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(`${text} ${url}`); setCopied(true); } catch { window.prompt(tr('sendParent', lang), url); }
  };
  return (
    <div className="nb-kid">
      <p><b>{tr('kidTitle', lang)}</b> {tr('kidBody', lang)}</p>
      <button className="btn small ghost" onClick={send}>{tr('sendParent', lang)}</button>
      {copied && <p className="nb-copied" role="status">{tr('linkCopied', lang)}</p>}
    </div>
  );
}

const CLUES = ['clue1', 'clue2', 'clue3'] as const;

/** The hero: a scam text message the visitor judges, then the teacher's red-pen marks show the clues. */
function TryIt() {
  const lang = useLang();
  const [pick, setPick] = useState<'real' | 'trick' | null>(null);
  const shown = pick !== null;
  return (
    <div className={'nb-try' + (shown ? ' marked' : '')}>
      <div className="nb-sms" role="group" aria-label={tr('practiceMsg', lang)}>
        <div className="nb-sms-from">AX-KYCUPD <span>{tr('now', lang)}</span></div>
        <p className="nb-sms-body">
          Dear customer, your bank KYC expires <mark data-n="1">TODAY</mark>. <mark data-n="2">Update now at</mark>{' '}
          <mark data-n="3">bit.ly/kyc-upd8</mark> or your account will be BLOCKED in <mark data-n="1" className="again">2 hrs</mark>.
        </p>
      </div>
      {!shown ? (
        <div className="nb-ask">
          <p>{tr('wouldTap', lang)}</p>
          <div className="nb-ask-btns">
            <button className="btn ghost" onClick={() => setPick('real')}>{tr('looksReal', lang)}</button>
            <button className="btn" onClick={() => setPick('trick')}>{tr('itsTrick', lang)}</button>
          </div>
        </div>
      ) : (
        <div className="nb-marks" aria-live="polite">
          <p className="nb-grade">{tr(pick === 'trick' ? 'wellCaught' : 'lookAgain', lang)}</p>
          <ol>{CLUES.map((c) => <li key={c}>{tr(c, lang)}</li>)}</ol>
          <p className="nb-after">{tr('afterTry', lang)} <button className="link" onClick={() => setPick(null)}>{tr('tryItAgain', lang)}</button></p>
        </div>
      )}
    </div>
  );
}
