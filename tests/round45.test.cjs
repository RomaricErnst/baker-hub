// 6 Dec 2026 round 45 (CLAUDE.md, round 45): the owner's 5 Dec review, the quick items (1, 2, 4, 5, 6, 7, 8, 10).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
require('./load-production.cjs');
const ts = require('typescript');
require.extensions['.tsx'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true }, fileName: filename }).outputText, filename);
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const page = read('app/[locale]/page.tsx');
const picker = read('app/components/SchedulePicker.tsx');
const keyTimings = read('app/components/ScheduleKeyTimings.tsx');
const shop = read('app/components/ToppingSelector.tsx');
const profile = read('app/lib/profile.ts');
const { customizeSubtitle, carryNote, chooseToppingsLabel } = require('../app/utils/setupCopy.ts');
const Water = require('../app/components/WaterPreparation.tsx');
const { trimPicks } = require('../app/components/pizzaParty/SelectionCoverage.tsx');

test('1: Customize names its steps in order, the method by name, and "…" for the rest', () => {
  assert.equal(customizeSubtitle({ fr: false, direct: false, levain: false }), 'oven, flour, preferment, water…');
  assert.equal(customizeSubtitle({ fr: true, direct: false, levain: false }), 'four, farine, préferment, eau…');
  assert.equal(customizeSubtitle({ fr: false, direct: false, levain: true }), 'oven, flour, starter, water…');
  assert.equal(customizeSubtitle({ fr: true, direct: false, levain: true }), 'four, farine, levain, eau…');
  assert.equal(customizeSubtitle({ fr: false, direct: true, levain: false }), 'oven, flour, water…');
  assert.equal(customizeSubtitle({ fr: true, direct: true, levain: false }), 'four, farine, eau…');
  assert.match(page, /const customDesc=customizeSubtitle\(\{fr,direct:directMethodOnly,levain:yeastType==='sourdough'\|\|isLevainStyle\(styleKey\)\}\);/);
  assert.doesNotMatch(page, /'flour, method, water'/);
});

test('2: a preselection says where it comes from in two words, never an instruction', () => {
  assert.equal(carryNote(false, 'last'), 'As last time');
  assert.equal(carryNote(true, 'last'), 'Comme la dernière fois');
  assert.equal(carryNote(false, 'usual'), 'Your usual oven');
  assert.equal(carryNote(true, 'usual'), 'Votre four habituel');
  assert.doesNotMatch(page, /check it for this bake|vérifiez-le pour cette fournée/);
  // Equipment, yeast, preferment and the Simple starter all read it; round 51 (1): as a tag on the ticked card.
  assert.equal((page.match(/carryNote\(fr,\s?'last'\)/g) || []).length, 4);
  assert.doesNotMatch(page, /<p data-equipment-profile/);
});

