// Round 120, 27 Dec 2026: three faults of the starter pages. CLAUDE.md, "Round 120".
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
require('./load-production.cjs');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const E=require('../app/utils/bakeExecution.ts');
const page=read('app/[locale]/page.tsx');

test('A1: a feed done at another time keeps the plan it moved, through a save, and Undo gives it back',()=>{
  const before=Object.fromEntries(E.FEED_PLAN_FIELDS.map(k=>[k,1]));
  const record={kind:'pre_mix',plannedAt:1,actualAt:2,recordedAt:3,ratio:4,stated:true,before};
  a.deepEqual(E.normalizeStarterFeedRecords(JSON.parse(JSON.stringify([record]))),[record]);
  for(const k of ['startTime','starterEvents','lastFedTime','simpleStarterAnswer','protocolStale','executionClash'])a.ok(E.FEED_PLAN_FIELDS.includes(k),k);
  // Every field is one the session saves.
  const payload=page.slice(page.indexOf('function buildSessionPayload'),page.indexOf('useEffect(() => { latestSessionPayloadRef.current'));
  for(const k of E.FEED_PLAN_FIELDS)a.match(payload,new RegExp(`\\b${k}\\b`),k);
  a.match(page,/latest=!mixExecution&&!records\.some\(record=>record\.recordedAt>timed\.recordedAt\)/,'a later fact is never rolled back');
});

test('A3: the recipe key of a sourdough does not hold the share its own making fills in',()=>{
  a.match(page,/yeastType==='sourdough'\?null:prefermentType!=='none'\?\(prefermentFlourPct\?\?prefPctDefault\):prefermentFlourPct/);
});

// ── Part B: a loaf in a cool kitchen rises through the night with less levain ──
const {utils}=require('./load-production.cjs');
const S=require('../app/utils/readinessSigns.ts');
const picker=read('app/components/SchedulePicker.tsx');
const d=(day,h,m=0)=>new Date(2026,11,day,h,m);
const week=()=>{const out=[];for(let day=14;day<=18;day++){out.push({from:d(day,22,30),to:d(day+1,6,30),label:'Sleep night'},{from:d(day,8,30),to:d(day,18,30),label:'Work · Weekday daytimes'});}return out;};
const factor=(pct,T)=>utils.starterBulkFactor(pct,T)*utils.coolBulkStretch(T);

test('B: less levain, up to 21 °C only, each below the kitchen\'s own amount',()=>{
  for(const T of [21.5,22,24,30])a.deepEqual(utils.overnightStarterPcts(T),[]);
  for(const T of [14,17,19,21]){const p=utils.overnightStarterPcts(T);a.ok(p.length&&p.every((x,i)=>x<utils.referenceStarterPct(T)&&(!i||x<p[i-1])),`${T}`);}
});

test('B: the app\'s own hours sit inside the published ones',()=>{
  const h=(pct,T)=>utils.sourdoughBulkH('pain_levain',T)*factor(pct,T);
  a.ok(h(10,18)>12.5&&h(10,18)<16,`King Arthur, about 9 % at 18 °C, 15–16 h: ${h(10,18)}`);
  a.ok(h(10,21)>8&&h(10,21)<12,`The Pantry Mama, 10 % at 21 °C, overnight: ${h(10,21)}`);
});

test('B: the weekday loaf at 19 and 17 °C: whole rise overnight, shaped before work, no step in the night',()=>{
  for(const ladder of ['all','hot'])for(const [T,pct] of [[19,15],[17,20]]){
    const s=utils.buildSchedule(d(15,19,30),d(16,20,15),week(),T,45,'hand','pain_levain',1,1,true,factor(pct,T),undefined,ladder);
    a.deepEqual(s.availabilityConflicts,[],`${T} ${ladder}`);
    a.equal(+s.divideBallTime,+d(16,6,30),`${T} ${ladder} ${s.divideBallTime}`);
    a.ok(s.bulkFermHours>=10,`${s.bulkFermHours}`);a.ok(s.totalColdHours>=8&&s.totalColdHours<=utils.OVERNIGHT_SHAPED_COLD_MAX_H);
    a.equal(utils.fridgeSpellCount(s),1);
  }
});

test('B: only where the plan cuts its own rise short or none fits; the baker\'s own % and warmer kitchens never',()=>{
  const i=picker.indexOf('function* coolBulkPreferenceG('),body=picker.slice(i,picker.indexOf('/** Round 66 (T2, one jar): a plan whose levain',i));
  a.match(body,/if\(mayRaise&&bakeType==='bread'&&planningMode==='last_fed'&&\(!found\|\|warmBulkShare\(found\.validation\.schedule!,mainFactor\)<wholeRise\(mainFactor\)\)\)/);
  a.ok(body.indexOf('attempt(long,')<body.indexOf('overnightStarterPcts(')&&body.indexOf('overnightStarterPcts(')<body.indexOf('attempt(base,share)'));
  a.match(picker,/if\(!foundValid&&[^\n]*===nextFeedRatio\|\|[^\n]*&&canRaiseStarterPct&&!holdStarterPct&&/);
  a.match(page,/starterPctOverride === undefined\b[^;]*autoStarterPct < referenceStarterPct\(kitchenTemp\)/);
});

test('B: one line on the Recipe says why',()=>{
  a.equal(S.overnightRiseLine(false),'Rises overnight on the counter, with less starter.');
  a.equal(S.overnightRiseLine(true),'Pousse toute la nuit hors du frigo, avec moins de levain.');
  a.match(read('app/utils/recipeWhy.ts'),/'Lowered to rise overnight'/);
  a.equal((read('app/components/RecipeOutput.tsx').match(/data-overnight-rise/g)||[]).length,1);
});
