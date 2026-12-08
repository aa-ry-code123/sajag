// Gullak: the wallet. Balance, the countdown to Sunday's pocket money, the last few spends and earnings,
// and a card slot for the bicycle & road-safety licence (stream C sets flag `lic_cycle`).
import type { ReactNode } from 'react';
import type { Lang } from '@sajag/shared/src/types';
import { trp, type PhoneStrKey } from '@sajag/shared/src/i18nPhone';
import { IconShield, dateText, makeT, rupees, timeText } from './kit';

export interface PhoneWallet {
  balance: number;
  /** Day number of the next pocket money (a Sunday) and how many days away it is (0 = today). */
  pocketDay: number; pocketInDays: number;
  ledger: { at: number; amount: number; reason: string }[];
  licence: null | { name: string; number: string; issuedDay?: number };
}

export function reasonLabel(reason: string, lang: Lang) {
  const [head, tail] = reason.split(':');
  const key = ('led_' + head) as PhoneStrKey;
  const sub = tail ? (('led_' + head + '_' + tail) as PhoneStrKey) : null;
  try {
    const subTxt = sub ? trp(sub, lang) : undefined;
    if (subTxt) return subTxt;
    const txt = trp(key, lang);
    if (txt) return tail ? `${txt} (${tail})` : txt;
  } catch { /* not a known code */ }
  return reason;
}

export function WalletApp({ lang, w, header, today }: { lang: Lang; w: PhoneWallet; today: number; header: (title: string, opts?: { sub?: ReactNode }) => ReactNode }) {
  const t = makeT(lang);
  const items = [...w.ledger].reverse().slice(0, 8);
  const spentToday = w.ledger.filter((e) => Math.floor(e.at / 1440) === today && e.amount < 0).reduce((n, e) => n - e.amount, 0);
  return (
    <>
      {header('Gullak', { sub: t('walletTag') })}
      <div className="ph-body gk">
        <section className="gk-card" aria-label={t('walletBalance')}>
          <span className="gk-card-k">{t('walletBalance')}</span>
          <b className="gk-card-bal">{rupees(w.balance)}</b>
          <span className="gk-card-today">{t('walletSpentToday', { n: rupees(spentToday) })}</span>
          <svg className="gk-jali" viewBox="0 0 120 120" aria-hidden="true">
            <g fill="none" stroke="currentColor" strokeWidth="1.2">
              {Array.from({ length: 6 }, (_, i) => <circle key={i} cx="60" cy="60" r={10 + i * 10} />)}
              {Array.from({ length: 12 }, (_, i) => <ellipse key={'e' + i} cx="60" cy="30" rx="8" ry="26" transform={`rotate(${i * 30} 60 60)`} />)}
            </g>
          </svg>
        </section>
        <section className="gk-pocket">
          <div className="gk-pocket-dial" aria-hidden="true">
            {Array.from({ length: 7 }, (_, i) => <i key={i} className={i < 7 - Math.min(7, w.pocketInDays) ? 'on' : ''} />)}
          </div>
          <div>
            <b>{w.pocketInDays === 0 ? t('walletPocketToday') : t('walletPocketIn', { n: w.pocketInDays })}</b>
            <small>{t('walletPocketFrom', { date: dateText(w.pocketDay, lang, { weekday: 'long', day: 'numeric', month: 'short' }) })}</small>
          </div>
        </section>

        <h3 className="gk-h">{t('walletHistory')}</h3>
        {items.length === 0 ? <p className="ph-empty">{t('walletEmpty')}</p> : (
          <ul className="gk-ledger">
            {items.map((e, i) => (
              <li key={i} className={e.amount >= 0 ? 'in' : 'out'}>
                <span className="gk-led-ic" aria-hidden="true">{e.amount >= 0 ? '↓' : '↑'}</span>
                <span className="gk-led-main"><b>{reasonLabel(e.reason, lang)}</b><small>{t('day', { n: Math.floor(e.at / 1440) })} · {timeText(e.at % 1440, lang)}</small></span>
                <span className="gk-led-amt">{e.amount >= 0 ? '+' : '−'}{rupees(Math.abs(e.amount))}</span>
              </li>
            ))}
          </ul>
        )}

        <h3 className="gk-h">{t('walletCards')}</h3>
        {w.licence ? (
          <section className="gk-lic" aria-label={t('licTitle')}>
            <div className="gk-lic-top"><IconShield /><span>{t('licAuthority')}</span></div>
            <b className="gk-lic-title">{t('licTitle')}</b>
            <dl>
              <div><dt>{t('licName')}</dt><dd>{w.licence.name}</dd></div>
              <div><dt>{t('licNo')}</dt><dd className="mono">{w.licence.number}</dd></div>
              {w.licence.issuedDay && <div><dt>{t('licIssued')}</dt><dd>{dateText(w.licence.issuedDay, lang, { day: 'numeric', month: 'short', year: 'numeric' })}</dd></div>}
            </dl>
            <span className="gk-lic-photo" aria-hidden="true">{w.licence.name.slice(0, 1).toUpperCase()}</span>
          </section>
        ) : (
          <section className="gk-lic empty">
            <span className="gk-lic-plus" aria-hidden="true">+</span>
            <div><b>{t('licEmpty')}</b><small>{t('licEmptySub')}</small></div>
          </section>
        )}
      </div>
    </>
  );
}
