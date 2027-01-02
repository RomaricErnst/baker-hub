// Round 113, part 2 (26 Dec 2026): what the third persona run found, but for the late steps (part 1). Phone side:
// tests/mobile/round113b.spec.cjs.
const {test,beforeEach}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
const resolveFile=Module._resolveFilename;
Module._resolveFilename=function(request,...args){return resolveFile.call(this,request.endsWith('/auditedPizzaRecipes')?path.join(__dirname,'../app/lib/auditedPizzaRecipes.ts'):request.startsWith('@/')?path.join(__dirname,'..',request.slice(2)):request,...args);};
require('./load-production.cjs');
require.extensions['.tsx']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,f);
require.extensions['.ts']=require.extensions['.tsx'];
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const page=read('app/[locale]/page.tsx'),guide=read('app/components/BakeGuide.tsx');
function storage(){const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),key:i=>[...m.keys()][i]??null,get length(){return m.size;},clear:()=>m.clear()};}
beforeEach(()=>{global.localStorage=storage();});
const J=require('../app/lib/localJournal.ts'),Session=require('../app/lib/session.ts');
const MIN=60000,H=3600000,BAKE=+new Date(2027,0,13,20,15);
const entry=(id,more={})=>({v:1,id,createdAt:1,updatedAt:1,bakeType:'bread',styleKey:'pain_levain',bakeName:'',numItems:1,itemWeight:900,kitchenTemp:19,eatTime:BAKE,session:{recipeGenerated:true,bakeType:'bread',styleKey:'pain_levain',startTime:BAKE-26*H,eatTime:BAKE},rating:null,note:'',photoIds:[],accountEventId:null,...more});
const plan=(id,done)=>localStorage.setItem('bh_guide_done_v2:'+JSON.stringify({bake:id})+':plan',JSON.stringify({locale:'en',steps:[
 {step:1,at:BAKE-26*H,title:'Start Dough',phase:'preparation',action:true,done:true,mix:true},{step:2,at:BAKE-45*MIN,title:'Preheat the oven',phase:'cooking',action:true,done:true},{step:3,at:BAKE,title:'Bake the bread',phase:'cooking',action:true,done}]}));

test('A1: "Create my recipe" always ends in a recipe, the sheet or the planner',()=>{
 // The starter page's planner neither reports a clash nor holds the sheet: the tap goes to the bake time first.
 assert.match(page,/if\(advancedStep!==9&&!scheduleCandidateValid\)openSetupStep\(9,true\);\s*setDecisionSheet\('generate'\);\}\}>/);
 // A plan neither valid nor a question, once the search has ended, opens the full planner.
 assert.match(page,/if\(!decisionSheet\|\|sheetDecisionPending\|\|scheduleCandidateValid\|\|planSearching\|\|planReplanPending\|\|weekdayHost\)return;/);
 assert.doesNotMatch(page,/if\(canGenerate\)handleGenerate\(\);/);
});

test('A2: one flour on the recipe, My choices and the shopping list; the same plan for the same oven',()=>{
 const recipe=read('app/components/RecipeOutput.tsx');
 assert.match(recipe,/const showSelectedFlour = explicitFlour \|\| \(mode === 'custom' && \(\(result\.flourParts\?\.length \?\? 0\) > 1 \|\| !!flourBlend\?\.flour2\)\);/);
 assert.match(page,/!flourChosen && !flourBlend\.flour2 && styleKey \? recommendedFlourName\(styleKey, locale, prefersBroiler\(\)\) : flourSummary\(\)/);
 assert.equal(page.match(/explicitFlour=\{flourChosen\}/g).length,2); // Simple's and Custom's recipe: a chosen flour keeps its name
 assert.match(page,/tab === 'simple' \|\| adjustOpen \|\| !prefermentType \|\| prefermentType === 'none' \|\| prefermentType === 'levain' \? 'all' : 'hot'/);
});