test('4: only a preferment the baker tapped becomes last time’s; the round-37 keys are no longer read', () => {
  // The step's own tap and a sheet option mark it; a preselection walked past never does.
  assert.match(page, /onSelect=\{method=>\{setPrefPresetWhy\(null\);if\(method!=='levain'\)setPrefTapped\(method\);choosePreferment\(method\);/);
  assert.match(page, /setPrefermentType\(method\);setPrefermentChosen\(true\);setPrefTapped\(method\);/);
  assert.match(page, /preferment:tab==='custom'&&prefermentChosen&&prefTapped===prefermentType&&yeastType!=='sourdough'\?prefermentType:null/);
  // Remembered with the bake (a reload between the tap and the recipe keeps it), cleared for a new bake.
  assert.match(page, /\.\.\.\(prefTapped \? \{prefermentTapped: prefTapped\} : \{\}\)/);
  assert.match(page, /setPrefPresetWhy\(null\);setPrefTapped\(null\);setLastStarterAnswer\(null\); setSimpleOvenChanged\(false\);/);
  assert.match(page, /setAutoStarterPct\(undefined\);setPrefTapped\(null\);/);
  // Stored under new keys; the old ones (which also held walked-past presets) are never read.
  assert.match(profile, /next\[bakeType === 'bread' \? 'prefChosenBread' : 'prefChosenPizza'\] = preferment/);
  assert.match(page, /const lastPref = bt === 'bread' \? last\.prefChosenBread : last\.prefChosenPizza;/);
  assert.doesNotMatch(page, /last\.prefPizza|last\.prefBread/);
  // Round 37's first-timer preselection ("Fits your timing") is unchanged.
  // Round 55: only a preferment chosen before is preselected.
  assert.doesNotMatch(page, /return first \? \{type: first, why: first === last \? 'last' : 'fits'\} : null;/);
});

test('5: Fine-tune chips on one row: "Fridge" / « Frigo », 14 px, no wrap; the full name read aloud', () => {
  assert.match(page, /label:fr\?'Frigo':'Fridge',name:fr\?'Afficher le frigo et les températures':'Show fridge & temperatures'/);
  assert.match(page, /data-finetune-chips role="group" aria-label=\{fr\?'Autres réglages':'More settings'\} style=\{\{display:'flex',flexWrap:'nowrap',gap:6/);
  assert.match(page, /padding:'0 10px',borderRadius:20,border:'1px solid var\(--border\)',background:'transparent',color:'var\(--char\)',font:'inherit',fontSize:14/);
  // The opened group keeps its full heading.
  assert.match(page, /data-finetune-group="process"[^>]*>\{fr\?'Frigo et températures':'Fridge & temperatures'\}/);
});

// The water a recipe asks for (the DDT target) never changes; only how the line says to reach it.
const mixTemp = (s, kitchen, fridge) => s.ice > 0 ? (s.water * kitchen - s.ice * 79.8) / (s.water + s.ice) : null;
const oldSplit = (o) => { // the rule before round 45: ice folded into cool water below 50 g, whatever the correction
  const raw = Water.waterPreparation(o.waterGrams, o.targetTemp, o.kitchenTemp);
  if (!raw) return null;
  return raw.ice > 0 && raw.ice < 50 ? { water: raw.water + raw.ice, ice: 0, cool: true } : { ...raw, cool: false };
};

test('6: the owner’s 28 °C bake: ice, not 200 g of fridge water', () => {
  const o = { waterGrams: 259, targetTemp: 11, kitchenTemp: 28, fridgeTemp: 6 };
  const en = Water.waterGuideLine({ ...o, locale: 'en', units: 'metric' });
  assert.match(en.text, /^218\s?g room-temperature water \+ 41\s?g ice$/);
  assert.equal(en.help, true);
  assert.match(Water.waterGuideLine({ ...o, locale: 'fr', units: 'metric' }).text, /^218\s?g d’eau à température ambiante \+ 41\s?g de glace$/);
  // Spiral, ice straight into the mixer: the same 41 g (the unconstrained target is the same 11 °C here).
  const direct = Water.waterSplit({ ...o, waterMethod: 'direct', idealWaterTemp: 11, directIceSupported: true });
  assert.deepEqual({ ...direct }, { water: 218, ice: 41, cool: false });
  // Before: "about 11°C: 200 g from the fridge + 59 g at room temperature" (77 % of the water from the fridge).
  assert.deepEqual({ ...oldSplit(o) }, { water: 259, ice: 0, cool: true });
  // A small correction keeps the fridge split: 26 → 22 °C takes a fifth of the water from the fridge.
  assert.match(Water.waterGuideLine({ waterGrams: 400, targetTemp: 22, kitchenTemp: 26, fridgeTemp: 6, locale: 'en', units: 'metric' }).text, /^about 22\s?°C: 80\s?g from the fridge \+ 320\s?g at room temperature$/);
  // Under half a cube is never weighed: a 100 g batch, 26 → 18 °C, keeps the split.
  assert.equal(Water.waterSplit({ waterGrams: 100, targetTemp: 18, kitchenTemp: 26, fridgeTemp: 6 }).ice, 0);
});

test('6: sweep: ice only where the fridge would give more than a third of the water; the energy balance holds', () => {
  let cases = 0, changed = 0, toIce = 0;
  for (const kitchen of [18, 20, 22, 24, 26, 28, 30, 32, 35])
    for (const fridge of [4, 6, 8])
      for (const target of [2, 5, 8, 11, 14, 17, 20, 23, 26, 29])
        for (const grams of [60, 100, 160, 259, 400, 650, 1000, 1600]) {
          if (target >= kitchen) continue;
          cases++;
          const o = { waterGrams: grams, targetTemp: target, kitchenTemp: kitchen, fridgeTemp: fridge };
          const now = Water.waterSplit(o), before = oldSplit(o);
          if (!now) continue;
          // Whatever is shown, the water reaches the same target: the ice's latent heat, within the gram rounding.
          if (now.ice > 0) assert.ok(Math.abs(mixTemp(now, kitchen, fridge) - target) <= 0.5 * (79.8 + kitchen) / grams + 0.01, JSON.stringify(o));
          if (now.ice === (before?.ice ?? 0)) continue;
          changed++;
          // A change is only ever a fridge split becoming ice: a large correction, at least 10 g of ice, under 50 g.
          const share = (kitchen - target) / (kitchen - fridge);
          assert.ok(before.cool && now.ice >= 10 && now.ice < 50 && share > 1 / 3, JSON.stringify(o));
          toIce++;
        }
  assert.equal(changed, toIce);
  assert.ok(cases > 1500 && changed > 100, `${changed} of ${cases}`);
  if (process.env.R45_SWEEP) console.log(`water sweep: ${changed} of ${cases} lines change, all fridge split → ice`);
});

test('7: the editor says what is wrong once, on the row, never "Short by 0 min", and can take a busy step on', () => {
  // A typed time lands on the quarter-hour grid (iOS ignores step=900).
  assert.match(keyTimings, /onChange\(id,Math\.round\(next\/STEP\)\*STEP\)/);
  // The shortfall is rounded up, never under 5 min.
  assert.match(picker, /const shortH=minNeeded!==null\?Math\.max\(5,Math\.ceil\(\(minNeeded-remaining\)\*60\/5\)\*5\)\/60:0;/);
  assert.match(picker, /Short by \$\{duration\(shortH\)\}/);
  // The timing sentence sits on the row like the busy sentence (one place).
  assert.match(picker, /const rowSentence=draftMessage&&preview\?\.issue&&!\['range','timing','busy'\]\.includes\(preview\.issue\)&&!prefMethodBusy\?draftMessage:/);
  assert.match(picker, /note:isSourdough\?\(editBoundaryMessage\?\?starterPreview\?\.message\):sentenceOnPref\?null:rowSentence,cover:/);
  // "I'll handle this step": the clash sheet's cover, checked before it is offered; no "Change these times" beside it.
  assert.match(picker, /const checked=proposeCommercialEdit\(editInput,covered\);\s*if\(!checked\.valid\)return undefined;/);
  assert.match(picker, /isFr\?'Je m’occupe de cette étape':'I’ll handle this step'/);
  assert.match(picker, /!busyCause \|\| editorCover \|\| \(!!rangeExplanation&&anchors\.some\(anchor=>anchor\.note===rangeExplanation\)\) \? null : editAvailability/);
  // WebKit CI: the method check's 'preferment' for a busy mix never reads as a maturation problem when the hours fit.
  assert.match(picker, /const prefHoursFit=!validationWindow\|\|\(draftPrefOffset>=validationWindow\.min&&draftPrefOffset<=validationWindow\.max\);/);
  assert.match(picker, /:preview\?\.issue==='preferment'&&validationWindow&&!prefHoursFit\?\(isFr\?`Maturation/);
  assert.match(picker, /!\['range','timing','busy'\]\.includes\(preview\.issue\)&&!prefMethodBusy\?draftMessage:\(rangeExplanation\|\|draftMessage\)/);
  assert.match(keyTimings, /data-editor-cover onClick=\{\(\)=>\{anchor\.cover!\.onCover\(\);onToggle\(\);\}\}/);
  // After Update recipe the line names what moved, as "Plan updated" does.
  assert.match(page, /data-plan-note-moved/);
  assert.match(page, /if\(was&&\+startTime!==was\.mix\)moved\.mix=\+startTime;/);
});

test('8: the Recipe’s row names toppings, never a count', () => {
  assert.equal(chooseToppingsLabel(false, true), 'Choose toppings (optional)');
  assert.equal(chooseToppingsLabel(true, true), 'Choisir les garnitures (facultatif)');
  assert.equal(chooseToppingsLabel(false, false), 'Choose fillings (optional)'); // round 56 (owner)
  assert.match(page, /:chooseToppingsLabel\(fr,bakeType==='pizza'\);/);
});

test('10: more pizzas than balls informs and offers both fixes; the bar goes on', () => {
  assert.doesNotMatch(shop, /`Remove \$\{totalQty-numItems\} pizza/);
  assert.match(shop, /data-remove-extra onClick=\{trim\}/);
  assert.match(shop, /onClick=\{\(\) => \(totalQty===0\|\|directSelectionReturn\)\?onSelectionDone\?\.\(\):setSummarySheetOpen\(true\)\}/);
  assert.match(shop, /onTrimPicks=\{\(\) => setAllQtys\(trimPicks\(qtys, numItems\)\)\}/);
  assert.deepEqual(trimPicks({ margherita: 4, marinara: 2 }, 4), { margherita: 4 });
  assert.deepEqual(trimPicks({ margherita: 6 }, 4), { margherita: 4 });
});
