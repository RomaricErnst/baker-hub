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

/** Round 63 (item 2): what a Simple recipe is made with, said before Generate as the second line of "Customize my
 *  bake" (the button is its "Change"): "Home oven · by hand · instant yeast · 00 pizza flour" / « Four de cuisine · à la
 *  main · levure instantanée · farine à pizza 00 ». It replaced the list of Custom's steps ("oven, flour, preferment,
 *  water…"). `oven` null: the oven is already said on its own line (a usual oven that is not a standard one). */
export function simpleAssumptions({fr, oven, mixer, yeast, flour}: {fr: boolean; oven: {standard: boolean; name: string} | null; mixer: string; yeast: string; flour: string}): string[] {
  const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
  const ovenWords = oven ? (oven.standard ? (fr ? 'Four de cuisine' : 'Home oven') : oven.name) : null;
  const kneading = ({hand: fr ? 'à la main' : 'by hand', stand: fr ? 'au robot' : 'stand mixer', spiral: fr ? 'au pétrin' : 'spiral mixer', no_knead: fr ? 'sans pétrissage' : 'no knead'} as Record<string, string>)[mixer] ?? (fr ? 'à la main' : 'by hand');
  const leavening = ({instant: fr ? 'levure instantanée' : 'instant yeast', ady: fr ? 'levure sèche active' : 'active dry yeast', fresh: fr ? 'levure fraîche' : 'fresh yeast', sourdough: fr ? 'votre levain' : 'your starter'} as Record<string, string>)[yeast] ?? (fr ? 'levure instantanée' : 'instant yeast');
  // The flour as the shopping list names it, without its bracketed detail ("(French T65 or equivalent)").
  const flourWords = flour.replace(/\s*\([^)]*\)/g, '').replace(/,.*$/, '').replace(/\s+ou équivalent$| or equivalent$/, '').trim();
  const parts = [ovenWords, kneading, leavening, ovenWords ? lower(flourWords) : flourWords].filter((part): part is string => !!part);
  return parts.map((part, index) => index === 0 ? part.charAt(0).toUpperCase() + part.slice(1) : part);
}
