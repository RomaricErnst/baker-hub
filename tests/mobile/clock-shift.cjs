// Round 98: moves the wall clock of a phone-test run, for the clock sweep (tests/mobile/clock-sweep.cjs).
// Loaded with NODE_OPTIONS=--require, never by a spec. With BH_CLOCK_AT (an ISO time, e.g. 2026-12-21T09:30:00+08:00)
// it shifts Date in the test runner and in every page by one constant offset, so both start at that time and run on
// in real time. A spec that pins its own clock (page.clock.install / setFixedTime) still wins in its page.
// BH_CLOCK_TZ sets the browser's time zone for contexts whose spec does not set one (run Node with the same TZ).
// Without BH_CLOCK_AT nothing is changed. It hooks a Playwright internal (client Browser._innerNewContext, checked on
// @playwright/test 1.58.2, the version CI pins): a Playwright upgrade may need this hook looked at again.
'use strict';
const path = require('path');

const at = process.env.BH_CLOCK_AT;
if (at) {
  // One offset for the whole run: the sweep's runner fixes it once (BH_CLOCK_OFFSET_MS), so every worker agrees.
  if (!process.env.BH_CLOCK_OFFSET_MS) {
    const target = Date.parse(at);
    if (!Number.isFinite(target)) throw new Error(`BH_CLOCK_AT is not a time: ${at}`);
    process.env.BH_CLOCK_OFFSET_MS = String(target - Date.now());
  }
  const offset = Number(process.env.BH_CLOCK_OFFSET_MS);

  // The same patch runs in Node and in the page (serialised below), so the two clocks read alike.
  const shiftDate = off => {
    const RealDate = Date;
    if (RealDate.__bhShifted) return;
    function ShiftedDate(...args) {
      if (!(this instanceof ShiftedDate)) return new RealDate(RealDate.now() + off).toString();
      return args.length ? new RealDate(...args) : new RealDate(RealDate.now() + off);
    }
    ShiftedDate.prototype = RealDate.prototype;
    // Playwright's clock, installed after this, builds its Date on this one and inherits `now`: called on that Date,
    // `now` reads its time (the spec's pinned clock), never the shifted wall clock.
    ShiftedDate.now = function now() { return this && this !== ShiftedDate && typeof this === 'function' ? +new this() : RealDate.now() + off; };
    ShiftedDate.parse = RealDate.parse;
    ShiftedDate.UTC = RealDate.UTC;
    ShiftedDate.__bhShifted = true;
    globalThis.Date = ShiftedDate;
  };
  shiftDate(offset);

  // Every new browser context gets the page-side patch (and the sweep's zone unless its spec set one).
  const tryPatch = () => {
    const roots = [path.resolve(__dirname, '../../.ci-tools/node_modules'), ...module.paths];
    for (const root of roots) {
      let mod;
      try { mod = require(path.join(root, 'playwright-core/lib/client/browser.js')); } catch { continue; }
      const Browser = mod.Browser;
      if (!Browser || Browser.prototype.__bhShifted) return;
      const inner = Browser.prototype._innerNewContext;
      Browser.prototype._innerNewContext = async function (userOptions = {}, forReuse) {
        const options = { ...userOptions };
        // The spec's own options (test.use, the config) are merged in first, so a spec that sets its zone keeps it.
        if (process.env.BH_CLOCK_TZ) {
          await this._instrumentation?.runBeforeCreateBrowserContext?.(options);
          if (!options.timezoneId) options.timezoneId = process.env.BH_CLOCK_TZ;
        }
        const context = await inner.call(this, options, forReuse);
        await context.addInitScript(`(${shiftDate.toString()})(${offset});`);
        return context;
      };
      Browser.prototype.__bhShifted = true;
      return;
    }
  };
  tryPatch();
}
