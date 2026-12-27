import type React from 'react';
import { NEXT_CTA } from '../lib/navButtons';
import { Arrow } from './Chevron';

/** Round 114: the bottom bar's forward button: where it goes, and when that is due ("Fold 1 / 6:45pm", "Start Dough / Now").
 *  Brown only for the thing to do now (or, before a plan has begun, the way forward); cream otherwise. The name may end in
 *  an ellipsis, the time never. It only opens: nothing is recorded. */
export default function StepCta({ name, line, brown, step, label, onClick, data }: {
  name: string; line?: string; brown: boolean;
  /** The next step (›) rather than another section (→). */
  step?: boolean;
  label: string; onClick: () => void; data?: Record<string, string | undefined>;
}) {
  return <button type="button" {...data} aria-label={label} data-cta-tone={brown ? 'now' : 'later'} className="bh-step-cta" onClick={onClick}
    style={{ ...NEXT_CTA, ...(brown ? {} : { background: 'var(--cream)', color: 'var(--char)', boxShadow: 'none' }) }}>
    <span className="bh-step-cta-words"><span className="bh-step-cta-name">{name}</span>{line && <span className="bh-step-cta-line">{line}</span>}</span>
    {step ? <svg aria-hidden="true" className="bh-chev" width="8" height="14" viewBox="0 0 8 14" fill="none"><path d="M1.5 1.5 6.5 7l-5 5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg> : <Arrow/>}
  </button>;
}
