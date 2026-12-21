// Round 65 (15 Dec 2026): testers geek-fr, levain-us, party-sg and the external review (items 03–30).
const {test}=require('node:test'),a=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,f);
require.extensions['.tsx']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
process.env.TZ='UTC';
const K=require('../app/utils/planKeySteps.ts');
const {lineRows}=require('../app/utils/bakeLine.ts');
const W=require('../app/utils/busyWords.ts');
const H=require('../app/utils/hydrationWhy.ts');
const HO=require('../app/utils/handsOn.ts');
const G=require('../app/utils/guideTitles.ts');
const P=require('../app/utils/partyPacing.ts');
const SA=require('../app/utils/scheduleAvailability.ts');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const page=read('app/[locale]/page.tsx'),guide=read('app/components/BakeGuide.tsx'),picker=read('app/components/SchedulePicker.tsx');
const at=s=>new Date(Date.parse(s+'Z'));

test('R01: a plan keeps its mix on Key times even when the clock is past it', () => {
  a.match(page,/Round 65 \(R01\)/);
  a.match(page,/if\(!startRowIsMix&&!events\.some\(e=>e\.key==='mix'\)\)\{const mix=planCalendarEvents\(-Infinity\)\.find\(e=>e\.key==='mix'\);if\(mix&&\+mix\.at>\+firstRecipeAction\)events\.push\(mix\);\}/);
});

test('R02: the take-out is a key time with its warm-up on the row; no sentence above Key times', () => {
  a.doesNotMatch(page,/<p data-short-out/);
  a.match(page,/data-take-out-warm/);
  a.match(page,/`\$\{bakerHours\(outH\)\} to warm up before baking`/);
  a.match(page,/`\$\{bakerHours\(outH\)\} pour se réchauffer avant la cuisson`/);
});

test('R06: the autolyse card runs from its shown start to the start of the rise', () => {
  a.match(guide,/duration=\{showAutolyseStart\?autolyseCardHours:displayedMixDuration\}/);
  a.match(guide,/\+displayedMixTime \+ \(displayedMixDuration \?\? 0\) \* 3600000 - \+roundToQuarter\(autolyseCardStart\)/);
});

test('R08: the bread guide titles translate both ways', () => {
  a.equal(G.translateGuideTitle('Shape the loaf','fr'),'Façonner le pain');
  a.equal(G.translateGuideTitle('Façonner le pain','en'),'Shape the loaf');
  a.equal(G.translateGuideTitle('Ma propre étape','en'),'Ma propre étape');
});

test('T1/P2: the Preparation button names the next step while one is ahead', () => {
  a.doesNotMatch(guide,/target\.at - now > PREP_JUMP_AHEAD_MS && !farDay/);
  // Round 81, retired: the section footer of rounds 46–76 (the code this pinned) is gone; Preparation (round 78) and Baking & serving (round 81) are direct guides, their bar is ‹ Previous / Next ›. a.match(guide,/const lead = dueNow \? \(l === 'fr' \? 'Maintenant' : 'Now'\) : target\.at - now > PREP_JUMP_AHEAD_MS \? \(l === 'fr' \? 'Ensuite' : 'Next'\) : \(l === 'fr' \? 'Aller à' : 'Go to'\);/);
});

