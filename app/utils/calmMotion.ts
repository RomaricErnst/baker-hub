/** Round 114, two calm motions, both off under reduced motion and simply absent where the browser has none. */
const still = () => typeof window === 'undefined' || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** 1. The Home card's photo moves into the step's (340 ms). `open` runs at once either way. */
export function movePhotoInto(from: Element | null, open: () => void): void {
  const doc = document as Document & { startViewTransition?: (run: () => Promise<void> | void) => { finished: Promise<void> } };
  if (!(from instanceof HTMLElement) || !doc.startViewTransition || still()) { open(); return; }
  const target = () => [...document.querySelectorAll<HTMLElement>('[data-step-photo]')].find(el => el.getClientRects().length > 0);
  let named: HTMLElement | undefined;
  from.style.viewTransitionName = 'bh-photo';
  const clear = () => { from.style.viewTransitionName = ''; if (named) named.style.viewTransitionName = ''; };
  try {
    const move = doc.startViewTransition(async () => {
      open();
      // The step is drawn after the bake is read; no photo there within a moment, no move.
      for (let i = 0; i < 25 && !(named = target()); i++) await new Promise(done => setTimeout(done, 16));
      from.style.viewTransitionName = '';
      if (named) named.style.viewTransitionName = 'bh-photo';
    });
    move.finished.then(clear, clear);
  } catch { clear(); open(); }
}

/** 2. "Step done": the tick draws and the strip's dot slides to its next place (CSS, `bh-just-ticked`). */
export function markJustTicked(): void {
  if (still()) return;
  const root = document.documentElement;
  root.classList.add('bh-just-ticked');
  window.setTimeout(() => root.classList.remove('bh-just-ticked'), 700);
}
