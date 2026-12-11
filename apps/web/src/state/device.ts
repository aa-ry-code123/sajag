// What kind of device the game runs on, so it can feel native on each: phones get low graphics and big touch
// controls, tablets medium, laptops and PCs high with keyboard and mouse. The player can always override the
// graphics in Settings; the game also steps down by itself if it can't keep a smooth frame rate.
export type DeviceKind = 'phone' | 'tablet' | 'desktop';
export type Quality = 'low' | 'medium' | 'high';

export function deviceKind(): DeviceKind {
  if (typeof window === 'undefined') return 'desktop';
  const touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1;
  const fine = matchMedia('(pointer: fine)').matches;
  // A touch laptop with a mouse or trackpad is still a laptop.
  if (!touch || (fine && navigator.maxTouchPoints <= 1)) return 'desktop';
  const short = Math.min(screen.width, screen.height);
  return short < 600 ? 'phone' : 'tablet';
}

const STEP: Quality[] = ['low', 'medium', 'high'];

/** Graphics that suit this device: phone low, tablet medium, laptop/PC high; one step lower on low-memory devices. */
export function defaultQuality(kind = deviceKind()): Quality {
  let q: Quality = kind === 'phone' ? 'low' : kind === 'tablet' ? 'medium' : 'high';
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  if (mem !== undefined && mem < 4 && q !== 'low') q = STEP[STEP.indexOf(q) - 1];
  return q;
}
export const lowerQuality = (q: Quality): Quality | null => (q === 'low' ? null : STEP[STEP.indexOf(q) - 1]);

/** Phones and tablets: full screen and landscape when the game starts (ignored where not allowed). */
export async function goNative(kind = deviceKind()) {
  if (kind === 'desktop') return;
  try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch { /* not allowed */ }
  try { await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.('landscape'); } catch { /* not supported */ }
}

/** A short buzz on phones for important moments (new message, choices). */
export const buzz = (ms = 15) => { try { if (deviceKind() !== 'desktop') navigator.vibrate?.(ms); } catch { /* ignore */ } };

/** Marks <html> with the device kind, so the CSS can size controls and the HUD for it. */
export function markDevice() {
  const k = deviceKind();
  document.documentElement.dataset.device = k;
  return k;
}
