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
  // The owner's case: 23 °C water is "cool to the touch" in a 19 °C and a 15 °C kitchen alike.
  assert.match(line({ targetTemp: 23, kitchenTemp: 19 }), /^cool to the touch, about 23\s?°C$/);
  assert.match(line({ targetTemp: 23, kitchenTemp: 15 }), /^cool to the touch, about 23\s?°C$/);
  assert.match(line({ targetTemp: 29, kitchenTemp: 22, locale: 'fr' }), /^à peine fraîche, environ 29\s?°C$/);
  assert.match(line({ targetTemp: 35, kitchenTemp: 22, locale: 'fr' }), /^tiède, environ 35\s?°C$/);
  assert.match(line({ targetTemp: 40, kitchenTemp: 22 }), /^warm, about 40\s?°C$/);
  // A measured or fridge source without ice says the feel too (was "about 23 °C").
  assert.match(line({ targetTemp: 23, kitchenTemp: 25, source: 'tap', measuredWaterTemp: 18 }), /^cool to the touch, about 23/);
  // Kept as they were: room temperature, the fridge/room split, the fridge alone and the ice.
  assert.match(line({ targetTemp: 22, kitchenTemp: 22 }), /^room temperature, about 22/);
  assert.match(line({ targetTemp: 18, kitchenTemp: 26, waterGrams: 100 }), /^about 18\s?°C: \d+\s?g from the fridge \+ \d+\s?g at room temperature$/);
  assert.match(line({ targetTemp: 6, kitchenTemp: 26, waterGrams: 40 }), /^cold, from the fridge \(about 6/);
  assert.match(line({ targetTemp: 4, kitchenTemp: 32 }), /room-temperature water \+ \d+\s?g ice$/);
  // Imperial: the band is judged in °C, the number shown in °F.
  assert.match(waterGuideLine({ waterGrams: 400, fridgeTemp: 6, units: 'imperial', locale: 'en', targetTemp: 23, kitchenTemp: 19 }).text, /^cool to the touch, about 73/);
});

test('1: the small cooling line and Maestro use the same words', () => {
  const { coolWaterLine } = require('../app/components/WaterPreparation.tsx');
  assert.match(coolWaterLine(405, 21, 'metric', false), /^405\s?g of cool water, about 21/);
  assert.match(coolWaterLine(405, 29, 'metric', false), /^405\s?g of barely cool water, about 29/);
  assert.match(coolWaterLine(405, 29, 'metric', true), /^405\s?g d’eau à peine fraîche, à environ 29/);
  const src = fs.readFileSync(require.resolve('../app/utils/maestroContext.ts'), 'utf8');
  assert.match(src, /target water temp \$\{Math\.round\(recipe\.waterTemp\)\}°C \(\$\{waterFeelWords\(recipe\.waterTemp, false\)\}\)/);
});
