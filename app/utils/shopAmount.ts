// What a shop sells (round 31, item 2: the blind review read "Fresh basil 20.25 leaves", "Pepperoni 202.5 g" and
// "4.050000000000001 drizzles"). Topping totals are per-pizza amounts × quantity × the style's area factor, so they are
// rarely whole; the list shows them the way they are bought and never as a float.

/** Grams or millilitres to a shop step by size: 10 under 100, 25 to 250, 50 to 1,000, then 100; never zero, and never
 *  less than the pizzas use (round 70: two 80 g tomato portions read "150 g"; rounded up, "175 g"). */
export function shopGrams(x: number): number {
  if (!(x > 0)) return 0;
  const step = x < 100 ? 10 : x < 250 ? 25 : x < 1000 ? 50 : 100;
  return Math.max(step, Math.ceil(x / step - 1e-9) * step);
}

import { storedUnits, weightUnits, type UnitSystem } from './units';

// Round 107 (Megan, Columbus: "300 g of mozzarella in a Kroger aisle"): an imperial reader's toppings in ounces, spoons
// and cups, as the dough lines already are. English only; the grams behind them are unchanged.
const FRACTIONS = ['', '¼', '½', '¾'];
const quarters = (q: number) => { const whole = Math.floor(q / 4), frac = FRACTIONS[q % 4]; return whole ? `${whole}${frac ? ` ${frac}` : ''}` : frac; };
/** Grams as the ounces a shop sells: whole ounces, never less than the pizzas use ("11 oz" for 300 g). */
export function shopOunces(grams: number): string { return `${Math.max(1, Math.ceil(grams / 28.3495 - 0.05))} oz`; }
/** Round 113 (p5): the grams or millilitres the list shows for a total (whole ounces for an imperial reader), which a
 *  count beside them is computed from. */
export function boughtAmount(total: number, unit: string, locale: string, units?: UnitSystem): number {
  if (unit === 'g' && imperialReader(locale.startsWith('fr') ? 'fr' : 'en', units)) return parseInt(shopOunces(total), 10) * 28.3495;
  return unit === 'g' || unit === 'ml' ? shopGrams(total) : total;
}
/** Millilitres as spoons (under ¼ cup) or quarter cups ("2 tbsp", "½ cup"). */
export function shopVolume(ml: number): string {
  if (ml < 59) {
    const halves = Math.max(1, Math.ceil(ml / 14.787 * 2 - 0.1)), whole = Math.floor(halves / 2);
    return `${halves % 2 ? (whole ? `${whole} ½` : '½') : whole} tbsp`;
  }
  const q = Math.max(1, Math.ceil(ml / 236.59 * 4 - 0.1));
  return `${quarters(q)} ${q > 4 ? 'cups' : 'cup'}`;
}
const imperialReader = (l: L, units?: UnitSystem) => l === 'en' && weightUnits(units ?? storedUnits()) === 'imperial';

type L = 'en' | 'fr';
const LABEL: Record<string, Record<L, [string, string]>> = {
  // Round 32 (12): a count says what it counts ("Fresh chilli · 2" had no unit).
  pcs: { en: ['pc', 'pcs'], fr: ['pièce', 'pièces'] },
  cloves: { en: ['clove', 'cloves'], fr: ['gousse', 'gousses'] },
  slices: { en: ['slice', 'slices'], fr: ['tranche', 'tranches'] },
  leaves: { en: ['leaf', 'leaves'], fr: ['feuille', 'feuilles'] },
  sprigs: { en: ['sprig', 'sprigs'], fr: ['brin', 'brins'] },
  tbsp: { en: ['tbsp', 'tbsp'], fr: ['c. à soupe', 'c. à soupe'] },
  pinch: { en: ['pinch', 'pinches'], fr: ['pincée', 'pincées'] },
  drizzle: { en: ['drizzle', 'drizzles'], fr: ['filet', 'filets'] },
};

/** One topping total as it is bought: "200 g", "About 20 leaves", "A few drizzles", "3 cloves", "1 ½ tbsp". */
export function shopQty(total: number, unit: string, locale: string, units?: UnitSystem): string {
  const l: L = locale.startsWith('fr') ? 'fr' : 'en';
  const fr = l === 'fr';
  // Round 110 (1.5): one rounding. Whole ounces of the grams the pizzas use (162 g of chicken: "6 oz"); rounded to the
  // metric shop step first it read "7 oz" beside a card's "5.7 oz".
  if ((unit === 'g' || unit === 'ml') && imperialReader(l, units)) return unit === 'g' ? shopOunces(total) : shopVolume(total);
  if (unit === 'g' || unit === 'ml') return `${shopGrams(total).toLocaleString(fr ? 'fr-FR' : 'en-US')} ${unit}`;
  if (unit === 'drizzle') return total <= 1 ? (fr ? '1 filet' : '1 drizzle') : (fr ? 'Quelques filets' : 'A few drizzles');
  if (unit === 'leaves') {
    const n = total >= 10 ? Math.round(total / 5) * 5 : Math.max(1, Math.round(total));
    return fr ? `Environ ${n} ${LABEL.leaves.fr[n > 1 ? 1 : 0]}` : `About ${n} ${LABEL.leaves.en[n > 1 ? 1 : 0]}`;
  }
  if (unit === 'tbsp') {
    const halves = Math.max(1, Math.round(total * 2));
    const whole = Math.floor(halves / 2);
    const n = halves % 2 ? (whole ? `${whole} ½` : '½') : String(whole);
    return `${n} ${LABEL.tbsp[l][0]}`;
  }
  // Counted things are bought whole: round up.
  const n = Math.max(1, Math.ceil(total - 1e-9));
  const label = LABEL[unit]?.[l][n > 1 ? 1 : 0] ?? unit;
  return label ? `${n} ${label}` : String(n);
}

