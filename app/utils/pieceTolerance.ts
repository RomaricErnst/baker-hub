// Round 84 (owner, D2): unequal pieces are judged against the piece's own weight, never a fixed ±10 g. A practical
// tolerance of about ±4 %, rounded to 5 g (at least 5 g): 260 g → 250–270 g, 320 g → 305–335 g, 600 g → 575–625 g.
import type { FaqEntry } from '../lib/guideFaq';

export function pieceTolerance(weightG: number): { lo: number; hi: number } {
  const w = Math.round(weightG);
  const d = Math.max(5, Math.round((w * 0.04) / 5) * 5);
  return { lo: w - d, hi: w + d };
}

/** The "pieces are not equal weight" answer for this bake (`fmt` writes a weight in the reader's units). */
export function pieceWeightAnswer(q: FaqEntry['q'], weightG: number, balls: boolean, metric: boolean, fmt: (g: number, fr: boolean) => string): FaqEntry {
  const w = Math.round(weightG);
  const { lo, hi } = pieceTolerance(w);
  // One unit for the range ("8.8–9.5 oz"), as the metric one ("250–270 g").
  const pair = (fr: boolean) => { const a = fmt(lo, fr), b = fmt(hi, fr); const unit = (x: string) => x.replace(/^[\d.,\s\u00a0\u202f]+/, ''); return unit(a) === unit(b) ? [a.slice(0, a.length - unit(a).length).trim(), b] : [a, b]; };
  const range = (fr: boolean) => metric ? (fr ? `${lo} à ${hi}\u00a0g` : `${lo}–${hi} g`) : (fr ? pair(fr).join(' à ') : pair(fr).join('–'));
  return {
    q,
    a: {
      en: `For ${fmt(w, false)} ${balls ? 'balls' : 'pieces'}, aim for roughly ${range(false)}. Bigger gaps mean uneven bake times: take a little dough from the heavy ones and press it into the seam of the light ones.`,
      fr: `Pour des pâtons de ${fmt(w, true)}, visez environ ${range(true)}. Au-delà, la cuisson devient inégale : prélevez un peu des gros et soudez-le sous les petits.`,
    },
  };
}
