// Round 46 (A): the baker's own flours for one style, from the journal.
// Only flours the baker chose (a Custom bake with `flourChosen`) feed the list; a default never does.
// Memory is per style: a New York bake never inherits the Neapolitan blend.
import { FLOUR_DATA, ALL_STYLES, type FlourBlend } from '../data';
import { enDateTag } from './units';
import { migrateFlourBlend } from '../../lib/flourAliases';

export interface RecentFlourSource {
  id: string;
  createdAt: number;
  eatTime?: number | null;
  styleKey: string | null;
  session: { tab?: string; flourChosen?: boolean; flourBlend?: unknown; styleKey?: string | null };
}

export interface RecentFlour {
  key: string;
  blend: FlourBlend;
  /** When it was last baked (the bake time, else when the plan was made). */
  last: number;
  uses: number;
}

export const RECENT_FLOUR_BAKES = 5;
export const RECENT_FLOUR_MAX = 3;

const known = (k: unknown) => typeof k === 'string' && k in FLOUR_DATA;

export interface BlendPart { name: string; pct: number }

/** The components of a blend with their share of the flour, in the order the recipe lists them. */
export function blendParts(blend: FlourBlend, locale: string): BlendPart[] {
  const fr = locale === 'fr';
  const typeName = (k: keyof typeof FLOUR_DATA) => (fr ? FLOUR_DATA[k]?.nameFr : FLOUR_DATA[k]?.name) ?? String(k);
  const parts: BlendPart[] = [{ name: blend.brandProduct || typeName(blend.flour1), pct: blend.flour2 ? blend.ratio1 : 100 }];
  if (blend.flour2) {
    const third = !!blend.flour3 && blend.ratio2 !== undefined && blend.ratio1 + blend.ratio2 < 100;
    parts.push({ name: blend.customFlour2Name || typeName(blend.flour2), pct: third ? blend.ratio2! : 100 - blend.ratio1 });
    if (third) parts.push({ name: blend.customFlour3Name || typeName(blend.flour3!), pct: 100 - blend.ratio1 - blend.ratio2! });
  }
  return parts.filter(part => part.pct > 0);
}

/** Two entries are the same flour when they have the same products and shares rounded to 5 %. */
export function flourKey(blend: FlourBlend): string {
  return blendParts(blend, 'en').map(part => `${part.name.trim().toLowerCase()}@${Math.round(part.pct / 5) * 5}`).join('+');
}

function usableBlend(raw: unknown, archived?: (b: FlourBlend) => boolean): FlourBlend | null {
  if (!raw || typeof raw !== 'object') return null;
  // Round 89: a saved name of a product folded into another reads the kept one (Caputo Cuoco → Caputo Saccorosso).
  const blend = migrateFlourBlend(raw as FlourBlend);
  if (!known(blend.flour1) || (blend.flour2 && !known(blend.flour2)) || (blend.flour3 && !known(blend.flour3))) return null;
  if (typeof blend.ratio1 !== 'number' || !Number.isFinite(blend.ratio1)) return null;
  if (archived?.(blend)) return null;
  return blend;
}

/** Up to 3 distinct flours or blends from the last 5 bakes of this style that chose one, newest first.
 *  `excludeId`: the bake on screen (its own flour is the current choice, not "last time"); `archived`: a flour no longer listed. */
export function recentFlours(entries: RecentFlourSource[], styleKey: string | null | undefined, excludeId?: string | null, archived?: (b: FlourBlend) => boolean): RecentFlour[] {
  if (!styleKey) return [];
  const when = (e: RecentFlourSource) => (typeof e.eatTime === 'number' && Number.isFinite(e.eatTime) ? e.eatTime : e.createdAt);
  const chosen = entries
    .filter(e => e.id !== excludeId && (e.styleKey ?? e.session?.styleKey) === styleKey && e.session?.tab === 'custom' && e.session?.flourChosen === true)
    .map(e => ({ e, blend: usableBlend(e.session.flourBlend, archived) }))
    .filter((x): x is { e: RecentFlourSource; blend: FlourBlend } => !!x.blend)
    .sort((a, b) => when(b.e) - when(a.e) || b.e.createdAt - a.e.createdAt)
    .slice(0, RECENT_FLOUR_BAKES);
  const out: RecentFlour[] = [];
  for (const { e, blend } of chosen) {
    const key = flourKey(blend);
    const found = out.find(r => r.key === key);
    if (found) { found.uses += 1; continue; }
    out.push({ key, blend: JSON.parse(JSON.stringify(blend)) as FlourBlend, last: when(e), uses: 1 });
  }
  return out.slice(0, RECENT_FLOUR_MAX);
}

/** "Sat 5 Dec" / « sam. 5 déc. » */
export function flourDay(ms: number, locale: string): string {
  return new Date(ms).toLocaleDateString(locale === 'fr' ? 'fr-FR' : enDateTag(), { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '');
}
/** "22 Nov" / « 22 nov. » */
export function flourDate(ms: number, locale: string): string {
  return new Date(ms).toLocaleDateString(locale === 'fr' ? 'fr-FR' : enDateTag(), { day: 'numeric', month: 'short' });
}

const EN_STYLE: Record<string, string> = {
  neapolitan: 'Neapolitan', contemporary: 'contemporary Neapolitan', newyork: 'New York', pizza_romana: 'thin Roman', roman: 'Roman tray', pan: 'pan pizza',
  sourdough: 'sourdough pizza', pain_campagne: 'country bread', pain_levain: 'sourdough loaf', baguette: 'baguette',
  pain_complet: 'wholemeal bread', pain_seigle: 'rye bread', pain_au_seigle: 'light rye', fougasse: 'fougasse',
  brioche: 'brioche', pain_mie: 'pain de mie', pain_viennois: 'pain viennois',
};
const FR_STYLE: Record<string, string> = {
  neapolitan: 'Vos farines napolitaines', contemporary: 'Vos farines pour la napolitaine contemporaine', newyork: 'Vos farines pour la pizza new-yorkaise', pizza_romana: 'Vos farines pour la romaine fine',
  roman: 'Vos farines pour la romaine sur plaque', pan: 'Vos farines pour la pizza en moule', sourdough: 'Vos farines pour la pizza au levain',
  pain_campagne: 'Vos farines pour le pain de campagne', pain_levain: 'Vos farines pour le pain au levain', baguette: 'Vos farines pour la baguette',
  pain_complet: 'Vos farines pour le pain complet', pain_seigle: 'Vos farines pour le pain de seigle', pain_au_seigle: 'Vos farines pour le pain bis au seigle',
  fougasse: 'Vos farines pour la fougasse', brioche: 'Vos farines pour la brioche', pain_mie: 'Vos farines pour le pain de mie', pain_viennois: 'Vos farines pour le pain viennois',
};
/** "Your Neapolitan flours" / « Vos farines napolitaines » (the style's own name). */
export function recentFloursTitle(styleKey: string, locale: string): string {
  const style = ALL_STYLES[styleKey as keyof typeof ALL_STYLES] as { name?: string; nameFr?: string } | undefined;
  if (locale === 'fr') return FR_STYLE[styleKey] ?? `Vos farines · ${style?.nameFr ?? styleKey}`;
  const word = EN_STYLE[styleKey];
  return word ? `Your ${word} flours` : `Your flours for ${style?.name ?? styleKey}`;
}

export { type RiseBand, riseBand, riseFitText, riseChipLabel, riseNote } from './riseBand';
