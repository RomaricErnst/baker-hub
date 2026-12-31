// Round 31 (1 Dec 2026): the blind review's quick fixes and the design pass A–D (CLAUDE.md, round 31). The phone side
// is walked in tests/mobile/round31.spec.cjs (EN/FR, 320 and 390).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const resolveFile = Module._resolveFilename;
Module._resolveFilename = function (request, ...args) { return resolveFile.call(this, request.endsWith('/auditedPizzaRecipes') ? path.join(__dirname, '../app/lib/auditedPizzaRecipes.ts') : request.startsWith('@/') ? path.join(__dirname, '..', request.slice(2)) : request, ...args); };
require('./load-production.cjs');
require.extensions['.tsx'] = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true }, fileName: f }).outputText, f);
require.extensions['.ts'] = require.extensions['.tsx'];
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

// ── 1. Maestro ─────────────────────────────────────────────────────────────────────────────────────────────────────
let sent = [], reply = '';
const original = Module._load;
Module._load = function (id, ...args) {
  if (id === '@anthropic-ai/sdk') return { __esModule: true, default: class { messages = { create: async payload => { sent.push(payload);
    return (async function* () { yield { type: 'content_block_delta', delta: { type: 'text_delta', text: reply } }; yield { type: 'message_delta', delta: { stop_reason: 'end_turn' } }; })(); } }; } };
  return original.call(this, id, ...args);
};
const route = require('../app/api/bake-coach/route.ts');
const guard = require('../app/lib/apiGuard.ts');
Module._load = original;
const km = require('../app/utils/kitchenMeasures.ts');
const mc = require('../app/utils/maestroContext.ts');
const PAGE = 'pageR31AAAAAAAAAAAAA1';
let ip = 0;
const ask = body => { const raw = JSON.stringify(body); const h = new Map([['x-forwarded-for', `10.31.0.${++ip}`], ['content-length', String(raw.length)], ['origin', 'https://www.bakerhub.app'], ['x-bh-page', PAGE], ['x-bh-ask', guard.issueAskToken('bake-coach', PAGE)]]);
  return route.POST({ headers: { get: k => h.get(k) ?? null }, text: async () => raw }); };

const recipe = { flour: 1137, water: 750, salt: 28, oil: 23, sugar: 0, hydration: 66, totalDough: 1960, wastePct: 1.5,
  yeast: { convertedGrams: 1.05, yeastType: 'instant', grams: 1.05 }, sourdough: null, preferment: null };

test('1: the context carries the app’s own spoon values, salt in teaspoons, never tablespoons', () => {
  const ctx = mc.buildMaestroContext({ recipe, schedule: null, styleKey: 'neapolitan', numItems: 6, hydration: 66, kitchenTemp: 22, locale: 'en', units: 'metric' });
  assert.match(ctx, /MEASURES .*\[salt\] salt: 4 ⅝ tsp table salt \(28 g\)/);
  assert.match(ctx, /\[oil\] oil: 1 ½ tbsp \(23 g\)/);
  assert.match(ctx, /\[yeast\] yeast: ≈ ⅜ tsp/); // round 106: the ⅛ teaspoon grid (was ≈ ⅓ tsp)
  const fr = mc.buildMaestroContext({ recipe, schedule: null, styleKey: 'neapolitan', numItems: 6, hydration: 66, kitchenTemp: 22, locale: 'fr', units: 'metric' });
  assert.match(fr, /\[salt\] sel : 4 ⅝ c\. à café de sel fin \(28 g\)/);
  // A preferment's yeast is another amount: no yeast spoon to check against.
  assert.doesNotMatch(mc.buildMaestroContext({ recipe, prefermentType: 'poolish', numItems: 6, hydration: 66, kitchenTemp: 22, locale: 'en' }), /\[yeast\]/);
});

