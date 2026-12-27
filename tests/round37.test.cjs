// Round 37 (3 Dec 2026, the big run before friends; CLAUDE.md, round 37). Phone side: tests/mobile/round37.spec.cjs.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
require('./load-production.cjs');
const ts = require('typescript');
require.extensions['.tsx'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true }, fileName: filename }).outputText, filename);
const k = require('../app/utils/kitchenMeasures.ts');

// ── 1. No-scale cups within 5 % of the true volume ──────────────────────────────────────────────────────────────
const GLYPH = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅛': 0.125, '⅜': 0.375, '⅝': 0.625, '⅞': 0.875 };
/** The shown amount back in cups (tbsp and tsp as fractions of the cup the mode uses). */
function shownCups(s, metric) {
  const tbspCup = metric ? 15 / 250 : 14.79 / 236.6;
  let cups = 0;
  for (const part of s.split('+')) {
    const m = part.trim().match(/^(\d+)?\s?([½¼¾⅛⅜⅝⅞])?\s*(cups?|tbsp|tsp|tasses?|c\. à soupe|c\. à café)\s*([½¼¾⅛⅜⅝⅞])?$/);
    assert.ok(m, `parsable: ${s}`);
    const v = (+m[1] || 0) + (GLYPH[m[2]] || 0) + (GLYPH[m[4]] || 0);
    cups += /tbsp|soupe/.test(m[3]) ? v * tbspCup : /tsp|café/.test(m[3]) ? v * tbspCup / 3 : v;
  }
  return cups;
}

test('1: cups (water, milk, flour, starter) stay within 5 % of the true volume from 50 to 1,000 g', () => {
  const cases = [
    ['water', g => k.displayVolume(g, 'water', 'imperial', 'en'), g => g / 236.6, false],
    ['milk', g => k.displayVolume(g, 'milk', 'imperial', 'en'), g => g / 1.03 / 236.6, false],
    ['flour', g => k.flourCups(g, 'imperial', 'en'), g => g / 120, false],
    ['flour metric FR', g => k.flourCups(g, 'metric', 'fr'), g => g / (120 * 250 / 236.6), true],
    ['starter', g => k.starterCups(g, 'imperial', 'en'), g => g / 227, false],
    ['starter metric', g => k.starterCups(g, 'metric', 'en'), g => g / (227 * 250 / 236.6), true],
  ];
  for (const [name, shown, truth, metric] of cases) {
    for (let g = 50; g <= 1000; g++) {
      const s = shown(g), err = Math.abs(shownCups(s, metric) - truth(g)) / truth(g);
      assert.ok(err <= 0.05 + 1e-9, `${name} ${g} g: "${s}" is ${(err * 100).toFixed(1)} % off`);
    }
  }
  // The blocker: 413 g of water read "1 ½ cups" (14 % short); 207 g read "¾ cup".
  assert.equal(k.displayVolume(413, 'water', 'imperial', 'en'), '1 ¾\u00a0cups');
  assert.equal(k.displayVolume(207, 'water', 'imperial', 'en'), '⅞\u00a0cup');
  assert.equal(k.flourCups(1137, 'imperial', 'en'), '9 ½\u00a0cups', 'a ¼ grid that is true enough stays');
  assert.equal(k.starterCups(100, 'imperial', 'en'), '¼\u00a0cup + 3\u00a0tbsp');
  assert.equal(k.cupAmount(1.745, 1 / 16).cups, 1.75);
});

