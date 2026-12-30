/** Round 114: "opens here": one drawn arrow beside the words it opens (it replaces the ▾ glyph). */
export default function Chevron({ up = false, side = false }: { up?: boolean; side?: boolean }) {
  return <svg aria-hidden="true" className="bh-chev" width="12" height="12" viewBox="0 0 12 12" fill="none" style={up ? { transform: 'rotate(180deg)' } : side ? { transform: 'rotate(-90deg)' } : undefined}><path d="M2.5 4.5 6 8l3.5-3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}

/** "Goes to another section". */
export function Arrow() {
  return <svg aria-hidden="true" className="bh-chev" width="18" height="14" viewBox="0 0 18 14" fill="none"><path d="M1.5 7h14M10.5 2l5 5-5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
/** A bake's options. */
export function MoreDots() {
  return <svg aria-hidden="true" width="16" height="4" viewBox="0 0 16 4" fill="currentColor"><circle cx="2" cy="2" r="1.6"/><circle cx="8" cy="2" r="1.6"/><circle cx="14" cy="2" r="1.6"/></svg>;
}
/** Chosen, or done. */
export function Tick({ size = 14 }: { size?: number }) {
  return <svg aria-hidden="true" className="bh-tick" width={size} height={size} viewBox="0 0 14 14" fill="none"><path d="M2.5 7.5 5.6 10.5 11.5 3.8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
