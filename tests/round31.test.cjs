// Round 31 (1 Dec 2026): the blind review's quick fixes and the design pass A–D (CLAUDE.md, round 31). The phone side
// is walked in tests/mobile/round31.spec.cjs (EN/FR, 320 and 390).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const Module = require('node:module');
require('./load-production.cjs');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

// ── 1. Maestro ─────────────────────────────────────────────────────────────────────────────────────────────────────
let sent = [], reply = '';
const original = Module._load;
Module._load = function (id, ...args) {
  if (id === '@anthropic-ai/sdk') return { default: class { messages = { create: async payload => { sent.push(payload);
    return (async function* () { yield { type: 'content_block_delta', delta: { type: 'text_delta', text: reply } }; yield { type: 'message_delta', delta: { stop_reason: 'end_turn' } }; })(); } }; } };
  return original.call(this, id, ...args);
};
const route = require('../app/api/bake-coach/route.ts');
const guard = require('../app/lib/apiGuard.ts');
Module._load = original;
const km = require('../app/utils/kitchenMeasures.ts');
const mc = require('../app/utils/maestroContext.ts');
const PAGE = 'pageR31AAAAAAAAAAAAA1';
let ip = 0;
const ask = body => { const raw = JSON.stringify(body); const h = new Map([['x-forwarded-for', `10.31.0.${++ip}`], ['content-length', String(raw.length)], ['origin', 'https://www.bakerhub.app'], ['x-bh-page', PAGE], ['x-bh-ask', guard.issueAskToken('bake-coach', PAGE)]]);
  return route.POST({ headers: { get: k => h.get(k) ?? null }, text: async () => raw }); };

const recipe = { flour: 1137, water: 750, salt: 28, oil: 23, sugar: 0, hydration: 66, totalDough: 1960, wastePct: 1.5,
  yeast: { convertedGrams: 1.05, yeastType: 'instant', grams: 1.05 }, sourdough: null, preferment: null };

test('1: the context carries the app’s own spoon values, salt in teaspoons, never tablespoons', () => {
  const ctx = mc.buildMaestroContext({ recipe, schedule: null, styleKey: 'neapolitan', numItems: 6, hydration: 66, kitchenTemp: 22, locale: 'en', units: 'metric' });
  assert.match(ctx, /MEASURES .*\[salt\] salt: 4 ⅝ tsp table salt \(28 g\)/);
  assert.match(ctx, /\[oil\] oil: 1 ½ tbsp \(23 g\)/);
  assert.match(ctx, /\[yeast\] yeast: ≈ ⅓ tsp/);
  const fr = mc.buildMaestroContext({ recipe, schedule: null, styleKey: 'neapolitan', numItems: 6, hydration: 66, kitchenTemp: 22, locale: 'fr', units: 'metric' });
  assert.match(fr, /\[salt\] sel : 4 ⅝ c\. à café de sel fin \(28 g\)/);
  // A preferment's yeast is another amount: no yeast spoon to check against.
  assert.doesNotMatch(mc.buildMaestroContext({ recipe, prefermentType: 'poolish', numItems: 6, hydration: 66, kitchenTemp: 22, locale: 'en' }), /\[yeast\]/);
});

