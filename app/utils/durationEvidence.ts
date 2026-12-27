// Round 87 (owner decision C, 20 Dec 2026): how long a catalogue flour holds in the fridge, from evidence only. ONE function
// decides both the group a product sits in under a duration chip and the tag on its card, so the two never disagree.
// Green is kept for the product's OWN published cold hours covering what is asked; a W read through the mill ladder
// (Molini Lario's table, flourFit.ts) is an estimate and never green. Display only: the engine reads none of this.
import { publishedW, type FlourEntry } from '@/lib/flourDatabase';
import { coldHoldFromW, STRONG_W, LONG_COLD_H } from './flourFit';
import { formatPlanDuration } from './duration';

/** The two duration chips (round 87 dropped "Same day": every flour can do a same-day rise). */
export type DurationChip = 'overnight' | 'days';
/** The cold rest each chip asks, defined once for the catalogue: a night 12–24 h; 2–3 days 48–72 h. */
export const CHIP_WINDOW: Record<DurationChip, [number, number]> = { overnight: [12, 24], days: [48, 72] };
/** What is judged: a chip's window (the list's groups), or the plan's dough in the fridge (its own hours, never the
 *  preferment's) with the preferment it uses. */
export type DurationAsk = { chip: DurationChip } | { coldH: number; preferment?: 'poolish' | 'biga' | null };
export type DurationGroup = 'published' | 'estimated' | 'unknown';
export type DurationKind =
  | 'published'        // own published cold hours cover it: the only green
  | 'direct-only'      // own hours cover the plan's dough, but they are a direct dough's and the plan has a poolish/biga
  | 'published-short'  // own cold hours end before it
  | 'published-long'   // own cold hours start after it
  | 'total-short'      // the mill's total hours (room or cold unstated) end before it
  | 'estimated'        // the W ladder covers it
  | 'estimated-short'  // the W ladder ends before it
  | 'estimated-longer' // a stated W ≥ 350 on a plan under 48 h in the fridge (round 58)
  | 'unknown'          // no W, no hours
  | 'none';            // nothing to judge (a plan with no fridge spell)
export type DurationEvidence = {
  group: DurationGroup; kind: DurationKind; green: boolean;
  /** The product's own published cold hours ([0, X] for "up to X h"). */
  own: [number, number] | null; upTo: boolean;
  /** The mill's total hours, storage unstated. */
  total: [number, number] | null;
  /** The W read (published, else the catalogue's estimate) and what the ladder gives it. */
  w: number | null; wStated: boolean; ladder: [number, number] | null;
};

// Round 89 (owner decisions 1 and 3): rise hours count only from the mill, its own page or sheet (Petra's sheet as its
// distributor quotes it included); an importer's or a retailer's hours that cite no mill sheet are never published.
const sourced = (e: FlourEntry, f: string) => e.sourcing?.[f]?.tier === 'mill';
/** The W the catalogue shows (a range's middle, else the figure), published or estimated alike. */
const shownW = (f: FlourEntry): number | null => f.wRange ? Math.round((f.wRange[0] + f.wRange[1]) / 2) : f.w ?? null;

/** The evidence a product carries, before anything is asked of it. */
export function durationFacts(entry: FlourEntry) {
  const cold = entry.riseColdH as [number, number] | undefined;
  const upToH = entry.riseColdUpToH as number | undefined;
  const own: [number, number] | null = cold && sourced(entry, 'riseColdH') ? [cold[0], Math.max(cold[0], cold[1])]
    : typeof upToH === 'number' && sourced(entry, 'riseColdUpToH') ? [0, upToH] : null;
  const upTo = !!own && !(cold && sourced(entry, 'riseColdH'));
  const tot = entry.riseTotalH as [number, number] | undefined;
  const total: [number, number] | null = tot && sourced(entry, 'riseTotalH') ? [tot[0], Math.max(tot[0], tot[1])] : null;
  const stated = publishedW(entry), w = stated ?? shownW(entry);
  return { own, upTo, total, w, wStated: stated != null, ladder: w != null ? coldHoldFromW(w) : null };
}

