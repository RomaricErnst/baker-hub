// Round 34 (2 Dec 2026, owner, option C): the kitchen temperature is asked on every bake; Simple never uses last time's
// oven, mixer or flour; Custom shows them preselected from last time, never skipped (CLAUDE.md, round 34).
// Phone side: tests/mobile/round34.spec.cjs.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const page = fs.readFileSync(path.join(__dirname, '../app/[locale]/page.tsx'), 'utf8');

test('the carry-over presets the kitchen and never confirms it; oven, mixer and flour wait for Custom', () => {
  // Round 146: the carry is its own function (a reopened draft reads it too), then the family tap.
  const from = page.indexOf('function lastCarryFor('), tap = page.indexOf('lastCustomCarryRef.current = lastCarryFor(bt);');
  const carry = page.slice(from, page.indexOf('function applySession(', from)) + page.slice(tap, page.indexOf('// ── Baker profile prefill', tap));
  assert.doesNotMatch(carry, /confirmSetting\('climate'/);
  assert.doesNotMatch(carry, /setCustomKitchenConfirmed\(true\)/);
  assert.doesNotMatch(carry, /setOvenType\(|setMixerType\(|setFlourChosen\(true\)/);
  assert.match(carry, /setKitchenTemp\(last\.kitchenTemp\); setLastKitchenTemp\(last\.kitchenTemp\);/);
  // Round 35: the yeast type waits for Custom too (Simple plans in instant), with last time's fridge.
  assert.match(carry, /return \{ oven: keptOven, mixer: keptMixer, flour: keptFlour, yeast: keptYeast, fridge: keptFridge/);
  assert.doesNotMatch(carry, /setYeastType\(keptYeast\)/);
});

test('Custom: last time is preselected and marked to check; a checked step is never answered', () => {
  assert.match(page, /const carried = key === 'custom' && applyLastCustomCarry\(\);/);
  assert.match(page, /function stepAnswered\(s: StepDef, highest: number, list\?: StepDef\[\]\): boolean \{\n  if \(s\.value == null \|\| s\.check\) return false;/);
  assert.match(page, /check: presetSteps\.includes\(3\),/);
  assert.match(page, /check: presetSteps\.includes\(6\),/);
  // Round 46 (A): the flour is remembered per style (recentFlours), so a style's own blend is never replaced by another
  // style's flour; only a flour the baker chose for this style comes back.
  assert.match(page, /const lastOfStyle = recentFlours\(listJournal\(\), styleKey, journalId, b => archivedBlendSelections\(b\)\.length > 0\)\[0\]\?\.blend/, 'the flour is remembered per style');
  assert.match(page, /!profileFields\.has\('oven'\)/, 'the profile’s oven keeps priority');
});

test('Bake again asks the temperature again; a Customized bake keeps its equipment and flour, then its bake time', () => {
  assert.match(page, /setConfirmedSettings\(previous=>previous\.filter\(item=>!item\.startsWith\('climate='\)\)\);/);
  assert.match(page, /openDestination\('batch'\); setBatchView\('kitchen'\); scrollToStepTop\(\); \}/);
  assert.match(page, /if\(quickRebake&&tab==='custom'\)\{setAdvancedStep\(9\);setSetupOverview\(false\);setActiveTab\('setup'\);scrollToStepTop\(\);return;\}/);
  assert.match(page, /`La dernière fois : \$\{displayTemp\(lastKitchenTemp,units,'fr'\)\}`:`Last time: \$\{displayTemp\(lastKitchenTemp,units,'en'\)\}`/);
});
