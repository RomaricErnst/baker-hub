'use client';
import Chevron, { Tick } from './Chevron';
import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { useLocale } from 'next-intl';
import { FLOUR_DATA, STYLE_DEFAULT_BLENDS, type FlourKey, type FlourBlend, type WSource, blendWIsApproximate, wIsStated as wIsStatedSource } from '../data';
import FlourScan, {matchScannedFlour} from './FlourScan';
import FlourCatalogueBrowser, {type SavedFlourRow, FlourProductButton, FlourDetailsButton, PackPhoto, catalogueWSource, flourBehaviour, flourEngineW, flourNumbers} from './FlourCatalogueBrowser';
import { blendSuggestions } from '../lib/blendSuggestions';
import { archivedBlendSelections } from '../lib/flourRecovery';
import { FLOUR_DB, type FlourEntry } from '@/lib/flourDatabase';
import { strengthVsStyle, LONG_COLD_H } from '../utils/flourFit';
import UnitInput from './UnitInput';
import FitLine from './FitLine';
import { recommendedFlourName } from '../lib/flourGuidance';
import { prefersBroiler } from '../utils/ovenWords';
import { formatPercent, usReader, ukReader, canadaReader } from '../utils/units';
import { type DurationChip } from '../utils/durationEvidence';
import { type RecentFlour, flourKey, blendParts, flourDay, flourDate, recentFloursTitle } from '../utils/recentFlours';

// ── Crowd favourite IDs ───────────────────────────
// One shortlist served every pizza style, so a New York baker was shown the
// same four Neapolitan 00s — flours far too weak for a long cold ferment at
// 65% hydration. Bread already had per-style recommendations; pizza did not.
const PIZZA_FAV_BY_STYLE: Record<string, string[]> = {
  // Strong 00, the Naples standard.
  neapolitan:   ['caputo_pizzeria', 'caputo_nuvola', 'stagioni_napoletana', 'caputo_saccorosso'],
  // Contemporary (round 59): type 0 of medium–high strength, Caputo Nuvola first (Caputo: "contemporary pizza").
  contemporary: ['caputo_nuvola', 'caputo_pizzeria', 'caputo_nuvola_super', 'stagioni_napoletana'],
  // Sourdough pizza needs more tolerance for the longer bulk.
  sourdough:    ['caputo_saccorosso', 'stagioni_napoletana', 'caputo_nuvola'],
  // New York is a bread-flour dough: high protein, long cold ferment.
  newyork:      ['ka_bread', 'caputo_americana', 'ka_sir_lancelot', 'generic_bread'],
  // Romana is rolled thin and crisp — a softer, finer 00 suits it.
  pizza_romana: ['caputo_classica', 'polselli_classica', 'generic_00', 'caputo_pizzeria'],
  // Teglia is very wet and proofs long in the tray: the strongest flours.
  roman:        ['caputo_nuvola_super', 'caputo_saccorosso', 'stagioni_manitoba', 'molino_marino_rossa'],
  // Pan and Detroit are enriched, tray-baked breads more than pizzas.
  pan:          ['generic_bread', 'ka_bread', 'gold_medal_bread', 'caputo_americana'],
};
const CROWD_FAV_IDS = PIZZA_FAV_BY_STYLE.neapolitan;
const BREAD_FAV_BY_STYLE: Record<string, string[]> = {
  focaccia: ['ka_bread', 'caputo_manitoba', 'foricher_t65', 'generic_bread'],
  bagel: ['ka_bread', 'ka_sir_lancelot', 'caputo_manitoba', 'generic_bread'],
  pita: ['francine_bio_t55', 'francine_t65', 'ka_bread', 'generic_bread'],
  greek_pita: ['francine_bio_t55', 'francine_t65', 'ka_bread', 'generic_bread'],
  kebab_bread: ['francine_t65', 'ka_bread', 'francine_bio_t55', 'generic_bread'],
  batbout: ['francine_bio_t55', 'francine_t65', 'ka_bread', 'generic_bread'],
  laffa: ['francine_bio_t55', 'francine_t65', 'ka_bread', 'generic_bread'],
  piadina: ['francine_bio_t55', 'caputo_classica', 'generic_00', 'generic_bread'],
  pan_bagnat: ['francine_t65', 'foricher_t65', 'francine_bio_t55', 'generic_bread'],
  ciabatta: ['ka_bread', 'caputo_manitoba', 'foricher_t65', 'generic_bread'],
  panuozzo: ['caputo_pizzeria', 'caputo_saccorosso', 'ka_bread', 'generic_00'],
  pain_campagne: ['francine_t65', 'foricher_t65', 'celnat_t80_bio', 'ka_bread'],
  pain_levain: ['foricher_t65', 'ka_bread', 'celnat_t80_bio', 'francine_t65'],
  baguette: ['francine_t65', 'foricher_t65', 'gmp_t65', 'francine_bio_t55'],
  pain_complet: ['francine_complete', 'doves_wholemeal', 'bobs_whole_wheat', 'shipton_wholemeal'],
  pain_seigle: ['celnat_seigle_t130', 'foricher_seigle_t130', 'foricher_seigle_t170', 'shipton_rye'],
  pain_au_seigle: ['francine_t65', 'foricher_t65', 'celnat_seigle_t130', 'foricher_seigle_t130'],
  brioche: ['gruau_dor_gruau_t45', 'gmp_t45_gruau', 'caputo_manitoba', 'ka_bread'],
  pain_mie: ['francine_bio_t55', 'ka_bread', 'francine_t65', 'gmp_t65'],
  pain_viennois: ['gruau_dor_gruau_t45', 'gmp_t45_gruau', 'ka_bread', 'francine_bio_t55'],
  fougasse: ['francine_t65', 'foricher_t65', 'gmp_t65', 'francine_bio_t55'],
};


// ── Bread recommendations by style ───────────────
const BREAD_REC_BY_STYLE: Record<string, string[]> = {
  sourdough:     ['T65', 'Bread flour', 'T80'],
  pain_levain:   ['T65', 'Bread flour', 'T80'],
  pain_campagne: ['T65', 'T80', 'Rye'],
  baguette:      ['T65', 'T55'],
  pain_complet:  ['T110 / T150', 'Wholemeal'],
  pain_seigle:   ['Rye', 'T80'],
  pain_au_seigle: ['T65', 'Rye'],
  brioche:       ['T45 / Gruau', 'Manitoba'],
  pain_mie:      ['T55', 'Bread flour'],
  pain_viennois: ['T45 / Gruau', 'Bread flour'],
  contemporary:  ['Bread flour', 'T80'],
};

// Styles that start on their own blend (STYLE_DEFAULT_BLENDS in data.ts).
const STARTING_BLEND_TEXT: Record<string, { en: string; fr: string }> = {
  batbout: { fr: 'Mélange de départ : 67 % de farine de blé et 33 % de semoule fine. Votre mélange personnalisé détermine les quantités de la recette.', en: 'Starting blend: 67% wheat flour and 33% fine semolina. Your custom blend determines the recipe quantities.' },
  pain_au_seigle: { fr: 'Mélange de départ : 70 % de farine de blé T65 et 30 % de farine de seigle. Votre mélange personnalisé détermine les quantités de la recette.', en: 'Starting blend: 70% white bread flour (T65) and 30% rye flour. Your custom blend determines the recipe quantities.' },
  pain_seigle: { fr: 'Mélange de départ : 70 % de farine de seigle et 30 % de farine de blé T65. Votre mélange personnalisé détermine les quantités de la recette.', en: 'Starting blend: 70% rye flour and 30% white bread flour (T65). Your custom blend determines the recipe quantities.' },
  pain_campagne: { fr: 'Mélange de départ : 85 % de farine de blé T65 et 15 % de farine de seigle. Votre mélange personnalisé détermine les quantités de la recette.', en: 'Starting blend: 85% white bread flour (T65) and 15% rye flour. Your custom blend determines the recipe quantities.' },
};

// ── Blend presets ─────────────────────────────────
const BLEND_PRESETS: Record<string, { label: string; type: FlourKey; ratio: number }[]> = {
  neapolitan:    [{ label: '+ Semolina 15%', type: 'semolina', ratio: 85 }, { label: '+ Manitoba 10%', type: 'manitoba', ratio: 90 }, { label: '+ Wholemeal 10%', type: 'wholemeal', ratio: 90 }],
  newyork:       [{ label: '+ Semolina 10%', type: 'semolina', ratio: 90 }, { label: '+ Manitoba 15%', type: 'manitoba', ratio: 85 }],
  roman:         [{ label: '+ Semolina 20%', type: 'semolina', ratio: 80 }, { label: '+ Wholemeal 10%', type: 'wholemeal', ratio: 90 }],
  pan:           [{ label: '+ Semolina 20%', type: 'semolina', ratio: 80 }, { label: '+ Wholemeal 10%', type: 'wholemeal', ratio: 90 }],
  sourdough:     [{ label: '+ Wholemeal 15%', type: 'wholemeal', ratio: 85 }, { label: '+ Rye 10%', type: 'rye', ratio: 90 }],
  pain_levain:   [{ label: '+ Rye 15%', type: 'rye', ratio: 85 }, { label: '+ Wholemeal 20%', type: 'wholemeal', ratio: 80 }],
  pain_campagne: [{ label: '+ Rye 20%', type: 'rye', ratio: 80 }, { label: '+ Wholemeal 15%', type: 'wholemeal', ratio: 85 }],
  baguette:      [{ label: '+ Rye 5%', type: 'rye', ratio: 95 }, { label: '+ Wholemeal 5%', type: 'wholemeal', ratio: 95 }],
  pain_complet:  [{ label: '+ Rye 15%', type: 'rye', ratio: 85 }],
  pain_seigle:   [{ label: '+ Wholemeal 20%', type: 'wholemeal', ratio: 80 }],
  pain_au_seigle: [],
  brioche:       [],
  pain_mie:      [],
  pain_viennois: [],
  contemporary:  [{ label: '+ Wholemeal 10%', type: 'wholemeal', ratio: 90 }, { label: '+ Rye 5%', type: 'rye', ratio: 95 }],
};

// ── Blend generic types ───────────────────────────
const BLEND_GENERIC_TYPES: Record<string, { label: string; w: number; protein: number }> = {
  semolina:   { label: 'Semolina rimacinata', w: 200, protein: 12.5 },
  manitoba:   { label: 'Manitoba',            w: 380, protein: 14.0 },
  wholemeal:  { label: 'Wholemeal',           w: 185, protein: 12.0 },
  rye:        { label: 'Rye',                 w: 160, protein: 10.0 },
  allpurpose: { label: 'All-purpose',         w: 190, protein: 10.5 },
  bread:      { label: 'Bread flour',         w: 270, protein: 12.8 },
};

// ── Origin groups (display-label keyed) ──────────
const ORIGIN_GROUPS: Record<string, string[]> = {
  'France':       ['fr'],
  'Italy':        ['it'],
  'UK':           ['uk'],
  'Americas':     ['us', 'ca', 'br'],
  'Europe':       ['de', 'nl', 'se', 'no', 'fi', 'pl', 'at'],
  'Asia-Pacific': ['jp', 'cn', 'kr', 'sg', 'au', 'in', 'th', 'id', 'my', 'vn', 'ph'],
};

const ORIGIN_LABELS_FR: Record<string, string> = {
  France:'France', Italy:'Italie', UK:'Royaume-Uni', Americas:'Amériques', Europe:'Europe', 'Asia-Pacific':'Asie-Pacifique',
  Singapore:'Singapour', Japan:'Japon', Korea:'Corée', Australia:'Australie', India:'Inde', Indonesia:'Indonésie', Malaysia:'Malaisie', Thailand:'Thaïlande', Philippines:'Philippines', Vietnam:'Viêt Nam', China:'Chine',
  Germany:'Allemagne', Netherlands:'Pays-Bas', Sweden:'Suède', Norway:'Norvège', Finland:'Finlande', Poland:'Pologne', Austria:'Autriche',
  'United States':'États-Unis', Canada:'Canada', Brazil:'Brésil', Mexico:'Mexique', Argentina:'Argentine',
};
export function flourOriginLabel(value: string, locale: string): string {
  return locale === 'fr' ? ORIGIN_LABELS_FR[value] ?? value : value;
}

