// Packing the school bag on the study table: drag (or tap) things into the open bag, following the timetable.
import { useMemo, useState } from 'react';
import { fmt, trS, type Lang } from '@sajag/shared';
import { BAG_LIMIT_KG, ITEMS, ITEM_LIST, SUBJECTS, bagKg, dateLabel, daySlots, requiredItems, type ItemId } from '../../state/school';
import { useDrag } from './drag';
import { itemName, slotName } from './common';

const ICON: Partial<Record<ItemId, string>> = {
  geometry: '📐', pe_shoes: '👟', library_book: '📕', art_kit: '🎨', id_card: '🪪', lunch: '🍱', bottle: '💧', diary: '📒', comic: '💥', ball: '🎾', game: '🎮',
};

function Thing({ id, lang }: { id: ItemId; lang: Lang }) {
  const it = ITEMS[id];
  const color = it.subject ? SUBJECTS[it.subject].color : '#888';
  if (it.kind === 'book' || it.kind === 'notebook') {
    return (
      <span className={'bag-book ' + it.kind} style={{ ['--subj' as string]: color }}>
        <span className="bag-label">{itemName(id, lang)}</span>
      </span>
    );
  }
  return <span className={'bag-thing k-' + it.kind}><span className="bag-ic" aria-hidden="true">{ICON[id]}</span><span className="bag-label">{itemName(id, lang)}</span></span>;
}

export function BagPack({ day, lang, initial, onDone, onClose }: { day: number; lang: Lang; initial: ItemId[]; onDone: (items: ItemId[]) => void; onClose: () => void }) {
  const [inBag, setInBag] = useState<ItemId[]>(initial);
  const need = useMemo(() => requiredItems(day), [day]);
  const toggle = (id: string) => setInBag((b) => (b.includes(id as ItemId) ? b.filter((x) => x !== id) : [...b, id as ItemId]));
  const { handle, ghost } = useDrag((id, target) => {
    if (target === 'bag' && !inBag.includes(id as ItemId)) setInBag((b) => [...b, id as ItemId]);
    if (target === 'table' && inBag.includes(id as ItemId)) setInBag((b) => b.filter((x) => x !== id));
  }, toggle);
  const kg = bagKg(inBag);
  const missing = need.filter((i) => !inBag.includes(i));
  const heavy = kg > BAG_LIMIT_KG;
  const slots = daySlots(day).filter((s) => s.kind === 'period' || s.kind === 'exam');
  return (
    <div className="sc-scrim">
      <section className="bagpack" role="dialog" aria-modal="true" aria-label={trS('packBag', lang)}>
        <header className="bp-head">
          <h2>{fmt(trS('bagFor', lang), { date: dateLabel(day, lang) })}</h2>
          <ol className="bp-tt" aria-label={trS('timetable', lang)}>
            {slots.map((s) => <li key={s.start} style={{ ['--subj' as string]: s.subject ? SUBJECTS[s.subject].color : '#888' }}>{slotName(s, lang)}</li>)}
          </ol>
          <button type="button" className="sc-x" onClick={onClose} aria-label={trS('close', lang)}>×</button>
        </header>
        <p className="bp-hint">{trS('bagHint', lang)}</p>
        <div className="bp-stage">
          <div className="bp-table" data-drop="table">
            {ITEM_LIST.filter((i) => !inBag.includes(i)).map((id) => (
              <button key={id} type="button" className="bp-item" aria-label={itemName(id, lang)} {...handle(id, <Thing id={id} lang={lang} />)}>
                <Thing id={id} lang={lang} />
              </button>
            ))}
          </div>
          <div className={'bp-bag' + (heavy ? ' heavy' : '')} data-drop="bag">
            <span className="bp-flap" aria-hidden="true" />
            <div className="bp-inside">
              {inBag.length === 0 && <span className="bp-empty">🎒</span>}
              {inBag.map((id) => (
                <button key={id} type="button" className="bp-item in" aria-label={itemName(id, lang)} {...handle(id, <Thing id={id} lang={lang} />)}>
                  <Thing id={id} lang={lang} />
                </button>
              ))}
            </div>
            <div className="bp-weight">
              <span>{trS('bagWeight', lang)}</span>
              <span className="bp-scale"><i style={{ width: `${Math.min(100, (kg / (BAG_LIMIT_KG * 1.4)) * 100)}%` }} /><b style={{ left: `${(1 / 1.4) * 100}%` }} /></span>
              <span className="bp-kg">{kg.toFixed(1)} kg</span>
            </div>
          </div>
        </div>
        <footer className="bp-foot">
          <p className={'bp-status' + (missing.length || heavy ? '' : ' ok')}>
            {heavy ? trS('bagHeavy', lang) : missing.length ? fmt(trS('bagStill', lang), { n: missing.map((m) => itemName(m, lang)).join(', ') }) : trS('bagReady', lang)}
          </p>
          <button type="button" className="btn" onClick={() => onDone(inBag)}>{trS('bagZip', lang)}</button>
        </footer>
        {ghost}
      </section>
    </div>
  );
}
