// Height, speed and engine power while flying the trainer plane (hidden otherwise).
import { useEffect, useState, type MutableRefObject } from 'react';
import { trS, type Lang } from '@sajag/shared';
import type { FlightView } from '../game/plane';

export function FlightHud({ game, lang }: { game: MutableRefObject<{ flight: FlightView | null } | null>; lang: Lang }) {
  const [v, setV] = useState<FlightView | null>(null);
  useEffect(() => {
    const id = window.setInterval(() => setV(game.current?.flight ?? null), 200);
    return () => window.clearInterval(id);
  }, [game]);
  if (!v) return null;
  return (
    <div className="flight-hud" role="status" aria-label="Flight">
      <span><small>{trS('flyAlt', lang)}</small><b>{v.alt} m</b></span>
      <span><small>{trS('flySpeed', lang)}</small><b>{v.kmh} km/h</b></span>
      <span><small>{trS('flyPower', lang)}</small><b>{v.throttle}%</b></span>
    </div>
  );
}
