import { LANGUAGES, LANGUAGE_NAMES, SKILLS, SKILL_META, tr, loc, type Lang } from '@sajag/shared';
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

export function Landing() {
  const lang = useLang();
  const account = useStore((s) => s.account);
  const mode = useStore((s) => s.backend?.mode);
  const play = () => { unlockAudio(); goPlay(); };
  return (
    <div className="landing">
      <nav className="nav">
        <div className="brand"><Logo /> SAJAG</div>
        <div className="spacer" />
        <LangSelect />
        {account
          ? <button className="btn small ghost" onClick={() => store.set({ route: 'settings' })}>{tr('settings', lang)}</button>
          : <button className="btn small ghost" onClick={() => store.set({ route: 'auth', authMode: 'login' })}>{tr('login', lang)}</button>}
        <button className="btn small" onClick={play}>{tr('play', lang)}</button>
      </nav>

      <header className="hero">
        <div>
          <h1>SAJAG</h1>
          <div className="meaning">सजाग · সজাগ · alert, watchful, awake</div>
          <p className="lead">{tr('tagline', lang)} An open-world 3D adventure where children explore their home and school, help their family and friends, and learn to outsmart scams, bullies and online tricks.</p>
          <div className="ctas">
            <button className="btn" onClick={play}>{tr('play', lang)} ▸</button>
            {!account && <button className="btn ghost" onClick={() => store.set({ route: 'auth', authMode: 'register' })}>{tr('register', lang)}</button>}
          </div>
          {mode === 'local' && <p className="note" style={{ color: '#a9cbc6', marginTop: 14 }}>{tr('offlineMode', lang)}</p>}
        </div>
        <HeroScene />
      </header>

      <section className="band paper">
        <div className="inner">
          <h2>One living town, three places</h2>
          <p style={{ maxWidth: 680 }}>Walk anywhere in third person. Talk to family, teachers and classmates. Every lesson happens inside a real-feeling situation, and your choices change what happens next.</p>
          <div className="worlds">
            <article className="world-card wc-home">
              <svg viewBox="0 0 300 160" preserveAspectRatio="xMidYMax meet"><rect x="70" y="70" width="160" height="90" fill="#f3e3c6" /><path d="M58 74 L150 22 L242 74 Z" fill="#b5523b" /><rect x="135" y="110" width="30" height="50" fill="#5b3a22" /><rect x="90" y="95" width="30" height="26" fill="#a8d4e6" /><rect x="180" y="95" width="30" height="26" fill="#a8d4e6" /><circle cx="260" cy="40" r="14" fill="#fff3cf" /></svg>
              <h3>{loc({ en: 'Gruham', hi: 'गृहम', bn: 'গৃহম', mr: 'गृहम', te: 'గృహం', ta: 'க்ருஹம்' }, lang)}</h3>
              <p>Your home. Save Maa from a KYC call, check Didi's "85% off" sneakers, fact-check Dadaji's forwards, and secure Papa's Wi-Fi on the family computer.</p>
            </article>
            <article className="world-card wc-school">
              <svg viewBox="0 0 300 160" preserveAspectRatio="xMidYMax meet"><rect x="30" y="80" width="240" height="80" fill="#f5ecd9" /><rect x="30" y="72" width="240" height="12" fill="#8f3f2b" />{[50, 90, 170, 210].map((x) => <rect key={x} x={x} y="100" width="26" height="22" fill="#a8d4e6" />)}<rect x="135" y="110" width="30" height="50" fill="#5b3a22" /><rect x="250" y="20" width="3" height="60" fill="#ccc" /><rect x="253" y="20" width="26" height="6" fill="#ff9933" /><rect x="253" y="26" width="26" height="6" fill="#fff" /><rect x="253" y="32" width="26" height="6" fill="#138808" /></svg>
              <h3>Shri Ram Vidyalaya</h3>
              <p>24 story chapters across classrooms, labs, the library, cafeteria, auditorium and playground, as you join the Cyber Prahari Club and unmask the trickster Chhalia.</p>
            </article>
            <article className="world-card wc-dc">
              <svg viewBox="0 0 300 160" preserveAspectRatio="xMidYMax meet"><rect x="60" y="60" width="180" height="100" fill="#1a2a33" /><rect x="60" y="66" width="180" height="4" fill="#45e0c0" />{[80, 110, 140, 170, 200].map((x) => <g key={x}><rect x={x} y="90" width="16" height="60" fill="#0c1418" /><rect x={x + 4} y="96" width="8" height="3" fill="#45e0c0" /><rect x={x + 4} y="110" width="8" height="3" fill="#ff8a3d" /></g>)}<circle cx="150" cy="40" r="16" fill="none" stroke="#45e0c0" strokeWidth="3" /><rect x="141" y="38" width="18" height="14" rx="3" fill="#45e0c0" /></svg>
              <h3>The Data Center</h3>
              <p>A locked building only parents can open, with a password they set and optional fingerprint or face unlock. Inside: progress, scores, mistakes, gaps and advice.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="band marigold">
        <div className="inner">
          <h2>Eleven real-world skills</h2>
          <p style={{ maxWidth: 680 }}>Every decision is scored by the same transparent rules, in the game and in the browser drills, so parents see real progress, not quiz marks.</p>
          <div className="skills-grid">
            {SKILLS.map((s) => <span className="chip" key={s}><i style={{ background: SKILL_META[s].color }} />{loc(SKILL_META[s].name, lang)}</span>)}
          </div>
        </div>
      </section>

      <section className="band paper">
        <div className="inner">
          <h2>Built for parents' peace of mind</h2>
          <div className="parents">
            <div className="item"><h3>Companion extension</h3><p>With your consent, it shows harmless practice drills (a fake prize pop-up, a lookalike login) at unpredictable times while your child browses, and records how they respond.</p></div>
            <div className="item"><h3>Collects only what matters</h3><p>Never real passwords, payment details, private messages, URLs or unrelated browsing. Only the drill, the choice and a broad site category like "video".</p></div>
            <div className="item"><h3>Works without AI</h3><p>Optional AI gives personalised explanations and lets children ask teachers questions. Gameplay and scoring work fully without it.</p></div>
          </div>
        </div>
      </section>

      <footer className="footer">
        <span>SAJAG · In India, report cyber fraud at 1930 or cybercrime.gov.in</span>
        <span>English · हिन्दी · বাংলা · मराठी · తెలుగు · தமிழ்</span>
      </footer>
    </div>
  );
}

