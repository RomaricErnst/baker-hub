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
