// Round 60 (13 Dec 2026): simpler bake day and answers when it goes wrong (CLAUDE.md, round 60). Phone spec:
// tests/mobile/round60.spec.cjs.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const resolve=Module._resolveFilename;
Module._resolveFilename=function(r,...x){return resolve.call(this,r.startsWith('@/')?path.join(__dirname,'..',r.slice(2)):r,...x)};
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,resolveJsonModule:true}}).outputText,f);
require.extensions['.tsx']=compile;require.extensions['.ts']=compile;
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const {utils,data}=require('./load-production.cjs');
const M=require('../app/utils/maestroContext.ts');
const W=require('../app/utils/waterFeel.ts');
const P=require('../app/utils/partyPacing.ts');
const guide=read('app/components/BakeGuide.tsx'),page=read('app/[locale]/page.tsx');

test('(a) bake day: the forward until the hour, the oven rows in place, Baking & serving a list, no empty step bar',()=>{
  a.match(guide,/export const PREP_JUMP_AHEAD_MS = 60 \* 60000;/);
  // Round 81, retired: the section footer of rounds 46–76 (the code this pinned) is gone; Preparation (round 78) and Baking & serving (round 81) are direct guides, their bar is ‹ Previous / Next ›. a.match(guide,/Round 65 \(T1, P2[\s\S]*names it, "Next: Take the dough out/ /* round 65 (T1, P2): the button names the next Preparation step while one is ahead; the section's way on only when the oven's time has come or every step is done */);
  a.match(guide,/useState\(phase \? 0 : 1\)/);
  a.doesNotMatch(guide,/'in Baking & serving'|'dans Cuisson & service'/);
  a.match(guide,/\{\(!overview \|\| preview \|\| \(batchCompletion && !done\)\) && <div className="bh-guide-actions"/);
});

test('(b) Key times link to Preparation, the whole list (round 64: rows no longer open their step)',()=>{
  // Round 64 (owner): the Recipe's rows are not taps; one link with the step count leads to Preparation.
  a.doesNotMatch(page,/data-plan-open=/);
  // Round 76 (owner): the link is gone; the Recipe's own button is "Preparation →".
  a.doesNotMatch(page,/'Follow step by step →'|'Suivre pas à pas →'/);
  a.match(page,/oneLineCta\(`\$\{\(fr\?'Préparation':'Preparation'\)\} →`\)/);
  a.doesNotMatch(page,/setLineStepRequest/);
});

test('(c) Customize after Simple walks the Custom pages; Update recipe on Fine-tune only',()=>{
  a.match(page,/const CUSTOM_WALK = \[3, 6, 8, 7, 10\];/);
  a.match(page,/setCustomizeWalk\(true\); openSetupStep\(3,true\);/);
  // Round 88 (owner): the walk's line under each page title is gone (one StepPage line for all five pages).
  a.doesNotMatch(page,/From your recipe — to check|data-walk-tag/);
});

test('(d) Maestro: the flour\'s water range and the typed yeast; a finished bake\'s context',()=>{
  // Round 61 (item 1): only a mill-published range (Nuvola's 62–68 % is the catalogue's estimate).
  a.equal(M.catalogueWaterRange('Caputo Nuvola'),null);
  a.deepEqual(M.catalogueWaterRange('Petra 5063'),[55,70]);
  a.equal(M.catalogueWaterRange('Unknown flour'),null);
  const facts=M.maestroBakerFacts({flourName:'Petra 5063',hydrationPct:60,yeast:{typedPct:0.17,calculatedPct:0.45,applied:false,name:'instant'}});
  a.match(facts,/FLOUR WATER: Petra 5063's mill suggests 55–70% water; this recipe uses 60%\./);
  a.match(facts,/YEAST THE BAKER TYPED: 0\.17% instant; calculated for this plan: 0\.45%; no plan held the typed amount/);
  a.equal(M.maestroBakerFacts({flourName:null,hydrationPct:60}),'');
  const ctx=M.journalMaestroContext({styleKey:'neapolitan',numItems:4,itemWeight:260,kitchenTemp:19,rating:2,note:'balls flattened',
    session:{prefermentType:'none',fridgeTemp:6,ovenType:'home_oven_standard',mixerType:'hand',yeastType:'instant',flourBlend:{brandProduct:'Petra 5063'},
      computedRecipe:{flour:600,water:390,salt:17,hydration:65,yeastGrams:0.9,coldH:24,rtH:3,timelineSteps:[{time:Date.parse('2026-12-10T10:00Z'),label:'Start Dough'}]}}});
  a.match(ctx,/THIS BAKE IS FINISHED/);a.match(ctx,/hydration 65%/);a.match(ctx,/BAKER'S RATING: 2\/5/);a.match(ctx,/BAKER'S NOTE: balls flattened/);
  a.match(ctx,/FLOUR WATER: Petra 5063's mill suggests 55–70%/);
  // The Recipe keeps Fine-tune's verdict as one line of its note.
  a.match(page,/This recipe uses the calculated \$\{bakerPct\(used,fr\)\}\./);
  a.match(read('app/components/BakeJournal.tsx'),/data-journal-ask-open/);
});

test('(f) one pizza at a time in every oven; the FR oven names',()=>{
  const pizza=(id,ovenTemp)=>({id,ovenTemp,ingredients:[],name:{en:id,fr:id}});
  const p=P.partyPacing([{pizza:pizza('m','high'),qty:10}],'pizza_oven');
  a.equal(p.wave,1);a.equal(p.waves,10);a.equal(p.totalMin,20);
  a.equal(P.pacingLine(p,false),'One at a time, about 2 min each');
  a.match(read('app/components/OvenPicker.tsx'),/'Four à bois \/ en briques'/);
  a.equal(require('../messages/fr.json').oven.homeStandard.title,'Four de cuisine');
  a.match(guide,/Lower the flame only if the top browns too fast/);
});

test('(g) a mixer above 65 % keeps a Water 2; the total water is unchanged',()=>{
  const start=new Date('2026-12-09T08:00Z');
  const plan=style=>utils.buildSchedule(start,new Date(+start+24*3600000),[],22,45,'stand',style,4,1,false);
  const r=(style,oven,mixer)=>utils.calculateRecipe(style,oven,4,style in data.PIZZA_STYLES?260:450,22,'normal',plan(style),6,'instant','custom',mixer);
  const stand=r('neapolitan','home_oven_standard','stand');
  a.ok(stand.hydration>65);a.ok(stand.waterReserve>0);
  a.equal(stand.hydration,utils.recommendedHydration('neapolitan','home_oven_standard',22,'normal',null,'stand').total);
  a.equal(r('neapolitan','pizza_oven','stand').waterReserve,undefined,'at 65 % or less: none');
  a.ok(utils.mixerReserveApplies(68,'spiral'));a.ok(!utils.mixerReserveApplies(65,'stand'));a.ok(!utils.mixerReserveApplies(70,'no_knead'));
});

test('(h) small defects: barely warm far above a cold kitchen; French spacing; « tourner »',()=>{
  a.equal(W.waterFeelWords(26,false,17),'barely warm');
  a.equal(W.waterFeelWords(26,true,17),'à peine tiède');
  a.equal(W.waterFeelWords(23,false,15),'cool to the touch','the round 38 case stays');
  a.match(guide,/displayTemp\(recipe\.thermal\.targetDoughTemp, u, l\)/);
  a.match(read('app/api/bake-coach/route.ts'),/« tourner » for rotating a pizza/);
  a.match(read('app/components/SchedulePicker.tsx'),/const mixShown=new Date\(Math\.round\(\+mixAt\/900000\)\*900000\);/);
});

test('(j) the pointers: once, after the first recipe',()=>{
  // Round 61h (owner, option B): the card became anchored pointers (tests/round61h.test.cjs); its strings moved there.
  const pointers=read('app/utils/pointers.ts');
  a.match(pointers,/LEGACY_CONTROLS_HINT_KEY = 'bh_controls_hint_v1'/);
  a.match(pointers,/'Tap to move around your bake'/);
  a.match(pointers,/'New bake, your bakes, sharing and settings'/);
  a.match(pointers,/'Nouvelle fournée, vos fournées, partage et réglages'/);
});