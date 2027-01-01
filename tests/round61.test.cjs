// Round 61 (14 Dec 2026): fresh testers after batch 56–60 (Julien FR geek, Dana US levain commuter, Sam AU party host).
// CLAUDE.md, round 61. Phone spec: tests/mobile/round61.spec.cjs.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const resolve=Module._resolveFilename;
Module._resolveFilename=function(r,...x){let n=r.startsWith('@/')?path.join(__dirname,'..',r.slice(2)):r;if(n.endsWith('/auditedPizzaRecipes'))n+='.ts';return resolve.call(this,n,...x)};
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,resolveJsonModule:true}}).outputText,f);
require.extensions['.tsx']=compile;require.extensions['.ts']=compile;
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const M=require('../app/utils/maestroContext.ts');
const U=require('../app/utils/units.ts');
const H=require('../app/utils/hydrationWhy.ts');
const T=require('../app/lib/toppingDatabase.ts');
const W=require('../app/lib/ingredientWeights.ts');
const L=require('../app/utils/bakeLine.ts');
const {stripSegments}=require('../app/components/BakeLine.tsx');
const {orderFlourCatalogue}=require('../app/components/FlourCatalogueBrowser.tsx');
const {askSuggestions}=require('../app/components/BakeGuide.tsx');
const guide=read('app/components/BakeGuide.tsx'),page=read('app/[locale]/page.tsx'),route=read('app/api/bake-coach/route.ts');
const SG=s=>new Date(Date.parse(s+'+08:00'));

