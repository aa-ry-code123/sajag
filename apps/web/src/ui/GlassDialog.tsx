// A pane of glass over the whole page (after the Liquid Glass "GlassDialog"): the page dims and waits, the pane
// rises in the middle a little past its size and settles, keeps focus until closed, and gives focus back.
// Built on the native <dialog> (showModal makes the page inert and traps focus; Escape closes it).
import { useEffect, useRef, useState, type ReactNode } from 'react';
import './glass.css';

export interface GlassAction { label: string; variant?: 'quiet' | 'solid' | 'destructive'; onClick?: () => void }

export function GlassDialog({ title, description, icon, actions, onClose, alert, children }: {
  title: string; description?: string; icon?: ReactNode;
  /** Written as a row, Cancel first; three (or two that don't fit) stack with the main action on top. */
  actions: GlassAction[];
  onClose: () => void;
  /** A question that must be answered: a press outside does not close it. */
  alert?: boolean;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [closing, setClosing] = useState(false);
  const back = useRef<Element | null>(null);
  useEffect(() => {
    back.current = document.activeElement;
    ref.current?.showModal();
    return () => { (back.current as HTMLElement | null)?.focus?.(); };
  }, []);
  // Closing is quicker than opening: the pane sinks a little and goes.
  const close = (then?: () => void) => {
    if (closing) return;
    setClosing(true);
    setTimeout(() => { ref.current?.close(); onClose(); then?.(); }, 140);
  };
  const stack = actions.length > 2;
  const ordered = stack ? [...actions].reverse() : actions;
  return (
    <dialog ref={ref} className={`glass-dialog${closing ? ' closing' : ''}`} role={alert ? 'alertdialog' : 'dialog'} aria-labelledby="gd-title" aria-describedby={description ? 'gd-desc' : undefined}
      onCancel={(e) => { e.preventDefault(); close(); }}
      onMouseDown={(e) => { if (!alert && e.target === e.currentTarget) close(); }}>
      <div className="gd-pane">
        {icon && <div className="gd-icon" aria-hidden="true">{icon}</div>}
        <h2 id="gd-title" className="gd-title">{title}</h2>
        {description && <p id="gd-desc" className="gd-desc">{description}</p>}
        {children && <div className="gd-body">{children}</div>}
        <div className={`gd-foot${stack ? ' stack' : ''}`}>
          {ordered.map((a, i) => (
            <button key={i} type="button" className={`gd-btn ${a.variant ?? 'quiet'}`} onClick={() => close(a.onClick)}>{a.label}</button>
          ))}
        </div>
      </div>
    </dialog>
  );
}
