// Round 58 (2): "Why this value?" says how sure the flour's share of the water is, in one line: a measured absorption
// and whose sheet gives it, or the type alone (with W setting the rise, never the water).
import { blendFlourNames, type FlourBlend } from '../data';
import { flourWaterTerm, catalogueEntryByName } from './flourWater';
import { percentRange, formatPercent } from './units';

export type FlourWaterBasis = { measured: boolean; line: string };

export function flourWaterBasis(blend: FlourBlend | undefined | null, locale: string): FlourWaterBasis | null {
  if (!blend) return null;
  const fr = locale.startsWith('fr');
  const names = blendFlourNames(blend);
  const keys = [blend.flour1, blend.flour2 ?? null, blend.flour3 ?? null];
  const parts = [0, 1, 2].filter(i => keys[i] && (i === 0 || (i === 1 ? !!blend.flour2 : !!blend.flour3)));
  const terms = parts.map(i => ({ i, term: flourWaterTerm(names[i], keys[i]!) }));
  const hit = terms.find(t => t.term);
  const several = parts.length > 1;
  if (hit?.term) {
    const t = hit.term, e = t.entry;
    const value = t.range ? percentRange(t.range[0], t.range[1], locale) : formatPercent(t.pct, locale);
    const by = t.tier === 'mill' ? (fr ? `fiche ${e.brand}` : `${e.brand}’s sheet`) : (fr ? 'test d’importateur' : 'importer’s test');
    const rest = several ? (fr ? ' ; les autres selon leur type' : '; the others by type') : '';
    return { measured: true, line: fr ? `${e.brand} ${e.name} absorbe ${value} d’eau (${by})${rest}.` : `${e.brand} ${e.name} absorbs ${value} water (${by})${rest}.` };
  }
  const entry = catalogueEntryByName(names[0]);
  const who = several ? (fr ? 'Ces farines' : 'These flours') : entry ? `${entry.brand} ${entry.name}` : (fr ? 'Votre farine' : 'Your flour');
  if (entry || several) {
    return { measured: false, line: fr ? `${who} : pas d’absorption publiée, ${several ? 'leur type fixe' : 'son type fixe'} l’eau ; le W fixe la pousse.`
      : `${who}: no absorption published, so ${several ? 'their type sets' : 'its type sets'} the water; W sets the rise.` };
  }
  return { measured: false, line: fr ? 'Votre farine : son type fixe l’eau ; le W fixe la pousse.' : 'Your flour: its type sets the water; W sets the rise.' };
}
