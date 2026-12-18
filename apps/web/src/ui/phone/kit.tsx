// Shared bits of the in-game phone: string helper, clock text, icons and the wallpaper.
import type { ReactNode } from 'react';
import type { Lang } from '@sajag/shared/src/types';
import { trp, type PhoneStrKey } from '@sajag/shared/src/i18nPhone';

export const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
export type T = (k: PhoneStrKey, vars?: Record<string, string | number>) => string;
export const makeT = (lang: Lang): T => (k, vars) => (vars ? fill(trp(k, lang), vars) : trp(k, lang));

export function clockParts(minutes: number, lang: Lang) {
  const m = ((Math.floor(minutes) % 1440) + 1440) % 1440;
  const h24 = Math.floor(m / 60);
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return { hm: `${h}:${String(m % 60).padStart(2, '0')}`, ap: trp(h24 < 12 ? 'am' : 'pm', lang) };
}
export const timeText = (minutes: number, lang: Lang) => { const c = clockParts(minutes, lang); return `${c.hm} ${c.ap}`; };
/** Game day 1 = Friday 1 January 2027. */
export const gameDate = (day: number) => new Date(2027, 0, day);
export function dateText(day: number, lang: Lang, opts: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' }) {
  try { return new Intl.DateTimeFormat(`${lang}-IN`, opts).format(gameDate(day)); } catch { return gameDate(day).toDateString(); }
}
export const initials = (name: string) => {
  const w = name.replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/).filter(Boolean);
  return ((w[0]?.[0] ?? '?') + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase();
};
export const rupees = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

