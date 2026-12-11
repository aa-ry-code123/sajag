// The RTO office: take a token, wait, a computer-based test on road signs and safety, a yard test on the cycle
// course (a top-down mini-game), and the laminated licence card.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { trS, type Lang } from '@sajag/shared';

// ---------- road signs (simplified Indian signs) ----------
const Tri = ({ children, inverted }: { children?: ReactNode; inverted?: boolean }) => (
  <g>
    <path d={inverted ? 'M8 12 H92 L50 88Z' : 'M50 8 L92 86 H8Z'} fill="#fff" stroke="#d32f2f" strokeWidth="9" strokeLinejoin="round" />
    {children}
  </g>
);
const Ring = ({ children, slash }: { children?: ReactNode; slash?: boolean }) => (
  <g>
    <circle cx="50" cy="50" r="40" fill="#fff" stroke="#d32f2f" strokeWidth="9" />
    {children}
    {slash && <line x1="22" y1="22" x2="78" y2="78" stroke="#d32f2f" strokeWidth="8" />}
  </g>
);
const Cycle = ({ y = 58, s = 1 }: { y?: number; s?: number }) => (
  <g transform={`translate(50 ${y}) scale(${s})`} fill="none" stroke="#111" strokeWidth="3.4">
    <circle cx="-14" cy="6" r="9" /><circle cx="14" cy="6" r="9" /><path d="M-14 6 L-3 -8 L10 -8 L14 6 M-3 -8 L2 6 L10 -8 M-6 -12 h6 M10 -8 l2 -6 h5" />
  </g>
);
const Person = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill="#111" stroke="#111" strokeWidth="3.2" strokeLinecap="round">
    <circle cx="0" cy="-15" r="4" stroke="none" /><path d="M0 -10 V3 M0 3 L-6 14 M0 3 L6 14 M0 -6 L-7 0 M0 -6 L7 -1" fill="none" />
  </g>
);
export const SIGNS: Record<string, ReactNode> = {
  stop: <g><path d="M33 8 H67 L92 33 V67 L67 92 H33 L8 67 V33Z" fill="#d32f2f" stroke="#fff" strokeWidth="3" /><text x="50" y="59" textAnchor="middle" fontSize="24" fontWeight="800" fill="#fff" fontFamily="Arial, sans-serif">STOP</text></g>,
  giveway: <Tri inverted />,
  noentry: <g><circle cx="50" cy="50" r="42" fill="#d32f2f" /><rect x="18" y="42" width="64" height="16" fill="#fff" /></g>,
  pedestrian: <Tri><Person x={50} y={68} s={1.1} /><path d="M30 80 h40" stroke="#111" strokeWidth="3" strokeDasharray="5 4" /></Tri>,
  school: <Tri><Person x={42} y={68} s={1} /><Person x={58} y={70} s={0.8} /></Tri>,
  speed30: <Ring><text x="50" y="62" textAnchor="middle" fontSize="32" fontWeight="800" fill="#111" fontFamily="Arial, sans-serif">30</text></Ring>,
  nocycle: <Ring slash><Cycle y={52} s={1.05} /></Ring>,
  nohorn: <Ring slash><path d="M30 44 h10 l22 -12 v36 l-22 -12 h-10z" fill="#111" /><path d="M68 40 q6 10 0 20" stroke="#111" strokeWidth="3" fill="none" /></Ring>,
};
const Sign = ({ id, size = 92 }: { id: string; size?: number }) => <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label="road sign">{SIGNS[id]}</svg>;

