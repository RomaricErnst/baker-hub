// Round 98: the phone specs' clock helper (tests/mobile/clock.cjs) gives the same local times in any runner zone.
const test = require('node:test');
const assert = require('node:assert');
const { SGT, Z, localAt } = require('./mobile/clock.cjs');

test('SGT and Z read a written time in their zone', () => {
  assert.strictEqual(SGT('2026-12-21T12:00'), Date.parse('2026-12-21T04:00:00Z'));
  assert.strictEqual(Z('2026-12-21T04:00'), Date.parse('2026-12-21T04:00:00Z'));
});

test('localAt: days ahead at a local hour, in a named zone, across a month end', () => {
  const at = localAt(SGT('2027-01-29T23:50'), 5, 18, 0, 'Asia/Singapore');
  assert.strictEqual(+at, SGT('2027-02-03T18:00'));
});

test('localAt keeps the local hour across a daylight-saving change', () => {
  // Paris goes to summer time on Sun 28 Mar 2027: 18:00 is 17:00 UTC before, 16:00 UTC after.
  const from = Date.parse('2027-03-26T20:30:00Z');
  assert.strictEqual(localAt(from, 1, 18, 0, 'Europe/Paris').toISOString(), '2027-03-27T17:00:00.000Z');
  assert.strictEqual(localAt(from, 3, 18, 0, 'Europe/Paris').toISOString(), '2027-03-29T16:00:00.000Z');
});

test('localAt without a zone is the runner\'s local time (setDate/setHours)', () => {
  const from = Z('2026-12-21T04:00');
  const d = new Date(from); d.setDate(d.getDate() + 5); d.setHours(18, 0, 0, 0);
  assert.strictEqual(+localAt(from, 5, 18), +d);
});
