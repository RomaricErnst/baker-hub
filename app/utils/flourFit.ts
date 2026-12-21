// Round 58 (3, 4): how long a flour holds, from the mills' own tables, for the catalogue card's tag and the one line
// under a chosen flour that is much stronger or weaker than the style's usual one. Guidance only: the engine's
// fermentation tolerance is ftmFromW (data.ts) and is not read from here.
import type { FlourEntry } from '../../lib/flourDatabase';

/** Molini Lario, GranPizza range 2026 (mill), cold leavening at 4–6 °C by W: W 190 18–36 h, W 250 24–48 h,
 *  W 275 24–48 h, W 300 36–60 h, W 320 36–72 h, W 330 48–72 h, W 380 more than 60 h; the upper end of W 380 from
 *  Grandi Molini Italiani (mill): W 370 "up to 5 days" in the fridge. Read as straight lines, flat outside. */
const COLD_LADDER: [number, number, number][] = [[190, 18, 36], [250, 24, 48], [275, 24, 48], [300, 36, 60], [320, 36, 72], [330, 48, 72], [380, 60, 120]];
export function coldHoldFromW(w: number): [number, number] {
  const pts = COLD_LADDER;
  if (w <= pts[0][0]) return [pts[0][1], pts[0][2]];
  for (let i = 1; i < pts.length; i++) {
    if (w <= pts[i][0]) {
      const [w0, a0, b0] = pts[i - 1], [w1, a1, b1] = pts[i], f = (w - w0) / (w1 - w0);
      return [Math.round(a0 + (a1 - a0) * f), Math.round(b0 + (b1 - b0) * f)];
    }
  }
  const last = pts[pts.length - 1];
  return [last[1], last[2]];
}
// Round 89: rise hours count only from the mill (durationEvidence's rule); an importer's or a retailer's never do.
const sourced = (e: FlourEntry, f: string) => e.sourcing?.[f]?.tier === 'mill';

/** The cold hours a product holds: its own published cold hours when its mill (or a specialist) gives them, else the
 *  mill ladder read at its W (published, else the catalogue's estimate: a tag, never the engine). */
export function coldHold(entry: FlourEntry, w: number | null): [number, number] | null {
  const own = entry.riseColdH as [number, number] | undefined;
  if (own && sourced(entry, 'riseColdH')) return [own[0], Math.max(own[1], own[0])];
  const upTo = entry.riseColdUpToH as number | undefined;
  if (typeof upTo === 'number' && sourced(entry, 'riseColdUpToH')) return [0, upTo];
  return typeof w === 'number' && Number.isFinite(w) ? coldHoldFromW(w) : null;
}

/** A flour this strong is made for a long cold rise: AVPN puts strong flours at W 280–350; Molini Lario's W 350 is a
 *  biga flour and its W 380 holds more than 60 h cold; Grandi Molini's W 370, 20–24 h at room temperature, up to
 *  5 days cold; Caputo Manitoba Oro (W 360–380) is "to support long leavening times". */
export const STRONG_W = 350;
/** Under W 200 a flour is weak (AVPN 180–200): Molini Lario's W 190 holds 18–36 h cold, Grandi Molini's W 210 5–8 h. */
export const WEAK_W = 200;
export const LONG_COLD_H = 48;

/** The card tag against the plan (null: say what the flour holds, as before). 'less': the plan's cold outlasts what the
 *  mills give this W; 'longer': a strong flour (stated W ≥ 350) on a plan shorter than 48 h in the fridge. */
export function planFit(entry: FlourEntry, w: number | null, stated: boolean, planColdH: number | null): 'fits' | 'less' | 'longer' | null {
  if (planColdH == null) return null;
  if (planColdH < 6) return 'fits';
  const hold = coldHold(entry, w);
  if (!hold) return null;
  if (planColdH > hold[1] + 0.5) return 'less';
  if (stated && typeof w === 'number' && w >= STRONG_W && planColdH < LONG_COLD_H) return 'longer';
  return 'fits';
}

/** One chosen flour against the style's usual one (pizza styles: their 00, W 250 on the type): 'strong' at a stated
 *  W of 350 or more, 'weak' under 200, else null. */
export function strengthVsStyle(w: number | null | undefined, stated: boolean, pizza: boolean): 'strong' | 'weak' | null {
  if (!pizza || !stated || typeof w !== 'number' || !Number.isFinite(w)) return null;
  return w >= STRONG_W ? 'strong' : w < WEAK_W ? 'weak' : null;
}
