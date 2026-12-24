/** Round 111 follow-up (25 Dec 2026; WebKit CI, 390 px in French): the room left for a line's shortened middle
 *  (`ShrinkMiddle`), in whole pixels. The line measures itself again after every render, so the answer must settle.
 *  `lead` and `tail` are sub-pixel widths (`getBoundingClientRect`): WebKit's `offsetWidth` of an inline box is rounded
 *  outward from where the box starts, so the tail read 118 px beside a shortened name and 119 px beside a whole one, the
 *  room went 134 → 133 → 134 for a name between the two, and React stopped the page ("Maximum update depth"): Home was
 *  the error screen. A room that would grow by a single pixel stays as it is, so no rounding can start that again. */
export function shrinkRoom(room: number | null, line: number, lead: number, tail: number): number {
  const next = Math.max(24, Math.floor(line - lead - tail) - 1);
  return room !== null && next === room + 1 ? room : next;
}
