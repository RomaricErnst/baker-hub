// Round 28 (30 Nov 2026): findings of the second fresh-eyes retest. Pure parts; the engine parts are swept through the
globalThis.__bhSearchSync=true; // round 56: a replan's plan is read at once here (in the app it runs in slices)
// real picker (tests/roundtrip, round 28 report). Singapore clock.
process.env.TZ = 'Asia/Singapore';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript'), Module = require('node:module');
const resolve = Module._resolveFilename;
Module._resolveFilename = function (r, ...x) { return resolve.call(this, r.startsWith('@/') ? path.join(__dirname, '..', r.slice(2)) : r, ...x); };
const compile = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true }, fileName: f }).outputText, f);
require.extensions['.ts'] = compile; require.extensions['.tsx'] = compile;
const NOW = Date.parse('2026-11-30T15:00:00+08:00'); // Monday afternoon
const RealDate = Date;
global.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } };
const av = require('../app/utils/scheduleAvailability.ts');
const sp = require('../app/components/SchedulePicker.tsx');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const page = fs.readFileSync(path.join(__dirname, '../app/[locale]/page.tsx'), 'utf8');
const picker = fs.readFileSync(path.join(__dirname, '../app/components/SchedulePicker.tsx'), 'utf8');
const at = s => new Date(s + '+08:00');

test('B1: another bake is one dated line in the busy list', () => {
  const spans = [{ from: at('2026-12-04T11:00'), to: at('2026-12-04T13:45') }, { from: at('2026-12-05T09:00'), to: at('2026-12-05T09:10') }, { from: at('2026-12-05T13:00'), to: at('2026-12-05T14:00') }];
  assert.equal(sp.otherBakeSpansText(spans, false), 'Fri 11:00am–1:45pm · Sat 9:00–9:10am, 1:00–2:00pm');
  assert.equal(sp.otherBakeSpansText(spans, true), 'ven. 11h00–13h45 · sam. 9h00–9h10, 13h00–14h00');
  assert.match(picker, /data-other-bake-busy/);
});

test('B1: starter steps are not blocked by another bake; its dough steps still are; nothing changes without one (rule B)', () => {
  const other = { from: at('2026-12-05T07:00'), to: at('2026-12-05T09:00'), label: 'Pizza night · other bake' };
  const work = { from: at('2026-12-04T09:00'), to: at('2026-12-04T18:00'), label: 'Work · Fri' };
  const feed = { id: 'starter-feed', at: at('2026-12-05T07:00') }, mix = { id: 'mix', at: at('2026-12-05T07:30') };
  assert.equal(av.findAvailabilityConflicts([feed], [other]).length, 0);
  assert.equal(av.findAvailabilityConflicts([mix], [other]).length, 1);
  assert.equal(av.findAvailabilityConflicts([{ id: 'starter-feed', at: at('2026-12-04T10:00') }], [work]).length, 1);
  const own = [work];
  assert.equal(av.starterBusyBlocks(own), own, 'the same array with no other bake');
  assert.deepEqual(av.starterBusyBlocks([work, other]), [work]);
  assert.ok(av.isOtherBakeBlock({ label: 'Soirée pizza · autre fournée' }));
});

