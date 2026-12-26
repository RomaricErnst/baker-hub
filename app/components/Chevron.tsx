/** Round 114: "opens here": one drawn arrow beside the words it opens (it replaces the ▾ glyph). */
export default function Chevron({ up = false }: { up?: boolean }) {
  return <svg aria-hidden="true" className="bh-chev" width="12" height="12" viewBox="0 0 12 12" fill="none" style={up ? { transform: 'rotate(180deg)' } : undefined}><path d="M2.5 4.5 6 8l3.5-3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
