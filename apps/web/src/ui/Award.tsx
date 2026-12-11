// The ending: the Sajag Nagrik Samman certificate and medal, given at the Kite Ground (beat s34).
import { tr, type Ending, type Lang } from '@sajag/shared';
import { trs } from '@sajag/shared/src/i18nStory';
import './caseboard.css';

export function AwardScreen({ lang, name, strings, hotspots, warnings, ending, onDone }: {
  lang: Lang; name: string; strings: number; hotspots: number; warnings: number; ending?: Ending; onDone: () => void;
}) {
  const stats = trs('awStats', lang, { a: strings, b: hotspots, c: warnings }).split(' · ');
  return (
    <div className="awx" role="dialog" aria-modal="true" aria-label={trs('awTitle', lang)}>
      <div className="awx-sky" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => <span key={i} className="awx-kite" style={{ left: `${6 + i * 11}%`, animationDelay: `${(i % 4) * 0.7}s`, ['--hue' as string]: `${(i * 47) % 360}` }} />)}
      </div>
      <article className="awx-cert">
        <div className="awx-medal" aria-hidden="true">
          <svg viewBox="0 0 120 170">
            <path d="M38 0 h18 l14 70 h-18z" fill="#c8102e" /><path d="M64 0 h18 l-14 70 h-18z" fill="#f4c430" />
            <circle cx="60" cy="112" r="46" fill="#d9a520" /><circle cx="60" cy="112" r="38" fill="#f3c74a" stroke="#a8770e" strokeWidth="2" />
            <path d="M60 86 L80 112 L60 138 L40 112 Z" fill="#c8102e" /><path d="M60 86 V138 M40 112 H80" stroke="#7d0a1c" strokeWidth="1.5" />
            <path d="M60 138 q-6 8 0 14 q6 6 0 12" fill="none" stroke="#7d0a1c" strokeWidth="2" />
          </svg>
        </div>
        <p className="awx-sub">{trs('awSub', lang)}</p>
        <h1>{trs('awTitle', lang)}</h1>
        <p className="awx-to">{trs('awTo', lang)}</p>
        <p className="awx-name">{name}</p>
        <p className="awx-for">{trs('awFor', lang)}</p>
        <ul className="awx-stats">{stats.map((s) => { const m = s.match(/^(\d+)\s*(.*)$/); return <li key={s}>{m ? <><b>{m[1]}</b> {m[2]}</> : s}</li>; })}</ul>
        <div className="awx-signs">
          <div><span className="awx-sig">N. Vaghela</span><small>{trs('awCollector', lang)}</small></div>
          <div><span className="awx-sig">Kavita Rawat</span><small>{trs('awCyber', lang)}</small></div>
        </div>
        <p className="awx-date">{trs('awDate', lang)}</p>
        {ending && <p className="awx-ending"><small>{tr('yourEnding', lang)}</small><b>{ending.title}</b>{ending.blurb}</p>}
        <p className="awx-end">{trs('awEnding', lang)}</p>
        <button type="button" className="btn awx-btn" onClick={onDone} autoFocus>{trs('awContinue', lang)}</button>
      </article>
    </div>
  );
}
