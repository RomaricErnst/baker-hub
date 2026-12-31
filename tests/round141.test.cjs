// Round 141 (31 Dec 2026): faults of the fourth group's first reviews.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
require('./load-production.cjs');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const {focacciaTray,focacciaTraySize}=require('../app/utils/breadNames.ts');
test('one focaccia, one tray: the step (with the bowl allowance) and the shopping list name the same size and oil',()=>{
  for(const g of [450,700,1000,1400]){const step=focacciaTray(g*1.015,20,false);
    assert.ok(step.includes(focacciaTraySize(g,false)),`${g}: ${step}`);assert.ok(step.includes(focacciaTraySize(g,true)));}
  assert.match(focacciaTray(710,20,false),/1 tbsp/);
});
test('the last rise says to cover the dough and what it waits for; the dimpling is with the baking',()=>{
  const guide=read('app/components/BakeGuide.tsx'),bread=read('app/utils/breadProfiles.ts');
  assert.match(guide,/const riseCover: StepItem\[\] = !breadProtocol \? \[\]/);
  assert.match(bread,/"cookingSteps": \{\s+"en": \[\s+"Oil your fingers and dimple/);
});
test('opening the menu never ends Undo',()=>{
  assert.match(read('app/lib/journalRemoval.ts'),/if \(part === 'menu'\) return;/);
});
