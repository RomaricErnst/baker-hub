const { defineConfig, devices } = require('./.ci-tools/node_modules/@playwright/test');

// Batch D (E1, owner 24 Dec 2026): before a choice the app takes the shopping country from the device's time zone, and
// the language decides only where the zone names none. Nearly every spec runs in Asia/Singapore (the fixtures' clock)
// with an en-GB, fr-FR or en-US reader, and was written when the language decided: its flour names, shop names and yeast
// packs are that language's country's. So the suite's readers shop where their language says, as before: every context
// starts with that country standing in for a saved choice (read only when nothing is saved, so a spec that clears
// localStorage keeps it, and a real choice still wins). One place, instead of a pin in 120 specs. A spec that checks
// the time-zone rule itself sets `window.__bhShopByZone = true` in an init script (tests/mobile/batchD.spec.cjs).
const playwrightTest = require('./.ci-tools/node_modules/@playwright/test');
function shopWhereTheLanguageSays() {
  try {
    const tag = ((navigator.languages && navigator.languages[0]) || navigator.language || '').toLowerCase();
    const place = /^en-us\b/.test(tag) ? 'us' : /^en-gb\b/.test(tag) ? 'uk' : /^en-au\b/.test(tag) ? 'australia' : /^(en|zh|ms)-sg\b/.test(tag) ? 'singapore'
      : /^fr-fr\b/.test(tag) ? 'france' : /^(en|fr)-ca\b/.test(tag) ? 'canada' : (/^[a-z]{2,3}-vn\b/.test(tag) || tag === 'vi') ? 'vietnam' : (/^[a-z]{2,3}-th\b/.test(tag) || tag === 'th') ? 'thailand' : null;
    if (!place) return; // a language without a country ("en", "fr"): the app's own rule, the time zone
    const read = Storage.prototype.getItem;
    Storage.prototype.getItem = function (key) {
      const value = read.call(this, key);
      return value === null && key === 'bh_shopping_location' && this === window.localStorage && !window.__bhShopByZone ? place : value;
    };
  } catch {}
}
if (!playwrightTest.test.__bhShopping) {
  const pinned = playwrightTest.test.extend({
    browser: [async ({ browser }, use) => {
      const newContext = browser.newContext.bind(browser);
      browser.newContext = async (...options) => { const context = await newContext(...options); await context.addInitScript(shopWhereTheLanguageSays); return context; };
      await use(browser);
    }, { scope: 'worker' }],
  });
  pinned.__bhShopping = true;
  playwrightTest.test = pinned;
}