export function durationEvidence(entry: FlourEntry, ask: DurationAsk): DurationEvidence {
  const facts = durationFacts(entry), { own, total, w, wStated, ladder } = facts;
  const out = (kind: DurationKind, group?: DurationGroup): DurationEvidence =>
    ({ ...facts, kind, green: kind === 'published', group: group ?? (kind === 'published' ? 'published' : w != null ? 'estimated' : 'unknown') });
  if ('chip' in ask) {
    const [from, to] = CHIP_WINDOW[ask.chip];
    // Published for the window: the product's own cold hours overlap it (GMP Froment 00234's 10–15 h is a night).
    if (own && own[0] <= to && own[1] >= from) return out('published');
    if (own && own[1] < from) return out('published-short');
    if (own && own[0] > to) return out('published-long');
    if (!own && total && total[1] < to) return out('total-short');
    if (ladder) return out(ladder[1] < from ? 'estimated-short' : 'estimated');
    return out('unknown');
  }
  const h = ask.coldH;
  // A plan with no fridge spell asks nothing of how long the flour holds cold.
  if (!(h >= 6)) return out('none');
  if (own) {
    if (h > own[1] + 0.5) return out('published-short');
    if (h < own[0] - 0.5) return out('published-long');
    // The mill's hours are for its own method, a direct dough: they do not vouch for a poolish's or biga's plan.
    return out(ask.preferment ? 'direct-only' : 'published');
  }
  if (total && h > total[1] + 0.5) return out('total-short');
  if (ladder) {
    if (h > ladder[1] + 0.5) return out('estimated-short');
    if (wStated && w != null && w >= STRONG_W && h < LONG_COLD_H) return out('estimated-longer');
    return out('estimated');
  }
  return out('unknown');
}

const hrs = (h: number) => formatPlanDuration(h, 'en').replace(/ /g, '\u00a0');
const span = (r: [number, number]) => (r[0] === r[1] ? `${r[0]}` : `${r[0]}–${r[1]}`) + '\u00a0h';

/** Round 120 (C3): the tags that say the flour suits the plan as it is. */
export const claimsPlan = (kind: DurationKind) => kind === 'published' || kind === 'direct-only' || kind === 'estimated' || kind === 'estimated-longer';

/** The card's tag: the same evidence, in words. null: no tag. `afterColdH`: the plan's fridge hours once updated for this
 *  flour, when the planner shortens them: the tag then says that, never that the flour holds the plan. */
export function durationBadge(ev: DurationEvidence, ask: DurationAsk, locale: string, afterColdH: number | null = null): { text: string; green: boolean } | null {
  const fr = locale === 'fr', chip = 'chip' in ask ? ask.chip : null;
  const own = ev.own, fridge = own ? (ev.upTo ? (fr ? `frigo jusqu’à ${own[1]}\u00a0h` : `fridge up to ${own[1]}\u00a0h`) : (fr ? `frigo ${span(own)}` : `fridge ${span(own)}`)) : '';
  const plan = 'coldH' in ask ? hrs(ask.coldH) : '';
  const t = (text: string) => ({ text, green: ev.green });
  if (afterColdH !== null && 'coldH' in ask && claimsPlan(ev.kind) && ask.coldH - afterColdH >= 0.25 && hrs(afterColdH) !== plan) {
    const text = afterColdH > 0 ? (fr ? `Raccourcirait votre planning · frigo ${hrs(afterColdH)} au lieu de ${plan}` : `Would shorten your plan · fridge ${hrs(afterColdH)}, not ${plan}`)
      : (fr ? 'Raccourcirait votre planning · sans frigo' : 'Would shorten your plan · no fridge');
    return { text, green: false };
  }
  switch (ev.kind) {
    case 'none': return null;
    case 'published': return t(chip ? (fr ? `Publié · ${fridge}` : `Published · ${fridge}`) : (fr ? `Publié pour ce planning · ${fridge}` : `Published for this plan · ${fridge}`));
    case 'direct-only': { const biga = 'preferment' in ask && ask.preferment === 'biga';
      return t(fr ? `Publié pour une pâte directe, pas ${biga ? 'une biga' : 'un poolish'}` : `Published for a direct dough, not a ${biga ? 'biga' : 'poolish'}`); }
    case 'published-short': return t(chip ? (fr ? `Publié jusqu’à ${own![1]}\u00a0h au frigo` : `Published up to ${own![1]}\u00a0h in the fridge`)
      : (fr ? `Publié jusqu’à ${own![1]}\u00a0h au frigo\u202f; votre planning en a ${plan}` : `Published up to ${own![1]}\u00a0h in the fridge; your plan has ${plan}`));
    case 'published-long': return t(chip ? (fr ? `Publié pour ${span(own!)} au frigo` : `Published for ${span(own!)} in the fridge`)
      : (fr ? `Publié pour ${span(own!)} au froid\u202f; votre planning en prévoit ${plan}` : `Published for ${span(own!)} in the fridge; your plan has ${plan}`)); // owner, 21 Dec: neutral, never a fault
    case 'total-short': return t(chip ? (fr ? `Le moulin indique ${span(ev.total!)}` : `The mill gives ${span(ev.total!)}`)
      : (fr ? `Le moulin indique ${span(ev.total!)}\u202f; votre planning est plus long` : `The mill gives ${span(ev.total!)}; your plan is longer`));
    case 'estimated': return t(chip === 'overnight' ? (fr ? 'Devrait tenir une nuit (estimation)' : 'Estimated to hold a night')
      : chip === 'days' ? (fr ? 'Devrait tenir 2–3 jours (estimation)' : 'Estimated to hold 2–3 days')
      : (fr ? `Devrait tenir ce planning (estimation) · frigo ${plan}` : `Estimated to hold this plan · fridge ${plan}`));
    case 'estimated-short': return t(chip ? (fr ? 'Devrait tenir moins de 2–3 jours (estimation)' : 'Estimated to hold less than 2–3 days')
      : (fr ? 'Devrait tenir moins que votre planning (estimation)' : 'Estimated to hold less than your plan'));
    case 'estimated-longer': return t(fr ? 'Faite pour une pousse plus longue que votre planning' : 'Made for a longer rise than your plan');
    case 'unknown': return t(fr ? 'Durée inconnue' : 'Duration unknown');
  }
}

