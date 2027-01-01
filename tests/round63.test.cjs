// Round 63 (14 Dec 2026): the third-party audit and the "Blueprint" ideas the owner took, each as one line or a
// replacement (CLAUDE.md, round 63). Phone spec: tests/mobile/round63.spec.cjs.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const resolve=Module._resolveFilename;
Module._resolveFilename=function(r,...x){let n=r.startsWith('@/')?path.join(__dirname,'..',r.slice(2)):r;if(n.endsWith('/auditedPizzaRecipes'))n+='.ts';return resolve.call(this,n,...x)};
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,resolveJsonModule:true}}).outputText,f);
require.extensions['.tsx']=compile;require.extensions['.ts']=compile;
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const U=require('../app/utils/units.ts');
const H=require('../app/utils/handsOn.ts');
const S=require('../app/utils/setupCopy.ts');
const B=require('../app/utils/bakeAgain.ts');
const P=require('../app/utils/panPizza.ts');
const PP=require('../app/utils/partyPacing.ts');
const ST=require('../app/utils/servingTime.ts');
const MB=require('../app/utils/mixingBatches.ts');
const RS=require('../app/utils/recipeStages.ts');
const E=require('../app/utils.ts');
const page=read('app/[locale]/page.tsx');

test('1 · hands-on line: read from the plan, one sentence, nothing while the search runs',()=>{
  const bake=new Date(2026,11,19,19,0),start=new Date(+bake-24*3600e3);
  const plan=E.buildSchedule(start,bake,[],22,45,'hand','neapolitan',4,1,undefined,1,undefined,'all');
  const sum=H.handsOnSummary(plan.availabilityActions.map(x=>({id:x.id,at:x.at,end:x.end})));
  // mix · finish · fold · fold · shape with the balls into the fridge · take-out · preheat; the bake is not counted.
  a.equal(sum.moments,7);
  a.equal(sum.minutes%5,0);a.ok(sum.minutes>=30&&sum.minutes<=50,String(sum.minutes));
  a.equal(+sum.first,+plan.availabilityActions[0].at);
  const now=+new Date(2026,11,17,10,0);
  const en=H.handsOnLine(sum,{first:sum.first,now,locale:'en',nightFree:true});
  a.equal(en.start,'Start Fri 7:00pm');a.equal(en.moments,'7 hands-on moments');a.equal(en.minutes,`${sum.minutes} min`);a.equal(en.night,'none at night');
  const fr=H.handsOnLine(sum,{first:sum.first,now,locale:'fr',nightFree:false});
  a.equal(fr.start,'Début ven. 19h00');a.equal(fr.moments,'7 gestes');a.equal(fr.night,null);
  // One line at every width: the fullest wording first; the minutes give way, then "hands-on" (English).
  a.deepEqual(en.variants,[`Start Fri 7:00pm · 7 hands-on moments, ${sum.minutes} min · none at night`,'Start Fri 7:00pm · 7 hands-on moments · none at night','Start Fri 7:00pm · 7 moments · none at night']);
  a.deepEqual(fr.variants,[`Début ven. 19h00 · 7 gestes, ${sum.minutes} min`,'Début ven. 19h00 · 7 gestes']);
  a.equal(H.handsOnLine(sum,{first:sum.first,now,locale:'en',nightFree:true,showStart:false}).start,null); // the "starts soon" line already says it
  a.equal(H.handsOnLine(sum,{first:sum.first,now:+new Date(2026,11,18,9,0),locale:'en',nightFree:true}).start,'Start Fri 7:00pm'); // round 71: today has its day too
  // Steps close together are one moment; a quick step has a rough length, a long one its own.
  const t=h=>new Date(2026,0,1,h,0);
  a.deepEqual(H.handsOnSummary([{id:'divide',at:t(9),end:new Date(+t(9)+15*60000)},{id:'cold-in-2',at:new Date(+t(9)+15*60000)},{id:'bake',at:t(20)}]).moments,1);
  // The page shows it only for a settled plan: valid, no clash waiting, no search or replan running.
  a.match(page,/const handsOnPreview = \(\(\)=>\{\s*if\(!collectingBakeTime\|\|!eatTime\|\|!schedule\|\|isUnleavened\|\|!scheduleCandidateValid\|\|simpleDecisionPending\|\|planSearching\|\|planReplanPending/);
  a.match(page,/nightHandsOn\(steps as Parameters<typeof nightHandsOn>\[0\],blocks\)\.length===0/);
});

// Round 71 (owner, 17 Dec): the assumptions line is gone (what the baker did not choose is assumed silently) and
// Customize is one quiet row under Generate (tests/round71.test.cjs).
test('2 · (round 71) no assumptions line, Customize a quiet row',()=>{
  a.doesNotMatch(page,/data-simple-assumptions|simpleAssumptions/);
  // Round 93 (owner's design): Customize is a quiet cream row, not a link; still never a second primary.
  a.match(page,/data-customize-link className="bh-customize-row"/);
});

test('3 · Bake again that learns: last rating and note, one sourced change, never silent',()=>{
  a.equal(B.bakeOutcome('Crumb was dense, under-proofed I think'),'under');
  a.equal(B.bakeOutcome('Pas assez levé, mie serrée'),'under');
  a.equal(B.bakeOutcome('Over-proofed: it collapsed when I scored it'),'over');
  a.equal(B.bakeOutcome('Trop levé, le pain est retombé'),'over');
  a.equal(B.bakeOutcome('Dough too sticky to shape'),'sticky');
  a.equal(B.bakeOutcome('Pâte trop collante au façonnage'),'sticky');
  a.equal(B.bakeOutcome('Great crust, more salt next time'),null);
  a.equal(B.bakeOutcome(''),null);
  const o={fr:false,kitchenTemp:24,hydration:70,hydrationMin:65,temp:c=>`${c}°C`,pct:v=>`${v}%`};
  a.deepEqual(B.bakeAgainOffer('under',o),{outcome:'under',kitchenTemp:22,apply:'Apply: let it rise more (plan for 22°C)'});
  a.deepEqual(B.bakeAgainOffer('over',o),{outcome:'over',kitchenTemp:26,apply:'Apply: let it rise less (plan for 26°C)'});
  a.deepEqual(B.bakeAgainOffer('sticky',o),{outcome:'sticky',hydration:67,apply:'Apply: less water, 67% instead of 70%'});
  a.equal(B.bakeAgainOffer('sticky',{...o,hydration:65}),null); // already at the bottom of the style's range
  a.equal(B.bakeAgainOffer('sticky',{...o,hydration:66}).hydration,65);
  a.equal(B.bakeAgainOffer(null,o),null);
  a.equal(B.bakeAgainOffer('under',{...o,fr:true,temp:c=>`${c} °C`}).apply,'Appliquer : laisser lever davantage (plan pour 22 °C)');
  a.deepEqual(B.lastTimeParts(3,'too sticky',false),{lead:'Last time: ',text:'3/5 · too sticky'});
  a.deepEqual(B.lastTimeParts(null,'too sticky',true),{lead:'La dernière fois : ',text:'too sticky'});
  a.equal(B.lastTimeParts(null,'',false),null);
  a.equal(B.repeatExactly(false),'Repeat exactly');a.equal(B.repeatExactly(true),'Refaire à l’identique');
  // Repeat exactly is the pressed choice until Apply is tapped; Apply stores what it replaced, Repeat restores it.
  a.match(page,/data-rebake-repeat aria-pressed=\{!applied\}/);
  a.match(page,/setRebakeApplied\(\{kitchenTemp\}\);setKitchenTemp\(offer\.kitchenTemp\)/);
  a.match(page,/if\(rebakeApplied\?\.kitchenTemp!==undefined\)setKitchenTemp\(rebakeApplied\.kitchenTemp\)/);
  // The sources are written with the rule.
  const src=read('app/utils/bakeAgain.ts');
  for(const name of ['The Perfect Loaf','King Arthur','Hamelman'])a.ok(src.includes(name),name);
});

test('4 · units: weights apart from temperatures; no °C left in an imperial note; one levain water',()=>{
  U.setGramsShown(false);
  a.equal(U.displayWeight(280,'imperial'),'9.9 oz');a.equal(U.weightUnits('imperial'),'imperial');
  U.setGramsShown(true);
  a.equal(U.displayWeight(280,'imperial'),'280 g');a.equal(U.weightUnits('imperial'),'metric');a.equal(U.readerUnits('imperial'),'imperial-g');
  a.equal(U.displaySaltWeight(19,'imperial'),'19 g');
  a.equal(U.displayTemp(24,'imperial'),'75°F'); // temperatures stay the setting's
  a.equal(U.weightUnits('metric'),'metric');a.equal(U.readerUnits('metric'),'metric');
  U.setGramsShown(false);
  a.equal(U.unitText('Good for home oven baking below 280°C.','imperial'),'Good for home oven baking below 535°F.');
  a.equal(U.unitText('Good for home oven baking below 280°C.','metric'),'Good for home oven baking below 280°C.');
  a.equal(U.unitText('every opening loses 20–30°C','imperial'),'every opening loses 36–54°F'); // a difference, not a reading
  a.equal(U.unitText('in a cool spot (16–18 °C) until Start Dough','imperial'),'in a cool spot (61–64°F) until Start Dough');
  a.equal(U.imperialRunningText('the centre reaches 96–98°C'),'the centre reaches 205–208°F'); // round 61 unchanged
  const out=read('app/components/RecipeOutput.tsx');
  a.match(out,/inOz \? \(fr \? 'Afficher en grammes' : 'Show grams'\) : \(fr \? 'Afficher en onces' : 'Show ounces'\)/);
  a.doesNotMatch(out,/Show grams and °C/);
  a.match(read('app/components/Header.tsx'),/<option value="imperial-g">\{locale === 'fr' \? 'Grammes et °F · g, °F' : 'Grams and °F · g, °F'\}<\/option>/);
  // The quantity field's link names the unit the field opens in.
  a.match(read('app/components/PrototypeQuantityPicker.tsx'),/ounces \? \(fr \? 'Indiquer le poids en onces' : 'Enter the weight in ounces'\)/);
  // 383 g beside 382 g: the mix step's water is the Recipe's final-dough water for an odd levain weight.
  const recipe={flour:600,water:420,salt:13,oil:0,sugar:0,totalDough:1033,sourdough:{starterGramsMid:165,starterGramsMax:175}};
  const batch=MB.mixingBatchPlan(recipe,'hand');
  const finalWater=RS.recipeStages(recipe,1).find(s=>s.key==='final').rows.find(r=>r.kind==='water').grams;
  a.equal(batch.portion.water,finalWater);a.equal(finalWater,338);
});

test('5 · tray size by area: the style\'s reference, full precision, own weight kept',()=>{
  a.equal(P.trayDoughG('roman',[30,40]),700);
  a.equal(P.trayDoughG('roman',[25,30]),437.5);
  a.equal(P.trayDoughG('pan',[25,35]),600);
  a.ok(Math.abs(P.trayDoughG('pan',[20,20])-600*400/875)<1e-9);
  a.equal(P.trayDoughG('neapolitan',[30,40]),null);
  a.deepEqual([...P.traySizeInUse('roman',437.5,[25,30])],[25,30]);
  a.deepEqual([...P.traySizeInUse('roman',700,null)],[30,40]); // the reference tray at the reference weight
  a.equal(P.traySizeInUse('roman',650,[25,30]),null); // the baker's own weight
  // 200 g of dough a person (owner, 15 Dec 2026; sources in panPizza.ts): the 700 g reference tray feeds about 4.
  a.equal(P.TRAY_DOUGH_PER_PERSON_G,200);a.equal(P.traysForFour(700),1);a.equal(P.traysForFour(437.5),2);a.equal(P.traysForFour(600),1);a.equal(P.traysForFour(1400),1);
  a.equal(P.traySizeText([25,30],'metric'),'25 × 30 cm');
  a.equal(P.traySizeText([25.4,30.48],'imperial'),'10 × 12 in');
  const w=P.trayWords('roman',false),wf=P.trayWords('pan',true);
  a.equal(w.count,'Number of trays');a.equal(w.people(2),'about 2 for 4 people');a.equal(w.size('cm'),'Tray, inside (cm)');a.equal(w.ownWeight,'Set weight'); // round 67 (11): short, no spill at 320 px
  a.equal(wf.count,'Nombre de moules');a.equal(wf.size('cm'),'Moule, intérieur (cm)');
  // The guide names the tray the baker gave.
  const g=P.panPizzaGuide({styleKey:'roman',pieceWeightG:444,count:1,units:'metric',trayCm:[25,30]});
  a.ok(g.shaping.en.some(s=>s.note.includes('25 × 30 cm')));
  const g0=P.panPizzaGuide({styleKey:'roman',pieceWeightG:710,count:1,units:'metric'});
  a.ok(g0.shaping.en.some(s=>s.note.includes('about 30 × 40 cm')));
});

test('6 · party: when the last pizza comes out',()=>{
  const entries=[{pizza:{id:'m',ovenTemp:'high',ingredients:[]},qty:8}];
  const p=PP.partyPacing(entries,'pizza_oven',new Set(),8);
  const bake=new Date(2026,11,19,20,54);
  a.equal(+PP.lastPizzaOut(p,bake,+bake-3600e3),+new Date(2026,11,19,21,25)); // 8 × 4 min after 8:54pm (round 133: the stretch and launch counted)
  a.equal(+PP.lastPizzaOut(p,bake,+new Date(2026,11,19,21,0),5),+new Date(2026,11,19,21,10)); // 3 left, from now
  a.equal(PP.lastOutLine(p,'9:10pm',false),'8 pizzas, last one out about 9:10pm');
  a.equal(PP.lastOutLine(p,'21h10',true),'8 pizzas, la dernière sort vers 21h10');
  a.match(read('app/components/pizzaParty/BakeTab.tsx'),/data-party-last-out/);
});

test('7 · small: no-knead names its folds, alike names told apart, the ice counts as water',()=>{
  const D=require('../app/data.ts');
  a.match(D.MIXER_TYPES.no_knead.desc,/folds/);a.match(D.MIXER_TYPES.no_knead.descFr,/rabats/);
  const J=require('../app/components/BakeJournal.tsx');
  const entry=(id,day,name='')=>({id,bakeName:name,bakeType:'pizza',styleKey:'neapolitan',numItems:4,itemWeight:260,eatTime:+new Date(2026,11,day,19,0),session:{}});
  const x=entry('a',19),y=entry('b',20),z=entry('c',21,'Lucie’s birthday');
  a.deepEqual(J.journalListTitle(x,[x,y,z],'en'),{title:'4 Neapolitan pizzas · Sat 19 Dec',named:true});
  a.deepEqual(J.journalListTitle(x,[x,y,z],'fr'),{title:'4 pizzas napolitaines · sam. 19 déc.',named:true});
  a.deepEqual(J.journalListTitle(x,[x,z],'en'),{title:'Classic Neapolitan',named:false}); // no other bake shares the name (round 68: the style names it)
  a.deepEqual(J.journalListTitle(z,[x,y,z],'en'),{title:'Lucie’s birthday',named:false}); // the baker's own name stays
  const water=read('app/components/WaterPreparation.tsx');
  a.match(water,/the ice is part of the recipe’s water/);a.match(water,/la glace fait partie de l’eau de la recette/);
  a.doesNotMatch(water,/then use this water in the dough/);
});

test('8 · bread: into the oven, and when it can be sliced',()=>{
  a.equal(ST.breadSliceMinutes('pita',90),null); // served warm
  const m=ST.breadSliceMinutes('pain_campagne',900);
  a.equal(m,50+60); // round 112 (A2): the bake, then the low end of the cooling (1 h, The Perfect Loaf), not its long end
  a.equal(ST.breadSliceMinutes('pain_seigle',900)>=1440,true); // rye waits until the next day
  // Round 112 (A1): the line says in the oven, out, and from when it can be cut (round112.test has every kind).
  a.equal(ST.breadLine('11:00am','11:50am','warm','12:50pm',false)[0].join(' · '),'In the oven 11:00am · out 11:50am · warm slices from 12:50pm');
  a.equal(ST.breadLine('11h00','11h50','warm','12h50',true)[0].join(' · '),'Au four à 11h00 · sortie à 11h50 · tranches tièdes dès 12h50');
  a.match(page,/data-bread-ready/);
});

test('9 · starter check: three plain choices on the last feed, never ticked for the baker',()=>{
  const guide=read('app/components/BakeGuide.tsx');
  a.ok(guide.includes("data-starter-check-ready aria-pressed={answer === 'ready'} style={chip(answer === 'ready')} onClick={() => setAnswer('ready')}>{fr ? 'Prêt' : 'Ready'}</button>")); // round 110: one state for the three answers
  // Round 110 (2.4): both answer in place (they opened the bake-time page: "No complete plan found" for an unchanged
  // plan); the way to the plan is one link under "Already falling".
  a.ok(guide.includes("data-starter-check-rising aria-pressed={answer === 'rising'} style={chip(answer === 'rising')} onClick={() => { setAnswer('rising'); onRising?.(); }}>{fr ? 'Monte encore' : 'Still rising'}</button>"));
  a.ok(guide.includes("data-starter-check-falling aria-pressed={answer === 'falling'} style={chip(answer === 'falling')} onClick={() => setAnswer('falling')}>{fr ? 'Plat ou retombé' : 'Flat or falling'}</button>"));
  a.ok(guide.includes("data-starter-fed-again onClick={onFedAgain}"));
  // Ready only says to go on: no tick, no record.
  a.ok(!/StarterCheck[\s\S]{0,1400}(toggleStep|recordMixAt|markStepDone)/.test(guide.slice(guide.indexOf('export function StarterCheck'),guide.indexOf('function useWeightText'))));
  a.match(guide,/event\.kind === 'pre_mix' && \+event\.time <= Date\.now\(\) - 2 \* 3600000 .*&& !mixingMade && Date\.now\(\) < \+bgMixStart/);
  a.match(page,/onStarterCheck=\{fedAgain\}/);
});

test('10 · scope: a one-off choice is not the next bake\'s silent default',()=>{
  // Round 133 (owner, 30 Dec 2026): an oven the baker sets is remembered; before, Simple's choice was for this bake only.
  a.match(page,/setOvenType\(key\); setSimpleOvenChanged\(true\); confirmSetting\('oven', key\); setSimpleOvenChoiceOpen\(false\);/);
  // Last time's oven, mixer, yeast and flour are Custom's preselection only (tagged, still to check); the per-family flour is not read.
  a.match(page,/const keptFlour: FlourBlend \| null = null;/);
  a.match(page,/rememberLastEquipment\(\{bakeType,oven:confirmed\('oven',ovenType\)\?ovenType:null/);
  // A dated busy time joins another bake only when it overlaps that bake's own window.
  const av=read('app/utils/scheduleAvailability.ts');
  a.match(av,/if \(c\.repeat === 'once'\) \{[\s\S]{0,260}\+from <= \+target && \+to > start\) out\.push/);
});
