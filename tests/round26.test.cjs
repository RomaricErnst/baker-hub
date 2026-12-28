// Round 26 (29 Nov 2026): launch blockers from the final fresh-eyes test.
// B2 weekday dinners, B1 bake-day texts, H1 early taps, H6 texts that agree. Singapore clock, pinned before any Date.
process.env.TZ = 'Asia/Singapore';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript'), Module = require('node:module');
const resolve = Module._resolveFilename;
Module._resolveFilename = function (r, ...x) { return resolve.call(this, r.startsWith('@/') ? path.join(__dirname, '..', r.slice(2)) : r, ...x); };
const compile = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true }, fileName: f }).outputText, f);
require.extensions['.ts'] = compile; require.extensions['.tsx'] = compile;
const NOW = Date.parse('2026-12-07T12:00:00+08:00'); // Monday noon
const RealDate = Date;
global.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } };
const utils = require('../app/utils.ts');
const av = require('../app/utils/scheduleAvailability.ts');
const sp = require('../app/components/SchedulePicker.tsx');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const H = 3600000;
const SG = s => new Date(s + '+08:00');
const presets = (work, nights) => ({ sleep: { enabled: nights, from: '23:00', to: '07:00' }, work: { enabled: work, from: '09:00', to: '18:00' } });
const ctx = (styleKey, kitchenTemp = 22) => ({ now: NOW, styleKey, kitchenTemp, fridgeTemp: 6, flourStrength: 1, tang: 'balanced', preheatMin: 45, preheatExtraMin: 0,
  planLadder: 'all', mixerType: 'hand', numItems: 4, mixingBatches: 1, prefermentType: 'none', poolishStorage: 'auto', bigaStorage: 'auto', prefOffsetH: 0, prefInFridge: false, targetDoughTemp: 24 });
function plan(styleKey, bake, work, nights) {
  const blocks = av.profileBlocksForBake(new Date(NOW), bake, presets(work, nights));
  const p = sp.automaticCommercialPlan(ctx(styleKey), blocks, bake, {});
  const s = utils.buildSchedule(p.times.start, bake, blocks, 22, 45, 'hand', styleKey, 4, 1, false, 1, undefined, 'all');
  const acts = (s.availabilityActions ?? []).filter(a => +a.at >= NOW);
  return { p, s, conflicts: av.findAvailabilityConflicts(acts, blocks, NOW), night: av.newNightHandsOn(acts, blocks) };
}

test('B2: the weekday reach is only for busy times, lean cold styles, and at most twice their cold', () => {
  const D = { coldH: 12, rtH: 3 };
  const w = o => sp.commercialReadinessWindow({ ...o, flourStrength: 1, kitchenTemp: 22, preheatMin: 45, totalWindowH: 60 });
  assert.equal(w({ ...D, styleKey: 'focaccia' }).from, 19, 'no busy times: the style\'s own window');
  assert.equal(w({ ...D, styleKey: 'focaccia', busy: true }).from, sp.OVERNIGHT_FROM_H);
  assert.equal(sp.overnightReachH('fougasse', { coldH: 8, rtH: 2 }), 18, 'twice the cold plus the room time');
  assert.equal(sp.overnightReachH('roman', { coldH: 0, rtH: 6 }), null, 'room-temperature styles have no cold to stretch');
  assert.equal(sp.overnightReachH('brioche', { coldH: 8, rtH: 2, coldHRequired: true }), null, 'enriched doughs keep their own overnight limit');
  assert.equal(sp.overnightReachH('pain_au_seigle', { coldH: 12, rtH: 3 }), null, 'rye shortens the useful fermentation');
  assert.equal(w({ coldH: 24, rtH: 2, styleKey: 'neapolitan', busy: true }).from, 34, 'a window already longer is unchanged');
});

test('B2: work 9–6 and nights, 22 °C, bake Wed 7:30pm: focaccia and baguette mix the evening before, no night step', () => {
  for (const style of ['focaccia', 'baguette']) {
    const { p, conflicts, night } = plan(style, SG('2026-12-09T20:00:00'), true, true);
    const mix = new Date(p.times.start);
    assert.equal(mix.getDay(), 2, `${style}: mixed on Tuesday`);
    assert.ok(mix.getHours() >= 18, `${style}: after work`);
    assert.deepEqual(conflicts.map(c => c.action.id), [], `${style}: no step in a busy time`);
    assert.deepEqual(night.map(a => a.id), [], `${style}: no undeclared night step`);
  }
});

test('B2: with no busy times the plan is exactly the style\'s own', () => {
  const bake = SG('2026-12-09T19:30:00');
  const a = sp.automaticCommercialPlan(ctx('focaccia'), [], bake, {});
  const win = sp.commercialReadinessWindow({ coldH: 12, rtH: 3, preferredColdH: 16, minColdH: 4, minTotalFermH: 4, flourStrength: 1, kitchenTemp: 22, preheatMin: 45, totalWindowH: (+bake - NOW) / H });
  assert.ok((+bake - +a.times.start) / H <= win.from + 1e-9);
});

