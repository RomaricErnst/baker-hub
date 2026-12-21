// Round 58 (2): "Why this value?" says how sure the flour's share of the water is, in one line: a measured absorption
// and whose sheet gives it, or the type alone (with W setting the rise, never the water).
import { blendFlourNames, FLOUR_DATA, type FlourBlend } from '../data';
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
    // Round 90 (6): "tests at 58–60% absorption", a laboratory figure, not water to add; the source is named by whose
    // test it is (the mill, or an importer), so the line is no longer than "absorbs 58–60% water (Caputo’s sheet)".
    const by = t.tier === 'mill' ? e.brand : (fr ? 'importateur' : 'importer');
    // Round 90 (4): the tail names only the flours whose type truly sets their water (no measured absorption, or one on
    // another moisture basis); a flour read from its own sheet is not "by type", even at 0 points (Caputo Pizzeria is
    // the reference itself).
    const shown = (i: number) => [blend.brandProduct, blend.customFlour2Name, blend.customFlour3Name][i] || (fr ? FLOUR_DATA[keys[i]!]?.nameFr : FLOUR_DATA[keys[i]!]?.name) || '';
    const byType = terms.filter(x => x !== hit && (!x.term || !x.term.comparable)).map(x => shown(x.i)).filter(Boolean);
    const join = (list: string[]) => list.length > 1 ? `${list.slice(0, -1).join(', ')} ${fr ? 'et' : 'and'} ${list[list.length - 1]}` : list[0];
    const rest = several && byType.length ? (fr ? `\u202f; ${join(byType)}\u00a0: selon ${byType.length > 1 ? 'leur' : 'son'} type` : `; ${join(byType)}: by flour type`) : '';
    // Round 59: a figure on another (or an unknown) moisture basis is said, and the type sets the water.
    const basis = t.comparable ? '' : (fr ? ', sur une base d’humidité non comparable à la référence\u00a0: son type fixe l’eau' : ', on a moisture basis not comparable with the reference, so its type sets the water');
    return { measured: t.comparable, line: fr ? `${e.brand} ${e.name}, absorption au test ${value} (${by})${basis}${rest}.` : `${e.brand} ${e.name} tests at ${value} absorption (${by})${basis}${rest}.` };
  }
  const entry = catalogueEntryByName(names[0]);
  const who = several ? (fr ? 'Ces farines' : 'These flours') : entry ? `${entry.brand} ${entry.name}` : (fr ? 'Votre farine' : 'Your flour');
  if (entry || several) {
    return { measured: false, line: fr ? `${who} : pas d’absorption publiée, ${several ? 'leur type fixe' : 'son type fixe'} l’eau ; le W fixe la pousse.`
      : `${who}: no absorption published, so ${several ? 'their type sets' : 'its type sets'} the water; W sets the rise.` };
  }
  return { measured: false, line: fr ? 'Votre farine : son type fixe l’eau ; le W fixe la pousse.' : 'Your flour: its type sets the water; W sets the rise.' };
}
