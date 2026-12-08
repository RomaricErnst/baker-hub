// 8 Dec 2026 round 55 (CLAUDE.md, round 55): the fifth fresh retest (Bangkok, Montréal, Sydney) and the owner's
// decisions on the flour page and the Custom navigation.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { utils } = require('./load-production.cjs');
process.env.TZ = process.env.TZ || 'UTC';
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const { comparableW, wFromProtein } = require('../app/utils/flourStrength.ts');
const { buildMaestroContext } = require('../app/utils/maestroContext.ts');

const RH = 'Robin Hood Best for Bread · Homestyle White';
const sophie = (first) => first === 'caputo'
  ? { flour1: 'pizza00', w1: 270, wOverride: 270, w1Source: 'typical', brandProduct: 'Caputo Pizzeria', flour2: 'bread', w2: 260, w2Source: 'typical', customFlour2Name: RH, ratio1: 70 }
  : { flour1: 'bread', w1: 260, wOverride: 260, w1Source: 'typical', brandProduct: RH, flour2: 'pizza00', w2: 270, w2Source: 'typical', customFlour2Name: 'Caputo Pizzeria', ratio1: 30 };
const recipeFor = (blend, pref = 'poolish') => {
  const schedule = utils.buildSchedule(new Date('2026-12-11T12:00Z'), new Date('2026-12-12T17:30Z'), [], 20, 60, 'stand', 'neapolitan');
  return utils.calculateRecipe('neapolitan', 'home_oven_steel', 6, 260, 20, 'normal', schedule, 4, 'instant', 'custom', 'stand', undefined, undefined, undefined, blend, pref, null, 20, undefined, undefined, false, 1.5, false, undefined, 12);
};

test('P1.2: one comparable strength: a stated W, else the W the protein reads on one estimator, else the type', () => {
  assert.equal(wFromProtein(12.5), 280);
  assert.equal(wFromProtein(13.3), 317);
  assert.ok(wFromProtein(11) < wFromProtein(12) && wFromProtein(12) < wFromProtein(13) && wFromProtein(13) < wFromProtein(14.5));
  // Montréal: the 13.3 % Canadian bread flour (catalogue "W ~260", a type guess) ranks above Caputo Pizzeria (12.5 %, "W ~270").
  const caputo = comparableW({ key: 'pizza00', w: 270, source: 'typical', name: 'Caputo Pizzeria' });
  const rh = comparableW({ key: 'bread', w: 260, source: 'typical', name: RH });
  assert.ok(rh > caputo, `${rh} > ${caputo}`);
  // A stated W stays the flour's W; rye keeps its type.
  assert.equal(comparableW({ key: 'pizza00', w: 320, source: 'manual', name: 'Caputo Pizzeria' }), 320);
  assert.equal(comparableW({ key: 'rye', w: 160, source: 'typical', name: 'Rye' }), 160);
});

test('P1.2: Sophie\'s 70/30 poolish takes the bread flour, whichever flour the blend starts from; the whole dough keeps 70/30', () => {
  for (const first of ['caputo', 'rh']) {
    const r = recipeFor(sophie(first));
    const rhIndex = r.flourParts.findIndex(p => p.name === RH);
    assert.equal(r.prefFlourParts[rhIndex], Math.min(r.flourParts[rhIndex].grams, Math.round(r.preferment.prefFlour)), JSON.stringify([r.flourParts, r.prefFlourParts]));
    const total = r.flourParts.reduce((s, p) => s + p.grams, 0);
    assert.equal(total, r.flour);
    assert.ok(Math.abs(r.flourParts[rhIndex].grams / r.flour * 100 - 30) < 0.2);
  }
});

test('P1.2: Maestro reads each stage\'s flours and the rule that keeps the blend', () => {
  const recipe = recipeFor(sophie('caputo'));
  const ctx = buildMaestroContext({ recipe, schedule: null, styleKey: 'neapolitan', numItems: 6, hydration: 65, kitchenTemp: 20, prefermentType: 'poolish', locale: 'fr', units: 'metric' });
  assert.match(ctx, /FLOUR BY STAGE: whole dough \d+g Caputo Pizzeria \(70%\) \+ \d+g Robin Hood[^;]*\(30%\); poolish \d+g Robin Hood/);
  assert.match(ctx, /final dough \d+g Caputo Pizzeria \+ \d+g Robin Hood/);
  assert.match(ctx, /the blend of the whole dough is the same whichever flour goes into the poolish/);
});
