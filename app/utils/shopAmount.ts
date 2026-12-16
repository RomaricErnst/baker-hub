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
export function shopQty(total: number, unit: string, locale: string): string {
  const l: L = locale.startsWith('fr') ? 'fr' : 'en';
  const fr = l === 'fr';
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
export function pizzaQty(amount: number, unit: string, locale: string): string {
  const l: L = locale.startsWith('fr') ? 'fr' : 'en';
  if (unit === 'g' || unit === 'ml') return `${Math.max(1, Math.round(amount))} ${unit}`;
  if (unit === 'tbsp') return shopQty(amount, unit, locale);
  const n = Math.max(1, Math.round(amount));
  const label = LABEL[unit]?.[l][n > 1 ? 1 : 0] ?? unit;
  return label ? `${n} ${label}` : String(n);
}
