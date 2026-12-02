// Round 37 (3 Dec 2026, the big run before friends; CLAUDE.md, round 37). Phone side: tests/mobile/round37.spec.cjs.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
require('./load-production.cjs');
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