type Q = { sign?: string; q: string; opts: string[]; a: number };
const CBT: Q[] = [
  { sign: 'stop', q: 'What must you do at this sign?', opts: ['Slow down a little', 'Stop completely, look, then go', 'Ring the bell and go', 'Speed up to cross quickly'], a: 1 },
  { sign: 'giveway', q: 'This sign means…', opts: ['Give way to traffic on the main road', 'No entry', 'Road works', 'Parking'], a: 0 },
  { sign: 'noentry', q: 'This sign means…', opts: ['One way, go ahead', 'No entry', 'Hospital', 'Bus stop'], a: 1 },
  { sign: 'pedestrian', q: 'This warning sign means…', opts: ['Pedestrian crossing ahead', 'Footpath ends', 'Running race', 'No walking'], a: 0 },
  { sign: 'school', q: 'This warning sign means…', opts: ['Playground for adults', 'School ahead: slow down', 'Children not allowed', 'Bus stop'], a: 1 },
  { sign: 'nocycle', q: 'What does this sign tell a cyclist?', opts: ['Cycle lane', 'Cycle repair shop', 'Cycles not allowed', 'Cycle race'], a: 2 },
  { sign: 'nohorn', q: 'This sign means…', opts: ['Horn prohibited', 'Music shop', 'Loudspeaker zone', 'Honk twice'], a: 0 },
  { q: 'In India, a cyclist should ride on the…', opts: ['Left side of the road', 'Right side of the road', 'Middle of the road', 'Footpath'], a: 0 },
  { q: 'Your right arm is stretched straight out. You are signalling…', opts: ['I am turning right', 'I am stopping', 'Overtake me', 'I am turning left'], a: 0 },
  { q: 'Riding after dark, your cycle must have…', opts: ['A front white light and a red rear reflector', 'Only a bell', 'A loud horn', 'Nothing extra'], a: 0 },
];

