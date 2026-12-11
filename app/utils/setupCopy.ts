// Round 45 (owner's 5 Dec review): short setup words, kept here so the unit test reads the same strings the page shows.

/** "Customize my bake"'s subtitle: the Custom steps in their order, the method by its name, "…" for the rest
 *  (Fine-tune, the fridge, the water). One line at 320 px in EN and FR (measured in tests/mobile/round45.spec.cjs). */
export function customizeSubtitle({fr, direct, levain}: {fr: boolean; direct: boolean; levain: boolean}): string {
  const method = direct ? null : levain ? (fr ? 'levain' : 'starter') : (fr ? 'préferment' : 'preferment');
  const parts = fr ? ['four', 'farine', method, 'eau'] : ['oven', 'flour', method, 'water'];
  return parts.filter(Boolean).join(', ') + '…';
}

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
