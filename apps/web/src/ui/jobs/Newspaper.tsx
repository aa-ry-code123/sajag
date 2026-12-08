// Banas Samachar, early morning: fold papers with a timing tap. Fold 6 of 8 neatly to finish the bundle.
import { useEffect, useRef, useState } from 'react';
import { makeT } from '../phone/kit';
import type { JobGameProps } from './JobRunner';

const TOTAL = 8, NEED = 6;

export function NewspaperGame({ lang, onWin, onLose }: JobGameProps) {
  const t = makeT(lang);
  const [n, setN] = useState(0);
  const [good, setGood] = useState(0);
  const [zone, setZone] = useState(() => 20 + Math.random() * 55);
  const [flash, setFlash] = useState<'good' | 'miss' | null>(null);
  const pos = useRef(0);
  const dirRef = useRef(1);
  const bar = useRef<HTMLSpanElement>(null);
  const paused = useRef(false);
  const W = 18;

  useEffect(() => {
    let raf = 0, last = performance.now();
    const speed = 55 + n * 9; // % per second, a little faster each paper
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!paused.current) {
        pos.current += dirRef.current * speed * dt;
        if (pos.current > 100) { pos.current = 100; dirRef.current = -1; }
        if (pos.current < 0) { pos.current = 0; dirRef.current = 1; }
        if (bar.current) bar.current.style.left = `${pos.current}%`;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [n]);

  const fold = () => {
    if (paused.current || n >= TOTAL) return;
    const hit = pos.current >= zone && pos.current <= zone + W;
    const g = good + (hit ? 1 : 0), nn = n + 1;
    setFlash(hit ? 'good' : 'miss');
    paused.current = true;
    window.setTimeout(() => {
      paused.current = false; setFlash(null);
      setGood(g); setN(nn); setZone(10 + Math.random() * 70);
      if (g >= NEED) onWin();
      else if (nn >= TOTAL || NEED - g > TOTAL - nn) onLose();
    }, 550);
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); fold(); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });

  return (
    <div className="jb-game np">
      <p className="jb-step">{t('npCount', { n: good, m: TOTAL - n })}</p>
      <div className="np-stack" aria-hidden="true">
        {Array.from({ length: good }, (_, i) => <i key={i} style={{ transform: `translateY(${-i * 5}px) rotate(${(i % 3) - 1}deg)` }} />)}
      </div>
      <div className={`np-paper${flash ? ' ' + flash : ''}`} aria-hidden="true">
        <b>BANAS SAMACHAR</b>
        <span /><span /><span className="short" />
      </div>
      <div className="np-track" aria-hidden="true">
        <span className="np-zone" style={{ left: `${zone}%`, width: `${W}%` }} />
        <span className="np-mark" ref={bar} />
      </div>
      <p className={`jb-msg ${flash === 'good' ? 'ok' : flash === 'miss' ? 'bad' : 'idle'}`} role="status">{flash === 'good' ? t('npGood') : flash === 'miss' ? t('npMiss') : ' '}</p>
      <button type="button" className="jb-btn big" onClick={fold}>{t('npFold')}</button>
    </div>
  );
}
