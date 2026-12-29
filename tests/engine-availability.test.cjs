const {test}=require('node:test');
const assert=require('node:assert/strict');
const {utils}=require('./load-production.cjs');
const {isTimeBlocked, actionConflicts, findAvailabilityConflicts}=require('../app/utils/scheduleAvailability.ts');
const date=s=>new Date(`2026-09-${s}Z`);
const block=(from,to)=>({from:date(from),to:date(to),label:'Busy'});
const input=(blocks=[],mixerType='hand')=>({startTime:date('27T16:00'),eatTime:date('28T18:00'),availabilityBlocks:blocks,kitchenTemp:22,preheatMin:60,mixerType,styleKey:'newyork'/* round 132: Neapolitan follows the busy times alone (round132.test) */,now:date('26T12:00')});
const nea=(...a)=>({...input(...a),styleKey:'neapolitan'});
const build=i=>utils.buildSchedule(i.startTime,i.eatTime,i.availabilityBlocks,i.kitchenTemp,i.preheatMin,i.mixerType,i.styleKey);

test('availability has half-open points/spans and ignores completed history',()=>{
 const blocks=[block('27T16:00','27T17:00')];
 assert.equal(isTimeBlocked(date('27T16:00'),blocks),true);
 assert.equal(isTimeBlocked(date('27T17:00'),blocks),false);
 assert.equal(actionConflicts({id:'work',at:date('27T15:50'),end:date('27T16:00')},blocks),false);
 assert.equal(actionConflicts({id:'work',at:date('27T15:50'),end:date('27T16:01')},blocks),true);
 assert.equal(findAvailabilityConflicts([{id:'work',at:date('27T15:50'),end:date('27T16:01')}],blocks,+date('27T16:01')).length,0);
});

test('known mixing spans catch interruptions but passive autolyse stays free',()=>{
 const passive=build(nea([block('27T16:05','27T16:30')]));
 assert.equal(passive.availabilityConflicts.length,0);
 const final=build(nea([block('27T16:35','27T16:38')]));
 assert.ok(final.availabilityConflicts.some(c=>c.action.id==='mix-finish'));
 const machine=build(nea([block('27T16:05','27T16:10')],'stand'));
 assert.ok(machine.availabilityConflicts.some(c=>c.action.id==='mix'));
 const plain=build(nea());
 assert.equal(plain.mixingDurationH,40/60);
 assert.deepEqual(plain.availabilityActions.filter(a=>a.id.startsWith('mix')).map(a=>[a.at.toISOString(),a.end.toISOString()]),[
 ['2026-09-27T16:00:00.000Z','2026-09-27T16:02:00.000Z'],
 ['2026-09-27T16:32:00.000Z','2026-09-27T16:40:00.000Z'],
 ]);
 const noKnead=build(nea([block('27T16:00','27T16:05')],'no_knead'));
 assert.ok(noKnead.availabilityConflicts.some(c=>c.action.id==='mix'&&!c.action.end));
});

test('split cold keeps both phases, scans shaping span, and only repairs affected exit',()=>{
 const plain=build(input());
 const passive=build(input([block('27T23:00','28T07:00')]));
 assert.equal(+plain.coldRetard2End,+passive.coldRetard2End);
 assert.equal(passive.availabilityConflicts.length,0);
 const shapeStart=plain.divideBallTime;
 const interrupted=build(input([{label:'Brief',from:new Date(+shapeStart+5*60000),to:new Date(+shapeStart+10*60000)}]));
 assert.ok(+interrupted.divideBallTime<+shapeStart);
 // Moving shaping earlier can remove a sub-hour cold leg. Its duration
 // becomes warm exposure while the overall fermentation window is preserved.
 assert.ok(plain.totalColdHours-interrupted.totalColdHours>=0 && plain.totalColdHours-interrupted.totalColdHours<1);
 assert.equal(interrupted.totalColdHours+interrupted.totalRTHours,plain.totalColdHours+plain.totalRTHours);
 assert.equal(interrupted.availabilityConflicts.length,0);
 const exit=plain.coldRetard2End;
 const repaired=build(input([{label:'Brief',from:new Date(+exit-5*60000),to:new Date(+exit+30*60000)}]));
 assert.equal(+repaired.bakeStart,+plain.bakeStart);
 assert.ok(repaired.coldRetard1Start&&repaired.coldRetard2Start);
 assert.ok(+repaired.coldRetard2End>+exit);
 assert.equal(repaired.availabilityConflicts.length,0);
 // Round 59: Neapolitan balls keep at least their minimum time out of the fridge (to the bake), not 1 h of proof before the preheat.
 assert.ok(+repaired.bakeStart-+repaired.coldRetard2End>=utils.ballTimeOut('newyork',22).minH*3600000);
});

test('impossible same-bake cold exit stays a conflict; explicit repair is rebuilt and verified',()=>{
 const i=input([block('28T09:00','28T18:00')]);
 const unresolved=build(i);
 assert.ok(unresolved.availabilityConflicts.some(c=>c.action.id==='cold-out-2'));
 assert.equal(+unresolved.bakeStart,+i.eatTime);
 const repair=utils.findScheduleRepair(i);
 assert.ok(repair);
 assert.equal(repair.kind,'bake');
 assert.ok(+repair.eatTime>+i.eatTime);
 assert.equal(repair.schedule.availabilityConflicts.length,0);
 assert.ok(repair.schedule.coldRetard1Start&&repair.schedule.coldRetard2Start);
 assert.equal(+repair.schedule.bakeStart,+repair.eatTime);
});

