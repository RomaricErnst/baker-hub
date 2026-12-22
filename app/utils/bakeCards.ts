// Round 95 (22 Dec 2026): the words of Baking & serving's pizza cards ("My pizzas"), pure so they can be tested.

/** Round 95: the baked count, "0 of 4 baked" / « 0 sur 4 cuites » (it read "0 / 4"). */
export function bakedCountLabel(done: number, total: number, fr: boolean): string {
  return fr ? `${done} sur ${total} ${total > 1 ? 'cuites' : 'cuite'}` : `${done} of ${total} baked`;
}
/** Round 95: a partial menu, "1 pizza chosen of 10" / « 1 pizza choisie sur 10 ». */
export function partialMenuLine(chosen: number, planned: number, fr: boolean): string {
  return fr ? `${chosen} pizza${chosen > 1 ? 's' : ''} choisie${chosen > 1 ? 's' : ''} sur ${planned}` : `${chosen} pizza${chosen > 1 ? 's' : ''} chosen of ${planned}`;
}
/** Round 95: "Choose the other 9" / « Choisir les 9 autres » (one left: "Choose the last one" / « Choisir la dernière »). */
export function chooseRestLabel(missing: number, fr: boolean): string {
  return missing === 1 ? (fr ? 'Choisir la dernière' : 'Choose the last one') : fr ? `Choisir les ${missing} autres` : `Choose the other ${missing}`;
}