// ── 2. "Lukewarm" only for warm water (round 38 replaced "a little warmer than the room" by the feel words) ──────
test('2: the water line never calls water under 34 °C lukewarm, nor names the room for warmer water; every path checked', () => {
  const { waterGuideLine } = require('../app/components/WaterPreparation.tsx');
  const line = (o) => waterGuideLine({ waterGrams: 400, fridgeTemp: 6, units: 'metric', ...o }).text;
  for (const locale of ['en', 'fr']) {
    for (let kitchen = 14; kitchen <= 36; kitchen++) {
      for (let target = 4; target <= 40; target++) {
        for (const source of ['room', 'fridge', 'tap', 'measured']) {
          const t = line({ targetTemp: target, kitchenTemp: kitchen, locale, source, measuredWaterTemp: source === 'tap' || source === 'measured' ? 18 : undefined });
          if (target < 34) assert.doesNotMatch(t.replace(/à peine tiède/, ''), /lukewarm|tiède/i, `${locale} ${kitchen} °C kitchen, ${target} °C water (${source}): ${t}`);
          assert.doesNotMatch(t, /warmer than the room|plus chaude que la pièce/);
        }
      }
    }
  }
  // Round 114: one short line, the figure first ("23°C, cool to the touch" / « 23 °C, fraîche au toucher »).
  assert.match(line({ targetTemp: 23, kitchenTemp: 19, locale: 'en' }), /^23\s?°C, cool to the touch$/);
  assert.match(line({ targetTemp: 24, kitchenTemp: 20, locale: 'fr' }), /^24\s?°C, fraîche au toucher$/);
  assert.match(line({ targetTemp: 32, kitchenTemp: 22, locale: 'en' }), /^32\s?°C, barely warm$/);
  assert.match(line({ targetTemp: 35, kitchenTemp: 22, locale: 'en' }), /^35\s?°C, lukewarm$/);
  assert.match(line({ targetTemp: 26, kitchenTemp: 17, locale: 'en' }), /^26\s?°C, barely warm$/); // round 60 (h): 79 °F in a 63 °F house
  assert.match(line({ targetTemp: 22, kitchenTemp: 22, locale: 'en' }), /^22\s?°C, room temperature$/);
});

// ── 5. No-scale mode finished ─────────────────────────────────────────────────────────────────────────────────────
test('5: without a scale the shopping list gives spoons and cups beside the grams; Preparation says Measure', () => {
  const { doughShoppingItems } = require('../app/lib/doughShopping.ts');
  const recipe = { flour: 600, salt: 17, oil: 20, yeast: { convertedGrams: 1.2, yeastType: 'instant' } };
  const scale = doughShoppingItems({ recipe, yeastType: 'instant', locale: 'en', flourName: 'Flour', simple: true });
  const none = doughShoppingItems({ recipe, yeastType: 'instant', locale: 'en', flourName: 'Flour', simple: true, measure: 'noScale' });
  assert.deepEqual(scale.map(i => i.amount), none.map(i => i.amount), 'the grams stay');
  assert.equal(scale.find(i => i.tickKey === 'dough_0').hint, undefined);
  assert.match(none.find(i => i.tickKey === 'dough_0').hint, /^about 4 ¾\u00a0cups$/);
  assert.match(none.find(i => i.tickKey === 'dough_1').hint, /tsp table salt$/);
  assert.match(none.find(i => i.tickKey === 'dough_2').hint, /^you’ll use 1\.2.g · ≈ ⅜.tsp$/ /* round 106: the ⅛ teaspoon grid (was a heaped ⅓ tsp); round 71: no fresh alternative (the yeast sheet) */);
  assert.match(none.find(i => i.kind === 'oil').hint, /tbsp/);
  const fr = doughShoppingItems({ recipe, yeastType: 'instant', locale: 'fr', flourName: 'Farine', simple: true, measure: 'noScale' });
  assert.match(fr.find(i => i.tickKey === 'dough_0').hint, /^environ 4\u00a0tasses ¾$/);
  const guide = fs.readFileSync(path.join(__dirname, '../app/components/BakeGuide.tsx'), 'utf8');
  assert.match(guide, /measure==='noScale'\?\(l==='fr'\?'Mesurez les ingrédients ci-dessus\.':'Measure the ingredients above\.'\)/);
  assert.match(guide, /const small = !hasPref && needsScaleHelp\(grams\) && measure !== 'noScale';/, 'no dilution help without a scale');
  assert.match(guide, /yeastHelp\(row\.grams, !row\.sub && !noScale\)/, 'the yeast spoon once');
  assert.match(guide, /vol\.replace\(\/\\D\/g, ''\) === weight\.replace\(\/\\D\/g, ''\)/, 'no ml line equal to the grams');
  const out = fs.readFileSync(path.join(__dirname, '../app/components/RecipeOutput.tsx'), 'utf8');
  assert.match(out, /const smallDoseShown = measure !== 'noScale' &&/);
});

