// Round 136 (30 Dec 2026): faults of the eight bakers' second visits.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('a late take-out moves the bake once: the lead is held to the full rise after the fridge', () => {
  const g = read('app/components/BakeGuide.tsx');
  assert.match(g, /Math\.min\(bake - exit, fullH \* 3600000\)/);
  // Ben: bake 1:45pm, planned out 8:00am, ticked 10:15am. With the lead held to 3.5 h the asked time stays 1:45pm.
  const H = 3600000, next = (ticked, bake, exit, fullH) => Math.round((ticked + Math.min(bake - exit, fullH * H)) / 900000) * 900000;
  const first = next(10.25 * H, 12.25 * H, 8.75 * H, 3.5);
  assert.equal(next(10.25 * H, first, 8.75 * H, 3.5), first);
});
test('a levain bake that is too soon names its starter, never the dough’s start', () => {
  const s = read('app/components/SchedulePicker.tsx');
  assert.match(s, /Your starter needs a feed and its rise first: too late for/);
  assert.ok(!s.includes('No daytime plan fits this bake time.'));
});
test('a number held to its range says the range, EN and FR', () => {
  const q = read('app/components/PrototypeQuantityPicker.tsx');
  assert.match(q, /The smallest here is/); assert.match(q, /Le minimum est/);
});
