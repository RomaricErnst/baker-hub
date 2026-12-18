// Round 45 (owner's 5 Dec review): short setup words, kept here so the unit test reads the same strings the page shows.

/** Why a step is preselected, said once and without an instruction: the step itself is the check. */
export function carryNote(fr: boolean, source: 'last' | 'usual'): string {
  return source === 'usual'
    ? (fr ? 'Votre four habituel' : 'Your usual oven')
    : (fr ? 'Comme la dernière fois' : 'As last time');
}

/** The Recipe's optional detour to the pizza catalogue, before any pick: it names toppings, never a count, so it
 *  cannot read as more dough balls (round 45, 8). Breads: "Choose fillings (optional)" (round 56, owner). Round 76
 *  (owner, 18 Dec; retires round 73's "Plan your pizzas" / "Plan your pizza party"): a pizza bake reads "Choose toppings
 *  (optional)" up to 5 pizzas, "Choose toppings" with `toppingsRowDetail` under it from 6. */
export function toppingsRowLabel(fr: boolean, pizza: boolean, count = 1): string {
  if (!pizza) return fr ? 'Choisir les garnitures (facultatif)' : 'Choose fillings (optional)';
  if (count >= 6) return fr ? 'Choisir les garnitures' : 'Choose toppings';
  return fr ? 'Choisir les garnitures (facultatif)' : 'Choose toppings (optional)';
}
/** Round 76: what the pizza menu adds for a party, under its row for 6 pizzas or more. */
export function toppingsRowDetail(fr: boolean, count: number): string | null {
  return count >= 6 ? (fr ? 'Facultatif · Courses et ordre de cuisson' : 'Optional · Shopping & bake order') : null;
}
/** Round 76: the row once pizzas are picked, the menu's name and the tally ("Pizza menu · 3 of 8 chosen"); the count
 *  still to choose stays visible, and an over-pick says it ("Pizza menu · 9 for 8 balls"). */
export function pizzaMenuRowLabel(fr: boolean, count: number, picked: number): string {
  const tally = picked > count
    ? (fr ? `${picked} pour ${count} pâton${count > 1 ? 's' : ''}` : `${picked} for ${count} ball${count > 1 ? 's' : ''}`)
    : (fr ? `${picked} sur ${count} choisie${picked > 1 ? 's' : ''}` : `${picked} of ${count} chosen`);
  return `${pizzaMenuName(fr, count)} · ${tally}`;
}
/** Round 73 (3): the navigator's name for the pizza catalogue: "Pizza menu" for a bake of several pizzas. */
export function pizzaMenuName(fr: boolean, count: number): string {
  return count > 1 ? (fr ? 'Carte des pizzas' : 'Pizza menu') : 'Pizzas';
}

/** Round 73 (2): the Customize row says what it opens, on one line at 320 px: a levain bake its starter questions, a
 *  commercial dough the oven, the flour and the preferments its style offers (the Preferment step's own list), a
 *  direct-only dough its yeast. */
export function customizeLabel(fr: boolean, opts: { levain: boolean; preferments: readonly string[] }): string {
  const lead = fr ? 'Personnaliser' : 'Customize';
  if (opts.levain) return fr ? `${lead} · levain, rafraîchis, farine` : `${lead} · starter, feeds, flour`;
  const poolish = opts.preferments.includes('poolish'), biga = opts.preferments.includes('biga');
  const pref = poolish && biga ? (fr ? 'poolish, biga' : 'poolish & biga') : poolish ? 'poolish' : biga ? 'biga' : (fr ? 'levure' : 'yeast');
  return fr ? `${lead} · four, farine, ${pref}` : `${lead} · oven, flour, ${pref}`;
}