test('busy rows are key times with the busy time named; the last step before a night is a key time', () => {
  const r=(key,h,o={})=>({key,keys:[key],at:at(`2026-12-18T${String(h).padStart(2,'0')}:00`),labels:[key],bake:key==='bake',own:false,...o});
  const rows=[r('mix',18,{own:true}),r('folds',19),r('cold-in-2',22),r('cold-out-2',23,{}),r('bake',23,{})];
  rows[3].at=at('2026-12-19T17:00');rows[4].at=at('2026-12-19T20:00');
  a.deepEqual(K.keyTimeRows(rows).map(k=>k.key),['mix','cold-out-2','bake']);
  a.deepEqual(K.keyTimeRows(rows,{nightStarts:[+at('2026-12-18T23:00')]}).map(k=>k.key),['mix','cold-in-2','cold-out-2','bake']);
  rows[1].busy=true;
  a.deepEqual(K.keyTimeRows(rows).map(k=>k.key),['mix','folds','cold-out-2','bake']);
  a.equal(W.busyRowTag('Work · Fri, Dec 18',false),'during work');
  a.equal(W.busyRowTag('Friday night',true),'pendant la nuit');
  a.equal(W.busyRowTag('Pizza night · other bake',false),'during Pizza night');
  a.equal(W.busyRowTag('Gym',false),'during “Gym”');
});

test('review 20: "Why this value?" as aligned signed lines with the same numbers', () => {
  const w=H.hydrationWhyRows({style:70,oven:2,kitchen:0,flour:-1.7},70.3,'en');
  a.deepEqual(w.rows,[{label:'Style',value:'70%'},{label:'Your oven',value:'+2 pts'},{label:'Flour type',value:'−1.7 pts'}]);
  a.equal(w.total,'70.3%');a.equal(w.cap,null);
  const c=H.hydrationWhyRows({style:70,oven:4,kitchen:0,flour:0,cap:70},70,'fr');
  a.equal(c.cap,'Au four domestique, au plus 70 %');
});

test('review 04: the hands-on line names the latest evening when there is one', () => {
  const sum={moments:7,minutes:40,first:new Date(2026,11,18,19,0)};
  const now=+new Date(2026,11,16,10,0);
  const en=HO.handsOnLine(sum,{first:sum.first,now,locale:'en',nightFree:true,latestEvening:new Date(2026,11,18,23,0)});
  a.equal(en.variants[0],'Start Fri 7:00pm · 7 hands-on moments, 40 min · Fri until 11pm · none at night');
  a.ok(en.variants.includes('Start Fri 7:00pm · 7 hands-on moments · Fri until 11pm'));
  const fr=HO.handsOnLine(sum,{first:sum.first,now,locale:'fr',nightFree:false,latestEvening:new Date(2026,11,18,23,0)});
  a.equal(fr.variants[0],'Début ven. 19h00 · 7 gestes, 40 min · ven. jusqu’à 23h');
  // Without one, round 63's wordings exactly.
  a.deepEqual(HO.handsOnLine(sum,{first:sum.first,now,locale:'fr',nightFree:false}).variants,['Début ven. 19h00 · 7 gestes, 40 min','Début ven. 19h00 · 7 gestes']);
});

test('P7: the long service tip says the pace once', () => {
  const pz=id=>({id,ovenTemp:'mid',ingredients:[]});
  const p=P.partyPacing([{pizza:pz('a'),qty:10}],'home_oven_standard');
  a.equal(P.longServiceTip(p,false),'About 4 pizzas an hour: share each one as it comes out.');
  a.equal(P.longServiceTip(p,true),'Environ 4 pizzas par heure : partagez chacune à la sortie du four.');
});

test('other-bake busy spans sit on the quarter hour', () => {
  const t=at('2026-12-25T18:43');
  const b=SA.otherBakeBusyBlocks([{id:'mixing',time:+t}],+at('2026-12-26T10:00'),+at('2026-12-26T10:45'),'Loaf · other bake',0);
  a.equal(b[0].from.toISOString(),'2026-12-25T18:30:00.000Z');
  a.equal(+b[0].to%900000,0);
});

test('P1: a pan pizza keeps its asked weight through a reload; the divide step says the rest stays in the bowl', () => {
  a.match(page,/if \(bt !== 'bread' && sk && isPanPizzaStyle\(sk\)\) return \{ min: 150, max: 4000, step: 5 \};/);
  a.match(guide,/pieceWeightG: recipe\?\.totalDough \? pieceWeightG\(recipe\.totalDough, numItems, recipe\.wastePct\) : NaN/);
  const pan=read('app/utils/panPizza.ts');
  a.match(pan,/each; the rest stays in the bowl\)/);a.match(pan,/chacun ; le reste reste dans le bol\)/);
});

