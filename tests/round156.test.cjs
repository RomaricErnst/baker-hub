// Round 156: the rating waits for the last pizza (Sam: asked at 8:05pm with 4 of 10 baked, the last one out at 8:15pm).
const test = require('node:test');
const assert = require('node:assert/strict');
require('./load-production.cjs');
const J = require("../app/lib/localJournal.ts");
const eat = +new Date(2027, 0, 16, 18, 0), H = 3600000;
const bake = (baked, over = {}) => ({ eatTime: eat, bakeType: 'pizza', numItems: 10, session: { ovenType: 'home_oven_steel', pizzaParty: { qtys: { a: 10 }, bakedQtys: { a: baked } } }, ...over });
test('a service under way is never over before its last pizza', () => {
  assert.ok(J.bakeOverAt(bake(4)) > eat + 2.5 * H + 1, 'four of ten baked: not at 8:05pm, nor at 8:35pm');
  assert.equal(J.bakeOverAt(bake(0)), eat + 2.5 * H, 'ten at 12 min, and half an hour');
  assert.equal(J.bakeOverAt(bake(1, { numItems: 1, session: { ovenType: 'pizza_oven', pizzaParty: { qtys: { a: 1 }, bakedQtys: { a: 1 } } } })), eat + 2 * H);
  assert.equal(J.bakeOverAt({ eatTime: eat, bakeType: 'bread', numItems: 2, session: {} }), eat + 2 * H, 'a bread: two hours, as before');
});

test('the levain build is a second feed\'s only until a later feed is planned (Priyanka: 14 + 56 + 56 beside 8 + 80 + 80)', () => {
  const B = require('../app/utils/starterBuild.ts'), at = h => new Date(2027, 0, 15, h);
  const again = { kind: 'pre_mix', time: at(9), made: { seed: 14, flour: 56 } };
  assert.deepEqual(B.madeLevain([again], at(20)), { seed: 14, flour: 56 });
  assert.equal(B.madeLevain([again, { kind: 'pre_mix', time: at(12) }], at(20)), undefined);
  assert.deepEqual(B.madeLevain([again, { kind: 'fridge_in', time: at(12) }], at(20)), { seed: 14, flour: 56 });
  assert.equal(B.madeLevain(null), undefined);
});
