// Its own small file: the planner must not carry the flour catalogue (`durationEvidence`).
/** Round 113 (p3 F2): a start refused for being too early with a poolish or biga says why, once. `asked` and `limit` are the
 *  hours before the bake, in words. */
export function prefermentLimitLine(type: 'poolish' | 'biga', asked: string, limit: string, locale: string): string {
  const biga = type === 'biga';
  return locale === 'fr'
    ? `${asked} avant cuisson, c’est trop long\u00a0: une partie de la farine a déjà fermenté dans ${biga ? 'la biga' : 'le poolish'}, donc ${limit} au plus\u00a0; un froid plus long convient à une pâte directe.`
    : `${asked} before baking is too long: part of the flour has already fermented in the ${type}, so ${limit} at most; a longer time in the fridge suits a direct dough.`;
}
