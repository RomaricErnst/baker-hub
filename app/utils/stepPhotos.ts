// Round 114: the photo of a guide step and of Home's card. One rule: a picture that does not show this step of this
// recipe exactly is not shown (the owner's placement guide). The dish photo of a style is `styleImage` (data.ts).
import { OVEN_TYPES } from '../data';

export type StepPhotoKind = 'feed' | 'poolish' | 'biga' | 'autolyse' | 'mix' | 'fold' | 'shape' | 'fridgeBalls' | 'preheat' | 'bake' | 'cool';
export interface StepPhotoFacts { styleKey: string; mixer?: string | null; oven?: string | null; items: number; }

const S = '/step-photos/', EQ = '/images/approved/equipment-v2/';
/** Loaves shaped in a banneton, scored and cooled whole. */
export const COUNTRY_LOAVES: readonly string[] = ['pain_campagne', 'pain_levain', 'pain_complet', 'pain_au_seigle'];
/** Round pizzas opened by hand on the counter (a thin Roman is rolled; tray and pan are pressed in their tin). */
const HAND_OPENED: readonly string[] = ['neapolitan', 'contemporary', 'sourdough', 'newyork'];
/** Pizzas portioned as balls on a tray. */
const BALLED: readonly string[] = [...HAND_OPENED, 'pizza_romana'];
/** The Neapolitan family: the topping and serving photos show its rim. */
export const NEAPOLITAN_FAMILY: readonly string[] = ['neapolitan', 'contemporary', 'sourdough'];
const MIXERS: Record<string, string> = { stand: 'stand-mixer', no_knead: 'no-knead', spiral: 'spiral-mixer-v3' };
/** A rye paste is mixed, never kneaded on the counter. */
const NOT_KNEADED: readonly string[] = ['pain_seigle'];

export function stepPhoto(kind: StepPhotoKind, f: StepPhotoFacts): string | null {
  const mixer = f.mixer ?? 'hand';
  switch (kind) {
    case 'feed': return `${S}starter-risen-v1.webp`;
    case 'poolish': return '/preferment-photos/poolish-v1.webp';
    case 'biga': return '/preferment-photos/biga-v1.webp';
    case 'autolyse': return mixer === 'hand' || mixer === 'no_knead' ? `${S}mix-shaggy-v1.webp` : MIXERS[mixer] ? `${EQ}${MIXERS[mixer]}.webp` : null;
    case 'mix': return mixer === 'hand' ? (NOT_KNEADED.includes(f.styleKey) ? null : `${S}start-dough-v1.webp`) : MIXERS[mixer] ? `${EQ}${MIXERS[mixer]}.webp` : null;
    case 'fold': return '/step-visuals/bowl-fold-v1.webp';
    // The photos show several balls: one or two pizzas have none.
    case 'shape': return COUNTRY_LOAVES.includes(f.styleKey) ? `${S}loaf-shaped-v1.webp` : BALLED.includes(f.styleKey) && f.items >= 3 ? `${S}balls-shaped-v1.webp` : null;
    case 'fridgeBalls': return BALLED.includes(f.styleKey) && f.items >= 3 ? `${S}fridge-in-v1.webp` : null;
    case 'preheat': return f.oven ? (OVEN_TYPES as Record<string, { image?: string }>)[f.oven]?.image ?? null : null;
    case 'bake': return HAND_OPENED.includes(f.styleKey) ? `${S}pizza-open-v1.webp` : COUNTRY_LOAVES.includes(f.styleKey) ? `${S}loaf-score-v1.webp` : null;
    case 'cool': return COUNTRY_LOAVES.includes(f.styleKey) ? `${S}bread-cooling-v1.webp` : null;
  }
}

/** Red-sauce, mozzarella pizzas close to a Margherita (the topping and serving photos show one). */
const MARGHERITA_LIKE: readonly string[] = ['margherita', 'margherita_bufala', 'margherita_sbagliata', 'bufala'];
export const toppingPhoto = (styleKey: string, pizza: string): string | null =>
  NEAPOLITAN_FAMILY.includes(styleKey) && MARGHERITA_LIKE.includes(pizza) ? `${S}pizza-topping-v1.webp` : null;
export const servingPhoto = (styleKey: string, pizzas: readonly string[]): string | null =>
  NEAPOLITAN_FAMILY.includes(styleKey) && pizzas.length > 0 && pizzas.every(p => MARGHERITA_LIKE.includes(p)) ? `${S}pizza-serving-v1.webp` : null;
