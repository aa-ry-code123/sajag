// The Bazaar: things the player can buy with money they earned, and keep. Vehicles are owned for good (a licence
// from the RTO or the flight school is still the story's reason you may drive them); other things give a small
// lift once a day when used. Owned items are world flags 'own:<id>'.
import type { WorldState } from '@sajag/shared';
import { canAfford, spend } from './wallet';

type Flags = WorldState['flags'];

export type VehicleId = 'ecycle' | 'scooter' | 'car' | 'plane';
export type ItemId = VehicleId | 'kite' | 'cricket_bat' | 'football' | 'sketchbook' | 'headphones' | 'telescope' | 'bookshelf' | 'plant';

export interface ShopItem {
  id: ItemId;
  emoji: string;
  price: number;
  /** Vehicles: the licence flag needed to drive or fly it. */
  lic?: 'lic_cycle' | 'lic_scooter' | 'lic_car' | 'lic_pilot';
  /** Other things: what using it once a day does to energy (en) and mood (mo). */
  use?: { en?: number; mo?: number };
}

export const VEHICLES: ShopItem[] = [
  { id: 'ecycle', emoji: '🚲', price: 900, lic: 'lic_cycle' },
  { id: 'scooter', emoji: '🛵', price: 3500, lic: 'lic_scooter' },
  { id: 'car', emoji: '🚗', price: 12000, lic: 'lic_car' },
  { id: 'plane', emoji: '🛩️', price: 40000, lic: 'lic_pilot' },
];

export const THINGS: ShopItem[] = [
  { id: 'kite', emoji: '🪁', price: 60, use: { mo: 8, en: -3 } },
  { id: 'cricket_bat', emoji: '🏏', price: 450, use: { mo: 10, en: -6 } },
  { id: 'football', emoji: '⚽', price: 300, use: { mo: 9, en: -6 } },
  { id: 'sketchbook', emoji: '🎨', price: 150, use: { mo: 7 } },
  { id: 'headphones', emoji: '🎧', price: 900, use: { mo: 6, en: 2 } },
  { id: 'telescope', emoji: '🔭', price: 2500, use: { mo: 12 } },
  { id: 'bookshelf', emoji: '📚', price: 1200, use: { mo: 8, en: 3 } },
  { id: 'plant', emoji: '🪴', price: 200, use: { mo: 5, en: 2 } },
];

export const ALL_ITEMS = [...VEHICLES, ...THINGS];
export const item = (id: string) => ALL_ITEMS.find((i) => i.id === id);
export const owns = (f: Flags, id: ItemId) => !!f['own:' + id];
export const canDrive = (f: Flags, v: ShopItem) => !v.lic || !!f[v.lic];
export const usedToday = (f: Flags, id: ItemId, day: number) => Number(f['use:' + id] ?? -1) === day;

export type BuyResult = { ok: true; world: WorldState } | { ok: false; why: 'owned' | 'money' };
export function buy(world: WorldState, id: ItemId, at?: number): BuyResult {
  const it = item(id);
  if (!it || owns(world.flags, id)) return { ok: false, why: 'owned' };
  if (!canAfford(world, it.price)) return { ok: false, why: 'money' };
  const w = spend(world, it.price, 'buy:' + id, at);
  return { ok: true, world: { ...w, flags: { ...w.flags, ['own:' + id]: true } } };
}
