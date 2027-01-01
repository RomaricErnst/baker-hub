// Round 35 (owner): the profile's "Usual oven" / « Four habituel ».
// Custom preselects it (before last time's oven) and never counts it as answered; Simple bakes in it only when it is
// not a standard home oven, and says so in one quiet line on the bake-time screen ("Baking in your pizza oven · Change").
// An oven known only from a past bake (bh_last_equipment_v1) never applies in Simple.
import { OVEN_TYPES, BREAD_OVEN_TYPES } from '../data';

export const STANDARD_OVENS = ['home_oven_standard', 'standard_bread'] as const;

export function isStandardOven(oven: string | null | undefined): boolean {
  return !!oven && (STANDARD_OVENS as readonly string[]).includes(oven);
}

type UsualOvenProfile = { ovenType?: string | null; ovenTypePizza?: string | null; ovenTypeBread?: string | null } | null | undefined;

/** The profile's usual oven for this family, if it names one of the family's ovens. */
export function usualOvenFor(profile: UsualOvenProfile, bakeType: string | null | undefined): string | null {
  if (!profile || !bakeType) return null;
  const oven = (bakeType === 'bread' ? profile.ovenTypeBread : profile.ovenTypePizza) ?? profile.ovenType;
  const pool = bakeType === 'bread' ? BREAD_OVEN_TYPES : OVEN_TYPES;
  return oven && oven in pool ? oven : null;
}

/** The usual oven Simple bakes in: only a non-standard one (a standard home oven is Simple's own default). */
export function simpleUsualOvenFor(profile: UsualOvenProfile, bakeType: string | null | undefined): string | null {
  const oven = usualOvenFor(profile, bakeType);
  return oven && !isStandardOven(oven) ? oven : null;
}

// The oven's own name, in the running text of one line that fits 320 px in both languages.
const LINE_NAMES: Record<string, [string, string]> = {
  pizza_oven: ['pizza oven', 'four à pizza'],
  home_oven_steel: ['oven + stone', 'four + pierre'],
  home_oven_standard: ['home oven', 'four'],
  electric_pizza: ['electric pizza oven', 'four électrique'],
  griddle: ['pan', 'poêle'],
  wood_fired: ['wood-fired oven', 'four à bois'],
  dutch_oven: ['Dutch oven', 'cocotte'],
  home_oven_stone_bread: ['oven + stone', 'four + pierre'],
  steam_oven: ['steam oven', 'four vapeur'],
  standard_bread: ['home oven', 'four'],
};

export function ovenLineName(oven: string, fr: boolean): string {
  const names = LINE_NAMES[oven];
  if (names) return names[fr ? 1 : 0];
  const data = (OVEN_TYPES as Record<string, { name: string; nameFr: string }>)[oven] ?? (BREAD_OVEN_TYPES as Record<string, { name: string; nameFr: string }>)[oven];
  return data ? (fr ? data.nameFr : data.name).toLowerCase() : oven;
}

/** "Pizza oven" / « Four à pizza ». Round 146: the name alone, as the kneading stands beside it on the same line. */
export function usualOvenLine(oven: string, fr: boolean): string {
  const name = ovenLineName(oven, fr);
  return name[0].toUpperCase() + name.slice(1);
}

/** Round 105: the oven Simple assumed, said once on the bake-time screen ("Home oven, on a tray"). A pizza in the
 *  standard oven bakes on a tray (the guide's own method); any other oven reads as the chosen one does. */
export function assumedOvenLine(oven: string, fr: boolean): string {
  if (oven === 'home_oven_standard') return fr ? 'Four et plaque' : 'Home oven, on a tray';
  return usualOvenLine(oven, fr);
}

/** Round 146: how the dough is kneaded, beside the oven. */
export function mixerLine(mixer: string, fr: boolean): string {
  return mixer === 'stand' ? (fr ? 'robot' : 'stand mixer') : mixer === 'spiral' ? (fr ? 'pétrin' : 'spiral mixer') : mixer === 'no_knead' ? (fr ? 'sans pétrir' : 'no-knead') : (fr ? 'à la main' : 'by hand');
}

/** Round 101 (6): the oven Bake again starts in, when it is not the previous bake's. A Simple bake whose oven was
 *  only assumed (the standard home oven, never picked with "Change") bakes again in the usual oven saved since, as a
 *  new bake does; an oven the baker chose for that bake, in Custom or with "Change", is kept (null). `allowed`: the
 *  ovens the style can bake in. */
export function rebakeUsualOven(previous: { tab?: string | null; ovenType?: string | null; simpleOvenChanged?: boolean } | null | undefined,
  profile: UsualOvenProfile, bakeType: string | null | undefined, allowed?: readonly string[]): string | null {
  if (!previous || previous.tab !== 'simple' || previous.simpleOvenChanged) return null;
  if (previous.ovenType && !isStandardOven(previous.ovenType)) return null;
  const usual = simpleUsualOvenFor(profile, bakeType);
  return usual && (!allowed || allowed.includes(usual)) ? usual : null;
}
