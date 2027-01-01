// Round 64 (owner, 15 Dec 2026): Key times on the Recipe, "Shopping list →", "Make Poolish", no "Use this blend".
const {test}=require('node:test'),a=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,f);
const K=require('../app/utils/planKeySteps.ts');
const {lineRows}=require('../app/utils/bakeLine.ts');
const {formatClock}=require('../app/utils/units.ts');
const {breadSliceMinutes}=require('../app/utils/servingTime.ts');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const page=read('app/[locale]/page.tsx');
process.env.TZ='UTC';
const at=s=>new Date(Date.parse(s+'Z'));
const keysFor=(input,opts)=>K.keyTimeRows(lineRows({actions:[],...input}),opts);
const work=(k,locale)=>K.workloadLine(k,{locale,clock:d=>formatClock(d,locale),enTag:'en-GB'});

test('direct, same day: Start Dough, then "2 folds, then shape · fridge at 9:00pm", take-out, Bake', () => {
  const keys=keysFor({locale:'en',start:at('2026-12-10T18:00'),startKey:'mix',startLabel:'Start Dough',bakeAt:at('2026-12-10T23:30'),editable:['mix'],
    steps:[{key:'folds',at:at('2026-12-10T19:15'),label:'Stretch and folds (2), every 30 min'},{key:'divide',at:at('2026-12-10T20:30'),label:'Divide and shape'},
      {key:'cold-in-2',at:at('2026-12-10T21:00'),label:'Shaped dough into the fridge'},{key:'cold-out-2',at:at('2026-12-10T21:45'),label:'Take the shaped dough out of the fridge'},
      {key:'preheat',at:at('2026-12-10T22:45'),label:'Preheat the oven'}]});
  a.deepEqual(keys.map(k=>k.key),['mix','cold-out-2','bake']);
  a.deepEqual(work(keys[0],'en'),['2 folds, then shape · fridge at 9:00pm','2 folds, then shape · fridge 9:00pm','4 hands-on steps']);
  a.deepEqual(work(keys[0],'fr'),['2 rabats, puis façonnage · au frigo à 21h00','2 rabats, puis façonnage · au frigo 21h00','4 étapes']);
  a.deepEqual(work(keys[1],'en'),['preheat at 10:45pm','preheat 10:45pm','1 hands-on step']);
  a.equal(work(keys[2],'en'),null);
  a.equal(K.planSpansDays(lineRows({actions:[],locale:'en',start:at('2026-12-10T18:00'),steps:[],bakeAt:at('2026-12-10T23:30')})),false);
});

test('poolish over two days: Make Poolish, Start Dough, take-out, Bake; a workload time on another day carries its day', () => {
  const input={locale:'en',start:at('2026-12-10T07:00'),startKey:'preferment',startLabel:'Make Poolish',bakeAt:at('2026-12-11T20:00'),editable:['mix','preferment'],
    steps:[{key:'mix',at:at('2026-12-10T18:00'),label:'Start Dough'},{key:'folds',at:at('2026-12-10T19:15'),label:'Stretch and folds (2), every 30 min'},
      {key:'divide',at:at('2026-12-10T20:30'),label:'Divide and shape'},{key:'cold-in-2',at:at('2026-12-11T00:15'),label:'Shaped dough into the fridge'},
      {key:'cold-out-2',at:at('2026-12-11T17:45'),label:'Take the shaped dough out of the fridge'},{key:'preheat',at:at('2026-12-11T19:15'),label:'Preheat the oven'}]};
  const rows=lineRows({actions:[],...input});
  a.equal(K.planSpansDays(rows),true);
  const keys=K.keyTimeRows(rows,{editable:input.editable});
  a.deepEqual(keys.map(k=>k.key),['preferment','mix','cold-out-2','bake']);
  a.equal(keys[0].between.length,0,'nothing hands-on between Make Poolish and Start Dough');
  a.equal(work(keys[1],'en')[0],'2 folds, then shape · fridge at Fri 12:15am');
  a.equal(work(keys[1],'fr')[0],'2 rabats, puis façonnage · au frigo à ven. 0h15');
});