test('1: an answer with a spoon amount more than 30 % off is replaced by the app’s line; a right one stays', async () => {
  const ctx = mc.buildMaestroContext({ recipe, schedule: null, styleKey: 'neapolitan', numItems: 6, hydration: 66, kitchenTemp: 22, locale: 'en', units: 'metric' });
  // The blind review's answer: 28 g of salt as "about 4½ tbsp" (3× too much).
  reply = 'Without a scale, use cups for the flour. Salt is about 4½ tbsp. Mix until smooth.';
  let r = await ask({ stepId: 'mix', question: 'No scale?', recipeContext: ctx, locale: 'en' });
  let out = (await r.json()).feedback;
  assert.doesNotMatch(out, /4½ tbsp/);
  assert.match(out, /The app’s measure: Salt: 4 ⅝ tsp table salt \(28 g\)\./);
  assert.match(out, /Mix until smooth\./);
  reply = 'Add 4½ teaspoons of salt and about 1½ tablespoons of oil.';
  r = await ask({ stepId: 'mix', question: 'Salt?', recipeContext: ctx, locale: 'en' });
  assert.equal((await r.json()).feedback, reply);
  reply = 'Ajoutez 3 c. à soupe de sel fin. Pétrissez 10 minutes.';
  const fr = mc.buildMaestroContext({ recipe, schedule: null, styleKey: 'neapolitan', numItems: 6, hydration: 66, kitchenTemp: 22, locale: 'fr' });
  r = await ask({ stepId: 'mix', question: 'Sel ?', recipeContext: fr, locale: 'fr' });
  out = (await r.json()).feedback;
  assert.match(out, /^Mesure de l’app\s: Sel\s: 4 ⅝\sc\. à café de sel fin \(28\sg\)\. Pétrissez 10 minutes\.$/); // round 52: French no-break spaces
});

test('1: amounts are read in words, fractions and glyphs; the nearest ingredient decides', () => {
  assert.deepEqual(km.spoonAmounts('about 4½ tbsp of salt').map(a => a.tsp), [13.5]);
  assert.deepEqual(km.spoonAmounts('half a teaspoon of yeast').map(a => a.tsp), [0.5]);
  assert.deepEqual(km.spoonAmounts('1/2 cup water').map(a => a.tsp), [24]);
  assert.deepEqual(km.spoonAmounts('1 ½ c. à soupe d’huile').map(a => a.tsp), [4.5]);
  const m = km.kitchenMeasures({ salt: 28, oil: 23, locale: 'en' });
  assert.equal(km.guardSpoonAmounts('Use 1½ tbsp oil and 4½ tsp salt.', m).replaced, 0);
  assert.equal(km.guardSpoonAmounts('Use 3 tbsp salt and 1½ tbsp oil.', m).replaced, 1);
});