/** The olive oil of the toppings, said beside the dough's olive oil so the list buys oil once (round 31, item 2). */
export function toppingOilNote(ml: number, drizzles: number, locale: string): string {
  const fr = locale.startsWith('fr');
  const parts: string[] = [];
  if (ml > 0) parts.push(fr ? `+ ${shopGrams(ml)} ml pour les garnitures` : `+ ${shopGrams(ml)} ml for the toppings`);
  if (drizzles > 0) parts.push(fr ? '+ quelques filets pour finir' : '+ a few drizzles to finish');
  return parts.join(' ');
}

/** One pizza's amount (the pizza detail sheet): whole grams and whole counts, never a float, no shop rounding. */
export function pizzaQty(amount: number, unit: string, locale: string, units?: UnitSystem): string {
  const l: L = locale.startsWith('fr') ? 'fr' : 'en';
  if (unit === 'g' && amount >= 10 && imperialReader(l, units)) return `${(amount / 28.3495).toLocaleString('en-US', { maximumFractionDigits: 1 })} oz`;
  if (unit === 'ml' && imperialReader(l, units)) return shopVolume(amount);
  if (unit === 'g' || unit === 'ml') return `${Math.max(1, Math.round(amount))} ${unit}`;
  if (unit === 'tbsp') return shopQty(amount, unit, locale);
  const n = Math.max(1, Math.round(amount));
  const label = LABEL[unit]?.[l][n > 1 ? 1 : 0] ?? unit;
  return label ? `${n} ${label}` : String(n);
}

// Round 83 (owner, 20 Dec): a ticked line whose amount goes up (a pizza added after shopping) is not left silently ticked.
// The amounts compared are the ones the list shows (bought amounts), so a change hidden by the shop's rounding keeps
// the tick.

/** A topping total as the number the list shows: shop-rounded grams or millilitres, whole counts, half spoons, leaves by
 *  five, a drizzle or "a few" (2). */
export function shopMeasure(total: number, unit: string): number {
  if (!(total > 0)) return 0;
  if (unit === 'g' || unit === 'ml') return shopGrams(total);
  if (unit === 'drizzle') return total <= 1 ? 1 : 2;
  if (unit === 'leaves') return total >= 10 ? Math.round(total / 5) * 5 : Math.max(1, Math.round(total));
  if (unit === 'tbsp') return Math.max(1, Math.round(total * 2)) / 2;
  return Math.max(1, Math.ceil(total - 1e-9));
}

/** A dough line's amount as a number and its unit, read from the text the list shows ("1,056 g", « 1 056 g », "30 ml",
 *  "3 ⅛ tsp table salt · 19 g" → 19 g); undefined when the text has no weight or volume. */
export function amountMeasure(text: string, locale: string): { value: number; unit: string } | undefined {
  const fr = locale.startsWith('fr');
  const m = /(\d[\d.,\u00a0\u202f ]*)\s*(kg|g|ml|l|oz|lb)\b/.exec(text);
  if (!m) return undefined;
  let digits = m[1].trim().replace(/[\u00a0\u202f ]/g, '');
  digits = fr ? digits.replace(/\./g, '').replace(',', '.') : digits.replace(/,/g, '');
  const value = Number(digits);
  return Number.isFinite(value) ? { value, unit: m[2] } : undefined;
}

/** The quiet mark beside a grown line: "+100 g" / « +100 g », "+2 slices", "+½ tbsp". */
export function growthMark(delta: number, unit: string, locale: string): string {
  const l: L = locale.startsWith('fr') ? 'fr' : 'en';
  const nb = '\u00a0';
  if (unit === 'tbsp') {
    const halves = Math.max(1, Math.round(delta * 2));
    const whole = Math.floor(halves / 2);
    return `+${halves % 2 ? (whole ? `${whole}${nb}½` : '½') : whole}${nb}${LABEL.tbsp[l][0]}`;
  }
  const label = LABEL[unit]?.[l];
  if (label) { const n = Math.max(1, Math.round(delta)); return `+${n}${nb}${label[n > 1 ? 1 : 0]}`; }
  if ((unit === 'g' || unit === 'ml') && imperialReader(l)) return `+${(unit === 'g' ? shopOunces(delta) : shopVolume(delta)).replace(/ /g, nb)}`;
  const shown = Math.round(delta * 10) / 10;
  return `+${shown.toLocaleString(l === 'fr' ? 'fr-FR' : 'en-US')}${nb}${unit}`;
}