// ── APAC country sub-filter ───────────────────────
const APAC_COUNTRIES: { code: string; flag: string; name: string }[] = [
  { code: 'sg', flag: 'SG', name: 'Singapore' },
  { code: 'jp', flag: 'JP', name: 'Japan' },
  { code: 'kr', flag: 'KR', name: 'Korea' },
  { code: 'au', flag: 'AU', name: 'Australia' },
  { code: 'in', flag: 'IN', name: 'India' },
  { code: 'id', flag: 'ID', name: 'Indonesia' },
  { code: 'my', flag: 'MY', name: 'Malaysia' },
  { code: 'th', flag: 'TH', name: 'Thailand' },
  { code: 'ph', flag: 'PH', name: 'Philippines' },
  { code: 'vn', flag: 'VN', name: 'Vietnam' },
  { code: 'cn', flag: 'CN', name: 'China' },
];

// ── Europe country sub-filter ────────────────────
const EUROPE_COUNTRIES: { code: string; flag: string; name: string }[] = [
  { code: 'de', flag: 'DE', name: 'Germany' },
  { code: 'nl', flag: 'NL', name: 'Netherlands' },
  { code: 'se', flag: 'SE', name: 'Sweden' },
  { code: 'no', flag: 'NO', name: 'Norway' },
  { code: 'fi', flag: 'FI', name: 'Finland' },
  { code: 'pl', flag: 'PL', name: 'Poland' },
  { code: 'at', flag: 'AT', name: 'Austria' },
];

// ── Americas country sub-filter ──────────────────
const AMERICAS_COUNTRIES: { code: string; flag: string; name: string }[] = [
  { code: 'us', flag: 'US', name: 'United States' },
  { code: 'ca', flag: 'CA', name: 'Canada' },
  { code: 'br', flag: 'BR', name: 'Brazil' },
  { code: 'mx', flag: 'MX', name: 'Mexico' },
  { code: 'ar', flag: 'AR', name: 'Argentina' },
];

// ── Type display labels ───────────────────────────
const TYPE_LABELS: Record<string, string> = {
  '00': '00 · Pizza flour', '0': '0', '1': 'Tipo 1', '2': 'Tipo 2',
  'T45': 'T45', 'T55': 'T55', 'T65': 'T65', 'T80': 'T80',
  'T110': 'T110', 'T150': 'T150',
  'bread': 'Bread flour', 'all_purpose': 'All-purpose',
  'high_gluten': 'High gluten · Manitoba', 'wholemeal': 'Wholemeal',
  'rye': 'Rye', 'spelt': 'Spelt', 'semolina': 'Semolina',
};

// Manual label metadata is retained with the blend through existing save/restore.
// Protein is descriptive: it does not replace the selected type or infer W.
export type ManualFlourBlend = FlourBlend & {
  manualFlour1?: { type: FlourKey; protein?: number; proteinSource?: 'manual' };
  manualFlour2?: { type: FlourKey; protein?: number; proteinSource?: 'manual' };
  manualFlour3?: { type: FlourKey; protein?: number; proteinSource?: 'manual' };
};
/** `estimateW`: a scan's W estimate (round 23, item 5), used when no W is typed; it stays an estimate (source
 *  'typical', never a stated W that would set the tolerance), so the flour reads the scan's number, not the type's. */
export function manualFlourSelection(blend: FlourBlend, type: FlourKey, name: string, wText: string, proteinText: string, locale: string, estimateW?: number | null): ManualFlourBlend | null {
  const w = wText.trim() === '' ? undefined : Number(wText);
  // A decimal in either separator (round 20: FR « 11,5 » became 115 in a number box).
  const typed = proteinText.trim().replace(/\s/g, '').replace(',', '.');
  const protein = typed === '' ? undefined : /^\d+\.?\d*$|^\.\d+$/.test(typed) ? Number(typed) : NaN;
  if (w !== undefined && (!Number.isFinite(w) || w < 1 || w > 500)) return null;
  if (protein !== undefined && (!Number.isFinite(protein) || protein < 1 || protein > 30)) return null;
  const estimate = w === undefined && typeof estimateW === 'number' && Number.isFinite(estimateW) && estimateW >= 1 && estimateW <= 500 ? Math.round(estimateW) : undefined;
  const selectedW = w ?? estimate ?? FLOUR_DATA[type].w;
  return {...blend, flour1: type, w1: selectedW, wOverride: selectedW,
    w1Source: w === undefined ? 'typical' : 'manual', brandKey: undefined,
    brandProduct: name.trim() || (locale === 'fr' ? FLOUR_DATA[type].nameFr : FLOUR_DATA[type].name),
    manualFlour1: {type, ...(protein === undefined ? {} : {protein, proteinSource: 'manual' as const})}};
}

// ── W strength helper ─────────────────────────────
function wStrength(w: number): { label: string; color: string } {
  if (w < 200) return { label: 'Weak — short ferments only', color: 'var(--smoke)' };
  if (w < 250) return { label: 'Medium — 8-24h',             color: 'var(--smoke)' };
  if (w < 300) return { label: 'Strong — 24-48h',            color: 'var(--sage)'  };
  if (w < 350) return { label: 'Very strong — 48-72h',       color: 'var(--gold-text)'  };
  return           { label: 'Professional — 72h+',           color: 'var(--terra)' };
}

// ── Props ─────────────────────────────────────────
interface FlourPickerProps {
  blend: FlourBlend;
  onBlendChange: (blend: FlourBlend) => void;
  bakeType?: 'pizza' | 'bread';
  mode?: 'simple' | 'custom';
  styleKey?: string | null;
  onManualEntryChange?: (active: boolean) => void;
  /** Round 46 (A): the baker's own flours for this style, newest first (recentFlours). */
  recent?: RecentFlour[];
  /** The flour on screen was chosen by the baker (never a default). */
  chosen?: boolean;
  /** Round 87: the hours this plan keeps the DOUGH in the fridge (never the preferment's), judged on each card. */
  planColdH?: number | null;
  /** Round 120: the dough's fridge hours once the plan is updated for this flour, when it shortens them. */
  planColdHWith?: (blend: FlourBlend) => number | null;
  /** Round 87: the plan's preferment: a mill's direct-dough hours do not vouch for a poolish or biga plan. */
  planPreferment?: 'poolish' | 'biga' | null;
  /** Round 58: the recipe's water (a published range it falls outside of is said once in Details). */
  recipeHydration?: number | null;
  /** Round 58: sets the plan's fridge time (the strong-flour line's way to 48 h); absent where fridge time is not offered. */
  onFridgeTime?: (h: number) => void;
  fridgeTimeH?: number;
  /** Round 86 (B): the selection a catalogue tap, a scan match, a hand entry or another of the baker's flours replaced,
   *  kept by the page until the baker commits (leaves the step forward, Update recipe, or makes a new blend). */
  restore?: FlourBlend | null;
  onRestoreChange?: (blend: FlourBlend | null) => void;
  /** Round 88 (owner): the flour's storage (humidity, cold at mixing) as one row directly under the selected bag. */
  storage?: React.ReactNode;
}

// ── Main component ────────────────────────────────
// ── Blend ratio bar ──────────────────────────
// The base flour never carries a control of its own: it is 100 minus the rest,
// so an invalid blend cannot be expressed. Dragging a handle trades between the
// two parts it separates; the others hold still. Three flours is the ceiling —
// Small segments remain adjustable through the exact percentage inputs below.
export function adjustBlendPercentage(pcts: number[], index: number, requested: number): number[] {
  if (index <= 0 || index >= pcts.length || !Number.isFinite(requested)) return pcts;
  const next = [...pcts];
  const pair = pcts[0] + pcts[index];
  next[index] = Math.max(1, Math.min(pair - 1, Math.round(requested)));
  next[0] = pair - next[index];
  return next;
}

function BlendPercentageInput({name, value, max, locale, onCommit}: {name:string; value:number; max:number; locale:string; onCommit:(value:number)=>void}) {
  const [text, setText] = useState(String(value));
  function commit() {
    const parsed = text.trim() === '' ? value : Number(text);
    const next = Number.isFinite(parsed) ? Math.max(1, Math.min(max, Math.round(parsed))) : value;
    setText(String(next)); onCommit(next);
  }
  return <label style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,fontSize:14}}>
    <span>{name}</span><span style={{display:'flex',alignItems:'center',gap:6}}>
      <input type="number" inputMode="numeric" min={1} max={max} step={1} value={text}
        aria-label={`${name} · ${locale === 'fr' ? 'pourcentage de farine' : 'flour percentage'}`}
        onChange={e=>setText(e.target.value)} onBlur={commit} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}
        style={{width:76,minHeight:44,fontSize:16,padding:8,border:'1px solid var(--border)',borderRadius:8}} />%
    </span>
  </label>;
}

