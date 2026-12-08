// Round 46 (A): the flour catalogue's "How long will it rise?" guidance (no imports: the catalogue loads it).
/** Round 46 (A): the millers' direction for how long a flour holds, in words, never a rule.
 *  W under 250: same day; 250–300: overnight in the fridge; 300 and up: 2–3 days in the fridge. */
export type RiseBand = 'day' | 'overnight' | 'days';
export function riseBand(w: number | null | undefined): RiseBand | null {
  if (typeof w !== 'number' || !Number.isFinite(w)) return null;
  return w < 250 ? 'day' : w < 300 ? 'overnight' : 'days';
}
export const RISE_ORDER: RiseBand[] = ['day', 'overnight', 'days'];
export function riseFitText(band: RiseBand, locale: string, plan?: RiseBand | null): string {
  const fr = locale === 'fr';
  // Round 55 (owner): before a recipe the plain tag says what the flour holds; once a recipe exists it reads against the
  // plan: a flour that holds at least the plan's rise fits it, a weaker one "holds less than your plan".
  if (plan) {
    if (RISE_ORDER.indexOf(band) < RISE_ORDER.indexOf(plan)) return fr ? 'Tient moins que votre planning' : 'Holds less than your plan';
    return plan === 'day' ? (fr ? 'Convient à votre planning dans la journée' : 'Fits your same-day plan')
      : plan === 'overnight' ? (fr ? 'Convient à votre planning d’une nuit' : 'Fits your overnight plan')
      : (fr ? 'Convient à votre planning de 2–3 jours' : 'Fits your 2–3 day plan');
  }
  return band === 'day' ? (fr ? 'Tient une pousse dans la journée' : 'Holds a same-day rise')
    : band === 'overnight' ? (fr ? 'Tient une nuit au frigo' : 'Holds a night in the fridge')
    : (fr ? 'Tient 2–3 jours au frigo' : 'Holds 2–3 days in the fridge');
}
export function riseChipLabel(band: RiseBand, locale: string): string {
  const fr = locale === 'fr';
  // Round 51 (3): short enough for the three chips to sit on one line at 320 px in EN and FR; the heading, the note and
  // each flour's fit line keep the fridge ("A good fit for a night in the fridge").
  return band === 'day' ? (fr ? 'Dans la journée' : 'Same day') : band === 'overnight' ? (fr ? 'Une nuit' : 'Overnight') : (fr ? '2–3 jours' : '2–3 days');
}
export function riseNote(band: RiseBand, locale: string): string {
  const fr = locale === 'fr';
  return band === 'day' ? (fr ? 'Les farines plus douces (W sous 250) conviennent bien à une pousse courte.' : 'Softer flours (W under 250) are a good fit for a short rise.')
    : band === 'overnight' ? (fr ? 'Les farines moyennes (W 250–300) conviennent bien à une nuit au frigo.' : 'Medium flours (W 250–300) are a good fit for a night in the fridge.')
    : (fr ? 'Les farines plus fortes (W 300 et plus) tiennent une longue pousse au froid.' : 'Stronger flours (W 300 and more) hold a long cold rise.');
}