test('A2: a start that moves with the flour alone says so, once',()=>{
 const {planChanges}=require('../app/utils/planChanges.ts');
 const at=(h,m=0)=>+new Date(2027,0,9,h,m);
 const snap=(mix,strength,basis='x')=>({bake:at(23),flourStrength:strength,basis,steps:[{key:'mix',label:'Start Dough',at:mix},{key:'divide',label:'Divide and shape',at:mix+2*H}]});
 const said=planChanges(snap(at(16),1),snap(at(18),1.1),'en').map(c=>c.text);
 assert.match(said[0],/^Start Dough Sat 6:00pm \(was 4:00pm\), to suit your flour$/);
 assert.equal(said.filter(t=>/flour/.test(t)).length,1);
 assert.match(planChanges(snap(at(16),1),snap(at(18),1.1),'fr')[0].text,/, pour convenir à votre farine$/);
 for(const other of [snap(at(18),1),snap(at(18),1.1,'y'),{...snap(at(18),1.1),bake:at(22)}])assert.ok(!planChanges(snap(at(16),1),other,'en').some(c=>/flour/.test(c.text)));
});

test('A3: a loaf on its rack keeps its row until it can be cut, then it is to rate',()=>{
 const e=entry('loaf');
 const row=t=>J.liveBakeRows([e],t,'en')[0];
 // Untouched: in the oven until 9:15pm, cooling to 10:15pm, then the rating.
 assert.equal(row(BAKE+30*MIN).cooling,undefined);
 const cooling=row(BAKE+65*MIN);
 assert.deepEqual([cooling.label,cooling.cooling.kind,cooling.cooling.slice,cooling.rate],['Cool the bread','warm',BAKE+110*MIN,undefined]);
 assert.equal(J.journalBakeOver(e,BAKE+65*MIN),false);
 assert.equal(row(BAKE+2*H).rate,true);assert.equal(J.journalBakeOver(e,BAKE+2*H),true);
 // The bake ticked as the loaf went in: cooling from the tick, never "Bake again".
 plan('loaf',true);assert.equal(row(BAKE+MIN).cooling.slice,BAKE+110*MIN);
 assert.equal(J.liveBakeRows([e],BAKE+MIN,'fr')[0].label,'Laisser refroidir le pain');
 // Rated early: over. A pizza has nothing to cool.
 assert.equal(J.breadCoolingNow({...e,rating:5},BAKE+70*MIN),null);
 assert.equal(J.breadCoolingNow({...e,bakeType:'pizza',styleKey:'neapolitan'},BAKE+70*MIN),null);
 // Rye waits for the next day; a brioche has no sourced time: two hours after the bake time, as before.
 assert.equal(J.breadCoolingNow({...e,styleKey:'pain_seigle'},BAKE+10*H).kind,'nextDay');
 assert.equal(J.breadCoolingNow({...e,styleKey:'brioche',itemWeight:900},BAKE+100*MIN).slice,null);
 assert.equal(J.breadCoolingNow({...e,styleKey:'brioche',itemWeight:900},BAKE+2*H),null);
});

