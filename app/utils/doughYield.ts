import { isPanPizzaStyle } from './panPizza';
import { breadNoun } from './breadNames';

// Round 93 (owner's design, 21 Dec 2026): under Total dough, what the dough makes, in the bake's own words, and the
// bowl allowance said once as what it is for. Display only: the grams are the recipe's (`pieceWeightG`, the allowance).

/** "4 dough balls × 260 g" / « 4 pâtons de 260 g »; "2 trays × 700 g" / « 2 plaques de 700 g »; "2 baguettes × 250 g"
 *  / « 2 baguettes de 250 g ». Never "dough balls" for bread. `each` is one piece's weight, already formatted. */
export function doughYieldLine(bakeType: string | null | undefined, styleKey: string | null | undefined, count: number, each: string, fr: boolean): string {
  const one = count === 1;
  let noun: string;
  if (styleKey === 'pan') noun = fr ? (one ? 'moule' : 'moules') : (one ? 'pan' : 'pans');
  else if (styleKey === 'focaccia' || (styleKey && isPanPizzaStyle(styleKey))) noun = fr ? (one ? 'plaque' : 'plaques') : (one ? 'tray' : 'trays');
  else if (bakeType === 'bread') noun = breadNoun(styleKey, count, fr);
  else noun = fr ? (one ? 'pâton' : 'pâtons') : (one ? 'dough ball' : 'dough balls');
  return fr ? `${count} ${noun} de ${each}` : `${count} ${noun} × ${each}`;
}

/** "16 g extra in case dough sticks to the bowl." / « 16 g de plus au cas où la pâte colle au bol. » (DEFAULT_WASTE_PCT). */
export function bowlAllowanceLine(grams: string, fr: boolean): string {
  return fr ? `${grams} de plus au cas où la pâte colle au bol.` : `${grams} extra in case dough sticks to the bowl.`;
}
