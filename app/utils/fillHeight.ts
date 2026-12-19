/**
 * Round 80 (owner, 19 Dec 2026): a screen designed to fit one view gives its spare height to its pictures, never to
 * empty bands. The growth is measured from the space actually left, never estimated with a constant: the visual
 * viewport's height, minus where the block starts and what follows it, minus the block's content at today's picture
 * sizes. Today's sizes are the minimum (a small screen is unchanged) and a cap keeps photos from becoming posters.
 */
export interface FillInput {
  /** The visual viewport height the screen was last sized for (see `shouldRefit`). */
  viewportH: number;
  /** The block's top in document coordinates. */
  blockTop: number;
  /** Space the page keeps below the block's content (margins and padding after it). */
  bottomMargin: number;
  /** The block's content height, measured with the pictures at `current`. */
  contentH: number;
  /** Each picture area's current height. */
  current: number;
  /** How many picture areas share the spare height (each gets an equal part). */
  count: number;
  /** Today's size: never smaller. */
  min: number;
  /** Never larger. */
  cap: number;
}

/** Each picture area's height: the space left split equally, clamped to [min, cap], whole pixels. */
export function fillPictureHeight(i: FillInput): number {
  const count = Math.max(1, i.count);
  const fixed = i.contentH - count * i.current; // everything in the block but its pictures
  const room = i.viewportH - i.blockTop - i.bottomMargin - fixed;
  const each = Math.floor(room / count);
  if (!Number.isFinite(each)) return i.min;
  return Math.max(i.min, Math.min(i.cap, each));
}

/** Phone widths only: from 700 px the desktop layout keeps its sizes. */
export const FILL_MAX_WIDTH = 699;

/** A height change smaller than this is a toolbar collapsing while the baker scrolls, never a reason to resize. */
export const FILL_REFIT_DELTA = 100;

/** Re-measure only on a width change or a height change over 100 px (rotation, entering standalone). */
export function shouldRefit(prev: { w: number; h: number } | null, next: { w: number; h: number }): boolean {
  if (!prev) return true;
  return Math.abs(next.w - prev.w) >= 1 || Math.abs(next.h - prev.h) > FILL_REFIT_DELTA;
}

/** Home's photo strips (round 80): today's 88 px (68 px with a bake above) up to 200 px each. The spec asked for about
 *  180 px; at 393 × 852 with no bake 180 px still left 19 % of the screen empty below the cards (the 15 % rule), and
 *  200 px is the smallest round cap that meets it (EN 14 %, FR 12 %). */
export const HOME_STRIP_MIN = 88;
export const HOME_STRIP_MIN_COMPACT = 68;
export const HOME_STRIP_CAP = 200;
