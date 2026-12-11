// The vehicle stand: e-cycle, scooter and car rentals. A vehicle unlocks with its RTO licence.
import { fmt, trS, type Lang, type WorldState } from '@sajag/shared';
import { RENTALS, hasLic, hhmm, type RentKind } from '../../state/school';
import { useEscape } from './common';

const ICON: Record<RentKind, string> = { ecycle: '🚲', scooter: '🛵', car: '🚗' };
const LIC_NAME = { cycle: 'licCard', scooter: 'licCls_scooter', car: 'licCls_car' } as const;

export function RentSheet({ lang, flags, active, onRent, onReturn, onClose }: {
  lang: Lang; flags: WorldState['flags']; active: { k: RentKind; until: number } | null;
  onRent: (k: RentKind) => void; onReturn: () => void; onClose: () => void;
}) {
  useEscape(onClose);
  return (
    <div className="sc-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="rent" role="dialog" aria-modal="true" aria-label={trS('rentTitle', lang)}>
        <header className="rent-head">
          <h2>{trS('rentTitle', lang)}</h2>
          <button type="button" className="sc-x" onClick={onClose} aria-label={trS('close', lang)}>×</button>
        </header>
        <p className="rent-intro">{trS('rentIntro', lang)}</p>
        <ul className="rent-list">
          {RENTALS.map((r) => {
            const ok = hasLic(flags, r.lic);
            const inUse = active?.k === r.k;
            return (
              <li key={r.k}>
                <button type="button" className={`rent-opt${ok ? '' : ' locked'}`} disabled={!ok || !!active} onClick={() => onRent(r.k)}>
                  <span className="rent-ic" aria-hidden="true">{ok || inUse ? ICON[r.k] : '🔒'}</span>
                  <span className="rent-main">
                    <b>{trS(`rent_${r.k}`, lang)}</b>
                    <small>{inUse ? fmt(trS('rentActive', lang), { time: hhmm(active!.until % 1440) })
                      : ok ? fmt(trS('rentPrice', lang), { p: r.price, m: r.minutes })
                        : fmt(trS('rentNeeds', lang), { lic: trS(LIC_NAME[r.lic], lang) })}</small>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {active && <button type="button" className="btn block" onClick={onReturn}>{trS('rentReturn', lang)}</button>}
      </section>
    </div>
  );
}
