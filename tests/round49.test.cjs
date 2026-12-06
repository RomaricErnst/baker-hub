// 6 Dec 2026 round 49 (CLAUDE.md, round 49): the owner's answers to round 48's questions.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
require('./load-production.cjs');
process.env.TZ = process.env.TZ || 'UTC';
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const page = read('app/[locale]/page.tsx');
const A = require('../app/utils/scheduleAvailability.ts');
const { trayOilTbsp, panPizzaGuide } = require('../app/utils/panPizza.ts');
const { focacciaTray } = require('../app/utils/breadNames.ts');
const D = require('../app/lib/doughShopping.ts');

const presets = { sleep: { enabled: true, from: '23:00', to: '07:00' }, work: { enabled: true, from: '09:00', to: '18:00' } };
const DAY = 86400000;

test('1: busy times cover the whole plan, from now to the bake', () => {
  const now = new Date(2026, 10, 27, 19, 0); // Fri 27 Nov, 7pm
  const bake = new Date(+now + 9 * DAY);
  const blocks = A.profileBlocksForBake(now, bake, presets);
  // The first night is tonight, not six days before the bake.
  assert.equal(+blocks[0].from, +new Date(2026, 10, 27, 23, 0));
  const nights = blocks.filter(b => b.label.endsWith(' night'));
  assert.equal(nights.length, 9);
  // Over a week, every night carries its date: unique labels, the ' night' suffix kept (isNightBlock).
  assert.equal(new Set(nights.map(b => b.label)).size, nights.length);
  assert.equal(nights[0].label, 'Friday, Nov 27 night');
  assert.ok(nights.every(b => /^[A-Z][a-z]+day, [A-Z][a-z]{2} \d{1,2} night$/.test(b.label)));
  // Weekdays only for the weekday daytimes, over the whole window too.
  assert.equal(blocks.filter(b => b.label.startsWith('Work · ')).length, 5); // Mon 30 Nov – Fri 4 Dec
  // One helper: the window starts now (round 48: max(now, bake − 6 days), four copies).
  assert.equal(A.busyWindowStart(now, bake), +now);
  assert.doesNotMatch(read('app/utils/scheduleAvailability.ts'), /Math\.max\(\s*\+now\s*,\s*\+target\s*-\s*6\s*\*/);
  assert.doesNotMatch(page, /bake \? \+bake - 6 \* 86400000/);
});

test('1: six days or less, the same blocks and labels as before', () => {
  const now = new Date(2026, 10, 27, 19, 0);
  for (const days of [1, 2, 4, 6]) {
    const bake = new Date(+now + days * DAY);
    const blocks = A.profileBlocksForBake(now, bake, presets);
    // The old window: max(now, bake − 6 days) = now for six days or less; weekday names alone.
    assert.ok(blocks.every(b => +b.to > +now));
    assert.ok(blocks.filter(b => b.label.endsWith(' night')).every(b => /^[A-Z][a-z]+day night$/.test(b.label)), days);
  }
  // Six days from 1am: last night and the bake's night share a weekday, as on main (no dates within six days).
  const early = new Date(2026, 10, 27, 1, 0);
  const sixDays = A.profileBlocksForBake(early, new Date(+early + 6 * DAY), presets).filter(b => b.label.endsWith(' night'));
  assert.ok(sixDays.every(b => /^[A-Z][a-z]+day night$/.test(b.label)));
});

test('1: the baker’s own repeating busy times reach the whole window too', () => {
  const now = new Date(2026, 10, 27, 19, 0), bake = new Date(+now + 10 * DAY);
  const own = A.customBlocksForBake(now, bake, [{ id: 'a', label: 'School run', repeat: 'weekdays', from: '08:00', to: '08:45' }]);
  assert.equal(+own[0].from, +new Date(2026, 10, 30, 8, 0)); // Monday 30 Nov, the first weekday
  assert.equal(own.length, 6);
});

test('2: "No" on the Recipe replans in place and hosts the sheet there', () => {
  const answer = page.slice(page.indexOf('const answerWeekdayLine'), page.indexOf('const weekdayLineView'));
  assert.match(answer, /setWeekdayHost\(\{from:\+startTime,settled:false\}\)/);
  assert.doesNotMatch(answer, /openSetupStep|setBakeTimeQuestion\(true\)|onJump\(7\)/);
  assert.match(page, /const weekdaySheetHost = weekdayHost && destination==='recipe' \? <div className="bh-plan-sheet-only" data-weekday-host/);
  assert.match(page, /\{weekdayLineView\}\{weekdaySheetHost\}/);
  // One planner: the step's own is not mounted while the Recipe hosts it.
  assert.match(page, /planEdit\|\|weekdayHost\?null:renderSimpleScheduler\(\)/);
  assert.match(page, /if\(sheetDecisionPending\)\{setDecisionSheet\('generate'\);return;\}/);
  // Back to the bake time stays; the close and back clear the host.
  assert.match(page, /function backToBakeTime\(\) \{\n    setDecisionSheet\(null\);setOvenOffer\(null\);setWeekdayHost\(null\);/);
});

test('3: tray and pan oil: one figure for the step and the shopping list', () => {
  assert.equal(trayOilTbsp('focaccia', 650), 1);
  assert.equal(trayOilTbsp('focaccia', 950), 2);
  assert.equal(trayOilTbsp('focaccia', 1600), 3);
  assert.equal(trayOilTbsp('pan', 500), 1);   // about 23 × 32 cm, King Arthur's 9 × 13 in: 1 tbsp
  assert.equal(trayOilTbsp('pan', 650), 2);
  assert.equal(trayOilTbsp('roman', 450), 2); // Ooni's 9 × 13 in teglia: 2 tbsp
  assert.equal(trayOilTbsp('roman', 700), 3);
  for (const s of ['neapolitan', 'newyork', 'baguette', 'pain_levain']) assert.equal(trayOilTbsp(s, 600), null, s);
  assert.match(focacciaTray(950, 19, false), /oil it with about 2 tbsp olive oil/);
  const g = panPizzaGuide({ styleKey: 'roman', pieceWeightG: 700, count: 1, units: 'metric' });
  assert.match(g.shaping.en.map(s => s.bold).join('\n'), /Oil the pan generously, corners included: about 3 tbsp olive oil/);
  assert.match(g.shaping.fr.map(s => s.bold).join('\n'), /jusque dans les coins : environ 3 c\. à soupe d’huile d’olive/);
});

test('3: the olive-oil line adds the tray oil, said as an estimate', () => {
  const recipe = { flour: 500, salt: 12, oil: 25, yeast: { convertedGrams: 2, yeastType: 'instant' } };
  const en = D.doughShoppingItems({ recipe, yeastType: 'instant', locale: 'en', flourName: 'Bread flour', trayOil: { tbsp: 2, vessel: 'tray', count: 1 } });
  const oil = en.find(i => i.kind === 'oil');
  assert.equal(oil.amount, '52 g');
  assert.equal(oil.hint, '25 g for the dough + about 2 tbsp for the tray');
  const fr = D.doughShoppingItems({ recipe, yeastType: 'instant', locale: 'fr', flourName: 'Farine', trayOil: { tbsp: 4, vessel: 'pan', count: 2 } });
  assert.equal(fr.find(i => i.kind === 'oil').hint, '25 g pour la pâte + environ 4 c. à soupe pour les moules');
  // One line, never a second oil line; none without a tray.
  assert.equal(en.filter(i => /oil/i.test(i.name)).length, 1);
  const plain = D.doughShoppingItems({ recipe, yeastType: 'instant', locale: 'en', flourName: 'Bread flour' });
  assert.equal(plain.find(i => i.kind === 'oil').amount, '25 g');
  assert.equal(plain.find(i => i.kind === 'oil').hint, undefined);
});
