// Round 40 (4 Dec 2026, owner: yes; CLAUDE.md, round 40): baguette gets the country loaves' check. Its style-bound
// plan (round 7, D4) is compared with the generic plan as that plan finally comes out (after the one-trip ladder),
// as round 39 does for pain de campagne, pain complet and pain au seigle: the style's plan is kept only when it adds
// no clash, no night step, no fridge for a room plan and no extra trip to the fridge. The generic plan replaces it
// only where it adds no clash, no night step and no invalid preparation of its own (round 40 guard, baguette only).
const { test } = require('node:test');
const a = require('node:assert/strict');
const { utils } = require('./load-production.cjs');
const H = 3600000;
const hm = d => `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
const ids = s => (s.availabilityActions ?? []).map(x => `${x.id}@${hm(x.at)}`).join(' ');
const lastOut = s => (s.availabilityActions ?? []).filter(x => /^cold-out/.test(x.id)).at(-1)?.at;
const dose = (s, T) => utils.calculateRecipe('baguette', 'dutch_oven', 1, 800, T, 'normal', s, 6, 'instant', 'simple', 'hand').yeast.pct;

// Sunday dinner at 20:00, 20 °C, 19 h window, no busy times.
const bake = new Date(2026, 11, 6, 20, 0);
const sunday = ladder => utils.buildSchedule(new Date(+bake - 19 * H), bake, [], 20, 45, 'hand', 'baguette', 1, 1, undefined, 1, undefined, ladder);

test('Simple: one trip to the fridge where main went in twice (out at 14:45, 5 h 15 before the bake)', () => {
  const s = sunday('all');
  a.equal(utils.fridgeSpellCount(s), 1);                 // main: 2 (in 3:15, out 7:15 to shape, back in 7:30, out 17:15)
  a.equal(s.finalProofBound, undefined);                 // the generic plan, as without the baguette rule
  a.equal(s.availabilityConflicts.length, 0);
  a.equal(ids(s), 'mix@1:00 mix-finish@1:32 fold-1@2:13 fold-2@2:43 cold-in@3:15 cold-out@14:45 divide@14:45 preheat@19:15 bake@20:00');
  a.equal((+bake - +lastOut(s)) / H, 5.25);              // main: 2.75
  const pct = dose(s, 20);
  a.ok(Math.abs(pct - 0.175) < 0.0015, `IDY ${pct}`);    // main 0.211 %
});

test('Custom keeps the style\'s two-trip plan (no ladder below 28 °C, so nothing to compare)', () => {
  const s = sunday('hot');
  a.equal(s.finalProofBound, 'style');
  a.equal(utils.fridgeSpellCount(s), 2);
  a.equal(hm(lastOut(s)), '17:15');
});

// Tuesday noon, work 9–18 on weekdays + nights 23–07, 20 °C, Simple.
const tue = new Date(2026, 11, 8, 12, 0), blocks = [];
for (let d = -3; d <= 1; d++) {
  const day = new Date(2026, 11, 8 + d);
  if (day.getDay() >= 1 && day.getDay() <= 5) blocks.push({ from: new Date(+day + 9 * H), to: new Date(+day + 18 * H), label: 'Work' });
  blocks.push({ from: new Date(+day + 23 * H), to: new Date(+day + 31 * H), label: 'Weeknight night' });
}
const tuesday = w => utils.buildSchedule(new Date(+tue - w * H), tue, blocks, 20, 45, 'hand', 'baguette', 1, 1, undefined, 1, undefined, 'all');

test('the generic plan never replaces the style\'s with a night step of its own: 13 h keeps two trips', () => {
  // The one-trip plan would shape and put the pieces in the fridge in the night; the style's second trip avoids it.
  const s = tuesday(13);
  a.equal(s.finalProofBound, 'style');
  a.equal(utils.fridgeSpellCount(s), 2);
  a.equal(hm(lastOut(s)), '9:30');
});

test('one clash fewer: at 16 h the style\'s take-out at 9:30 falls at work; the generic plan takes it out at 7:00', () => {
  const s = tuesday(16);
  a.equal(s.finalProofBound, undefined);
  a.equal(utils.fridgeSpellCount(s), 1);
  a.equal(s.availabilityConflicts.length, 2);            // main: 3
  a.equal(hm(lastOut(s)), '7:00');
});

test('a free baguette plan that already goes in once keeps its own apprêt (About\'s 12 h case unchanged)', () => {
  const b = new Date(2026, 10, 28, 11, 30);
  const s = utils.buildSchedule(new Date(+b - 12 * H), b, [], 20, 45, 'hand', 'baguette', 1, 1, undefined, 1, undefined, 'all');
  a.equal(s.finalProofBound, 'style');
  a.equal(utils.fridgeSpellCount(s), 1);
});
