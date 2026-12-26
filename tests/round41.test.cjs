// Round 41 (4 Dec 2026; CLAUDE.md, round 41). Phone side: tests/mobile/round41.spec.cjs (EN/FR, 320 and 390).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
require('./load-production.cjs');
const ts = require('typescript');
require.extensions['.tsx'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true }, fileName: filename }).outputText, filename);
const k = require('../app/utils/kitchenMeasures.ts');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const nb = s => s.replace(/ /g, ' ');

test('1: the Cups line: "≈ 5 cups", round 37’s within-5 % cups, none under 15 g, bulk rows only', () => {
  assert.equal(nb(k.cupsLine('flour', 625, 'metric', 'en')), '≈ 5 cups');
  assert.equal(nb(k.cupsLine('flour', 625, 'metric', 'fr')), '≈ 5 tasses');
  assert.equal(nb(k.cupsLine('flour', 600, 'imperial', 'en')), '≈ 5 cups');
  assert.equal(nb(k.cupsLine('water', 413, 'imperial', 'en')), '≈ 1 ¾ cups');
  assert.equal(nb(k.cupsLine('water', 413, 'metric', 'fr')), '≈ 1 tasse ⅝');
  assert.equal(k.cupsLine('flour', 14, 'metric', 'en'), null);
  assert.ok(k.cupsLine('water', 15, 'metric', 'en'));
  for (const kind of ['salt', 'oil', 'sugar']) assert.equal(k.isCupKind(kind), false, `${kind} keeps its spoons`);
  for (const kind of ['flour', 'water', 'milk', 'starter']) assert.equal(k.isCupKind(kind), true);
  // Within 5 % of the true volume from 50 g to 1 kg of flour (US cups).
  for (let g = 50; g <= 1000; g += 5) {
    const m = nb(k.cupsLine('flour', g, 'imperial', 'en')).match(/^≈ (\d+)?\s?([¼½¾⅛⅜⅝⅞])?\s*cups?$/);
    if (!m) continue; // tablespoons where no cup amount is within 5 %
    const v = (+m[1] || 0) + ({ '¼': .25, '½': .5, '¾': .75, '⅛': .125, '⅜': .375, '⅝': .625, '⅞': .875 }[m[2]] || 0);
    assert.ok(Math.abs(v - g / 120) / (g / 120) <= 0.05, `${g} g → ${v} cups`);
  }
  assert.equal(k.cupsNote('imperial', 'en'), 'Cups are approximate, about 120 g of flour each.');
  assert.equal(k.cupsNote('metric', 'fr'), 'Tasses approximatives, environ 127 g de farine chacune.' /* round 50 (11) */);
});

test('1: the view is off by default in every locale, remembered, and migrates Baker’s % and the no-scale setting', () => {
  const store = o => key => (key in o ? o[key] : null);
  assert.deepEqual(k.readRecipeView(store({})), { pct: false, cups: false });
  assert.deepEqual(k.readRecipeView(store({ bh_bakers_pct: '1' })), { pct: true, cups: false });
  assert.deepEqual(k.readRecipeView(store({ bh_measure: 'noScale' })), { pct: false, cups: true });
  assert.deepEqual(k.readRecipeView(store({ bh_measure: 'noScale', bh_recipe_view_v1: '{"pct":true,"cups":false}' })), { pct: true, cups: false });
  const saved = {}; k.writeRecipeView((key, v) => { saved[key] = v; }, { pct: true, cups: true });
  assert.deepEqual(JSON.parse(saved[k.RECIPE_VIEW_KEY]), { pct: true, cups: true });
  assert.equal(k.measureOf({ pct: false, cups: true }), 'noScale');
  assert.equal(k.measureOf({ pct: true, cups: false }), 'scale');
  // No locale enters the default (en-US included: it already shows ounces).
  assert.doesNotMatch(read('app/utils/kitchenMeasures.ts').match(/export function readRecipeView[\s\S]*?\n}/)[0], /locale|en-US/);
});

