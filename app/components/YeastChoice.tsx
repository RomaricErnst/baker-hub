'use client';

import Chevron from './Chevron';
import { createContext, useContext, useEffect, useRef } from 'react';
import { SHEET_TITLE, SHEET_CLOSE } from '../lib/navButtons';

/** Round 71 (owner, 17 Dec): the commercial yeast is the baker's to say, where its amount is read. The Recipe's and the
 *  Shopping list's yeast line reads the type with a chevron ("Instant dry yeast ▾" / « Levure sèche instantanée ▾ ») and
 *  opens one small sheet, "Which yeast do you have?". The engine doses instant-equivalent, so a choice changes the
 *  amounts only (active dry ×1.33, fresh ×3), never the plan; it applies at once, with no "Update recipe". */
export type CommercialYeast = 'instant' | 'active_dry' | 'fresh';
export const COMMERCIAL_YEASTS: CommercialYeast[] = ['instant', 'active_dry', 'fresh'];

export interface YeastChoice {
  type: CommercialYeast;
  open: () => void;
}
export const YeastChoiceCtx = createContext<YeastChoice | null>(null);

/** The yeast's name as a 44 px button with its chevron while a choice is offered; the plain name otherwise. */
export function YeastTypeButton({ name, fr }: { name: string; fr: boolean }) {
  const choice = useContext(YeastChoiceCtx);
  if (!choice) return <>{name}</>;
  // Inline (a button is laid out as an inline block), so a long name wraps in its own box; the vertical padding, taken
  // back by an equal negative margin, makes the target 44 px tall without moving the lines around it; it reaches up, not
  // down, so it never covers the row's own "?" (the weighing help) under it.
  return <button type="button" data-yeast-type-open aria-haspopup="dialog" aria-label={fr ? `${name}, changer de levure` : `${name}, change the yeast`} onClick={choice.open}
    style={{ display: 'inline', minHeight: 44, padding: '19px 0 4px', margin: '-19px 0 -4px', border: 0, background: 'transparent', font: 'inherit', fontWeight: 'inherit', color: 'inherit', textAlign: 'left', cursor: 'pointer', lineHeight: 'inherit' }}>
    {name}{'\u00a0'}<span style={{ color: 'var(--terra)' }}><Chevron/></span>
  </button>;
}

/** The sheet: three choices, the one in use marked (cream fill, brown border), each with the amount it would weigh. */
export function YeastTypeSheet({ fr, current, names, amounts, onChoose, onClose }: {
  fr: boolean; current: CommercialYeast; names: Record<CommercialYeast, string>; amounts: Partial<Record<CommercialYeast, string>>;
  onChoose: (type: CommercialYeast) => void; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    return () => element?.close();
  }, []);
  return <dialog ref={dialog} data-yeast-sheet aria-labelledby="bh-yeast-sheet-title"
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}
    style={{ margin: 'auto auto 0', width: '100%', maxWidth: 480, padding: 0, border: 0, borderRadius: '18px 18px 0 0', background: 'var(--warm)', color: 'var(--char)', boxShadow: 'var(--card-shadow)' }}>
    <div style={{ padding: '12px 16px calc(16px + env(safe-area-inset-bottom))' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, margin: '0 0 10px' }}>
        <h2 id="bh-yeast-sheet-title" style={{ ...SHEET_TITLE, margin: 0 }}>{fr ? 'Quelle levure avez-vous ?' : 'Which yeast do you have?'}</h2>
        <button type="button" data-yeast-sheet-close aria-label={fr ? 'Fermer' : 'Close'} onClick={onClose} style={SHEET_CLOSE}><span aria-hidden="true">✕</span></button>
      </div>
      <div role="radiogroup" aria-labelledby="bh-yeast-sheet-title" style={{ display: 'grid', gap: 8 }}>
        {COMMERCIAL_YEASTS.map(type => {
          const on = type === current;
          return <button key={type} type="button" role="radio" aria-checked={on} data-yeast-option={type} onClick={() => onChoose(type)}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 48, padding: '10px 14px', border: `1.5px solid ${on ? 'var(--terra)' : 'var(--border)'}`, borderRadius: 12, background: on ? 'var(--cream)' : 'var(--paper, #fff)', color: 'var(--char)', font: 'inherit', fontSize: 16, fontWeight: on ? 600 : 500, textAlign: 'left', cursor: 'pointer' }}>
            <span>{names[type]}</span>
            {amounts[type] && <span style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--ash)', fontWeight: 500, whiteSpace: 'nowrap' }}>{amounts[type]}</span>}
          </button>;
        })}
      </div>
      {/* Round 124 (p1): telling instant from active dry, by the packet. */}
      <p data-yeast-packet style={{ margin: '12px 0 0', fontSize: 15, lineHeight: 1.45, color: 'var(--ash)' }}>{fr ? 'Sur le sachet\u00a0: « à mélanger à la farine » = instantanée ; « à délayer dans l’eau » = sèche active.' : 'On the packet: “mix with the flour” = instant; “dissolve in water” = active dry.'}</p>
    </div>
  </dialog>;
}