test('1: an answer with a spoon amount more than 30 % off is replaced by the app’s line; a right one stays', async () => {
  const ctx = mc.buildMaestroContext({ recipe, schedule: null, styleKey: 'neapolitan', numItems: 6, hydration: 66, kitchenTemp: 22, locale: 'en', units: 'metric' });
  // The blind review's answer: 28 g of salt as "about 4½ tbsp" (3× too much).
  reply = 'Without a scale, use cups for the flour. Salt is about 4½ tbsp. Mix until smooth.';
  let r = await ask({ stepId: 'mix', question: 'No scale?', recipeContext: ctx, locale: 'en' });
  let out = (await r.json()).feedback;
  assert.doesNotMatch(out, /4½ tbsp/);
  assert.match(out, /The app’s measure: Salt: 4 ⅝ tsp table salt \(28 g\)\./);
  assert.match(out, /Mix until smooth\./);
  reply = 'Add 4½ teaspoons of salt and about 1½ tablespoons of oil.';
  r = await ask({ stepId: 'mix', question: 'Salt?', recipeContext: ctx, locale: 'en' });
  assert.equal((await r.json()).feedback, reply);
  reply = 'Ajoutez 3 c. à soupe de sel fin. Pétrissez 10 minutes.';
  const fr = mc.buildMaestroContext({ recipe, schedule: null, styleKey: 'neapolitan', numItems: 6, hydration: 66, kitchenTemp: 22, locale: 'fr' });
  r = await ask({ stepId: 'mix', question: 'Sel ?', recipeContext: fr, locale: 'fr' });
  out = (await r.json()).feedback;
  assert.match(out, /^Mesure de l’app : Sel : 4 ⅝ c\. à café de sel fin \(28 g\)\. Pétrissez 10 minutes\.$/);
});

test('1: amounts are read in words, fractions and glyphs; the nearest ingredient decides', () => {
  assert.deepEqual(km.spoonAmounts('about 4½ tbsp of salt').map(a => a.tsp), [13.5]);
  assert.deepEqual(km.spoonAmounts('half a teaspoon of yeast').map(a => a.tsp), [0.5]);
  assert.deepEqual(km.spoonAmounts('1/2 cup water').map(a => a.tsp), [24]);
  assert.deepEqual(km.spoonAmounts('1 ½ c. à soupe d’huile').map(a => a.tsp), [4.5]);
  const m = km.kitchenMeasures({ salt: 28, oil: 23, locale: 'en' });
  assert.equal(km.guardSpoonAmounts('Use 1½ tbsp oil and 4½ tsp salt.', m).replaced, 0);
  assert.equal(km.guardSpoonAmounts('Use 3 tbsp salt and 1½ tbsp oil.', m).replaced, 1);
});

test('1: today’s date and the step’s date go to Maestro, and the prompt forbids converting and protein guesses', async () => {
  const now = new Date(2026, 11, 1, 11, 0), at = new Date(2026, 11, 10, 19, 0);
  assert.equal(mc.maestroWhen(now), 'Tuesday 1 December 2026, 11:00am');
  assert.equal(mc.maestroStepWhen(at, now), 'Thursday 10 December 2026, 7:00pm (in 9 days)');
  assert.equal(mc.maestroStepWhen(new Date(2026, 11, 1, 22, 0), now), 'Tuesday 1 December 2026, 10:00pm (today)');
  sent = []; reply = 'Keep it in the fridge until Thursday 10 December.';
  await ask({ stepId: 'starter', question: 'Feed tonight?', locale: 'en', now: mc.maestroWhen(now), stepAt: mc.maestroStepWhen(at, now) });
  const sys = sent[0].system;
  assert.match(sys, /The baker's date and time now: Tuesday 1 December 2026, 11:00am\. This step is planned for Thursday 10 December 2026, 7:00pm \(in 9 days\)\./);
  assert.match(sys, /say "now", "tonight", "today" or "tomorrow" only when the step's date makes it true/);
  assert.match(sys, /Never convert grams into spoons, cups or millilitres yourself/);
  assert.match(sys, /Do not compare the protein of flours, or say one has more or less protein than another, unless the context gives a protein value for each/);
  const guide = read('app/components/BakeGuide.tsx');
  assert.match(guide, /now: maestroWhen\(new Date\(\)\), stepAt: stepAt !== undefined \? maestroStepWhen\(new Date\(stepAt\), new Date\(\)\) : undefined/);
  assert.match(guide, /<StepAsk spec=\{askSpec \?\? \{ id: 'step', title \}\} at=\{at\} \/>/);
});
