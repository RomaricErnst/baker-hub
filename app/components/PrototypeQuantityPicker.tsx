'use client';

import { useState, type CSSProperties, type InputHTMLAttributes } from 'react';

import { displayWeight, gToOz, ozToG, weightUnits, type UnitSystem } from '../utils/units';
import FitLine from './FitLine';
import Chevron from './Chevron';
import { StepSign } from './StepSign';
import { isPanPizzaStyle, panSizeLabel, TRAY_REFERENCE, TRAY_SIDE_CM, trayDoughG, traySizeInUse, traysForFour, traySide, trayWords } from '../utils/panPizza';

/** Round 124 (owner, 28 Dec 2026): pizzerias name a pizza by its inches in most countries, metric ones included: a metric
 *  reader sees both ("30 cm · 12″"); a reader in ounces and inches, inches alone. */
export function pizzaAcross(cm: number, units: UnitSystem): string {
  const inches = Math.round(cm / 2.54);
  return units === 'imperial' ? `${inches} in` : `${Math.round(cm)}\u00a0cm · ${inches}″`;
}

/** One line saying what a single pizza is: dough weight and the pan or diameter it assumes.
 * Pan styles use the estimated pan from panPizza.ts; round styles the diameter the ball weight is for.
 * Returns null when the style carries no size. */
export function eachPizzaNote({ styleKey, itemWeight, diameter, units, locale }: {
  styleKey?: string | null; itemWeight: number; diameter?: number; units: UnitSystem; locale: string;
}): string | null {
  if (!styleKey || !Number.isFinite(itemWeight) || itemWeight <= 0) return null;
  const fr = locale === 'fr';
  const weight = displayWeight(Math.round(itemWeight), units, locale);
  if (isPanPizzaStyle(styleKey)) {
    const size = panSizeLabel(styleKey, itemWeight, units);
    if (!size) return null;
    const detroit = styleKey === 'pan';
    return fr
      ? `Chaque pizza : ${weight} ${detroit ? 'dans un moule' : 'sur une plaque'} d’environ ${size}`
      : `Each pizza: ${weight} in a pan of about ${size}`;
  }
  if (diameter === undefined || !Number.isFinite(diameter) || diameter <= 0) return null;
  const across = pizzaAcross(diameter, units);
  return fr
    ? `${weight} · environ ${across}`
    : `${weight} each · about ${across}`;
}

/** "270 g each, about 30 cm" — the short form for the recipe's one-line summary. */
// The Recipe's summary line: what to weigh for each ball. The size chose the weight on the
// quantity step and is not repeated here.
export function eachPizzaShort(args: Parameters<typeof eachPizzaNote>[0]): string | null {
  const { styleKey, itemWeight, units, locale } = args;
  if (!styleKey || !Number.isFinite(itemWeight) || itemWeight <= 0) return null;
  const weight = displayWeight(Math.round(itemWeight), units, locale);
  return locale === 'fr' ? `${weight} chacune` : `${weight} each`;
}

/** Keep incomplete keystrokes local; normalize only when the baker commits. */
/** `onDraft` (round 28, H2): told while a typed value differs from the committed one, so the page's forward button
 *  can read "Update recipe" before the field is left. */