test('sourdough bread: the starter\'s first step, the pre-mix feed, Start Dough, take-out, Bake; feeds between are in words', () => {
  const keys=keysFor({locale:'en',start:at('2026-12-09T18:00'),startKey:null,startLabel:'Take starter out of the fridge',bakeAt:at('2026-12-11T09:00'),
    steps:[{key:'starter-refresh-1',at:at('2026-12-09T20:00'),label:'Feed the starter'},{key:'starter-fridge_in-1',at:at('2026-12-10T02:00'),label:'Starter into the fridge'},
      {key:'starter-pre_mix-1',at:at('2026-12-10T08:00'),label:'Last feed before mixing'},{key:'mix',at:at('2026-12-10T14:00'),label:'Autolyse, then Start Dough'},
      {key:'folds',at:at('2026-12-10T15:00'),label:'Stretch and folds (4), every 30 min'},{key:'divide',at:at('2026-12-10T19:00'),label:'Shape the loaf'},
      {key:'cold-in-2',at:at('2026-12-10T19:30'),label:'Shaped loaf into the fridge'},{key:'cold-out-2',at:at('2026-12-11T07:30'),label:'Take the shaped loaf out of the fridge'},
      {key:'preheat',at:at('2026-12-11T08:15'),label:'Preheat the oven'}]});
  a.deepEqual(keys.map(k=>k.key),['start','starter-pre_mix-1','mix','cold-out-2','bake']);
  a.equal(work(keys[0],'en')[0],'feed at 8:00pm · starter in the fridge at Thu 2:00am');
  a.equal(work(keys[0],'fr')[0],'rafraîchi à 20h00 · levain au frigo à jeu. 2h00');
  a.equal(work(keys[2],'en')[0],'4 folds, then shape · fridge at 7:30pm');
  // Two trips: a shorter wording keeps the words and the last timed step.
  const two=keysFor({locale:'en',start:at('2026-12-11T11:00'),startKey:'mix',startLabel:'Start Dough',bakeAt:at('2026-12-12T09:00'),
    steps:[{key:'folds',at:at('2026-12-11T12:00'),label:'Stretch and folds (4), every 30 min'},{key:'cold-in',at:at('2026-12-11T14:30'),label:'Dough into the fridge'},
      {key:'cold-out',at:at('2026-12-11T22:00'),label:'Take the dough out of the fridge'},{key:'divide',at:at('2026-12-11T22:15'),label:'Shape the loaf'},
      {key:'cold-in-2',at:at('2026-12-11T22:30'),label:'Shaped loaf into the fridge'},{key:'cold-out-2',at:at('2026-12-12T07:00'),label:'Take the shaped loaf out of the fridge'}]});
  a.deepEqual(work(two[0],'en'),['4 folds · fridge at 2:30pm · out at 10:00pm · shape · fridge at 10:30pm','4 folds · fridge 2:30pm · out 10:00pm · shape · fridge 10:30pm',
    '4 folds, then shape · fridge at 10:30pm','4 folds, then shape · fridge 10:30pm','8 hands-on steps']);
  a.ok(breadSliceMinutes('pain_levain',900)>60,'a loaf has a slicing time');
});

test('the Recipe: Key times, no Bake Line, no row taps, one link to Preparation; Shopping list →; no first step in brackets', () => {
  a.match(page,/\{fr\?'Horaires clés':'Key times'\}/);
  a.doesNotMatch(page,/BakeLineList|data-plan-open|onOpenStep/);
  a.doesNotMatch(page,/'Follow step by step →'/); // round 76: the Recipe's own button goes to Preparation
  a.equal((page.match(/readyAt=\{breadReadyAt\}/g)||[]).length,2);
  a.match(page,/`À trancher vers \$\{shown\}`/); // round 76 (owner): « À trancher vers 12h45 »
  a.doesNotMatch(page,/Courses et prépa|Shopping & prep/);
  a.equal((page.match(/\(fr\?'Liste de courses':'Shopping list'\)\} →/g)||[]).length,2); // round 76: the Recipe goes to Preparation; My choices' forward keeps the Shopping list
  a.match(page,/hasFillings\?\(locale==='fr'\?'Liste de courses →':'Shopping list →'\)/);
  a.doesNotMatch(page,/first step: \$\{stepWhen\}/);
  // Back to Recipe returns to where Preparation was opened (round 76: the Recipe's button).
  a.match(page,/function openPreparationFromRecipe\(\)\{recipeScrollRef\.current=window\.scrollY;/);
  // Round 69 (01, 02): the return may be a number or an anchor (an element found again).
  a.match(read('app/hooks/usePageTop.ts'),/const back=document\.querySelector\('\[data-stale-card\]'\)\?0:takeReturn\?\.\(pageKey\)\?\?0;/);
});

test('"Make Poolish" everywhere; no "Use this blend"', () => {
  const en=require('../messages/en.json');
  a.equal(en.bakeGuide.stepTitles.makePoolish,'Make Poolish');a.equal(en.bakeGuide.stepTitles.makeBiga,'Make Biga');
  a.equal(en.timeline.prefSteps.makePoolish,'Make Poolish');
  a.equal(require('../app/utils/guideTitles.ts').translateGuideTitle('Make Poolish','fr'),'Préparer le poolish');
  a.doesNotMatch(read('app/components/FlourPicker.tsx'),/data-use-blend|Use this blend/);
});

test('owner, 15 Dec: sourdough Key times carry "Starter ready ~4–7pm" / « Levain prêt ~16h–19h » under Start Dough', () => {
  const {readyLabel,readyBand,readyHours}=require('../app/utils/peakTime.ts');
  // The strip's band: around a 5:45pm peak with a 10 h rise, tolerance 1.5 h (+0.5 h rising), rounded inward.
  const hours=readyHours(readyBand(Date.parse('2026-12-10T17:45:00Z'),10));
  a.equal('Starter '+readyLabel(hours,false),'Starter ready ~4–7pm');
  a.equal('Levain '+readyLabel(hours,true),'Levain prêt ~16h–19h');
  a.match(page,/const hours = starterStripModel\(\[\.\.\.guideStarterEvents, \.\.\.again\], startTime\)\?\.hours;/); // round 149: a levain fed twice and planned afresh too
  a.match(page,/if \(yeastType !== 'sourdough' \|\| !startTime \|\| \+startTime <= Date\.now\(\)\) return null;/);
  a.match(page,/:starterReady&&\(r\.keys\.includes\('mix'\)\|\|[^?]*\)\)\?\{node:starterReady,attr:\{'data-starter-ready':''\}\}/) /* round 65: the row's one grey line */;
  a.equal((page.match(/starterReady=\{starterReadyLine\}/g)??[]).length,4 /* round 150: the guide's feed page too */);
});