test('B1: a sourdough bake ignores the other bake’s short touches; the search always ends; one statement', () => {
  assert.match(page, /return yeastType==='sourdough'\?out\.filter\(block=>\+block\.to-\+block\.from>15\*60000\):out;/);
  assert.match(picker, /const TARGET_SEARCH_BUDGET_MS = 8000;/);
  // Round 42: harnesses may lift the budget (window.__bhSearchBudgetMs); the app's is TARGET_SEARCH_BUDGET_MS.
  assert.match(picker, /\|\|TARGET_SEARCH_BUDGET_MS;/);
  // Round 51 (4): the same day's levers do not count against the default search's budget; the search ends within twice it.
  // Round 70 (6): a search with nothing found yet goes on to four times the budget.
  assert.match(picker, /if\(\(counted>budget\|\|worked>2\*budget\)&&!\(nothingYet&&worked<=4\*budget\)\)\{/);
  assert.doesNotMatch(picker, /'Find compatible times'/);
  // Simple's card appears for any busy clash (no 12-row list of "I can cover this step").
  assert.match(picker, /simpleSuggestion\|\|simpleOnlyFridgeClash\|\|customDecision\|\|simpleConflicts\.length>0/);
  // "Bake at 2:30pm" has no second line "Bake · 2:30pm".
  // Round 48 (8): a moved bake says by how much ("Bake 15 min later") instead of nothing.
  assert.match(picker, /cleared\.id==='bake'\)\{/);
  assert.match(picker, /data-suggest-diff/);
});

test('B1: replace or plan both, asked once; banners belong to their bake', () => {
  const { switchSubject } = require('../app/components/SwitchBakeDialog.tsx');
  assert.equal(switchSubject('pizza', 'New York pizza', '', 4, false), 'your New York pizza');
  assert.equal(switchSubject('pizza', 'Pizza new-yorkaise', '', 4, true), 'votre pizza new-yorkaise');
  assert.equal(switchSubject('pizza', 'Classic Neapolitan', '', 4, false), 'your Classic Neapolitan pizza');
  assert.equal(switchSubject('bread', 'Focaccia', 'focaccia', 1, true), 'votre focaccia');
  const Dialog = require('../app/components/SwitchBakeDialog.tsx').default;
  const en = renderToStaticMarkup(React.createElement(Dialog, { fr: false, subject: 'your New York pizza', onAnswer() {} }));
  assert.match(en, /Replace your New York pizza, or plan both\?/); assert.match(en, />Replace</); assert.match(en, />Plan both</);
  const fr = renderToStaticMarkup(React.createElement(Dialog, { fr: true, subject: 'votre pizza new-yorkaise', onAnswer() {} }));
  assert.match(fr, /Remplacer votre pizza new-yorkaise, ou prévoir les deux \?/);
  assert.match(page, /if \(!switchAnswered && switchFromRef\.current && recipeGenerated && bakeType\) \{ setSwitchAsk/);
  assert.match(page, /if \(answer === 'replace' && old\) retireReplacedBake\(old\);/);
  // startOver and every restore clear the banner of the bake that was on screen.
  // Round 47 (3): the change base goes with the banner.
  assert.ok((page.match(/setPlanMoved\(null\); setChangeBase\(null\); acceptedSnapRef\.current = null; acceptedAmountsRef\.current = null;/g) || []).length >= 3);
});

test('H1: "Finished mixing just now" ends the mix at the tap', () => {
  const { LateDoneChoice } = require('../app/components/BakeGuide.tsx');
  const { NextIntlClientProvider } = require('next-intl');
  let recorded = null;
  const el = (fr, lead) => React.createElement(LateDoneChoice, { fr, plannedAt: NOW - 3600000, tappedAt: NOW, finishLeadMs: lead, onPlanned() {}, onAt: t => { recorded = t; } });
  assert.match(renderToStaticMarkup(el(false, 45 * 60000)), /Finished mixing just now · 3:00pm/);
  assert.match(renderToStaticMarkup(el(true, 45 * 60000)), /Pétrissage terminé à l’instant · 15h00/);
  assert.match(renderToStaticMarkup(el(false, undefined)), /Done just now · 3:00pm/);
  void NextIntlClientProvider; void recorded;
  const status = fs.readFileSync(path.join(__dirname, '../app/components/BakeStartStatus.tsx'), 'utf8');
  // Round 114: the status card is gone (one button names the step due; the record is made on the step), so this is read on the step.
});

test('H2: party size change: Update recipe, the service follows the dough balls, Remove 2 pizzas, a named 44 px close', () => {
  const { partyPacing, longServiceTip } = require('../app/utils/partyPacing.ts');
  const { trimPicks } = require('../app/components/pizzaParty/SelectionCoverage.tsx');
  const Coverage = require('../app/components/pizzaParty/SelectionCoverage.tsx').default;
  const pizza = (id, ovenTemp = 'high') => ({ id, ovenTemp, ingredients: [1, 2] });
  const picks = [{ pizza: pizza('a'), qty: 4 }, { pizza: pizza('b'), qty: 5 }, { pizza: pizza('c'), qty: 3 }];
  const p = partyPacing(picks, 'home_oven_standard', new Set(), 10);
  assert.equal(p.totalMin, 150, '10 pizzas, about 2 h 30');
  assert.equal(partyPacing(picks, 'home_oven_standard').totalMin, 180);
  assert.match(longServiceTip(p, false), /^About 4 pizzas an hour: share each one as it comes out\./) /* round 65 (P7) */;
  assert.equal(longServiceTip(partyPacing(picks, 'pizza_oven', new Set(), 10), false), null, 'a pizza oven already bakes in waves');
  assert.deepEqual(trimPicks({ a: 4, b: 5, c: 3 }, 10), { a: 4, b: 5, c: 1 });
  assert.deepEqual(trimPicks({ a: 4, b: 5, c: 1 }, 8), { a: 4, b: 4 });
  const html = renderToStaticMarkup(React.createElement(Coverage, { selected: 12, planned: 10, locale: 'en', onRemoveExtra() {} }));
  assert.match(html, /Remove 2 pizzas/);
  assert.match(renderToStaticMarkup(React.createElement(Coverage, { selected: 12, planned: 10, locale: 'fr', onRemoveExtra() {} })), /Retirer 2 pizzas/);
  const party = fs.readFileSync(path.join(__dirname, '../app/components/PizzaParty.tsx'), 'utf8');
  assert.match(party, /aria-label=\{locale === 'fr' \? 'Fermer' : 'Dismiss'\}/);
  assert.match(party, /minWidth: 44, minHeight: 44/);
  assert.match(page, /protocolStale\|\|planReplanPending\|\|qtyDraft&&recipeGenerated\?/);
});

test('H3: a cold focaccia proofs at least 2 h in its tray below 28 °C; spread, not shaped', () => {
  const u = require('../app/utils.ts');
  const { trayShapeTitle } = require('../app/utils/breadNames.ts');
  assert.equal(u.TRAY_PROOF_AFTER_COLD_H.focaccia, 2);
  // The tester's case: another bake's touches until 12:20 and its bake at 13:00 used to stretch the fridge to 11:45.
  const bake = at('2026-12-05T13:00'), start = at('2026-12-04T20:45');
  const blocks = [{ from: at('2026-12-05T09:00'), to: at('2026-12-05T09:10'), label: 'Pizza lunch · other bake' }, { from: at('2026-12-05T12:15'), to: at('2026-12-05T14:00'), label: 'Pizza lunch · other bake' }];
  const s = u.buildSchedule(start, bake, blocks, 22, 20, 'hand', 'focaccia', 1, 1, false, 1, undefined, 'all');
  const exit = s.coldRetard2End ?? s.coldRetardEnd;
  assert.ok(+bake - +exit >= 2 * 3600000, `out ${(+bake - +exit) / 3600000} h`);
  assert.equal(trayShapeTitle('focaccia', 1, false), 'Spread the dough in the tray');
  assert.equal(trayShapeTitle('focaccia', 1, true), 'Étaler la pâte dans la plaque');
  assert.equal(trayShapeTitle('pain_levain', 1, false), null);
  assert.match(page, /data-take-out-warm/) /* round 65 (R02): the Recipe's line is the take-out row's warm-up */;
});
