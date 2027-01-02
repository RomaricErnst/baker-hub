/** Size a 100%-hydration build in whole grams while preserving the chosen 1:R:R feed. */
export function starterBuild(requiredGrams: number, maximumGrams: number, ratio: number) {
  const needed = Math.max(requiredGrams, maximumGrams);
  const keep = Math.round(maximumGrams * 0.2);
  // Allow 10% of the prepared build to remain on the jar and utensils.
  const seed = needed > 0 ? Math.ceil((needed + keep) / (0.9 * (1 + 2 * ratio))) : 50;
  const flour = seed * ratio;
  return {seed, flour, water:flour, total:seed + 2 * flour, keep};
}

/** What an earlier feed leaves in the jar beyond what the next feed takes (round 157, owner 2 Jan 2027). */
export const FEED_SPARE_G = 20;
export type FeedGrams = { seed: number; flour: number; water: number; total: number; keep: number };
const FEEDS = ['refresh', 'intermediate_refresh', 'pre_mix'];
/** Round 157 (owner; Jonas: 342 g made, 57 g of it used, the same again the next day): the grams of each feed of a plan.
 *  Only the last feed before the mix builds the levain (`starterBuild`); each earlier one makes what the next feed takes
 *  and FEED_SPARE_G more, so the jar always keeps some. Amounts only: ratios, times and rises are the plan's. `left`:
 *  what the feed already done before this one left in the jar: never asked for more (the same total, a little more flour
 *  and water). */
export function feedBuild(events: ReadonlyArray<{ kind: string; time: Date | number; feedingRatio?: number }> | null | undefined, at: Date | number, mix: Date | number | null | undefined,
  mid: number, max: number, ratio: number, left = Infinity) {
  const own = (events ?? []).find(e => FEEDS.includes(e.kind) && +e.time === +at);
  const later = (events ?? []).filter(e => FEEDS.includes(e.kind) && +e.time > +at && (mix == null || +e.time <= +mix)).sort((a, b) => +a.time - +b.time);
  const size = (need: number, r: number) => { const seed = Math.max(5, Math.ceil((need + FEED_SPARE_G) / (0.9 * (1 + 2 * r)))); return { seed, flour: seed * r, water: seed * r, total: seed + 2 * seed * r, keep: FEED_SPARE_G }; };
  const last = later.at(-1);
  let build = starterBuild(mid, max, last ? last.feedingRatio ?? ratio : own?.feedingRatio ?? ratio);
  if (last) for (const e of [...later.slice(0, -1).reverse(), own ?? { feedingRatio: ratio }]) build = size(build.seed, e.feedingRatio ?? ratio);
  if (build.seed > left && left >= 5) { const flour = Math.round((build.total - left) / 2); build = { ...build, seed: left, flour, water: flour, total: left + 2 * flour }; }
  return build;
}

/** What a feed made, less what stays on the jar and utensils. */
export const feedLeft = (made: { seed: number; flour: number }) => Math.floor(0.9 * (made.seed + 2 * made.flour));
/** A plan made after a feed that only fed the next one: the jar must hold the dough's levain when no feed is left, and near
 *  enough starter for the next feed (at most a quarter more flour for the same starter). */
export function jarHolds(events: ReadonlyArray<{ kind: string; time: Date | number; feedingRatio?: number }>, after: number, mix: Date | number, mid: number, max: number, ratio: number, left: number): boolean {
  const next = events.filter(e => FEEDS.includes(e.kind) && +e.time > after && +e.time <= +mix).sort((a, b) => +a.time - +b.time)[0];
  return next ? feedBuild(events, next.time, mix, mid, max, ratio).seed <= left * 1.25 : mid <= left;
}

/** A levain feed given a second time is a third larger: the plan after it may raise the levain (round 127). */
export const REFEED_SHARE = 4 / 3;

export function starterActionLabel(kind: string, isFr: boolean): string | undefined {
  if (kind==='fridge_in') return isFr ? 'Mettre le levain au réfrigérateur' : 'Refrigerate starter';
  if (kind==='fridge_out') return isFr ? 'Sortir le levain du réfrigérateur' : 'Take starter out of the fridge';
  return starterFeedRoleLabel(kind,isFr);
}

export function starterFeedRoleLabel(kind: string, isFr: boolean): string | undefined {
  switch (kind) {
    case 'refresh': return isFr ? 'Rafraîchir le levain' : 'Feed the starter';
    // Round 66 (owner wording): every planned feed is "Feed the starter", except the one before mixing, "Final feed".
    case 'intermediate_refresh': return isFr ? 'Rafraîchir le levain' : 'Feed the starter';
    case 'pre_mix': return isFr ? 'Rafraîchi final' : 'Final feed';
  }
}

/** Round 156 (Priyanka: a new 1:10:10 feed on the page, and the levain build still her earlier 14 + 56 + 56 g): the amounts of a
 *  feed given a second time are the levain's only while no later feed is planned before the mix. */
export function madeLevain<M>(events: ReadonlyArray<{ kind: string; time: Date; made?: M }> | null | undefined, mix?: Date | null): M | undefined {
  const made = (events ?? []).find(e => e.made);
  if (!made) return undefined;
  return (events ?? []).some(e => e !== made && ['pre_mix', 'refresh', 'intermediate_refresh'].includes(e.kind) && +e.time > +made.time && (!mix || +e.time <= +mix)) ? undefined : made.made;
}

type TimedFeed = { kind: string; time: Date | number };
const isFeed = (kind: string) => kind === 'refresh' || kind === 'intermediate_refresh';
/** A feed is "intermediate" only between two feeds of this plan; the first one is simply a feed. */
function asPlanned(event: TimedFeed, events: readonly TimedFeed[]): string {
  return event.kind === 'intermediate_refresh' && !events.some(e => isFeed(e.kind) && +e.time < +event.time) ? 'refresh' : event.kind;
}
export function starterFeedLabelFor(event: TimedFeed, events: readonly TimedFeed[], isFr: boolean): string | undefined {
  return starterFeedRoleLabel(asPlanned(event, events), isFr);
}
export function starterActionLabelFor(event: TimedFeed, events: readonly TimedFeed[], isFr: boolean): string | undefined {
  return starterActionLabel(asPlanned(event, events), isFr);
}

/** The ratio of the plan's last feed before the mix (round 121): what builds the levain. Undefined when no feed of the
 *  plan says one. */
export function finalFeedRatio(events: ReadonlyArray<{ kind: string; time: Date; feedingRatio?: number }> | null | undefined, mix?: Date | null): number | undefined {
  const feeds = (events ?? []).filter(e => ['pre_mix', 'refresh', 'intermediate_refresh'].includes(e.kind) && (!mix || +e.time <= +mix));
  return feeds.sort((a, b) => +a.time - +b.time).at(-1)?.feedingRatio;
}