test('P3, P6, P9, P11 and the editor bound', () => {
  a.match(picker,/would be now\./);a.match(picker,/data-suggest-pref/);
  a.match(read('app/components/ToppingSelector.tsx'),/`Page \$\{pizzaPage \+ 1\} of \$\{pizzaPageCount\}`/);
  a.match(page,/`Shop by \$\{by\}`/);
  a.match(picker,/pickerOpenedRef\.current = true;/);
  a.match(picker,/is the latest that fits\./);a.match(picker,/est l’heure la plus tardive possible\./);
  a.match(read('app/components/ScheduleKeyTimings.tsx'),/nearest&&nearest\.at!==at&&<button/);
});

test('review items: guard line, bowl on the total, assumptions above Generate, starter split', () => {
  a.match(page,/nothing during your sleep or work/);a.match(page,/rien pendant la nuit ni au travail/);
  const ro=read('app/components/RecipeOutput.tsx');
  // Round 93 (owner's design): the allowance is its own line under the yield ("16 g extra in case dough sticks to the bowl.").
  a.match(ro,/bowlAllowanceLine\(wStr\(bowlG\), locale === 'fr'\)/);a.doesNotMatch(ro,/recipeOutput\.mixingBuffer/);
  // Round 69 (04): the split is the card's destination rows ("In the dough 45 g", "Keep in the jar 39 g").
  a.match(ro,/isFr \? 'Dans la pâte' : 'In the dough'/);
  a.doesNotMatch(page,/data-simple-assumptions/); // round 71: the assumptions line is gone
});

test('owner (15 Dec): a Key times row name has a short wording that fits 320 px', () => {
  a.deepEqual(K.keyRowLabelVariants(['cold-out-2','divide'],['Take the shaped loaf out of the fridge','Shape the loaf'],false).slice(0,2),['Take the shaped loaf out of the fridge · Shape the loaf','Out of the fridge · shape']);
  a.equal(K.keyRowLabelVariants(['cold-out-2','divide'],['Sortir le pâton du réfrigérateur','Façonner le pain'],true)[1],'Sortir du frigo · façonner'); // round 67 (02): verbs
  const mix=K.keyRowLabelVariants(['mix'],['Autolyse puis pétrissage'],true);
  a.ok(mix.includes('Autolyse, pétrir'));
  a.match(page,/data-key-folds className="bh-fold-chevron" aria-expanded=/); // round 67 (09): the chevron drawn by CSS
  a.match(page,/const dayNew=spans&&r\.at\.toDateString\(\)!==prevDay;/);
});

test('owner (15 Dec): water as one total and its one step', () => {
  // Round 88 (owner, 21 Dec) supersedes the step: the Recipe's water row gives the ice split or the temperature only
  // (`waterRowLine`); the ice's handling is Preparation's (`iceMixWords`).
  const WP=require('../app/components/WaterPreparation.tsx');
  const ice=WP.waterRowLine({waterGrams:490,targetTemp:19,kitchenTemp:31,fridgeTemp:6,source:'room',locale:'en',units:'metric'});
  a.match(ice.text,/^\d+ g water \+ \d+ g ice$/);a.equal(ice.ice,true);
  const fr=WP.waterRowLine({waterGrams:490,targetTemp:19,kitchenTemp:31,fridgeTemp:6,source:'room',locale:'fr',units:'metric'});
  a.match(fr.text,/^\d+\s?g d’eau \+ \d+\s?g de glace$/);
  a.deepEqual(WP.waterRowLine({waterGrams:400,targetTemp:22,kitchenTemp:22,fridgeTemp:6,source:'room',locale:'en',units:'metric'}),{text:'At 22°C',ice:false});
});
