// Round 38 (3 Dec 2026; CLAUDE.md, round 38).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
require('./load-production.cjs');
const ts = require('typescript');
require.extensions['.tsx'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true }, fileName: filename }).outputText, filename);

// ── 1. Water by how it feels to the hand, never against the room ─────────────────────────────────────────────────
test('1: the feel bands (hydrotherapy scale: cool to 26, tepid to 33, then lukewarm to 37, warm above)', () => {
  const { waterFeel, waterFeelWords } = require('../app/utils/waterFeel.ts');
  const at = (c) => waterFeel(c);
  assert.equal(at(17), 'cold'); assert.equal(at(18), 'cool'); assert.equal(at(26), 'cool'); assert.equal(at(26.4), 'cool');
  assert.equal(at(26.6), 'barelyCool'); assert.equal(at(29), 'barelyCool'); assert.equal(at(33), 'barelyCool');
  assert.equal(at(34), 'lukewarm'); assert.equal(at(35), 'lukewarm'); assert.equal(at(37), 'lukewarm');
  assert.equal(at(38), 'warm'); assert.equal(at(40), 'warm');
  assert.deepEqual([23, 29, 35, 40].map(c => waterFeelWords(c, false)), ['cool to the touch', 'barely cool', 'lukewarm', 'warm']);
  assert.deepEqual([23, 29, 35, 40].map(c => waterFeelWords(c, true)), ['fraîche au toucher', 'à peine fraîche', 'tiède', 'chaude']);
});

test('1: every path of the water line; the same water reads the same in any kitchen', () => {
  const { waterGuideLine } = require('../app/components/WaterPreparation.tsx');
  const line = (o) => waterGuideLine({ waterGrams: 400, fridgeTemp: 6, units: 'metric', locale: 'en', ...o }).text;
  // Round 114: one short line, the figure first ("23°C, cool to the touch" / « 23 °C, fraîche au toucher »).
  // The owner's case: 23 °C water is "cool to the touch" in a 19 °C and a 15 °C kitchen alike.
  assert.match(line({ targetTemp: 23, kitchenTemp: 19 }), /^23\s?°[CF], cool to the touch/);
  assert.match(line({ targetTemp: 23, kitchenTemp: 15 }), /^23\s?°[CF], cool to the touch/);
  // Round 52 (P2, Nantes): tepid water warmer than the kitchen is barely warm; in a warmer kitchen, barely cool.
  assert.match(line({ targetTemp: 29, kitchenTemp: 22, locale: 'fr' }), /^29\s?°[CF], à peine tiède/);
  assert.match(line({ targetTemp: 29, kitchenTemp: 30, source: 'tap', measuredWaterTemp: 18, locale: 'fr' }), /^à peine fraîche, environ 29\s?°C$/);
  assert.match(line({ targetTemp: 35, kitchenTemp: 22, locale: 'fr' }), /^35\s?°[CF], tiède/);
  assert.match(line({ targetTemp: 40, kitchenTemp: 22 }), /^40\s?°[CF], warm/);
  // A measured or fridge source without ice says the feel too (was "about 23 °C").
  assert.match(line({ targetTemp: 23, kitchenTemp: 25, source: 'tap', measuredWaterTemp: 18 }), /^cool to the touch, about 23/);
  // Kept as they were: room temperature, the fridge/room split, the fridge alone and the ice.
  assert.match(line({ targetTemp: 22, kitchenTemp: 22 }), /^22\s?°[CF], room temperature/);
  assert.match(line({ targetTemp: 18, kitchenTemp: 26, waterGrams: 100 }), /^about 18\s?°C: \d+\s?g from the fridge \+ \d+\s?g at room temperature$/);
  assert.match(line({ targetTemp: 6, kitchenTemp: 26, waterGrams: 40 }), /^cold, from the fridge \(about 6/);
  assert.match(line({ targetTemp: 4, kitchenTemp: 32 }), /room-temperature water \+ \d+\s?g ice$/);
  // Imperial: the band is judged in °C, the number shown in °F.
  assert.match(waterGuideLine({ waterGrams: 400, fridgeTemp: 6, units: 'imperial', locale: 'en', targetTemp: 23, kitchenTemp: 19 }).text, /^73\s?°[CF], cool to the touch/);
});

test('1: the small cooling line and Maestro use the same words', () => {
  const { coolWaterLine } = require('../app/components/WaterPreparation.tsx');
  assert.match(coolWaterLine(405, 21, 'metric', false), /^405\s?g of cool water, about 21/);
  assert.match(coolWaterLine(405, 29, 'metric', false), /^405\s?g of barely cool water, about 29/);
  assert.match(coolWaterLine(405, 29, 'metric', true), /^405\s?g d’eau à peine fraîche, à environ 29/);
  const src = fs.readFileSync(require.resolve('../app/utils/maestroContext.ts'), 'utf8');
  assert.match(src, /target water temp \$\{Math\.round\(recipe\.waterTemp\)\}°C \(\$\{waterFeelWords\(recipe\.waterTemp, false, kitchenTemp\)\}\)/);
});

// ── 2. Sourdough Start now with a starter at its peak now ────────────────────────────────────────────────────────
test('2: a starter at its peak now can be mixed now: the solver\'s known-peak band holds a mix up to 30 min + an autolyse later', () => {
  const src = fs.readFileSync(require.resolve('../app/components/SchedulePicker.tsx'), 'utf8');
  const m = src.match(/export function knownPeakMixUsable[\s\S]*?\n}\n/);
  assert.ok(m, 'knownPeakMixUsable is exported');
  const js = ts.transpileModule(m[0], { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} }; new Function('module', 'exports', js)(mod, mod.exports);
  const usable = mod.exports.knownPeakMixUsable, peak = new Date('2026-12-02T10:00:00+08:00');
  // Pain au levain at 22 °C (peak rise about 6 h): the band is 1 h either side (+0.5 h before), so 10:45 after a 10:10
  // autolyse is a mix on the peak; 3 h later is not (the plan then refreshes the starter: no chip).
  assert.equal(usable(new Date(+peak + 45 * 60000), peak, 6), true);
  assert.equal(usable(new Date(+peak + 3 * 3600000), peak, 6), false);
  // The chip: only a known peak; any other answer keeps the "needs a feed first" line, never beside a chip.
  assert.match(src, /if\(planningMode!=='know_peak'\|\|!knownPeakTime\)return \{candidate:null,skippedNight:false,sourdough:true\};/);
  assert.match(src, /startNowTarget\?\.sourdough&&mode==='simple'&&simpleStarterAnswer!=='ready'&&!startNowTarget\.candidate\?/);
});