module.exports = defineConfig({
  testDir: './tests/mobile',
  // The replacement journey supersedes legacy bottom-tab/graph selectors.
  // Include the new preparation hierarchy checks, which use the current UI.
  // The current UI is the default (20 Nov 2026): a local run without the variable ran the
  // legacy bottom-nav specs and failed 20 tests CI never runs. BAKER_NAV_V2=0 selects them.
  testMatch: process.env.BAKER_NAV_V2 !== '0' ? ['**/round125.spec.cjs', '**/round126.spec.cjs', '**/round127.spec.cjs', '**/round128.spec.cjs', '**/round136.spec.cjs', '**/round137.spec.cjs', '**/round138.spec.cjs', '**/round140.spec.cjs', '**/round142.spec.cjs', '**/round143.spec.cjs','**/round144.spec.cjs', '**/round145.spec.cjs', '**/round146.spec.cjs', '**/round148.spec.cjs', '**/round149.spec.cjs', '**/round150.spec.cjs', '**/round151.spec.cjs', '**/round152.spec.cjs', '**/round155.spec.cjs', '**/round157.spec.cjs', '**/round158.spec.cjs', '**/round159.spec.cjs', '**/round133.spec.cjs', '**/round132.spec.cjs', '**/round131.spec.cjs', '**/round120.spec.cjs', '**/round120c.spec.cjs','**/round122.spec.cjs', '**/round118m.spec.cjs', '**/round118.spec.cjs', '**/round117.spec.cjs', '**/round117f.spec.cjs', '**/round117s.spec.cjs', '**/header.spec.cjs', '**/rebake.spec.cjs', '**/calendar-update.spec.cjs', '**/adjust-timing-noop.spec.cjs', '**/kitchen-once.spec.cjs', '**/large-simple-bake.spec.cjs', '**/replan-after-edit.spec.cjs', '**/nav-v2.spec.cjs', '**/simple-custom.spec.cjs', '**/journey-route.spec.cjs', '**/recipe-inline-times.spec.cjs', '**/pizzas-page.spec.cjs', '**/custom-bake-time-question.spec.cjs', '**/custom-equipment.spec.cjs', '**/polish-fixes.spec.cjs', '**/existing-base.spec.cjs', '**/planning-calendar.spec.cjs', '**/scheduling-feedback.spec.cjs', '**/poolish-storage.spec.cjs', '**/preparation-hierarchy.spec.cjs', '**/audit-production-fixes.spec.cjs', '**/resume-protection.spec.cjs', '**/blake-feedback.spec.cjs', '**/bake-execution.spec.cjs', '**/yeast-override.spec.cjs', '**/starter-pct.spec.cjs', '**/levain-starter-step.spec.cjs', '**/simple-starter.spec.cjs', '**/bake-journal.spec.cjs', '**/short-notice.spec.cjs', '**/bake-from-fridge.spec.cjs', '**/page-headings.spec.cjs', '**/my-bake-summary.spec.cjs', '**/reload-resume.spec.cjs', '**/bake-closing.spec.cjs', '**/retention-round2.spec.cjs', '**/retention-round3-levain.spec.cjs', '**/retention-round3.spec.cjs', '**/retention-round4.spec.cjs', '**/retention-round4-engine.spec.cjs', '**/poolish-peak.spec.cjs', '**/retention-round5.spec.cjs', '**/retention-round6.spec.cjs', '**/retention-round6-engine.spec.cjs', '**/starter-strip.spec.cjs', '**/retention-round7-starter.spec.cjs', '**/baguette-final-proof.spec.cjs', '**/round7-recipe.spec.cjs', '**/finetune-labels.spec.cjs', '**/preferment-yeast.spec.cjs', '**/about-back.spec.cjs', '**/flour-w-tolerance.spec.cjs', '**/round8-small.spec.cjs', '**/biga-storage.spec.cjs', '**/hot-kitchen-plan.spec.cjs', '**/round8-yeast.spec.cjs', '**/round9-sourdough.spec.cjs', '**/round9-flow.spec.cjs', '**/round9-yeast.spec.cjs', '**/round11-yeast.spec.cjs', '**/round11-bakeday.spec.cjs', '**/round13.spec.cjs', '**/round15.spec.cjs', '**/round17.spec.cjs', '**/round18.spec.cjs', '**/round20.spec.cjs', '**/round21.spec.cjs', '**/round23.spec.cjs', '**/round25.spec.cjs', '**/round26.spec.cjs', '**/round27.spec.cjs', '**/round28.spec.cjs', '**/round29.spec.cjs', '**/round30.spec.cjs', '**/round31.spec.cjs', '**/round32.spec.cjs', '**/round33.spec.cjs', '**/round34.spec.cjs', '**/round35.spec.cjs', '**/round37.spec.cjs', '**/round38.spec.cjs', '**/round41.spec.cjs', '**/round42.spec.cjs', '**/round43.spec.cjs', '**/round45.spec.cjs', '**/round46.spec.cjs', '**/round47.spec.cjs', '**/round48.spec.cjs', '**/round49.spec.cjs', '**/round50.spec.cjs', '**/round51.spec.cjs', '**/round52.spec.cjs', '**/round53.spec.cjs', '**/round55.spec.cjs', '**/round56.spec.cjs', '**/round57.spec.cjs', '**/round58.spec.cjs', '**/round60.spec.cjs', '**/round59.spec.cjs', '**/round61.spec.cjs', '**/round61e.spec.cjs', '**/round61h.spec.cjs', '**/round62.spec.cjs', '**/round63.spec.cjs', '**/round64.spec.cjs', '**/round65.spec.cjs', '**/round66.spec.cjs', '**/round67.spec.cjs', '**/round68.spec.cjs', '**/round69.spec.cjs', '**/round70.spec.cjs', '**/round71.spec.cjs', '**/round72.spec.cjs', '**/round73.spec.cjs', '**/round74.spec.cjs', '**/round75.spec.cjs', '**/round76.spec.cjs', '**/round77.spec.cjs', '**/round79.spec.cjs', '**/round78.spec.cjs', '**/round80.spec.cjs', '**/round81.spec.cjs', '**/round82.spec.cjs', '**/round83.spec.cjs', '**/round84.spec.cjs', '**/round85.spec.cjs', '**/round86.spec.cjs', '**/round87.spec.cjs', '**/round88.spec.cjs', '**/round89.spec.cjs', '**/round90.spec.cjs', '**/round92.spec.cjs', '**/round93.spec.cjs', '**/round94.spec.cjs', '**/round95.spec.cjs', '**/round96.spec.cjs', '**/round99.spec.cjs', '**/round101.spec.cjs', '**/round102.spec.cjs', '**/round97.spec.cjs', '**/batchB.spec.cjs', '**/batchC.spec.cjs', '**/thailand.spec.cjs', '**/batchD.spec.cjs', '**/round110.spec.cjs', '**/round111.spec.cjs','**/round112.spec.cjs','**/round113b.spec.cjs', '**/round114.spec.cjs', '**/round113a.spec.cjs', '**/round115.spec.cjs', '**/round113c.spec.cjs', '**/round115b.spec.cjs'] : '**/*.spec.cjs',
  timeout: 60000,
  expect: { timeout: 10000 },
  workers: 2,
  maxFailures: process.env.BAKER_NAV_V2 !== '0' ? 0 : 5,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    ...devices['iPhone 13'],
    // Round 27 (H5): en-US now starts in imperial; the suite is written for metric, so its default reader is en-GB.
    // round27.spec.cjs opens en-US on purpose.
    locale: 'en-GB',
    browserName: 'webkit',
    baseURL: 'http://localhost:3015',
    // Round 61h: the one-time pointers (bh_pointers_v1) start seen, so no spec meets a callout it did not ask for;
    // specs that clear localStorage seed the key again, and round61h.spec.cjs starts empty to show them.
    storageState: { cookies: [], origins: [{ origin: 'http://localhost:3015', localStorage: [{ name: 'bh_pointers_v1', value: 'all' }] }] },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [320, 375, 390, 430].map(width => ({
    name: `iphone-webkit-${width}`,
    use: { viewport: { width, height: width === 320 ? 568 : 664 } },
  })),
  webServer: {
    command: 'npm run start -- --hostname localhost --port 3015',
    url: 'http://localhost:3015/fr',
    timeout: 120000,
    reuseExistingServer: false,
  },
});
