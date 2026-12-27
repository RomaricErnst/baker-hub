/** Round 114: one calm motion, off under reduced motion. Nothing moves on a path that opens or restores a bake: a photo
 *  carried from Home into the step could delay the opening on an iPhone, and the page could then take the restored bake for an edit. */
const still = () => typeof window === 'undefined' || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** "Step done": the tick draws and the strip's dot slides to its next place (CSS, `bh-just-ticked`). */
export function markJustTicked(): void {
  if (still()) return;
  const root = document.documentElement;
  root.classList.add('bh-just-ticked');
  window.setTimeout(() => root.classList.remove('bh-just-ticked'), 700);
}
