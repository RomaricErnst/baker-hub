// One jar, two bakes (20 Nov 2026 retention round 7, B5, Priya: two live sourdough bakes each planned their own
// feeds of the same starter). When another live sourdough bake on this device feeds the jar for its levain close
// enough that one feed is ready for both mixes, the two bakes build their levain from that one feed: sized for
// both, said once with both amounts, and the later bake's starter steps follow the earlier bake's plan.
// Nothing with one bake (owner's rule B): with no other bake the caller never calls this, and a null result
// leaves the plan as it is.
import { mixNearPeak, getStarterFridgeWarmupH } from './starterPeak';
import { starterBuild } from './starterBuild';
import { roundToQuarter } from './units';

/** One bake's levain build: its pre-mix feed (time, peak, ratio), its mix and the levain its dough takes. */
export interface StarterUse {
  id: string;
  /** "the campagne", "the baguettes": lower-case, as it reads inside a sentence. */
  name: string;
  feedAt: number;
  peakAt: number;
  mixAt: number;
  ratio: number;
  /** recipe.sourdough.starterGramsMid / Max: the levain the dough takes (starterBuild's inputs). */
  need: { mid: number; max: number };
  /** When the bake was planned (its journal entry's createdAt): once the earlier feed's time has passed, the pair
   *  still shares it only when both bakes were planned before it (round 8: the share held only until the feed). */
  createdAt?: number;
  /** The bake time (ms): two bakes of the same name are told apart by it in the feed line (round 9, S7). */
  bakeAt?: number;
  /** The bake's starter steps (saved events) and recorded feeds, so the bake that follows shows the jar's steps
   *  and either bake's tick carries to the other (round 8, S6). Not used to decide the pair. */
  events?: readonly JarEvent[];
  records?: readonly JarRecord[];
  /** Every feed the bake plans before its mix (refresh, intermediate, pre-mix): a feed of the jar at the same time as
   *  the other bake's pre-mix feed is that one feed (round 11). */
  feeds?: readonly { at: number; ratio: number }[];
  /** Round 77 (C): the bake's quantity ("2 loaves"): two bakes of one name at one time are told apart by it. */
  count?: string;
}
/** A saved starter step, in either shape (session: ms numbers; page: Dates). */
export type JarEvent = { kind: string; time: Date; isPast?: boolean; historicalStorage?: boolean; bellPeakTime?: Date; feedingRatio?: number; [key: string]: unknown };
export type JarRecord = { kind: 'refresh' | 'intermediate_refresh' | 'pre_mix'; plannedAt: number; actualAt: number; recordedAt: number; ratio: number; stated?: boolean };

export interface SharedStarterFeed {
  /** The one feed: the earlier bake's pre-mix feed. */
  at: number;
  peakAt: number;
  ratio: number;
  /** True when this bake's own feed is the one kept (its plan leads); false when it follows the other bake. */
  leads: boolean;
  /** The other bake of the pair (its StarterUse id). */
  otherId: string;
  /** What stays in the jar once both doughs have taken their levain. */
  keep: number;
  /** `grams`: the bake's part of the shared feed; `dough`: the levain its dough takes (round 69: what goes in the bowl). */
  first: { name: string; grams: number; bakeAt?: number; dough: number; count?: string };
  second: { name: string; grams: number; bakeAt?: number; dough: number; count?: string };
  build: { seed: number; flour: number; water: number; total: number };
  /** Round 66: the levain the leading bake's dough takes. The jar's feeds before the shared one are the leading bake's,
   *  sized for it: both bakes show them with these amounts (one number per feed). */
  leaderNeed: { mid: number; max: number };
}

/** The feed both bakes can use, or null. The earlier pre-mix feed is kept; the later bake shares it when its
 *  own mix falls in that feed's ready window (mixNearPeak: the solver's green band around the peak, from that
 *  feed's own rise). Both bakes compute the same pair, whichever is on screen. The pair holds while both mixes are
 *  ahead: before the shared feed, and after it when both bakes were planned before it (so a feed done for one
 *  bake alone is never claimed for two). */
