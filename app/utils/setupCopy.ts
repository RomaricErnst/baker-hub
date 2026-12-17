// Round 45 (owner's 5 Dec review): short setup words, kept here so the unit test reads the same strings the page shows.

/** Why a step is preselected, said once and without an instruction: the step itself is the check. */
export function carryNote(fr: boolean, source: 'last' | 'usual'): string {
  return source === 'usual'
    ? (fr ? 'Votre four habituel' : 'Your usual oven')
    : (fr ? 'Comme la dernière fois' : 'As last time');
}

/** The Recipe's optional detour to the pizza catalogue, before any pick: it names toppings, never a count, so it
 *  cannot read as more dough balls (round 45, 8). Breads: "Choose fillings (optional)" (round 56, owner). */
export function chooseToppingsLabel(fr: boolean, pizza: boolean): string {
  return pizza
    ? (fr ? 'Choisir les garnitures (facultatif)' : 'Choose toppings (optional)')
    : (fr ? 'Choisir les garnitures (facultatif)' : 'Choose fillings (optional)');
}