const CBT_SCOOTER: Q[] = [
  { q: 'Before you start a scooter ride, you must…', opts: ['Wear a helmet with the strap buckled', 'Put the helmet on the mirror', 'Wear sunglasses', 'Only wear a helmet on highways'], a: 0 },
  { q: 'Your friend sits behind you (pillion). They must…', opts: ['Also wear a helmet', 'Hold the phone for you', 'Sit sideways', 'Nothing, only the rider needs a helmet'], a: 0 },
  { sign: 'speed30', q: 'You see this sign. Your speed must be…', opts: ['No more than 30 km/h', 'At least 30 km/h', 'Exactly 30 km/h', 'It is the road number'], a: 0 },
  { sign: 'school', q: 'Near this sign you should…', opts: ['Slow down and watch for children', 'Honk to warn children', 'Speed past quickly', 'Stop the engine'], a: 0 },
  { q: 'Before turning or changing lanes, you should…', opts: ['Check the mirror and switch on the indicator', 'Turn quickly', 'Look at your phone map', 'Honk three times'], a: 0 },
  { q: 'Your phone rings while riding. You…', opts: ['Let it ring, or stop safely at the side to answer', 'Hold it between helmet and shoulder', 'Answer on speaker while riding', 'Text back at the signal'], a: 0 },
  { sign: 'pedestrian', q: 'People are waiting at this crossing. You…', opts: ['Stop and let them cross', 'Honk so they wait', 'Go round them', 'Speed up before they start'], a: 0 },
  { q: 'At a red traffic light you…', opts: ['Stop behind the white line', 'Go if nothing is coming', 'Squeeze to the front through the zebra crossing', 'Use the footpath'], a: 0 },
  { q: 'Riding in the rain, you should…', opts: ['Go slower and brake gently, early', 'Brake hard and late', 'Ride in puddles', 'Ride with no hands'], a: 0 },
  { sign: 'nohorn', q: 'In this zone (near a hospital or school) you…', opts: ['Do not use the horn', 'Honk only once', 'Honk at people walking', 'Honk louder'], a: 0 },
];
const CBT_CAR: Q[] = [
  { q: 'Who in a car must wear a seatbelt?', opts: ['Everyone: driver and every passenger', 'Only the driver', 'Only on highways', 'Only adults'], a: 0 },
  { q: 'Small children in a car should sit…', opts: ['In the back seat, belted in or in a child seat', 'On the driver\'s lap', 'In the front without a belt', 'In the boot'], a: 0 },
  { q: 'An ambulance with lights and siren comes behind you. You…', opts: ['Move to the left and let it pass', 'Race it', 'Stop in the middle of the road', 'Ignore it'], a: 0 },
  { q: 'In India, you overtake another vehicle from its…', opts: ['Right side, when the road ahead is clear', 'Left side', 'Footpath', 'Either side, quickly'], a: 0 },
  { sign: 'stop', q: 'At this sign you…', opts: ['Stop fully, look both ways, then go', 'Slow down a little', 'Honk and go', 'Flash your lights and go'], a: 0 },
  { sign: 'giveway', q: 'At this sign you…', opts: ['Let traffic on the main road go first', 'Have the right of way', 'Must park', 'Turn around'], a: 0 },
  { q: 'You feel very sleepy while driving. You…', opts: ['Stop somewhere safe and rest', 'Turn the music up', 'Drive faster to get home', 'Open the window and keep going'], a: 0 },
  { q: 'Keeping a safe distance from the vehicle ahead means…', opts: ['Leaving a gap so you can stop in time', 'Staying very close so no one cuts in', 'Honking to make it go faster', 'Flashing your lights'], a: 0 },
  { sign: 'noentry', q: 'You need to get to a shop down this road. You…', opts: ['Don\'t enter: find another way round', 'Enter slowly', 'Enter in reverse', 'Enter with hazard lights on'], a: 0 },
  { q: 'Before you drive off from a parking spot, you…', opts: ['Check mirrors, look over your shoulder, indicate', 'Just go', 'Honk and go', 'Only look ahead'], a: 0 },
];
const CBT_PILOT: Q[] = [
  { q: 'Before every flight, a pilot first…', opts: ['Walks around the plane and checks it', 'Starts the engine at full power', 'Posts a selfie', 'Skips checks if late'], a: 0 },
  { q: 'Who must wear seatbelts in a small plane?', opts: ['Everyone on board', 'Only the pilot', 'Only during landing', 'Nobody'], a: 0 },
  { q: 'Before taking off, the pilot tells…', opts: ['The control tower, and waits for permission', 'Nobody', 'Only friends on WhatsApp', 'The passengers to hold on'], a: 0 },
  { q: 'Dark thunderclouds are ahead on your route. You…', opts: ['Don\'t fly into them: go round or land', 'Fly straight through quickly', 'Climb into the middle', 'Turn the engine off'], a: 0 },
  { q: 'A plane lifts off when…', opts: ['It is going fast enough for the wings to make lift', 'The pilot honks', 'The engine is loudest', 'It reaches the end of the runway'], a: 0 },
  { q: 'For a smooth landing, you…', opts: ['Slow down, keep the wings level and descend gently', 'Dive steeply at full speed', 'Land with one wing down', 'Turn sharply just above the runway'], a: 0 },
  { q: 'You see a flock of birds near the runway. You…', opts: ['Wait, and tell the tower', 'Fly through them', 'Honk', 'Take off faster'], a: 0 },
  { q: 'Flying low over houses and schools is…', opts: ['Not allowed: keep a safe height over towns', 'Fun and fine', 'Only allowed on Sundays', 'Allowed if you wave'], a: 0 },
  { q: 'Fuel for the flight should be…', opts: ['Checked before take-off, with extra in reserve', 'Checked after landing', 'Just enough to get there', 'Not your job'], a: 0 },
  { q: 'Someone online offers a "pilot licence without training" for ₹5,000. It is…', opts: ['A scam: real licences need training and a test', 'A good deal', 'Real if they have a logo', 'Real if a friend shared it'], a: 0 },
];
/** Each licence: its questions, yard speed and how wide the vehicle is (cone hits), the card's class line. */
const CLS = {
  cycle: { cbt: CBT, vmax: 62, accel: 50, width: 8, code: 'CYC', label: 'Bicycle / e-cycle (non-motorised) · Road safety', note: 'Sajag city licence. Valid for e-cycle rentals.', yard: '#f4a62a' },
  scooter: { cbt: CBT_SCOOTER, vmax: 80, accel: 60, width: 9, code: 'SCT', label: 'Gearless scooter (MCWOG) · Helmet compulsory', note: 'Sajag city licence. Real India: 16+ for gearless scooters.', yard: '#11a58a' },
  car: { cbt: CBT_CAR, vmax: 90, accel: 55, width: 14, code: 'LMV', label: 'Light motor vehicle (car) · Seatbelt compulsory', note: 'Sajag city licence. Real India: 18+ for cars.', yard: '#2e5fa8' },
  /** No yard: the first flight with Captain Mehra is the practical. */
  pilot: { cbt: CBT_PILOT, vmax: 0, accel: 0, width: 0, code: 'SPL', label: 'Student pilot · Trainer aircraft · Palanpur Airstrip', note: 'Sajag city licence. Real India: student pilot licence from 16, from the DGCA.', yard: '#1d4e89' },
} as const;
export type LicClass = keyof typeof CLS;

