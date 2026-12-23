// Round 101 (8): one note per bake. A bake used to hold two texts, "Notes for next time" at the end of the bake
// (the session's `resultNotes`) and the rating sheet's "Notes" (the journal entry's `note`); neither field showed
// the other's. They are one text now, shown and saved by the rating sheet, and read by Bake again's "Last time: …".

/** The bake's one note from the two older fields: both kept, the rating sheet's second; a text that already holds
 *  the other is kept alone. */
export function mergeNotes(resultNotes: string | null | undefined, sheetNote: string | null | undefined, limit = 2000): string {
  const first = (resultNotes ?? '').trim(), second = (sheetNote ?? '').trim();
  if (!first || second.includes(first)) return (sheetNote ?? '').slice(0, limit);
  if (!second || first.includes(second)) return first.slice(0, limit);
  return `${first}\n${second}`.slice(0, limit);
}
