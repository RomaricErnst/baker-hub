// ── Unified starter-peak model ───────────────────────────────────────────────
// SINGLE source of truth for "when does a starter peak after a feed at feedMs?"
// A feed placed before its reference peak (yeast not fully matured) stretches its
// own time-to-peak; a feed at/after the reference peak does not. Both the SCORING
// peak (candidate generation) and the DISPLAY peak (chart bell `bellPeakTime` +
// card "Peak around…"/PEAK row) call this with the SAME reference peak, so
// scoring ≡ bell ≡ card by construction and the green pill can never fire while
// the bell still peaks hours after mix (the "false green" class).
// Shared by the solver (SchedulePicker) and a recorded feed's shift (bakeExecution).

// Pre-mix stretch factor: when pre-mix feed happens BEFORE refresh peak,
// starter yeast population isn't fully matured → pre-mix peak takes longer.
// 0h early = 1.0 (sweet spot), 1h early = 1.1, 2h early = 1.2 (max).
// At-or-after refresh peak = 1.0 (no stretch).
export function computePreMixStretchFactor(preMixMs: number, refreshPeakMs: number | null): number {
  if (refreshPeakMs == null) return 1.0;
  const gapH = (preMixMs - refreshPeakMs) / 3600000;
  if (gapH >= 0) return 1.0;
  const hoursEarly = Math.min(2, Math.abs(gapH));
  return 1.0 + 0.1 * hoursEarly;
}

/** The rise stretch of the first feed after a rest: a starter fed `hSinceFeedH` hours ago (past
 * its peak, declining, depleted or long dormant in the fridge) starts from fewer active yeasts, so
 * that feed peaks later than a healthy one. One ladder for every path (round 6, B3): the planned
 * refresh, a depleted or revived starter's first feed, and the first feed of a plan that shows no
 * separate refresh. Values unchanged from the solver's former copies. */
export function restStretchFactor(hSinceFeedH: number, adjPeakH: number, troughH: number): number {
  if (hSinceFeedH <= adjPeakH) return 1.0;
  if (hSinceFeedH <= adjPeakH * 1.5) return 1.05;
  if (hSinceFeedH <= troughH) return 1.15;
  if (hSinceFeedH <= troughH * 1.5) return 1.25;
  if (hSinceFeedH <= troughH * 2.5) return 1.35;
  return 1.5;
}

// refPeakMs is the reference peak the feed is measured against — canonically
// `_starterRefeedTime ? refeed + adjPeakH : lastFed + adjPeakH` (bare adjPeakH),
// matching the bell's `_preMixStretchFactor` reference. adjPeakHEff is the
// temperature/ratio-adjusted peak hours for the ACTIVE ratio in this scope
// (Stage-1 `adjPeakH`, or the per-ratio `adjPeakH_r` inside evaluatePlanForRatio),
// so the same call is correct at every ratio.
// restStretch: the first feed after a rest (restStretchFactor) rises with that stretch when it is
// larger; 1 (the default) for a feed that follows a planned one.
export function computeStarterPeakMs(feedMs: number, refPeakMs: number | null, adjPeakHEff: number, restStretch = 1): number {
  return feedMs + adjPeakHEff * Math.max(computePreMixStretchFactor(feedMs, refPeakMs), restStretch) * 3600000;
}

/** The peak of a pre-mix feed done at newFeedMs instead of oldFeedMs (a recorded late or early
 * feed). The plan's peak (oldPeakMs) gives the rise: peak − feed = adjPeakH × stretch against the
 * previous feed's bare peak (refFeedMs + adjPeakH). adjPeakH is recovered from it, and the new
 * peak goes through computeStarterPeakMs with the same reference, so the moved card and bell
 * keep the model the solver scored with. Without a previous feed the rise is kept. */
export function preMixPeakAfterMovedFeed(oldFeedMs: number, oldPeakMs: number, newFeedMs: number, refFeedMs: number | null): number {
  return preMixPeakAfterMove(oldFeedMs, oldPeakMs, refFeedMs, newFeedMs, refFeedMs);
}

/** The bare rise (adjPeakH, hours) behind a planned pre-mix peak, measured against the feed before it. */
export function preMixRiseH(feedMs: number, peakMs: number, refFeedMs: number | null): number {
  const riseH = (peakMs - feedMs) / 3600000;
  if (!(riseH > 0) || refFeedMs == null) return riseH;
  let adjPeakH = riseH;
  for (let i = 0; i < 30; i++) adjPeakH = riseH / computePreMixStretchFactor(feedMs, refFeedMs + adjPeakH * 3600000);
  return adjPeakH;
}