// ── 3. The country loaf's rest out of the fridge: reported, engine unchanged ────────────────────────────────────
test('3: at 19 °C a free plan takes a levain loaf out at the preheat and the yeasted country loaf 2.5 h before the bake (round 39)', () => {
  const { utils } = require('./load-production.cjs');
  const at = (s) => new Date(Date.parse(s + '+08:00'));
  const lead = (style, sourdough, ladder) => {
    const s = utils.buildSchedule(at('2026-12-04T15:00'), at('2026-12-05T12:00'), [], 19, 45, 'hand', style, 1, 1, sourdough, 1, undefined, ladder);
    const out = (s.availabilityActions ?? []).filter(a => /^cold-out/.test(a.id)).at(-1);
    return (+at('2026-12-05T12:00') - +out.at) / 3600000;
  };
  // Levain (Forkish, The Perfect Loaf: straight from the fridge; King Arthur: at least 45 min): out with the preheat.
  assert.equal(lead('pain_levain', true, 'all'), 0.75);
  // Pain de campagne is a commercial-yeast dough (0.15 % instant). Round 38 kept the generic bound (out 5 h: 45 min
  // warm-up + 3.5 h + 45 min preheat); round 39 (owner decision A) gives it its own apprêt: out 2.5 h before the bake
  // (45 min warm-up + 1 h + 45 min preheat; tests/round39.test.cjs).
  assert.equal(lead('pain_campagne', false, 'all'), 2.5);
  assert.equal(lead('pain_campagne', false, 'hot'), 2.5);
});
