// A character's card in a glass dialog: who they are, where to find them, and what they remember about you.
import { fmt, npcById, tr, type Lang } from '@sajag/shared';
import { GlassDialog } from './GlassDialog';
import { memoriesOf } from '../state/town';

const initials = (name: string) => name.replace(/\(.*\)/, '').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
/** A light shirt colour would hide white initials: use the hair colour, or a warm orange, instead. */
const light = (hex: string) => { const n = parseInt(hex.replace('#', '').slice(0, 6), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 170; };
const faceColor = (top: string, hair: string) => (!light(top) ? top : !light(hair) ? hair : '#e07b2c');
/** "class_7b" -> "Class 7B". */
const place = (id: string) => id.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()).replace(/(\d)([a-z])\b/gi, (_, d, l) => d + l.toUpperCase());
/** First sentence only: players read short text. */
const short = (s: string) => (s.match(/^.*?[.!?](\s|$)/)?.[0] ?? s).trim();

export interface PersonInfo { name: string; role: string; color: string; where?: string; about?: string; memories?: string[] }

export function personFromNpc(id: string, flags: Record<string, unknown>): PersonInfo | null {
  const n = npcById(id);
  if (!n) return null;
  return { name: n.name, role: n.role, color: faceColor(n.look.top, n.look.hair), where: place(n.location), about: short(n.personality), memories: memoriesOf(id, flags) };
}

export function CharacterCard({ person, lang, onAsk, onClose }: { person: PersonInfo; lang: Lang; onAsk?: () => void; onClose: () => void }) {
  const first = person.name.split(' ')[0];
  return (
    <GlassDialog title={person.name} onClose={onClose}
      actions={[{ label: tr('close', lang) }, ...(onAsk ? [{ label: fmt(tr('askName', lang), { name: first }), variant: 'solid' as const, onClick: onAsk }] : [])]}>
      <div className="pc-head">
        <span className="pc-face" style={{ background: person.color }} aria-hidden="true">{initials(person.name)}</span>
        <p style={{ margin: 0, fontWeight: 600 }}>{person.role}</p>
      </div>
      {person.where && <div className="pc-row"><small>{tr('personWhere', lang)}</small><p>{person.where}</p></div>}
      {person.about && <div className="pc-row"><small>{tr('personAbout', lang)}</small><p>{person.about}</p></div>}
      {!!person.memories?.length && <div className="pc-row"><small>{tr('personYou', lang)}</small><ul>{person.memories.map((m, i) => <li key={i}>{m}</li>)}</ul></div>}
    </GlassDialog>
  );
}
