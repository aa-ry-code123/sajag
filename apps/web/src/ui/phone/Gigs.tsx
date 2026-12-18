// "Gigs": real deliveries around town. Take one, then travel to each stop yourself; the map beam shows the way.
import type { Lang, WorldState } from '@sajag/shared';
import { GIGS, gigBlocked, type Gig } from '../../state/gigs';
import { makeT, rupees } from './kit';

export interface PhoneGigs {
  flags: WorldState['flags'];
  offers: Gig[];
  active: Gig | null;
  placeName: (id: string) => string;
  take: (g: Gig) => void;
  cancel: () => void;
}

export function Gigs({ lang, gigs }: { lang: Lang; gigs: PhoneGigs }) {
  const t = makeT(lang);
  const step = (g: Gig, i: number) => {
    const place = gigs.placeName(g.stops[i]);
    return i === 0 ? t('gigPick', { place }) : i === g.stops.length - 1 ? t('gigDrop', { place }) : t('gigVia', { place });
  };
  const a = gigs.active;
  return (
    <div className="gg">
      <p className="note">{t('gigIntro')}</p>
      {a && (
        <section className="gg-card now">
          <h3>{GIGS[a.k].emoji} {t('gigNow')}: {t(`gk_${a.k}` as 'gk_tiffin')}</h3>
          <ol>{a.stops.map((_, i) => <li key={i} className={i < a.next ? 'done' : i === a.next ? 'next' : ''}>{step(a, i)}</li>)}</ol>
          <p>{t('gigPays', { n: rupees(a.pay) })} · {t('gigTipIn', { s: a.par })}</p>
          <button type="button" className="btn ghost small" onClick={gigs.cancel}>{t('gigCancel')}</button>
        </section>
      )}
      {!a && (gigs.offers.length ? gigs.offers.map((g, i) => {
        const block = gigBlocked(g, gigs.flags);
        return (
          <section key={i} className="gg-card">
            <h3>{GIGS[g.k].emoji} {t(`gk_${g.k}` as 'gk_tiffin')} <span className="gg-pay">{rupees(g.pay)}</span></h3>
            <ol>{g.stops.map((_, j) => <li key={j}>{step(g, j)}</li>)}</ol>
            <p className="note">{t('gigTipIn', { s: g.par })}</p>
            {block ? <p className="bz-warn">{t(block === 'plane' ? 'gigNeedPlane' : 'gigNeedRoad')}</p>
              : <button type="button" className="btn small" onClick={() => gigs.take(g)}>{t('gigTake')}</button>}
          </section>
        );
      }) : <p>{t('gigNone')}</p>)}
    </div>
  );
}
