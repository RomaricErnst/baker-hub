'use client';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

/** Round 63: a quiet fact line that stays on ONE line at every phone width. `variants` go from the fullest wording to
 *  the shortest; the first that fits its box is shown (measured, so a long weekday or a wide number never cuts it).
 *  `spoken` is the whole sentence for a screen reader, whatever fits on screen. */
export default function FitLine({ variants, spoken, as: Tag = 'p', style, ...rest }: {
  variants: ReactNode[]; spoken?: string; as?: 'p' | 'span'; style?: CSSProperties;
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
  return <Tag ref={ref as never} className="bh-one-line" style={{ display: 'block', ...style }} {...rest}>
    {/* Round 65: when the line shows the spoken wording itself, it is said once (no hidden twin). */}
    {spoken && spoken !== shown && <span className="bh-visually-hidden">{spoken}</span>}
    <span aria-hidden={spoken && spoken !== shown ? true : undefined} data-fit-level={level}>{shown}</span>
  </Tag>;
}
