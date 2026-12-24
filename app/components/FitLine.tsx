'use client';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { shrinkRoom } from '../utils/shrinkRoom';

/** Round 63: a quiet fact line that stays on ONE line at every phone width. `variants` go from the fullest wording to
 *  the shortest; the first that fits its box is shown (measured, so a long weekday or a wide number never cuts it).
 *  `spoken` is the whole sentence for a screen reader, whatever fits on screen. */
export default function FitLine({ variants, spoken, as: Tag = 'p', style, wrapLast = false, ...rest }: {
  variants: ReactNode[]; spoken?: string; as?: 'p' | 'span'; style?: CSSProperties;
  /** Round 83: the shortest wording wraps to a second line rather than being cut (a status line may wrap, never clip). */
  wrapLast?: boolean;
} & Record<`data-${string}`, string | undefined>) {
  const ref = useRef<HTMLElement | null>(null);
  const [level, setLevel] = useState(0);
  const key = variants.length;
  const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect;
  // Step down while the text is wider than its box.
  useIso(() => {
    const el = ref.current;
    if (el && el.scrollWidth > el.clientWidth + 0.5 && level < key - 1) setLevel(level + 1);
  });
  // A wider box (rotation, a new wording) starts again from the fullest.
  useEffect(() => {
    const reset = () => setLevel(0);
    window.addEventListener('resize', reset);
    return () => window.removeEventListener('resize', reset);
  }, []);
  const shown = variants[Math.min(level, key - 1)];
  const wraps = wrapLast && level >= key - 1;
  return <Tag ref={ref as never} className={wraps ? undefined : 'bh-one-line'} style={{ display: 'block', ...style }} {...rest}>
    {/* Round 65: when the line shows the spoken wording itself, it is said once (no hidden twin). */}
    {spoken && spoken !== shown && <span className="bh-visually-hidden">{spoken}</span>}
    <span aria-hidden={spoken && spoken !== shown ? true : undefined} data-fit-level={level}>{shown}</span>
  </Tag>;
}

/** Round 69 (0; combo4 CI, WebKit 320 FR): a line whose middle (a bake's name) shortens with an ellipsis so that its end (the
 *  quantity) always shows whole. Inline boxes, not flex, so the line's text stays one phrase ("Ma teglia du mercredi · 2
 *  plaques") for a screen reader's reading order and for text queries; the name's room is measured: the line's width less
 *  the lead's and the tail's. */
export function ShrinkMiddle({ lead, middle, tail }: { lead?: string; middle: string; tail: string }) {
  const leadRef = useRef<HTMLSpanElement | null>(null), midRef = useRef<HTMLSpanElement | null>(null), tailRef = useRef<HTMLSpanElement | null>(null);
  const [room, setRoom] = useState<number | null>(null);
  const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect;
  useIso(() => {
    const measure = () => {
      const line = midRef.current?.closest('.bh-one-line') as HTMLElement | null;
      if (!line) return;
      const width = (el: HTMLElement | null) => el?.getBoundingClientRect().width ?? 0;
      const lead = width(leadRef.current), tail = width(tailRef.current);
      setRoom(r => shrinkRoom(r, line.clientWidth, lead, tail));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  });
  return <span>{lead && <span ref={leadRef}>{lead}</span>}<span ref={midRef} style={{ display: 'inline-block', maxWidth: room ?? undefined, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', verticalAlign: 'bottom' }}>{middle}</span><span ref={tailRef}>{tail}</span></span>;
}
