// 31 Dec 2026 round 142 (CLAUDE.md, round 142): Nok's first visit.
const test=require('node:test'),assert=require('node:assert/strict');
require('./load-production.cjs');
const ts=require('typescript'),fs=require('node:fs');
for(const e of ['.ts','.tsx'])require.extensions[e]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},fileName:f}).outputText,f);
const {countForStyle,countChangeWords}=require('../app/utils/panPizza.ts');
const {isShapingTitle,openHandStep}=require('../app/utils/guideProgress.ts');
const {softRiseCut,softRiseWords}=require('../app/utils/softRise.ts');
const at=s=>new Date(`2027-01-${s}:00`);

test('a count of round pizzas becomes trays to share, and back; the option says it',()=>{
  assert.equal(countForStyle(4,'neapolitan','roman',700),1);
  assert.equal(countForStyle(8,'neapolitan','roman',700),2);
  assert.equal(countForStyle(1,'neapolitan','roman',700),1);
  assert.equal(countForStyle(1,'roman','neapolitan',700),4);
  assert.equal(countForStyle(4,'neapolitan','newyork',700),4);
  assert.equal(countForStyle(2,'roman','pan',700),2);
  assert.equal(countForStyle(4,null,'roman',700),4);
  assert.equal(countChangeWords(4,'roman',1,false),'1 tray instead of 4 pizzas');
  assert.equal(countChangeWords(8,'pan',2,true),'2 moules au lieu de 8 pizzas');
});
test('pressing the dough into the pan is a shaping: asked about until the oven, never lost',()=>{
  assert.ok(isShapingTitle('Press the dough into the pan'));assert.ok(!isShapingTitle('Preheat the oven'));assert.ok(isShapingTitle('Étaler la pâte sur la plaque'));
  const t=h=>+at(`02T${h}`);
  const steps=[{step:1,at:t('13:30'),action:true,mix:true,done:true,answer:true,title:'Start Dough'},{step:2,at:t('16:30'),action:true,done:false,title:'Press the dough into the pan'},
    {step:3,at:t('16:45'),done:false,title:'Final rise'},{step:4,at:t('18:00'),phase:'cooking',done:false,title:'Preheat the oven'},{step:5,at:t('18:45'),phase:'cooking',done:false,title:'Bake'}];
  assert.equal(openHandStep(steps,t('17:20'),undefined,s=>isShapingTitle(s.title))?.step,2);
});
test('a brioche option whose rise is cut by a busy time says so; others say nothing',()=>{
  const o={start:at('02T18:00'),bake:at('03T07:45'),kitchenTemp:31,preheatMin:30,mixerType:'hand',numItems:1,mixingBatches:1,planLadder:'all'};
  const cut=softRiseCut({...o,styleKey:'brioche',exit:at('03T07:00')});
  assert.ok(cut);assert.equal(cut.outH,.75);assert.ok(cut.freeH>=1);
  assert.equal(softRiseCut({...o,styleKey:'baguette',exit:at('03T07:00')}),null);assert.equal(softRiseCut({...o,styleKey:'brioche',exit:null}),null);
  assert.equal(softRiseWords(.75,1.75,false,h=>`${h}h`),'0.75h to rise after the fridge; 1.75h is ideal');
});
test('the tray card tells one bake, topped before it, as the Bake step does',()=>{
  for(const l of ['en','fr']){const m=JSON.stringify(require(`../messages/${l}.json`));assert.doesNotMatch(m,/after the base is set|après que la base soit cuite/);}
});

test('"I am starting now" with a rest first: the start is the quarter hour begun, the starter goes in after the rest',()=>{
  const {startWithRest}=require('../app/utils/guideProgress.ts'),rest=35*60000;
  assert.equal(startWithRest(+at('02T07:50'),rest),+at('02T08:20'));assert.equal(startWithRest(+at('02T14:00'),rest),+at('02T14:35'));
  assert.equal(startWithRest(+at('02T07:50'),0),+at('02T07:50'));
});
test('a small biga dose: one scale everywhere, and 5 g to dilute only where the recipe dilutes',()=>{
  const {doughShoppingItems}=require('../app/lib/doughShopping.ts'),{prefermentDilution}=require('../app/utils/prefermentDose.ts');
  assert.equal(prefermentDilution(.67,57,1),null);assert.ok(prefermentDilution(.3,200,1));
  const list=(yeast,water)=>JSON.stringify(doughShoppingItems({recipe:{flour:628,salt:18,yeast:{convertedGrams:1.7,yeastType:'instant'},preferment:{prefYeastGrams:yeast,prefWater:water,finalYeastGrams:1.07,prefYeastType:'instant'}},yeastType:'instant',yeastGrams:1.7,locale:'en',units:'metric',flourName:'Flour'}));
  assert.doesNotMatch(list(.67,57),/with the dilution|to dilute/);assert.match(list(.3,200),/with the dilution|to dilute/);
  const guide=fs.readFileSync(require('node:path').join(__dirname,'../app/components/BakeGuide.tsx'),'utf8');
  assert.doesNotMatch(guide,/0\.01 g scale|balance au 0,01 g/);
});
