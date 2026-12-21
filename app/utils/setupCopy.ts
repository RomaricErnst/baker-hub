// Round 45 (owner's 5 Dec review): short setup words, kept here so the unit test reads the same strings the page shows.

/** Why a step is preselected, said once and without an instruction: the step itself is the check. */
export function carryNote(fr: boolean, source: 'last' | 'usual'): string {
  return source === 'usual'
    ? (fr ? 'Votre four habituel' : 'Your usual oven')
    : (fr ? 'Comme la dernière fois' : 'As last time');
}

// Round 83: round 76's toppings row (`toppingsRowLabel`, `toppingsRowDetail`, `pizzaMenuRowLabel`) is retired; the Recipe's
// errand rows read `menuStatus`/`shoppingStatus` (app/utils/errandStatus.ts).
/** Round 73 (3): the navigator's name for the pizza catalogue: "Pizza menu" for a bake of several pizzas. */
export function pizzaMenuName(fr: boolean, count: number): string {
  return count > 1 ? (fr ? 'Carte des pizzas' : 'Pizza menu') : 'Pizzas';
}

/** Round 93 (owner's design, 21 Dec 2026): the bake time's Customize row, a title and a sub-line, the same for every bake. */
export function customizeRowTitle(fr: boolean): string {
  return fr ? 'Personnaliser ma recette' : 'Customize my bake';
}
export function customizeRowSub(fr: boolean): string {
  return fr ? 'Four, farine, fermentation et plus' : 'Oven, flour, fermentation & more';
}

/** Round 73 (2): what Customize opens, on one line at 320 px (My choices' mode switch, SetupReview `modeChip`; the bake
 *  time's own row is round 93's `customizeRowTitle`/`customizeRowSub`): a levain bake its starter questions, a commercial dough the oven, the flour and the preferments its style offers (the Preferment step's own list), a
 *  direct-only dough its yeast. */
export function customizeLabel(fr: boolean, opts: { levain: boolean; preferments: readonly string[] }): string {
  const lead = fr ? 'Personnaliser' : 'Customize';
  if (opts.levain) return fr ? `${lead} · levain, rafraîchis, farine` : `${lead} · starter, feeds, flour`;
  const poolish = opts.preferments.includes('poolish'), biga = opts.preferments.includes('biga');
  const pref = poolish && biga ? (fr ? 'poolish, biga' : 'poolish & biga') : poolish ? 'poolish' : biga ? 'biga' : (fr ? 'levure' : 'yeast');
  return fr ? `${lead} · four, farine, ${pref}` : `${lead} · oven, flour, ${pref}`;
}