test('A3: planned bakes, the rating and a cooling loaf each keep their place on Home',()=>{
 const live=(id,at,more={})=>({entry:entry(id,{eatTime:at}),at,label:'Start Dough',current:false,...more});
 const now=BAKE+20*H,unrated=entry('old');
 const l=J.homeLayout({rows:[live('a',now+30*H),live('b',now+50*H)],over:[unrated],draft:true,now});
 assert.equal(l.primary.entry.id,'a');assert.equal(l.more,1);assert.equal(l.rateLast,true);assert.equal(l.draft,true);
 const rye=J.homeLayout({rows:[live('a',now+H),live('rye',now+20*H,{cooling:{kind:'nextDay',slice:now+20*H}})],over:[],draft:false,now});
 assert.deepEqual([rye.soon.length,rye.more],[1,0]);
 // The page draws both rows: the rating no longer stands where the count was.
 // Round 114: the rating is a link of its own beside "My bakes · 1 planned".
 assert.match(page,/if \(plan\.rateLast && plan\.rate && p\)/);assert.match(page,/plan\.more > 0 \? \(fr \?/);
 assert.match(read('app/lib/localJournal.ts'),/dispatchEvent\(new Event\('bh-journal-changed'\)\)/);
});

test('A3: an unfinished plan set aside by another bake is kept once, shown, continued',()=>{
 const draft={version:1,savedAt:5,bakeType:'bread',styleKey:'focaccia',numItems:1,itemWeight:900,eatTime:null,recipeGenerated:false};
 assert.equal(Session.keptDraft(),null);
 assert.ok(Session.archiveLocalBake(draft));assert.equal(Session.keptDraft(),null); // "start a new bake": not kept (13 Nov 2026)
 assert.ok(Session.archiveLocalBake(draft,true));assert.ok(Session.archiveLocalBake({...draft,savedAt:6,kitchenTemp:22},true));
 assert.equal(Session.localBakes().filter(r=>r.home).length,1);
 const kept=Session.keptDraft();assert.equal(kept.session.styleKey,'focaccia');assert.equal(kept.home,'shown');
 Session.dropKeptDraft(kept.session);assert.equal(Session.keptDraft(),null);
 // A made recipe, or a draft the baker hid, is never kept there.
 Session.archiveLocalBake({...draft,styleKey:'baguette',recipeGenerated:true},true);Session.archiveLocalBake({...draft,styleKey:'pita',hiddenFromHome:true},true);
 assert.equal(Session.keptDraft(),null);
});

test('A4: the rest of the balls is a step with its own tick, in the plan rows too',()=>{
 assert.match(guide,/\{ballsRest && <StepCard number=\{n\(\)\} \{\.\.\.sc\(\)\}.*? title=\{ballsRest\.title\} passive action time=\{new Date\(ballsRest\.at\)\}/);
 assert.doesNotMatch(guide,/id: BALLS_REST_ID/);
 const {keyTimeRows,keyRowLabelVariants}=require('../app/utils/planKeySteps.ts');
 const at=h=>new Date(2027,0,16,h);
 const rows=[{key:'mix',keys:['mix'],at:at(8),labels:['Start Dough'],bake:false,own:true},{key:'cold-out-2',keys:['cold-out-2'],at:at(17),labels:['Out'],bake:false,own:false},{key:'balls-rest',keys:['balls-rest'],at:at(18),labels:['Take the rest of the balls out'],bake:false,own:false},{key:'bake',keys:['bake'],at:at(19),labels:['Bake'],bake:true,own:false}];
 assert.deepEqual(keyTimeRows(rows).map(r=>r.key),['mix','cold-out-2','balls-rest','bake']);
 assert.ok(keyRowLabelVariants(['balls-rest'],['Sortir le reste des pâtons'],true).includes('Le reste des pâtons'));
 assert.equal(require('../app/utils/guideTitles.ts').translateGuideTitle('Take the rest of the balls out','fr'),'Sortir le reste des pâtons');
});

test('A5: another bake opens only when its step is due and this one has none',()=>{
 // Round 160: a finished bake is no row, so one other bake is enough.
 assert.match(page,/if \(!rows\.some\(row => row\.entry\.id !== ownId\) \|\| rows\.some\(row => due\(row\) && \(row\.entry\.id === ownId/);
 assert.match(page,/const DUE_ELSEWHERE_AWAY_MS = 5 \* 60000;/);
});

test('B6: beside ice the held-back water is named as water',()=>{
 const W=require('../app/components/WaterPreparation.tsx');
 assert.equal(W.holdBackWords('45 g',false,true),'Keep 45 g of the water aside, not the ice; add it only if the dough holds.');
 assert.equal(W.holdBackWords('45 g',true,true),'Gardez 45 g d’eau de côté, pas la glace\u00a0; ajoutez-les seulement si la pâte tient.');
 assert.equal(W.holdBackWords('45 g',false),'Hold back 45 g of the water; add it only if the dough holds.');
 assert.match(guide,/Math\.min\(batchReserve, liquidWater, iceInMix \? Math\.floor\(mixSplit!\.water\) : Infinity\)/);
});

test('B7: counts follow the weight bought, and only where the weights allow a count',()=>{
 const T=require('../app/components/ToppingSelector.tsx'),S=require('../app/utils/shopAmount.ts'),D=require('../app/lib/toppingDatabase.ts');
 assert.equal(T.spoonTotalNote('about 5 tbsp · thin layer',80,250,'g',false),'about 16 tbsp');
 assert.equal(T.spoonTotalNote('2–3 tbsp · spread to 1cm from edge',60,82,'g',false),''); // 24 g a spoon: heavier than honey
 assert.equal(T.noteWithoutCount('2–3 tbsp · spread to 1cm from edge'),'spread to 1cm from edge');
 assert.equal(T.noteWithoutCount('1–2 c.à.s. · étaler finement'),'étaler finement');
 assert.equal(T.spoonTotalNote('4–5 slices',60,120,'g',false),'8–10 slices');
 for(const i of D.PIZZAS.flatMap(p=>p.ingredients).filter(i=>i.id==='pepperoni'))assert.doesNotMatch(`${i.qtyPerPizza.noteEN??''}${i.qtyPerPizza.noteFR??''}`,/\d/);
 assert.equal(S.boughtAmount(82,'g','en','metric'),90);assert.equal(Math.round(S.boughtAmount(68,'g','en','imperial')),85); // "3 oz"
});

test('B8: stone and steel apart; the baguette paper and the door agree; the yeast method is there or not named',()=>{
 for(const l of ['en','fr']){const m=JSON.parse(read(`messages/${l}.json`)).bakeGuide;
  for(const steps of [m.preheat.homeSteel.steps,m.bake.homeSteel.steps]){const ask=steps.flatMap(s=>s.ask??[]);
   assert.deepEqual(ask.map(a=>a[0].replace(/\W+$/u,'')),l==='fr'?['Pierre','Acier']:['Stone','Steel']);
   assert.ok(!steps.some(s=>/With a steel|Avec un acier/.test(s.bold)));}}
 const {leanBreadBake}=require('../app/utils/leanBreadBake.ts');
 const b=leanBreadBake('baguette',320,'standard_bread',2),text=JSON.stringify(b);
 assert.match(text,/slide it out quickly after 5 min/);assert.match(text,/opening the door only for the paper, then take the steam tray out/);
 assert.match(text,/sans ouvrir la porte sauf pour le papier/);assert.match(b.pitfalls.en[0],/but for a moment for the paper/);
 const Y=require('../app/utils/yeastMeasure.ts'),U=require('../app/utils.ts');
 for(const l of ['en','fr']){const body=JSON.parse(read(`messages/${l}.json`)).recipeOutput.precisionScaleBody;
  assert.match(Y.scaleHelpText(body,true),/method below|méthode ci-dessous/);assert.match(Y.scaleHelpText(body,false),/0[.,]1\sg\.$/);}
 assert.ok(U.commercialDilution(0.95,300,Y.SCALE_HELP_BELOW_G));assert.match(guide,/commercialDilution\(grams, iceInMix \? mixSplit!\.water : bgMainWater, SCALE_HELP_BELOW_G\)/);
});

test('B9: toppings are grouped by the work they ask for',()=>{
 const {prepGroup,PREP_GROUPS}=require('../app/utils/prepGroup.ts'),D=require('../app/lib/toppingDatabase.ts');
 assert.deepEqual(PREP_GROUPS.map(g=>g.id),['cook','cut','drain','open']);
 for(const [note,group] of [['Sauté briefly before adding — removes excess water','cook'],['Cook in a pan according to the packet before topping; drain excess fat.','cook'],['Slice 5 mm, drain on paper towel 30 min before baking','drain'],
  ['Crush by hand and season. Drain excess juice if needed.','cut'],['Peel and slice thinly.','cut'],['Grate finely — melts into other cheeses','cut'],['Slice very thinly. For softer onions, cook briefly before topping.','cut'],
  ['Keep it ready to top.','open'],['Dollop after baking — never cook it','open'],['Tear and add after baking to keep its fresh aroma.','open'],['Tear and drain before topping.','drain'],['Drizzle after baking for a fresh olive flavour.','open'],['Add after baking — cooking kimchi loses its probiotic character and becomes too sour','open']])assert.equal(prepGroup(note),group,note);
 // Every note of every pizza lands in one of the four.
 for(const p of [...D.PIZZAS,...D.DESSERT_PIZZAS])for(const i of p.ingredients)for(const n of [i.prepNote,...Object.values(i.prepNoteByStyle??{})])if(n?.en)assert.ok(PREP_GROUPS.some(g=>g.id===prepGroup(n.en)));
});

test('B10: a list is "bought" for its own menu, dough and ticks only',()=>{
 const B=require('../app/utils/shoppingBought.ts');
 const sig=B.shoppingSignature({margherita:2,marinara:0},[{name:'Flour',amount:'632 g'}]);
 assert.equal(sig,B.shoppingSignature({margherita:2},[{name:'Farine',amount:'632 g'}]));
 global.window={dispatchEvent(){}};
 localStorage.setItem('bh_shop_ticks_v1','{"a":true}');B.noteBought('bh',true,sig);
 assert.equal(B.isBought('bh',sig),true);
 assert.equal(B.isBought('bh',B.shoppingSignature({margherita:3},[{name:'Flour',amount:'632 g'}])),false);
 localStorage.setItem('bh_shop_ticks_v1','{}');assert.equal(B.isBought('bh',sig),false); // Bake again: a fresh list
 delete global.window;
 const W=require('../app/lib/sandwich.ts'),snap={...W.createSandwichSnapshot('tartine'),shopTicks:{'dough:flour:500':true}};
 assert.equal(W.breadListBought(snap,[{id:'water',grams:350},{id:'flour',grams:500}]),true);
 assert.equal(W.breadListBought(snap,[{id:'flour',grams:500},{id:'salt',grams:10}]),false);
});

test('B11: last time keeps its rating after a reload; American words',()=>{
 assert.match(page,/setPreviousNote\(session\.previousNote \?\? ''\); setPreviousRating\(typeof session\.previousRating === 'number' \? session\.previousRating : null\)/);
 const {usEnglish}=require('../app/utils/units.ts');
 assert.equal(usEnglish('Cool rocket, warm pizza; fold over centre; Subtle colour boost','en',true),'Cool arugula, warm pizza; fold over center; Subtle color boost');
 assert.equal(usEnglish('Cool rocket','en',false),'Cool rocket');
});

test('B12: the strip keeps its words during a short step',()=>{
 const L=require('../app/components/BakeLine.tsx');
 const seg=(key,kind,h0,h1,label)=>({key,kind,place:key,from:h0*H,to:h1*H,label});
 const segs=[seg('pref','room',0,14,'Poolish 14 h'),seg('room','room',14,17,'Bulk 2 h 30'),seg('shaped','room',17,17.25,'Shaped 15 min'),seg('fridge','fridge',17.25,47,'Fridge 29 h 45'),seg('out','out',47,50,'Out 3 h 15'),seg('oven','oven',50,50.1,'Oven')];
 const words=l=>l.filter(x=>x.showLabel||x.short).length;
 for(const width of [300,342]){
  assert.equal(words(L.stripLayout(segs,width,l=>l.length*6.5,2))<2,true); // what p3 saw at 9:45am
  assert.ok(words(L.stripLayoutFor(segs,width,l=>l.length*6.5,2))>=3);
 }
 // Round 114: the strip's middle holds "All steps"; the time left is the step's own (no countdown on the strip).
 assert.doesNotMatch(read('app/components/BakeLine.tsx'),/data-strip-left/);
});

test('B13: a poolish refused for too long says why; the flour estimate is for a direct dough',()=>{
 const D=require('../app/utils/durationEvidence.ts'),F=require('../lib/flourDatabase.ts'),P=require('../app/utils/prefermentLimit.ts');
 assert.equal(P.prefermentLimitLine('poolish','47 h','38 h','en'),'47 h before baking is too long: part of the flour has already fermented in the poolish, so 38 h at most; a longer time in the fridge suits a direct dough.');
 assert.match(P.prefermentLimitLine('biga','47 h','38 h','fr'),/dans la biga, donc 38 h au plus/);
 const lines=F.FLOUR_DB.map(f=>D.durationEstimateLine(f,'en')).filter(Boolean);
 assert.ok(lines.length>0);for(const l of lines)assert.match(l,/in the fridge for a direct dough, from/);
});
