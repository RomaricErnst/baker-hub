// 7 Dec 2026 round 52 (CLAUDE.md, round 52): the fourth fresh retest (Edinburgh, Nantes, Singapore).
globalThis.__bhSearchSync=true; // round 56: a replan's plan is read at once here (in the app it runs in slices)
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { utils } = require('./load-production.cjs');
const ts = require('typescript');
require.extensions['.tsx'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true }, fileName: filename }).outputText, filename);
process.env.TZ = process.env.TZ || 'UTC';
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const guide = read('app/components/BakeGuide.tsx');
const picker = read('app/components/SchedulePicker.tsx');
const page = read('app/[locale]/page.tsx');
const L = require('../app/utils/bakeLine.ts');
const { stripLayout } = require('../app/components/BakeLine.tsx');
const { riseFitText } = require('../app/utils/riseBand.ts');
const { waterFeelWords } = require('../app/utils/waterFeel.ts');
const { bakeWhat } = require('../app/utils/bakeHeadline.ts');
const { customBlocksForBake } = require('../app/utils/scheduleAvailability.ts');
const { frenchTypography } = require('../app/api/bake-coach/route.ts');
const H = 3600000;

test('1: the button names the due step, else the next (no "Then" on the due card); folds are ticked and current until the next hands-on moment', () => {
  assert.doesNotMatch(guide, /const then = openHere > 0 && openHere === due\.step;/);
  assert.doesNotMatch(guide, /FOLD_CURRENT_MS/);
  // Round 60 (a): within the hour "Go to: …" (« Aller à : … »); earlier the button is the section's forward.
  // Round 81, retired: the section footer of rounds 46–76 (the code this pinned) is gone; Preparation (round 78) and Baking & serving (round 81) are direct guides, their bar is ‹ Previous / Next ›. assert.match(guide, /const lead = dueNow \? \(l === 'fr' \? 'Maintenant' : 'Now'\) : \(l === 'fr' \? 'Aller à' : 'Go to'\);/);
  // Round 81, retired: the section footer of rounds 46–76 (the code this pinned) is gone; Preparation (round 78) and Baking & serving (round 81) are direct guides, their bar is ‹ Previous / Next ›. assert.match(guide, /Round 65 \(T1, P2[\s\S]*names it, "Next: Take the dough out/ /* round 65 (T1, P2): the button names the next Preparation step while one is ahead; the section's way on only when the oven's time has come or every step is done */);
  assert.match(guide, /data-fold-tick=\{f\.id\}/);
  assert.match(guide, /localStorage\.setItem\(progressKey \+ ':folds'/);
  // The bar: a next step whose time has come is "fold 1 now", never "in 0 min".
  const at = s => new Date(Date.parse(s + 'Z'));
  const model = L.buildBakeLine({ locale: 'en', start: at('2026-12-11T18:00'), startKey: 'mix', steps: [{ key: 'divide', at: at('2026-12-11T20:30'), label: 'Shape' }],
    bakeAt: at('2026-12-12T18:30'), actions: [{ id: 'mix', at: at('2026-12-11T18:00') }, { id: 'fold-1', at: at('2026-12-11T19:15') }] });
  const due = L.nowState(model, Date.parse('2026-12-11T19:20Z'), { key: 'fold-1', label: 'Fold 1', at: Date.parse('2026-12-11T19:15Z') }, 'en');
  assert.equal(due.text, 'Rising · fold 1 now');
  assert.equal(due.due, true);
  assert.equal(L.nowState(model, Date.parse('2026-12-11T19:20Z'), { key: 'fold-1', label: 'Rabat 1', at: Date.parse('2026-12-11T19:15Z') }, 'fr').text, 'En pousse · rabat 1 maintenant');
  const ahead = L.nowState(model, Date.parse('2026-12-11T18:42Z'), { key: 'fold-1', label: 'Fold 1', at: Date.parse('2026-12-11T19:15Z') }, 'en');
  assert.match(ahead.full, /in 35 min$/); // round 55: the step's count, by 5 min
});

test('2: a take-out ticked early: the dough is out of the fridge, and the card says when to check', () => {
  const at = s => new Date(Date.parse(s + 'Z'));
  const model = L.buildBakeLine({ locale: 'en', start: at('2026-12-11T18:00'), startKey: 'mix', steps: [{ key: 'cold-in-2', at: at('2026-12-11T20:45'), label: 'In' }, { key: 'cold-out-2', at: at('2026-12-12T13:30'), label: 'Out' }],
    bakeAt: at('2026-12-12T18:30'), actions: [{ id: 'mix', at: at('2026-12-11T18:00') }, { id: 'cold-in-2', at: at('2026-12-11T20:45') }, { id: 'cold-out-2', at: at('2026-12-12T13:30') }] });
  const next = { key: 'preheat', label: 'Preheat', at: Date.parse('2026-12-12T17:45Z') };
  assert.match(L.nowState(model, Date.parse('2026-12-12T12:30Z'), next, 'en').text, /^In the fridge/);
  assert.match(L.nowState(model, Date.parse('2026-12-12T12:30Z'), next, 'en', { outEarly: true }).text, /^Out of the fridge · preheat/);
  assert.match(guide, /Out \$\{formatPlanDuration\(early \/ 3600000, 'en'\)\} early: start checking from/);
});

test('3: the blend is the chosen share of the whole flour; the preferment comes from the first flour; totals exact', () => {
  const schedule = utils.buildSchedule(new Date('2026-09-21T08:00Z'), new Date('2026-09-23T18:00Z'), [], 21, 60, 'hand', 'neapolitan');
  const blend = { flour1: 'pizza00', flour2: 'manitoba', ratio1: 80 };
  for (const pref of ['poolish', 'biga']) {
    const r = utils.calculateRecipe('neapolitan', 'home_oven_standard', 8, 260, 21, 'normal', schedule, 4, pref === 'biga' ? 'fresh' : 'instant', 'custom', 'hand', undefined, undefined, undefined, blend, pref, null, undefined, undefined, undefined, false, 1.5, false, undefined, 12);
    assert.equal(r.flourParts.reduce((s, p) => s + p.grams, 0), r.flour);
    assert.ok(Math.abs(r.flourParts[0].grams / r.flour * 100 - 80) < 0.2, JSON.stringify(r.flourParts));
    assert.ok(r.flourParts[0].grams >= r.preferment.prefFlour);
  }
  // A direct dough is unchanged by this (the blend on the whole flour, as before).
  const d = utils.calculateRecipe('neapolitan', 'home_oven_standard', 8, 260, 21, 'normal', schedule, 4, 'instant', 'custom', 'hand', undefined, undefined, undefined, blend, 'none', null, undefined, undefined, undefined, false, 1.5, false, undefined, 12);
  assert.equal(d.flourParts[0].pct, 80);
  assert.match(guide, /recipe\.flourParts && recipe\.flourParts\.length > 1/);
});

test('4, 5, 6, 7: no weekday question; the no-home-cadence line only when true; the commercial jump; recommended never busy', () => {
  assert.doesNotMatch(page, /data-weekday-line/);
  assert.match(picker, /isSourdough&&!feedFreeSeenRef\.current&&simpleConflicts\.some/);
  assert.match(picker, /const clearJumpMs = Math\.max\(0, \.\.\.readinessConflicts\.map/);
  assert.match(read('app/components/ScheduleKeyTimings.tsx'), /const recommended=!!nearest&&nearest\.at===anchor\.planned&&free\(nearest\.at\);/);
  assert.match(read('app/components/ScheduleKeyTimings.tsx'), /Later leaves too little time to rise\./);
  assert.match(page, /You changed the bake time to/);
});

test('P2: copy, days, typography, strip', () => {
  assert.equal(bakeWhat('bread', 'pain_levain', 1, false), '1 sourdough loaf');
  assert.equal(bakeWhat('bread', 'pain_levain', 1, true), '1 pain au levain');
  assert.equal(waterFeelWords(27, true, 21), 'à peine tiède');
  assert.equal(waterFeelWords(27, false, 21), 'barely warm');
  assert.equal(waterFeelWords(27, false, 30), 'barely cool');
  // Round 55 (owner): against the plan, a weaker flour holds less, a stronger or equal one fits.
  assert.equal(riseFitText('day', 'en', 'overnight'), 'Holds less than your plan');
  assert.equal(riseFitText('overnight', 'fr', 'overnight'), 'Convient à votre planning d’une nuit');
  assert.equal(riseFitText('days', 'en', 'day'), 'Fits your same-day plan');
  assert.equal(frenchTypography("L'eau à 22 °C, 65 % : prêt ?"), 'L’eau à 22 °C, 65 % : prêt ?');
  // Monday to Thursday shifts: four days a week.
  const blocks = customBlocksForBake(new Date('2026-12-07T08:00Z'), new Date('2026-12-14T08:00Z'), [{ id: 's', label: 'Shift', repeat: 'weekdays', from: '07:00', to: '19:00', days: [1, 2, 3, 4] }]);
  assert.deepEqual([...new Set(blocks.map(b => b.from.getUTCDay()))].sort(), [1, 2, 3, 4]);
  // Strip: every segment keeps its place word where it fits, and a longer spell is never narrower than a shorter one.
  const segs = [{ key: 'pref', kind: 'room', place: 'pref', from: 0, to: 48 * H, label: 'Biga 48 h' },
    { key: 's0', kind: 'room', place: 'room', from: 48 * H, to: 51 * H, label: 'Room 3 h' },
    { key: 's1', kind: 'fridge', place: 'fridge', from: 51 * H, to: 69 * H, label: 'Fridge 18 h' },
    { key: 's2', kind: 'out', place: 'out', from: 69 * H, to: 74 * H, label: 'Out 5 h' },
    { key: 'oven', kind: 'oven', place: 'oven', from: 74 * H, to: 74 * H + 60000, label: '' }];
  for (const width of [280, 330]) {
    const layout = stripLayout(segs, width, l => l.length * 6.5);
    const w = layout.map(l => l.x1 - l.x0);
    assert.ok(Math.abs(layout[4].x1 - width) < 0.01);
    assert.ok(w[3] >= w[1] - 0.5 && w[0] >= w[2] - 0.5 && w[2] >= w[3] - 0.5, JSON.stringify(w));
    assert.ok(layout[2].showLabel, 'the fridge spell keeps its word');
  }
  assert.ok(stripLayout(segs, 330, l => l.length * 6.5).slice(0, 4).every(l => l.showLabel));
});

test('A: the preferment takes the strongest flour, topped up from the next; the whole dough keeps the blend; every place agrees', () => {
  const React = require('react'), { renderToStaticMarkup } = require('react-dom/server'), { NextIntlClientProvider } = require('next-intl');
  const Recipe = require('../app/components/RecipeOutput.tsx').default;
  const { recipeStages, prefermentFlourByPart } = require('../app/utils/recipeStages.ts');
  const mc = require('../app/utils/maestroContext.ts');
  const schedule = utils.buildSchedule(new Date('2026-09-21T08:00Z'), new Date('2026-09-24T18:00Z'), [], 21, 60, 'hand', 'neapolitan');
  // Hervé (Nantes): Caputo Pizzeria (W ~270) 80 % + Caputo Manitoba Oro (W ~370) 20 %, 8 pizzas, a biga.
  const herve = { flour1: 'pizza00', flour2: 'pizza00', ratio1: 80, w1: 270, w1Source: 'typical', brandProduct: 'Caputo Pizzeria', w2: 370, w2Source: 'typical', customFlour2Name: 'Caputo Manitoba Oro' };
  const make = (blend, pct, pref = 'biga') => utils.calculateRecipe('neapolitan', 'home_oven_standard', 8, 260, 21, 'normal', schedule, 4, 'fresh', 'custom', 'hand', undefined, undefined, undefined, blend, pref, null, pct, undefined, undefined, false, 1.5, false, undefined, 48);
  for (const [blend, pct, label] of [[herve, 20, 'Hervé 80/20 with his 20 % biga: all Manitoba'], [herve, 30, 'a 30 % biga: Manitoba, topped up from the Pizzeria'], [{ ...herve, ratio1: 50 }, 20, 'a 50/50 blend']]) {
    const r = make(blend, pct);
    const pf = r.preferment.prefFlour;
    // The whole dough is the chosen blend, the totals exact.
    assert.equal(r.flourParts.reduce((s, p) => s + p.grams, 0), r.flour, label);
    assert.ok(Math.abs(r.flourParts[0].grams / r.flour * 100 - blend.ratio1) < 0.2, label);
    const byPart = prefermentFlourByPart(r);
    assert.equal(byPart[0] + byPart[1], pf, label);
    assert.equal(byPart[1], Math.min(pf, r.flourParts[1].grams), `${label}: the strong flour first`);
    // Recipe stages: the preferment's flours and the final dough's rest of each.
    const st = recipeStages(r);
    const prefRows = st[0].rows.filter(x => x.kind === 'flour');
    assert.deepEqual(prefRows.map(x => [x.part, x.grams]).sort(), byPart.map((g, i) => [i, g]).filter(x => x[1] > 0).sort(), label);
    const finalRows = st[1].rows.filter(x => x.kind === 'flour');
    finalRows.forEach(x => assert.equal(x.grams + byPart[x.part], r.flourParts[x.part].grams, label));
    // Maestro: the same flours and grams.
    const ctx = mc.buildMaestroContext({ recipe: r, schedule: null, styleKey: 'neapolitan', numItems: 8, hydration: 60, kitchenTemp: 21, prefermentType: 'biga', locale: 'fr', units: 'metric' });
    for (const [i, g] of byPart.entries()) if (g > 0) assert.match(ctx, new RegExp(`${g}g ${r.flourParts[i].name}`), label);
    // The Recipe as rendered: the biga's stage names each flour with its grams (FR and EN).
    for (const locale of ['fr', 'en']) {
      const html = renderToStaticMarkup(React.createElement(NextIntlClientProvider, { locale, messages: require(`../messages/${locale}.json`), timeZone: 'UTC' },
        React.createElement(Recipe, { result: r, numItems: 8, itemWeight: 260, styleName: 'Neapolitan', styleKey: 'neapolitan', mixerType: 'hand', kitchenTemp: 21, fermEquivHours: 60, mode: 'custom', prefermentType: 'biga', flourBlend: blend, explicitFlour: true }))).replace(/[  ]/g, ' ');
      const stage = html.slice(html.indexOf('data-stage="preferment"'), html.indexOf('data-stage="final"')).replace(/<[^>]+>/g, '|');
      for (const [i, g] of byPart.entries()) if (g > 0) { assert.ok(stage.includes(r.flourParts[i].name), `${label} ${locale}`); assert.ok(stage.replace(/\|+/g,'|').replace(/\|? ?g\b/g,' g').replace(/\s+/g,' ').includes(`${g} g`), `${label} ${locale}: ${g} g`); }
    }
  }
  // Hervé's 20 % biga is the Manitoba's whole 20 % share (it was all Pizzeria); a 30 % biga is topped up from the Pizzeria.
  const h = make(herve, 20), hb = prefermentFlourByPart(h);
  assert.deepEqual(hb, [0, h.flourParts[1].grams]);
  const t = make(herve, 30), tb = prefermentFlourByPart(t);
  assert.ok(tb[0] > 0 && tb[1] === t.flourParts[1].grams);
  // The guide's preferment line, its batches and Timeline read the same helper.
  assert.match(guide, /prefermentFlourByPart\(recipe\)\.map\(\(g, i\) => \(\{ g, part: recipe\.flourParts!\[i\] \}\)\)/);
  assert.match(guide, /const inPref = recipe\.preferment \? prefermentFlourByPart\(recipe\)/);
  assert.match(read('app/components/Timeline.tsx'), /prefermentFlourByPart\(recipe\)/);
  // A levain keeps its starter flour on the first flour, as before.
  const lv = make(herve, 20, 'levain');
  assert.equal(lv.prefFlourParts, undefined);
});

test('B: focaccia sits first in Brioches & sharing', () => {
  const nav = read('app/lib/breadNavigation.ts');
  assert.match(nav, /id:'sharing'[^\n]*keys:\['focaccia','brioche','pain_viennois','fougasse'\]/);
  assert.doesNotMatch(nav, /id:'sandwich'[^\n]*'focaccia'/);
});
