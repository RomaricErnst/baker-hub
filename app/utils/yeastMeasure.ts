/** One rule for measuring small commercial yeast doses, shared by the recipe
 * card and the guide so the same dose is never flagged in one place and not
 * in another.
 *
 *  - Below SCALE_HELP_BELOW_G a 1 g kitchen scale cannot resolve the dose:
 *    every such dose gets the weighing help (0.1 g scale or dilution), with a
 *    spoon measure beside it when one exists.
 *  - Every dry-yeast dose from 0.35 g to 6 g gets one spoon measure on the ⅛
 *    teaspoon grid (yeastSpoonMeasure).
 */
import { eighthSpoons } from './units';

export const SCALE_HELP_BELOW_G = 1;
/** The dilution is mixed from a weighable base: 5 g of yeast in 500 g of water
 * has the same strength as 1 g in 100 g, so every portion is unchanged. */
export const DILUTION_BASE_YEAST_G = 5;

export function needsScaleHelp(grams: number): boolean {
  return Number.isFinite(grams) && grams > 0 && grams < SCALE_HELP_BELOW_G;
}

/** One conversion for dry yeast in spoons: 3.1 g per level teaspoon (King Arthur's ingredient weight chart: instant
 *  yeast, 2¼ teaspoons = 7 g, the packet). */
export const YEAST_G_PER_TSP = 7 / 2.25;

/** One spoon to measure with, on the ⅛ teaspoon grid the salt line uses (round 106; persona 1: the same 1.2 g read
 *  "a heaped ⅓ tsp" one day and "a scant ½ tsp" the next; persona 5: 0.9 g read "≈ ¼ tsp", 13 % under). The nearest
 *  eighth within 12 % reads "≈ ⅜ tsp"; a dose further from it, which only happens under ½ tsp where an eighth is a
 *  large step, reads "a heaped ¼ tsp" or "a scant ¼ tsp". One rule for every dose from 0.35 g to 6 g. */
export function yeastSpoonMeasure(grams: number, type: string, locale: string): string {
  if (!Number.isFinite(grams) || grams < 0.35 || grams > 6 || (type !== 'instant' && type !== 'active_dry')) return '';
  const tsp = grams / YEAST_G_PER_TSP;
  const fr = locale === 'fr';
  const unit = fr ? 'c. à café' : 'tsp';
  const near = Math.max(1, Math.round(tsp * 8)) / 8, label = eighthSpoons(near);
  if (Math.abs(tsp - near) <= near * 0.12) return `≈ ${label} ${unit}`;
  if (tsp < near) return fr ? `un peu moins de ${label} ${unit}` : `a scant ${label} ${unit}`;
  return fr ? `${label} ${unit} bombée` : `a heaped ${label} ${unit}`;
}

/** The "roundest" baker's percentage that produces exactly this gram amount.
 * Grams are rounded for the scale, so 20 g of oil on 650 g of flour computes
 * back to 3.1 % when the setting was 3 %. Tries whole, half, then tenth percents.
 */
export function setPercent(grams: number, flour: number, gramDecimals = 0): number {
  if (!(grams > 0) || !(flour > 0)) return 0;
  const raw = grams / flour * 100;
  const scale = 10 ** gramDecimals;
  for (const step of [1, 0.5, 0.1]) {
    const candidate = Math.round(raw / step) * step;
    if (candidate > 0 && Math.round(flour * candidate / 100 * scale) / scale === Math.round(grams * scale) / scale) {
      return Math.round(candidate * 10) / 10;
    }
  }
  return Math.round(raw * 10) / 10;
}

/** "Use a scale that reads 0.1 g, or the method below." only where the method is below (round 113, p6 F3). */
export function scaleHelpText(text: string, methodBelow: boolean): string {
  return methodBelow ? text : text.replace(/, (?:or the method below|ou la méthode ci-dessous)/, '');
}
