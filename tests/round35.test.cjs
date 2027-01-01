// Round 35 (2 Dec 2026, owner after a three-adviser review): yeast type, kneading and the usual oven (CLAUDE.md, round 35).
// Phone side: tests/mobile/round35.spec.cjs. Sweep: tests/round35-carry-sweep.cjs.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
require('./load-production.cjs');
const page = fs.readFileSync(path.join(__dirname, '../app/[locale]/page.tsx'), 'utf8');
const sheet = fs.readFileSync(path.join(__dirname, '../app/components/ProfileSheet.tsx'), 'utf8');
const { usualOvenFor, simpleUsualOvenFor, usualOvenLine, isStandardOven } = require('../app/utils/usualOven.ts');
const { doughShoppingItems } = require('../app/lib/doughShopping.ts');

test('yeast: Simple never carries or asks it and plans in instant; Custom preselects last time’s, to check', () => {
  // Round 146: the carry is its own function (a reopened draft reads it too), then the family tap.
  const from = page.indexOf('function lastCarryFor('), tap = page.indexOf('lastCustomCarryRef.current = lastCarryFor(bt);');
  const carry = page.slice(from, page.indexOf('function applySession(', from)) + page.slice(tap, page.indexOf('// ── Baker profile prefill', tap));
  assert.doesNotMatch(carry, /setYeastType\(|confirmSetting\('yeast'/, 'nothing is set at the family tap');
  assert.match(carry, /yeast: keptYeast/);
  assert.match(page, /chooseYeast\(carry\.yeast\); confirmSetting\('yeast', carry\.yeast\); setLastYeastShown\(carry\.yeast\); steps\.push\(7\);/);
  // Round 36 (owner): a yeast chosen for this bake in Custom stays when the bake goes back to Simple; only an
  // unchecked preselection (or none) falls back to instant.
  assert.match(page, /key === 'simple' && yeastType !== 'sourdough' && yeastType !== 'instant' && !isUnleavened && \(!confirmed\('yeast', yeastType\) \|\| presetSteps\.includes\(7\)\)\) \{\n(?:[^\n]*\n){3}      chooseYeast\('instant'\);/);
  assert.match(page, /check: presetSteps\.includes\(7\),/);
  assert.match(page, /if \(!isUnleavened && \(!yeastType \|\| presetSteps\.includes\(7\)\)\) return 7;/);
  assert.match(page, /selectedTag=\{lastYeastShown && yeastPicked && yeastType === lastYeastShown \? carryNote\(fr,'last'\) : null\}/); // round 51 (1): a tag on the ticked card
  // The profile's yeast is never read; a Simple bake again plans in instant.
  assert.doesNotMatch(page, /prof\.yeastType/);
  assert.match(page, /if \(snap\.tab==='simple' && snap\.yeastType && snap\.yeastType!=='instant' && snap\.yeastType!=='sourdough'/);
});

// Round 71 (owner): the fresh-yeast alternative is gone from the list; the yeast's name opens the yeast sheet instead.
test('the shopping list names Simple’s instant yeast (round 71: no fresh alternative)', () => {
  const recipe = { flour: 600, salt: 17, yeast: { convertedGrams: 1.03, yeastType: 'instant' } };
  const simpleEn = doughShoppingItems({ recipe, yeastType: 'instant', locale: 'en', flourName: 'Flour', simple: true }).find(i => i.tickKey === 'dough_2');
  assert.equal(simpleEn.name, 'Instant dry yeast');
  assert.doesNotMatch(simpleEn.hint ?? '', /fresh/);
  const simpleFr = doughShoppingItems({ recipe, yeastType: 'instant', locale: 'fr', flourName: 'Farine', simple: true }).find(i => i.tickKey === 'dough_2');
  assert.match(simpleFr.name, /sèche instantanée/);
  assert.doesNotMatch(simpleFr.hint ?? '', /fraîche/);
  const custom = doughShoppingItems({ recipe, yeastType: 'instant', locale: 'en', flourName: 'Flour' }).find(i => i.tickKey === 'dough_2');
  assert.doesNotMatch(custom.hint ?? '', /fresh/);
});

test('kneading and yeast leave the profile; its oven is the Usual oven', () => {
  assert.doesNotMatch(sheet, /patch\(\{ mixerType|patch\(\{ yeastType/);
  assert.match(sheet, /\{fr \? 'Four habituel — pizza' : 'Usual oven — pizza'\}/);
  assert.match(sheet, /\{fr \? 'Four habituel — pain' : 'Usual oven — bread'\}/);
  assert.doesNotMatch(page, /prof\.mixerType|loadProfile\(\)\?\.mixerType/);
  assert.match(page, /const preferredMixer: MixerType = 'hand';/);
});

test('usual oven: Custom preselects it, never answered; Simple only a non-standard one, with one line', () => {
  assert.match(page, /if \(carry\.profileOven && ovenType && profileFields\.has\('oven'\)\) steps\.push\(3\);/);
  assert.match(page, /carryNote\(fr, carriedEquip\.ovenWhy \?\? 'last'\)/); // round 51 (1): "Your usual oven" as a tag on the ticked oven (setOvenType … ovenWhy: 'usual')
  assert.match(page, /setCarriedEquip\(c => \(\{\.\.\.c, oven: prefOven, ovenWhy: 'usual'\}\)\)/);
  assert.equal(usualOvenFor({ ovenTypePizza: 'pizza_oven' }, 'pizza'), 'pizza_oven');
  assert.equal(usualOvenFor({ ovenType: 'dutch_oven' }, 'pizza'), null, 'another family’s oven is not this one');
  assert.equal(simpleUsualOvenFor({ ovenTypePizza: 'home_oven_standard' }, 'pizza'), null);
  assert.equal(simpleUsualOvenFor({ ovenTypeBread: 'standard_bread' }, 'bread'), null);
  assert.equal(simpleUsualOvenFor({ ovenTypeBread: 'dutch_oven' }, 'bread'), 'dutch_oven');
  assert.equal(simpleUsualOvenFor(null, 'pizza'), null, 'no profile, nothing (last time’s oven is not read)');
  assert.ok(isStandardOven('home_oven_standard') && isStandardOven('standard_bread') && !isStandardOven('pizza_oven'));
  assert.equal(usualOvenLine('pizza_oven', false), 'Pizza oven');
  assert.equal(usualOvenLine('pizza_oven', true), 'Four à pizza');
  assert.equal(usualOvenLine('dutch_oven', false), 'Dutch oven');
  assert.equal(usualOvenLine('griddle', true), 'Poêle');
  assert.match(page, /\{simpleUsualOvenNode\}/);
  assert.match(page, /data-usual-oven-change/);
});

test('fridge: Simple starts at 6 °C or the profile’s; last time’s is Custom’s only', () => {
  // Round 146: the carry is its own function (a reopened draft reads it too), then the family tap.
  const from = page.indexOf('function lastCarryFor('), tap = page.indexOf('lastCustomCarryRef.current = lastCarryFor(bt);');
  const carry = page.slice(from, page.indexOf('function applySession(', from)) + page.slice(tap, page.indexOf('// ── Baker profile prefill', tap));
  assert.doesNotMatch(carry, /setFridgeTemp\(last\.fridgeTemp\)/);
  assert.match(carry, /setFridgeTemp\(6\);/);
  assert.match(page, /if \(carry\.fridge != null && loadProfile\(\)\?\.fridgeTemp === undefined\) setFridgeTemp\(carry\.fridge\);/);
  assert.match(page, /fridgeTemp:tab==='custom'\?fridgeTemp:null/);
});