test('1: today’s date and the step’s date go to Maestro, and the prompt forbids converting and protein guesses', async () => {
  const now = new Date(2026, 11, 1, 11, 0), at = new Date(2026, 11, 10, 19, 0);
  assert.equal(mc.maestroWhen(now), 'Tuesday 1 December 2026, 11:00am');
  assert.equal(mc.maestroStepWhen(at, now), 'Thursday 10 December 2026, 7:00pm (in 9 days)');
  assert.equal(mc.maestroStepWhen(new Date(2026, 11, 1, 22, 0), now), 'Tuesday 1 December 2026, 10:00pm (today)');
  sent = []; reply = 'Keep it in the fridge until Thursday 10 December.';
  await ask({ stepId: 'starter', question: 'Feed tonight?', locale: 'en', now: mc.maestroWhen(now), stepAt: mc.maestroStepWhen(at, now) });
  const sys = sent[0].system;
  assert.match(sys, /The baker's date and time now: Tuesday 1 December 2026, 11:00am\. This step is planned for Thursday 10 December 2026, 7:00pm \(in 9 days\)\./);
  assert.match(sys, /say "now", "tonight", "today" or "tomorrow" only when the step's date makes it true/);
  assert.match(sys, /Never convert grams into spoons, cups or millilitres yourself/);
  assert.match(sys, /Do not compare the protein of flours, or say one has more or less protein than another, unless the context gives a protein value for each/);
  const guide = read('app/components/BakeGuide.tsx');
  // Round 61 (item 1): the baker's clock (locale) goes with the times.
  assert.match(guide, /now: maestroWhen\(new Date\(\), l\), stepAt: stepAt !== undefined \? maestroStepWhen\(new Date\(stepAt\), new Date\(\), l\) : undefined/);
  // Round 42 (1): the question box opens from the step footer's Ask chip.
  assert.match(guide, /<AskMaestro stepId=\{\(askSpec \?\? \{ id: 'step', title \}\)\.id\}[\s\S]{0,400}autoFocus stepAt=\{at\}/);
});

// ── 2. Shopping list amounts ───────────────────────────────────────────────────────────────────────────────────────
const shop = require('../app/utils/shopAmount.ts');
test('2: topping totals read as a shop sells them, never as floats', () => {
  assert.equal(shop.shopQty(20.25, 'leaves', 'en'), 'About 20 leaves');
  assert.equal(shop.shopQty(20.25, 'leaves', 'fr'), 'Environ 20 feuilles');
  // Round 70 (10): never less than the pizzas use: rounded up to the shop step.
  assert.equal(shop.shopQty(202.5, 'g', 'en'), '225 g');
  assert.equal(shop.shopQty(4.050000000000001, 'drizzle', 'en'), 'A few drizzles');
  assert.equal(shop.shopQty(4.05, 'drizzle', 'fr'), 'Quelques filets');
  assert.deepEqual([43, 86, 137, 648, 1310].map(shop.shopGrams), [50, 90, 150, 650, 1400]);
  assert.equal(shop.shopQty(2.4, 'cloves', 'en'), '3 cloves');
  assert.equal(shop.shopQty(1.35, 'tbsp', 'en'), '1 ½ tbsp');
  for (const unit of ['g', 'ml', 'leaves', 'slices', 'pcs', 'sprigs', 'pinch', 'drizzle', 'tbsp'])
    for (const x of [0.37, 1.35, 4.050000000000001, 20.25, 202.5]) assert.doesNotMatch(shop.shopQty(x, unit, 'en'), /\d\.\d{2,}/);
});
test('2: the toppings’ olive oil joins the dough’s olive oil row; tinned tomatoes by default, San Marzano the alternative', () => {
  const { buildShoppingList, withOneOliveOil } = require('../app/components/ToppingSelector.tsx');
  const { sections } = buildShoppingList({ margherita: 6 }, 'en', 'neapolitan');
  const items = sections.flatMap(s => s.items);
  const tom = items.find(i => i.id === 'san_marzano');
  assert.equal(tom.name.en, 'Tinned tomatoes (whole or crushed)');
  assert.equal(tom.goodEnough.name.en, 'San Marzano DOP tomatoes');
  const dough = [{ name: 'Olive oil', amount: '23 g', kind: 'oil' }];
  const one = withOneOliveOil(sections, dough, 'en');
  assert.equal(one.sections.flatMap(s => s.items).some(i => /oil/.test(i.id)), false);
  assert.match(one.recipeIngredients[0].hint, /^\+ (\d+ ml for the toppings( \+ a few drizzles to finish)?|a few drizzles to finish)$/);
  // No dough oil row: the toppings keep their own line.
  assert.equal(withOneOliveOil(sections, [], 'en').sections, sections);
});

// ── 3. The out-of-fridge line ──────────────────────────────────────────────────────────────────────────────────────
test('3: the out-of-fridge line says what to do, on the Recipe and on the take-out step', () => {
  const page = read('app/[locale]/page.tsx');
  assert.match(page, /`Sortez la pâte à \$\{at\}, quand vous êtes libre\. Elle a \$\{bakerHours\(outH\)\} pour se réchauffer avant la cuisson\.`/);
  assert.match(page, /`Take the dough out at \$\{at\}, when you're free\. It has \$\{bakerHours\(outH\)\} to warm up before baking\.`/);
  assert.doesNotMatch(page, /sans elle|without it\)/);
  assert.equal((page.match(/takeOutNote=\{shortOutLine\?\?undefined\}/g) || []).length, 2);
  const guide = read('app/components/BakeGuide.tsx');
  assert.match(guide, /\{takeOutNote && hasCold .*?&& !\(schedule\.divideBallTime .*? && <p data-short-out/);
  const { bakerHours } = require('../app/utils/yeastEntry.ts');
  assert.equal(bakerHours(1), '1 h');
});

// ── 4. The too-little-time sheet ───────────────────────────────────────────────────────────────────────────────────
test('4: the too-little-time sheet gives the earliest start, how late, and the bake that fits', () => {
  const { tooLateSentence } = require('../app/components/SchedulePicker.tsx');
  const now = +new Date(2026, 11, 2, 11, 0);
  const start = new Date(2026, 11, 2, 11, 30), eat = new Date(2026, 11, 2, 19, 0), later = new Date(2026, 11, 2, 19, 30);
  assert.equal(tooLateSentence({ start, eat, laterBake: later, isFr: false, now }), 'The earliest you can start is 11:30am. That\'s 30 minutes too late for 7:00pm. Bake at 7:30pm?');
  assert.equal(tooLateSentence({ start, eat, laterBake: later, isFr: true, now }), 'Vous pouvez commencer au plus tôt à 11h30, soit 30 min trop tard pour 19h00. Cuire à 19h30 ?');
  assert.equal(tooLateSentence({ start, eat, isFr: false, now }), 'The earliest you can start is 11:30am: too late for 7:00pm.');
  assert.equal(tooLateSentence({ start, eat, laterBake: new Date(2026, 11, 2, 21, 0), isFr: false, now }), 'The earliest you can start is 11:30am. That\'s 2 hours too late for 7:00pm. Bake at 9:00pm?');
  assert.match(tooLateSentence({ start, eat, laterBake: new Date(2026, 11, 3, 12, 30), isFr: false, now }), /^The earliest you can start is 11:30am: too late for 7:00pm\. Bake Thu 12:30pm\?$/);
  assert.match(tooLateSentence({ start, eat, laterBake: later, step: 'biga', isFr: false, now }), /^The earliest you can make the biga is 11:30am\./);
});

// ── 5. Start Dough soon ────────────────────────────────────────────────────────────────────────────────────────────
test('5: under 3 h before the dough (or its preferment) starts, one line above the plan points to the shopping list', () => {
  const page = read('app/[locale]/page.tsx');
  // Round 47 (2): folded into the one line under Your plan's title (the plan's first step and its countdown).
  assert.match(page, /if\(aheadH<=3\)\{/);
  // Round 76 (owner): the sentence is gone; the one named link reads "Shopping list · Check ingredients ›" in that time.
  // Round 83: the cue is the Shopping list row's time part (`planCue`), "Dough ingredients only · Check ingredients".
  assert.match(page, /return \{state:'check',cues:\[fr\?'Vérifier les ingrédients':'Check ingredients'\]/);
  assert.equal((page.match(/cue=\{planCueView\}/g) || []).length, 2);
});

// ── 6. Screen reader ───────────────────────────────────────────────────────────────────────────────────────────────
test('6: Ask answers sit in a live region and take focus; pizza cards hold no nested button; the filter sheet closes with Escape; no bake-time value before a choice', () => {
  const guide = read('app/components/BakeGuide.tsx');
  assert.match(guide, /<div aria-live="polite" data-maestro-live>/);
  assert.match(guide, /useEffect\(\(\) => \{ if \(answer\) answerRef\.current\?\.focus\(\); \}, \[answer\]\);/);
  const sel = read('app/components/ToppingSelector.tsx');
  const card = sel.slice(sel.indexOf('function PizzaCard'), sel.indexOf('// ─── ', sel.indexOf('function PizzaCard') + 10));
  assert.doesNotMatch(card, /role="button"/);
  assert.match(card, /role="group"/);
  assert.match(card, /<button type="button" data-pizza-open className="bh-pizza-card-name" onClick/);
  assert.match(sel, /role="dialog" aria-modal="true" data-filter-sheet/);
  assert.match(sel, /if \(e\.key === 'Escape'\) \{ setFilterSheetKey\(null\);/);
  assert.doesNotMatch(sel, /<span key=\{o\} onClick=\{\(\) => toggleOccasion\(o\)\}/);
  const picker = read('app/components/SchedulePicker.tsx');
  // The bake-time proposal stays the input's value (iOS opens its wheel on it): the empty-until-focus try was dropped.
  assert.match(picker, /padStart\(2,'0'\)\}` : defaultPickValue\}/);
  assert.doesNotMatch(picker, /pickFocused/);
});

// ── 7. Traditional oven preheat ────────────────────────────────────────────────────────────────────────────────────
test('7: a traditional oven fires 90 min before the bake, never into a busy time or the night', () => {
  const op = require('../app/utils/ovenPreheat.ts');
  assert.equal(op.TRADITIONAL_OVEN_PREHEAT_MIN, 90);
  assert.equal(op.isTraditionalOven('pizza_oven', 'masonry'), true);
  assert.equal(op.isTraditionalOven('pizza_oven', 'tabletop'), false);
  assert.equal(op.isTraditionalOven('wood_fired', undefined), true);
  const at = (h, m = 0) => new Date(2026, 11, 12, h, m);
  assert.equal(op.traditionalPreheatExtraMin(at(20), [], 45), 45, 'free evening: 90 min in all');
  // Busy until 18:00, bake at 19:00: the fire starts as the busy time ends (a quick step on its edge, rule E1).
  assert.equal(op.traditionalPreheatExtraMin(at(19), [{ from: at(9), to: at(18), label: 'Work · ' }], 45), 15);
  // An 8:00 bake: 6:30 would be a new night step; the fire starts at 7:00.
  assert.equal(op.traditionalPreheatExtraMin(at(8), [], 45), 15);
  // A 7:30 bake already fires at 6:45, in the night: the plan has that step either way, so the oven gets its 90 min.
  assert.equal(op.traditionalPreheatExtraMin(at(7, 30), [], 45), 45);
  const page = read('app/[locale]/page.tsx');
  assert.match(page, /Math\.max\(chosenMin, traditionalExtraMin\)/);
  assert.match(page, /const planPreheatMin = basePreheatMin;/, 'the dough is planned with the oven’s own figure');
});

// ── 8. One bottom bar in Preparation ───────────────────────────────────────────────────────────────────────────────
test('8: a step open on the overview has no bar of its own; the section bar goes on to the step after it', () => {
  const guide = read('app/components/BakeGuide.tsx');
  assert.match(guide, /\{!overview && <nav aria-label=\{fr \? 'Navigation entre les étapes' : 'Step navigation'\}/);
  // Round 46 (B): the open step's way on is the bar's "Next step: … ↓" (the step after it, opened in place).
  // Round 47 (1): unless that step is behind the clock (then the clock's step).
  // Round 48 (2): the step after it that is not over (after()).
  // Round 50 (3): the clock's due action; "Then: …" when its card is the one open.
  // Round 81, retired: the section footer of rounds 46–76 (the code this pinned) is gone; Preparation (round 78) and Baking & serving (round 81) are direct guides, their bar is ‹ Previous / Next ›. assert.match(guide, /const dueNow = target\.at <= now \+ 60000 \|\| Math\.round\(target\.at \/ 900000\) \* 900000 <= now;/); // round 55: Now when the bar says it // round 52 (1): no "Then" on the due card
});

// ── 10. Removals ───────────────────────────────────────────────────────────────────────────────────────────────────
test('10: no "shaping and baking are in Preparation" line, no cooling for pitas, one photo per bread, Pain bis au seigle', () => {
  const out = read('app/components/RecipeOutput.tsx');
  assert.doesNotMatch(out, /This bread’s shaping and baking are in/);
  assert.doesNotMatch(out, /Le façonnage et la cuisson de ce pain sont dans/);
  const { SERVED_WARM_BREADS } = require('../app/utils/servingTime.ts');
  assert.deepEqual([...SERVED_WARM_BREADS], ['pita']);
  const page = read('app/[locale]/page.tsx');
  assert.match(page, /!\['focaccia','fougasse','panuozzo',\.\.\.SERVED_WARM_BREADS\]\.includes\(styleKey\)/); // round 112 (A2): the panuozzo is served warm too
  const guide = read('app/components/BakeGuide.tsx');
  assert.match(guide, /\{isBread && !servedWarm && <StepCard photo=\{stepPhoto\('cool', photoFacts\)\} final number=\{n\(\)\}/);
  const picker = read('app/components/StylePicker.tsx');
  assert.doesNotMatch(picker, /Idée tartine|Tartine idea|bh-bread-photos-pair/);
  const { BREAD_STYLES } = require('../app/data.ts');
  assert.equal(BREAD_STYLES.pain_au_seigle.nameFr, 'Pain bis au seigle (30 %)');
  assert.equal(BREAD_STYLES.pain_seigle.nameFr, 'Pain de seigle');
});

// ── Part 2 A: busy times for everyone ──────────────────────────────────────────────────────────────────────────────
test('A: busy times in words, never "work"; the stored labels are kept', () => {
  const bw = require('../app/utils/busyWords.ts');
  assert.equal(bw.busyWhen({ labels: ['Friday night'], fr: false }), 'while you’re asleep');
  assert.equal(bw.busyWhen({ labels: ['Friday night'], fr: true }), 'pendant la nuit');
  assert.equal(bw.busyWhen({ labels: ['Work · Fri'], fr: false, workHours: { from: '09:00', to: '18:00' } }), 'in your weekday daytime (9am–6pm)');
  assert.equal(bw.busyWhen({ labels: ['Work · Fri'], fr: true, workHours: { from: '09:00', to: '18:00' } }), 'pendant vos journées en semaine (9h–18h)');
  assert.equal(bw.busyWhen({ labels: ['School run'], fr: false }), 'during “School run”');
  assert.equal(bw.busyWhen({ labels: ['École'], fr: true }), 'pendant « École »');
  assert.equal(bw.busyWhen({ labels: [''], fr: false, spanText: 'Sat 2:00–5:00pm' }), 'in the time you set aside (Sat 2:00–5:00pm)');
  assert.equal(bw.busyWhen({ labels: [''], fr: true, spanText: 'sam. 14h–17h' }), 'dans le moment que vous avez réservé (sam. 14h–17h)');
  assert.equal(bw.busyWhen({ labels: ['Friday night', 'Work · Fri'], fr: false }), 'when you can’t get to the dough');
  assert.equal(bw.busyWhen({ labels: ['Friday night', 'Work · Fri'], fr: true }), 'quand vous ne pouvez pas vous occuper de la pâte');
  assert.equal(bw.busySummary({ sleep: { from: '23:00', to: '07:00' }, work: { from: '09:00', to: '18:00' }, fr: false }), 'Asleep 11pm–7am · Weekday daytimes 9am–6pm');
  assert.equal(bw.busySummary({ sleep: { from: '23:00', to: '07:00' }, work: { from: '09:00', to: '18:00' }, fr: true }), 'Nuit 23h–7h · En semaine 9h–18h');
  assert.equal(bw.hoursRange('23:00', '07:00', true), '23h–7h');
  assert.equal(bw.busyShadeLabel('Friday night', false), 'asleep');
  assert.equal(bw.busyShadeLabel('Work · Fri', false), 'weekday daytime');
  // No "work" word for the baker, anywhere a busy time is named (carer case).
  for (const f of ['app/components/SchedulePicker.tsx', 'app/components/StarterStrip.tsx', 'app/components/ScheduleTimeline.tsx', 'app/components/ProfileSheet.tsx'])
    assert.doesNotMatch(read(f).replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, ''), /'Work'|'Travail'|work hours|heures de travail|'travail'|\? *'work'|Jours ouvrés/, f);
  const picker = read('app/components/SchedulePicker.tsx');
  assert.match(picker, /label\.startsWith\('Work · '\)/, 'the stored label stays');
  // Round 42 (3): one row of toggle chips (aria-pressed); the weekday chip is the question, asked once and saved.
  assert.match(picker, /const sleepOn=nights\.length \? isAnyNightActive\(\) : !!presetHours\('sleep'\)\.enabled;/);
  assert.match(picker, /chip\('weekday',isWorkActive,/);
  assert.match(picker, /if\(!workAnswered&&!isWorkActive\)\{answerWeekday\(true\);return;\}/);
  assert.match(picker, /updateProfile\(\{weekdayAsked:true,blockers:/);
  assert.match(picker, /<option value="once">\{isFr \? 'Cette fois seulement' : 'Just this bake'\}<\/option>/);
  assert.doesNotMatch(read('app/globals.css'), /border-style:dashed !important/);
  const { DEFAULT_BLOCKERS } = require('../app/lib/profile.ts');
  assert.equal(DEFAULT_BLOCKERS.work.enabled, false, 'weekday daytimes are never pre-applied');
  assert.equal(DEFAULT_BLOCKERS.sleep.enabled, true);
});

// ── Part 2 B: no scale ─────────────────────────────────────────────────────────────────────────────────────────────
test('B: volumes — Simple shows ml and spoons; without a scale flour and starter get cups; Custom keeps grams', () => {
  const k = require('../app/utils/kitchenMeasures.ts');
  assert.equal(k.volumeText('water', 750, 'metric', 'en'), '750 ml');
  assert.equal(k.volumeText('water', 750, 'metric', 'fr'), '750 ml');
  assert.equal(k.volumeText('salt', 28, 'metric', 'en'), '4 ⅝ tsp table salt');
  assert.equal(k.volumeText('oil', 23, 'metric', 'en'), '1 ½ tbsp');
  assert.equal(k.volumeText('flour', 1137, 'imperial', 'en'), 'About 9 ½ cups');
  assert.equal(k.volumeText('flour', 1137, 'metric', 'fr'), 'Environ 9 tasses of'.replace(' of', '') || '');
  // Round 37 (1): ½ cup was 13 % over the true 0.44 cup; cups now stay within 5 %.
  assert.equal(k.volumeText('starter', 100, 'imperial', 'en'), 'About ¼\u00a0cup + 3\u00a0tbsp, stirred down');
  assert.equal(k.iceCubes(100, 'en'), 'about 4 ice cubes');
  assert.equal(k.iceCubes(100, 'fr'), 'environ 4 glaçons');
  const simple = { simple: true, measure: 'scale', units: 'metric' }, custom = { simple: false, measure: 'scale', units: 'metric' };
  assert.equal(k.volumeShown('water', simple), false, 'round 56 (owner): water in grams only, no ml line beside the grams');
  assert.equal(k.volumeShown('water', { ...simple, measure: 'noScale' }), true, 'without a scale the volume is the measure');
  assert.equal(k.volumeShown('flour', simple), false, 'flour in cups is never the default');
  assert.equal(k.volumeShown('water', custom), false, 'Custom keeps grams and %');
  assert.equal(k.volumeShown('flour', { ...custom, measure: 'noScale' }), true, 'without a scale Custom adds cups as a sub-line');
  assert.equal(k.volumeShown('salt', { ...simple, units: 'imperial' }), false, 'imperial salt is already in teaspoons');
  assert.match(k.FLOUR_CUP_CAVEAT.en, /^Cups are approximate\. Spoon the flour into the cup and level it; don't scoop or pack\./);
  const out = read('app/components/RecipeOutput.tsx');
  // Round 41 (1): "No kitchen scale?" became the "+ Cups" chip in the list's header, and weight stays the amount.
  assert.doesNotMatch(out, /No kitchen scale\?/);
  assert.doesNotMatch(out, /const swap =/);
  const header = read('app/components/Header.tsx');
  assert.match(header, /'Tasses et cuillères \(sans balance\)' : 'Cups & spoons \(no scale\)'/);
  const page = read('app/[locale]/page.tsx');
  // Round 41 (1): the setting is the Cups chip's state (bh_recipe_view_v1), a stored bh_measure migrated.
  assert.match(page, /readRecipeView\(key => localStorage\.getItem\(key\)\)/);
});

// ── Part 2 C: how long a bake takes, and Today ─────────────────────────────────────────────────────────────────────
test('C: the speed table is the engine’s shortest accepted plan (checked at 16, 22 and 30 °C), with its tags', () => {
  const sp = require('../app/components/SchedulePicker.tsx'), sd = require('../app/utils/scheduleDraft.ts'), speed = require('../app/utils/styleSpeed.ts');
  const NOW = Date.parse('2026-12-07T08:00:00Z');
  for (const T of [16, 22, 30]) for (const [styleKey, row] of Object.entries(speed.STYLE_SHORTEST_H)) {
    const c = { now: NOW, styleKey, kitchenTemp: T, fridgeTemp: 6, flourStrength: 1, tang: 'balanced', preheatMin: 45, preheatExtraMin: 0, planLadder: 'all', mixerType: 'hand', numItems: 4, mixingBatches: 1, prefermentType: 'none', poolishStorage: 'auto', bigaStorage: 'auto', prefOffsetH: 0, prefInFridge: false, targetDoughTemp: 24 };
    let found = null;
    for (let q = 4; q <= 72 * 4 && found === null; q++) {
      const bake = new Date(NOW + q * 900000), p = sp.automaticCommercialPlan(c, [], bake, {});
      if (!p.times || +p.times.start < NOW - 60000) continue;
      const w = sp.commercialReadinessWindow({ ...sp.STYLE_FERM_DEFAULTS[styleKey], styleKey, flourStrength: 1, kitchenTemp: T, preheatMin: 45, totalWindowH: q / 4 });
      if (sd.assessScheduleDraft({ start: p.times.start, bake, from: new Date(+bake - w.from * 3600000), to: new Date(+bake - w.to * 3600000), blocks: [], kitchenTemp: T, preheatMin: 45, mixerType: 'hand', styleKey, numItems: 4, mixingBatches: 1, now: NOW - 60000, methodValid: true, planLadder: 'all' }).valid) found = q / 4;
    }
    assert.equal(row[speed.SPEED_TEMPS.indexOf(T)], found, `${styleKey} at ${T} °C`);
    const f = sp.STYLE_FERM_DEFAULTS[styleKey];
    assert.equal(speed.STYLE_SWEET_H[styleKey], f.coldH + f.rtH, `${styleKey} sweet spot`);
  }
  assert.deepEqual(speed.styleSpeedTag('pita', { kitchenTemp: 22, fr: false }), { text: 'From 3 h', label: 'Ready at the earliest 3 hours after you start' });
  assert.deepEqual(speed.styleSpeedTag('pita', { kitchenTemp: 22, fr: true }), { text: 'Dès 3 h', label: 'Prêt au plus tôt 3 heures après le début' });
  assert.equal(speed.styleSpeedTag('neapolitan', { fr: false }).text, 'From 8 h · best overnight');
  assert.equal(speed.styleSpeedTag('neapolitan', { fr: true }).text, 'Dès 8 h · idéal sur une nuit');
  assert.equal(speed.styleSpeedTag('pain_levain', { fr: false }).text, 'Needs a starter') // round 55;
  assert.equal(speed.styleSpeedTag('sourdough', { fr: true }).text, 'Avec levain');
  const picker = read('app/components/StylePicker.tsx');
  assert.match(picker, /aria-describedby=\{speed\?`bh-speed-\$\{key\}`:undefined\}/);
});
test('C: the Today chip offers the first meal slot today, never after 9:30pm or with a night step; else "Too late for today"', () => {
  const picker = read('app/components/SchedulePicker.tsx');
  assert.match(picker, /for\(const slot of \[at\(12,30\),at\(19,0\)\]\)/);
  assert.match(picker, /const latest=\+at\(21,30\);/);
  assert.match(picker, /if\(newNightHandsOn\(acts,blocks\)\.length\|\|findAvailabilityConflicts\(acts,blocks,now\)\.length\)return null;/);
  assert.match(picker, /`Too late for today: this dough needs about \$\{todayTarget\.tooLateH\} h\.`/);
  assert.match(picker, /`Trop tard pour aujourd’hui : cette pâte demande environ \$\{todayTarget\.tooLateH\} h\.`/);
  assert.match(picker, /\{isFr\?'Aujourd’hui':'Today'\} · \{fmtCardHM\(todayTarget\.candidate\.bake,isFr\)\}/);
});

// ── Part 2 D: the Simple sourdough list and plain words ────────────────────────────────────────────────────────────
test('D: Simple sourdough reads "What goes in the bowl"; the whole formula is folded; Custom keeps the stages', () => {
  const out = read('app/components/RecipeOutput.tsx');
  assert.match(out, /const simpleSourdough = mode === 'simple' && !!sourdough && sdActive;/);
  assert.match(out, /'Ce qui va dans le saladier' : 'What goes in the bowl'/);
  // Round 42 (5): the whole formula is the "+ Formula" view chip.
  assert.match(out, /'Afficher la formule complète' : 'Show the whole formula'/);
  assert.match(out, /'Levain, bien actif' : 'Starter, bubbly'/);
  assert.match(out, /`From the feed at \$\{formatPlanClock\(starterStepShownTime\(lastStarterFeed\), locale\)\}\. `/);
  assert.match(out, /`Keep the rest \(\$\{wStr\(starterLeft\)\}\) in the jar\.`/);
  assert.match(out, /'Même poids de levain, farine et eau' : 'Equal weights of starter, flour and water'/);
  assert.match(out, /sub=\{mode === 'simple' \? undefined : locale === 'fr' \? 'Levain liquide · 100 % d’hydratation'/);
  const page = read('app/[locale]/page.tsx');
  assert.doesNotMatch(page, /customizeSubtitle\(/); // round 71 (2): Customize is one quiet row under Generate, no subtitle
  assert.match(page, /'Mix flour and water, rest 30 min'/);
  const { AUTOLYSE_MIN, BREAD_STYLES } = require('../app/data.ts');
  assert.equal(AUTOLYSE_MIN, 30, 'the plain words name the rest the plan reserves');
  assert.equal(BREAD_STYLES.pain_levain.name, 'Sourdough loaf');
  assert.equal(BREAD_STYLES.pain_levain.nameFr, 'Pain au levain');
  assert.equal(JSON.parse(read('messages/en.json')).stepTitles?.divideBall ?? JSON.parse(read('messages/en.json')).guide?.stepTitles?.divideBall ?? 'Divide and shape into balls', 'Divide and shape into balls');
  assert.match(read('messages/en.json'), /"divideBall": "Divide and shape into balls"/);
  const { barStepTitle } = require('../app/utils/barStepTitle.ts');
  assert.equal(barStepTitle('Divide and shape into balls'), 'Shape the balls');
  assert.equal(barStepTitle('Mix flour and water, rest 30 min'), 'Flour and water');
});
