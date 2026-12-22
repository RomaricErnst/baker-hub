// Round 98: one way for a phone spec to pin the time it runs at, so its outcome never depends on the hour or the
// day CI happens to run it (tests/mobile/clock-sweep.cjs finds the specs that do).
//
//   const {pinClock, localAt, SGT, Z} = require('./clock.cjs');
//   test.use({timezoneId: 'Asia/Singapore'});                  // the zone the times below are read in
//   const NOW = SGT('2026-12-21T10:30');                       // Monday 10:30 in Singapore
//   test('…', async ({page}) => { await pinClock(page, NOW); … });
//
// pinClock installs Playwright's clock in the page at `at` (it runs on from there; pass {fixed:true} to hold it).
// Compute the spec's own dates from the same instant with localAt (never new Date() / Date.now()), so the runner and the
// page agree whatever the wall clock reads.
'use strict';

/** An instant from a local time written as 'YYYY-MM-DDTHH:MM' in Singapore (UTC+8, no daylight saving). */
const SGT = (s) => Date.parse(`${s}+08:00`);
/** An instant from a time written in UTC. */
const Z = (s) => Date.parse(`${s}Z`);

/** Installs the page clock at `at` (ms or Date). Call before page.goto. */
async function pinClock(page, at, { fixed = false } = {}) {
  const time = new Date(+at);
  if (fixed) await page.clock.setFixedTime(time);
  else await page.clock.install({ time });
  return time;
}

/**
 * The instant `days` after `from` at `hour:minute` local time in `timeZone` (default: the runner's own zone, which is
 * the page's zone when the spec sets none). Replaces `d=new Date(); d.setDate(d.getDate()+n); d.setHours(h,m,0,0)`.
 */
function localAt(from, days, hour, minute = 0, timeZone) {
  if (!timeZone) {
    const d = new Date(+from);
    d.setDate(d.getDate() + days);
    d.setHours(hour, minute, 0, 0);
    return d;
  }
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(new Date(+from)).map(p => [p.type, p.value]));
  const wall = Date.UTC(+parts.year, +parts.month - 1, +parts.day + days, hour, minute);
  const offsetAt = (t) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
      .formatToParts(new Date(t)).map(x => [x.type, x.value]));
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - t;
  };
  return new Date(wall - offsetAt(wall - offsetAt(wall)));
}

module.exports = { SGT, Z, pinClock, localAt };