export function BlendBar({ parts, onChange, locale }: {
  parts: { name: string; pct: number; w: number }[];
  onChange: (pcts: number[]) => void;
  locale: string;
  // Round 90 (5): the blend's W always reads "~" (it was marked only when a part's W was typical); kept for callers.
  approx?: boolean;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const blendW = Math.round(parts.reduce((a, p) => a + p.w * p.pct / 100, 0));

  function grab(i: number, e: React.PointerEvent<HTMLDivElement>) {
    e.preventDefault();
    const el = ref.current; if (!el) return;
    const before = parts.slice(0, i).reduce((a, p) => a + p.pct, 0);
    const pair = parts[i].pct + parts[i + 1].pct;
    const move = (ev: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const pos = Math.max(0, Math.min(100, ((ev.clientX - r.left) / r.width) * 100));
      const left = Math.max(1, Math.min(pair - 1, Math.round(pos - before)));
      const next = parts.map(p => p.pct);
      next[i] = left; next[i + 1] = pair - left;
      onChange(next);
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }

  // Cumulative boundaries computed up front rather than mutated during the
  // render pass — the accumulator was being reassigned inside .map().
  const bounds = parts.reduce<number[]>((a, p) => [...a, (a[a.length - 1] ?? 0) + p.pct], []);
  return (
    <div>
      {/* Round 65 (review 19): the blend's ratio and strength first, above the bar and the bags. */}
      <div data-blend-summary style={{display:'flex',justifyContent:'space-between',alignItems:'baseline',gap:12,margin:'0 0 8px',fontSize:16,fontWeight:600,color:'var(--char)'}}>
        <span>{parts.map(p=>`${p.pct}${locale === 'fr' ? '\u202f%' : '%'}`).join(' / ')}</span>
        {/* Round 90 (5): a blend's W is always an estimate (shares × each flour's W, ranges by their middle), never measured. */}
        <span data-blend-w style={{ color: 'var(--gold-text)', whiteSpace: 'nowrap' }}>{locale === 'fr' ? `W du mélange ~${blendW}` : `Blend W ~${blendW}`}</span>
      </div>
      <div ref={ref} style={{
        position: 'relative', height: '44px', borderRadius: '12px', overflow: 'hidden',
        display: 'flex', border: '1px solid var(--border)', background: 'var(--warm)',
        touchAction: 'none', marginBottom: '10px',
      }}>
        {parts.map((p, i) => (
          <div key={i} style={{
            flex: `0 0 ${p.pct}%`, background: PART_COLORS[i], color: '#fff', minWidth: 0,
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            justifyContent: 'center', gap: '1px', overflow: 'hidden',
          }}>
            {/* The rows below name each flour and its share; the bar is the handle (14 Nov 2026 audit). */}
          </div>
        ))}
        {parts.map((p, i) => {
          if (i >= parts.length - 1) return null;
          return (
            <div key={`g${i}`} role="slider" tabIndex={0}
              aria-label={`${p.name} · ${locale === 'fr' ? 'pourcentage de farine' : 'flour percentage'}`}
              aria-valuemin={1} aria-valuemax={p.pct + parts[i + 1].pct - 1}
              aria-valuenow={p.pct} aria-valuetext={`${p.pct}${locale === 'fr' ? '\u202f%' : '%'} ${p.name} · ${parts[i + 1].pct}${locale === 'fr' ? '\u202f%' : '%'} ${parts[i + 1].name}`}
              onKeyDown={e => {
                const pair = p.pct + parts[i + 1].pct;
                const delta = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
                if (!delta && e.key !== 'Home' && e.key !== 'End') return;
                e.preventDefault();
                const left = e.key === 'Home' ? 1 : e.key === 'End' ? pair - 1 : Math.max(1, Math.min(pair - 1, p.pct + delta));
                const next = parts.map(part => part.pct); next[i] = left; next[i + 1] = pair - left;
                onChange(next);
              }}
              onPointerDown={e => grab(i, e)} style={{
              position: 'absolute', top: 0, bottom: 0, width: '44px', marginLeft: '-22px',
              left: `${bounds[i]}%`, cursor: 'ew-resize', zIndex: 3,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <span style={{
                width: '3px', height: '26px', borderRadius: '2px',
                background: 'rgba(255,255,255,0.85)', boxShadow: '0 0 0 1px rgba(26,22,18,0.18)',
              }} />
            </div>
          );
        })}
      </div>
      <div style={{display:'grid',gap:8,marginBottom:12}}>
        <div style={{display:'flex',justifyContent:'space-between',gap:12,fontSize:14}}><span>{parts[0].name}</span><span>{parts[0].pct}{locale === 'fr' ? '\u202f%' : '%'}</span></div>
        {parts.slice(1).map((part,i)=><BlendPercentageInput key={`${i+1}:${part.pct}`} name={part.name} value={part.pct} max={parts[0].pct+part.pct-1} locale={locale}
          onCommit={value=>onChange(adjustBlendPercentage(parts.map(p=>p.pct),i+1,value))} />)}
      </div>
    </div>
  );
}

const W_SOURCE_LABEL = (l: string): Record<WSource, string> => l === 'fr' ? {
  exact:   'valeur de ce produit',
  photo:   'lue sur l\u2019étiquette',
  typical: 'valeur courante pour ce type',
  manual:  'valeur que vous avez saisie',
} : {
  exact:   'this product\u2019s value',
  photo:   'read off the label',
  typical: 'typical for this flour type',
  manual:  'the value you entered',
};

// Only one road needs announcing. Scanning, searching and typing a W all give
// the real number for the flour in the baker's hands; picking a TYPE gives a
// representative one. Tagging all four made the distinction disappear into
// decoration — the tag is worth something only where it warns.
// One row, used by both slots. They were two copies that had already drifted —
// different padding, different selected state — and most of the visual defects
// on this page came from pairs of copies rather than from logic.
// ── One filter menu, used six times ───────────
// The base picker drew three of these by hand; the blend panel drew three
// native selects. Same filters, two different controls — which is how the two
// panels kept drifting apart on everything around them. One component, its own
// open state per instance, closing on an outside tap.
function FilterMenu({ label, value, options, onChange, format }: {
  label: string;
  value: string | null;
  options: string[];
  onChange: (v: string | null) => void;
  format?: (v: string) => string;
}) {
  const [open, setOpen] = useState(false);
  const [dropUp, setDropUp] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  // These sit low on the page — the second-flour row is the last thing above
  // the sticky footer. Opening downward there puts the options under the fold.
  const toggle = () => {
    setOpen(o => {
      if (!o && ref.current) {
        const r = ref.current.getBoundingClientRect();
        setDropUp(window.innerHeight - r.bottom < 280 && r.top > 280);
      }
      return !o;
    });
  };
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  return (
    <div ref={ref} style={{ position: 'relative', flexShrink: 0 }}>
      <button
        onClick={toggle}
        style={{
          padding: '11px 14px', minHeight: '44px', borderRadius: '20px',
          border: 'none', cursor: 'pointer',
          fontSize: '12.5px', fontFamily: 'var(--font-ui)', fontWeight: 500,
          background: value ? '#2B2420' : '#F0EBE0',
          color: value ? 'white' : '#3D3530',
          whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '4px',
        }}
      >
        {value ? (format ? format(value) : value) : label}{' '}<Chevron/>
      </button>
      {open && (
        <div style={{
          position: 'absolute', zIndex: 50, left: 0,
          ...(dropUp
            ? { bottom: '100%', marginBottom: '4px' }
            : { top: '100%', marginTop: '4px' }),
          background: 'white', borderRadius: '16px', border: '1px solid #E8E0D5',
          boxShadow: '0 4px 16px rgba(43, 36, 32,0.10)',
          padding: '8px', minWidth: '180px', maxHeight: '260px', overflowY: 'auto',
        }}>
          {options.map(o => (
            <div
              key={o}
              onClick={() => { onChange(value === o ? null : o); setOpen(false); }}
              style={{
                padding: '11px 12px', minHeight: '44px', display: 'flex', alignItems: 'center',
                borderRadius: '16px', fontSize: '13px', cursor: 'pointer',
                color: value === o ? '#6B4423' : '#2B2420',
                fontWeight: value === o ? 500 : 400, background: 'transparent',
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = '#F0EBE0'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = 'transparent'; }}
            >{format ? format(o) : o}</div>
          ))}
        </div>
      )}
    </div>
  );
}

function FlourRow({f,selected,onClick}:{f:FlourEntry;selected?:boolean;onClick:()=>void}) {
 return <FlourProductButton entry={f} selected={selected} onChoose={onClick}/>;
}

function WQualityTag({ kind, locale }: { kind: WSource; locale: string }) {
  const label = locale === 'fr'
    ? { photo: 'W du produit', exact: 'W du produit', typical: 'W approché', manual: 'W saisi' }[kind]
    : { photo: 'product W',    exact: 'product W',    typical: 'approximate W', manual: 'your W' }[kind];
  return (
    <span style={{
      fontFamily: 'var(--font-ui)', fontSize: '9px', letterSpacing: '.06em',
      textTransform: 'uppercase', color: 'var(--gold-text)', whiteSpace: 'nowrap', flexShrink: 0,
      border: '1px solid rgba(156,130,72,0.3)', borderRadius: '20px', padding: '3px 8px',
    }}>{label}</span>
  );
}

// ── Round 46 (A): shared looks for the flour pages ─────────────────
const PAGE_TITLE: React.CSSProperties = { fontSize: 17, fontWeight: 600, margin: '4px 0 6px', color: 'var(--char)' };
const QUIET_BACK: React.CSSProperties = { minHeight: 44, padding: '8px 0', border: 0, background: 'transparent', fontSize: 16, color: 'var(--terra)', cursor: 'pointer' };
const PART_COLORS = ['#C9A56B', '#6B4423', '#9C8248'];
/** A blend's title: "Nuvola + Manitoba Oro" when every part shares its brand's first word, else the full names. */
function blendTitle(names: string[]): string {
  const words = names.map(n => n.trim().split(/\s+/));
  const brand = words[0]?.[0];
  const shared = names.length > 1 && !!brand && words.every(w => w.length > 1 && w[0] === brand);
  return (shared ? words.map(w => w.slice(1).join(' ')) : names).join(' + ');
}
function computeBlendW(b: FlourBlend): number | null {
  const p1 = b.flour2 ? b.ratio1 : 100;
  const third = !!b.flour3 && b.ratio2 !== undefined && b.ratio1 + b.ratio2 < 100;
  const p2 = b.flour2 ? (third ? b.ratio2! : 100 - b.ratio1) : 0;
  const p3 = third ? 100 - b.ratio1 - b.ratio2! : 0;
  const w1 = b.w1 ?? b.wOverride ?? FLOUR_DATA[b.flour1]?.w;
  const w2 = b.flour2 ? b.w2 ?? FLOUR_DATA[b.flour2]?.w : 0;
  const w3 = third ? b.w3 ?? FLOUR_DATA[b.flour3!]?.w : 0;
  if (w1 == null || w2 == null || w3 == null) return null;
  return Math.round((w1 * p1 + (w2 ?? 0) * p2 + (w3 ?? 0) * p3) / 100);
}
/** One of the baker's flours: every component and its share is on the card, with a small bar (a blend is never hidden).
 *  Round 86 (D): the selected bag carries its pack photo (only a real pack image) and Details beside its name. */
function FlourCard({ blend, locale, tag, sub, selected, onPick, onChangeBlend, entry, onChooseW, recipeHydration }: {
  blend: FlourBlend; locale: string; tag: string | null; sub: string | null; selected: boolean;
  onPick?: () => void; onChangeBlend?: () => void; entry?: FlourEntry; onChooseW?: (w: number) => void; recipeHydration?: number | null;
}) {
  const isBlend = !!blend.flour2;
  const fr = locale === 'fr';
  const parts = blendParts(blend, locale);
  const name = parts.length > 1 ? blendTitle(parts.map(p => p.name)) : parts[0]?.name ?? '';
  const pct = (v: number) => formatPercent(v, fr ? 'fr' : 'en');
  const label = parts.length > 1 ? `${parts.map(p => `${p.name} ${pct(p.pct)}`).join(', ')}` : name;
  const photo = !isBlend && entry?.bagImage ? entry : undefined;
  // Round 88 (coordinator): the label is ONE line, sized to its content, beside the photo when it fits there (with about
  // 10 % to spare for WebKit's wider text), else above the name across the card. Measured, never guessed from a width.
  const colRef = useRef<HTMLSpanElement>(null), measureRef = useRef<HTMLSpanElement>(null);
  const [tagAbove, setTagAbove] = useState(false);
  useLayoutEffect(() => {
    // A hidden copy of the pill that never moves gives its natural width, so the choice cannot flip back and forth.
    const col = colRef.current, m = measureRef.current;
    if (!col || !m || !tag) return;
    const fit = () => { if (col.clientWidth > 0) setTagAbove(m.offsetWidth * 1.1 > col.clientWidth); };
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(fit); ro.observe(col); ro.observe(m);
    return () => ro.disconnect();
  }, [tag]);
  const pillStyle: React.CSSProperties = { display: 'inline-block', whiteSpace: 'nowrap', fontSize: 13, fontWeight: 600, lineHeight: 1.4, color: 'var(--terra)', background: 'var(--cream)', borderRadius: 20, padding: '3px 10px', marginBottom: 6 };
  const pill = tag ? <span data-flour-tag data-tag-above={tagAbove ? 'true' : undefined} aria-hidden={tagAbove ? true : undefined} style={pillStyle}>{tag}</span> : null;
  return <div data-flour-card data-selected={selected ? 'true' : 'false'} style={{ border: selected ? '2px solid var(--terra)' : '1px solid var(--border)', borderRadius: 16, background: selected ? '#F6EEE2' : 'var(--warm)', overflow: 'hidden' }}>
    {tagAbove && <div style={{ padding: '12px 14px 0', lineHeight: 0 }}>{pill}</div>}
    <div style={{ display: 'flex', alignItems: 'center', paddingRight: !isBlend && entry ? 8 : 0 }}>
    <button type="button" role={onPick ? 'radio' : undefined} aria-checked={onPick ? selected : undefined} aria-label={[tag, label, sub].filter(Boolean).join(' · ')} onClick={onPick} disabled={!onPick}
      style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0, textAlign: 'left', padding: '12px 14px', minHeight: 64, border: 0, background: 'transparent', color: 'var(--char)', cursor: 'pointer', fontFamily: 'var(--font-ui)' }}>
      {photo && <PackPhoto entry={photo} />}
      <span ref={colRef} style={{ display: 'block', flex: 1, minWidth: 0, position: 'relative' }}>
      {tag && <span ref={measureRef} aria-hidden style={{ ...pillStyle, position: 'absolute', visibility: 'hidden', pointerEvents: 'none', left: 0, top: 0 }}>{tag}</span>}
      {!tagAbove && pill}
      <span style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
        <strong style={{ flex: 1, minWidth: 0, fontSize: 16, lineHeight: 1.3 }}>{name}</strong>
        {selected && !entry && <span aria-hidden style={{ color: 'var(--terra)', fontSize: 18, lineHeight: 1 }}><Tick size={18}/></span>}
      </span>
      {sub && <span style={{ display: 'block', marginTop: 3, fontSize: 14, color: 'var(--smoke)' }}>{sub}</span>}
      {parts.length > 1 && <span aria-hidden style={{ display: 'block', marginTop: 8 }}>
        <span data-flour-bar style={{ display: 'flex', height: 8, borderRadius: 4, overflow: 'hidden', background: 'var(--border)' }}>
          {parts.map((p, i) => <span key={i} style={{ flex: `0 0 ${p.pct}%`, background: PART_COLORS[i] }} />)}
        </span>
        <span style={{ display: 'grid', gap: 2, marginTop: 6 }}>
          {parts.map((p, i) => <span key={i} data-flour-part style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
            <span style={{ width: 10, height: 10, borderRadius: 2, background: PART_COLORS[i], flexShrink: 0 }} />
            <span style={{ flex: 1, minWidth: 0 }}>{p.name}</span><strong style={{ fontVariantNumeric: 'tabular-nums' }}>{pct(p.pct)}</strong>
          </span>)}
        </span>
      </span>}
      </span>
    </button>
    {!isBlend && entry && <FlourDetailsButton entry={entry} current={selected} onChoose={onPick ?? (() => {})} onChooseW={onChooseW} recipeHydration={recipeHydration} />}
    </div>
    {onChangeBlend && <div style={{ borderTop: '1px solid var(--border)', padding: '0 14px', display: 'flex', gap: 20 }}>
      {/* Round 51 (2): the ticked card opens the blend editor: "Blend with another flour" for one flour, "Change the
          blend" for a blend (the page's "Make a blend with X" button is gone). */}
      <button type="button" data-change-blend={isBlend ? 'change' : 'start'} onClick={onChangeBlend} style={{ flex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', minHeight: 44, padding: '8px 0', border: 0, background: 'transparent', color: 'var(--terra)', fontSize: 15, fontWeight: 600, cursor: 'pointer', textAlign: 'left' }}>{isBlend ? (fr ? 'Modifier le mélange' : 'Change the blend') : (fr ? 'Mélanger avec une autre farine' : 'Blend with another flour')}<span aria-hidden className="bh-row-chevron" /></button>
    </div>}
  </div>;
}

// The blend panel's own picks, read from a blend (round 46: also when a recent blend is tapped or the blend page opens,
// so the page always edits the blend on screen).
function entryForSecond(blend: FlourBlend): FlourEntry | null {
  if (!blend.flour2 || !blend.customFlour2Name) return null;
  const known = FLOUR_DB.find(entry => `${entry.brand} ${entry.name}`.trim() === blend.customFlour2Name);
  if (known) return known;
  return {
    id: 'restored', brand: '', name: blend.customFlour2Name, type: 'bread', country: 'zz',
    w: blend.w2 ?? null, wPublished: blend.w2Source === 'exact',
    protein: (blend as ManualFlourBlend).manualFlour2?.protein ?? null,
    hydration: null, bestFor: [], crowdFavourite: [], note: '', bagImage: '', logo: null,
  };
}
function entryForThird(blend: FlourBlend): FlourEntry | null {
  if (!blend.flour3 || !blend.customFlour3Name) return null;
  return FLOUR_DB.find(entry => `${entry.brand} ${entry.name}`.trim() === blend.customFlour3Name) ?? {
    id:'restored-third', brand:'', name:blend.customFlour3Name, type:blend.flour3, country:'zz',
    w:blend.w3 ?? null,wPublished:blend.w3Source === 'exact',protein:(blend as ManualFlourBlend).manualFlour3?.protein ?? null,hydration:null,
    bestFor:[],crowdFavourite:[],note:'',bagImage:'',logo:null,
  };
}
/** Round 46 (A): a flour chosen from the catalogue is that flour alone; a blend is made on its own page. */
/** Round 86 (B): two selections are the same when every stored field is (components, shares, W and its source,
 *  hand-entered values); fields left undefined do not count. */
export function sameBlend(a: FlourBlend, b: FlourBlend): boolean {
  const norm = (x: FlourBlend) => JSON.stringify(Object.keys(x).sort().filter(k => (x as unknown as Record<string, unknown>)[k] !== undefined && (x as unknown as Record<string, unknown>)[k] !== null).map(k => [k, (x as unknown as Record<string, unknown>)[k]]));
  return norm(a) === norm(b);
}
/** Round 86 (B): what the restore row keeps after `current` is replaced by `next`: the first deliberate selection
 *  replaced (the original survives bag A then bag B), nothing for a suggested default or an edit of the same flours,
 *  and nothing once the baker is back on the kept selection. Returns `kept` itself when it does not change. */
export function keptSelection(current: FlourBlend, next: FlourBlend, kept: FlourBlend | null, deliberate: boolean): FlourBlend | null {
  if (kept) return sameBlend(next, kept) ? null : kept;
  if (!deliberate || flourKey(next) === flourKey(current)) return kept;
  return JSON.parse(JSON.stringify(current)) as FlourBlend;
}
/** Round 86 (B): the restore row's wordings, fullest first: "Restore Nuvola 85% + Manitoba Oro 15%", then "Restore
 *  blend 85/15"; one flour, "Restore Caputo Nuvola". */
export function restoreLabels(b: FlourBlend, locale: string): string[] {
  const fr = locale === 'fr';
  const parts = blendParts(b, locale);
  const verb = fr ? 'Rétablir' : 'Restore';
  if (parts.length < 2) return [`${verb} ${parts[0]?.name ?? ''}`];
  const names = blendTitle(parts.map(p => p.name)).split(' + ');
  const pct = (v: number) => formatPercent(v, fr ? 'fr' : 'en');
  return [`${verb} ${names.map((n, i) => `${n} ${pct(parts[i].pct)}`).join(' + ')}`, `${verb} ${fr ? 'le mélange' : 'blend'} ${parts.map(p => Math.round(p.pct)).join('/')}`];
}
function singleFlour<T extends FlourBlend>(b: T): T {
  if (!b.flour2 && !b.flour3) return b;
  return {...b, flour2: null, ratio1: 100, ratio2: undefined, flour3: null, w2: undefined, w3: undefined, w2Source: undefined, w3Source: undefined,
    customFlour2Name: undefined, customFlour3Name: undefined, manualFlour2: undefined, manualFlour3: undefined};
}

/** Round 125 (Marc: his T65 chosen for the country loaf dropped its 15 % rye): the first flour a baker names replaces the
 *  style blend's white flour; the rye or semolina beside it stays until they change it. */
function withStyleSecond<T extends FlourBlend>(b: T, styleKey: string | null | undefined, chosen: boolean): T {
  const own = styleKey ? STYLE_DEFAULT_BLENDS[styleKey] : undefined;
  return chosen || !own?.flour2 || own.flour1 !== 'bread' || b.flour1 === own.flour2 || b.flour1 === 'rye' || b.flour1 === 'wholemeal' ? singleFlour(b) : { ...singleFlour(b), flour2: own.flour2, ratio1: own.ratio1 };
}

export default function FlourPicker({ blend, onBlendChange, bakeType = 'pizza', mode = 'custom', styleKey, onManualEntryChange, recent = [], chosen = false, initialView = null, onViewChange, planColdH = null, planColdHWith, planPreferment = null, recipeHydration = null, onFridgeTime, fridgeTimeH, restore = null, onRestoreChange, storage = null }: FlourPickerProps & {
  /** Round 47 (5): the page the baker was on (their flours, the catalogue, the blend), so Resume returns there. */
  initialView?: 'list' | 'catalogue' | 'blend' | null; onViewChange?: (view: 'list' | 'catalogue' | 'blend' | null) => void }) {
  // Accordion
  const [openSection, setOpenSection] = useState<'search' | 'blend' | null>('search');

  // Scan state
  const [unmatchedScan, setUnmatchedScan] = useState<string | null>(null);

  // "I know my type or W value" collapsible in Section 2
  const [manualQW, setManualQW] = useState<number | null>(null);
  // Raw text of the W field — the controlled input previously only accepted
  // already-valid values (100-450), so typing '2' of '280' was rejected
  // char-by-char and the field appeared dead.
  const [manualQWText, setManualQWText] = useState('');
  const [manualType, setManualType] = useState<FlourKey>(blend.flour1 ?? 'pizza00');
  const [manualName, setManualName] = useState('');
  const [manualProtein, setManualProtein] = useState('');
  // A scan that matched no catalogue flour hands its reading to the form (round 23, item 5): the protein as read
  // (in the box), and its W, typed in the box when it was on the bag, else kept as the estimate.
  const [scanEstimateW, setScanEstimateW] = useState<number | null>(null);
  const fromScan = (result: { w: number; protein: number; wOnBag?: boolean }) => {
    setManualProtein(Number.isFinite(result.protein) ? (isFr ? String(result.protein).replace('.', ',') : String(result.protein)) : '');
    setManualQWText(result.wOnBag ? String(Math.round(result.w)) : '');
    setScanEstimateW(result.wOnBag ? null : result.w);
  };
  const savedManual = (blend as ManualFlourBlend).manualFlour1;
  function openManualFlour() {
    setManualType(blend.flour1 ?? 'pizza00');
    setManualName(savedManual ? blend.brandProduct ?? '' : '');
    setManualProtein(savedManual?.protein === undefined ? '' : String(savedManual.protein));
    setManualQWText(savedManual && blend.w1Source === 'manual' ? String(blend.w1 ?? '') : '');
    setRoad('type');
  }

  // Search section filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string | null>(null);
  const [filterOrigin, setFilterOrigin] = useState<string | null>(null);
  const [filterManufacturer, setFilterManufacturer] = useState<string | null>(null);
  // Rendering-only: fold the three filter chips behind a funnel toggle.

  // APAC + Europe sub-filter + blend state
  const [apacCountry, setApacCountry] = useState<string | null>(null);
  const [europeCountry, setEuropeCountry] = useState<string | null>(null);
  const [americasCountry, setAmericasCountry] = useState<string | null>(null);
  const [blendApacCountry, setBlendApacCountry] = useState<string | null>(null);
  const [blendEuropeCountry, setBlendEuropeCountry] = useState<string | null>(null);
  const [blendAmericasCountry, setBlendAmericasCountry] = useState<string | null>(null);
  const [blendSearchQuery, setBlendSearchQuery] = useState('');
  // Open while no flour is chosen; the hero card's Change reopens it.
  // Derived, not captured. The initial value used to be read once at mount —
  // but this component mounts before a saved session has restored, so
  // brandProduct was still undefined and the picker latched open forever. That
  // is why "Change" appeared to do nothing: it set true on something already
  // true. null means "follow the choice"; true/false is an explicit override.
  // Which road the baker opened. Only one at a time: the page holds the card,
  // the shortlist and one row of entries, and whatever is opened appears under
  // it. Everything else stays shut.
  const [road, setRoad] = useState<'scan' | 'search' | 'type' | 'w' | null>(null);
  const flourRoadRef = useRef<HTMLDivElement>(null);
  const flourSearchRef = useRef<HTMLDivElement>(null);
  const previousRoadRef = useRef<typeof road>(null);
  useEffect(() => {
    const previous = previousRoadRef.current;
    previousRoadRef.current = road;
    if (road === 'scan' || road === 'type') {
      flourRoadRef.current?.focus({preventScroll: true});
      flourRoadRef.current?.scrollIntoView({block: 'nearest', behavior: 'instant'});
    } else if (previous === 'scan' || previous === 'type') {
      flourSearchRef.current?.querySelector<HTMLElement>('input, button')?.focus({preventScroll: true});
    }
  }, [road]);
  const [pickerOverride, setPickerOverride] = useState<boolean | null>(null);
  const pickerOpen = pickerOverride ?? !blend.brandProduct;
  const setPickerOpen = (v: boolean) => { setPickerOverride(v ? true : null); setView(v ? 'catalogue' : 'list'); };
  // Round 46 (A): one page at a time: the baker's flours (list), another flour (catalogue), or the blend (blend).
  const [view, setView] = useState<'list' | 'catalogue' | 'blend' | null>(initialView);
  useEffect(() => { onViewChange?.(view); }, [view]); // eslint-disable-line react-hooks/exhaustive-deps
  const listAvailable = recent.length > 0 || (chosen && !!blend.flour1) || !!blend.brandProduct;
  // Round 51 (2, owner): one flour page. The baker's flours on top, then "Or choose another" with the search; the
  // separate catalogue page is gone ('catalogue', saved by an earlier build, opens this page). The blend editor stays.
  const shownView: 'list' | 'blend' = view === 'blend' ? 'blend' : 'list';
  const [blendFilterType, setBlendFilterType] = useState<string | null>(null);
  const [blendFilterOrigin, setBlendFilterOrigin] = useState<string | null>(null);
  const [blendFilterBrand, setBlendFilterBrand] = useState<string | null>(null);
  const [blendSelectedF2, setBlendSelectedF2] = useState<FlourEntry | null>(() => entryForSecond(blend));
  const [blendRatio, setBlendRatio] = useState(() => blend.ratio1 < 100 ? blend.ratio1 : 85);
  // Third flour: which slot the blend search assigns to, the picked entry,
  // and flour2's share (flour3 takes the remainder).
  const [blendSlot, setBlendSlot] = useState<1 | 2 | 3>(2);
  const [blendSelectedF3, setBlendSelectedF3] = useState<FlourEntry | null>(() => entryForThird(blend));
  const [blendRatio2, setBlendRatio2] = useState(() => blend.ratio2 ?? 10);
  const [blendShowFullSearch, setBlendShowFullSearch] = useState(false);
  // Same mechanic as the base flour: one road open at a time, chosen from a row
  // under one sentence. The blend used to stack the search, its filters, a type
  // list and a W field all at once — which is exactly what the base stopped
  // doing, and why the two still looked like different products.
  const [blendRoad, setBlendRoad] = useState<'scan' | 'search' | 'type' | 'w' | null>(null);
  useEffect(() => {
    onManualEntryChange?.(road === 'type' || blendRoad === 'type');
    return () => onManualEntryChange?.(false);
  }, [road, blendRoad, onManualEntryChange]);

  const locale = useLocale();
  const isFr = locale === 'fr';

  const dropdownRef = useRef<HTMLDivElement>(null);
  const selectionRef=useRef<HTMLDivElement>(null);
  const chosenEntry=savedManual ? undefined : FLOUR_DB.find(f=>`${f.brand} ${f.name}`===blend.brandProduct);
  const blendRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (openSection === 'blend' && blendRef.current) {
      const rect = blendRef.current.getBoundingClientRect();
      // Visible height, not innerHeight — with the search keyboard open the
      // visual viewport is much shorter and the dropdown stayed off-screen.
      const _visibleH = window.visualViewport?.height ?? window.innerHeight;
      if (rect.bottom > _visibleH) {
        setTimeout(() => blendRef.current?.scrollIntoView({ behavior: 'instant', block: 'nearest' }), 150);
      }
    }
  }, [openSection]);


  // Assign a picked blend flour to whichever slot the search was opened for.
  // Stores the flour's true W per slot (w2/w3) — computeBlendProfile does the
  // single authoritative blend, fixing the old double-blend of wOverride.
  // `source` says how the W of this addition is known — the caller knows which
  // road it came from, and the blend needs it to decide whether its own W can
  // be printed without a tilde.
  // FLOUR_DB.type is a MILLING designation — '00', 'T65', 'high_gluten' — and
  // FlourKey is a behaviour tile — 'pizza00', 'strong00', 'manitoba'. Twelve of
  // the database's sixteen type values are not FlourKeys at all, so casting one
  // to the other put a key like '00' into blend.flour2 and every later
  // FLOUR_DATA lookup came back undefined. That is the crash on selecting a
  // second flour from the search list.
  //
  // The single-flour path never hit it because selectDBEntry derives its tile
  // from W. Same rule here, with a direct pass for the four designations that
  // happen to be behaviour tiles too.
  function dbTypeToFlourKey(f: FlourEntry): FlourKey {
    const direct: Record<string, FlourKey> = {
      bread: 'bread', rye: 'rye', semolina: 'semolina', wholemeal: 'wholemeal',
      all_purpose: 'allpurpose',
    };
    const hit = direct[f.type];
    if (hit) return hit;
    return flourBehaviour(f);
  }

  // A road is a way of finding a flour, not a view onto the last one's
  // results. Leaving the query and filters behind meant opening Type and
  // still reading a list narrowed by a search you had moved on from.
  function chooseRoad(k: 'scan' | 'search' | 'type' | 'w') {
    setRoad(cur => (cur === k ? null : k));
    setSearchQuery('');
    setFilterType(null);
    setFilterOrigin(null);
    setFilterManufacturer(null);
  }

  function chooseBlendRoad(k: 'scan' | 'search' | 'type' | 'w') {
    setBlendRoad(cur => (cur === k ? null : k));
    setSearchQuery('');
    setFilterType(null);
    setFilterOrigin(null);
    setFilterManufacturer(null);
  }

  function assignBlendFlour(entry: FlourEntry, key: FlourKey, label: string, r1ForSlot2 = 85, source?: WSource) {
    setUnmatchedScan(null);
    // Round 86 (B): making a new blend commits: the kept selection goes.
    if (blendSlot !== 1) onRestoreChange?.(null);
    // Same rule for additions: default to what the database says it knows.
    source = source ?? catalogueWSource(entry);
    const manualMetadata = entry.id.startsWith('manual-') ? {type:key, ...(entry.protein == null ? {} : {protein:entry.protein,proteinSource:'manual' as const})} : undefined;
    if (blendSlot === 1) {
      // Round 55 (owner): flour 1 changes like the others; the shares stay.
      const m1 = entry.id.startsWith('manual-') ? {type:key, ...(entry.protein == null ? {} : {protein:entry.protein,proteinSource:'manual' as const})} : undefined;
      onBlendChange({ ...blend, flour1: key, w1: flourEngineW(entry), wOverride: flourEngineW(entry), w1Source: source, brandKey: undefined, brandProduct: label, ...{manualFlour1:m1} });
    } else if (blendSlot === 3) {
      setBlendSelectedF3(entry);
      const r1 = blend.flour3 ? blendRatio : Math.min(blendRatio, 80);
      const r2 = blend.flour3 ? (blend.ratio2 ?? blendRatio2) : Math.min(blendRatio2, 100 - r1 - 5);
      setBlendRatio(r1); setBlendRatio2(r2);
      onBlendChange({ ...blend, flour3: key, ratio1: r1, ratio2: r2, w3: flourEngineW(entry), w3Source: source, customFlour3Name: label, ...{manualFlour3:manualMetadata} });
    } else {
      setBlendSelectedF2(entry);
      onBlendChange({ ...blend, flour2: key, ratio1: r1ForSlot2, w2: flourEngineW(entry), w2Source: source, customFlour2Name: label, ...{manualFlour2:manualMetadata} });
    }
    setBlendShowFullSearch(false); setBlendSearchQuery(''); setBlendRoad(null);
  }

  // Round 86 (B): a replacement keeps what it replaced, once: comparing bag A then bag B still restores the ORIGINAL
  // selection (only a deliberate one: a suggested default is not kept). A change that keeps the same flours (an exact W
  // typed for the selected bag) is an edit, not a replacement. Landing back on the kept selection drops the row.
  const [tapped, setTapped] = useState(false);
  // When the page opened: a bake before it has happened ("Last time"); one after is still to come.
  const [now] = useState(() => Date.now());
  function replaceWith(next: FlourBlend) {
    const kept = keptSelection(blend, next, restore, chosen || !!blend.brandProduct);
    if (kept !== restore) onRestoreChange?.(kept);
    setTapped(true);
    onBlendChange(next);
  }
  function restoreSelection() {
    if (!restore) return;
    const next = JSON.parse(JSON.stringify(restore)) as FlourBlend;
    setBlendSelectedF2(entryForSecond(next)); setBlendSelectedF3(entryForThird(next)); setBlendSlot(2);
    setBlendRatio(next.flour2 && next.ratio1 < 100 ? next.ratio1 : 85); setBlendRatio2(next.ratio2 ?? 10);
    setScanCandidate(null); setUnmatchedScan(null); setRoad(null);
    onRestoreChange?.(null); setTapped(true);
    onBlendChange(next);
  }
  // Round 86 (B): a scan whose reading is not confident shows its candidate before anything is replaced.
  const [scanCandidate, setScanCandidate] = useState<FlourEntry | null>(null);

  function blendOfEntry(f: FlourEntry, statedW?: number): FlourBlend {
    const autoTile: FlourKey = flourBehaviour(f);
    return withStyleSecond({
      ...blend,
      flour1: autoTile,
      flour2: blend.flour2,
      ratio1: blend.ratio1,
      wOverride: statedW ?? flourEngineW(f),
      w1: statedW ?? flourEngineW(f),
      // Most entries carry an estimated W; only a W the mill (or a named specialist) publishes is
      // 'exact' (Round 57: publishedW, a range's middle), so an estimate never prints without its
      // tilde nor sets the tolerance. Round 52: a W the baker typed in Details is theirs ('manual').
      w1Source: statedW ? 'manual' : catalogueWSource(f),
      brandKey: undefined,
      brandProduct: `${f.brand} ${f.name}`,
      ...{manualFlour1: undefined},
    }, styleKey, chosen);
  }
  function selectDBEntry(f: FlourEntry, statedW?: number) {
    setUnmatchedScan(null); setRoad(null); setScanCandidate(null);
    replaceWith(blendOfEntry(f, statedW));
    setBlendSelectedF2(null); setBlendSelectedF3(null); setBlendSlot(2);
    setPickerOpen(false);
    if (typeof window !== 'undefined') window.scrollTo({top:0,behavior:'instant'});
    // Keep the selected card stable; animated scrolling can move the next tap target.
  }

  // ── Dynamic filter options ──
  const baseFiltered = (excl: ('type' | 'origin' | 'manufacturer')[]) =>
    FLOUR_DB
      .filter(f => !searchQuery || `${f.brand} ${f.name}`.toLowerCase().includes(searchQuery.toLowerCase()))
      .filter(f => excl.includes('type') || !filterType ? true : f.type === filterType)
      .filter(f => {
        if (excl.includes('origin') || !filterOrigin) return true;
        const groupCountries = ORIGIN_GROUPS[filterOrigin] ?? [];
        if (filterOrigin === 'Asia-Pacific' && apacCountry) return f.country === apacCountry;
        if (filterOrigin === 'Europe' && europeCountry) return f.country === europeCountry;
        if (filterOrigin === 'Americas' && americasCountry) return f.country === americasCountry;
        return groupCountries.includes(f.country);
      })
      .filter(f => excl.includes('manufacturer') || !filterManufacturer ? true : f.brand === filterManufacturer);

  const typeOptions = [...new Set(baseFiltered(['type']).map(f => f.type))].sort();
  const originOptions = Object.keys(ORIGIN_GROUPS).filter(g =>
    baseFiltered(['origin']).some(f => ORIGIN_GROUPS[g].includes(f.country))
  );
  const mfgOptions = [...new Set(baseFiltered(['manufacturer']).map(f => f.brand))].sort();

  const results = baseFiltered([])
    .sort((a, b) => a.brand.localeCompare(b.brand) || a.name.localeCompare(b.name));

  // ── Blend brand options (filtered dynamically) ──
  const blendFilteredForBrands = FLOUR_DB
    .filter(f => !blendSearchQuery || `${f.brand} ${f.name}`.toLowerCase().includes(blendSearchQuery.toLowerCase()))
    .filter(f => !blendFilterType || f.type === blendFilterType)
    .filter(f => {
      if (!blendFilterOrigin) return true;
      const groupCountries = ORIGIN_GROUPS[blendFilterOrigin] ?? [];
      if (blendFilterOrigin === 'Asia-Pacific' && blendApacCountry) return f.country === blendApacCountry;
      if (blendFilterOrigin === 'Europe' && blendEuropeCountry) return f.country === blendEuropeCountry;
      if (blendFilterOrigin === 'Americas' && blendAmericasCountry) return f.country === blendAmericasCountry;
      return groupCountries.includes(f.country);
    });
  const blendBrandOptions = [...new Set(blendFilteredForBrands.map(f => f.brand))].sort();

  // ── Section header factory ──
  const sectionHeader = (label: string, key: 'search' | 'blend') => (
    <div
      onClick={() => setOpenSection(openSection === key ? null : key)}
      style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '12px 0', cursor: 'pointer',
        borderBottom: openSection === key ? 'none' : '1px solid #E8E0D5',
        fontFamily: 'var(--font-ui)', fontSize: '14px', fontWeight: 500,
        color: '#2B2420',
      }}
    >
      <span>{label}</span>
      <span style={{ fontSize: '12px', color: 'var(--smoke)' }}><Chevron up={openSection === key}/></span>
    </div>
  );

  const blendOptions = blendSuggestions(styleKey ?? '', blend).filter(option => {
    const entry = FLOUR_DB.find(f => f.id === option.id);
    const name = entry ? `${entry.brand} ${entry.name}`.trim() : '';
    return entry && name !== blend.brandProduct && name !== blend.customFlour2Name && name !== blend.customFlour3Name;
  });
  const additionRatio = (id: string) => blend.flour2 ? blend.ratio1 : 100 - (blendOptions.find(option => option.id === id)?.percent ?? 15);

  // ── Round 46 (A): the baker's flours ──────────────────────────────
  // Round 55 (owner): Remove on a blend row. Flour 1 or 2 removed with no third flour leaves the other alone (one flour,
  // back to the baker's flours); flour 2 with a third: the third becomes flour 2; flour 3: the blend of two.
  function removeBlendFlour(slot: 1 | 2 | 3) {
    const b = blend as ManualFlourBlend;
    if (slot === 3) { setBlendSelectedF3(null); onBlendChange({ ...blend, flour3: null, ratio2: undefined, w3: undefined, w3Source: undefined, customFlour3Name: undefined, ...{manualFlour3: undefined} }); return; }
    if (slot === 2 && blend.flour3 && blendSelectedF3) {
      const r1 = blend.ratio1;
      setBlendSelectedF2(blendSelectedF3); setBlendSelectedF3(null);
      onBlendChange({ ...blend, flour2: blend.flour3, ratio1: r1, w2: blend.w3, w2Source: blend.w3Source, customFlour2Name: blend.customFlour3Name,
        flour3: null, ratio2: undefined, w3: undefined, w3Source: undefined, customFlour3Name: undefined, ...{manualFlour2: b.manualFlour3, manualFlour3: undefined} });
      return;
    }
    const keep = slot === 1
      ? { ...blend, flour1: blend.flour2!, w1: blend.w2, wOverride: blend.w2, w1Source: blend.w2Source, brandKey: undefined, brandProduct: blend.customFlour2Name, ...{manualFlour1: b.manualFlour2} }
      : blend;
    setBlendSelectedF2(null); setBlendSelectedF3(null); setBlendSlot(2);
    onBlendChange(singleFlour(keep as ManualFlourBlend));
    setView('list');
  }
  function openBlendPage() {
    setBlendSelectedF2(entryForSecond(blend)); setBlendSelectedF3(entryForThird(blend));
    setBlendRatio(blend.flour2 && blend.ratio1 < 100 ? blend.ratio1 : 85); setBlendRatio2(blend.ratio2 ?? 10);
    setBlendSlot(2); setBlendShowFullSearch(false); setBlendRoad(null); setRoad(null);
    setOpenSection('blend'); setView('blend');
    window.scrollTo({top:0,behavior:'instant'});
  }
  function pickRecent(r: RecentFlour) {
    const next = JSON.parse(JSON.stringify(r.blend)) as FlourBlend;
    setBlendSelectedF2(entryForSecond(next)); setBlendSelectedF3(entryForThird(next));
    setBlendRatio(next.flour2 && next.ratio1 < 100 ? next.ratio1 : 85); setBlendRatio2(next.ratio2 ?? 10);
    replaceWith(next);
  }
  const currentKey = chosen || blend.brandProduct ? flourKey(blend) : null;
  const inRecent = !!currentKey && recent.some(r => r.key === currentKey);
  function flourDetail(b: FlourBlend): string | null {
    if (b.flour2) {
      const w = computeBlendW(b);
      return w ? `${isFr ? 'mélange' : 'blend'} · W${'\u00a0'}${blendWIsApproximate(b) ? '~' : ''}${w}` : (isFr ? 'mélange' : 'blend');
    }
    const entry = (b as ManualFlourBlend).manualFlour1 ? undefined : FLOUR_DB.find(f => `${f.brand} ${f.name}` === b.brandProduct);
    if (entry) return flourNumbers(entry, isFr);
    const w = b.w1 ?? b.wOverride;
    const bits: string[] = [];
    if (w != null) bits.push(`W${'\u00a0'}${b.w1Source === 'typical' || !b.w1Source ? '~' : ''}${w}`);
    if (b.w1Source) bits.push(b.w1Source === 'typical' && b.flour1 && w != null && w !== FLOUR_DATA[b.flour1]?.w
      ? (isFr ? 'estimée d’après la photo' : 'estimated from the photo') : W_SOURCE_LABEL(locale)[b.w1Source]);
    const p = (b as ManualFlourBlend).manualFlour1?.protein;
    if (p !== undefined) bits.push(`${isFr ? 'protéines' : 'protein'} ${formatPercent(p, isFr ? 'fr' : 'en')}`);
    return bits.length ? bits.join(' · ') : null;
  }
  // Round 88 (coordinator): « Dernière fois », so the label stays one line (« La dernière fois · sam. 12 déc. » wrapped).
  // Round 89 (owner): a bake still to come gives no label at all.
  function historyOf(r: RecentFlour): string | null {
    return r.last <= now ? `${isFr ? 'Dernière fois' : 'Last time'} · ${flourDay(r.last, locale)}` : null;
  }
  // Round 90 (1): the baker's own flours as rows of the list. A plain catalogue product (no W of the baker's own, not typed
  // by hand) is that product's row (`entryId`); a blend, a hand-typed flour or a product with the baker's W is its own row.
  // The selection on screen joins them when it is not a plain product, so a search finds it too, marked Selected.
  function savedRows(): SavedFlourRow[] {
    const pct = (v: number) => formatPercent(v, isFr ? 'fr' : 'en');
    const row = (b: FlourBlend, key: string, history: string[] | null, selected: boolean, onPick: () => void): SavedFlourRow => {
      const m = b as ManualFlourBlend;
      const parts = blendParts(b, locale);
      const names = [b.brandProduct, b.customFlour2Name, b.customFlour3Name];
      const manual = [m.manualFlour1, m.manualFlour2, m.manualFlour3];
      const entries = names.map((n, i) => !manual[i] && n ? FLOUR_DB.find(f => `${f.brand} ${f.name}` === n) : undefined).filter((f): f is FlourEntry => !!f);
      const ownW = b.w1Source === 'manual' || b.w1Source === 'photo';
      const entryId = !b.flour2 && !m.manualFlour1 && !ownW && entries.length === 1 ? entries[0].id : undefined;
      const name = parts.length > 1 ? parts.map(p => `${p.name} ${pct(p.pct)}`).join(' + ') : parts[0]?.name ?? '';
      return { key, name, sub: flourDetail(b), history, entryId, entries, searchText: parts.map(p => p.name).join(' '), selected, onPick };
    };
    // The row's history steps down to the date alone where the weekday does not fit (a 320 px row in French).
    const rows = recent.map(r => row(r.blend, r.key, r.last <= now ? [historyOf(r)!, `${isFr ? 'Dernière fois' : 'Last time'} · ${flourDate(r.last, locale)}`] : null, r.key === currentKey, () => pickRecent(r)));
    if (currentKey && !inRecent && (blend.flour2 || (blend as ManualFlourBlend).manualFlour1))
      rows.unshift(row(blend, 'current', null, true, () => {}));
    return rows;
  }
  function renderList() {
    // Round 86 (B): "Selected" after a tap; "Last time" only for a bake that has happened; the selected bag shows its photo
    // and Details; the replaced selection waits under it. Round 89 (owner): a bake still to come gives no label at all.
    const selectedTag = isFr ? 'Sélectionnée' : 'Selected';
    const cards: { key: string; blend: FlourBlend; tag: string | null; sub: string | null; selected: boolean; recent?: RecentFlour }[] = [];
    if (currentKey && !inRecent && (chosen || blend.brandProduct)) cards.push({ key: 'current', blend, tag: selectedTag, sub: flourDetail(blend), selected: true });
    // Round 90 (1): only the selected bag is a card here; the baker's other flours are rows of the list below
    // (`savedRows`), so a search always finds them.
    recent.forEach(r => {
      if (r.key !== currentKey) return;
      // Round 88 (owner): the selected bag keeps ONE label, wherever it sits: "Selected" when tapped, else its history.
      cards.push({ key: r.key, blend: r.blend, recent: r, selected: true, tag: tapped ? selectedTag : historyOf(r), sub: flourDetail(blend) });
    });
    const restoreShown = restore && !sameBlend(restore, blend) ? restore : null;
    if (!cards.length) return null;
    const listLabel = recent.length && styleKey ? recentFloursTitle(styleKey, locale) : (isFr ? 'Votre farine' : 'Your flour');
    // Round 88 (owner): no style heading above the bags ("Your contemporary Neapolitan flours"); it stays their group's name.
    return <section data-flour-list aria-label={listLabel}>
      <div role="radiogroup" aria-label={listLabel} style={{display:'grid',gridTemplateColumns:'minmax(0,1fr)',gap:10}}>
        {cards.map(card => <div key={card.key} style={{minWidth:0}}><FlourCard blend={card.blend} locale={locale} tag={card.tag} sub={card.sub} selected={card.selected}
          onPick={() => card.recent ? pickRecent(card.recent) : undefined}
          entry={card.selected && !card.blend.flour2 ? chosenEntry : undefined}
          onChooseW={card.selected && chosenEntry ? (w => selectDBEntry(chosenEntry, w)) : undefined}
          recipeHydration={recipeHydration}
          onChangeBlend={card.selected && !!blend.brandProduct ? openBlendPage : undefined} />
          {card.selected && storage}
          {card.selected && restoreShown && <button type="button" data-flour-restore onClick={restoreSelection}
            style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', minHeight: 44, margin: '4px 0 0', padding: '8px 2px', border: 0, borderBottom: '1px solid var(--border)', background: 'transparent', color: 'var(--terra)', fontSize: 15, fontWeight: 600, textAlign: 'left', cursor: 'pointer', fontFamily: 'var(--font-ui)' }}>
            <FitLine as="span" style={{ flex: 1, minWidth: 0 }} spoken={restoreLabels(restoreShown, locale)[0]} variants={restoreLabels(restoreShown, locale)} />
            <span aria-hidden className="bh-row-chevron" /></button>}
        </div>)}
      </div>
      {strengthNote()}
    </section>;
  }
  // Round 58 (4, FB gap 2: "Manitoba Oro gave the Pizzeria recipe"): a chosen pizza flour much stronger or weaker than
  // the style's usual 00 says so in one line, with the rise it is made for; a strong one offers the 48 h fridge time
  // where Fine-tune offers it. Stated W only (published, typed or read off the bag); never for a blend.
  function strengthNote() {
    if (blend.flour2 || !(chosen || blend.brandProduct)) return null;
    const stated = wIsStatedSource(blend.w1Source), w = blend.w1 ?? null;
    const kind = strengthVsStyle(w, stated, bakeType === 'pizza');
    if (!kind || w == null) return null;
    const entry = (blend as ManualFlourBlend).manualFlour1 ? undefined : FLOUR_DB.find(f => `${f.brand} ${f.name}` === blend.brandProduct);
    const name = blend.brandProduct ?? (isFr ? 'Cette farine' : 'This flour');
    const wText = entry?.wRange && blend.w1Source === 'exact' ? `W${'\u00a0'}${entry.wRange[0]}–${entry.wRange[1]}` : `W${'\u00a0'}${w}`;
    const offer = kind === 'strong' && onFridgeTime && fridgeTimeH !== LONG_COLD_H;
    return <p data-flour-strength={kind} style={{ margin: '10px 2px 0', fontSize: 14, lineHeight: 1.45, color: 'var(--ash)' }}>
      {kind === 'strong'
        ? (isFr ? `${name} (${wText}) est bien plus forte que la farine habituelle de ce style : elle est faite pour une longue pousse, ${LONG_COLD_H}${'\u00a0'}h ou plus au frigo.` : `${name} (${wText}) is much stronger than this style’s usual flour: it is made for a long rise, ${LONG_COLD_H} h or more in the fridge.`)
        : (isFr ? `${name} (${wText}) est bien plus faible que la farine habituelle de ce style : gardez une pousse courte, une nuit au frigo au plus.` : `${name} (${wText}) is much weaker than this style’s usual flour: keep the rise short, a night in the fridge at most.`)}
      {offer && <>{' '}<button type="button" data-flour-strength-fridge onClick={() => onFridgeTime!(LONG_COLD_H)} style={{ minHeight: 44, padding: '8px 0', border: 0, background: 'transparent', color: 'var(--terra)', fontSize: 14, fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer' }}>{isFr ? `Mettre ${LONG_COLD_H}${'\u00a0'}h au frigo` : `Use ${LONG_COLD_H} h in the fridge`}</button></>}
    </p>;
  }

  // Round 48 (10): the rise chips' choice outlives the catalogue: after a pick the list says what it did and keeps the
  // chips ("For a night in the fridge: Caputo Pizzeria fits."). The plan's own fridge time marks the band it fits.
  const [riseBandChosen, setRiseBandChosen] = useState<DurationChip | null>(null);
  // Round 48 (10): local flours first for a British or American reader (the catalogue led with Italian and French flours).
  const localIds = ((): string[] => {
    const us = usReader(), uk = ukReader();
    // Round 56: Canadian mills first for a Canadian reader.
    if (canadaReader()) return bakeType === 'bread' ? ['robin_hood_bread', 'rogers_bread', 'five_roses_ap'] : ['robin_hood_bread'];
    if (us) return bakeType === 'bread' ? ['ka_bread', 'bobs_artisan_bread', 'gold_medal_bread'] : ['ka_00', 'ka_bread', 'central_00'];
    if (uk) return bakeType === 'bread' ? ['marriages_strong', 'allinson_bread', 'waitrose_bread'] : [];
    return [];
  })();
  // Round 51 (2): "Your flour now: …" is gone (the ticked card says it, and the line named only a blend's first flour).
  // A first-timer who has picked nothing reads the style's default once, by its full name, above the search; a
  // style's starting blend says so in its own sentence (STARTING_BLEND_TEXT).
  const listShown = listAvailable && (chosen || !!blend.brandProduct);
  // Round 61 (item 19, Sam: Simple's New York recipe read "Strong bread flour" and Custom's flour page "Pizza flour 00"): the
  // default named here is the one the recipe and the shopping list name for the style.
  // Round 86 (B): the unnamed default this bake uses is said, "Suggested", with or without the baker's own flours above
  // (beside them the page used to name no flour at all).
  const defaultName = !chosen && !blend.brandProduct && !(styleKey && STARTING_BLEND_TEXT[styleKey])
    ? (styleKey ? recommendedFlourName(styleKey, locale, prefersBroiler()) : blendParts(blend, locale).map(p => p.name).join(' + ')) : '';
  // Round 86 (D): the search's heading says what a pick does here.
  const selectionShown = chosen || !!blend.brandProduct;
  const searchHeading = !selectionShown ? (isFr ? 'Choisir une farine' : 'Choose flour') : blend.flour2 ? (isFr ? 'Remplacer le mélange' : 'Replace blend') : (isFr ? 'Changer de farine' : 'Change flour');
  const blendSearchHeading = blendSlot === 3 && !blend.flour3 ? (isFr ? 'Ajouter une troisième farine' : 'Add a third flour')
    : blendSlot === 2 && !blend.flour2 ? (isFr ? 'Ajouter une deuxième farine' : 'Add a second flour')
    : (isFr ? 'Changer de farine' : 'Change flour');
  return (
    <div ref={selectionRef} data-flour-view={shownView}>
      {styleKey && STARTING_BLEND_TEXT[styleKey] && <p style={{fontSize:14,lineHeight:1.5,marginBottom:12}}>{STARTING_BLEND_TEXT[styleKey][isFr?'fr':'en']}</p>}
      {unmatchedScan && <p role="status">{isFr ? `« ${unmatchedScan} » : aucun produit exact retrouvé. Choisissez le type correspondant au sachet, ou recherchez une autre farine. Votre sélection actuelle reste inchangée.` : `“${unmatchedScan}”: no exact product found. Choose the type shown on the bag, or search for another flour. Your current selection is unchanged.`}</p>}

      {archivedBlendSelections(blend).length > 0 && <p role="alert" style={{ padding: 12, border: '1px solid var(--border)', borderRadius: 12 }}>{isFr ? 'Une farine enregistrée est archivée. Remplacez-la explicitement ; vos anciennes valeurs restent conservées en attendant.' : 'A saved flour is archived. Choose its replacement explicitly; your previous values are retained until then.'} {archivedBlendSelections(blend).join(' · ')}</p>}
      {/* Round 51 (2): one page. (a) the baker's flours, the ticked one first; (b) "Or choose another" with the search,
          the rise chips and a few suggestions. A scan or a flour typed by hand opens in place of both. */}
      {shownView === 'list' && <>
        <div hidden={road === 'scan' || road === 'type'}>{renderList()}</div>
        {/* Round 86 (B): a low-confidence scan shows its candidate; nothing is replaced until the baker taps it. */}
        {scanCandidate && <section data-scan-candidate aria-labelledby="bh-scan-candidate" style={{margin:'0 0 16px',padding:'10px 12px 4px',border:'1px solid var(--border)',borderRadius:12}}>
          <h3 id="bh-scan-candidate" style={{...PAGE_TITLE,margin:'0 0 2px'}}>{isFr ? 'Est-ce votre farine ?'.replace(' ?', '\u202f?') : 'Is this your flour?'}</h3>
          <p style={{margin:'0 0 4px',fontSize:14,color:'var(--ash)'}}>{isFr ? 'La photo n’était pas assez nette pour en être sûr.' : 'The photo was not clear enough to be sure.'}</p>
          <FlourProductButton entry={scanCandidate} onChoose={() => selectDBEntry(scanCandidate)} onChooseW={w => selectDBEntry(scanCandidate, w)} recipeHydration={recipeHydration} />
          <button type="button" data-scan-candidate-no onClick={() => setScanCandidate(null)} style={{minHeight:44,padding:'8px 0',border:0,background:'transparent',color:'var(--terra)',fontSize:15,cursor:'pointer'}}>{isFr ? 'Ce n’est pas la mienne' : 'Not this one'}</button>
        </section>}
        <section ref={flourSearchRef} data-flour-search aria-labelledby="bh-flour-search-title" hidden={road === 'scan' || road === 'type'} style={{marginTop: listShown ? 20 : 0}}>
        {defaultName && <p data-flour-default style={{fontSize:15,margin:'0 0 14px',color:'var(--ash)'}}><span data-flour-tag style={{display:'inline-block',whiteSpace:'nowrap',fontSize:13,fontWeight:600,color:'var(--terra)',background:'var(--cream)',borderRadius:20,padding:'3px 10px',marginRight:8}}>{isFr ? 'Suggérée' : 'Suggested'}</span><strong style={{color:'var(--char)'}}>{defaultName}</strong></p>}
        <FlourCatalogueBrowser heading={searchHeading} hasSelection={selectionShown} selectedId={blend.flour2 ? undefined : chosenEntry?.id} saved={savedRows()} riseChips band={riseBandChosen} onBandChange={setRiseBandChosen} planPreferment={planPreferment} planColdH={planColdH} planColdHWith={planColdHWith ? f => planColdHWith(blendOfEntry(f)) : undefined} recipeHydration={recipeHydration} styleKey={styleKey ?? undefined} onChoose={f=>selectDBEntry(f)} onChooseW={(f,w)=>selectDBEntry(f,w)} recommendedIds={[...localIds, ...(bakeType === 'bread' ? (BREAD_FAV_BY_STYLE[styleKey ?? ''] ?? BREAD_FAV_BY_STYLE.pain_campagne) : (PIZZA_FAV_BY_STYLE[styleKey ?? ''] ?? CROWD_FAV_IDS))].filter((id, i, all) => all.indexOf(id) === i)} onGeneric={openManualFlour} onScan={()=>setRoad(road==='scan'?null:'scan')}/>
        </section>
        {(road === 'scan' || road === 'type') && <div ref={flourRoadRef} tabIndex={-1} aria-label={road === 'scan' ? (isFr ? 'Scanner une farine' : 'Scan a flour') : (isFr ? 'Choisir un type de farine' : 'Choose a flour type')}>
          {road === 'type' && <button type="button" onClick={()=>{setRoad(null);setUnmatchedScan(null);}} style={{minHeight:44,padding:'8px 0',border:0,background:'transparent',fontSize:16,color:'var(--terra)',cursor:'pointer'}}>{isFr ? '← Retour à la recherche de farine' : '← Back to flour search'}</button>}
        {road==='scan'&&<FlourScan onResult={result=>{const match=matchScannedFlour(result.name);if(match&&result.confidence==='low'){setScanCandidate(match);setRoad(null);}else if(match){selectDBEntry(match);}else{setUnmatchedScan(result.name);setManualName(result.name);setManualType(blend.flour1 ?? 'pizza00');fromScan(result);setRoad('type');}}} onCancel={()=>{setRoad(null);setUnmatchedScan(null);}}/>}
        {road==='type'&&<section className="manual-flour-form" aria-label={isFr?'Saisir une farine':'Enter your flour'}>
          <h3>{isFr?'Votre farine':'Your flour'}</h3>
          <label style={{display:'block',marginBottom:16}}>{isFr?'Type de farine':'Flour type'}
            <select aria-label={locale==='fr'?'Type de farine':'Flour type'} value={manualType} onChange={e=>setManualType(e.target.value as FlourKey)} className="manual-flour-input">
              {(Object.keys(FLOUR_DATA) as FlourKey[]).map(type=><option key={type} value={type}>{isFr?FLOUR_DATA[type].nameFr:FLOUR_DATA[type].name}</option>)}
            </select>
          </label>
          <label style={{display:'block',marginBottom:16}}>{isFr?'Nom du produit · facultatif':'Product name · optional'}
            <input type="text" placeholder={isFr?'Ex. Farine T65 du moulin':'e.g. Local mill bread flour'} value={manualName} onChange={e=>setManualName(e.target.value)} className="manual-flour-input"/>
          </label>
          <details open={unmatchedScan?true:undefined}><summary className="bh-chevron" style={{minHeight:44,padding:'10px 0',cursor:'pointer'}}>{isFr?'Ajouter les valeurs du sachet · facultatif':'Add values from the bag · optional'}</summary>
            <label style={{display:'block',marginBottom:16}}>{isFr?'Force W':'Strength W'}
              <input type="number" inputMode="numeric" placeholder={unmatchedScan&&scanEstimateW?(isFr?`≈ ${Math.round(scanEstimateW)} (estimé)`:`≈ ${Math.round(scanEstimateW)} (estimated)`):'Ex. 280'} min={1} max={500} value={manualQWText} onChange={e=>setManualQWText(e.target.value)} className="manual-flour-input"/>
            </label>
            <label style={{display:'block',marginBottom:16}}>{isFr?'Protéines':'Protein'}
              <UnitInput decimal suffix={isFr?'\u202f%':'%'} width="100%" label={isFr?'Protéines, %':'Protein, %'} placeholder={isFr?'Ex. 12,5':'e.g. 12.5'} value={manualProtein} onChange={e=>setManualProtein(e.target.value)}/>
            </label>
            <p style={{fontSize:14,color:'var(--smoke)'}}>{isFr?'Protéines : information du sachet, non utilisée pour calculer W.':'Protein is recorded from the bag; it is not used to calculate W.'}</p>
          </details>
          <p data-flour-w-note style={{fontSize:14}}>{isFr?'Le W règle la durée de fermentation, jamais l’hydratation.':'W sets the fermentation time, never the hydration.'}</p>
          <button type="button" disabled={!manualFlourSelection(blend,manualType,manualName,manualQWText,manualProtein,locale,unmatchedScan?scanEstimateW:null)} onClick={()=>{
            const selection=manualFlourSelection(blend,manualType,manualName,manualQWText,manualProtein,locale,unmatchedScan?scanEstimateW:null);
            if(!selection)return;
            replaceWith(withStyleSecond(selection, styleKey, chosen));setBlendSelectedF2(null);setBlendSelectedF3(null);setRoad(null);setUnmatchedScan(null);setPickerOpen(false);
            requestAnimationFrame(()=>selectionRef.current?.scrollIntoView({block:'nearest',behavior:'smooth'}));
          }} className="manual-flour-submit">{isFr?'Utiliser cette farine':'Use this flour'}</button>
        </section>}
        </div>}
      </>}

      {/* ── Blend (custom mode only) ────────────────── */}
      {shownView === 'blend' && blend.brandProduct && (
        // No overflow:hidden on this card. It was clipping the filter menus
        // inside it: the Type/Origin/Brand dropdowns for the SECOND flour
        // opened into a hidden overflow and could not be used at all, while
        // the first flour's identical menus worked because its container never
        // clipped. Nothing inside paints to these corners, so the clip bought
        // nothing and cost the whole control.
        <div ref={blendRef} data-blend-page>
          <button type="button" data-flour-back onClick={()=>{setView('list');setBlendShowFullSearch(false);setBlendRoad(null);window.scrollTo({top:0,behavior:'instant'});}} style={QUIET_BACK}>{isFr?'‹ Vos farines':'‹ Your flours'}</button>
          <h3 data-flour-page-title style={PAGE_TITLE}>{isFr?'Faire un mélange':'Make a blend'}</h3>
          {/* Round 55 (simplification): the rows and their shares say it; one line only before a second flour. */}
          {!blend.flour2 && <p style={{fontSize:15,margin:'0 0 12px',color:'var(--ash)'}}>{isFr?`Partez de ${blend.brandProduct}, puis ajoutez une deuxième farine.`:`Start from ${blend.brandProduct}, then add a second flour.`}</p>}
          {/* Round 47 (Lyon): the base flour once (it was drawn twice). */}
          {!blend.flour2 && <div style={{marginBottom:12}}><FlourCard blend={blend} locale={locale} tag={isFr?'Votre farine':'Your flour'} sub={flourDetail(blend)} selected /></div>}
          {(
            <div style={{ scrollMarginTop: '80px' }}>

              {/* If flour2 selected: show confirmation + ratio slider —
                  unless the baker is actively picking a third flour, which
                  reuses the same search UI below */}
              {blendSelectedF2 && !blendShowFullSearch ? (
                <div>
                  {/* The bar replaces two ranges that each owned a raw ratio
                      field. Percentages live here as one list; the write-back
                      keeps the engine's contract untouched — ratio1 is the
                      base, ratio2 is flour 2 when a third exists, and the last
                      flour takes the remainder. */}
                  {(() => {
                    const p2 = blendSelectedF3 ? (blend.ratio2 ?? blendRatio2) : 100 - blendRatio;
                    const parts = [
                      // The base is whatever the baker picked on this page —
                      // brandProduct when it is a named bag, otherwise the type.
                      { name: blend.brandProduct ?? (locale === 'fr' ? 'Farine de base' : 'Base flour'),
                        pct: blendRatio, w: blend.w1 ?? blend.wOverride ?? 260 },
                      { name: `${blendSelectedF2!.brand} ${blendSelectedF2!.name}`.trim(), pct: p2, w: flourEngineW(blendSelectedF2!) },
                      ...(blendSelectedF3 ? [{ name: `${blendSelectedF3.brand} ${blendSelectedF3.name}`.trim(), pct: 100 - blendRatio - p2, w: flourEngineW(blendSelectedF3) }] : []),
                    ];
                    return (
                      <div style={{ marginBottom: '10px' }}>
                        <BlendBar
                          parts={parts}
                          locale={locale}
                          approx={blendWIsApproximate(blend)}
                          onChange={(pcts) => {
                            const r1 = pcts[0];
                            setBlendRatio(r1);
                            if (blendSelectedF3) {
                              setBlendRatio2(pcts[1]);
                              onBlendChange({ ...blend, ratio1: r1, ratio2: pcts[1],
                                w2: flourEngineW(blendSelectedF2!), w3: flourEngineW(blendSelectedF3),
                                customFlour2Name: `${blendSelectedF2!.brand} ${blendSelectedF2!.name}`.trim(),
                                customFlour3Name: `${blendSelectedF3.brand} ${blendSelectedF3.name}`.trim() });
                            } else {
                              onBlendChange({ ...blend, ratio1: r1, w2: flourEngineW(blendSelectedF2!),
                                customFlour2Name: `${blendSelectedF2!.brand} ${blendSelectedF2!.name}`.trim() });
                            }
                          }}
                        />
                        {blendSelectedF3 ? null : (
                          <button
                            onClick={() => { setBlendSlot(3); setBlendShowFullSearch(true); }}
                            style={{
                              marginTop: '10px', padding: '13px 12px', minHeight: '44px',
                              background: 'none', border: '1.5px dashed #C8B898', borderRadius: '12px',
                              cursor: 'pointer', color: '#6B4423', fontSize: '13px', fontWeight: 600,
                              fontFamily: 'var(--font-ui)', width: '100%',
                            }}
                          >
                            {locale === 'fr' ? '+ Ajouter une 3e farine' : '+ Add a third flour'}
                          </button>
                        )}
                      </div>
                    );
                  })()}
                  {/* Round 55 (owner): every flour of the blend is the same row (name, W, protein, Change, Details,
                      Remove), its colour the blend card's. Remove on flour 1 or 2 leaves the other flour alone. */}
                  {(() => {
                    const first: FlourEntry = chosenEntry ?? {id:'restored-1',brand:'',name:blend.brandProduct ?? (isFr ? FLOUR_DATA[blend.flour1].nameFr : FLOUR_DATA[blend.flour1].name),type:blend.flour1,country:'zz',
                      w:blend.w1 ?? blend.wOverride ?? null,wPublished:wIsStatedSource(blend.w1Source),protein:(blend as ManualFlourBlend).manualFlour1?.protein ?? null,hydration:null,bestFor:[],crowdFavourite:[],note:'',bagImage:'',logo:null};
                    const change = (slot: 1 | 2 | 3) => () => { setBlendSlot(slot); setBlendShowFullSearch(true); setBlendRoad(null); };
                    const rows: { slot: 1 | 2 | 3; entry: FlourEntry }[] = [{ slot: 1, entry: first }, { slot: 2, entry: blendSelectedF2! }, ...(blendSelectedF3 ? [{ slot: 3 as const, entry: blendSelectedF3 }] : [])];
                    return rows.map(({ slot, entry }) => <div key={slot} data-blend-flour={slot}>
                      <h3 style={{fontSize:15,fontWeight:600,margin:'4px 0 6px'}}>{isFr ? `Farine ${slot}` : `Flour ${slot}`}</h3>
                      <FlourProductButton entry={entry} onChoose={()=>{}} swatch={PART_COLORS[slot - 1]}
                        onChange={change(slot)} changeLabel={isFr ? 'Changer' : 'Change'}
                        onRemove={slot === 1 && blendSelectedF3 ? undefined : () => removeBlendFlour(slot)} removeLabel={isFr ? 'Retirer' : 'Remove'} />
                    </div>);
                  })()}
                  {/* Round 64 (owner): the blend button that only returned to the list is gone: the blend applies as it is made; the step's forward button moves on and "‹ Your flours" returns to the list. */}
                </div>
              ) : (
                <div>
                  {(blendSelectedF2 || blendSlot===3) && <button type="button" onClick={()=>{setBlendSlot(2);setBlendShowFullSearch(false);setBlendRoad(null);}} style={{minHeight:44}}>{isFr?'Annuler':'Cancel'}</button>}
                  <div hidden={blendRoad==='scan'||blendRoad==='type'}>
                    <FlourCatalogueBrowser key={blendSlot} styleKey={styleKey ?? undefined} heading={blendSearchHeading}
                      recommendedIds={blendOptions.map(option=>option.id)}
                      blendMode
                      onChoose={entry=>{const ratio=blendSlot===1?blend.ratio1:additionRatio(entry.id);if(blendSlot===2)setBlendRatio(ratio);assignBlendFlour(entry,flourBehaviour(entry),`${entry.brand} ${entry.name}`.trim(),ratio);}}
                      onGeneric={()=>{setManualName('');setManualType('bread');setManualProtein('');setManualQWText('');setBlendRoad('type');}}
                      onScan={()=>setBlendRoad('scan')} />
                  </div>
                  {blendRoad==='scan'&&<FlourScan onResult={result=>{
                    const match=matchScannedFlour(result.name);
                    if(match){const ratio=blend.flour2 ? blend.ratio1 : 85;if(blendSlot===2)setBlendRatio(ratio);assignBlendFlour(match,flourBehaviour(match),`${match.brand} ${match.name}`.trim(),ratio);}
                    else{setUnmatchedScan(result.name);setManualName(result.name);setManualType('bread');fromScan(result);setBlendRoad('type');}
                  }} onCancel={()=>{setBlendRoad(null);setUnmatchedScan(null);}}/>}
                  {blendRoad==='type'&&<button type="button" onClick={()=>{setBlendRoad(null);setUnmatchedScan(null);}} style={{minHeight:44}}>{isFr?'← Retour à la recherche de farine':'← Back to flour search'}</button>}
        {blendRoad==='type'&&<section className="manual-flour-form" aria-label={isFr?'Saisir une farine':'Enter your flour'}>
          <h3>{isFr?'Votre farine':'Your flour'}</h3>
          <label style={{display:'block',marginBottom:16}}>{isFr?'Type de farine':'Flour type'}
            <select aria-label={locale==='fr'?'Type de farine':'Flour type'} value={manualType} onChange={e=>setManualType(e.target.value as FlourKey)} className="manual-flour-input">
              {(Object.keys(FLOUR_DATA) as FlourKey[]).map(type=><option key={type} value={type}>{isFr?FLOUR_DATA[type].nameFr:FLOUR_DATA[type].name}</option>)}
            </select>
          </label>
          <label style={{display:'block',marginBottom:16}}>{isFr?'Nom du produit · facultatif':'Product name · optional'}
            <input type="text" placeholder={isFr?'Ex. Farine T65 du moulin':'e.g. Local mill bread flour'} value={manualName} onChange={e=>setManualName(e.target.value)} className="manual-flour-input"/>
          </label>
          <details open={unmatchedScan?true:undefined}><summary className="bh-chevron" style={{minHeight:44,padding:'10px 0',cursor:'pointer'}}>{isFr?'Ajouter les valeurs du sachet · facultatif':'Add values from the bag · optional'}</summary>
            <label style={{display:'block',marginBottom:16}}>{isFr?'Force W':'Strength W'}
              <input type="number" inputMode="numeric" placeholder={unmatchedScan&&scanEstimateW?(isFr?`≈ ${Math.round(scanEstimateW)} (estimé)`:`≈ ${Math.round(scanEstimateW)} (estimated)`):'Ex. 280'} min={1} max={500} value={manualQWText} onChange={e=>setManualQWText(e.target.value)} className="manual-flour-input"/>
            </label>
            <label style={{display:'block',marginBottom:16}}>{isFr?'Protéines':'Protein'}
              <UnitInput decimal suffix={isFr?'\u202f%':'%'} width="100%" label={isFr?'Protéines, %':'Protein, %'} placeholder={isFr?'Ex. 12,5':'e.g. 12.5'} value={manualProtein} onChange={e=>setManualProtein(e.target.value)}/>
            </label>
            <p style={{fontSize:14,color:'var(--smoke)'}}>{isFr?'Protéines : information du sachet, non utilisée pour calculer W.':'Protein is recorded from the bag; it is not used to calculate W.'}</p>
          </details>
          <p data-flour-w-note style={{fontSize:14}}>{isFr?'Le W règle la durée de fermentation, jamais l’hydratation.':'W sets the fermentation time, never the hydration.'}</p>
          <button type="button" disabled={!manualFlourSelection(blend,manualType,manualName,manualQWText,manualProtein,locale,unmatchedScan?scanEstimateW:null)} onClick={()=>{
            const selection=manualFlourSelection(blend,manualType,manualName,manualQWText,manualProtein,locale,unmatchedScan?scanEstimateW:null);
            if(!selection)return;
            const entry: FlourEntry = {id:`manual-${blendSlot}`,brand:'',name:selection.brandProduct ?? '',type:manualType,country:'zz',
              w:selection.w1 ?? null,wPublished:selection.w1Source==='manual',protein:selection.manualFlour1?.protein ?? null,
              hydration:null,bestFor:[],crowdFavourite:[],note:'',bagImage:'',logo:null};
            if(blendSlot===2)setBlendRatio(blend.flour2 ? blend.ratio1 : 85);
            assignBlendFlour(entry,manualType,entry.name,blend.flour2 ? blend.ratio1 : 85,selection.w1Source);
          }} className="manual-flour-submit">{isFr?'Utiliser cette farine':'Use this flour'}</button>
        </section>}
                </div>
              )}
            </div>
          )}
        </div>
      )}

    </div>
  );
}
