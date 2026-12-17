// Round 32 (2 Dec 2026): the live check after round 31 (CLAUDE.md, round 32). Phone side: tests/mobile/round32.spec.cjs.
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
const sa = require('../app/utils/scheduleAvailability.ts');
const at = (d, h, m = 0) => new Date(2026, 11, d, h, m);

// ── 2. A suggested bake is never in the baker's sleep, nor in an undeclared night ────────────────────────────────────
test('2: suggestedBakeInNight reads the baker’s own nights, else 22:00–07:00, for the bake and its preheat', () => {
  const asleep = [{ from: at(3, 23), to: at(4, 7), label: 'Thursday night' }];
  // The live case: Thu 4pm for 9pm, "Bake at Fri 12:30am" inside Asleep 11pm–7am.
  assert.equal(sa.suggestedBakeInNight(at(4, 0, 30), 45, asleep), true);
  assert.equal(sa.suggestedBakeInNight(at(3, 23), 45, asleep), true, 'a bake at the night’s start is inside (a long step)');
  assert.equal(sa.suggestedBakeInNight(at(3, 22, 30), 45, asleep), false, 'before bed, with the baker’s own 11pm night');
  assert.equal(sa.suggestedBakeInNight(at(4, 7, 15), 45, asleep), true, 'its preheat at 6:30am is in the night');
  assert.equal(sa.suggestedBakeInNight(at(4, 7, 45), 45, asleep), false, 'preheat on at 7:00, the night’s end');
  // No sleep declared: the clock night 22:00–07:00.
  assert.equal(sa.suggestedBakeInNight(at(3, 22, 30), 45, null), true);
  assert.equal(sa.suggestedBakeInNight(at(3, 21, 45), 45, null), false);
  assert.equal(sa.suggestedBakeInNight(at(4, 7, 30), 45, null), true, 'preheat at 6:45am');
  assert.equal(sa.suggestedBakeInNight(at(4, 7, 45), 45, null), false);
  assert.equal(sa.suggestedBakeInNight(at(4, 12, 30), 45, null), false);
});

test('2: every suggestion path applies it (later bakes, another day, the short warm-up, the preferment’s later bake)', () => {
  const picker = read('app/components/SchedulePicker.tsx');
  assert.match(picker, /if\(suggestedBakeInNight\(bake,preheatMin\+preheatExtraMin,suggestionNights\(now,bake,candidateBlocks\)\)\)return null;/);
  assert.match(picker, /return option&&suggestedBakeInNight\(option\.bake,preheatMin,suggestionNights\(Date\.now\(\),option\.bake,repairBlocks\)\)\?null:option;/);
  assert.match(picker, /if\(maxDays>0\)\{const own=blocks\.filter\(b=>b\.label\?\.endsWith\(' night'\)\);if\(suggestedBakeInNight\(bake,preheatMin,own\.length\?own:null\)\)continue;\}/);
});

// ── 4. Maestro on the Mix step knows the plan's feeds ───────────────────────────────────────────────────────────────
test('4: the context lists the plan’s starter steps with their days, the next feed first among those not past', () => {
  const mc = require('../app/utils/maestroContext.ts');
  const recipe = { flour: 500, salt: 10, totalDough: 900, wastePct: 1.5, sourdough: { starterGramsMid: 100 } };
  const now = at(2, 10);
  const ctx = mc.buildMaestroContext({ recipe, schedule: null, styleKey: 'pain_levain', numItems: 1, hydration: 72, kitchenTemp: 22, prefermentType: 'levain', locale: 'en', now,
    starterSteps: [{ kind: 'last_fed', time: at(1, 9) }, { kind: 'refresh', time: at(3, 19), feedingRatio: 2 }, { kind: 'pre_mix', time: at(4, 7, 45), feedingRatio: 2 }] });
  const line = ctx.split('\n').find(l => l.startsWith('STARTER STEPS'));
  assert.ok(line, ctx);
  assert.match(line, /feed 1:2:2 Thursday 3 December 2026, 7:00pm \(tomorrow\); last feed before mixing 1:2:2 Friday 4 December 2026, 7:45am \(in 2 days\)\./);
  assert.doesNotMatch(line, /last_fed|Tuesday 1/);
  // A yeast dough has none.
  const yeast = mc.buildMaestroContext({ recipe: { flour: 500, salt: 10, totalDough: 900 }, numItems: 4, hydration: 65, kitchenTemp: 22, starterSteps: [{ kind: 'pre_mix', time: at(4, 7) }] });
  assert.doesNotMatch(yeast, /STARTER STEPS/);
  // Round 72 (2): the shared final feed's destinations follow the steps in the same call.
  assert.match(read('app/components/BakeGuide.tsx'), /measure, starterSteps: starterEvents, sharedFeed: /);
});