/** The peak of a pre-mix feed when it, or the feed before it, happens at another time than planned
 * (a recorded late feed, or the pre-mix feed moved to free time). The planned feed and peak give the
 * rise (preMixRiseH); the new peak goes through computeStarterPeakMs against the new previous feed,
 * so card, bell and scoring stay on the one model. */
export function preMixPeakAfterMove(oldFeedMs: number, oldPeakMs: number, oldRefFeedMs: number | null, newFeedMs: number, newRefFeedMs: number | null): number {
  const riseMs = oldPeakMs - oldFeedMs;
  if (!(riseMs > 0) || oldRefFeedMs == null) return newFeedMs + riseMs;
  const adjPeakH = preMixRiseH(oldFeedMs, oldPeakMs, oldRefFeedMs);
  return computeStarterPeakMs(newFeedMs, newRefFeedMs == null ? null : newRefFeedMs + adjPeakH * 3600000, adjPeakH);
}

/** Round 147 (owner): the peak of the levain feed given a second time at `atMs`, because the first one (`firstMs`, with the
 * peak `firstPeakMs` its plan gave) did not rise. The first feed's rise held the rest stretch since the feed before it
 * (`refFeedMs`; `rested`: that one is the last recorded feed, not a planned refresh); the second rises by the same ladder from
 * the first. Fed again before a healthy rise has had its time, the starter is still waking: it keeps the first rise. */
export function secondFeedPeak(firstMs: number, firstPeakMs: number, refFeedMs: number | null, rested: boolean, atMs: number): number {
  const hour = 3600000, riseH = (firstPeakMs - firstMs) / hour;
  // The trough is 1.8 rises at every temperature, flour and ratio (getStarterTroughH and adjPeakH take the same factors).
  const rest = (h: number, adj: number) => restStretchFactor(h, adj, adj * 1.8);
  let adj = riseH;
  if (refFeedMs != null) for (let i = 0; i < 30; i++)
    adj = riseH / Math.max(computePreMixStretchFactor(firstMs, refFeedMs + adj * hour), rested ? rest((firstMs - refFeedMs) / hour, adj) : 1);
  const gapH = (atMs - firstMs) / hour;
  return atMs + (gapH < adj ? riseH : adj * rest(gapH, adj)) * hour;
}

/** Whether a mix at mixMs uses a starter near its peak: the solver's green band (starterScore, room
 * temperature: adjPeakH × 0.15 clamped 1–3 h, half an hour more on the rising side). */
export function mixNearPeak(mixMs: number, peakMs: number, adjPeakH: number): boolean {
  const tol = Math.max(1, Math.min(3, adjPeakH * 0.15));
  const gapH = (mixMs - peakMs) / 3600000;
  return gapH < 0 ? -gapH <= tol + 0.5 : gapH <= tol;
}

// Every hands-on starter action sits on a 15-minute mark (as SchedulePicker's ceilQuarterMs/floorQuarterMs).
const QUARTER_MS = 15 * 60000;

/** Round 62: the busy-time test and the starter's trough for a feed chain placed back from the levain build. */
export interface FeedChainBack { free: (ms: number) => boolean; troughH: number }

/** Round 62 (owner: a depleted counter starter days before the bake is fed when needed, not now). The refreshes before
 *  the levain build (the next major feed), placed back from it at the regular cadence, each in the baker's free time:
 *  the free quarter hour of the waking day (7am–11pm, as the forward placement keeps) nearest one cadence
 *  (`refreshSpacingH`, 1.25 × the rise) before the feed after it, no closer than a full rise (and the minimum feed gap)
 *  and no further than 1.5 × the rise (the rest ladder's regular step); with no free time there, the latest free time
 *  before it, back to the starter's trough or twelve hours. Up to `count` refreshes (two: King Arthur, one
 *  or two feedings before baking after a missed one, more after several; The Perfect Loaf, at least two regular
 *  feedings before the levain). A single refresh is the first feed after the rest: it rises with the rest stretch and
 *  must peak by the build, moved earlier (no further than its trough) when the cadence slot is too late, else no chain.
 *  With two, the second follows the first at the regular cadence (twice-daily feeding), as the forward chain does. */
