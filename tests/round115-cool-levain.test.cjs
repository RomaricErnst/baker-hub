// Round 115 (owner, 26 Dec 2026): "use the longer rise whenever the baker's time allows it; for tight weekday plans keep
// today's timing with one honest line". Both cool-kitchen rules are preferences: no baker loses a plan.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {utils}=require('./load-production.cjs');
const S=require('../app/utils/planShapes.ts'),R=require('../app/utils/readinessSigns.ts');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const d=(day,h,m=0)=>new Date(2026,11,day,Math.floor(h),m+(h%1)*60);
const week=(bed=23,wake=7)=>{const out=[];for(let day=13;day<=19;day++){out.push({from:d(day,bed),to:d(day+1,wake),label:'Sleep night'});if(day>=14&&day<=18)out.push({from:d(day,8,30),to:d(day,18,30),label:'Work · Weekdays'});}return out;};
const bulk=T=>utils.sourdoughBulkH('pain_levain',T)*utils.coolBulkStretch(T);

test('the longer bulk: today\'s from 24 °C, 7 h at 20 °C, one smooth curve, held below 18 °C',()=>{
  for(const T of [24,25,28,32])a.equal(utils.coolBulkStretch(T),1,`${T}`);
  a.ok(Math.abs(bulk(20)-7)<1e-9);a.ok(bulk(24)>=4&&bulk(24)<=4.5,'The Perfect Loaf at 24 °C');
  a.equal(utils.coolBulkStretch(16),utils.coolBulkStretch(18));
  let last=bulk(15);
  for(let t=151;t<=260;t++){const h=bulk(t/10);a.ok(h<last&&last-h<0.12,`${t/10}: ${last} → ${h}`);last=h;}
});

test('the engine cuts a bulk at bedtime as before (half); the cooler share is only preferred',()=>{
  a.equal(S.BULK_RETARD_MIN_SHARE,0.5);
  for(const T of [21,24])a.equal(S.bulkRetardMinShare(T),0.5);a.equal(S.bulkRetardMinShare(20.5),0.625);for(const T of [20,16])a.equal(S.bulkRetardMinShare(T),0.75);
  // Persona 2 (19 °C, 27.5 %, bed at 22:30): today's plan stands, clear of clashes.
  const f=utils.starterBulkFactor(27.5,19),s=utils.buildSchedule(d(15,19,5),d(16,20,15),week(22.5,6.5),19,45,'hand','pain_levain',1,1,true,f,undefined,'all');
  a.equal(+s.coldRetardStart,+d(15,22,30));a.deepEqual(s.availabilityConflicts,[]);
  a.doesNotMatch(read('app/utils.ts').replace(/^(import|export) .*$/gm,''),/bulkRetardMinShare\(/,'no plan reads the preference');
});

test('the picker: today\'s plan first, then the longer bulk, then three quarters, each only when nothing is worse',()=>{
  const p=read('app/components/SchedulePicker.tsx'),i=p.indexOf('function* coolBulkPreferenceG('),body=p.slice(i,p.indexOf('/** Round 66 (T2, one jar): a plan whose levain',i));
  a.match(body,/measure\(c\)\.every\(\(n,i\)=>n<=was\[i\]\)/);
  a.ok(body.indexOf('attempt(long,')<body.indexOf('attempt(base,share)'),'the longer bulk before the share');
  a.match(body,/recommendedNextFeedRatio\?\?mainRatio\)===mainRatio/);
  a.match(p,/else if\(!longNow&&foundValid&&checked\?\.valid&&!jarTaken/);
  a.match(p,/onLongBulkChange\?\.\(longNow\);/);
});

test('one bulk everywhere: the page multiplies the one factor, saves it, and a moved bake keeps it',()=>{
  const g=read('app/[locale]/page.tsx');
  a.match(g,/const levainBulkFactor = longBulk && yeastType === 'sourdough' \? plainLevainFactor \* coolBulkStretch\(kitchenTemp\) : plainLevainFactor;/);
  a.match(g,/setLongBulk\(session\.longBulk===true\)/);a.match(g,/\.\.\.\(longBulk \? \{longBulk\} : \{\}\)/);
  a.match(g,/remaining\?\.base\?!!remaining\.base\.long:longBulk/);
  a.match(read('app/lib/session.ts'),/longBulk\?: boolean;/);
});

test('the one line, on a plan that kept the shorter rise',()=>{
  a.equal(R.coolKitchenLine(false,false),'Your kitchen is cool: a longer rise gives a lighter loaf.');
  a.equal(R.coolKitchenLine(false,true),'Cuisine fraîche\u00a0: une pousse plus longue donne un pain plus léger.');
  a.equal(R.coolKitchenLine(true,false),'Your kitchen is cool: a longer rise gives a lighter dough.');
  a.equal(R.coolKitchenLine(true,true),'Cuisine fraîche\u00a0: une pousse plus longue donne une pâte plus légère.');
  a.match(read('app/[locale]/page.tsx'),/kitchenTemp < COOL_BULK_FROM_C - 2 && !longBulk && schedule \? coolKitchenLine/);
  // "Not risen by about half?" is Preparation's; this line is the Recipe's: never both on a page.
  a.doesNotMatch(read('app/components/BakeGuide.tsx'),/coolKitchenLine/);a.doesNotMatch(read('app/components/RecipeOutput.tsx'),/bulkRiseCheckLine/);
});

test('the preference costs a warm kitchen nothing, and its own loop yields (the page keeps answering)',()=>{
  const p=read('app/components/SchedulePicker.tsx'),i=p.indexOf('function* coolBulkPreferenceG('),body=p.slice(i,p.indexOf('/** Round 66 (T2, one jar): a plan whose levain',i));
  // The first statement leaves before any work from COOL_BULK_FROM_C up (28 °C and above included).
  const first=body.slice(body.indexOf('{\n')+2).split('\n')[0];
  a.match(first,/^\s*if\(.*!\(kitchenTemp<COOL_BULK_FROM_C\).*\)return null;$/);
  a.match(body,/const doughFits=function\*[\s\S]*?for\(let at=[\s\S]*?\n        yield;/);
  a.match(body,/if\(!\(yield\* doughFits\(factor,floor\)\)\)return null;/);
  a.match(p,/kitchenTemp<BULK_RETARD_COOL_C&&pass==='rest'&&!laterDaysTried/,'later days with the levers: cool kitchens only');
});
