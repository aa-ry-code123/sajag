import { useEffect } from 'react';
import { fmt, trS, type Lang, type SchoolKey } from '@sajag/shared';
import { ITEMS, type ItemId, type Slot, type Subject } from '../../state/school';

export const subjName = (s: Subject, lang: Lang) => trS(('sub_' + s) as SchoolKey, lang);
export function itemName(id: ItemId, lang: Lang) {
  const it = ITEMS[id];
  if (it.kind === 'book' && it.subject) return fmt(trS('itemBook', lang), { subject: subjName(it.subject, lang) });
  if (it.kind === 'notebook' && it.subject) return fmt(trS('itemNotebook', lang), { subject: subjName(it.subject, lang) });
  return trS(('item_' + id) as SchoolKey, lang);
}
export function slotName(s: Slot, lang: Lang) {
  if (s.kind === 'assembly') return trS('assembly', lang);
  if (s.kind === 'lunch') return trS('lunch', lang);
  if (s.kind === 'diary') return trS('diaryTime', lang);
  if (s.kind === 'exam' && s.exam) return `${fmt(trS('unitTest', lang), { n: s.exam.test })}: ${subjName(s.exam.subject, lang)}`;
  return s.subject ? subjName(s.subject, lang) : '';
}

/** Escape closes a school screen without reaching the game's own Escape handler. */
export function useEscape(onClose: (() => void) | null) {
  useEffect(() => {
    if (!onClose) return;
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault(); e.stopPropagation();
      onClose();
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, [onClose]);
}