export function planFeedChainBack(lastFedMs: number, nextMajorFeedMs: number, refreshSpacingH: number, count: number, adjPeakHFor: number, nowMs: number, chain: FeedChainBack): number[] {
  const hour = 3600000;
  const minFeedGapH = Math.max(6, adjPeakHFor * 0.75);
  const waking = (ms: number) => { const h = new Date(ms).getHours(); return h >= 7 && h <= 22; };
  // The quarter hour of [lo, hi] nearest the nominal time that qualifies (the earlier of two equally near), scanned
  // outward from it so the busy-time test runs on a few times only.
  const pick = (loMs: number, hiMs: number, nominalMs: number): number | null => {
    const lo = Math.ceil(loMs / QUARTER_MS) * QUARTER_MS, hi = Math.floor(hiMs / QUARTER_MS) * QUARTER_MS;
    if (lo > hi) return null;
    const ok = (t: number) => t >= lo && t <= hi && t > nowMs && t - lastFedMs >= minFeedGapH * hour && waking(t) && chain.free(t);
    const below = Math.floor(nominalMs / QUARTER_MS) * QUARTER_MS, above = below + QUARTER_MS;
    for (let k = 0; below - k * QUARTER_MS >= lo || above + k * QUARTER_MS <= hi; k++) {
      const down = below - k * QUARTER_MS, up = above + k * QUARTER_MS;
      const nearDown = Math.abs(down - nominalMs) <= Math.abs(up - nominalMs);
      for (const t of nearDown ? [down, up] : [up, down]) if (ok(t)) return t;
    }
    return null;
  };
  const back: number[] = [];
  let nextMs = nextMajorFeedMs;
  for (let i = 0; i < Math.max(0, count); i++) {
    const hi = nextMs - Math.max(adjPeakHFor, minFeedGapH) * hour;
    const lo = Math.min(nextMs - adjPeakHFor * 1.5 * hour, hi - hour);
    // No free time at the regular cadence (the night between an evening feed and a 9am build): the latest free time
    // before it, no further back than the starter's trough or twelve hours (twice-daily feeding); the feed after it
    // then rises with the rest the ladder reads for that gap.
    const t = pick(lo, hi, nextMs - refreshSpacingH * hour)
      ?? pick(nextMs - Math.max(chain.troughH, 12) * hour, lo - QUARTER_MS, lo);
    if (t == null) break;
    back.unshift(t);
    nextMs = t;
  }
  // The earliest refresh is the first feed after the rest: it rises with the rest stretch, and the feed after it waits
  // for that stretched peak, at most until it would be depleted again (peak + trough − rise). When the cadence slot has
  // not peaked by then, it is moved to the latest free time in that span, else dropped.
  const stretchAt = (t: number) => restStretchFactor((t - lastFedMs) / hour, adjPeakHFor, chain.troughH);
  const firstSpan = (t: number, nextMs: number) => {
    const peak = t + adjPeakHFor * stretchAt(t) * hour;
    return peak <= nextMs + QUARTER_MS && nextMs - peak <= (chain.troughH - adjPeakHFor) * hour;
  };
  const moveFirst = (nextMs: number, current: number): number | null => {
    if (firstSpan(current, nextMs)) return current;
    for (let t = Math.floor((nextMs - adjPeakHFor * hour) / QUARTER_MS) * QUARTER_MS; t >= nextMs - (adjPeakHFor * 1.5 + chain.troughH) * hour; t -= QUARTER_MS) {
      if (t > nowMs && t - lastFedMs >= minFeedGapH * hour && waking(t) && chain.free(t) && firstSpan(t, nextMs)) return t;
    }
    return null;
  };
  if (back.length >= 2) {
    const moved = moveFirst(back[1], back[0]);
    if (moved == null) back.shift(); else back[0] = moved;
  }
  if (back.length !== 1) return back;
  const single = moveFirst(nextMajorFeedMs, back[0]);
  return single == null ? [] : [single];
}

/** Intermediate refresh times between a revival start and the next major feed.
 * Shared by the solver's candidates (computeIntermediatesForCandidate) and the
 * mix-relative revival start (deriveStarterPeakTime), so both place the same feeds. */
/** Round 50 (owner, option A): a fridge-kept starter's first feed comes after its take-out, and the take-out is never
 *  in the night: `nightEnd(ms)` gives the end of the night `ms` falls in (the baker's own night busy time, else 07:00 for
 *  the clock night), or null outside one. The starter then comes out when the night ends (a quick step on its edge,
 *  rule E1) and the feed follows after its warm-up. */