// ── 6. The plan's first starter action is a key row ─────────────────────────────────────────────────────────────
test('6: the first action of the plan (a starter take-out or first feed included) stays in the key steps', () => {
  const page = fs.readFileSync(path.join(__dirname, '../app/[locale]/page.tsx'), 'utf8');
  // Round 64 (owner): Key times (`keyTimeRows`) always keep the plan's own first row, a starter take-out included.
  // Round 65 (owner): every hands-on row is shown (`const shown=rows`), so the first row is always there.
  assert.match(page, /const shown=rows;/);
  const { keyTimeRows } = require('../app/utils/planKeySteps.ts');
  const r = (key, h, own = false) => ({ key, keys: [key], at: new Date(Date.UTC(2026, 11, 10, h)), labels: [key], bake: key === 'bake', own });
  const kept = keyTimeRows([r('starter-fridge_out-1', 9, true), r('starter-refresh-1', 10), r('starter-pre_mix-1', 20), r('mix', 30), r('bake', 40)]).map(x => x.key);
  assert.deepEqual(kept, ['starter-fridge_out-1', 'starter-pre_mix-1', 'mix', 'bake'], 'Thu 9:15pm take-out stays; a later feed is in its workload line');
});

// ── 7. A finished bake is never another bake's busy time ────────────────────────────────────────────────────────
test('7: Bake again drops the saved "other bake" blocks and takes only the bakes under way now', () => {
  const page = fs.readFileSync(path.join(__dirname, '../app/[locale]/page.tsx'), 'utf8');
  assert.match(page, /if \(rb && restored\.some\(isOtherBakeBlock\)\) \{\n\s+const kept = restored\.filter\(block => !isOtherBakeBlock\(block\)\);/);
  assert.match(page, /const live = bake \? otherBakeBlocks\(\)\.filter/);
  // otherBakeBlocks reads liveJournalBakes, which never returns a bake that is over except as a Rate row, skipped.
  assert.match(page, /function otherBakeBlocks\(\):AvailabilityBlock\[\]\{[\s\S]{0,200}if\(row\.rate\|\|other\.id===own\|\|other\.eatTime==null\)continue;/);
  const journal = fs.readFileSync(path.join(__dirname, '../app/lib/localJournal.ts'), 'utf8');
  assert.match(journal, /const over = breadSliceable\(entry, now\) \|\| journalBakeFinished\(entry\) \|\| entry\.eatTime \+ 2 \* 3600000 <= now/ /* round 61 (4): rated or all ticked is over too; round 113 (A3): a loaf once it can be cut */);
});

// ── 8. One state after "Not yet · Update plan" with no plan ──────────────────────────────────────────────────────
test('8: with no plan at the bake, no "Updated plan / No complete plan" card under the sheet and no stale start', () => {
  const picker = fs.readFileSync(path.join(__dirname, '../app/components/SchedulePicker.tsx'), 'utf8');
  assert.match(picker, /const replanNoPlan=replanRequested&&!execution&&!isSourdough&&restartOptions\.length===0;/);
  assert.match(picker, /\{!\(replanNoPlan&&simpleDecision\)&&restartCard\}/);
  assert.match(picker, /startComputed && coherentTimes && !chipsAlone && !replanNoPlan &&/);
  assert.match(picker, /\{restartOptions\.length>0&&<p><strong>\{isFr\?'Plan actualisé':'Updated plan'\}/, 'the title only over a plan');
});

// ── 9. Quantity: Update recipe applies on the first tap, one quiet line ──────────────────────────────────────────
test('9: Update recipe on Quantity regenerates once the number is committed and says it in one line', () => {
  const page = fs.readFileSync(path.join(__dirname, '../app/[locale]/page.tsx'), 'utf8');
  assert.match(page, /\(generatedRecipeInputKey\.current!==null&&generatedRecipeInputKey\.current!==recipeInputKey\)\)\{handleGenerate\(true\);return;\}/);
  assert.match(page, /useEffect\(\(\)=>\{if\(qtyUpdatePending&&!qtyDraft\)\{setQtyUpdatePending\(false\);finishSetupEdit\(\);\}\}/);
  assert.match(page, /if\(recipeGenerated\)setQtyUpdatePending\(true\);else/);
  assert.match(page, /\(fr\?'Recette mise à jour':'Recipe updated'\)/);
});

// ── 16. Gluten-free honesty ────────────────────────────────────────────────────────────────────────────────────────
test('16: a gluten-free search gets one kind line and no high-gluten flours', () => {
  const src = fs.readFileSync(path.join(__dirname, '../app/components/FlourCatalogueBrowser.tsx'), 'utf8');
  const fn = src.match(/export function glutenFreeQuery\(query:string\)\{[^\n]*\}/)[0];
  const normal = src.match(/const normal=[^\n]*;/)[0];
  const glutenFreeQuery = new Function(`${normal}\n${fn.replace('export ', '')}\nreturn glutenFreeQuery;`.replace(/:string/g, ''))();
  for (const q of ['gluten free', 'Gluten-free', 'sans gluten', 'celiac', 'coeliac', 'cœliaque', 'Coeliaque', 'gluten', 'GF gluten'])
    assert.equal(glutenFreeQuery(q), true, q);
  for (const q of ['high gluten', 'Caputo', 'T65', 'manitoba', '']) assert.equal(glutenFreeQuery(q), false, q);
  assert.match(src, /'Baker Hub ne propose pas encore de pâtes sans gluten\.':'Baker Hub doesn’t make gluten-free doughs yet\.'/);
  assert.match(src, /const filtered=noGluten\?\[\]:/);
});

// ── 15. "I'm not sure (just received it)" ──────────────────────────────────────────────────────────────────────────
test('15: the starter question has a "just received it" answer, planned as the fridge week', () => {
  const page = fs.readFileSync(path.join(__dirname, '../app/[locale]/page.tsx'), 'utf8');
  assert.match(page, /'Je ne sais pas \(je viens de le recevoir\)':'I’m not sure \(just received it\)'/);
  // Same inputs as "In the fridge": a week (196 h), fridge, unfed; no new peak constant.
  const fn = page.slice(page.indexOf('function applySimpleStarterAnswer('), page.indexOf('function jarStarterOfOtherBake('));
  assert.match(fn, /answer==='counter'\?24:196/);
  assert.match(fn, /setLastFedAge\(answer==='counter'\?'yesterday':'week'\);/);
  assert.match(fn, /setStarterLocation\(answer==='counter'\?'rt':'fridge'\);setStarterState\(answer==='counter'\?'rt_fed':'fridge_unfed'\);/);
  const picker = fs.readFileSync(path.join(__dirname, '../app/components/SchedulePicker.tsx'), 'utf8');
  assert.match(picker, /simpleStarterAnswer === 'unknown'\) && <div>/, 'not asked again in the starter card');
});

// ── 12. Baker's % one tap away ─────────────────────────────────────────────────────────────────────────────────────
test('12: Simple’s Recipe has a remembered Baker’s % toggle and an Adjust that opens Fine-tune in Custom', () => {
  const out = fs.readFileSync(path.join(__dirname, '../app/components/RecipeOutput.tsx'), 'utf8');
  // Round 41 (1, 2): the toggle is the "+ %" chip; Adjust is "Adjust %", Fine-tune for the recipe on screen (openAdjust).
  assert.match(out, /const pctView = mode === 'custom' \|\| \(view\.pct && !!onViewChange\);/);
  assert.doesNotMatch(out, /advancedPct=\{mode === 'custom'/, 'every % cell reads pctView');
  assert.match(out, /'Afficher les pourcentages du boulanger' : 'Show baker’s percentages'/);
  const page = fs.readFileSync(path.join(__dirname, '../app/[locale]/page.tsx'), 'utf8');
  assert.match(page, /writeRecipeView\(\(key, value\) => localStorage\.setItem\(key, value\), view\)/);
  assert.match(page, /onAdjustPct=\{tab==='simple'\?openAdjust:undefined\}/);
  assert.match(page, /modeChip=\{\{ value: 'simple', onClick: customizeFromSimple, label: customizeRowLabel \}\}/, 'the same switch as Customize my bake');
});

// ── 17. The unanswered weekday question, under the plan ─────────────────────────────────────────────────────────
test('17: (round 52, 4) no question about a busy time the baker did not switch on', () => {
  const page = fs.readFileSync(path.join(__dirname, '../app/[locale]/page.tsx'), 'utf8');
  assert.doesNotMatch(page, /data-weekday-line|Free then\? /);
});

// ── 13. Too late? A faster style of the same family ─────────────────────────────────────────────────────────────
test('13: the too-late sheet offers the slowest faster style whose shortest plan fits, as a plain option', () => {
  const page = fs.readFileSync(path.join(__dirname, '../app/[locale]/page.tsx'), 'utf8');
  assert.match(page, /const FASTER_PIZZA = \['pizza_romana', 'roman', 'pan'\];/);
  assert.match(page, /c\.h !== null && c\.h <= awayH && c\.h < own/);
  const picker = fs.readFileSync(path.join(__dirname, '../app/components/SchedulePicker.tsx'), 'utf8');
  assert.match(picker, /\{simpleConflicts\.length===0&&!isSourdough&&fasterStyle&&onFasterStyle&&<button type="button" className="bh-plan-option" data-faster-style/);
  const { shortestHours } = require('../app/utils/styleSpeed.ts');
  // 4 h away at 22 °C: Neapolitan (8.25 h) and Roman (4.25 h) do not fit, pan pizza (3.25 h) does.
  assert.ok(shortestHours('pan', 22) <= 4 && shortestHours('roman', 22) > 4 && shortestHours('neapolitan', 22) > 4);
});

// ── 10. Preferment remembered as a pre-tick, never a skip ──────────────────────────────────────────────────────
test('10: Custom preselects last time’s preferment when it fits this bake, else biga, poolish, direct; to check', () => {
  const page = fs.readFileSync(path.join(__dirname, '../app/[locale]/page.tsx'), 'utf8');
  assert.match(page, /if \(last && allowed\(last\) && fits\(last\)\) return \{type: last, why: 'last'\};/);
  // Round 55 (owner rule): no preselection the baker never chose ("Fits your timing" on a first Custom bake is gone).
  assert.doesNotMatch(page, /\(\['biga','poolish','none'\] as PrefermentType\[\]\)\.find\(t => allowed\(t\) && fits\(t\)\)/);
  assert.match(page, /type,storages:prefStoragesFor\(type\),from:bake,maxDays:0\}\);/, 'the planner’s own check at this bake');
  assert.match(page, /if \(showPrefermentChoice && \(!prefermentChosen \|\| presetSteps\.includes\(8\)\)\) return 8;/, 'never skipped');
  assert.match(page, /selectedTag=\{prefPresetWhy&&prefermentChosen\?\(prefPresetWhy==='last'\?carryNote\(fr,'last'\):\(fr\?'Adapté à votre timing':'Fits your timing'\)\):null\}/); // round 51 (1): a tag on the ticked card (the card names the method)
  assert.match(page, /preferment:tab==='custom'&&prefermentChosen&&prefTapped===prefermentType&&yeastType!=='sourdough'\?prefermentType:null/, 'remembered from Custom bakes only, and only a tapped one (round 45, 4)');
  assert.match(page, /if \(!styleKey \|\| recipeGenerated \|\|/, 'after a recipe the recipe’s method is adopted (round 9 E)');
  const profile = fs.readFileSync(path.join(__dirname, '../app/lib/profile.ts'), 'utf8');
  assert.match(profile, /next\[bakeType === 'bread' \? 'prefChosenBread' : 'prefChosenPizza'\] = preferment;/); // round 45 (4)
});

// ── 11. Start now ────────────────────────────────────────────────────────────────────────────────────────────────
test('11: Start now: the earliest bake whose automatic plan starts now, with busy times and the night rule', () => {
  const picker = fs.readFileSync(path.join(__dirname, '../app/components/SchedulePicker.tsx'), 'utf8');
  assert.match(picker, /const START_NOW_MIN = 30;/);
  assert.match(picker, /if\(firstAction>now\+START_NOW_MIN\*60000\)continue;/);
  assert.match(picker, /if\(findAvailabilityConflicts\(acts,blocks,now\)\.length\)continue;/);
  assert.match(picker, /if\(newNightHandsOn\(acts,blocks\)\.length\|\|suggestedBakeInNight\(bake,preheatMin,suggestionNights\(now,bake,blocks\)\)\)\{skippedNight=true;continue;\}/);
  assert.match(picker, /'Starting now, the first bake would fall in the night: this is the first one after it\.'/);
  assert.match(picker, /'Starting now needs a bubbly starter: it needs a feed first\.'/);
});
