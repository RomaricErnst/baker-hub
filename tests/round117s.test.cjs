// Round 117 (S), 27 Dec 2026: the sourdough bake-day findings of round 116 (W1 to W4, S2). CLAUDE.md, "Round 117".
process.env.TZ='Europe/London';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
require('./load-production.cjs');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const {keyPlanEvents}=require('../app/utils/planCalendar.ts'),R=require('../app/utils/readinessSigns.ts'),D=require('../app/utils/directGuide.ts'),{peakNote}=require('../app/utils/peakTime.ts');
const at=(d,h,m=0)=>new Date(2027,0,d,h,m);

test('W1: a mix under way keeps the plan\'s start; Key times read the whole plan',()=>{
  const actions=[{id:'autolyse',at:at(12,18,45),end:at(12,19,15)},{id:'mix',at:at(12,19,15),end:at(12,19,45)},{id:'fold-1',at:at(12,20,15)}];
  for(const now of [at(12,18,50),at(12,19,20),at(12,19,40)])a.equal(+keyPlanEvents(actions,false,{from:+now}).find(e=>e.key==='mix').at,+at(12,18,45));
  a.equal(keyPlanEvents(actions,false,{from:+at(12,19,46)}).find(e=>e.key==='mix'),undefined,'over: not exported');
  const page=read('app/[locale]/page.tsx'),rows=page.slice(page.indexOf('const recipePlanSteps = '),page.indexOf('function firstStepReason'));
  a.match(rows,/planCalendarEvents\(\+firstRecipeAction-60000\)/);a.doesNotMatch(rows,/Date\.now\(\)/);
});

test('W2: Customize on a made recipe keeps the starter it was planned with; one key for Simple and Custom sourdough',()=>{
  const page=read('app/[locale]/page.tsx');
  a.match(page,/if \(recipeGenerated\) confirmSetting\('starterMature',String\(starterMature\)\);\s*else \{\s*setPlanningMode\('last_fed'\)/);
  a.match(page,/yeastType==='sourdough'\?'levain':prefermentType,yeastType==='sourdough'\?null:prefermentType!=='none'/); // round 120 (A3)
});

test('W3: a feed that peaks on another day says the day',()=>{
  const e={time:at(11,20,45),cardNote:'Peak around 8:00pm',bellPeakTime:at(12,20)};
  a.equal(peakNote(e,false),'Peak around Tue 8:00pm');
  a.equal(peakNote({...e,cardNote:'Pic vers 20h00'},true),'Pic vers mar. 20h00');
  a.equal(peakNote({...e,time:at(12,9)},false),'Peak around 8:00pm');
});

test('W4: a fold ticked off the plan names no time',()=>{
  a.deepEqual(D.foldDoneLabel(false,null),{todo:'Fold done',done:'Folded · Undo'});
  a.deepEqual(D.foldDoneLabel(true,null),{todo:'Rabat fait',done:'Rabat fait · Annuler'});
  a.equal(D.foldDoneLabel(false,'9:15pm').done,'Folded at 9:15pm · Undo');
});

test('S2: with no rise, more warm time when the plan has it; at bedtime two hours on the counter after the fridge',()=>{
  const free=()=>false,sleep=t=>t>+at(12,22,30);
  a.equal(R.slowRiseUntil({at:+at(12,22,30),doneMin:0,busy:sleep}),null,'the fridge step is at bedtime');
  a.equal(R.slowRiseUntil({at:+at(12,21,30),doneMin:0,busy:sleep}),+at(12,22,30));
  a.equal(R.slowRiseUntil({at:+at(12,22,15),doneMin:0,busy:sleep}),null,'under half an hour');
  a.equal(R.slowRiseUntil({at:+at(12,14),doneMin:15,busy:free}),+at(12,16),'two hours at most');
  a.equal(R.slowRiseUntil({at:+at(12,21,30),doneMin:15,busy:free}),+at(12,22,45),'over by 11pm');
  a.equal(R.slowRiseUntil({at:+at(12,14),doneMin:0,endBy:+at(12,14,45),busy:free}),+at(12,14,45));
  a.equal(R.slowRiseLine(false,'fridge',null),'No visible rise yet? Chill it anyway, then leave it out for 2 hours before shaping and bake later.');
  a.equal(R.slowRiseLine(false,'fridge','10:30pm'),'No visible rise yet? Leave it out until 10:30pm, then chill it.');
  a.equal(R.slowRiseLine(true,'shape','22h45'),'Rien n’a gonflé\u00a0? Laissez-la dehors et façonnez à 22h45.');
  a.equal(R.slowRiseLine(false,'shape',null),'','no sourced option for a dough already due in the fridge, shaped');
  for(const step of ['fridge','shape'])for(const c of [null,'22h30'])a.equal((R.slowRiseLine(true,step,c).match(/[.!?](?:\s|$)/g)??[]).length<=2,true);
});