export interface FirstFeedTakeOut { warmupH: number; nightEnd: (ms: number) => number | null }
export function planIntermediateFeeds(startMs: number, nextMajorFeedMs: number, refreshSpacingH: number, minIntermediates: number, adjPeakHFor: number, nowMs: number, firstStretch = 1, fromRest = false, takeOut?: FirstFeedTakeOut, chain?: FeedChainBack): number[] {
  const gapH = (nextMajorFeedMs - startMs) / 3600000;
  const MAX_INT = 2;
  const gapBased = Math.floor(gapH / refreshSpacingH);
  const numIntermediate = Math.min(MAX_INT + 1, Math.max(minIntermediates + 1, gapBased));
  if (chain) return planFeedChainBack(startMs, nextMajorFeedMs, refreshSpacingH, numIntermediate - 1, adjPeakHFor, nowMs, chain);
  // Minimum spacing between consecutive feeds — max(6, adjPeakH × 0.75)
  // so tropical kitchens never cram feeds at <6h. The check is applied at
  // BOTH the intermediate→nextMajor segment AND between successive
  // intermediates, so no two feeds in the chain end up too close.
  const minFeedGapH = Math.max(6, adjPeakHFor * 0.75);
  const out: number[] = [];
  let prevAcceptedMs = startMs;
  for (let i = 1; i < numIntermediate; i++) {
    let ft = new Date(Math.ceil((startMs + i * refreshSpacingH * 3600000) / QUARTER_MS) * QUARTER_MS);
    const h = ft.getHours();
    if (h < 7) ft.setHours(7, 0, 0, 0);
    else if (h > 22) { ft.setHours(7, 0, 0, 0); ft.setDate(ft.getDate() + 1); }
    if (takeOut && out.length === 0) {
      const end = takeOut.nightEnd(ft.getTime() - takeOut.warmupH * 3600000);
      if (end != null) ft = new Date(Math.ceil((end + takeOut.warmupH * 3600000) / QUARTER_MS) * QUARTER_MS);
    }
    if (ft.getTime() <= nowMs) continue;
    if (ft.getTime() >= nextMajorFeedMs - minFeedGapH * 3600000) continue;
    // The next feed waits for this one's peak (the bell drawn for it). The first feed of a plan
    // that shows no refresh before it rises with the rest stretch (firstStretch, round 6 B3).
    if (ft.getTime() + adjPeakHFor * (out.length === 0 ? firstStretch : 1) * 3600000 > nextMajorFeedMs + QUARTER_MS) continue;
    // Drop intermediates that would land <minFeedGapH after the previous
    // accepted feed (primary refresh or prior intermediate).
    if (ft.getTime() - prevAcceptedMs < minFeedGapH * 3600000) continue;
    out.push(ft.getTime());
    prevAcceptedMs = ft.getTime();
  }
  // Placed forward from the start, a multi-day chain ends early and leaves the next major feed
  // (the pre-mix) after a long rest (round 7, B3). When the last feed before it is more than a
  // regular cadence away (1.5 × adjPeakH: past the rest ladder's 1.05 step), the same number of
  // feeds is placed back from that feed instead, one cadence apart, so the pre-mix follows a regular
  // feeding and the rest falls before the first of them. Chains already on cadence are unchanged.
  // Only from a rest (startMs the last recorded feed, `fromRest`): after a planned refresh the
  // revival feeds follow it, as before.
  const lastBeforeMs = out.length ? out[out.length - 1] : startMs;
  if (!fromRest || numIntermediate - 1 < 1 || nextMajorFeedMs - lastBeforeMs <= adjPeakHFor * 1.5 * 3600000) return out;
  const back: number[] = [];
  let nextMs = nextMajorFeedMs;
  for (let i = 1; i < numIntermediate; i++) {
    const at = Math.floor((nextMs - refreshSpacingH * 3600000) / QUARTER_MS) * QUARTER_MS;
    // The waking day (7am–11pm), as the forward placement keeps: a night feed moves to 7am, when its
    // peak still comes before the next feed, else to 10pm the evening before.
    const ft = new Date(at), h = ft.getHours();
    const options: number[] = [];
    if (h >= 7 && h <= 22) options.push(at);
    else {
      const morning = new Date(at); if (h > 22) morning.setDate(morning.getDate() + 1); morning.setHours(7, 0, 0, 0);
      const evening = new Date(at); if (h < 7) evening.setDate(evening.getDate() - 1); evening.setHours(22, 0, 0, 0);
      options.push(morning.getTime(), evening.getTime());
    }
    const t = options.find(o => nextMs - o >= minFeedGapH * 3600000 && o + adjPeakHFor * 3600000 <= nextMs + QUARTER_MS);
    if (t == null || t <= nowMs || t - startMs < minFeedGapH * 3600000) break;
    back.unshift(t);
    nextMs = t;
  }
  // The earliest is the first feed after the rest (firstStretch): its peak still precedes the next feed.
  while (back.length && back[0] + adjPeakHFor * firstStretch * 3600000 > (back[1] ?? nextMajorFeedMs) + QUARTER_MS) back.shift();
  const backLast = back.length ? back[back.length - 1] : startMs;
  return back.length >= out.length && nextMajorFeedMs - backLast < nextMajorFeedMs - lastBeforeMs ? back : out;
}

/** Hours a starter takes out of the fridge to reach the kitchen's temperature (re-exported by FermentChart). */
export function getStarterFridgeWarmupH(temp: number): number {
  if (temp >= 30) return 0.5;
  if (temp >= 28) return 0.75;
  if (temp >= 26) return 1.0;
  return 1.5;
}
