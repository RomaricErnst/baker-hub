// After-work levain loaf (17 Nov 2026 sourdough review: London, 900 g pain au levain,
// 20 % levain, busy weekdays 9:00–17:30 and nights 23:00–7:00, bake Saturday 10:00).
// When every shaping slot after a bulk cold falls in the night, a loaf that proofs
// shaped in the fridge and bakes from it is shaped at the end of bulk instead.
const {test}=require('node:test'),assert=require('node:assert/strict');
const {utils}=require('./load-production.cjs');
const {findAvailabilityConflicts}=require('../app/utils/scheduleAvailability.ts');
const H=3600000;
const bake=new Date(2026,10,21,10,0);
const blocks=[];
for(let d=17;d<=21;d++){
 blocks.push({from:new Date(2026,10,d,23,0),to:new Date(2026,10,d+1,7,0),label:'night'});
 if(d>=18&&d<=20)blocks.push({from:new Date(2026,10,d,9,0),to:new Date(2026,10,d,17,30),label:'work'});
}
const build=(temp,mix,style='pain_levain',levain=true)=>utils.buildSchedule(mix,bake,blocks,temp,45,'no_knead',style,1,1,levain,levain?utils.starterBulkFactor(20,temp):1);

test('evening mix, bulk ends before the night: shape at the end of bulk and cold-proof the loaf overnight',()=>{
 for(const [h,m] of [[17,30],[17,45],[18,0]]){
  const mix=new Date(2026,10,20,h,m);
  const s=build(25,mix);
  const bulkEnd=+s.bulkFermStart+s.bulkFermHours*H;
  assert.ok(bulkEnd<=+new Date(2026,10,20,23,0),'bulk ends before the night');
  assert.equal(s.coldRetard1Start,null,'no bulk cold');
  assert.ok(+s.divideBallTime>=bulkEnd-1 && +s.divideBallTime-bulkEnd<15*60000,'shaped at the end of bulk');
  assert.ok(+s.divideBallTime<+new Date(2026,10,20,23,0),'shaped before the night');
  assert.equal(+s.coldRetard2End,+s.preheatStart,'baked straight from the fridge');
  assert.ok(s.totalColdHours>=10,'overnight cold proof');
  assert.equal(+s.bakeStart,+bake);
  assert.deepEqual(findAvailabilityConflicts(s.availabilityActions,blocks).map(c=>c.action.id),[]);
  assert.equal(utils.hasCoherentScheduleShape(s,mix),true);
 }
});

test('her 19 °C kitchen: a bulk (20 % levain) that would run past 23:00 is not cut at bedtime; at 21 °C it still is',()=>{
 const mix=new Date(2026,10,20,18,0);
 // Without busy times the modelled bulk runs its full length (it would end after 23:00).
 const free=utils.buildSchedule(mix,bake,[],19,45,'no_knead','pain_levain',1,1,true,utils.starterBulkFactor(20,19));
 assert.ok(free.bulkFermHours>6.5,'pain au levain bulk at 19 °C with 20 % levain');
 // Rounds 28 and 61e ended this bulk in the fridge at 23:00 after 73 % of it. Round 113 (owner, 26 Dec 2026: some weekday
 // evenings no longer fit): at 19 °C at least three quarters of the bulk come first, so the night clash is reported and another bake offered.
 for(const ladder of ['hot','all']){
  const s=utils.buildSchedule(mix,bake,blocks,19,45,'no_knead','pain_levain',1,1,true,utils.starterBulkFactor(20,19),undefined,ladder);
  assert.ok(s.bulkFermHours>=free.bulkFermHours-0.25,ladder);
  assert.ok(findAvailabilityConflicts(s.availabilityActions,blocks).length>0,ladder);
  // At 21 °C the bulk retard ends the bulk in the fridge at bedtime, one spell, no clash (as before).
  const warm=utils.buildSchedule(new Date(+mix+60*60000),bake,blocks,21,45,'no_knead','pain_levain',1,1,true,utils.starterBulkFactor(20,21),undefined,ladder);
  assert.equal(+warm.coldRetardStart,+new Date(2026,10,20,23,0),ladder);
  assert.equal(warm.coldRetard2Start,null,ladder+': one fridge spell');
  assert.deepEqual(findAvailabilityConflicts(warm.availabilityActions,blocks).map(c=>c.action.id),[],ladder);
 }
});

test('a free shaping slot after the bulk cold keeps the two fridge spells',()=>{
 const nightsOnly=blocks.filter(b=>b.label==='night');
 const mix=new Date(2026,10,20,12,0);
 const s=utils.buildSchedule(mix,bake,nightsOnly,25,45,'no_knead','pain_levain',1,1,true,utils.starterBulkFactor(20,25));
 assert.ok(s.coldRetard1Start&&s.coldRetard1End,'bulk cold kept');
 assert.ok(+s.divideBallTime<+new Date(2026,10,20,23,0));
 assert.deepEqual(findAvailabilityConflicts(s.availabilityActions,nightsOnly).map(c=>c.action.id),[]);
});

test('pizza dough is not reshaped at the end of bulk',()=>{
 const mix=new Date(2026,10,20,17,30);
 const s=build(25,mix,'neapolitan',false);
 assert.ok(s.coldRetard1Start===null||+s.divideBallTime>+s.coldRetard1Start,'balls are not made at the end of bulk by this rule');
});