type Phase = 'intro' | 'wait' | 'cbt' | 'cbtFail' | 'yard' | 'yardFail' | 'card';

export function Licence({ lang, playerName, day, cls = 'cycle', onPass, onFail, onClose }: {
  lang: Lang; playerName: string; day: number; cls?: LicClass; onPass: (licNo: string) => void; onFail: () => void; onClose: () => void;
}) {
  const C = CLS[cls];
  const title = licTitle(cls, lang);
  const [phase, setPhase] = useState<Phase>('intro');
  const token = 17;
  const [serving, setServing] = useState(13);
  const [qi, setQi] = useState(0);
  const [right, setRight] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const licNo = `GJ-08/${C.code}/${String(100 + ((playerName.length * 37 + day * 11 + C.code.length * 101) % 900))}`;
  useEffect(() => {
    if (phase !== 'wait') return;
    if (serving >= token) { const t = setTimeout(() => setPhase('cbt'), 1200); return () => clearTimeout(t); }
    const t = setTimeout(() => setServing((s) => s + 1), 900);
    return () => clearTimeout(t);
  }, [phase, serving]);
  const q = C.cbt[qi];
  const nextQ = () => {
    if (qi + 1 < C.cbt.length) { setQi(qi + 1); setPick(null); return; }
    setPhase(right >= 7 ? (cls === 'pilot' ? 'card' : 'yard') : 'cbtFail');
  };
  return (
    <div className="sc-scrim">
      <section className={'rto rto-' + phase} role="dialog" aria-modal="true" aria-label={trS('rtoTitle', lang)}>
        <header className="rto-head">
          <span className="rto-emblem" aria-hidden="true">{cls === 'pilot' ? '✈' : '⚖'}</span>
          <div><h2>{cls === 'pilot' ? 'Palanpur Flying School' : trS('rtoTitle', lang)}</h2><p>{title} · {cls === 'pilot' ? 'Palanpur Airstrip' : 'RTO Palanpur'}</p></div>
          {(phase === 'intro' || phase === 'card' || phase.endsWith('Fail')) && <button type="button" className="sc-x" onClick={phase === 'card' ? () => onPass(licNo) : phase.endsWith('Fail') ? onFail : onClose} aria-label={trS('close', lang)}>×</button>}
        </header>

        {phase === 'intro' && (
          <div className="rto-body">
            <p className="rto-age">{trS('rtoAge', lang)}</p>
            <ol className="rto-steps"><li>{trS('rtoTakeToken', lang)}</li><li>{trS('rtoCbt', lang)} <small>({trS('rtoPassMark', lang)})</small></li><li>{trS('rtoPractical', lang)}</li></ol>
            <button type="button" className="btn" onClick={() => setPhase('wait')}>{trS('rtoTakeToken', lang)}</button>
          </div>
        )}

        {phase === 'wait' && (
          <div className="rto-body rto-wait">
            <div className="token-slip"><small>{trS('rtoToken', lang)}</small><b>L-{token}</b></div>
            <div className="token-board" role="status"><small>{trS('rtoServing', lang)}</small><b>L-{serving}</b><span>{serving >= token ? trS('rtoCounter', lang) : trS('rtoWait', lang)}</span></div>
          </div>
        )}

        {phase === 'cbt' && (
          <div className="rto-body cbt">
            <div className="cbt-bar"><span>{trS('rtoCbt', lang)}</span><span>Q {qi + 1} / {C.cbt.length}</span></div>
            <div className="cbt-q">
              {q.sign && <Sign id={q.sign} />}
              <p>{q.q}</p>
            </div>
            <div className="cbt-opts">
              {q.opts.map((o, i) => (
                <button key={o} type="button" disabled={pick !== null} className={'cbt-opt' + (pick !== null && i === q.a ? ' right' : '') + (pick === i && i !== q.a ? ' wrongpick' : '')}
                  onClick={() => { setPick(i); if (i === q.a) setRight((r) => r + 1); }}><i>{i + 1}</i>{o}</button>
              ))}
            </div>
            {pick !== null && <div className="act-foot"><span className="act-tip">{right} ✓</span><button type="button" className="btn small" autoFocus onClick={nextQ}>{trS('next', lang)}</button></div>}
          </div>
        )}

        {phase === 'cbtFail' && (
          <div className="rto-body"><p className="rto-big">{right} / 10</p><p>{trS('rtoFailed', lang)}</p><button type="button" className="btn" onClick={onFail}>{trS('close', lang)}</button></div>
        )}

        {phase === 'yard' && <Yard lang={lang} cls={cls} onResult={(ok) => setPhase(ok ? 'card' : 'yardFail')} />}

        {phase === 'yardFail' && (
          <div className="rto-body"><p>{trS('rtoFailed', lang)}</p><button type="button" className="btn" onClick={onFail}>{trS('close', lang)}</button></div>
        )}

        {phase === 'card' && (
          <div className="rto-body rto-cardwrap">
            <p className="act-verdict ok"><b>{trS('rtoPassed', lang)}</b> {trS(cls === 'cycle' ? 'licUnlock' : cls === 'scooter' ? 'licUnlock_scooter' : cls === 'car' ? 'licUnlock_car' : 'licUnlock_pilot', lang)}</p>
            <LicenceCard name={playerName} licNo={licNo} day={day} lang={lang} cls={cls} />
            <button type="button" className="btn" onClick={() => onPass(licNo)}>{trS('done', lang)}</button>
          </div>
        )}
      </section>
    </div>
  );
}

