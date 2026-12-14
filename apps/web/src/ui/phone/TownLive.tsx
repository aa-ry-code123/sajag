// "Palanpur Live": the town's radio and news feed. News comes from the player's own story; the adverts are a
// small daily game (real or fake?), and Saathi can check an advert before the player decides.
import { useState } from 'react';
import type { Api, Lang } from '@sajag/shared';
import type { TownAd } from '@sajag/shared/src/content/townnews';
import { makeT } from './kit';

export interface PhoneTown {
  news: string[];
  ads: TownAd[];
  /** The player's answers for today's adverts: ad id -> said fake. */
  answered: Record<string, boolean>;
  answer: (ad: TownAd, saidFake: boolean) => void;
  check: (text: string) => Promise<Api.CheckRes>;
}

const VOICE: Record<Lang, string> = { en: 'en-IN', hi: 'hi-IN', bn: 'bn-IN', mr: 'mr-IN', te: 'te-IN', ta: 'ta-IN' };

export function TownLive({ lang, town }: { lang: Lang; town: PhoneTown }) {
  const t = makeT(lang);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [speaking, setSpeaking] = useState(false);
  const listen = () => {
    const s = window.speechSynthesis;
    if (!s) return;
    if (speaking) { s.cancel(); setSpeaking(false); return; }
    const u = new SpeechSynthesisUtterance('Palanpur Live. ' + town.news.map((n) => n.replace(/\p{Extended_Pictographic}/gu, '')).join('. '));
    u.lang = VOICE[lang]; u.rate = 1;
    u.onend = () => setSpeaking(false);
    setSpeaking(true); s.speak(u);
  };
  return (
    <div className="tl">
      <section className="tl-radio">
        <h3>📻 {t('liveNews')}</h3>
        {'speechSynthesis' in window && <button type="button" className="btn small ghost" onClick={listen}>{speaking ? '⏹' : '🔊'} {t('liveListen')}</button>}
        <ul>{town.news.map((n, i) => <li key={i}>{n}</li>)}</ul>
      </section>
      <section className="tl-ads">
        <h3>📰 {t('liveAds')}</h3>
        <p className="tl-sub">{t('liveSpot')}</p>
        {town.ads.map((a) => {
          const said = town.answered[a.id];
          const done = said !== undefined;
          const right = done && said === a.fake;
          return (
            <article key={a.id} className={`tl-ad${done ? (right ? ' right' : ' wrong') : ''}`}>
              <p>{a.text}</p>
              {!done ? (
                <div className="tl-row">
                  <button type="button" className="btn small" onClick={() => town.answer(a, false)}>✅ {t('liveReal')}</button>
                  <button type="button" className="btn small red" onClick={() => town.answer(a, true)}>🚩 {t('liveFake')}</button>
                  <button type="button" className="btn small ghost" disabled={!!notes[a.id]}
                    onClick={async () => { setNotes((n) => ({ ...n, [a.id]: '…' })); try { const r = await town.check(a.text); setNotes((n) => ({ ...n, [a.id]: r.note })); } catch { setNotes((n) => ({ ...n, [a.id]: '' })); } }}>🛡️ Saathi</button>
                </div>
              ) : <p className="tl-why">{right ? '🌟 ' : '💡 '}{a.why}</p>}
              {notes[a.id] && !done && <p className="tl-note">{notes[a.id]}</p>}
            </article>
          );
        })}
      </section>
    </div>
  );
}