/** The list's group headings and empty line. */
export function durationGroupTitle(group: DurationGroup, chip: DurationChip, n: number, locale: string, short = false): string {
  const fr = locale === 'fr';
  if (group === 'published') return chip === 'overnight'
    ? (fr ? (short ? `Publiée pour une nuit (${n})` : `Durée publiée pour une nuit au froid (${n})`) : (short ? `Published for a night (${n})` : `Published for a night in the fridge (${n})`))
    : (fr ? (short ? `Publiée pour 2–3 jours (${n})` : `Durée publiée pour 2–3 jours au froid (${n})`) : (short ? `Published for 2–3 days (${n})` : `Published for 2–3 days in the fridge (${n})`));
  // Round 90 (3): the rows' own tags say what each carries (an estimate, the mill's unstated rise time, published hours
  // for another window); the heading only says they are the rest.
  if (group === 'estimated') return fr ? `Autres résultats (${n})` : `Other results (${n})`;
  return fr ? `Durée inconnue (${n})` : `Duration unknown (${n})`;
}
export function durationNoMatch(chip: DurationChip, locale: string): string {
  const fr = locale === 'fr';
  return chip === 'overnight' ? (fr ? 'Aucune correspondance vérifiée pour une nuit au froid' : 'No verified overnight match')
    : (fr ? 'Aucune correspondance vérifiée pour 2–3 jours au froid' : 'No verified match for 2–3 days in the fridge');
}
/** "Show all T65 results (20)" with the query's word, else "Show all results (n)"; the short form for a narrow line. */
export function durationShowAll(query: string, n: number, locale: string): string[] {
  const fr = locale === 'fr', q = query.trim();
  const full = q ? (fr ? `Afficher tous les résultats ${q} (${n})` : `Show all ${q} results (${n})`) : (fr ? `Afficher tous les résultats (${n})` : `Show all results (${n})`);
  return [full, fr ? `Tout afficher (${n})` : `Show all (${n})`];
}
export function durationChipLabel(chip: DurationChip, locale: string): string {
  const fr = locale === 'fr';
  return chip === 'overnight' ? (fr ? 'Une nuit' : 'Overnight') : (fr ? '2–3 jours' : '2–3 days');
}

/** Details: the estimate in words, only where the product has no own cold hours and a W. For a direct dough: with a poolish
 *  or biga the planner stops sooner (`prefermentLimitLine` in prefermentLimit.ts; round 113, p3 F2). */
export function durationEstimateLine(entry: FlourEntry, locale: string): string | null {
  const f = durationFacts(entry), fr = locale === 'fr';
  if (f.own || !f.ladder || f.w == null) return null;
  const w = f.wStated ? `W\u00a0${f.w}` : `W\u00a0~${f.w}`, r = `${f.ladder[0]}–${f.ladder[1]}\u00a0h`;
  return fr ? `Estimation\u202f: environ ${r} au frigo pour une pâte directe, d’après ${w} (table de Molini Lario). Non publiée pour cette farine.`
    : `Estimated: about ${r} in the fridge for a direct dough, from ${w} (Molini Lario’s table). Not published for this flour.`;
}

/** Round 89 (owner decision 3): hours an importer or a retailer gives without citing a mill sheet, kept in Details with
 *  their origin ("Importer: 1–3 days at 0–4 °C"); they never count as published. */