function DraftNumberInput({ value, onCommit, onDraft, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'onBlur' | 'onKeyDown'> & { value: number; onCommit: (value: number) => void; onDraft?: (dirty: boolean) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  // Round 136 (Sofia: 80 g became 250 g without a word): a number beyond the box's own range says the range it was held to.
  const [held, setHeld] = useState<string | null>(null);
  return <><input {...props} value={draft ?? String(value)}
    onChange={event => { setHeld(null); setDraft(event.target.value); onDraft?.(event.target.value.trim() !== '' && Number(event.target.value) !== value); }}
    onBlur={() => {
      if (draft !== null && draft.trim() !== '' && Number.isFinite(Number(draft))) {
        const typed = Number(draft), fr = document.documentElement.lang.startsWith('fr'), show = (v: unknown) => String(v).replace('.', fr ? ',' : '.');
        if (props.min !== undefined && typed < Number(props.min)) setHeld(fr ? `Le minimum est ${show(props.min)}.` : `The smallest here is ${show(props.min)}.`);
        else if (props.max !== undefined && typed > Number(props.max)) setHeld(fr ? `Le maximum est ${show(props.max)}.` : `The largest here is ${show(props.max)}.`);
        onCommit(typed);
      }
      setDraft(null); onDraft?.(false);
    }}
    onKeyDown={event => {
      if (event.key === 'Enter') { event.preventDefault(); event.currentTarget.blur(); }
      if (event.key === 'Escape') { event.preventDefault(); setDraft(null); }
    }} />{held && <span role="status" data-held style={{ display: 'block', marginTop: 6, fontSize: 14, lineHeight: 1.45, color: 'var(--ash)' }}>{held}</span>}</>;
}

export type QuantityCrust = 'thin' | 'classic' | 'generous';

export interface QuantityWeightBounds {
  min: number;
  max: number;
  step: number;
}

export interface PrototypeQuantityPickerProps {
  bakeType: 'pizza' | 'bread';
  units?: UnitSystem;
  /** Style key, used to say what one pizza is (pan size or diameter). */
  styleKey?: string;
  /** Style keys with diameter/edge presets, such as neapolitan or newyork. */
  roundPizza?: boolean;
  roundView?: 'count' | 'size' | 'both';
  locale?: 'en' | 'fr' | string;
  count: number;
  itemWeight: number;
  /** Breads: "2 brioches of 500 g", shown under the count. */
  sizeNote?: string;
  /** Round pizzas: small, medium and large diameters (cm) for the style. */
  pizzaSizes?: number[];
  /** Breads: familiar sizes for the style, as dough per piece. */
  breadSizes?: { grams: number; en: string; fr: string }[];
  diameter?: number;
  diameterBounds?: { min: number; max: number };
  crust?: QuantityCrust;
  weightIsManual?: boolean;
  calculatedWeight?: number;
  weightBounds?: QuantityWeightBounds;
  countBounds?: { min?: number; max?: number; step?: number };
  itemLabel?: string;
  countLabel?: string;
  weightLabel?: string;
  totalFlourTarget?: number;
  onFlourTargetChange?: (grams: number | undefined) => void;
  calculateWeight?: (diameter: number, crust: QuantityCrust) => number;
  onCountChange: (value: number) => void;
  /** A typed count or weight not yet committed (round 28, H2). */
  onDraftChange?: (dirty: boolean) => void;
  onItemWeightChange: (value: number) => void;
  onDiameterChange?: (value: number) => void;
  onCrustChange?: (value: QuantityCrust) => void;
  onWeightModeChange?: (manual: boolean) => void;
  onUseCalculatedWeight?: () => void;
  onContinue?: () => void;
  continueLabel?: string;
  limitNote?: string;
  onLimitMore?: () => void;
  limitMoreLabel?: string;
  /** Round 63 (item 5): a tray or pan pizza is sized from the tray's inside dimensions (cm); null = none given. */
  trayCm?: readonly [number, number] | null;
  onTrayChange?: (cm: [number, number] | null) => void;
}

const DEFAULT_WEIGHT_BOUNDS: QuantityWeightBounds = { min: 150, max: 500, step: 5 };
const CRUSTS: Array<{ id: QuantityCrust; en: string; fr: string }> = [
  { id: 'thin', en: 'Thin', fr: 'Fine' },
  { id: 'classic', en: 'Classic', fr: 'Classique' },
  { id: 'generous', en: 'Generous', fr: 'Généreuse' },
];

function clamp(value: number, min: number, max: number, step: number): number {
  if (!Number.isFinite(value)) return min;
  const stepped = Math.round(value / step) * step;
  return Math.max(min, Math.min(max, stepped));
}

/**
 * Shared quantity surface for Simple and Custom setup.
 *
 * The component keeps the choice in one readable sequence: number of pieces,
 * then size (for round pizzas), then the resulting dough mass. Pizza diameter
 * and crust edge drive the suggested mass; bakers can explicitly switch to a
 * custom mass without losing the calculated recommendation.
 */
export default function PrototypeQuantityPicker({
  bakeType,
  units = 'metric',
  styleKey,
  roundPizza = false,
  roundView = 'both',
  locale = 'en',
  count,
  itemWeight,
  diameter = 30,
  diameterBounds = { min: 22, max: 35 },
  crust = 'classic',
  weightIsManual = false,
  calculatedWeight,
  weightBounds = DEFAULT_WEIGHT_BOUNDS,
  countBounds = {},
  itemLabel, countLabel, weightLabel, totalFlourTarget, onFlourTargetChange,
  calculateWeight,
  onCountChange,
  onDraftChange,
  onItemWeightChange,
  onDiameterChange,
  onCrustChange,
  onWeightModeChange,
  onUseCalculatedWeight,
  onContinue,
  continueLabel,
  limitNote,
  onLimitMore,
  limitMoreLabel,
  sizeNote,
  pizzaSizes,
  breadSizes,
  trayCm = null,
  onTrayChange,
}: PrototypeQuantityPickerProps) {
  const fr = locale === 'fr';
  const grams = (g: number) => displayWeight(g, units, locale);
  // Round 63 (item 4): the weight fields follow the weights shown (grams for an imperial reader who asked for them).
  const ounces = weightUnits(units) === 'imperial';
  const shownWeight = (g: number) => ounces ? gToOz(g) : g;
  const storedWeight = (w: number) => ounces ? ozToG(w) : w;
  const weightUnit = ounces ? 'oz' : 'g';
  const [manualEditing, setManualEditing] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [countHint, setCountHint] = useState<string | null>(null);
  const [gramsOpen, setGramsOpen] = useState(false);
  const countMin = countBounds.min ?? 1;
  const countMax = countBounds.max ?? 24;
  const countStep = countBounds.step ?? 1;
  const piece = itemLabel ?? (bakeType === 'bread'
    ? (fr ? 'pain' : 'loaf')
    : (fr ? 'pizza' : 'pizza'));
  const hasCalculatedWeight = roundPizza && calculatedWeight !== undefined;
  const matchesCalculated = hasCalculatedWeight && Math.round(itemWeight) === Math.round(calculatedWeight!);
  const usesManualWeight = manualEditing || weightIsManual || (hasCalculatedWeight && !matchesCalculated);
  // Three sizes a baker recognises (from the page's per-style list); the table turns size and crust into grams.
  const sizeChoices = (pizzaSizes ?? [26, 30, 33]).map((d, i) => ({ d, ...[{ en: 'Small', fr: 'Petite' }, { en: 'Medium', fr: 'Moyenne' }, { en: 'Large', fr: 'Grande' }][i] }));
  const pickSize = (d: number) => { setManualEditing(false); setGramsOpen(false); onWeightModeChange?.(false); onDiameterChange?.(d); if (calculateWeight) onItemWeightChange(calculateWeight(d, crust)); };
  const pickCrust = (c: QuantityCrust) => { setManualEditing(false); setGramsOpen(false); onWeightModeChange?.(false); onCrustChange?.(c); if (calculateWeight) onItemWeightChange(calculateWeight(diameter, c)); };
  const chipStyle = (on: boolean): CSSProperties => ({ minHeight: 52, padding: '6px 4px', borderRadius: 10, border: on ? '2px solid var(--terra)' : '1px solid var(--border)', background: on ? 'var(--card, #fff)' : 'transparent', color: 'var(--char)', fontFamily: 'var(--font-ui)', fontSize: 15, cursor: 'pointer' });
  // Round pizzas already show their diameter on the size view; pans show their size on both views.
  const pizzaNote = bakeType === 'pizza' && (roundView === 'count' || (styleKey !== undefined && isPanPizzaStyle(styleKey)))
    ? eachPizzaNote({ styleKey, itemWeight, diameter: roundPizza && !usesManualWeight ? diameter : undefined, units, locale })
    : null;
  // Round 117: a ball weight typed in grams has no diameter to show; its own line keeps "Adjust" (it could never be changed again).
  const countNote = pizzaNote ?? sizeNote ?? (bakeType === 'pizza' ? eachPizzaShort({ styleKey, itemWeight, units, locale }) : null);

  function setDiameter(next: number) {
    const value = Math.max(diameterBounds.min, Math.min(diameterBounds.max, Math.round(next)));
    onDiameterChange?.(value);
    if (!usesManualWeight && roundPizza && calculateWeight) onItemWeightChange(calculateWeight(value, crust));
  }

  function setCrust(next: QuantityCrust) {
    onCrustChange?.(next);
    if (!usesManualWeight && roundPizza && calculateWeight) onItemWeightChange(calculateWeight(diameter, next));
  }

  const cardStyle: CSSProperties = {
    background: 'var(--warm)',
    border: '1px solid var(--border)',
    borderRadius: '16px',
    padding: '14px',
    marginTop: '14px',
  };
  const labelStyle: CSSProperties = {
    display: 'block',
    fontSize: '16px',
    fontWeight: 650,
    color: 'var(--char)',
    fontFamily: 'var(--font-ui)',
    marginBottom: '6px',
  };
  const inputStyle: CSSProperties = {
    width: '100%',
    minHeight: '46px',
    padding: '10px 12px',
    border: '1px solid var(--border)',
    borderRadius: '9px',
    background: 'var(--paper)',
    color: 'var(--char)',
    fontFamily: 'var(--font-ui)',
    fontSize: '16px',
  };

  const gramsField = <div style={{ marginTop: 8 }}>
          <label htmlFor="quantity-count-weight" style={{ ...labelStyle, fontSize: 15 }}>{weightLabel ?? (bakeType === 'bread' ? (fr ? 'Poids de pâte par pièce' : 'Dough per piece') : (fr ? 'Pâte par pizza' : 'Dough per pizza'))} ({weightUnit})</label>
          <DraftNumberInput onDraft={onDraftChange} id="quantity-count-weight" type="number" inputMode="decimal"
            min={shownWeight(weightBounds.min)} max={shownWeight(weightBounds.max)}
            step={ounces ? 0.1 : weightBounds.step} value={shownWeight(itemWeight)}
            onCommit={value => { if (roundPizza) { setManualEditing(true); onWeightModeChange?.(true); } onItemWeightChange(clamp(storedWeight(value), weightBounds.min, weightBounds.max, weightBounds.step)); }}
            style={{ ...inputStyle, maxWidth: 160, boxSizing: 'border-box' }} />
          {usesManualWeight && hasCalculatedWeight && <button type="button" onClick={() => { setManualEditing(false); onWeightModeChange?.(false); onUseCalculatedWeight?.(); }} style={{ display: 'block', minHeight: 44, padding: '8px 0', border: 0, background: 'transparent', color: 'var(--terra)', font: 'inherit', fontWeight: 500, cursor: 'pointer' }}>
            {fr ? 'Revenir au poids conseillé' : 'Use suggested weight'}{calculatedWeight !== undefined ? ` · ${grams(calculatedWeight)}` : ''}
          </button>}
  </div>;
  // Round 63 (item 5): a tray or pan pizza takes the tray's inside size; the dough follows by area from the style's
  // reference (panPizza.ts). It replaces "Each pizza: 700 g in a pan of about 30 × 40 cm · Adjust" and its weight field;
  // "Use my own weight" keeps the weight entry.
  const trayStyle = bakeType === 'pizza' && styleKey !== undefined && isPanPizzaStyle(styleKey) && !!onTrayChange ? styleKey : null;
  const tw = trayStyle ? trayWords(trayStyle, fr) : null;
  const traySize = trayStyle ? traySizeInUse(trayStyle, itemWeight, trayCm) : null;
  const [ownWeightOpen, setOwnWeightOpen] = useState(false);
  const lengthUnit = units === 'imperial' ? 'in' : 'cm';
  const toCm = (v: number) => units === 'imperial' ? v * 2.54 : v;
  const stepCount = (by: number) => { setCountHint(null); onCountChange(clamp(count + by, countMin, countMax, countStep)); };
  const setTraySide = (index: 0 | 1, shown: number) => {
    if (!trayStyle || !onTrayChange) return;
    const base = traySize ?? TRAY_REFERENCE[trayStyle].cm;
    const side = Math.max(TRAY_SIDE_CM.min, Math.min(TRAY_SIDE_CM.max, toCm(shown)));
    const next: [number, number] = index === 0 ? [side, base[1]] : [base[0], side];
    const grams = trayDoughG(trayStyle, next);
    if (grams === null) return;
    setOwnWeightOpen(false); onTrayChange(next); onItemWeightChange(grams);
  };
  const sideInput: CSSProperties = { ...inputStyle, width: 84, minHeight: 46, boxSizing: 'border-box', textAlign: 'center' };
  const quietLink: CSSProperties = { minHeight: 44, padding: 0, border: 0, background: 'transparent', color: 'var(--terra)', font: 'inherit', fontWeight: 500, fontSize: 15, cursor: 'pointer' };
  const trayBlock = trayStyle && tw ? (() => {
    const ref = TRAY_REFERENCE[trayStyle];
    const own = ownWeightOpen || !traySize;
    const shown = traySize ?? ref.cm;
    const offReference = own || Math.abs(shown[0] - ref.cm[0]) > 0.01 || Math.abs(shown[1] - ref.cm[1]) > 0.01;
    return <div data-tray-size style={{ marginTop: 12 }}>
      {!own && <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend style={{ ...labelStyle, fontSize: 15, padding: 0 }}>{tw.size(lengthUnit)}</legend>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <DraftNumberInput onDraft={onDraftChange} data-tray-side="short" aria-label={`${tw.short}, ${lengthUnit}`} type="number" inputMode="decimal" step={units === 'imperial' ? 0.5 : 1}
            min={traySide(TRAY_SIDE_CM.min, units)} max={traySide(TRAY_SIDE_CM.max, units)} value={traySide(shown[0], units)} onCommit={value => setTraySide(0, value)} style={sideInput} />
          <span aria-hidden="true">×</span>
          <DraftNumberInput onDraft={onDraftChange} data-tray-side="long" aria-label={`${tw.long}, ${lengthUnit}`} type="number" inputMode="decimal" step={units === 'imperial' ? 0.5 : 1}
            min={traySide(TRAY_SIDE_CM.min, units)} max={traySide(TRAY_SIDE_CM.max, units)} value={traySide(shown[1], units)} onCommit={value => setTraySide(1, value)} style={sideInput} />
        </div>
      </fieldset>}
      {own && <div>
        <label htmlFor="quantity-tray-weight" style={{ ...labelStyle, fontSize: 15 }}>{tw.weightLabel} ({weightUnit})</label>
        <DraftNumberInput onDraft={onDraftChange} id="quantity-tray-weight" data-tray-weight type="number" inputMode="decimal" min={shownWeight(100)} max={shownWeight(3000)} step={ounces ? 0.1 : 5}
          value={shownWeight(Math.round(itemWeight))} onCommit={value => { onTrayChange?.(null); onItemWeightChange(clamp(storedWeight(value), 100, 3000, 1)); }} style={{ ...inputStyle, maxWidth: 160, boxSizing: 'border-box' }} />
      </div>}
      <p data-each-pizza style={{ margin: '6px 0 0', fontSize: 14, lineHeight: 1.45, color: 'var(--ash)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 12 }}>
        {!own && <span>{tw.perTray(grams(Math.round(itemWeight)))}</span>}
        {own
          ? <button type="button" data-tray-use-size onClick={() => { const cm: [number, number] = [ref.cm[0], ref.cm[1]]; setOwnWeightOpen(false); onTrayChange?.(cm); onItemWeightChange(ref.grams); }} style={quietLink}>{tw.backToSize}</button>
          : <button type="button" data-tray-own-weight onClick={() => setOwnWeightOpen(true)} style={{ ...quietLink, minWidth: 44 }}>{tw.ownWeight}</button>}
      </p>
      {offReference && <p data-tray-bake-note style={{ margin: 0, fontSize: 13, lineHeight: 1.45, color: 'var(--smoke)' }}>{tw.bakeTime(own)}</p>}
    </div>;
  })() : null;
  return (
    <div style={{ fontFamily: 'var(--font-ui)', color: 'var(--char)' }}>
      {bakeType==='bread'&&onFlourTargetChange&&roundView!=='count'&&<div role="group" aria-label={fr?'Calculer la quantité':'Quantity basis'} style={{display:'flex',gap:8,marginBottom:16,flexWrap:'wrap'}}>
        {[false,true].map(byFlour=><button key={String(byFlour)} type="button" aria-pressed={byFlour===(totalFlourTarget!==undefined)} onClick={()=>{if(byFlour!==(totalFlourTarget!==undefined))onFlourTargetChange(byFlour?500:undefined);}} style={{minHeight:44,padding:'8px 12px',border:'1px solid var(--border)',borderRadius:8,background:byFlour===(totalFlourTarget!==undefined)?'var(--cream)':'white',color:'var(--char)'}}>{byFlour?(fr?'Par quantité de farine':'By flour weight'):(fr?'Par nombre de pains':'By loaf count')}</button>)}
      </div>}
      {roundView !== 'size' && <div style={{ marginBottom: '16px' }}>
        <label htmlFor="quantity-count" style={labelStyle}>
          {/* Round 63 (item 5): how many trays a table of four takes, beside the question (no line of its own); the
              shorter wordings are for a narrow phone. */}
          {tw ? <FitLine as="span" variants={[tw.count, tw.countShort, tw.countShort].map((name, i) => <span key={i}>{name}<span data-tray-people style={{ fontWeight: 400, fontSize: 14, color: 'var(--smoke)' }}>{' · '}{(i === 2 ? tw.peopleShort : tw.people)(traysForFour(itemWeight))}</span></span>)} />
            : countLabel ?? (bakeType === 'bread' ? (fr ? 'Nombre de pains' : 'Number of loaves') : (fr ? 'Nombre de pizzas' : 'Number of pizzas'))}
        </label>
        {/* Round 52 (P2, Edinburgh): its own accessible name (the label's htmlFor can point at a hidden twin of this picker). */}
        {/* Round 114: − and + beside the number, which is still typed in place. */}
        <div className="bh-stepper">
        <button type="button" data-count-step="down" disabled={count <= countMin} aria-label={fr ? 'Un de moins' : 'One fewer'} onClick={() => stepCount(-countStep)}><StepSign/></button>
        <DraftNumberInput onDraft={onDraftChange}
          id="quantity-count"
          aria-label={tw ? tw.count : countLabel ?? (bakeType === 'bread' ? (fr ? 'Nombre de pains' : 'Number of loaves') : (fr ? 'Nombre de pizzas' : 'Number of pizzas'))}
          type="number"
          inputMode="numeric"
          min={countMin}
          max={countMax}
          step={countStep}
          value={count}
          onCommit={value => { const kept = clamp(value, countMin, countMax, countStep);
            // Round 70 (10): a corrected count says why, in the hint's place, until the next entry.
            setCountHint(value < countMin ? (fr ? `${countMin} minimum` : `${countMin} minimum`) : value > countMax ? (fr ? `${countMax} au plus par fournée` : `${countMax} max per bake`) : null);
            onCountChange(kept); }}
          className="bh-stepper-value"
        />
        <button type="button" data-count-step="up" disabled={count >= countMax} aria-label={fr ? 'Un de plus' : 'One more'} onClick={() => stepCount(countStep)}><StepSign plus/></button>
        </div>
        {countHint && <p data-count-hint role="status" style={{ margin: '8px 0 0', fontSize: '14px', lineHeight: 1.45, color: 'var(--ash)' }}>{countHint}</p>}
        {/* The size sits under the count, with its own way to change it, in Simple too. */}
        {roundView === 'count' && trayBlock}
        {roundView === 'count' && !trayBlock && !countHint && countNote && <p data-each-pizza style={{ margin: '12px 0 0', paddingTop: 6, borderTop: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0 12px', fontSize: 15, lineHeight: 1.45, color: 'var(--ash)' }}><span>{countNote}</span><button type="button" data-adjust-weight className="bh-act" aria-expanded={adjustOpen} onClick={() => setAdjustOpen(open => !open)}>{fr ? 'Ajuster' : 'Adjust'}<Chevron up={adjustOpen}/></button></p>}
        {roundView === 'count' && !trayBlock && adjustOpen && !(bakeType==='bread'&&totalFlourTarget!==undefined) && (roundPizza && calculateWeight ? (
          // Round pizzas: say it as a baker would (size and crust); the grams follow.
          // Exact grams stay one tap away for bakers who know their number.
          <div data-adjust-weight-field data-adjust-size style={{ marginTop: 8, padding: '4px 0 0' }}>
            <div role="group" aria-label={fr ? 'Taille' : 'Size'}>
              <span style={{ ...labelStyle, fontSize: 15 }}>{fr ? 'Taille' : 'Size'}</span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                {sizeChoices.map(choice => {
                  const on = !usesManualWeight && Math.round(diameter) === choice.d;
                  return <button key={choice.d} type="button" aria-pressed={on} onClick={() => pickSize(choice.d)} style={chipStyle(on)}>
                    <span style={{ display: 'block', fontWeight: on ? 650 : 500 }}>{fr ? choice.fr : choice.en}</span>
                    <span style={{ display: 'block', fontSize: 13, color: 'var(--smoke)' }}>{pizzaAcross(choice.d, units)}</span>
                  </button>;
                })}
              </div>
            </div>
            <div role="group" aria-label={fr ? 'Bordure' : 'Crust'} style={{ marginTop: 12 }}>
              <span style={{ ...labelStyle, fontSize: 15 }}>{fr ? 'Bordure' : 'Crust'}</span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                {CRUSTS.map(option => {
                  const on = !usesManualWeight && crust === option.id;
                  return <button key={option.id} type="button" aria-pressed={on} onClick={() => pickCrust(option.id)} style={chipStyle(on)}>{fr ? option.fr : option.en}</button>;
                })}
              </div>
            </div>
            {/* The weight is read on the "Each pizza" line above, which follows every change. */}
            {!gramsOpen && !usesManualWeight && <button type="button" data-adjust-grams onClick={() => setGramsOpen(true)} style={{ minHeight: 44, padding: 0, border: 0, background: 'transparent', color: 'var(--terra)', font: 'inherit', fontWeight: 500, fontSize: 15, cursor: 'pointer' }}>
              {ounces ? (fr ? 'Indiquer le poids en onces' : 'Enter the weight in ounces') : (fr ? 'Indiquer le poids en grammes' : 'Enter the weight in grams')}
            </button>}
            {(gramsOpen || usesManualWeight) && gramsField}
          </div>
        ) : breadSizes?.length ? (
          // Breads: the familiar sizes for the style, as dough per piece; exact grams one tap away.
          <div data-adjust-weight-field data-adjust-size style={{ marginTop: 8, padding: '4px 0 0' }}>
            <div role="group" aria-label={fr ? 'Taille' : 'Size'}>
              <span style={{ ...labelStyle, fontSize: 15 }}>{fr ? 'Taille' : 'Size'}</span>
              <div style={{ display: 'grid', gridTemplateColumns: `repeat(${breadSizes.length}, 1fr)`, gap: 6 }}>
                {breadSizes.map(choice => {
                  const on = Math.round(itemWeight) === choice.grams;
                  return <button key={choice.grams} type="button" aria-pressed={on} onClick={() => { setGramsOpen(false); onItemWeightChange(choice.grams); }} style={chipStyle(on)}>
                    <span style={{ display: 'block', fontWeight: on ? 650 : 500 }}>{fr ? choice.fr : choice.en}</span>
                    <span style={{ display: 'block', fontSize: 13, color: 'var(--smoke)' }}>{grams(choice.grams)}</span>
                  </button>;
                })}
              </div>
            </div>
            {!gramsOpen && breadSizes.some(choice => Math.round(itemWeight) === choice.grams) && <button type="button" data-adjust-grams onClick={() => setGramsOpen(true)} style={{ minHeight: 44, marginTop: 6, padding: 0, border: 0, background: 'transparent', color: 'var(--terra)', font: 'inherit', fontWeight: 500, fontSize: 15, cursor: 'pointer' }}>
              {ounces ? (fr ? 'Indiquer le poids en onces' : 'Enter the weight in ounces') : (fr ? 'Indiquer le poids en grammes' : 'Enter the weight in grams')}
            </button>}
            {(gramsOpen || !breadSizes.some(choice => Math.round(itemWeight) === choice.grams)) && gramsField}
          </div>
        ) : <div data-adjust-weight-field style={{ marginTop: 8 }}>{gramsField}</div>)}
        {/* Bread: the flour basis is set here, behind Adjust, in Simple and Custom alike (14 Nov 2026):
            a baker who weighs by flour looks for it beside the quantity, not in Fine-tune. */}
        {roundView === 'count' && adjustOpen && bakeType === 'bread' && onFlourTargetChange && (totalFlourTarget === undefined
          ? <button type="button" data-flour-basis="on" onClick={() => onFlourTargetChange(Math.max(100, Math.round(count * itemWeight * 0.6 / 10) * 10))} style={{ display: 'block', minHeight: 44, marginTop: 6, padding: 0, border: 0, background: 'transparent', color: 'var(--terra)', font: 'inherit', fontWeight: 500, fontSize: 15, cursor: 'pointer' }}>
              {fr ? 'Partir plutôt d’un poids de farine' : 'Set by flour weight instead'}
            </button>
          : <div data-flour-basis-field style={{ marginTop: 8, padding: '4px 0 0' }}>
              <label htmlFor="quantity-total-flour" style={labelStyle}>{fr ? 'Farine totale' : 'Total flour'} ({weightUnit})</label>
              <DraftNumberInput onDraft={onDraftChange} id="quantity-total-flour" type="number" inputMode="decimal" min={shownWeight(50)} max={shownWeight(25000)} step={ounces ? 0.1 : 1} value={shownWeight(totalFlourTarget)} onCommit={value => onFlourTargetChange(clamp(storedWeight(value), 50, 25000, 1))} style={{ ...inputStyle, maxWidth: 160, boxSizing: 'border-box' }} />
              <p style={{ fontSize: 14, lineHeight: 1.5, margin: '8px 0 0', color: 'var(--ash)' }}>{fr ? `Farine du levain ou du préferment comprise. La pâte est répartie en ${count} pièces.` : `Including any starter or preferment flour. The dough is divided into ${count} pieces.`}</p>
              <button type="button" data-flour-basis="off" onClick={() => onFlourTargetChange(undefined)} style={{ display: 'block', minHeight: 44, padding: 0, border: 0, background: 'transparent', color: 'var(--terra)', font: 'inherit', fontWeight: 500, fontSize: 15, cursor: 'pointer' }}>
                {fr ? 'Revenir au poids par pièce' : 'Set by piece weight instead'}
              </button>
            </div>)}
      </div>}

      {/* The count screen asks only how many; size, weight and flour basis are set in Custom. */}
      {roundView === 'count' ? null : roundPizza ? (
        <section style={cardStyle} aria-labelledby="quantity-each-pizza">
          <h2 id="quantity-each-pizza" style={{ fontSize: '18px', margin: '0 0 14px', fontWeight: 700 }}>
            {fr ? 'Chaque pizza' : 'Each pizza'}
          </h2>

          <label htmlFor="quantity-diameter" style={labelStyle}>
            {fr ? 'Diamètre' : 'Pizza diameter'} <span style={{ fontWeight: 400, color: 'var(--smoke)' }}>({units === 'imperial' ? 'in' : 'cm'})</span>
          </label>
          <DraftNumberInput onDraft={onDraftChange}
            id="quantity-diameter"
            type="number"
            inputMode="decimal"
            min={units === 'imperial' ? Math.round(diameterBounds.min / 2.54 * 10) / 10 : diameterBounds.min}
            max={units === 'imperial' ? Math.round(diameterBounds.max / 2.54 * 10) / 10 : diameterBounds.max}
            step={units === 'imperial' ? 0.1 : 1}
            value={units === 'imperial' ? Math.round(diameter / 2.54 * 10) / 10 : diameter}
            onCommit={value => setDiameter(value * (units === 'imperial' ? 2.54 : 1))}
            style={{ ...inputStyle, maxWidth: '140px' }}
          />

          <fieldset style={{ border: 0, padding: 0, margin: '16px 0 8px' }}>
            <legend style={labelStyle}>{fr ? 'Bordure' : 'Crust edge'}</legend>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
              {CRUSTS.map(option => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={crust === option.id}
                  onClick={() => setCrust(option.id)}
                  style={{
                    minHeight: '44px', padding: '8px 4px', borderRadius: '9px',
                    border: crust === option.id ? '2px solid var(--terra)' : '1px solid var(--border)',
                    background: crust === option.id ? 'var(--paper)' : 'transparent',
                    color: 'var(--char)', fontFamily: 'var(--font-ui)', fontSize: '14px',
                    fontWeight: crust === option.id ? 650 : 400,
                    cursor: 'pointer',
                  }}
                >
                  {fr ? option.fr : option.en}
                </button>
              ))}
            </div>
          </fieldset>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
            <label htmlFor="quantity-custom-weight" style={labelStyle}>{fr ? 'Pâte par pizza' : 'Dough per pizza'} ({weightUnit})</label>
            <DraftNumberInput onDraft={onDraftChange} id="quantity-custom-weight" type="number" inputMode="decimal"
              min={shownWeight(weightBounds.min)} max={shownWeight(weightBounds.max)}
              step={ounces ? 0.1 : weightBounds.step} value={shownWeight(itemWeight)}
              onCommit={value => { setManualEditing(true); onWeightModeChange?.(true); onItemWeightChange(clamp(storedWeight(value), weightBounds.min, weightBounds.max, weightBounds.step)); }}
              style={{...inputStyle,maxWidth:160,boxSizing:'border-box'}} />
            {usesManualWeight && <button type="button" onClick={() => { setManualEditing(false); onWeightModeChange?.(false); onUseCalculatedWeight?.(); }} style={{display:'block',minHeight:44,padding:'8px 0',border:0,background:'transparent',color:'var(--terra)',textDecoration:'underline',cursor:'pointer',fontFamily:'var(--font-ui)'}}>
              {fr ? 'Revenir au poids conseillé' : 'Use suggested weight'}{calculatedWeight !== undefined ? ` · ${grams(calculatedWeight)}` : ''}
            </button>}
          </div>
        </section>
      ) : totalFlourTarget!==undefined&&onFlourTargetChange ? <section style={cardStyle}>
        <label htmlFor="quantity-total-flour" style={labelStyle}>{fr?'Farine totale':'Total flour'} ({weightUnit})</label>
        <DraftNumberInput onDraft={onDraftChange} id="quantity-total-flour" type="number" inputMode="decimal" min={shownWeight(50)} max={shownWeight(25000)} step={ounces?0.1:1} value={shownWeight(totalFlourTarget)} onCommit={value=>onFlourTargetChange(clamp(storedWeight(value),50,25000,1))} style={inputStyle}/>
        <p style={{fontSize:14,lineHeight:1.5}}>{fr?'Inclut la farine du levain ou du préferment. Cette quantité reste fixe quand les réglages changent ; aucune farine supplémentaire n’est ajoutée pour les pertes.':'Includes flour in the starter or preferment. This amount stays fixed when settings change; no extra flour is added for losses.'}</p>
        <p style={{fontSize:14}}>{fr?`Le poids de pâte sera calculé avec vos réglages, puis réparti en ${count} pièces.`:`Dough weight will be calculated from your settings, then divided into ${count} pieces.`}</p>
      </section> : trayBlock ? <section style={cardStyle}>{trayBlock}</section> : (
        <section style={cardStyle} aria-labelledby="quantity-each-item">
          <h2 id="quantity-each-item" style={{ fontSize: '18px', margin: '0 0 12px', fontWeight: 700 }}>
            {fr ? `Chaque ${piece}` : `Each ${piece}`}
          </h2>
          <label htmlFor="quantity-item-weight" style={labelStyle}>
            {weightLabel ?? (bakeType === 'bread' ? (fr ? 'Poids de pâte par pain' : 'Dough per loaf') : (fr ? 'Poids par pizza en plaque' : 'Dough per tray pizza'))} ({weightUnit})
          </label>
          <DraftNumberInput onDraft={onDraftChange}
            id="quantity-item-weight"
            type="number"
            min={shownWeight(weightBounds.min)}
            max={shownWeight(weightBounds.max)}
            step={ounces ? 0.1 : weightBounds.step}
            value={shownWeight(itemWeight)}
            onCommit={value => onItemWeightChange(clamp(storedWeight(value), weightBounds.min, weightBounds.max, weightBounds.step))}
            style={inputStyle}
          />
          {pizzaNote && <p data-each-pizza style={{ margin: '8px 0 0', fontSize: '14px', lineHeight: 1.45, color: 'var(--ash)' }}>{pizzaNote}</p>}
        </section>
      )}

      {limitNote && (
        <div style={{ marginTop: '12px', padding: '10px 12px', background: '#FEF9F0', borderRadius: '9px', border: '1px solid #F0D9A0', display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '14px', lineHeight: 1.45 }}>
          <span style={{ flex: 1 }}>{limitNote}</span>
          {onLimitMore && <button type="button" onClick={onLimitMore} style={{ minHeight: '44px', padding: '6px 10px', borderRadius: '18px', border: '1px solid var(--border)', background: 'var(--paper)', color: 'var(--smoke)', fontSize: '14px', cursor: 'pointer', whiteSpace: 'nowrap' }}>{limitMoreLabel ?? (fr ? 'En savoir plus' : 'Learn more')}</button>}
        </div>
      )}

      {onContinue && (
        <button type="button" onClick={onContinue} style={{ width: '100%', minHeight: '48px', marginTop: '18px', border: 0, borderRadius: '10px', background: 'var(--terra)', color: '#fff', fontFamily: 'var(--font-ui)', fontSize: '15px', fontWeight: 650, cursor: 'pointer' }}>
          {continueLabel ?? (fr ? 'Continuer' : 'Continue')}
        </button>
      )}
    </div>
  );
}