test('B2: options name their bake time and two options giving one plan are one', () => {
  const picker = read('app/components/SchedulePicker.tsx');
  // Round 60 (h): the mix shown on the quarter hour (mixShown).
  assert.match(picker, /`Mix \$\{dayClock\(mixShown,'en'\)\}, bake at/); // round 52 (P2); round 71: the mix carries its day
  assert.match(picker, /`Pétrir \$\{dayClock\(mixShown,'fr'\)\}, cuire à/); // round 52 (P2)
  assert.doesNotMatch(picker, /`Start mixing \$\{at\(cleared\.at\)\}`/);
  assert.match(picker, /\.filter\(\(c,i,all\)=>all\.findIndex\(o=>\+o\.bake===\+c\.bake&&\+o\.start===\+c\.start&&o\.prefHours===c\.prefHours\)===i\)/);
  assert.doesNotMatch(picker, /final mixer loads|dernières pétrissées sortent/);
  assert.match(picker, /This timing doesn’t fit this yeast amount\./);
  assert.match(picker, /Cet horaire ne convient pas à cette quantité de levure\./);
});

test('H6: texts that agree, in English and French', () => {
  const guide = read('app/components/BakeGuide.tsx');
  assert.doesNotMatch(guide, /'Smooth; it rises in the fridge\.'/);
  assert.match(guide, /' it looks smooth and a little puffy\.'/);
  assert.match(guide, /' elle est lisse et légèrement gonflée\.'/);
  // One egg count.
  const { eggCountLabel } = require('../app/utils/breadNames.ts');
  assert.equal(eggCountLabel(113, false), '2 eggs and 13 g of another, beaten');
  assert.equal(eggCountLabel(113, true), '2 œufs et 13 g d’un autre, battu');
  // French durations and dates.
  const { formatDuration } = require('../app/utils/duration.ts');
  assert.equal(formatDuration(4.5, 'fr'), '4 h 30');
  assert.equal(formatDuration(4.5, 'fr-FR'), '4 h 30');
  const d1 = SG('2026-12-13T10:00:00'), d2 = SG('2026-12-13T12:30:00');
  assert.equal(/déc\./.test(utils.formatTime(d1, 'fr')), /déc\./.test(utils.formatTime(d2, 'fr')), 'two times of one day read alike');
  // No gap between shaping and a room-temperature proof.
  const s = { divideBallTime: SG('2026-12-08T15:00:00'), divisionMinutes: 15, finalProofStart: SG('2026-12-08T16:00:00'), bakeStart: SG('2026-12-08T20:00:00'), rtWarmupStart: null, coldRetardEnd: null, coldRetard2End: null };
  assert.equal(+utils.finalProofWindow(s, 1).start, +SG('2026-12-08T15:15:00'));
  // Grill outside the US.
  const { ovenTopWord } = require('../app/utils/ovenWords.ts');
  assert.equal(ovenTopWord('finish briefly under the broiler', false), 'finish briefly under the grill');
  assert.equal(ovenTopWord('Finish under the broiler/grill', true), 'Finish under the broiler');
  // Tomatoes, garlic, mozzarella for New York.
  const audited = read('app/lib/auditedPizzaRecipes.json');
  assert.doesNotMatch(audited, /3–4 tbsp/);
  assert.doesNotMatch(audited, /low-moisture mozzarella is preferred/);
  const recipes = JSON.parse(audited);
  for (const r of Object.values(recipes)) for (const i of r.ingredients) if (i.id === 'garlic') assert.ok(i.prepNote?.en, 'garlic has a slicing step');
  // Maestro's French words.
  assert.match(read('app/api/bake-coach/route.ts'), /never « nourrissage »/);
  // Over-picked pizzas: one sentence, and "add a ball" does it.
  const sel = read('app/components/ToppingSelector.tsx');
  assert.match(sel, /pizzas for \$\{numItems\} ball/);
  assert.match(sel, /data-add-balls onClick=\{\(\)=>onAddBalls\(totalQty\)\}/);
});

test('B1: late taps ask which; Step done sits at the top; early taps are kept', () => {
  const guide = read('app/components/BakeGuide.tsx');
  assert.match(guide, /Done at \$\{formatPlanClock\(new Date\(plannedAt\),locale\)\} \(as planned\)/);
  // Round 48 (4): the tap's own clock is a stated time, shown as given (not on the quarter grid).
  // Round 53: a feed's or preferment's "Done just now" reads (and records) the tap on the 5-minute grid.
  assert.match(guide, /Done just now · \$\{formatClock\(new Date\(shownNow\),locale\)\}/);
  assert.match(guide, /Fait à l’instant · /);
  // The open step's own "Step done", near the top; none in the bottom bar.
  // Round 46 (B): a step opened early keeps a plain tick (data-step-done-plain), waits have none.
  // Round 82: the label also carries the named control of an action on a page of several (`data-action-done`).
  // Round 114: one control, in the bottom bar when the step is due, above it once done, at the step's end when early (`StepDone`).
  assert.match(guide, /<StepDone place=\{control\?\.place \?\? 'early'\}[^\n]*data=\{\{ 'data-step-done': '', 'data-action-done': doneLabel \? title : undefined \}\}/);
  // Round 82: the top control reads its action's own name on a page of several ("Balls in the fridge"), else "Step done".
  assert.equal((guide.match(/\{fr \? 'Étape faite' : 'Step done'\}/g) || []).length, 1, 'the held line');
  assert.match(guide, /doneLabel\.todo/);
  const layout = read('app/[locale]/layout.tsx');
  assert.match(layout, /data-early-family/);
  assert.match(read('app/components/OpeningChoices.tsx'), /data-early-family=\{choice\.type\}/);
});
