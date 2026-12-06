// Round 46 (A): the flour catalogue's "How long will it rise?" guidance (no imports: the catalogue loads it).
/** Round 46 (A): the millers' direction for how long a flour holds, in words, never a rule.
 *  W under 250: same day; 250–300: overnight in the fridge; 300 and up: 2–3 days in the fridge. */
export type RiseBand = 'day' | 'overnight' | 'days';
export function riseBand(w: number | null | undefined): RiseBand | null {
  if (typeof w !== 'number' || !Number.isFinite(w)) return null;
  return w < 250 ? 'day' : w < 300 ? 'overnight' : 'days';
}
export function riseFitText(band: RiseBand, locale: string): string {
  const fr = locale === 'fr';
  return band === 'day' ? (fr ? 'Convient bien à une pousse dans la journée' : 'A good fit for a same-day rise')
    : band === 'overnight' ? (fr ? 'Convient bien à une nuit au frigo' : 'A good fit for a night in the fridge')
    : (fr ? 'Convient bien à 2–3 jours au frigo' : 'A good fit for 2–3 days in the fridge');
}
export function riseChipLabel(band: RiseBand, locale: string): string {
  const fr = locale === 'fr';
  return band === 'day' ? (fr ? 'Dans la journée' : 'Same day') : band === 'overnight' ? (fr ? 'Une nuit au frigo' : 'Overnight in the fridge') : (fr ? '2–3 jours au frigo' : '2–3 days in the fridge');
}
export function riseNote(band: RiseBand, locale: string): string {
  const fr = locale === 'fr';
  return band === 'day' ? (fr ? 'Les farines plus douces (W sous 250) conviennent bien à une pousse courte. Les meuniers donnent ces fourchettes ; votre planning fixe les heures exactes.' : 'Softer flours (W under 250) are a good fit for a short rise. The millers give these ranges; your plan sets the exact times.')
    : band === 'overnight' ? (fr ? 'Les farines moyennes (W 250–300) conviennent bien à une nuit au frigo. Les meuniers donnent ces fourchettes ; votre planning fixe les heures exactes.' : 'Medium flours (W 250–300) are a good fit for a night in the fridge. The millers give these ranges; your plan sets the exact times.')
    : (fr ? 'Les farines plus fortes (W 300 et plus) tiennent une longue pousse au froid. Les meuniers donnent ces fourchettes ; votre planning fixe les heures exactes.' : 'Stronger flours (W 300 and more) hold a long cold rise. The millers give these ranges; your plan sets the exact times.');
}