export function sharedStarterFeedFor(own: StarterUse, others: readonly StarterUse[], now: number): SharedStarterFeed | null {
  // Round 77 (C, owner): a shared feed serves at most two bakes. With two or more other bakes the pairs are fixed over
  // the whole group (`starterPartners`), the same from every bake's view; a bake left out keeps its own feeds. With
  // zero or one other bake, as before (rule B).
  const rest = others.filter(o => o.id !== own.id);
  if (rest.length <= 1) return pairFeedFor(own, others, now);
  const partner = starterPartners([own, ...rest], now).get(own.id);
  const other = partner ? rest.find(o => o.id === partner) : undefined;
  return other ? pairFeedFor(own, [other], now) : null;
}

/** Round 77 (C): which bakes share a feed, at most two to a feed. The bakes in the order they were planned (createdAt,
 *  then bake time, then id); each takes the earliest-planned bake still free that it can share a feed with (the pair
 *  test is pairFeedFor's). Deterministic over the group, so every bake reads the same pairs. */
export function starterPartners(uses: readonly StarterUse[], now: number): Map<string, string> {
  const order = [...uses].sort((a, b) => (a.createdAt ?? Infinity) - (b.createdAt ?? Infinity) || (a.bakeAt ?? Infinity) - (b.bakeAt ?? Infinity) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const partners = new Map<string, string>();
  for (let i = 0; i < order.length; i++) {
    if (partners.has(order[i].id)) continue;
    for (let j = i + 1; j < order.length; j++) {
      if (partners.has(order[j].id) || !pairFeedFor(order[i], [order[j]], now)) continue;
      partners.set(order[i].id, order[j].id); partners.set(order[j].id, order[i].id);
      break;
    }
  }
  return partners;
}

/** The other bakes whose pre-mix feed is free to share: with two or more of them, a bake already paired with another
 *  (starterPartners) is left out, so a new bake never plans on a feed already shared (round 77, C). */
export function unpairedStarterUses(others: readonly StarterUse[], now: number, own?: StarterUse | null): StarterUse[] {
  if (others.length <= 1) return [...others];
  const partners = starterPartners(own ? [own, ...others.filter(o => o.id !== own.id)] : others, now);
  return others.filter(o => !partners.has(o.id) || partners.get(o.id) === own?.id);
}

function pairFeedFor(own: StarterUse, others: readonly StarterUse[], now: number): SharedStarterFeed | null {
  if (!(own.mixAt > now) || !(own.peakAt > own.feedAt)) return null;
  let best: { other: StarterUse; gap: number } | null = null;
  for (const other of others) {
    if (other.id === own.id || !(other.mixAt > now) || !(other.peakAt > other.feedAt)) continue;
    const ownFirst = feedsFirst(own, other);
    const [early, late] = ownFirst ? [own, other] : [other, own];
    const plannedBefore = (use: StarterUse) => use.createdAt != null && use.createdAt < early.feedAt;
    if (!(early.feedAt > now) && !(plannedBefore(early) && plannedBefore(late))) continue;
    const riseH = (early.peakAt - early.feedAt) / 3600000;
    if (!(late.mixAt > early.feedAt) || !mixNearPeak(late.mixAt, early.peakAt, riseH)) continue;
    const gap = Math.abs(other.feedAt - own.feedAt);
    if (!best || gap < best.gap) best = { other, gap };
  }
  if (!best) return sameFeedFor(own, others, now);
  const other = best.other;
  const leads = feedsFirst(own, other);
  const [early, late] = leads ? [own, other] : [other, own];
  const ratio = early.ratio;
  // Each dough's own build at the kept feed's ratio, then one feed of both.
  const a = starterBuild(early.need.mid, early.need.max, ratio), b = starterBuild(late.need.mid, late.need.max, ratio);
  const total = a.total + b.total;
  return {
    at: early.feedAt, peakAt: early.peakAt, ratio, leads, otherId: other.id,
    keep: Math.max(0, total - early.need.mid - late.need.mid),
    first: { name: early.name, grams: a.total, bakeAt: early.bakeAt, dough: early.need.mid, ...(early.count ? { count: early.count } : {}) }, second: { name: late.name, grams: b.total, bakeAt: late.bakeAt, dough: late.need.mid, ...(late.count ? { count: late.count } : {}) },
    build: { seed: a.seed + b.seed, flour: a.flour + b.flour, water: a.water + b.water, total },
    leaderNeed: early.need,
  };
}

/** Which of two bakes leads a shared feed: the earlier feed; at the same feed (round 66: the bake planned second builds
 *  its levain from the first bake's pre-mix feed, at its very time) the bake planned first, so the bake already planned
 *  keeps its plan and the new one follows it; then the id, as before. */
function feedsFirst(a: StarterUse, b: StarterUse): boolean {
  if (a.feedAt !== b.feedAt) return a.feedAt < b.feedAt;
  const ca = a.createdAt ?? Infinity, cb = b.createdAt ?? Infinity;
  return ca !== cb ? ca < cb : a.id < b.id;
}

/** Round 66 (T2, one jar for two sourdough bakes): another live bake's pre-mix feed still ahead, as the planner reads it.
 *  A new bake whose mix falls in its ready window (mixNearPeak on that feed's own rise, as sharedStarterFeedFor pairs
 *  them) builds its levain from that feed. */
export interface JarFeed { at: number; peakAt: number; ratio: number;
  /** The other bake (StarterUse id). */
  id?: string;
  /** That bake's busy times by its own steps' minutes (otherBakeHandsOnBlocks) and their label: when this bake shares the
   *  feed, they stand for that bake's busy times (its whole evening was busy), so the two doughs can be mixed one after
   *  the other. Absent for a bake saved without its steps. */
  label?: string;
  busy?: { from: Date; to: Date; label: string }[] }
/** The other bakes' pre-mix feeds still ahead (none with no other sourdough bake: rule B). */
export function jarFeedsAhead(others: readonly StarterUse[], now: number): JarFeed[] {
  return others.filter(o => o.feedAt > now && o.peakAt > o.feedAt && o.mixAt > now)
    .map(o => ({ at: o.feedAt, peakAt: o.peakAt, ratio: o.ratio, id: o.id }) as JarFeed).sort((a, b) => a.at - b.at);
}
/** A mix in that feed's ready window, after the feed. */
export function mixSharesJarFeed(mixMs: number, feed: JarFeed): boolean {
  return mixMs > feed.at && mixNearPeak(mixMs, feed.peakAt, (feed.peakAt - feed.at) / 3600000);
}

/** Round 66 (T2): the jar passes from the other bake to this one at the other bake's mix. No shared feed, but this
 *  plan's starter steps up to that mix run beside the other bake's (two chains on one jar), while its own levain feeds
 *  come after it: the jar then follows the other bake's plan until its mix (the other bake takes its levain, the rest
 *  stays in the jar) and this plan's own steps after. Faithful only when the jar is in the state this plan assumed at
 *  that moment: its last feed before the other bake's mix within an hour of the other bake's pre-mix feed, at the same
 *  ratio. The bake planned second only; null otherwise. Display only: the plan itself is unchanged. */
export function jarHandoverFor(own: { feeds: readonly { at: number; ratio: number }[]; mixAt: number; createdAt?: number }, others: readonly StarterUse[], now: number): { otherId: string; until: number } | null {
  for (const other of others) {
    if (!(other.mixAt > now) || !(own.mixAt > other.mixAt) || !(other.feedAt > now)) continue;
    if (own.createdAt != null && other.createdAt != null && own.createdAt < other.createdAt) continue;
    const after = own.feeds.filter(f => f.at > other.mixAt && f.at < own.mixAt);
    const before = own.feeds.filter(f => f.at >= now && f.at <= other.mixAt).sort((a, b) => a.at - b.at);
    const last = before.at(-1);
    if (!after.length || !last) continue;
    if (Math.abs(last.at - other.feedAt) > HANDOVER_MS || last.ratio !== other.ratio) continue;
    return { otherId: other.id, until: other.mixAt };
  }
  return null;
}
const HANDOVER_MS = 60 * 60000;

/** The starter steps a bake shows when the jar passes to it at the other bake's mix (jarHandoverFor): the jar's own steps
 *  before that mix (the other bake's, marked `jar`), then this plan's steps after it. */
export function starterEventsWithHandover<E extends TimedEvent>(events: E[], handover: { until: number } | null, jar?: readonly TimedEvent[]): E[] {
  if (!handover || !jar?.length) return events;
  const jarSteps = jar.filter(e => +e.time < handover.until && e.kind !== 'known_peak' && e.kind !== 'last_fed' && !inventedStarterHistory(e))
    .map(e => ({ ...e, jar: true }) as unknown as E);
  return [...events.filter(e => e.kind === 'last_fed' || +e.time > handover.until), ...jarSteps].sort((a, b) => +a.time - +b.time);
}

/** Round 66 (T2): two live sourdough bakes that share no feed but use the jar at the same time: the other bake's starter
 *  steps run from its first step still to do until its mix (its levain taken), and this bake feeds the jar inside that
 *  span. Returns the other bake (name, mix) and this bake's first feed inside it, or null (no overlap, or a shared
 *  feed). The bake planned second says it in one quiet line (jarClashLine); the planner first tries to share
 *  (SchedulePicker sharedJarPlanG), so this is what remains when no shared plan is valid. */
export function jarClashWith(own: { feeds: readonly number[]; mixAt: number; createdAt?: number }, others: readonly StarterUse[], now: number): { name: string; until: number; feedAt: number } | null {
  for (const other of others) {
    if (!(other.mixAt > now) || !(own.mixAt > now)) continue;
    // Only the bake planned second says it.
    if (own.createdAt != null && other.createdAt != null && own.createdAt < other.createdAt) continue;
    const steps = (other.events ?? []).filter(e => ['refresh', 'intermediate_refresh', 'pre_mix', 'fridge_in', 'fridge_out'].includes(e.kind) && +e.time >= now && !e.historicalStorage).map(e => +e.time);
    if (!steps.length) continue;
    const from = Math.min(...steps);
    const feed = own.feeds.filter(t => t >= now && t > from && t < other.mixAt).sort((a, b) => a - b)[0];
    if (feed != null) return { name: other.name, until: other.mixAt, feedAt: feed };
  }
  return null;
}

/** Two bakes feeding the same jar at the same time (round 11, Priya: the pizza's refresh and the loaf's pre-mix feed
 *  both Wed 9:45pm, never said): one feed for both. The bake whose pre-mix feed it is follows (its levain comes from
 *  that feed); the other leads and goes on with its own later feeds. Within 15 minutes and at the same ratio only:
 *  the follower keeps its own peak, moved with its feed. The jar's rest is what stays once both doughs have their
 *  levain, the leader's later feeds included, so both bakes say the same "keep the rest". */
function sameFeedFor(own: StarterUse, others: readonly StarterUse[], now: number): SharedStarterFeed | null {
  let best: { leader: StarterUse; follower: StarterUse; at: number; gap: number } | null = null;
  for (const other of others) {
    if (other.id === own.id || !(other.mixAt > now) || !(other.peakAt > other.feedAt)) continue;
    for (const [leader, follower] of [[other, own], [own, other]] as const) {
      const feed = (leader.feeds ?? []).filter(f => f.at < leader.feedAt && f.ratio === follower.ratio && Math.abs(f.at - follower.feedAt) <= SAME_FEED_MS)
        .sort((a, b) => Math.abs(a.at - follower.feedAt) - Math.abs(b.at - follower.feedAt))[0];
      if (!feed || !(follower.mixAt > feed.at)) continue;
      const plannedBefore = (use: StarterUse) => use.createdAt != null && use.createdAt < feed.at;
      if (!(feed.at > now) && !(plannedBefore(leader) && plannedBefore(follower))) continue;
      const gap = Math.abs(feed.at - follower.feedAt);
      if (!best || gap < best.gap) best = { leader, follower, at: feed.at, gap };
    }
  }
  if (!best) return null;
  const { leader, follower, at } = best;
  const ratio = follower.ratio;
  const a = starterBuild(leader.need.mid, leader.need.max, ratio), b = starterBuild(follower.need.mid, follower.need.max, ratio);
  const later = (leader.feeds ?? []).filter(f => f.at > at && f.at < leader.mixAt)
    .reduce((sum, f) => { const x = starterBuild(leader.need.mid, leader.need.max, f.ratio); return sum + x.flour + x.water; }, 0);
  const total = a.total + b.total;
  return {
    at, peakAt: follower.peakAt + (at - follower.feedAt), ratio, leads: leader.id === own.id, otherId: (leader.id === own.id ? follower : leader).id,
    keep: Math.max(0, total + later - leader.need.mid - follower.need.mid),
    first: { name: leader.name, grams: a.total, bakeAt: leader.bakeAt, dough: leader.need.mid, ...(leader.count ? { count: leader.count } : {}) }, second: { name: follower.name, grams: b.total, bakeAt: follower.bakeAt, dough: follower.need.mid, ...(follower.count ? { count: follower.count } : {}) },
    build: { seed: a.seed + b.seed, flour: a.flour + b.flour, water: a.water + b.water, total },
    leaderNeed: leader.need,
  };
}
const SAME_FEED_MS = 15 * 60000;

/** A saved bake's levain build (journal entry → StarterUse), or null when it has none to share: not sourdough,
 *  no saved levain need (bakes older than that field), no mix, or no planned pre-mix feed with a peak. */
export function savedStarterUse(entry: { id: string; createdAt?: number; eatTime?: number | null; session: { yeastType?: unknown; levainNeed?: { mid: number; max: number }; startTime?: number | null; nextFeedRatio?: number; starterEvents?: readonly { kind: string; time: number; bellPeakTime?: number; feedingRatio?: number }[]; starterFeedRecords?: readonly JarRecord[]; starterLocation?: unknown; kitchenTemp?: unknown } },
  name: string, fr = false, now = Date.now()): StarterUse | null {
  const ses = entry.session;
  if (ses.yeastType !== 'sourdough' || !ses.levainNeed || ses.startTime == null) return null;
  const events = (ses.starterEvents ?? []).filter(e => Number.isFinite(e.time));
  const mixAt = ses.startTime;
  const feed = events.filter(e => e.kind === 'pre_mix' && e.bellPeakTime != null && e.time < mixAt).sort((x, y) => x.time - y.time).at(-1);
  if (!feed) return null;
  return {
    id: entry.id, name, feedAt: feed.time, peakAt: feed.bellPeakTime!, mixAt, ratio: feed.feedingRatio ?? ses.nextFeedRatio ?? 1, need: ses.levainNeed,
    createdAt: entry.createdAt, bakeAt: entry.eatTime ?? undefined,
    // Its jar steps include the take-out its plan shows (round 11, withStarterTakeOut).
    events: withStarterTakeOut(events.map(e => ({ ...e, time: new Date(e.time), bellPeakTime: e.bellPeakTime == null ? undefined : new Date(e.bellPeakTime) })) as JarEvent[],
      ses.starterLocation === 'fridge', getStarterFridgeWarmupH(typeof ses.kitchenTemp === 'number' ? ses.kitchenTemp : 22), now, fr),
    records: ses.starterFeedRecords ?? [],
    feeds: events.filter(e => (e.kind === 'refresh' || e.kind === 'intermediate_refresh' || e.kind === 'pre_mix') && e.time < mixAt)
      .map(e => ({ at: e.time, ratio: e.feedingRatio ?? ses.nextFeedRatio ?? 1 })),
  };
}

/** The other bake's recorded feeds of the jar's steps (at or before the shared feed): a feed ticked in one bake is
 *  done in the other (round 8, S6). Empty without a shared feed. */
export function carriedJarRecords(shared: SharedStarterFeed | null, other: StarterUse | undefined): JarRecord[] {
  if (!shared || !other?.records) return [];
  return other.records.filter(record => Math.min(record.plannedAt, record.actualAt) <= shared.at + 60000);
}

/** "Feed 1:2:2 for both bakes · 180 g: 90 g for the campagne, 90 g for the baguettes". Two bakes of the same name
 *  are told apart by their bake day, and time when they bake the same day (`when`, twinBakeWhen; round 9, S7):
 *  "156 g for the pizzas (Sat 7:30pm), 156 g for the pizzas (Sat 8:30pm)". */
export function sharedFeedLine(shared: SharedStarterFeed, fr: boolean, weight: (grams: number) => string,
  when?: (bakeAt: number | undefined, other: number | undefined) => string): string {
  const r = shared.ratio;
  const twins = shared.first.name === shared.second.name && !!when;
  const label = (own: SharedStarterFeed['first'], other: SharedStarterFeed['first']) => {
    const at = twins ? sameTimeTwin(shared, own, fr) ?? when!(own.bakeAt, other.bakeAt) : '';
    return at ? `${own.name} (${at})` : own.name;
  };
  const a = label(shared.first, shared.second), b = label(shared.second, shared.first);
  return fr
    ? `Rafraîchir 1:${r}:${r} pour les deux fournées · ${weight(shared.build.total)} : ${weight(shared.first.grams)} pour ${a}, ${weight(shared.second.grams)} pour ${b}`
    : `Feed 1:${r}:${r} for both bakes · ${weight(shared.build.total)}: ${weight(shared.first.grams)} for ${a}, ${weight(shared.second.grams)} for ${b}`;
}

/** Round 69 (04, review "starter made vs used"): where a shared final feed goes, in bake order: each dough's levain (what
 *  goes in that bowl), then what stays in the jar. Read as "204 g for the loaf", the feed's share looked like the dough's
 *  amount (it holds part of the jar's rest). A bake is named by its oven time and its word ("9:00am loaf" / « Pain de
 *  9h00 »), or by the baker's own name; `when(bakeAt, otherAt)` gives the time, with the day when the bakes differ in day. */
export function sharedFeedDestinations(shared: SharedStarterFeed, fr: boolean, when: (bakeAt: number | undefined, other: number | undefined) => string): { label: string; grams: number; keep?: true }[] {
  const article = fr ? /^(?:les |le |la |l['’])/i : /^the /i;
  const twins = shared.first.name === shared.second.name;
  const label = (own: SharedStarterFeed['first'], other: SharedStarterFeed['first']) => {
    const at = own.bakeAt != null ? when(own.bakeAt, other.bakeAt) : '';
    // Round 77 (C): one name at one time: the quantity ("9:00am · 2 loaves"), else the order ("9:00am loaves · first").
    const apart = twins ? sameTimeTwin(shared, own, fr) : null;
    if (apart) return apart === own.count && at ? `${at} · ${apart}` : `${label0(own, at)} · ${apart}`;
    return label0(own, at);
  };
  const label0 = (own: SharedStarterFeed['first'], at: string) => {
    if (!article.test(own.name)) { const name = own.name.charAt(0).toUpperCase() + own.name.slice(1); return twins && at ? `${name} · ${at}` : name; }
    const word = own.name.replace(article, '');
    if (!at) return word.charAt(0).toUpperCase() + word.slice(1);
    return fr ? `${word.charAt(0).toUpperCase() + word.slice(1)} de ${at}` : `${at} ${word}`;
  };
  const pair = [{ own: shared.first, other: shared.second }, { own: shared.second, other: shared.first }]
    .sort((x, y) => (x.own.bakeAt ?? 0) - (y.own.bakeAt ?? 0));
  return [...pair.map(({ own, other }) => ({ label: label(own, other), grams: own.dough })),
    { label: fr ? 'Reste dans le bocal' : 'Keep in the jar', grams: shared.keep, keep: true as const }];
}

/** Round 77 (C): two bakes of one name baked at one time: their quantity when it differs ("2 loaves"), else their order
 *  in the pair ("first", "second" / « première », « seconde »). Null when the names or the bake times differ. */
function sameTimeTwin(shared: SharedStarterFeed, own: SharedStarterFeed['first'], fr: boolean): string | null {
  const { first, second } = shared;
  if (first.name !== second.name || first.bakeAt == null || first.bakeAt !== second.bakeAt) return null;
  if (first.count && second.count && first.count !== second.count) return own.count ?? null;
  return own === first ? (fr ? 'première' : 'first') : (fr ? 'seconde' : 'second');
}

/** A starter step the baker never gave: a past fridge spell drawn from an ESTIMATED or assumed last feed (Simple's
 *  "In the fridge" assumes a week; Custom's age chips "2–3 days ago" … "A week+"). It stays in the plan's events (the
 *  solver's history) but is never shown as a dated fact ("Refrigerate · Wed 18 Nov · 8:00am · Already done", round 9,
 *  N): not in the Recipe's starter card, the planner's rows, or the jar steps a following bake shows. */
export function inventedStarterHistory(event: { kind: string; historicalStorage?: boolean; timeIsEstimate?: unknown; assumed?: unknown }): boolean {
  return event.kind !== 'last_fed' && !!event.historicalStorage && (!!event.timeIsEstimate || !!event.assumed);
}

type TimedEvent = { kind: string; time: Date; isPast?: boolean; historicalStorage?: boolean; bellPeakTime?: Date };
/** The starter steps a bake shows with a shared feed. The bake that leads keeps its plan. The one that follows
 *  feeds nothing of its own before the shared feed (the jar follows the other bake's plan), and its pre-mix feed
 *  is the shared one. Given the leading bake's steps (`jar`), the one that follows shows the jar's own steps up to
 *  the shared feed, its history included (round 8, S6: one jar, one set of fridge dates), each marked `jar` except
 *  the shared feed; then its own steps after its pre-mix feed. Without a shared feed the events are returned as
 *  they are (same array). */
export function starterEventsWithSharedFeed<E extends TimedEvent>(events: E[], shared: SharedStarterFeed | null, now: number, jar?: readonly TimedEvent[]): E[] {
  if (!shared || shared.leads) return events;
  // Its own pre-mix feed still to come, else (the shared feed done, both mixes ahead) its last one.
  const feeds = events.filter(e => e.kind === 'pre_mix').sort((a, b) => +a.time - +b.time);
  const own = feeds.find(e => +e.time > now) ?? feeds.at(-1);
  if (!own) return events;
  const sharedFeed = { ...own, time: new Date(shared.at), bellPeakTime: new Date(shared.peakAt) };
  if (jar?.length) {
    const jarSteps = jar.filter(e => +e.time < shared.at && e.kind !== 'known_peak' && !inventedStarterHistory(e))
      .map(e => ({ ...e, jar: true }) as unknown as E);
    return [...jarSteps, sharedFeed, ...events.filter(e => +e.time > +own.time && e.kind !== 'pre_mix')]
      .sort((a, b) => +a.time - +b.time);
  }
  const starterStep = (e: E) => ['refresh', 'intermediate_refresh', 'fridge_in', 'fridge_out'].includes(e.kind) && !e.isPast && !e.historicalStorage && +e.time >= now;
  return events.filter(e => !(starterStep(e) && +e.time <= +own.time))
    .map(e => e === own ? sharedFeed : e);
}

/** Round 107 (Priya: the loaf said "Take starter out of the fridge" while the pizza's plan already had the jar on the
 *  counter): the spans in which another live sourdough bake's plan has the jar out of the fridge, from its first starter
 *  step (or a later take-out) to its mix or the jar's return to the fridge. A take-out of this bake inside one says
 *  "Your jar is already out for the pizzas". Display only; nothing with one bake (rule B). */
export function jarOutSpans(others: readonly StarterUse[], now: number): { name: string; from: number; until: number }[] {
  const spans: { name: string; from: number; until: number }[] = [];
  for (const other of others) {
    if (!(other.mixAt > now)) continue;
    const steps = (other.events ?? []).filter(e => !e.historicalStorage && ['refresh', 'intermediate_refresh', 'pre_mix', 'fridge_out', 'fridge_in'].includes(e.kind) && +e.time < other.mixAt)
      .sort((a, b) => +a.time - +b.time);
    let from: number | null = null;
    for (const step of steps) {
      if (step.kind === 'fridge_in') { if (from !== null) spans.push({ name: other.name, from, until: +step.time }); from = null; }
      else if (from === null) from = +step.time;
    }
    if (from !== null) spans.push({ name: other.name, from, until: other.mixAt });
  }
  return spans;
}

/** A starter kept in the fridge always has its take-out step (round 11, Priya: the pizza's plan began with "Refresh
 *  feed 9:45pm" and never said to take the starter out). The planner times a fridge starter's first feed after its
 *  warm-up (the revival's removal is part of its busy-time check) but draws the removal only for some plans; here the
 *  first planned feed with no removal before it gets one, `warmupH` earlier (never before `now`). Display only: the
 *  plan's saved events, its validation and the solver are unchanged. `inFridge`: the starter is in the fridge now
 *  (no feed recorded since). Without a missing removal the same array is returned. */
export function withStarterTakeOut<E extends { kind: string; time: Date }>(events: E[], inFridge: boolean, warmupH: number, now: number, fr: boolean): E[] {
  if (!inFridge || !events.length) return events;
  const sorted = [...events].sort((a, b) => +a.time - +b.time);
  const lastFed = sorted.filter(e => e.kind === 'last_fed').at(-1);
  const feed = sorted.find(e => FEED_KINDS.includes(e.kind) && (!lastFed || +e.time > +lastFed.time));
  if (!feed || !(+feed.time > now)) return events;
  // A removal already planned after the starter went in (or after its last feed) and before this feed.
  const since = Math.max(lastFed ? +lastFed.time : -Infinity, ...sorted.filter(e => e.kind === 'fridge_in' && +e.time < +feed.time).map(e => +e.time));
  if (sorted.some(e => e.kind === 'fridge_out' && +e.time >= since && +e.time <= +feed.time)) return events;
  const minutes = Math.round(warmupH * 60);
  const out = { kind: 'fridge_out', time: new Date(Math.max(+feed.time - warmupH * 3600000, now)), isPast: false, isActive: false, isDraggable: false,
    label: fr ? 'Sortir le levain' : 'Starter out of the fridge', cardTimeFormat: 'absolute',
    cardNote: fr ? `~${minutes} min pour atteindre la temp. ambiante` : `~${minutes} min to reach room temp`, bellStyle: 'none', bellSigmaScale: 1 } as unknown as E;
  return [...events, out].sort((a, b) => +a.time - +b.time);
}
const FEED_KINDS = ['refresh', 'intermediate_refresh', 'pre_mix'];

/** A fridge step's time as the plan shows it: on the quarter-hour grid (round 8, S8: "8:02am" was a removal
 *  floored to now, or a feed answer's clock time). Feeds and peaks are already on the grid or have their own format. */
export function starterStepShownTime(event: { kind: string; time: Date }): Date {
  if (event.kind !== 'fridge_in' && event.kind !== 'fridge_out') return event.time;
  return roundToQuarter(event.time);
}