// ── 5. A counter starter is not sent back to the fridge ────────────────────────────────────────────────────────────
test('5: "return it to the fridge" only for a fridge-kept starter', () => {
  const out = read('app/components/RecipeOutput.tsx');
  // Round 60 (g): the counter line adds the jar between bakes (fridge, weekly).
  assert.match(out, /\{starterLocation === 'rt'\n\s+\? \(isFr \? 'Après avoir prélevé votre levain, rafraîchissez le reste\. Entre deux fournées[^']*' : 'After taking your starter, feed what remains\. Between bakes, keep it in the fridge and feed it weekly\.'\)/);
});

// ── 6–8. No scale: cups for the starter card, the recipe's volume lines in Preparation, the yeast's spoon first ─────
test('6–8: volumes without a scale, whole millilitres, and the yeast spoon as the amount', () => {
  const k = require('../app/utils/kitchenMeasures.ts');
  assert.equal(k.displayVolume(413, 'water', 'metric', 'en'), '413\u00a0ml', 'the ml line agrees with the grams beside it');
  assert.equal(k.displayVolume(750, 'water', 'metric', 'en'), '750\u00a0ml');
  const out = read('app/components/RecipeOutput.tsx');
  // Round 42 (9): weight first with Cups on, the cups beside it.
  assert.match(out, /const jarAmount = \(g: number\) => noScale \? `\$\{g\} g \(≈ /);
  assert.match(out, /`≈ \$\{cupsOf\('starter', seed\)\} starter \+ \$\{cupsOf\('flour', flour\)\} flour \+ \$\{displayVolume\(water, 'water', m\.units, locale\)\} water`/);
  // Round 41 (1): weight is always the main figure; the yeast's spoon stays on its line.
  assert.doesNotMatch(out, /yeastNoScale/);
  assert.match(out, /grams=\{formatYeastDose\(yeastInfo\.convertedGrams, locale\)\}/);
  const guide = read('app/components/BakeGuide.tsx');
  // Round 42 (9): weight first in "Use now" with Cups on too, the volume under it.
  assert.match(guide, /return \{ value: weight, sub: vol \};/);
  assert.match(guide, /data-use-now-vol/);
});

// ── 9. Piadina's tag; no stray "Bread on its own" ─────────────────────────────────────────────────────────────────
test('9: piadina says its minutes; a bread with no meal says no use line', () => {
  const speed = require('../app/utils/styleSpeed.ts');
  assert.deepEqual(speed.styleSpeedTag('piadina', { fr: false }), { text: 'From 45 min · no yeast', label: 'Ready at the earliest 45 minutes after you start, no yeast' });
  assert.equal(speed.styleSpeedTag('piadina', { fr: true }).text, 'Dès 45 min · sans levure');
  assert.match(read('app/components/SchedulePicker.tsx'), /const preparationMinutes = 45 \+ \(batches - 1\)/);
  assert.match(read('app/components/StylePicker.tsx'), /family\?\(fr\?'Pain seul · sandwichs':'Bread on its own · sandwiches'\):null\):null;/);
});

// ── 10. One duration style; ounces from one conversion ────────────────────────────────────────────────────────────
test('10: durations read "2 h 30" in both languages; the same grams give the same ounces', () => {
  const { formatDuration } = require('../app/utils/duration.ts');
  assert.equal(formatDuration(2.5, 'en'), '2 h 30');
  assert.equal(formatDuration(1.75, 'en-US'), '1 h 45');
  assert.equal(formatDuration(3, 'en'), '3 h');
  assert.equal(formatDuration(0.5, 'en'), '30 min');
  assert.equal(formatDuration(4.5, 'fr'), '4 h 30');
  const u = require('../app/utils/units.ts');
  // Neapolitan's 30 cm ball is 260 g, the sourdough pizza's 265 g: 9.2 and 9.3 oz, one conversion everywhere.
  assert.equal(u.displayWeight(260, 'imperial', 'en'), '9.2 oz');
  assert.equal(u.displayWeight(265, 'imperial', 'en'), '9.3 oz');
});

// ── 11. French busy times ───────────────────────────────────────────────────────────────────────────────────────────
test('11: one French hour format, the weekday row’s short name, and the clash sentence', () => {
  const bw = require('../app/utils/busyWords.ts');
  assert.equal(bw.hoursRange('23:00', '07:00', true), '23h–7h');
  assert.equal(bw.hoursRange('09:30', '18:00', true), '9h30–18h');
  assert.equal(bw.hoursRange('23:00', '07:00', false), '11pm–7am');
  assert.equal(bw.WEEKDAY_DAYTIMES.fr, 'En semaine');
  assert.equal(bw.busyWhen({ labels: ['Work · Fri'], fr: true, workHours: { from: '09:00', to: '18:00' } }), 'pendant vos journées en semaine (9h–18h)');
});

// ── 12. A count says what it counts ─────────────────────────────────────────────────────────────────────────────────
test('12: counted toppings carry a unit', () => {
  const shop = require('../app/utils/shopAmount.ts');
  assert.equal(shop.shopQty(2, 'pcs', 'en'), '2 pcs');
  assert.equal(shop.shopQty(1, 'pcs', 'en'), '1 pc');
  assert.equal(shop.shopQty(2, 'pcs', 'fr'), '2 pièces');
});