test('1: the chips replace the three links: toggle buttons, names, a polite live region, weight always the amount', () => {
  const out = read('app/components/RecipeOutput.tsx');
  assert.doesNotMatch(out, /No kitchen scale\?|data-bakers-pct-toggle|data-no-scale/);
  assert.match(out, /aria-pressed=\{on\} aria-label=\{name\}/);
  assert.match(out, /'Afficher les pourcentages du boulanger' : 'Show baker’s percentages'/);
  assert.match(out, /'Afficher les tasses, approximatives' : 'Show cups, approximate'/);
  assert.match(out, /aria-live="polite" data-view-said/);
  assert.match(out, /'Pourcentages affichés' : 'Percentages shown'/);
  // Round 93 (owner's design): no plus signs; on, a check with the cream tint and brown border (globals.css .bh-view-chip).
  assert.match(out, /\{on && <span className="bh-view-chip-check">✓<\/span>\}/);
  assert.match(read('app/globals.css'), /\.bh-view-chip\[aria-pressed="true"\] > span \{ background:var\(--cream\); border:1\.5px solid var\(--terra\)/, 'on: cream fill and a brown border, never a filled button');
  assert.doesNotMatch(out, /const swap =|yeastNoScale/);
  assert.match(out, /'Ajuster les %' : 'Adjust %'/);
  assert.match(out, /'Ajusté' : 'Adjusted'\}\{' · '\}/);
});

/** A function declaration of page.tsx, by name. */
function pageFunction(name) {
  const src = read('app/[locale]/page.tsx');
  const tree = ts.createSourceFile('page.tsx', src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let found; (function visit(n) { if (ts.isFunctionDeclaration(n) && n.name?.text === name) found = n.getText(tree); ts.forEachChild(n, visit); })(tree);
  return found;
}

test('2: Adjust is Fine-tune for the recipe on screen: adopts the recipe’s method, no carry, no checks, Simple’s plan rules', () => {
  const open = pageFunction('openAdjust');
  assert.ok(open);
  assert.doesNotMatch(open, /applyLastCustomCarry|setPresetSteps|chooseMode|customizeFromSimple|lastCustomCarryRef/);
  assert.match(open, /'oven=' \+ ovenType/); assert.match(open, /'mixer=' \+ mixerType/); assert.match(open, /'flour=recipe'/); assert.match(open, /'yeast=' \+ yeastType/);
  assert.match(open, /setPrefermentChosen\(true\)/);
  assert.match(open, /openSetupStep\(10, true\)/);
  const page = read('app/[locale]/page.tsx');
  assert.match(page, /const planLadder: PlanLadder = tab === 'simple' \|\| adjustOpen \|\| \(simplePlanKept && \(prefermentType === 'none' \|\| prefermentType === 'levain'\)\) \? 'all' : 'hot';/); // round 113 (A2): Customize on a Simple recipe keeps its plan rules
  // No edit: back to Simple and the Recipe without regenerating; an edit regenerates, then Undo is offered.
  const finish = pageFunction('finishAdjust');
  assert.match(finish, /if \(recipeInputKey === a\.key && !protocolStale && !planReplanPending\) \{ closeAdjust\(false\); return; \}/);
  const close = pageFunction('closeAdjust');
  assert.match(close, /setConfirmedSettings\(a\.confirmed\)/, 'what Adjust adopted is not left as a choice');
  assert.match(close, /if \(changed\) \{ setFineTunedSimple\(true\); setAdjustUndo\(a\.snapshot\); \}/);
  // Nothing Adjust adopted is remembered as last time's Custom choice.
  assert.match(page, /if \(!recipeGenerated \|\| !bakeType \|\| adjustOpen\) return;\n    rememberLastEquipment/);
  // A Simple bake fine-tuned through Adjust keeps its entered amounts' rules.
  assert.match(page, /const customRules = tab === 'custom' \|\| fineTunedSimple;/);
});

test('3: My bake in Simple lists only what the baker decided, and the Fine-tune row after an adjustment', () => {
  const page = read('app/[locale]/page.tsx');
  assert.match(page, /const simpleSuggestedRows = \{ '3': !\(ovenType && confirmed\('oven', ovenType\)\) \};/);
  assert.match(page, /reviewValues=\{\{ 3: simpleOvenReview, 7: reviewTiming \}\}/);
  assert.match(page, /fineTuneRow=\{fineTunedSimple && recipeGenerated && reviewDough \?/);
  assert.match(page, /modeChip=\{\{ value: 'simple', onClick: customizeFromSimple, label: customizeRowLabel \}\}/, 'the way to Custom stays');
});
