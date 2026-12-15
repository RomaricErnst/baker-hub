// "Why this value?" for the hydration, in words (round 61, item 13: Julien read "Style 70 % · four +4 · au plus 70 % au
// four domestique → 70 %" as a formula, and "+4 then at most 70" as a contradiction). One or two plain sentences from
// the same sum the recipe uses (`recommendedHydration`).
import { formatPercent } from './units';

export function hydrationWhySentence(sum: { style: number; oven: number; kitchen: number; flour: number; cap?: number }, total: number, locale: string, flourMeasured = false): string {
  const fr = locale.startsWith('fr');
  const pts = (n: number) => String(Math.abs(n)).replace('.', fr ? ',' : '.');
  const part = (n: number, en: string, frWord: string) => n === 0 ? null
    : fr ? `${frWord} ${n > 0 ? 'ajoute' : 'retire'} ${pts(n)} point${Math.abs(n) > 1 ? 's' : ''}` : `${en} ${n > 0 ? 'adds' : 'takes off'} ${pts(n)} point${Math.abs(n) > 1 ? 's' : ''}`;
  const parts = [
    part(sum.oven, 'your oven', 'votre four'),
    part(sum.kitchen, 'your kitchen', 'votre cuisine'),
    part(sum.flour, flourMeasured ? 'your flour' : 'your type of flour', flourMeasured ? 'votre farine' : 'votre type de farine'),
  ].filter((p): p is string => !!p);
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} ${fr ? 'et' : 'and'} ${parts[parts.length - 1]}` : parts[0];
  const first = fr ? `Ce style part de ${formatPercent(sum.style, locale)}.` : `This style starts at ${formatPercent(sum.style, locale)}.`;
  const capped = sum.cap !== undefined && Math.abs(total - sum.cap) < 0.05;
  if (!list) return capped ? `${first} ${fr ? `Au four domestique, cette pâte reste à ${formatPercent(sum.cap!, locale)} au plus.` : `In a home oven this dough stays at ${formatPercent(sum.cap!, locale)} at most.`}` : first;
  const listCap = list.charAt(0).toUpperCase() + list.slice(1);
  if (capped) return fr
    ? `${first} ${listCap.replace(/ ajoute /g, ' ajouterait ').replace(/ retire /g, ' retirerait ')}, mais au four domestique cette pâte reste à ${formatPercent(sum.cap!, locale)} au plus.`
    : `${first} ${listCap.replace(/ adds /g, ' would add ').replace(/ takes off /g, ' would take off ')}, but in a home oven this dough stays at ${formatPercent(sum.cap!, locale)} at most.`;
  return `${first} ${listCap}${fr ? '\u00a0: ' : ': '}${formatPercent(total, locale)}.`;
}

/** Round 65 (review 20): the same sum as aligned signed lines (Style 70%, Home oven +2 pts, Kitchen −1 pt, Flour type
 *  −1.7 pts, then the total), so a baker comparing flours reads three numbers, not a paragraph. A home-oven ceiling is
 *  the last line before the total, in words. The numbers are `hydrationWhySentence`'s. */
export function hydrationWhyRows(sum: { style: number; oven: number; kitchen: number; flour: number; cap?: number }, total: number, locale: string, flourMeasured = false): { rows: { label: string; value: string }[]; cap: string | null; total: string } {
  const fr = locale.startsWith('fr');
  const num = (n: number) => (Math.round(Math.abs(n) * 10) / 10).toString().replace('.', fr ? ',' : '.');
  const signed = (n: number) => `${n > 0 ? '+' : '−'}${num(n)} ${fr ? (Math.abs(n) > 1 ? 'pts' : 'pt') : (Math.abs(n) > 1 ? 'pts' : 'pt')}`;
  const rows = [{ label: fr ? 'Style' : 'Style', value: formatPercent(sum.style, locale) }];
  if (sum.oven) rows.push({ label: fr ? 'Votre four' : 'Your oven', value: signed(sum.oven) });
  if (sum.kitchen) rows.push({ label: fr ? 'Votre cuisine' : 'Your kitchen', value: signed(sum.kitchen) });
  if (sum.flour) rows.push({ label: flourMeasured ? (fr ? 'Votre farine' : 'Your flour') : (fr ? 'Type de farine' : 'Flour type'), value: signed(sum.flour) });
  const capped = sum.cap !== undefined && Math.abs(total - sum.cap) < 0.05;
  const cap = capped ? (fr ? `Au four domestique, au plus ${formatPercent(sum.cap!, locale)}` : `Home oven: at most ${formatPercent(sum.cap!, locale)}`) : null;
  return { rows, cap, total: formatPercent(total, locale) };
}
