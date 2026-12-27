export function formatDuration(hours: number, locale: string): string {
  const totalMinutes = Math.max(0, Math.round(hours * 60));
  if (totalMinutes < 60) return `${totalMinutes} min`;
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  // One style in both languages (round 32, item 10: the sheet and plan read "2h 30m" beside "2 h 30" in the text):
  // « 4 h 30 » / "4 h 30", "4 h" (round 26, H6 for French; bakerHours writes the same).
  void locale;
  return m ? `${h} h ${String(m).padStart(2,'0')}` : `${h} h`;
}

/** A planned step's length as a baker reads it: 5-minute steps under an hour ("45 min", never
 *  "43 min"), the plan's 15-minute grid above (14 Nov 2026 audit). Countdowns use formatDuration. */
export function formatPlanDuration(hours: number, locale: string): string {
  const exact = Math.max(0, hours * 60);
  const minutes = exact < 60 ? Math.max(exact > 0 ? 5 : 0, Math.round(exact / 5) * 5) : Math.round(exact / 15) * 15;
  return formatDuration(minutes / 60, locale);
}

/** Round 47 (2): how long until something, as a baker reads it. Up to 48 h as `formatDuration` ("5 h 30", "26 h");
 *  beyond, in days and whole hours ("5 days 16 h" / « 5 j 16 h »; "136 h" was unreadable). */
export function formatCountdown(hours: number, locale: string): string {
  if (!(hours > 48)) return formatDuration(hours, locale);
  const fr = locale.startsWith('fr');
  const total = Math.round(hours);
  const days = Math.floor(total / 24), rest = total % 24;
  const d = fr ? `${days} j` : `${days} days`;
  return rest ? `${d} ${rest} h` : d;
}

/** A long spell's length (Round 117: "Frigo 19 h 15" above "Pétrir 19h15" read as a clock time): from 10 h up in quarter
 *  hours with their sign, "19¼ h", exact and never a clock. */
export function formatSpell(hours: number, locale: string): string {
  if (hours < 9.99) return formatDuration(hours, locale);
  const q = Math.round(hours * 4);
  return `${Math.floor(q / 4)}${['', '¼', '½', '¾'][q % 4]} h`;
}