test('repair checks every candidate against method constraints and declines all-busy plans',()=>{
 const i=input([block('27T16:05','27T16:10')],'stand');
 let inspected=0;
 const repair=utils.findScheduleRepair({...i,acceptCandidate:c=>{inspected++;return +c.startTime>=+i.startTime+30*60000;}});
 assert.ok(inspected>1);
 assert.ok(repair&&+repair.startTime>=+i.startTime+30*60000);
 assert.equal(repair.schedule.availabilityConflicts.length,0);
 assert.equal(+repair.eatTime,+i.eatTime);
 assert.equal(utils.findScheduleRepair({...i,acceptCandidate:()=>false}),null);
 assert.equal(utils.findScheduleRepair(input([block('26T00:00','31T23:59')])),null);
 assert.equal(utils.findScheduleRepair({...i,now:date('28T00:00')}),null);
});

test('overlapping periods and rounded timestamps never make a repair falsely clear',()=>{
 const i=input([block('28T13:40','28T14:07'),block('28T14:00','28T14:31')]);
 const s=build(i);
 assert.equal(s.availabilityConflicts.length,0);
 // Round 59: the balls come out their time out before the bake (2 h 15 at 22 °C; was 14:45, 3 h 15 with a 1 h preheat).
 assert.equal(s.coldRetard2End.toISOString(),'2026-09-28T15:45:00.000Z');
 assert.equal(findAvailabilityConflicts(s.availabilityActions,i.availabilityBlocks).length,0);
});

test('blocked late shaping moves earlier without sacrificing the second cold',()=>{
 const i=input([block('27T22:00','28T12:30')]);
 const s=build(i);
 assert.equal(s.availabilityConflicts.length,0);
 assert.ok(+s.coldRetard2Start<+date('27T22:00'));
 assert.ok(+s.divideBallTime>=+s.coldRetard1Start);
 assert.ok(+s.coldRetard2End-+s.coldRetard2Start>=2*3600000);
 assert.ok(+s.bakeStart-+s.coldRetard2End>=utils.ballTimeOut('newyork',22).minH*3600000); // round 59: the balls' minimum time out
 assert.equal(+s.bakeStart,+i.eatTime);
 const impossible=build(input([block('27T18:00','28T15:00')]));
 assert.ok(impossible.coldRetard1Start&&impossible.coldRetard2Start);
 assert.ok(impossible.availabilityConflicts.some(c=>c.action.id==='divide'));
});

// Round 21 (owner rule E1): shaping is long and must END by the busy time's start; the fridge return is quick and may
// sit exactly on it. Main shaped at 18:30 (the 22:30 return counted as inside); now shaping 22:15–22:30, balls in at 22:30.
test('fridge return at a blocked boundary: shaping ends by the busy start, the return may sit on it',()=>{
 const i=input([block('27T22:30','27T22:45')]);
 const s=build(i);
 assert.equal(s.availabilityConflicts.length,0);
 assert.ok(+s.coldRetard2Start<=+date('27T22:30'));
 assert.equal(+s.divideBallTime+s.divisionMinutes*60000,+date('27T22:30'));
 assert.equal(+s.coldRetard2Start-+s.divideBallTime,s.divisionMinutes*60000);
 assert.equal(findAvailabilityConflicts(s.availabilityActions,i.availabilityBlocks).length,0);
});

test('an ongoing active span checks only its remaining work and clear plans need no repair',()=>{
 const action={id:'mix',at:date('27T16:00'),end:date('27T16:10')};
 assert.equal(findAvailabilityConflicts([action],[block('27T16:01','27T16:04')],+date('27T16:05')).length,0);
 assert.equal(findAvailabilityConflicts([action],[block('27T16:06','27T16:08')],+date('27T16:05')).length,1);
 assert.equal(utils.findScheduleRepair(input()),null);
 assert.equal(utils.findScheduleRepair(input([block('27T16:02','27T16:32')])),null);
 const i=input([block('28T09:00','28T18:00')]);
 const repair=utils.findScheduleRepair({...i,allowStartShift:false,acceptCandidate:c=>+c.eatTime>=+date('28T21:00')});
 assert.ok(repair&&repair.kind==='bake');
 assert.equal(+repair.startTime,+i.startTime);
 assert.ok(+repair.eatTime>=+date('28T21:00'));
});

test('the same validator accepts shaped dough storage without a bulk fridge stage and accepts a one-hour stage',()=>{
 const base=input();
 const regular=build(base);
 const at=regular.divideBallTime;
 const moved=build(input([{label:'Brief',from:new Date(+at+5*60000),to:new Date(+at+10*60000)}]));
 assert.equal(moved.coldRetard1Start,null);
 assert.ok(moved.coldRetard2Start);
 assert.ok(utils.hasCoherentScheduleShape(moved,base.startTime));
 const start=new Date('2030-04-02T10:00Z'),bake=new Date(+start+6.75*3600000);
 const short=utils.buildSchedule(start,bake,[],32,45,'hand','neapolitan',4);
 // Round 8 (hot kitchen, one fridge spell): the balls are shaped after the warm bulk and take the whole
 // cold (3 h) instead of a 2 h bulk spell and a 1 h shaped one; still a shaped stage without a bulk stage.
 assert.equal(short.coldRetard1Start,null);
 // Round 59: out 1 h 30 before the bake at 32 °C (was 2 h 15), so the balls' spell is 3 h 45 (was 3 h).
 assert.equal(+short.coldRetard2End-+short.coldRetard2Start,3.75*3600000);
 assert.ok(utils.hasCoherentScheduleShape(short,start));
 assert.equal(utils.hasCoherentScheduleShape({...short,coldRetard2End:new Date(+short.coldRetard2Start+15*60000)},start),false);
});
