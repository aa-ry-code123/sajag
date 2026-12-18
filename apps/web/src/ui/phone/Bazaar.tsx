// "Bazaar": buy vehicles and things with money earned in town, and keep them. Owned vehicles can be called to
// wherever the player is; other things give a small lift once a day.
import { useState } from 'react';
import type { Lang, WorldState } from '@sajag/shared';
import { THINGS, VEHICLES, canDrive, owns, usedToday, type ItemId, type ShopItem } from '../../state/shop';
import { makeT, rupees } from './kit';

export interface PhoneBazaar {
  flags: WorldState['flags'];
  coins: number;
  day: number;
  buy: (id: ItemId) => void;
  bring: (id: ItemId) => void;
  park: () => void;
  use: (id: ItemId) => void;
}

export function Bazaar({ lang, bz }: { lang: Lang; bz: PhoneBazaar }) {
  const t = makeT(lang);
  const [tab, setTab] = useState<'v' | 't'>('v');
  const row = (it: ShopItem) => {
    const mine = owns(bz.flags, it.id);
    const name = t(`it_${it.id}` as 'it_car');
    return (
      <li key={it.id} className={'bz-item' + (mine ? ' mine' : '')}>
        <span className="bz-emoji" aria-hidden="true">{it.emoji}</span>
        <span className="bz-name"><b>{name}</b><small>{mine ? t('bzOwned') : rupees(it.price)}</small>
          {it.id === 'plane' && <small>{t('bzPlaneNote')}</small>}
          {mine && it.lic && !canDrive(bz.flags, it) && <small className="bz-warn">{t('bzNeedLic')}</small>}</span>
        {!mine && <button type="button" className="btn small" disabled={bz.coins < it.price} onClick={() => bz.buy(it.id)}>{t('bzBuy')}</button>}
        {mine && it.lic && it.id !== 'plane' && canDrive(bz.flags, it) && <button type="button" className="btn small" onClick={() => bz.bring(it.id)}>{t('bzBring')}</button>}
        {mine && it.use && (usedToday(bz.flags, it.id, bz.day)
          ? <small className="bz-used">{t('bzUsed')}</small>
          : <button type="button" className="btn small" onClick={() => bz.use(it.id)}>{t('bzUse')}</button>)}
      </li>
    );
  };
  return (
    <div className="bz">
      <p className="bz-bal">{t('bzBalance', { n: rupees(bz.coins) })}</p>
      <div className="seg" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'v'} className={tab === 'v' ? 'on' : ''} onClick={() => setTab('v')}>{t('bzVehicles')}</button>
        <button type="button" role="tab" aria-selected={tab === 't'} className={tab === 't' ? 'on' : ''} onClick={() => setTab('t')}>{t('bzThings')}</button>
      </div>
      <ul className="bz-list">{(tab === 'v' ? VEHICLES : THINGS).map(row)}</ul>
      {tab === 'v' && VEHICLES.some((v) => v.id !== 'plane' && owns(bz.flags, v.id)) && <button type="button" className="btn ghost small" onClick={bz.park}>{t('bzPark')}</button>}
      {bz.coins < 60 && <p className="note">{t('bzBroke')}</p>}
    </div>
  );
}
