'use client';

import { useEffect, useRef } from 'react';
import { NEXT_CTA, SECONDARY_CTA } from '../lib/navButtons';

/** Round 28 (B1): switching the family or the style of a bake that has a recipe is an explicit choice, asked once:
 *  "Replace your New York pizza, or plan both?". Replace (the default) retires the old bake; Plan both keeps it.
 *  Escape or a tap outside changes nothing. */
export default function SwitchBakeDialog({ fr, subject, onAnswer }: { fr: boolean; subject: string; onAnswer: (answer: 'replace' | 'both' | null) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  return (
    <dialog ref={dialog} data-switch-bake aria-labelledby="switch-bake-title" aria-describedby="switch-bake-description"
      onCancel={event => { event.preventDefault(); onAnswer(null); }}
      onClick={event => { if (event.target === event.currentTarget) onAnswer(null); }}
      style={{ margin: 'auto', width: 'min(360px, calc(100vw - 32px))', padding: 0, border: '1px solid var(--border)', borderRadius: 16, background: 'var(--warm)', color: 'var(--char)' }}>
      <div style={{ padding: 20 }}>
        <h2 id="switch-bake-title" style={{ margin: '0 0 10px', fontSize: 21 }}>{fr ? `Remplacer ${subject}, ou prévoir les deux ?` : `Replace ${subject}, or plan both?`}</h2>
        <p id="switch-bake-description" style={{ margin: '0 0 20px', lineHeight: 1.5 }}>{fr
          ? 'Remplacer retire l’ancienne fournée de vos fournées en cours. Prévoir les deux la garde, avec ses horaires.'
          : 'Replace takes the old bake off your bakes under way. Plan both keeps it, with its times.'}</p>
        <div style={{ display: 'grid', gap: 10 }}>
          <button type="button" data-switch-replace autoFocus onClick={() => onAnswer('replace')} style={{ ...NEXT_CTA, width: '100%' }}>{fr ? 'Remplacer' : 'Replace'}</button>
          <button type="button" data-switch-both onClick={() => onAnswer('both')} style={{ ...SECONDARY_CTA, width: '100%' }}>{fr ? 'Prévoir les deux' : 'Plan both'}</button>
        </div>
      </div>
    </dialog>
  );
}

/** "your New York pizza" / « votre pizza new-yorkaise », "your focaccia" / « votre focaccia ». */
export function switchSubject(bakeType: string | null, styleName: string, noun: string, count: number, fr: boolean): string {
  if (bakeType === 'pizza') {
    const name = styleName || 'pizza';
    const lower = name.charAt(0).toLowerCase() + name.slice(1);
    if (fr) return `votre ${/pizza/i.test(name) ? lower : `pizza ${lower}`}`;
    return `your ${/pizza/i.test(name) ? name : `${name} pizza`}`;
  }
  return fr ? `${count > 1 ? 'vos' : 'votre'} ${noun}` : `your ${noun}`;
}
