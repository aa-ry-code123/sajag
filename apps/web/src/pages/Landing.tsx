import { useState } from 'react';
import { CHAPTERS, LANGUAGES, LANGUAGE_NAMES, SKILL_META, npcById, tr, loc, type Lang } from '@sajag/shared';
import { store, useStore, useLang } from '../state/store';
import { Logo } from '../components/Logo';
import { goPlay } from '../App';
import { unlockAudio } from '../audio/sound';

export function LangSelect() {
  const lang = useLang();
  const settings = useStore((s) => s.settings);
  return (
    <select className="lang-select" aria-label="Language" value={lang} onChange={(e) => store.set({ settings: { ...settings, lang: e.target.value as Lang } })}>
      {LANGUAGES.map((l) => <option key={l} value={l}>{LANGUAGE_NAMES[l]}</option>)}
    </select>
  );
}

/*
 * Landing page: an Indian school exercise notebook. Ruled paper with a red margin, a scam message the
 * visitor can judge (the game's core loop in five seconds), real renders of the 3D town, the chapter
 * index, and the parents' promise on the brown-paper back cover.
 */
export function Landing() {
  const lang = useLang();
  const account = useStore((s) => s.account);
  const mode = useStore((s) => s.backend?.mode);
  const play = () => { unlockAudio(); goPlay(); };
  const register = () => store.set({ route: 'auth', authMode: 'register' });
  const half = Math.ceil(CHAPTERS.length / 2);

  return (
    <div className="nb">
      <div className="nb-page">
        <nav className="nb-nav">
          <div className="nb-brand"><Logo size={36} /> SAJAG</div>
          <div className="nb-nav-end">
            <LangSelect />
            {account
              ? <button className="btn small ghost" onClick={() => store.set({ route: 'settings' })}>{tr('settings', lang)}</button>
              : <button className="btn small ghost" onClick={() => store.set({ route: 'auth', authMode: 'login' })}>{tr('login', lang)}</button>}
            <button className="btn small" onClick={play}>{tr('play', lang)}</button>
          </div>
        </nav>

        <header className="nb-hero">
          <div className="nb-hero-text">
            <h1>Spot the trick before it spots you.</h1>
            <p className="nb-meaning"><span lang="hi">सजाग</span> means alert, watchful, wide awake.</p>
            <p className="nb-lead">{tr('tagline', lang)} SAJAG is a 3D game set in an Indian home and school. Children live through real scams, bullies and rumours, and learn to see through them.</p>
            <div className="ctas">
              <button className="btn" onClick={play}>{tr('play', lang)}</button>
              {!account && <button className="btn ghost" onClick={register}>{tr('register', lang)}</button>}
            </div>
            {mode === 'local' && <p className="note">{tr('offlineMode', lang)}</p>}
          </div>
          <TryIt />
        </header>

        <section className="nb-town" aria-labelledby="town-h">
          <h2 id="town-h">One town, three places to explore</h2>
          <p className="nb-sub">Walk anywhere in third person. Talk to family, teachers and classmates. Every lesson happens inside a situation that feels real, and your choices change what happens next.</p>
          <div className="nb-photos">
            <figure className="nb-photo">
              <img src={`${import.meta.env.BASE_URL}landing/gruham.webp`} width="1120" height="672" loading="lazy" alt="Inside the Gruham home: Maa in the kitchen next to the dining table, with the player standing beside her" />
              <figcaption><b>{loc({ en: 'Gruham', hi: 'गृहम', bn: 'গৃহম', mr: 'गृहम', te: 'గృహం', ta: 'க்ருஹம்' }, lang)}, your home</b>Save Maa from a KYC call, check Didi's "85% off" sneakers, fact-check Dadaji's forwards and secure Papa's Wi-Fi.</figcaption>
            </figure>
            <figure className="nb-photo">
              <img src={`${import.meta.env.BASE_URL}landing/school.webp`} width="1120" height="672" loading="lazy" alt="Classroom 8 A at Shri Ram Vidyalaya, with rows of wooden desks and classmates" />
              <figcaption><b>Shri Ram Vidyalaya</b>{CHAPTERS.length} chapters across classrooms, labs, the library, canteen and playground, as you join the Cyber Prahari Club.</figcaption>
            </figure>
            <figure className="nb-photo">
              <img src={`${import.meta.env.BASE_URL}landing/datacenter.webp`} width="1120" height="672" loading="lazy" alt="The Data Center: a dark building with glowing teal strips and a sign reading Authorised guardians only" />
              <figcaption><b>The Data Center</b>A locked building only parents can open. Inside: progress, mistakes, learning gaps and advice.</figcaption>
            </figure>
          </div>
        </section>

        <section className="nb-index" aria-labelledby="index-h">
          <h2 id="index-h">Index</h2>
          <p className="nb-sub">Each chapter is a mission with its own teacher and a real-world skill. Finish one to unlock the next, and a matching mission at home.</p>
          <div className="nb-index-cols">
            {[CHAPTERS.slice(0, half), CHAPTERS.slice(half)].map((list, i) => (
              <table key={i}>
                <thead><tr><th scope="col">No.</th><th scope="col">Chapter</th><th scope="col" className="nb-teacher">Teacher</th><th scope="col">Skill</th></tr></thead>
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
            <h2 id="parents-h">For parents</h2>
            <dl>
              <div><dt>What SAJAG keeps</dt><dd>Your child's choices in the game and in practice drills, scored by the same transparent rules every time, plus how long and how late they play.</dd></div>
              <div><dt>What it never collects</dt><dd>Real passwords, payment details, private messages, website addresses or unrelated browsing. Your child's name is never sent to an AI.</dd></div>
            </dl>
          </div>
          <div className="nb-cover-notes">
            <div><h3>A Data Center only you can open</h3><p>Set a password separate from your login, or use fingerprint or face unlock. It locks itself after 15 minutes.</p></div>
            <div><h3>Practice drills in the real browser</h3><p>With your consent, the companion extension shows a harmless fake prize pop-up or lookalike login now and then, and records only what your child did.</p></div>
            <div><h3>Works without AI</h3><p>AI can explain mistakes and answer questions if you switch it on. The game and every score work fully without it.</p></div>
            {!account && <button className="btn" onClick={register}>{tr('register', lang)}</button>}
          </div>
        </div>
      </section>

      <footer className="nb-foot">
        <p>To report cyber fraud in India, call <a href="tel:1930">1930</a> or visit <a href="https://cybercrime.gov.in" target="_blank" rel="noreferrer">cybercrime.gov.in</a>. For a child in distress, call <a href="tel:1098">1098</a>.</p>
        <p className="nb-langs">{LANGUAGES.map((l) => <span key={l}>{LANGUAGE_NAMES[l]}</span>)}</p>
      </footer>
    </div>
  );
}

const CLUES = [
  'A deadline meant to make you panic',
  'Banks never ask you to update KYC through a link',
  'A short link hides where it really goes',
];

/** The hero: a scam text message the visitor judges, then the teacher's red-pen marks show the clues. */
function TryIt() {
  const [pick, setPick] = useState<'real' | 'trick' | null>(null);
  const shown = pick !== null;
  return (
    <div className={'nb-try' + (shown ? ' marked' : '')}>
      <div className="nb-sms" role="group" aria-label="Practice text message">
        <div className="nb-sms-from">AX-KYCUPD <span>now</span></div>
        <p className="nb-sms-body">
          Dear customer, your bank KYC expires <mark data-n="1">TODAY</mark>. <mark data-n="2">Update now at</mark>{' '}
          <mark data-n="3">bit.ly/kyc-upd8</mark> or your account will be BLOCKED in <mark data-n="1" className="again">2 hrs</mark>.
        </p>
      </div>
      {!shown ? (
        <div className="nb-ask">
          <p>Would you tap the link?</p>
          <div className="nb-ask-btns">
            <button className="btn ghost" onClick={() => setPick('real')}>Looks real</button>
            <button className="btn" onClick={() => setPick('trick')}>It's a trick</button>
          </div>
        </div>
      ) : (
        <div className="nb-marks" aria-live="polite">
          <p className="nb-grade">{pick === 'trick' ? 'Well caught! 3 clues:' : 'Look again. 3 clues:'}</p>
          <ol>{CLUES.map((c) => <li key={c}>{c}</li>)}</ol>
          <p className="nb-after">The game is built from moments like this, inside a 3D town. <button className="link" onClick={() => setPick(null)}>Try it again</button></p>
        </div>
      )}
    </div>
  );
}
