import { breadNoun } from './breadNames';

/** A bake's name until the baker names it: what is made (a pizza by its style).
 *  The Recipe's title, the rating sheet and the home rows all use it (20 Nov 2026 round 6: one name per bake). */
export function bakeTitleName(bakeType: string | null, styleKey: string | null, count: number, bakeHour: number | undefined, fr: boolean, styleName: string): string {
  if (bakeType === 'bread') {
    const noun = breadNoun(styleKey, count, fr);
    return ['pain', 'pains', 'loaf', 'loaves'].includes(noun) ? (styleName || (fr ? 'Pain' : 'Bread')) : noun.charAt(0).toUpperCase() + noun.slice(1);
  }
  // Owner (16 Dec, round 67 item 08, supersedes round 9's meal name, A6): a pizza bake is named by its style ("Roman tray
  // pizza" / « Romaine sur plaque »); a name the baker typed is kept by the callers. `bakeHour` no longer names it.
  void bakeHour;
  return styleName || 'Pizza';
}