const licTitle = (cls: LicClass, lang: Lang) =>
  trS(cls === 'cycle' ? 'licCard' : cls === 'scooter' ? 'licCls_scooter' : cls === 'car' ? 'licCls_car' : 'licCls_pilot', lang);

export function LicenceCard({ name, licNo, day, lang, cls = 'cycle' }: { name: string; licNo: string; day: number; lang: Lang; cls?: LicClass }) {
  const issued = new Date(2027, 0, day);
  const fmtD = (d: Date) => `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
  return (
    <div className="lic-card" aria-label={trS('licCard', lang)}>
      <div className="lic-top"><span>{cls === 'pilot' ? 'Palanpur Flying School' : 'Government of Gujarat · RTO Palanpur'}</span><b>{licTitle(cls, lang)}</b></div>
      <div className="lic-mid">
        <span className="lic-photo" aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>
        <dl>
          <dt>Name</dt><dd>{name}</dd>
          <dt>No.</dt><dd>{licNo}</dd>
          <dt>Class</dt><dd>{CLS[cls].label}</dd>
          <dt>Issued</dt><dd>{fmtD(issued)}</dd>
        </dl>
      </div>
      <p className="lic-note">{CLS[cls].note}</p>
      <span className="lic-holo" aria-hidden="true" />
    </div>
  );
}

// ---------- the yard: a top-down cycling course ----------
const CONES = [{ d: 80, x: 36 }, { d: 130, x: 64 }, { d: 180, x: 44 }, { d: 330, x: 62 }, { d: 365, x: 38 }];
const STOP_D = 245, TURN = [395, 455] as const, END = 560;

function Yard({ lang, cls, onResult }: { lang: Lang; cls: LicClass; onResult: (ok: boolean) => void }) {
  const C = CLS[cls];
  const st = useRef({ d: 0, x: 50, v: 0, steer: 0, brake: false, hits: new Set<number>(), stopped: false, ran: false, signalled: false, done: false });
  const [, setTick] = useState(0);
  const [started, setStarted] = useState(false);
  useEffect(() => {
    const keyDown = (e: KeyboardEvent) => {
      const s = st.current;
      if (e.key === 'ArrowLeft' || e.key === 'a') s.steer = -1;
      if (e.key === 'ArrowRight' || e.key === 'd') s.steer = 1;
      if (e.key === ' ') { e.preventDefault(); s.brake = true; }
      if (e.key.toLowerCase() === 's' || e.key === 'ArrowUp') signal();
    };
    const keyUp = (e: KeyboardEvent) => {
      const s = st.current;
      if ((e.key === 'ArrowLeft' || e.key === 'a') && s.steer < 0) s.steer = 0;
      if ((e.key === 'ArrowRight' || e.key === 'd') && s.steer > 0) s.steer = 0;
      if (e.key === ' ') s.brake = false;
    };
    window.addEventListener('keydown', keyDown); window.addEventListener('keyup', keyUp);
    return () => { window.removeEventListener('keydown', keyDown); window.removeEventListener('keyup', keyUp); };
  }, []);
  useEffect(() => {
    if (!started) return;
    let raf = 0, last = performance.now();
    const loop = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      const s = st.current;
      if (!s.done) {
        s.v = s.brake ? Math.max(0, s.v - 170 * dt) : Math.min(C.vmax, s.v + C.accel * dt);
        s.x = Math.max(22, Math.min(78, s.x + s.steer * 55 * dt));
        const prev = s.d;
        s.d += s.v * dt;
        if (s.v === 0 && STOP_D - s.d >= -1 && STOP_D - s.d <= 30) s.stopped = true;
        if (prev < STOP_D && s.d >= STOP_D && !s.stopped) s.ran = true;
        CONES.forEach((c, i) => { if (Math.abs(c.d - s.d) < 5 && Math.abs(c.x - s.x) < C.width) s.hits.add(i); });
        if (s.d >= END) s.done = true;
      }
      setTick((n) => n + 1);
      if (!s.done) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [started]);
  function signal() { const s = st.current; if (s.d >= TURN[0] - 40 && s.d <= TURN[1]) s.signalled = true; }
  const s = st.current;
  const Y = (d: number) => 128 - (d - s.d);
  const pass = !s.ran && s.stopped && s.hits.size <= 1 && s.signalled;
  const hold = (on: () => void, off: () => void) => ({
    onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); on(); }, onPointerUp: off, onPointerLeave: off, onPointerCancel: off,
  });
  return (
    <div className="rto-body yard">
      <p className="act-tip">{trS('rtoPracticalHelp', lang)}</p>
      <div className="yard-view">
        <svg viewBox="0 0 100 160" preserveAspectRatio="xMidYMid slice" aria-label={trS('rtoPractical', lang)}>
          <rect x="0" y="0" width="100" height="160" fill="#c9b48a" />
          <rect x="18" y="0" width="64" height="160" fill="#5d6166" />
          {Array.from({ length: 12 }, (_, i) => { const y = ((i * 18 + s.d) % 216) - 28; return <rect key={i} x="49" y={y} width="2" height="9" fill="#f4f1e8" opacity=".7" />; })}
          {Y(STOP_D) > -10 && Y(STOP_D) < 170 && <g><rect x="18" y={Y(STOP_D)} width="64" height="3" fill="#fff" /><text x="50" y={Y(STOP_D) - 3} textAnchor="middle" fontSize="6" fontWeight="800" fill="#fff">STOP</text><g transform={`translate(84 ${Y(STOP_D) - 16}) scale(.14)`}>{SIGNS.stop}</g></g>}
          {Y(TURN[0]) > -30 && Y(TURN[0]) < 190 && <g transform={`translate(3 ${Y(TURN[0]) - 8})`}><rect width="14" height="14" rx="2" fill="#1565c0" /><path d="M10 11 V6 H5 M5 6 l3 -3 M5 6 l3 3" stroke="#fff" strokeWidth="1.6" fill="none" /></g>}
          {Y(TURN[0]) > -30 && Y(TURN[0]) < 190 && <rect x="18" y={Y(TURN[1])} width="64" height={TURN[1] - TURN[0]} fill="#1565c0" opacity=".12" />}
          {Y(END) > -10 && <g>{Array.from({ length: 8 }, (_, i) => <rect key={i} x={18 + i * 8} y={Y(END)} width="8" height="4" fill={i % 2 ? '#111' : '#fff'} />)}</g>}
          {CONES.map((c, i) => Y(c.d) > -10 && Y(c.d) < 170 && <g key={i} transform={`translate(${c.x} ${Y(c.d)})`}><path d="M-3.5 3 L0 -5 L3.5 3Z" fill={s.hits.has(i) ? '#999' : '#ff7a1a'} /><rect x="-4.5" y="2.5" width="9" height="1.6" fill="#ff7a1a" /></g>)}
          <g transform={`translate(${s.x} 128)`}>
            {cls === 'car' ? (
              <><rect x="-5.5" y="-9.5" width="11" height="19" rx="3" fill={C.yard} /><rect x="-4.3" y="-5.5" width="8.6" height="4" rx="1" fill="#26323c" /><rect x="-4.3" y="3.5" width="8.6" height="3" rx="1" fill="#26323c" /></>
            ) : (
              <><rect x="-1.4" y="-9" width="2.8" height="18" rx="1.2" fill="#263238" />
                <rect x="-5" y="-6" width="10" height="1.6" rx=".8" fill="#263238" />
                {cls === 'scooter' && <rect x="-2.4" y="-3" width="4.8" height="9" rx="2" fill={C.yard} />}
                <circle cx="0" cy="0" r="3.4" fill={cls === 'scooter' ? '#263238' : '#f4a62a'} /></>
            )}
            {s.signalled && s.d < TURN[1] + 20 && <path d="M-3 -1 L-10 -3" stroke="#f4a62a" strokeWidth="1.8" strokeLinecap="round" />}
          </g>
        </svg>
        {!started && <button type="button" className="btn yard-go" onClick={() => setStarted(true)}>▶ {trS('rtoPractical', lang)}</button>}
        {s.done && (
          <div className="yard-result">
            <ul>
              <li className={s.stopped && !s.ran ? 'ok' : 'no'}>STOP line</li>
              <li className={s.signalled ? 'ok' : 'no'}>{trS('signal', lang)}</li>
              <li className={s.hits.size <= 1 ? 'ok' : 'no'}>Cones: {s.hits.size}</li>
            </ul>
            <button type="button" className="btn" onClick={() => onResult(pass)}>{trS('next', lang)}</button>
          </div>
        )}
      </div>
      <div className="yard-ctl">
        <button type="button" aria-label="Left" {...hold(() => { st.current.steer = -1; }, () => { if (st.current.steer < 0) st.current.steer = 0; })}>◀</button>
        <button type="button" className="brake" {...hold(() => { st.current.brake = true; }, () => { st.current.brake = false; })}>{trS('brake', lang)}</button>
        <button type="button" className="sig" onClick={signal}>✋ {trS('signal', lang)}</button>
        <button type="button" aria-label="Right" {...hold(() => { st.current.steer = 1; }, () => { if (st.current.steer > 0) st.current.steer = 0; })}>▶</button>
      </div>
    </div>
  );
}