// ---------- icons ----------
export type IconProps = { className?: string };
export const Svg = ({ children, className, vb = '0 0 24 24' }: { children: ReactNode; className?: string; vb?: string }) => (
  <svg className={className} viewBox={vb} aria-hidden="true" focusable="false">{children}</svg>
);
const S = { stroke: 'currentColor', fill: 'none', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
export const IconMessages = (p: IconProps) => (
  <Svg {...p}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.6 3.8a.6.6 0 0 1-1-.46V16A2.5 2.5 0 0 1 4 13.5z" fill="currentColor" /><circle cx="8.5" cy="9.6" r="1.25" fill="var(--ph-icon-ink)" /><circle cx="12" cy="9.6" r="1.25" fill="var(--ph-icon-ink)" /><circle cx="15.5" cy="9.6" r="1.25" fill="var(--ph-icon-ink)" /></Svg>
);
export const IconMap = (p: IconProps) => (
  <Svg {...p}><path d="M3 6.2 8.5 4l7 2.4L21 4.3v13.5L15.5 20l-7-2.4L3 19.7z" fill="currentColor" opacity=".45" /><path d="M8.5 4v13.6M15.5 6.4V20" stroke="currentColor" strokeWidth="1.4" fill="none" /><path d="M12 6.2a3.6 3.6 0 0 0-3.6 3.6c0 2.7 3.6 6.4 3.6 6.4s3.6-3.7 3.6-6.4A3.6 3.6 0 0 0 12 6.2z" fill="currentColor" /><circle cx="12" cy="9.8" r="1.4" fill="var(--ph-icon-ink)" /></Svg>
);
export const IconCase = (p: IconProps) => (
  <Svg {...p}><rect x="3" y="4" width="18" height="16" rx="2.2" fill="currentColor" opacity=".45" /><rect x="5.6" y="6.6" width="5.4" height="4.6" rx=".6" fill="currentColor" /><rect x="13" y="12.4" width="5.4" height="4.8" rx=".6" fill="currentColor" /><path d="M8.3 9 15.7 14.8" stroke="var(--ph-icon-ink)" strokeWidth="1.3" strokeDasharray="1.6 1.4" /><circle cx="8.3" cy="6.6" r="1.3" fill="var(--ph-icon-ink)" /><circle cx="15.7" cy="12.4" r="1.3" fill="var(--ph-icon-ink)" /></Svg>
);
export const IconCall = (p: IconProps) => (
  <Svg {...p}><path d="M6.6 3.3 9 3a1 1 0 0 1 1 .66l1.1 3.3a1 1 0 0 1-.3 1.07L9.3 9.4a12 12 0 0 0 5.3 5.3l1.37-1.5a1 1 0 0 1 1.07-.3l3.3 1.1a1 1 0 0 1 .66 1l-.3 2.4A2.6 2.6 0 0 1 18.1 20 14.6 14.6 0 0 1 4 5.9a2.6 2.6 0 0 1 2.6-2.6z" fill="currentColor" /></Svg>
);
export const IconHelp = (p: IconProps) => (
  <Svg {...p}><path d="M12 2.6 19.6 5.6v5.6c0 4.6-3.2 8.4-7.6 10.2-4.4-1.8-7.6-5.6-7.6-10.2V5.6z" fill="currentColor" /><path d="M12 16.4s-4-2.5-4-5.3A2.2 2.2 0 0 1 12 9.8a2.2 2.2 0 0 1 4 1.3c0 2.8-4 5.3-4 5.3z" fill="var(--ph-icon-ink)" /></Svg>
);
export const IconWallet = (p: IconProps) => (
  <Svg {...p}><path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v2.5" fill="none" stroke="currentColor" strokeWidth="2" /><rect x="3.5" y="7" width="17.5" height="12.5" rx="2.6" fill="currentColor" /><rect x="14.2" y="11.2" width="7.8" height="4.4" rx="2.2" fill="var(--ph-icon-ink)" /><circle cx="16.6" cy="13.4" r="1" fill="currentColor" /></Svg>
);
export const IconBack = (p: IconProps) => <Svg {...p}><path d="M15.5 4.5 7.5 12l8 7.5" {...S} strokeWidth={2.6} /></Svg>;
export const IconNavBack = (p: IconProps) => <Svg {...p}><path d="M16.5 5.5v13L6.5 12z" {...S} /></Svg>;
export const IconNavHome = (p: IconProps) => <Svg {...p}><circle cx="12" cy="12" r="6.5" {...S} /></Svg>;
export const IconNavDown = (p: IconProps) => <Svg {...p}><path d="M6 9.5 12 15.5l6-6" {...S} strokeWidth={2.4} /></Svg>;
export const IconLock = (p: IconProps) => <Svg {...p}><rect x="5" y="10.5" width="14" height="10" rx="2" fill="currentColor" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" stroke="currentColor" strokeWidth="2.2" fill="none" /></Svg>;
export const IconPin = (p: IconProps) => <Svg {...p}><path d="M12 2.5a6.5 6.5 0 0 0-6.5 6.5c0 4.9 6.5 12.5 6.5 12.5s6.5-7.6 6.5-12.5A6.5 6.5 0 0 0 12 2.5z" fill="currentColor" /><circle cx="12" cy="9" r="2.4" fill="#fff" /></Svg>;
export const IconWarn = (p: IconProps) => <Svg {...p}><path d="M12 3 22 20.5H2z" fill="currentColor" /><path d="M12 9.5v5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" /><circle cx="12" cy="17.4" r="1.3" fill="#fff" /></Svg>;
export const IconCheck = (p: IconProps) => <Svg {...p}><circle cx="12" cy="12" r="10" fill="currentColor" /><path d="m7.2 12.4 3.2 3.2 6.4-6.8" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>;
export const IconCross = (p: IconProps) => <Svg {...p}><circle cx="12" cy="12" r="10" fill="currentColor" /><path d="m8.5 8.5 7 7m0-7-7 7" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" /></Svg>;
export const IconQuestion = (p: IconProps) => <Svg {...p}><path d="M9.3 9.2a2.8 2.8 0 1 1 3.9 2.6c-.8.35-1.2.9-1.2 1.8v.6" stroke="currentColor" strokeWidth="2.2" fill="none" strokeLinecap="round" /><circle cx="12" cy="17.6" r="1.35" fill="currentColor" /></Svg>;
export const IconAdult = (p: IconProps) => <Svg {...p}><circle cx="9" cy="7" r="3.2" fill="currentColor" /><path d="M3.5 20c0-3.6 2.5-6.3 5.5-6.3s5.5 2.7 5.5 6.3z" fill="currentColor" /><circle cx="17" cy="10" r="2.3" fill="currentColor" opacity=".7" /><path d="M13.6 20c.2-2.8 1.6-4.7 3.4-4.7s3.4 1.9 3.5 4.7z" fill="currentColor" opacity=".7" /></Svg>;
export const IconBag = (p: IconProps) => <Svg {...p}><path d="M5 8h14l-1.2 12H6.2z" stroke="currentColor" strokeWidth="2" fill="none" strokeLinejoin="round" /><path d="M9 8V6a3 3 0 0 1 6 0v2" stroke="currentColor" strokeWidth="2" fill="none" /></Svg>;
export const IconBox = (p: IconProps) => <Svg {...p}><path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z" stroke="currentColor" strokeWidth="2" fill="none" strokeLinejoin="round" /><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9" stroke="currentColor" strokeWidth="1.6" fill="none" /></Svg>;
export const IconGlobe = (p: IconProps) => <Svg {...p}><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" fill="none" /><path d="M3 12h18M12 3c2.6 2.6 2.6 15.4 0 18M12 3c-2.6 2.6-2.6 15.4 0 18" stroke="currentColor" strokeWidth="1.6" fill="none" /></Svg>;
export const IconReelz = (p: IconProps) => (
  <Svg {...p}><rect x="4" y="2.5" width="16" height="19" rx="4" fill="currentColor" /><path d="M10 8.6v6.8l5.6-3.4z" fill="var(--ph-icon-ink)" /><path d="M4.6 6.5h14.8" stroke="var(--ph-icon-ink)" strokeWidth="1.1" opacity=".5" /></Svg>
);
export const IconWellbeing = (p: IconProps) => (
  <Svg {...p}><path d="M12 21.2c-5-3.1-8.4-6.3-8.4-10.2A4.6 4.6 0 0 1 12 8.3 4.6 4.6 0 0 1 20.4 11c0 3.9-3.4 7.1-8.4 10.2z" fill="currentColor" /><path d="M7.5 13h2.6l1.4-2.6 2 4.4 1.3-1.8h2.2" stroke="var(--ph-icon-ink)" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
);
export const IconRide = (p: IconProps) => (
  <Svg {...p}><path d="M3.5 15.5V10c0-2.8 2-5 5-5h6.2c1.6 0 2.7.8 3.3 2.2l2.3 5.3v3z" fill="currentColor" /><path d="M8.5 7.2h5.4l1.8 4H8.5z" fill="var(--ph-icon-ink)" opacity=".8" /><circle cx="7" cy="17" r="2.6" fill="currentColor" stroke="var(--ph-icon-ink)" strokeWidth="1.3" /><circle cx="17.6" cy="17" r="2.6" fill="currentColor" stroke="var(--ph-icon-ink)" strokeWidth="1.3" /></Svg>
);
export const IconChannel = (p: IconProps) => (
  <Svg {...p}><rect x="2.5" y="7" width="13" height="11" rx="2.4" fill="currentColor" /><path d="m16.5 10.6 5-2.8v9.4l-5-2.8z" fill="currentColor" /><circle cx="6.5" cy="10.8" r="1.4" fill="var(--ph-icon-ink)" /><path d="M5 3.5h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></Svg>
);
export const IconHeart = (p: IconProps) => <Svg {...p}><path d="M12 20.5C6.6 16.9 3 13.8 3 9.6A4.6 4.6 0 0 1 12 7.8a4.6 4.6 0 0 1 9 1.8c0 4.2-3.6 7.3-9 10.9z" fill="currentColor" /></Svg>;
export const IconWalk = (p: IconProps) => <Svg {...p}><circle cx="13" cy="4.2" r="2" fill="currentColor" /><path d="m9.5 21 2.2-6.2 2.6 2.4V21M8 11.5l2.4-3.6 3.4.4 1.6 3.2 2.6 1M11.7 14.8l.9-6.3" {...S} strokeWidth={2.1} /></Svg>;
export const IconSearch = (p: IconProps) => <Svg {...p}><circle cx="10.5" cy="10.5" r="6" {...S} strokeWidth={2.2} /><path d="m15 15 5 5" {...S} strokeWidth={2.4} /></Svg>;
export const IconClock = (p: IconProps) => <Svg {...p}><circle cx="12" cy="12" r="8.5" {...S} /><path d="M12 7.5V12l3 2" {...S} /></Svg>;
export const IconStar = (p: IconProps) => <Svg {...p}><path d="m12 2.8 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" fill="currentColor" /></Svg>;
export const IconShare = (p: IconProps) => <Svg {...p}><circle cx="18" cy="5.5" r="2.6" fill="currentColor" /><circle cx="6" cy="12" r="2.6" fill="currentColor" /><circle cx="18" cy="18.5" r="2.6" fill="currentColor" /><path d="m8.3 10.8 7.4-4M8.3 13.2l7.4 4" {...S} /></Svg>;
export const IconChat = (p: IconProps) => <Svg {...p}><path d="M4 6a2.5 2.5 0 0 1 2.5-2.5h11A2.5 2.5 0 0 1 20 6v7.5a2.5 2.5 0 0 1-2.5 2.5H10l-5 4v-4.5A2.5 2.5 0 0 1 4 13.5z" {...S} /></Svg>;
export const IconShield = (p: IconProps) => <Svg {...p}><path d="M12 2.8 19.4 5.6v5.6c0 4.5-3.1 8.2-7.4 10-4.3-1.8-7.4-5.5-7.4-10V5.6z" fill="currentColor" /><path d="m8.6 12 2.4 2.4 4.4-4.8" stroke="var(--ph-icon-ink, #fff)" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>;
export const IconMoon = (p: IconProps) => <Svg {...p}><path d="M19.5 14.6A8 8 0 0 1 9.4 4.5a8 8 0 1 0 10.1 10.1z" fill="currentColor" /></Svg>;
export const IconPlus = (p: IconProps) => <Svg {...p}><path d="M12 5v14M5 12h14" {...S} strokeWidth={2.4} /></Svg>;
export const IconMinus = (p: IconProps) => <Svg {...p}><path d="M5 12h14" {...S} strokeWidth={2.4} /></Svg>;
export const IconFlag = (p: IconProps) => <Svg {...p}><path d="M5 21V4" {...S} /><path d="M5 4h12l-2.5 4L17 12H5z" fill="currentColor" /></Svg>;

// ---------- vehicles (ride app) ----------
export type RideKind = 'auto' | 'moto' | 'cab' | 'black';
export function VehicleArt({ kind, color, className }: { kind: RideKind; color?: string; className?: string }) {
  if (kind === 'auto') return (
    <svg className={className} viewBox="0 0 64 40" aria-hidden="true">
      <path d="M10 30V17c0-6 5-11 12-11h17c5 0 8 2 10 6l7 14v4z" fill={color ?? '#2f9e44'} />
      <path d="M10 17c0-6 5-11 12-11h17c5 0 8 2 10 6l1.5 3H10z" fill="#1c1d22" />
      <path d="M44 9.5h3.6l5.4 10H44z" fill="#bfe3f2" opacity=".9" />
      <rect x="10" y="22" width="34" height="8" rx="1" fill="#f6c915" />
      <circle cx="18" cy="32" r="5.2" fill="#22242a" /><circle cx="18" cy="32" r="2" fill="#b8bcc6" />
      <circle cx="50" cy="32" r="5.2" fill="#22242a" /><circle cx="50" cy="32" r="2" fill="#b8bcc6" />
    </svg>
  );
  if (kind === 'moto') return (
    <svg className={className} viewBox="0 0 64 40" aria-hidden="true">
      <path d="M14 28c2-8 8-11 16-11h8l6-8h5l-4 10 6 9z" fill={color ?? '#e2463c'} />
      <rect x="24" y="12" width="15" height="5" rx="2.5" fill="#1c1d22" />
      <path d="M44 9h3l2-4" stroke="#1c1d22" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <circle cx="16" cy="31" r="6" fill="#22242a" /><circle cx="16" cy="31" r="2.2" fill="#b8bcc6" />
      <circle cx="50" cy="31" r="6" fill="#22242a" /><circle cx="50" cy="31" r="2.2" fill="#b8bcc6" />
    </svg>
  );
  const body = kind === 'black' ? (color ?? '#15171c') : (color ?? '#f7f7f2');
  return (
    <svg className={className} viewBox="0 0 64 40" aria-hidden="true">
      <path d="M4 29v-7c0-2 1.4-3.4 3.4-3.8L17 16l7-7h18l8 7 8 1.5c2 .4 3 2 3 4V29z" fill={body} stroke={kind === 'black' ? '#3a3e48' : '#c9cbc2'} strokeWidth="1.2" />
      <path d="M25 11h7v6H19zM34 11h7l6 6H34z" fill={kind === 'black' ? '#4a5262' : '#bfe3f2'} />
      {kind === 'cab' && <rect x="27" y="5" width="11" height="4" rx="1" fill="#f6c915" />}
      {kind === 'cab' && <rect x="6" y="21" width="52" height="3" fill="#f6c915" />}
      {kind === 'black' && <path d="M8 22h48" stroke="#c8a45a" strokeWidth="1" />}
      <circle cx="16" cy="30" r="5.4" fill="#22242a" /><circle cx="16" cy="30" r="2.1" fill="#b8bcc6" />
      <circle cx="48" cy="30" r="5.4" fill="#22242a" /><circle cx="48" cy="30" r="2.1" fill="#b8bcc6" />
    </svg>
  );
}

// ---------- wallpaper: dusk over Palanpur, kites in the sky ----------
export function Wallpaper({ className }: IconProps) {
  const kite = (x: number, y: number, s: number, c: string, r: number, tail: string) => (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      <path d="M0 -14 11 0 0 16 -11 0z" fill={c} />
      <path d="M0 -14V16M-11 0H11" stroke="rgba(0,0,0,.25)" strokeWidth=".8" />
      <path d={`M0 16 ${tail}`} stroke="rgba(255,255,255,.7)" strokeWidth=".8" fill="none" />
    </g>
  );
  return (
    <svg className={className} viewBox="0 0 360 780" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="wp-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b2350" /><stop offset=".42" stopColor="#3b3a7a" />
          <stop offset=".7" stopColor="#b5527a" /><stop offset=".88" stopColor="#f08a4b" /><stop offset="1" stopColor="#f7b94a" />
        </linearGradient>
        <radialGradient id="wp-sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#ffe2a0" /><stop offset=".55" stopColor="#ffc35c" stopOpacity=".9" /><stop offset="1" stopColor="#ffc35c" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="360" height="780" fill="url(#wp-sky)" />
      <circle cx="250" cy="640" r="90" fill="url(#wp-sun)" />
      {[[40, 70], [120, 40], [300, 90], [210, 150], [80, 200], [330, 230], [160, 260]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 1 : 1.5} fill="#fff" opacity=".6" />)}
      {kite(92, 330, 1.6, '#f4a62a', -14, 'q-6 14 4 26 q8 10 -2 22')}
      {kite(262, 250, 1.1, '#e2463c', 10, 'q8 12 -2 22 q-8 10 4 18')}
      {kite(196, 420, .8, '#45e0c0', -6, 'q-4 10 3 18')}
      {kite(310, 470, .6, '#ffd23d', 18, 'q4 8 -2 14')}
      <path d="M92 346 C 130 470 180 560 210 700" stroke="rgba(255,255,255,.35)" strokeWidth=".8" fill="none" />
      <path d="M0 780V690h18v-22l10-8 10 8v22h20v-40h8v-6h4v6h8v40h22v-30q15-18 30 0v30h14v-58l6-12 6 12v58h16v-20h30v-34q14-20 28 0v34h20v-48h4l4-10 4 10h4v48h26v-26h20v26h18V780z" fill="#1a1530" opacity=".92" />
      <path d="M0 780v-40h50v-10h40v14h60v-8h70v12h50v-16h60v20h30v28z" fill="#120f22" />
    </svg>
  );
}
