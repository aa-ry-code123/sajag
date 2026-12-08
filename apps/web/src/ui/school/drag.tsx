// Pointer-based drag and drop that works the same with a mouse, a finger or a pen. The dragged thing
// follows the pointer as a ghost; on release, the element under the pointer with `data-drop` receives it.
// A tap (no movement) counts as a click, so every drag target also works by tapping.
import { useEffect, useRef, useState, type ReactNode } from 'react';

export interface DragState { id: string; x: number; y: number; ghost: ReactNode }

export function useDrag(onDrop: (id: string, target: string | null) => void, onTap?: (id: string) => void) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const start = useRef<{ id: string; x: number; y: number; ghost: ReactNode; moved: boolean } | null>(null);
  const dropRef = useRef(onDrop); dropRef.current = onDrop;
  const tapRef = useRef(onTap); tapRef.current = onTap;
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const s = start.current; if (!s) return;
      if (!s.moved && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 6) return;
      s.moved = true;
      setDrag({ id: s.id, x: e.clientX, y: e.clientY, ghost: s.ghost });
    };
    const up = (e: PointerEvent) => {
      const s = start.current; if (!s) return;
      start.current = null;
      setDrag(null);
      if (!s.moved) { tapRef.current?.(s.id); return; }
      const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
      const target = el?.closest<HTMLElement>('[data-drop]')?.dataset.drop ?? null;
      dropRef.current(s.id, target);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
  }, []);
  /** Props for a draggable element. */
  const handle = (id: string, ghost: ReactNode) => ({
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      start.current = { id, x: e.clientX, y: e.clientY, ghost, moved: false };
    },
    onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapRef.current?.(id); } },
    style: { touchAction: 'none' as const },
  });
  const ghost = drag ? <div className="drag-ghost" style={{ left: drag.x, top: drag.y }} aria-hidden="true">{drag.ghost}</div> : null;
  return { drag, handle, ghost };
}