function sellerLines(entry: FlourEntry, locale: string): { text: string; field: string; kind: string }[] {
  const fr = locale === 'fr', out: { text: string; field: string; kind: string }[] = [];
  for (const field of ['riseColdH', 'riseColdUpToH', 'riseRoomH', 'riseTotalH']) {
    const src = entry.sourcing?.[field], v = entry[field] as [number, number] | number | undefined;
    if (!src || (src.tier !== 'importer' && src.tier !== 'retailer') || v == null) continue;
    const upTo = typeof v === 'number', r: [number, number] = typeof v === 'number' ? [v, v] : [v[0], Math.max(v[0], v[1])];
    const days = src.unit === 'days', n = (h: number) => days ? h / 24 : h;
    const amount = days
      ? (r[0] === r[1] ? `${n(r[1])}\u00a0${fr ? (n(r[1]) > 1 ? 'jours' : 'jour') : (n(r[1]) > 1 ? 'days' : 'day')}` : fr ? `${n(r[0])} à ${n(r[1])}\u00a0jours` : `${n(r[0])}–\u2060${n(r[1])}\u00a0days`)
      : span(r).replace('–', '–\u2060');
    const dur = upTo ? (fr ? `jusqu’à ${amount}` : `up to ${amount}`) : amount;
    // A range never breaks after its dash (« 0–⁠4 °C » wrapped at 320 px): a word joiner holds it together.
    const t = src.tempC ? (src.tempC[0] === src.tempC[1] ? `${src.tempC[0]}\u00a0°C` : `${src.tempC[0]}–\u2060${src.tempC[1]}\u00a0°C`) : null;
    const what = field === 'riseRoomH' ? (fr ? `température ambiante ${dur}` : `room temperature ${dur}`)
      : field === 'riseTotalH' ? (fr ? `${dur} (ambiante ou frigo non précisé)` : `${dur} (room or fridge not stated)`)
      : t ? (fr ? `${dur} à ${t}` : `${dur} at ${t}`) : (fr ? `frigo ${dur}` : `fridge ${dur}`);
    const who = src.tier === 'importer' ? (fr ? 'Importateur' : 'Importer') : (fr ? 'Revendeur' : 'Retailer');
    out.push({ kind: `${src.tier}-${field}`, field, text: fr ? `${who}\u202f: ${what}` : `${who}: ${what}` });
  }
  return out;
}

const VAGUE_USES = ['long_ferment', 'long_fermentation', 'long_cold', 'cold', 'cold_proof', 'medium_long'];
/** A second statement by the same mill that does not agree with the hours it publishes (`sourcing[field].other`, with
 *  the phrase in both languages). */
type OtherSay = { value?: unknown; source?: string; quote?: string; phrase?: { en: string; fr: string } };
/** Details: the rise as the catalogue knows it, one line per fact, each with the field whose source it shows. */
export function durationDetailLines(entry: FlourEntry, locale: string): { text: string; field?: string; kind: string }[] {
  const fr = locale === 'fr', f = durationFacts(entry), lines: { text: string; field?: string; kind: string }[] = [];
  if (f.own) lines.push({ kind: 'cold', field: f.upTo ? 'riseColdUpToH' : 'riseColdH', text: f.upTo ? (fr ? `Frigo jusqu’à ${f.own[1]}\u00a0h` : `Fridge up to ${f.own[1]}\u00a0h`) : (fr ? `Frigo ${span(f.own)}` : `Fridge ${span(f.own)}`) });
  const room = entry.riseRoomH as [number, number] | undefined;
  if (room && sourced(entry, 'riseRoomH')) lines.push({ kind: 'room', field: 'riseRoomH', text: fr ? `Température ambiante ${span(room)}` : `Room temperature ${span(room)}` });
  if (f.total) {
    const other = ((entry.sourcing?.riseTotalH?.other ?? []) as OtherSay[]).find(o => o.phrase);
    lines.push({ kind: other ? 'conflict' : 'total', field: 'riseTotalH', text: other
      ? (fr ? `Le moulin indique ${span(f.total)} de pousse\u202f; sa page produit parle aussi de «\u00a0${other.phrase!.fr}\u00a0».` : `The mill gives ${span(f.total)} of rising; its product page also says “${other.phrase!.en}”.`)
      : (fr ? `Moulin\u202f: ${span(f.total)} (ambiante ou frigo non précisé)` : `Mill: ${span(f.total)} (room or fridge not stated)`) });
  }
  lines.push(...sellerLines(entry, locale));
  const est = durationEstimateLine(entry, locale);
  if (est) lines.push({ kind: 'estimate', text: est });
  const uses = sourced(entry, 'usesPublished') ? (entry.usesPublished ?? []) : [];
  if (!f.own && uses.some(u => VAGUE_USES.includes(u))) lines.push({ kind: 'vague', field: 'usesPublished', text: fr ? 'Le moulin la destine aux longues fermentations, sans durée.' : 'The mill describes it for long fermentation, without hours.' });
  if (!lines.length && f.w == null) lines.push({ kind: 'unknown', text: fr ? 'Durée inconnue\u202f: le moulin ne publie ni W ni temps de pousse.' : 'Duration unknown: the mill publishes neither W nor rise times.' });
  return lines;
}
