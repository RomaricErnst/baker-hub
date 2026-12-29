// Round 75 (17–18 Dec 2026): last fixes before an external beta (owner-approved items 1–6 of the outside review).
const {test}=require('node:test'),a=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const resolve=Module._resolveFilename;
Module._resolveFilename=function(r,...x){return resolve.call(this,r.startsWith('@/')?path.join(__dirname,'..',r.slice(2)):r,...x);};
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},fileName:f}).outputText,f);
require.extensions['.ts']=compile;require.extensions['.tsx']=compile;
process.env.TZ='Asia/Singapore';
const utils=require('../app/utils.ts');
const units=require('../app/utils/units.ts');
const keys=require('../app/utils/planKeySteps.ts');
const cal=require('../app/utils/planCalendar.ts');
const conf=require('../app/utils/confidenceAdvice.ts');
const startNow=require('../app/utils/startNow.ts');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const page=read('app/[locale]/page.tsx'),guide=read('app/components/BakeGuide.tsx');
const S=s=>new Date(Date.parse(s+'+08:00'));
const L='app/[locale]';

// The reviewer's bake (round 72's fixture): Contemporary Neapolitan, 10 × 260 g, 18 °C, stand mixer (2 batches),
// mix Wed 30 Dec 4:30pm, bake Thu 31 Dec 7:30pm.
const plan=()=>utils.buildSchedule(S('2026-12-30T16:30'),S('2026-12-31T19:30'),[],18,45,'stand','contemporary',10,2,false,1,undefined,'off'/* round 132: the engine's own two stages */);

test('1: the engine staggers the batches\' folds; Key times and the calendar read its minutes', () => {
  const s=plan();
  const folds=s.availabilityActions.filter(x=>/^fold-/.test(x.id)).sort((x,y)=>+x.at-+y.at);
  a.deepEqual(folds.map(f=>f.id),['fold-1','fold-1-batch-2']);
  const clock=d=>units.formatClock(d,'en');
  a.deepEqual(folds.map(f=>clock(f.at)),['5:08pm','5:21pm']);
  // Key times: the row's name and its span from the engine's own minutes.
  a.equal(keys.batchFoldName(folds,2,false),'Fold both batches');
  a.equal(keys.batchFoldName(folds,2,true),'Rabat par pétrissée');
  a.equal(keys.batchFoldName(folds,3,false),'Fold all 3 batches');
  a.equal(keys.batchFoldName([{id:'fold-1'},{id:'fold-2'},{id:'fold-1-batch-2'},{id:'fold-2-batch-2'}],2,false),'2 folds per batch');
  a.equal(keys.batchFoldName([{id:'fold-1'}],1,false),null);
  a.equal(units.clockRange(folds[0].at,folds[1].at,'en'),'5:08–5:21pm');
  // The calendar: one event at the first batch's fold naming each minute; without a clock (other readers) as before.
  const ev=cal.keyPlanEvents(s.availabilityActions,false,{batches:2,clock}).find(e=>e.key==='folds');
  a.equal(ev.label,'Fold both batches · 5:08pm, 5:21pm');
  a.equal(clock(ev.at),'5:08pm');
  const evFr=cal.keyPlanEvents(s.availabilityActions,true,{batches:2,clock:d=>units.formatClock(d,'fr')}).find(e=>e.key==='folds');
  a.equal(evFr.label,'Rabat par pétrissée · 17h08, 17h21');
  a.equal(cal.keyPlanEvents(s.availabilityActions,false,{}).find(e=>e.key==='folds').label,'Stretch and folds (1 per batch)');
  // The workload line says "per batch".
  a.match(keys.workloadLine({between:[{keys:['folds'],labels:['Stretch and folds (1 per batch)'],at:ev.at}],at:S('2026-12-30T16:30')},{locale:'en',clock})[0],/1 fold per batch/);
  // The page passes every batch's folds unrounded with batches, and the bar, Preparation's header and button keep them.
  a.match(page,/foldTimes=\{recipeFoldTimes\} foldBatches=\{schedule\?\.mixingBatches\?\?1\}/);
  a.match(page,/at:batched\?new Date\(a\.at\):roundToQuarter\(a\.at\)/);
  a.match(page,/clock:d=>formatClock\(d,locale\)/);
  a.match(guide,/exact: batchTimes && nextActionStep\.fold/);
  // Round 81, retired: the section footer of rounds 46–76 (the code this pinned) is gone; Preparation (round 78) and Baking & serving (round 81) are direct guides, their bar is ‹ Previous / Next ›. a.match(guide,/const exactFold = batchTimes && !!target\.fold;/);
  // One batch: Key times unchanged (folds on the quarter hour, ids fold-N only).
  const one=utils.buildSchedule(S('2026-12-30T16:30'),S('2026-12-31T19:30'),[],18,45,'stand','contemporary',4,1,false,1,undefined,'hot');
  a.ok(one.availabilityActions.filter(x=>/^fold-/.test(x.id)).every(f=>/^fold-\d+$/.test(f.id)));
});