function HeroScene() {
  return (
    <svg className="scene" viewBox="0 0 800 550" role="img" aria-label="A town at dusk: a home, a school with the Indian flag, and a glowing data center, with a child holding a shield">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1d6e78" /><stop offset=".55" stopColor="#f0a35a" /><stop offset="1" stopColor="#ffd9a8" /></linearGradient>
        <linearGradient id="glow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#45e0c0" stopOpacity=".6" /><stop offset="1" stopColor="#45e0c0" stopOpacity="0" /></linearGradient>
        <radialGradient id="sun" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#fff6d6" /><stop offset=".6" stopColor="#ffd27a" /><stop offset="1" stopColor="#ffd27a" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="800" height="550" fill="url(#sky)" />
      <circle cx="560" cy="250" r="110" fill="url(#sun)" />
      <path d="M0 330 Q120 250 240 310 T480 300 T800 290 V550 H0 Z" fill="#5f8a56" />
      <path d="M0 360 Q160 310 320 350 T640 340 T800 345 V550 H0 Z" fill="#4c7a45" />
      {/* kite */}
      <g transform="translate(180 90) rotate(12)"><path d="M0 -26 L20 0 L0 26 L-20 0 Z" fill="#e2463c" /><path d="M0 -26 V26 M-20 0 H20" stroke="#fbf3e4" strokeWidth="2" /><path d="M0 26 C10 60 -14 80 6 120 C20 150 0 170 30 200" stroke="#fbf3e4" strokeWidth="1.5" fill="none" /></g>
      {/* data center */}
      <rect x="610" y="300" width="150" height="90" fill="#13252d" />
      <rect x="610" y="306" width="150" height="5" fill="#45e0c0" />
      <rect x="600" y="390" width="170" height="40" fill="url(#glow)" />
      {[630, 660, 690, 720].map((x, i) => <g key={x}><rect x={x} y="330" width="18" height="50" fill="#0a1418" /><rect x={x + 4} y={336 + i * 3} width="10" height="3" fill="#45e0c0" /><rect x={x + 4} y={352 - i * 2} width="10" height="3" fill="#ff8a3d" /></g>)}
      {/* school */}
      <rect x="300" y="270" width="280" height="120" fill="#f5ecd9" />
      <rect x="292" y="258" width="296" height="18" fill="#8f3f2b" />
      {[320, 365, 410, 490, 535].map((x) => <rect key={x} x={x} y="300" width="30" height="34" fill="#a8d4e6" />)}
      <rect x="425" y="330" width="40" height="60" fill="#5b3a22" />
      <rect x="560" y="170" width="4" height="100" fill="#d9dde2" />
      <rect x="564" y="172" width="44" height="10" fill="#ff9933" /><rect x="564" y="182" width="44" height="10" fill="#fff" /><rect x="564" y="192" width="44" height="10" fill="#138808" /><circle cx="586" cy="187" r="3.5" fill="none" stroke="#000080" strokeWidth="1.2" />
      {/* home */}
      <rect x="60" y="300" width="190" height="100" fill="#f3e3c6" />
      <path d="M44 306 L155 238 L266 306 Z" fill="#b5523b" />
      <rect x="140" y="340" width="34" height="60" fill="#5b3a22" />
      <rect x="80" y="325" width="40" height="32" fill="#ffd98a" /><rect x="195" y="325" width="40" height="32" fill="#ffd98a" />
      <rect x="95" y="276" width="120" height="20" rx="4" fill="#f6e7c8" /><text x="155" y="291" textAnchor="middle" fontFamily="Baloo 2, sans-serif" fontWeight="700" fontSize="14" fill="#5b2a12">गृहम · GRUHAM</text>
      {/* road */}
      <rect x="0" y="400" width="800" height="56" fill="#3b3d44" />
      {[0, 80, 160, 240, 320, 400, 480, 560, 640, 720].map((x) => <rect key={x} x={x + 10} y="426" width="44" height="5" fill="#fbf3e4" />)}
      {/* trees */}
      {[[270, 370, 1], [30, 385, .8], [780, 380, .9], [585, 380, .7]].map(([x, y, s], i) => <g key={i} transform={`translate(${x} ${y}) scale(${s})`}><rect x="-5" y="-10" width="10" height="30" fill="#5b3b26" /><circle cx="0" cy="-30" r="26" fill="#2f6b2b" /><circle cx="14" cy="-40" r="18" fill="#4e8f3a" /></g>)}
      {/* hero child with shield */}
      <g transform="translate(400 470)">
        <ellipse cx="0" cy="66" rx="40" ry="8" fill="#000" opacity=".25" />
        <rect x="-16" y="10" width="13" height="52" rx="6" fill="#1f2c55" /><rect x="3" y="10" width="13" height="52" rx="6" fill="#1f2c55" />
        <rect x="-22" y="-40" width="44" height="58" rx="14" fill="#f4f6fb" />
        <circle cx="0" cy="-62" r="20" fill="#c98c5f" />
        <path d="M-21 -66 Q0 -92 21 -66 Q14 -78 0 -78 Q-14 -78 -21 -66 Z" fill="#1b1512" />
        <g transform="translate(30 -14)"><path d="M0 -30 L24 -20 V0 C24 16 12 26 0 30 C-12 26 -24 16 -24 0 V-20 Z" fill="#f4a62a" /><path d="M-14 0 C-8 -9 8 -9 14 0 C8 9 -8 9 -14 0 Z" fill="#fbf3e4" /><circle r="4.5" fill="#0e3b43" /></g>
        <rect x="-36" y="-34" width="12" height="40" rx="6" fill="#f4f6fb" transform="rotate(18 -30 -30)" />
      </g>
    </svg>
  );
}
