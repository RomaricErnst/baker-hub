// Round 45 (owner's 5 Dec review): short setup words, kept here so the unit test reads the same strings the page shows.

/** Why a step is preselected, said once and without an instruction: the step itself is the check. */
export function carryNote(fr: boolean, source: 'last' | 'usual'): string {
  return source === 'usual'
    ? (fr ? 'Votre four habituel' : 'Your usual oven')
    : (fr ? 'Comme la dernière fois' : 'As last time');
}

/** The Recipe's optional detour to the pizza catalogue, before any pick: it names toppings, never a count, so it
 *  cannot read as more dough balls (round 45, 8). Breads: "Choose fillings (optional)" (round 56, owner). Round 73 (3):
 *  a pizza bake's row grows with the party it plans: 1–2 pizzas "Choose toppings", 3–5 "Plan your pizzas", 6 or more
 *  "Plan your pizza party" with `partyEntryDetail` under it. */
export function chooseToppingsLabel(fr: boolean, pizza: boolean, count = 1): string {
  if (!pizza) return fr ? 'Choisir les garnitures (facultatif)' : 'Choose fillings (optional)';
  if (count >= 6) return fr ? 'Organiser votre soirée pizza' : 'Plan your pizza party';
  if (count >= 3) return fr ? 'Prévoir vos pizzas' : 'Plan your pizzas';
  return fr ? 'Choisir les garnitures' : 'Choose toppings';
}
/** Round 73 (3): what the party plan holds, under its row for 6 pizzas or more. */
export function partyEntryDetail(fr: boolean, count: number): string | null {
  return count >= 6 ? (fr ? 'Garnitures, courses, ordre de service' : 'Toppings, shopping, serving order') : null;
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
