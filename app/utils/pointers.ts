// Round 61h (owner decision of 14 Dec, option B): three one-time pointers, each shown when its control first matters,
// pointing at the real control. Replaces round 60's one-time hint card (`bh_controls_hint_v1`).
//   bar:       after the first recipe (the top bar; the Menu's pointer went in round 108);
//   button:    the first visit to Preparation (its brown bottom button);
//   strip:     not shown since round 145 (no clear place beside it); its words stay for a device that saw it.
// One at a time, in this order (a queue: the button and the strip never show together). Once per device: a pointer is
// seen once shown. `bh_pointers_v1` holds the seen ids as JSON, or 'all' (every pointer seen: how the phone suite starts).

export type PointerId = 'bar' | 'button' | 'strip';
// Round 108 (six bakers: "three coach marks in the first bake", "the second appears the moment the first is dismissed",
// "cut the Menu one"): the Menu's pointer is gone, one pointer at most per visit (page load), and none while its callout
// would lie over a title or a control (OnboardingPointers `coversControl`).
export const POINTER_ORDER: PointerId[] = ['bar', 'button', 'strip'];
export const POINTERS_KEY = 'bh_pointers_v1';
/** Round 60's card said what the bar and the Menu do: a device that saw it has seen those two. */
export const LEGACY_CONTROLS_HINT_KEY = 'bh_controls_hint_v1';
export const POINTERS_ALL_SEEN = 'all';

export const POINTER_TEXT: Record<PointerId, { en: string; fr: string }> = {
  bar: { en: 'Tap to move around your bake', fr: 'Touchez pour naviguer dans votre fournée' },
  button: { en: 'This button follows your bake: it takes you to what’s due', fr: 'Ce bouton suit votre fournée : il vous mène à l’étape du moment' },
  strip: { en: 'Where your dough is now — the dot is now', fr: 'Où en est votre pâte — le point, c’est maintenant' },
};
/** What each pointer points at (its accessible name says it before the sentence). */
export const POINTER_SUBJECT: Record<PointerId, { en: string; fr: string }> = {
  bar: { en: 'Your bake', fr: 'Votre fournée' },
  button: { en: 'The button below', fr: 'Le bouton ci-dessous' },
  strip: { en: 'Your dough', fr: 'Votre pâte' },
};

export function readSeenPointers(raw: string | null, legacy: string | null): Set<PointerId> {
  const seen = new Set<PointerId>();
  if (raw === POINTERS_ALL_SEEN) POINTER_ORDER.forEach(id => seen.add(id));
  else if (raw) {
    try { const list = JSON.parse(raw); if (Array.isArray(list)) for (const id of list) if (POINTER_ORDER.includes(id)) seen.add(id); } catch { /* a bad value counts as nothing seen */ }
  }
  if (legacy === '1') seen.add('bar');
  return seen;
}

export function writeSeenPointers(seen: Set<PointerId>): string {
  return POINTER_ORDER.every(id => seen.has(id)) ? POINTERS_ALL_SEEN : JSON.stringify(POINTER_ORDER.filter(id => seen.has(id)));
}

/** The pointer to show now: the first in order that is wanted here and not seen. */
export function nextPointer(wanted: Partial<Record<PointerId, boolean>>, seen: Set<PointerId>): PointerId | null {
  for (const id of POINTER_ORDER) {
    if (seen.has(id) || !wanted[id]) continue;
    return id;
  }
  return null;
}

export type Rect = { left: number; top: number; width: number; height: number };
export type PointerPlace = { left: number; width: number; top?: number; bottom?: number; side: 'below' | 'above'; arrowX: number };

/** Where the callout goes: below an anchor in the top half of the screen, above one in the bottom half; centred on the
 * point it aims at (`aimX`, else the anchor's centre), kept 8 px inside the screen; the arrow on that point. */
export function placePointer(anchor: Rect, vw: number, vh: number, opts: { maxWidth?: number; gap?: number; aimX?: number; side?: 'below' | 'above' } = {}): PointerPlace {
  const margin = 8, gap = opts.gap ?? 10;
  const width = Math.max(0, Math.min(opts.maxWidth ?? 360, vw - 2 * margin));
  const aim = opts.aimX ?? anchor.left + anchor.width / 2;
  const left = Math.min(Math.max(margin, aim - width / 2), Math.max(margin, vw - margin - width));
  const arrowX = Math.min(Math.max(16, aim - left), Math.max(16, width - 16));
  const below = opts.side ? opts.side === 'below' : anchor.top + anchor.height / 2 < vh / 2;
  return below
    ? { left, width, top: anchor.top + anchor.height + gap, side: 'below', arrowX }
    : { left, width, bottom: vh - anchor.top + gap, side: 'above', arrowX };
}
