// Round 39 (3 Dec 2026, owner decision A; CLAUDE.md, round 39): the yeasted country loaves (pain de campagne, pain
// complet, pain au seigle) take their own bounded apprêt after the fridge, through baguette's mechanism
// (`shapedProofH24` 1.25 h at 24 °C, styleMaxFinalProofHours): about 1¾ h to the bake at 19–20 °C. The fridge takes
// the time, the yeast is re-solved on the new path, and the owner limits hold against main's final plan.
const { test } = require('node:test');
const a = require('node:assert/strict');
const fs = require('node:fs');
const { utils } = require('./load-production.cjs');
const H = 3600000;
const hm = d => `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
const lastOut = s => (s.availabilityActions ?? []).filter(x => /^cold-out/.test(x.id)).at(-1)?.at;
const dose = (s, T, style = 'pain_campagne') => utils.calculateRecipe(style, 'dutch_oven', 1, 800, T, 'normal', s, 6, 'instant', 'simple', 'hand').yeast.pct;

test('the bound: 1.25 h at 24 °C through the yeast model (hours to the bake, preheat 0), for the three yeasted loaves only', () => {
  const toBake = { 16: 2.5, 18: 2, 19: 1.75, 20: 1.75, 22: 1.5, 24: 1.25 };
  for (const style of ['pain_campagne', 'pain_complet', 'pain_au_seigle'])
    for (const [T, h] of Object.entries(toBake)) a.equal(utils.styleMaxFinalProofHours(style, +T, true, false, 0), h, `${style} ${T} °C`);
  // Levain loaves (their own solver; they bake from the fridge) and pizza keep the generic bound.
  a.equal(utils.styleMaxFinalProofHours('pain_campagne', 20, true, true, 0.75), 3.5);
  a.equal(utils.styleMaxFinalProofHours('pain_levain', 20, true, true, 0.75), 3.5);
  a.equal(utils.styleMaxFinalProofHours('neapolitan', 20, true, false, 0.75), 3.5);
  // Baguette's own value is unchanged.
  a.equal(utils.styleMaxFinalProofHours('baguette', 20, true, false, 0), 2);
});

// The Lyon tester (pain de campagne 800 g, 19 °C, Simple, Dutch oven 45 min, Sunday lunch at 12:00): the automatic
// plan kneads Saturday 17:00 (SchedulePicker automaticCommercialPlan, with or without Nights).
const bake = new Date(2026, 11, 6, 12, 0), mix = new Date(2026, 11, 5, 17, 0);
const nights = [
  { from: new Date(2026, 11, 4, 23, 0), to: new Date(2026, 11, 5, 7, 0), label: 'Friday night' },
  { from: new Date(2026, 11, 5, 23, 0), to: new Date(2026, 11, 6, 7, 0), label: 'Saturday night' },
];
const lyon = blocks => utils.buildSchedule(mix, bake, blocks, 19, 45, 'hand', 'pain_campagne', 1, 1, false, 1, undefined, 'all');

test('Lyon, no busy times: out at 9:30, 2.5 h before the bake (main: out 7:00, 5 h); more yeast for the shorter warm tail', () => {
  const s = lyon([]);
  a.equal(s.finalProofBound, 'style');
  a.equal(s.availabilityConflicts.length, 0);
  a.equal(hm(s.divideBallTime), '19:15');          // shaped Saturday evening, the loaf takes the cold
  a.equal(hm(lastOut(s)), '9:30');                 // main: 7:00
  a.equal((+bake - +lastOut(s)) / H, 2.5);         // main: 5 (45 min warm-up + 3.5 h + 45 min preheat)
  a.equal(hm(s.finalProofStart), '10:15');         // main: 7:45
  a.equal(s.finalProofHours, 1.75);                // main: 4.25
  a.equal(s.totalColdHours, 13.75);                // main: 11.5; round 145: 30 min to divide and shape (was 14)
  const pct = dose(s, 19);
  a.ok(Math.abs(pct - 0.207) < 0.0015, `IDY ${pct}`);   // main 0.178 %; round 145: 0.213 before the 30 min
});

test('Lyon, Nights: shaped as it comes out at 10:00, 2 h before the bake (main: 9:15, 2 h 45)', () => {
  const s = lyon(nights);
  a.equal(s.finalProofBound, 'style');
  a.equal(s.availabilityConflicts.length, 0);
  a.ok(!s.coldRetard2Start, 'the bulk takes the cold, as main (one trip)');
  a.equal(hm(s.coldRetardStart), '19:00');
  a.equal(hm(lastOut(s)), '10:00');                // main: 9:15
  a.equal(hm(s.divideBallTime), '10:00');
  a.equal((+bake - +lastOut(s)) / H, 2);           // main: 2.75
  const pct = dose(s, 19);
  a.ok(Math.abs(pct - 0.234) < 0.0015, `IDY ${pct}`);   // main 0.224 %
});

test('the dose meets its target on the new path (budget 1 ± 2 %) for every free campagne plan with its own apprêt', () => {
  for (const T of [16, 18, 19, 20, 22, 24, 26]) for (let w = 6; w <= 30; w++) {
    const s = utils.buildSchedule(new Date(+bake - w * H), bake, [], T, 45, 'hand', 'pain_campagne', 1, 1);
    if (s.finalProofBound !== 'style' || s.preparationInvalid) continue;
    const r = utils.calculateRecipe('pain_campagne', 'dutch_oven', 1, 800, T, 'normal', s, 6, 'instant', 'simple', 'hand');
    if (!(r.yeast.pct > 0.0501 && r.yeast.pct < 1.499)) continue;
    const p = utils.doughThermalPath(s, 1, 800, r.hydration, T, 6, r.targetDoughTemp ?? 24);
    const b = utils.fermentationBudget(r.yeast.pct, p.warmHours, T, p.coldHours, 6, p);
    a.ok(Math.abs(b - 1) < 0.02, `${T} °C ${w} h: budget ${b}`);
  }
});

test('owner limits against main\'s final plan: a room plan stays at room temperature; one more clash keeps main\'s plan', () => {
  // 19 °C, 9 h, no busy times: no fridge; the apprêt gives way to the bulk (main: shaped 6:15, 5.5 h apprêt).
  const room = utils.buildSchedule(new Date(+bake - 9 * H), bake, [], 19, 45, 'hand', 'pain_campagne', 1, 1, false, 1, undefined, 'all');
  a.equal(room.totalColdHours, 0);
  a.equal(room.finalProofBound, 'style');
  a.equal(hm(room.divideBallTime), '10:15');
  a.equal(room.finalProofHours, 1.25);             // round 145: 30 min to divide and shape (was 1.5)
  // Tuesday noon, work 9–18 + nights 23–07, 16 h: main's final plan (generic bound, one-trip ladder) has 2 clashes,
  // the style's 3 (the ladder clears for main what it cannot clear for the style): main's plan, unmarked.
  const tue = new Date(2026, 11, 8, 12, 0), blocks = [];
  for (let d = -3; d <= 1; d++) {
    const day = new Date(2026, 11, 8 + d);
    if (day.getDay() >= 1 && day.getDay() <= 5) blocks.push({ from: new Date(+day + 9 * H), to: new Date(+day + 18 * H), label: 'Work' });
    blocks.push({ from: new Date(+day + 23 * H), to: new Date(+day + 31 * H), label: 'Weeknight night' });
  }
  for (const w of [16, 17]) {
    const s = utils.buildSchedule(new Date(+tue - w * H), tue, blocks, 19, 45, 'hand', 'pain_campagne', 1, 1, false, 1, undefined, 'all');
    a.equal(s.finalProofBound, undefined, `${w} h`);
    a.equal(s.availabilityConflicts.length, 2, `${w} h`);
  }
});

test('levain loaves are unchanged: out with the preheat', () => {
  const at = s => new Date(Date.parse(s + '+08:00'));
  const s = utils.buildSchedule(at('2026-12-04T15:00'), at('2026-12-05T12:00'), [], 19, 45, 'hand', 'pain_levain', 1, 1, true, 1, undefined, 'all');
  a.equal((+at('2026-12-05T12:00') - +lastOut(s)) / H, 0.75);
});

test('About states the country loaves\' apprêt with the engine\'s numbers', () => {
  const src = fs.readFileSync(require.resolve('../app/[locale]/how-it-works/HowItWorksDetail.tsx'), 'utf8');
  a.ok(src.includes('no longer than what 1¼ hours at 24 °C is worth, about 1¾ hours at 20 °C, 2 at 18 °C, 2½ at 16 °C'));
  a.ok(src.includes('pas plus long que ce que valent 1 h 15 à 24 °C, environ 1 h 45 à 20 °C, 2 heures à 18 °C, 2 h 30 à 16 °C'));
  a.ok(src.includes('A shaped loaf kept in the fridge comes out about 2½ hours before the bake at 20 °C'));
  a.ok(src.includes('Un pain façonné gardé au frigo sort environ 2 h 30 avant la cuisson à 20 °C'));
  for (const [T, h] of [[20, 1.75], [18, 2], [16, 2.5]]) a.equal(utils.styleMaxFinalProofHours('pain_campagne', T, true, false, 0), h);
  // A free 21 h window at 20 °C: shaped pieces in the fridge, out 2.5 h before the bake.
  const b = new Date(2026, 10, 28, 12, 0);
  const s = utils.buildSchedule(new Date(+b - 21 * H), b, [], 20, 45, 'hand', 'pain_campagne', 1, 1);
  a.ok(s.coldRetard2Start);
  a.equal((+b - +lastOut(s)) / H, 2.5);
});