test('1: the methodology no longer says every hands-on step is on the quarter hour', () => {
  const sum=read(`${L}/how-it-works/summary.tsx`),det=read(`${L}/how-it-works/HowItWorksDetail.tsx`);
  a.match(sum,/on the quarter hour \(a dough mixed in several batches keeps each batch’s own minute for its mixing and folds\)/);
  a.match(sum,/au quart d’heure \(une pâte pétrie en plusieurs fois garde la minute de chaque pétrissée/);
  a.match(det,/except a dough mixed in several batches: each batch’s mixing and folds keep their own minute/);
  a.doesNotMatch(det,/Times are rounded to the quarter hour\./);
});

test('2: public pages and the app promise the bake time the app asks, never when you eat', () => {
  const EN='Tell Baker Hub when you want to bake. It works backwards through your day and tells you when everything will be ready.';
  const FR='Dites à Baker Hub quand vous voulez enfourner. Il remonte le fil de votre journée et vous dit quand tout sera prêt.';
  const about=read(`${L}/about/content.tsx`),how=read(`${L}/how-it-works/page.tsx`),meta=read('app/lib/siteMeta.ts');
  for(const f of [about,how]){a.ok(f.includes(EN));a.ok(f.includes(FR));}
  a.match(meta,/Tell Baker Hub when you want to bake\. It works backwards through your day and tells you when /);
  a.match(meta,/Dites à Baker Hub quand vous voulez enfourner\. Il remonte le fil de votre journée et vous dit quand /);
  a.match(page,/We plan back from when you want to bake\./);
  // No eat or serve promise anywhere public or on home.
  const files=[...fs.readdirSync(path.join(__dirname,'..',L)).filter(d=>fs.existsSync(path.join(__dirname,'..',L,d,'content.tsx'))).map(d=>read(`${L}/${d}/content.tsx`)),
    ...fs.readdirSync(path.join(__dirname,'..',L)).filter(d=>fs.existsSync(path.join(__dirname,'..',L,d,'page.tsx'))&&!d.startsWith('[')).map(d=>read(`${L}/${d}/page.tsx`)),meta,page];
  for(const f of files)a.doesNotMatch(f,/when you want to eat|quand vous voulez manger|from when you want to eat|heure du repas/);
  // Descriptions stay within 200 characters.
  const {SITE_META}=require('../app/lib/siteMeta.ts');
  for(const loc of Object.keys(SITE_META))for(const p of Object.values(SITE_META[loc]))a.ok(p.description.length<=200,p.description);
});

test('3: every reference is verifiable or named as unconfirmed; Baker Hub’s choices are marked', () => {
  const {REFERENCES,ownChoices}=require(`../${L}/how-it-works/references.tsx`);
  a.ok(REFERENCES.length>=15);
  for(const r of REFERENCES){
    if(r.href){a.match(r.href,/^https:\/\//,r.name);a.ok(r.linkText,r.name);}
    else a.match(r.detail??'',/no public page could be confirmed/,r.name);
    a.equal(r.informs.length,2);
  }
  const byName=n=>REFERENCES.find(r=>r.name.startsWith(n));
  // Papers carry their DOI (checked against the publisher's record when added).
  a.equal(byName('Salvadó').href,'https://doi.org/10.1128/AEM.01861-10');
  a.match(byName('Salvadó').detail,/77\(7\): 2292–2302/);
  a.equal(byName('Rosso').href,'https://doi.org/10.1006/jtbi.1993.1099');
  a.equal(byName('Istudor').href,'https://doi.org/10.1051/e3sconf/202018003012');
  // Books: publisher, year and the pages the docs cite (CLAUDE.md, docs/yeast-model/LITERATURE.md), never invented.
  a.match(byName('Modernist Pizza').detail,/2021\. Kitchen Manual, pp\. 2, 17, 24, 41/);
  a.match(byName('Modernist Bread').detail,/2017\. .*p\. xi, pp\. 18–23/);
  a.match(byName('Jeffrey Hamelman').detail,/p\. 152 \(as quoted on The Fresh Loaf/);
  a.match(read('CLAUDE.md'),/KM pp\. 17, 24, 41/);a.match(read('docs/yeast-model/LITERATURE.md'),/pp\. xi, 18–23/);
  // The choices list and the marks in the text.
  for(const fr of [false,true])a.equal(ownChoices(fr).length,6);
  a.match(ownChoices(false)[1],/1\.5%/);
  const det=read(`${L}/how-it-works/HowItWorksDetail.tsx`);
  a.ok((det.match(/Baker Hub’s choice/g)||[]).length>=5);a.ok((det.match(/choix de Baker Hub/g)||[]).length>=5);
  a.match(read(`${L}/how-it-works/page.tsx`),/<References fr=\{fr\} \/>/);
});

test('4: lower-confidence regimes become advice, with the fit\'s own thresholds', () => {
  // The fit's regime rule (docs/yeast-model/fit3/data3.py): cold if fridge > half the time; hot from 27.5 °C; cool below 18.
  const rule=read('docs/yeast-model/fit3/data3.py');
  a.match(rule,/if cold > 0\.5 \* tot: return 'cold'/);a.match(rule,/if T >= 27\.5: return 'hot'/);a.match(rule,/if T < 18: return 'cool'/);
  a.equal(conf.LONG_FRIDGE_SHARE,0.5);a.equal(conf.COOL_KITCHEN_C,18);a.equal(conf.HOT_KITCHEN_C,28);a.ok(conf.HOT_KITCHEN_C>=27.5&&conf.HOT_KITCHEN_C-1<27.5);
  // The page's sentence names the same regimes.
  a.match(read(`${L}/how-it-works/yeastSourcesSection.tsx`),/Hot kitchens above 28 °C, cool kitchens below 18 °C, the long fridge hold and fridge poolish/);
  const k=i=>conf.confidenceKeys({planH:24,fridgeH:4,sourdough:false,poolishInFridge:false,kitchenC:22,...i});
  a.deepEqual(k({}),[]);
  a.deepEqual(k({kitchenC:31}),['warm']);a.deepEqual(k({kitchenC:28}),['warm']);a.deepEqual(k({kitchenC:27}),[]);
  a.deepEqual(k({kitchenC:17}),['cool']);a.deepEqual(k({kitchenC:18}),[]);
  a.deepEqual(k({fridgeH:12}),[]);a.deepEqual(k({fridgeH:12.5}),['fridge']);
  a.deepEqual(k({kitchenC:31,fridgeH:20,poolishInFridge:true}),['warm','fridge','poolishFridge']);
  a.deepEqual(k({sourdough:true,kitchenC:31,fridgeH:20}),['starter']);
  a.equal(conf.confidenceLine('warm','en'),'Warm kitchen: check the rise a little earlier.');
  a.equal(conf.confidenceLine('warm','fr'),'Cuisine chaude : vérifiez la pousse un peu plus tôt.');
  a.equal(conf.confidenceLine('cool','en'),'Your dough may need longer: check its volume before moving on.');
  a.equal(conf.confidenceLine('fridge','en'),'Fridges vary: the finger test decides, not the clock.'); // round 115 (B1)
  a.equal(conf.confidenceLine('poolishFridge','en'),'Check for bubbles and a surface starting to flatten.');
  a.equal(conf.confidenceLine('starter','en'),'Your starter’s condition comes before the estimated time.');
  // A Simple Classic Neapolitan at 31 °C baked tomorrow evening: its plan holds most of its time in the fridge.
  const s=utils.buildSchedule(S('2026-12-17T20:00'),S('2026-12-18T19:30'),[],31,45,'hand','neapolitan',4,1,false,1,undefined,'all');
  a.deepEqual(conf.confidenceKeys({kitchenC:31,planH:23.5,fridgeH:s.totalColdHours,sourdough:false,poolishInFridge:false}),['warm','fridge']);
  // Placed in "Why this recipe?" and on the rise / take-out steps; the poolish and levain steps keep their own cues.
  a.match(page,/data-why-check=\{line\.key\}/);
  a.match(guide,/\{confNote\('warm'\) \?\? confNote\('cool'\)\}/);a.doesNotMatch(guide,/confNote\('fridge'\)/); // round 115 (B1): the take-out step has its own test
  a.match(guide,/The surface is bubbly and beginning to flatten after rising\./);a.match(guide,/The next time is a guide: check the starter\./);
});

test('5: "Find a bake time starting now" is always offered; with no plan it proposes a date in the bake-time question', () => {
  a.match(page,/:\{label:fr\?'Trouver une cuisson dès maintenant':'Find a bake time starting now',data:'data-start-now-find',onClick:\(\)=>\{close\(\);openProposedBakeTime\(ask\.at\);\}\};/);
  // Round 77 (A): the planner is remounted on the proposal and one line says it.
  a.match(page,/rememberGoodPlan\(\);setSessionRestored\(false\);setEatTime\(new Date\(proposal\.bake\)\);setStarterPlanResetKey\(k=>k\+1\);\n\s*setStartNowProposal\(proposal\.feasible\?proposal\.bake:null\);backToBakeTime\(\);/);
  // The proposal: the earliest day at the requested clock time whose plan is valid (night steps allowed), else tomorrow.
  const at=+S('2026-12-17T23:30'),requestedBake=+S('2026-12-24T19:30');
  const valid=new Set([+S('2026-12-19T19:30')]);
  const check=(mix,bake)=>({valid:valid.has(+bake),actions:[{id:'divide',at:new Date(+bake-5*3600000)}]});
  a.deepEqual(startNow.proposedBakeStartingNow({at,requestedBake,doughMs:27*3600000,prefWindow:null,check}),{bake:+S('2026-12-19T19:30'),feasible:true});
  a.deepEqual(startNow.proposedBakeStartingNow({at,requestedBake,doughMs:27*3600000,prefWindow:null,check:()=>null}),{bake:+S('2026-12-18T19:30'),feasible:false});
  // The established search still applies its night rule (it found nothing for the reviewer's 11:30pm tap).
  const nights=()=>({steps:1,wakeUps:0});
  a.equal(startNow.findBakeStartingNow({at,requestedBake,doughMs:27*3600000,prefWindow:null,check,nights,allowedNights:{steps:0,wakeUps:0}}),null);
});

test('6: How Baker Hub calculates opens on the short version and five folds, nothing lost', () => {
  const p=read(`${L}/how-it-works/page.tsx`);
  const titles=[...p.matchAll(/<Fold heading id="([a-z]+)" title=\{fr \? '([^']+)' : '([^']+)'\}/g)].map(m=>[m[1],m[2],m[3]]);
  a.deepEqual(titles.map(t=>t[2]),['What is calculated','What is estimated','How we check our models','The science and equations','Sources and references']);
  a.deepEqual(titles.map(t=>t[1]),['Ce qui est calculé','Ce qui est estimé','Comment nous vérifions nos modèles','La science et les équations','Sources et références']);
  a.match(p,/'The short version'/);
  // Every section that was on the page still is: the summary's parts, the limits, the science and app folds, the sources.
  for(const part of ['<Calculated fr={fr} />','<UsingFolds locale={locale} />','<Estimated fr={fr} />','<HowItWorksLimits locale={locale} />','<Checked fr={fr} />','<ScienceFolds locale={locale} />','<References fr={fr} />','items={SOURCES[fr ? \'fr\' : \'en\']}'])a.ok(p.includes(part),part);
  const sum=read(`${L}/how-it-works/summary.tsx`);
  for(const h of ['What you give, what you get','What is calculated exactly','What is estimated from models','What decides','Ce que vous donnez, ce que vous obtenez','Ce qui décide'])a.ok(sum.includes(h),h);
  // The folds are native details (in the HTML, open or closed) with their title as the section's h2.
  a.match(read('app/components/site/SiteBits.tsx'),/heading \? <h2 style=\{\{ margin: 0, font: 'inherit', color: 'inherit' \}\}>\{title\}<\/h2>/);
});
