// Round 83 (owner, 20 Dec 2026): the Recipe's two errands, Pizza menu then Shopping list, in the navigator's order. One
// source for their status lines, read by the Recipe's rows and by "Your bake", so the counts can never differ.
// Each function returns its wordings fullest first; the screen shows the first that fits one line (`FitLine`).

/** A picked pizza, by name, with how many. */
export type ErrandPick = { name: string; qty: number };

export type ErrandInput = {
  fr: boolean;
  /** A pizza bake (counts by pizza); else a bread with fillings (no count: sandwiches are not loaves). */
  pizza: boolean;
  /** Pizzas planned (the dough's balls). */
  count: number;
  /** Pizzas picked, in pick order (pizza bakes). */
  picks: ErrandPick[];
  /** A bread with fillings: some are chosen. */
  breadPicked?: boolean;
};

const NB = '\u00a0';
const pizzaWord = (fr: boolean, n: number) => (n > 1 ? 'pizzas' : 'pizza');

function picked(input: ErrandInput): number {
  return input.picks.reduce((sum, p) => sum + Math.max(0, p.qty), 0);
}

/** The Pizza menu (or Fillings) row's status. Nothing picked: "Optional · Choose your pizzas"; some: "2 of 4 pizzas
 *  chosen"; all: the short menu ("2 × Margherita · 2 × Marinara") where it fits, else "4 of 4 pizzas chosen";
 *  over-picked: "9 pizzas for 8 balls" (the navigator's words since round 23). Breads: "Optional · Choose fillings",
 *  then "Fillings chosen". */
export function menuStatus(input: ErrandInput): string[] {
  const { fr, pizza, count } = input;
  if (!pizza) {
    return [input.breadPicked
      ? (fr ? 'Garnitures choisies' : 'Fillings chosen')
      : (fr ? 'Facultatif · Choisir les garnitures' : 'Optional · Choose fillings')];
  }
  const n = picked(input);
  if (n <= 0) {
    return [count > 1
      ? (fr ? 'Facultatif · Choisir les pizzas' : 'Optional · Choose your pizzas')
      : (fr ? 'Facultatif · Choisir la pizza' : 'Optional · Choose your pizza')];
  }
  if (n > count) {
    return [fr ? `${n} pizzas pour ${count} pâton${count > 1 ? 's' : ''}` : `${n} pizzas for ${count} ball${count > 1 ? 's' : ''}`];
  }
  // Round 85 (owner E): one picked pizza agrees in French, « 1 pizza sur 4 choisie » (it read « 1 sur 4 pizzas choisie »).
  const tally = fr
    ? (n === 1 ? `1 pizza sur ${count} choisie` : `${n} sur ${count} ${pizzaWord(fr, count)} choisies`)
    : `${n} of ${count} ${pizzaWord(fr, count)} chosen`;
  if (n < count) return [tally];
  const menu = input.picks.filter(p => p.qty > 0).map(p => `${p.qty}${NB}×${NB}${p.name}`).join(' · ');
  return [menu, tally];
}

/** What the shopping list covers: "Dough ingredients only", "Dough for 4 pizzas · Toppings for 2", "Dough and toppings
 *  for all 4 pizzas"; breads with fillings "Dough and fillings"; a bread without fillings "Dough ingredients". */
export function shoppingCoverage(input: ErrandInput & { fillings: boolean }): string {
  const { fr, pizza, count } = input;
  if (!input.fillings) return fr ? 'Ingrédients de la pâte' : 'Dough ingredients';
  if (!pizza) return input.breadPicked ? (fr ? 'Pâte et garnitures' : 'Dough and fillings') : (fr ? 'Pâte seulement' : 'Dough ingredients only');
  const n = picked(input);
  if (n <= 0) return fr ? 'Pâte seulement' : 'Dough ingredients only';
  if (n === count) {
    if (count === 1) return fr ? 'Pâte et garniture de votre pizza' : 'Dough and toppings for your pizza';
    if (count === 2 && !fr) return 'Dough and toppings for both pizzas';
    return fr ? `Pâte et garnitures pour les ${count} pizzas` : `Dough and toppings for all ${count} pizzas`;
  }
  return fr
    ? `Pâte pour ${count} ${pizzaWord(fr, count)} · Garnitures pour ${n}`
    : `Dough for ${count} ${pizzaWord(fr, count)} · Toppings for ${n}`;
}

/** The Shopping list row's status: the coverage, then round 76's time cue ("Shop today", "Shop by Thu evening", "Check
 *  ingredients"; none once preparation has begun). The cue shortens, then goes; the coverage always stays. */
export function shoppingStatus(input: ErrandInput & { fillings: boolean; cues: string[] }): string[] {
  const coverage = shoppingCoverage(input);
  return [...input.cues.map(cue => `${coverage} · ${cue}`), coverage];
}

/** Round 85 (owner E, supersedes round 83's "the cue goes first"): the Shopping list's deadline, shown on the right of the
 *  row's name line so it never goes ("Shopping list ······ Shop today"); the coverage keeps the status line. The cue's
 *  wordings, fullest first (the date shortens, then the last wraps), each starting with a capital on its own line. */
export function shoppingDeadline(cues: string[]): string[] {
  return cues.map(cue => cue.charAt(0).toUpperCase() + cue.slice(1));
}
