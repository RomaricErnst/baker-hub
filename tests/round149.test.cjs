// Round 149 (1 Jan 2027), four changes the owner approved that day: a sourdough mixed late keeps most of its first rise; a
// starter fed twice goes in by the peak its step shows; a take-out still to come moves with the bake; the nearest earlier bake.
process.env.TZ='Asia/Bangkok';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {utils:u}=require('./load-production.cjs');
const R=require('../app/utils/remainingPlan.ts');
const H=3600000,D=(d,h)=>new Date(2027,0,d,Math.floor(h),(h%1)*60);
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const rye=(mix,bake)=>u.buildSchedule(new Date(+mix),new Date(+bake),[],20,45,'hand','pain_seigle',1,1,true,1,undefined,'all');

test('a rye mixed 75 minutes late moves its bake instead of losing its first rise (Erik)',()=>{
  const mix=D(15,17),bake=D(15,20.75),plan=rye(mix,bake);
  a.ok(rye(+mix+1.25*H,bake).bulkFermHours<plan.bulkFermHours/4,'what the old rule kept');
  const at=+mix+1.25*H,check=(m,b)=>{const p=rye(m,b);return {ok:R.firstRiseKept(plan,p),actions:p.availabilityActions};};
  const answer=R.remainingPlan({step:'mix',at,planned:{mix:+mix,bake:+bake},doughMs:bake-mix,prefWindow:null,check,nights:()=>({steps:0,wakeUps:0}),allowedNights:{steps:0,wakeUps:0}});
  a.equal(answer.sameBake,false);a.ok(answer.bake-bake<=1.25*H,'never later than the delay');
  a.ok(rye(at,answer.bake).bulkFermHours>=plan.bulkFermHours*R.LATE_BULK_SHARE-1/60);
  const soon=R.remainingPlan({step:'mix',at:+mix+.25*H,planned:{mix:+mix,bake:+bake},doughMs:bake-mix,prefWindow:null,check,nights:()=>({steps:0,wakeUps:0}),allowedNights:{steps:0,wakeUps:0}});
  a.equal(soon.sameBake,true,'a quarter of an hour late: nothing moves');
});
test('the share is three quarters, half where the rise goes on in the fridge; no reference, no rule',()=>{
  a.equal(R.firstRiseKept({bulkFermHours:4},{bulkFermHours:3}),true);a.equal(R.firstRiseKept({bulkFermHours:4},{bulkFermHours:2.9}),false);
  a.equal(R.firstRiseKept({bulkFermHours:4},{bulkFermHours:2,coldRetard1Start:D(1,1)}),true);a.equal(R.firstRiseKept({bulkFermHours:4},{bulkFermHours:1.9,coldRetard1Start:D(1,1)}),false);
  a.equal(R.firstRiseKept(null,{bulkFermHours:0}),true);
});
test('a take-out still to come moves with the bake, to the nearest free quarter hour',()=>{
  const exit=+D(7,18),bake=by=>+D(7,20)+by,free=()=>false;
  a.equal(R.exitMove({exit,by:1.25*H,bake:bake(1.25*H),now:+D(7,12),busy:free}),1.25*H);
  a.equal(R.exitMove({exit,by:1.25*H,bake:bake(1.25*H),now:+D(7,12),busy:t=>t>=+D(7,19)}),.75*H);
  a.equal(R.exitMove({exit,by:1.25*H,bake:bake(1.25*H),now:+D(7,12),busy:()=>true}),0);
  a.equal(R.exitMove({exit,by:-.5*H,bake:bake(-.5*H),now:+D(7,17.75),busy:free}),0,'never in the past');
});
test('Claire: focaccia 20:00 moved to 21:15 comes out at 19:15, with the rise it was weighed for, and moved back is the same plan',()=>{
  const work=[{from:D(7,9),to:D(7,18),label:'Work · Thu'},{from:D(6,23),to:D(7,7),label:'Sleep night'}],mix=D(6,20),bake=D(7,20);
  const plan=(b,shape)=>u.buildSchedule(mix,b,work,20,30,'hand','focaccia',2,1,false,1,shape,'all');
  const was=plan(bake),held=out=>plan(D(7,21.25),{rtScale:1,held:{bake:+bake,...(out?{out}:{})}});
  const exit=p=>p.availabilityActions.filter(x=>x.id.startsWith('cold-out')).pop().at;
  a.equal(+exit(was),+D(7,18));a.equal(+exit(held(0)),+D(7,18));
  const now=held(1.25*H);
  a.equal(+exit(now),+D(7,19.25));a.equal(+now.divideBallTime,+D(7,19.25));a.ok(Math.abs(now.finalProofHours-was.finalProofHours)<1e-9);
  a.ok(Math.abs(now.totalColdHours-was.totalColdHours-1.25)<1e-9);a.ok(u.hasCoherentScheduleShape(now,mix));a.equal(now.availabilityConflicts.length,0);
  a.deepEqual(plan(bake,{rtScale:1,held:{bake:+bake}}).availabilityActions,was.availabilityActions);
});
test('the planner reads the peak shown for a second feed, and only for one',()=>{
  const picker=read('app/components/SchedulePicker.tsx'),page=read('app/[locale]/page.tsx');
  a.match(picker,/if \(secondFeedPeakAt === undefined \|\|/);a.equal((picker.match(/\* lastRiseFactor\(\)/g)||[]).length,4);
  a.match(page,/again&&actualAt!==undefined\?events\.find/);
});
test('the earlier bake: same day, nearer than the later one, a pizza never in the morning, no new night step',()=>{
  const picker=read('app/components/SchedulePicker.tsx');
  a.match(picker,/meal\.setHours\(bakeType==='pizza'\?11:0,0,0,0\)/);a.match(picker,/newNightHandsOn\(steps,at\)\.length/);
});