test('1: Maestro gets the app\'s hydration range, the baker\'s clock and units, the stages named', () => {
  const d=new Date(2026,11,19,19,15);
  a.equal(M.maestroClock(d,'en'),'7:15pm');
  a.equal(M.maestroClock(d,'fr'),'19h15');
  a.equal(M.maestroWhen(d,'fr'),'Saturday 19 December 2026, 19h15');
  a.match(M.readerLine('en','imperial'),/^READER: English; clock times as 7:00pm \(12-hour\); units imperial \(°F, ounces\)\./);
  a.equal(M.contextUnits(`x\n${M.readerLine('en','imperial')}\ny`),'imperial');
  a.equal(M.contextUnits('no reader line'),undefined);
  // Julien: 72 % Nuvola, contemporary Neapolitan; the app's range is the style's 65–73 %, Nuvola's 62–68 % is an estimate.
  a.match(M.hydrationLine('contemporary',72),/app's classic range for this style is 65–73%; this recipe uses 72%, within it/);
  a.equal(M.catalogueWaterRange('Caputo Nuvola'),null);
  // The stages by name: the bulk before shaping, the shaped dough after it.
  const sched={bulkFermStart:SG('2026-12-19T08:00'),divideBallTime:SG('2026-12-19T13:45'),bakeStart:SG('2026-12-19T18:45'),coldRetardStart:null,coldRetardEnd:null,coldRetard1Start:null,coldRetard1End:null,coldRetard2Start:null,coldRetard2End:null,totalColdHours:0,totalRTHours:10.75};
  a.equal(M.maestroPhases(sched),'from mixing to baking, in this order: bulk rise (before shaping) at room temperature 5 h 45 min, then shaping, then shaped dough at room temperature 5 h, then the bake');
  const balls={...sched,bulkFermStart:SG('2026-12-18T17:30'),divideBallTime:SG('2026-12-18T20:00'),coldRetardStart:SG('2026-12-18T20:30'),coldRetardEnd:SG('2026-12-19T16:00'),bakeStart:SG('2026-12-19T19:00')};
  a.match(M.maestroPhases(balls),/bulk rise \(before shaping\) at room temperature 2 h 30 min, then shaping, then shaped dough at room temperature 30 min, then shaped dough in the fridge 19 h 30 min, then shaped dough at room temperature 3 h, then the bake$/);
  // The finished bake: local clock (no ISO "T" time), the phases saved with it, the range and the reader.
  const ctx=M.journalMaestroContext({styleKey:'newyork',numItems:10,itemWeight:320,kitchenTemp:26,rating:3,
    session:{ovenType:'home_oven_standard',computedRecipe:{flour:1894,water:1194,salt:38,hydration:63,yeastGrams:2,coldH:19.5,rtH:6,phases:'from mixing to baking, in this order: bulk rise (before shaping) at room temperature 2 h 30 min',
      timelineSteps:[{time:+new Date(2026,11,19,18,15),label:'Preheat'},{time:+new Date(2026,11,19,19,0),label:'Bake'}]}}},'en','imperial');
  a.match(ctx,/Preheat Sat 19 Dec 6:15pm; Bake Sat 19 Dec 7:00pm/);
  a.doesNotMatch(ctx,/\d{4}-\d\d-\d\d \d\d:\d\d/);
  a.match(ctx,/PLAN: from mixing to baking, in this order: bulk rise \(before shaping\)/);
  a.match(ctx,/HYDRATION: the app's classic range for this style is 62–67%/);
  a.match(ctx,/READER: English; .*units imperial/);
  // The route: the plan rules, the 12-hour clock, the units read from the context when the body has none.
  a.match(route,/never call the plan itself too long, too short or over-fermented/);
  a.match(route,/\$\{clockPrompt\(locale\)\}\$\{unitsPrompt\(units \?\? contextUnits\(recipeContext\), recipeContext\)\}/); // round 63 (item 4): the context also says grams with °F
  a.match(read('app/components/BakeJournal.tsx'),/journalMaestroContext\(current, locale, units\)\} units=\{units\}/);
  a.match(page,/phases\?\{phases\}:\{\}/);
});

test('3: one topping amount for the style everywhere; the chicken note says the grams the list shows', () => {
  a.equal(T.toppingMultiplier({},'newyork'),T.NY_TOPPING_AREA);
  a.equal(T.toppingMultiplier({qtyMultiplierByStyle:{newyork:1.2}},'newyork'),1.2);
  a.equal(T.toppingMultiplier({},'neapolitan'),1);
  const bake=read('app/components/pizzaParty/BakeTab.tsx');
  a.match(bake,/const m = toppingMultiplier\(ing, styleKey\);/);
  a.match(bake,/const q = ing\.qtyPerPizza \? sheetQty\(ing\) : null;/);a.match(bake,/\{q\.amount\}/); // round 117: one row for both lists
  a.match(W.pizzaShoppingWeightNote('grilled_chicken',162,'g','en'),/for 175 g cooked/); // round 70 (10): rounded up
});

test('4: a rated or ticked bake is over on home; the last step leads to the rating', () => {
  a.match(read('app/lib/localJournal.ts'),/export function journalBakeFinished\(entry: JournalEntry\): boolean \{\n  if \(entry\.session\?\.bakedDone \|\| ratingClosed\(entry\)\) return true;/);
  a.match(page,/\(!!pendingJournal && journalBakeFinished\(pendingJournal\)\)/);
  // Round 94: the single card that said "rated 4/5" is gone; a rated last bake leaves "Bake again" alone on home.
  a.match(read('app/lib/localJournal.ts'),/const rateLast = !!rate && \(!!primary \|\| rate === last\);/); // round 110 (3.1): the most recent unrated finished bake, also with a bake under way
  a.match(guide,/data-guide-rate/);
  a.match(guide,/'Noter cette fournée' : 'Rate this bake'/);
  a.equal((page.match(/onRate=\{\(\)=>setJournalRequest\(v=>v\+1\)\}/g)||[]).length,2);
});

test('5–10: bake day', () => {
  // 5: the open due card's own "Step done" on the bar.
  // Round 81, retired: the section footer of rounds 46–76 (the code this pinned) is gone; Preparation (round 78) and Baking & serving (round 81) are direct guides, their bar is ‹ Previous / Next ›. a.match(guide,/if \(openHereTarget && dueNow\) \{\n\s+return stepDoneButton\(target\.step, title, \{ 'data-prep-next': true \}\);/);
  // 6: the short toppings label, the full one as the name.
  // Round 81, retired: the section footer of rounds 46–76 (the code this pinned) is gone; Preparation (round 78) and Baking & serving (round 81) are direct guides, their bar is ‹ Previous / Next ›. a.match(guide,/oneLineCta\(breadGuide \? \(l === 'fr' \? 'Garnitures' : 'Fillings'\) : \(l === 'fr' \? 'Garnitures' : 'Toppings'\)\)/);
  // 7: a step on a later day is named.
  // Round 81, retired: the section footer of rounds 46–76 (the code this pinned) is gone; Preparation (round 78) and Baking & serving (round 81) are direct guides, their bar is ‹ Previous / Next ›. a.match(guide,/: target\.at - now > PREP_JUMP_AHEAD_MS \? \(l === 'fr' \? 'Ensuite' : 'Next'\)/) /* round 65 (T1): any step more than an hour ahead, any day */;
  // 8: the mix's span; the strip's start at its end.
  a.match(guide,/finishLeadH \? clockRange\(new Date\(doneAt\), new Date\(doneAt \+ Math\.round\(finishLeadH \* 3600000\)\), locale\)/);
  a.match(page,/mixedAt=\{\(\(\)=>\{const rec=/);
  // 9: the strip splits the room spell at the shaping and names the oven.
  const t=s=>SG('2026-12-19T'+s);
  const model=L.buildBakeLine({locale:'en',start:t('08:00'),startKey:'mix',startLabel:'Start Dough',steps:[{key:'divide',at:t('13:45'),label:'Shape'},{key:'preheat',at:t('18:00'),label:'Preheat'}],
    bakeAt:t('18:45'),bakeEnd:t('19:30'),actions:[{id:'mix',at:t('08:00')},{id:'divide',at:t('13:45')}]});
  a.deepEqual(stripSegments(model,'en').map(s=>s.label.replace(/\s/g,' ')),['Bulk 5 h 45','Shaped 5 h','Oven']);
  a.deepEqual(stripSegments(model,'fr').map(s=>s.label.replace(/\s/g,' ')),['Pointage 5 h 45','Apprêt 5 h','Four']);
  // Round 114: "started" is the first step itself: until then the Recipe leads to the pizzas and the list (`planPreviewNow`).
  // 10: a fold is current an hour at most.
  a.match(guide,/export const FOLD_LATE_MS = 60 \* 60000;/);
  a.match(guide,/foldStillDueAt\(f\.at, now, foldActions\.map\(g => g\.at\), steps\.map\(st => st\.at\), FOLD_LATE_MS\)/); // round 113: the shared rule
});

test('11, 12: the party tiles in bake order with the next pizza; editor chips', () => {
  const bake=read('app/components/pizzaParty/BakeTab.tsx');
  a.match(bake,/`Next: \$\{nextToBake\.pizza\.name\.en\} \(\$\{nextToBake\.n\} of \$\{nextToBake\.qty\}\)`/);
  a.match(bake,/\{orderedEntries\.map\(\(\{ pizza, qty \}, index\) => \{/);
  a.doesNotMatch(bake,/pacing\.order\.map\(\(\{ pizza, qty \}\) => <li/);
  const picker=read('app/components/SchedulePicker.tsx');
  a.doesNotMatch(picker,/eatTimeSet&&candidate\.clearedAction&&<small/);
  a.match(read('app/components/ScheduleKeyTimings.tsx'),/const choose=\(range:SlotWindow\)=>onSelect\(at>=range\.from&&at<=range\.to\?at:range\.from\);/);
});

test('13: "Why this value?" in words; the reset names the suggestion', () => {
  a.equal(H.hydrationWhySentence({style:68,oven:3,kitchen:0,flour:0},71,'en'),'This style starts at 68%. Your oven adds 3 points: 71%.');
  a.equal(H.hydrationWhySentence({style:70,oven:4,kitchen:0,flour:0,cap:70},70,'en'),'This style starts at 70%. Your oven would add 4 points, but in a home oven this dough stays at 70% at most.');
  a.equal(H.hydrationWhySentence({style:70,oven:4,kitchen:0,flour:0,cap:70},70,'fr'),'Ce style part de 70\u202f%. Votre four ajouterait 4 points, mais au four domestique cette pâte reste à 70\u202f% au plus.');
  a.equal(H.hydrationWhySentence({style:62,oven:0,kitchen:-2,flour:1},61,'en',true),'This style starts at 62%. Your kitchen takes off 2 points and your flour adds 1 point: 61%.');
  a.match(page,/`Recommended \$\{formatPercent\(recommendedHyd,locale\)\} · `/) /* round 65 (review 21); round 73 (4): \"Recommended 70% · Restore\" */;
  a.doesNotMatch(page,/parts\.join\(' · '\)\} → \{formatPercent\(recommendedHyd,locale\)\}/);
});

test('14: the sheet names the busy time the steps fall in, counts in the singular, floors clash times', () => {
  const t=(d,h,m=0)=>new Date(2026,11,d,h,m);
  const model=L.buildBakeLine({locale:'en',start:t(16,22),startKey:'mix',startLabel:'Start Dough',steps:[{key:'fold-1',at:t(17,9,30),label:'Fold',busy:true},{key:'divide',at:t(17,12),label:'Shape',busy:true}],bakeAt:t(17,19),actions:[]});
  const blocks=[{from:t(16,23),to:t(17,7),label:'Wednesday night'},{from:t(17,9),to:t(17,18,30),label:'Work · Thu'}];
  a.equal(L.busyStepsLine(model,blocks,'en',undefined,3),'3 steps in your weekday daytime');
  a.equal(L.busyStepsLine(model,blocks,'en',undefined,0),'No steps while you sleep or at work');
  const picker=read('app/components/SchedulePicker.tsx');
  a.match(picker,/`\$\{simpleSuggestion\.assistance\} step\$\{simpleSuggestion\.assistance>1\?'s need':' needs'\} someone at home`/);
  a.match(picker,/optionWhen\(new Date\(Math\.floor\(\+conflict\.action\.at\/900000\)\*900000\)\)/);
  a.match(picker,/`At \$\{fmtCardHM\(pendingEatTime,false\)\}, every plan puts a feed in your busy times\.`/);
});

test('15–17: back to Recipe from Your plan; one cup per reader; American words and imperial running text', () => {
  // Round 64: Back to Recipe also returns to the Recipe's scroll position (usePageTop's returnTo).
  a.match(page,/prepFromRecipe\?\{label:fr\?'Retour à la recette':'Back to Recipe',onClick:\(\)=>\{pageScrollRestore\.current=recipeScrollRef\.current;openDestination\('recipe'\);\}\}/);
  a.equal(U.imperialRunningText('the centre reaches 96–98°C'),'the centre reaches 205–208°F');
  a.equal(U.imperialRunningText('about 1 cm deep'),'about ⅜ in deep');
  a.equal(U.imperialRunningText('Bake at 250°C / 482°F'),'Bake at 250°C / 482°F');
  a.equal(U.usEnglish('Courgette, aubergine & chilli — the centre','en',true),'Zucchini, eggplant & chili — the center');
  a.equal(U.usEnglish('Courgette','en',false),'Courgette');
  a.equal(U.usEnglish('courgette','fr',true),'courgette');
  a.match(read('app/utils/kitchenMeasures.ts'),/export function usCups\(units: UnitSystem\): boolean \{ return units === 'imperial' \|\| usReader\(\); \}/);
  a.match(guide,/if \(locale !== 'fr' && units === 'imperial'\) out = imperialRunningText\(out\);\n    out = usEnglish\(out, locale\);/);
});

test('18–20: generic home oven; flours for the reader\'s country; small copy', () => {
  const en=require('../messages/en.json'),fr=require('../messages/fr.json');
  a.equal(en.bakeGuide.preheat.homeStandard.steps[1].bold,'Preheat a baking sheet');
  a.match(en.bakeGuide.preheat.homeStandard.steps[1].note,/A baking sheet works just fine; a stone or steel, if you have one/);
  a.match(fr.bakeGuide.preheat.homeStandard.steps[1].note,/Une plaque convient très bien ; une pierre ou un acier/);
  const f=(id,country)=>({id,country,brand:'B',name:id,type:'00'});
  const cat=[f('fr1','fr'),f('us1','us'),f('it1','it'),f('us2','us'),f('au1','au')];
  a.deepEqual(orderFlourCatalogue(cat,['us2','it1']).map(x=>x.id),['us2','it1','fr1','us1','au1'],'no reader country: as before');
  a.deepEqual(orderFlourCatalogue(cat,['us2','it1'],'us').map(x=>x.id),['us2','it1','us1','fr1','au1']);
  a.deepEqual(orderFlourCatalogue(cat,['us2','it1'],'au').map(x=>x.id),['it1','us2','au1','fr1','us1']);
  a.match(read('app/components/FlourPicker.tsx'),/recommendedFlourName\(styleKey, locale, prefersBroiler\(\)\)/);
  const marg=T.PIZZAS.find(p=>p.id==='margherita');
  a.equal(T.pizzaStory(marg,'en','newyork'),'Tomato, fior di latte, fresh basil');
  a.match(T.pizzaStory(marg,'en','neapolitan'),/Naples' most iconic pizza/);
  // Round 73 (7): the same questions, now tappable (`askSuggestions`).
  a.deepEqual(askSuggestions('after-bake',false,true),['Why is the crumb dense?']);
  a.deepEqual(askSuggestions('after-bake',false,false),['Why did my balls flatten?']);
  a.match(read('app/components/BakeJournal.tsx'),/displayTemp\(entry\.kitchenTemp, units, locale\)/);
  a.match(read('app/components/ToppingSelector.tsx'),/export function toppingBuyName/);
});
