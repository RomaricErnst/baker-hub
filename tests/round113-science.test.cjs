// Round 113, part 3 (owner, 26 Dec 2026: "Yes to all"): (A) in a cool kitchen the bedtime retard no longer sends an
// under-risen levain dough to the fridge; (B) a baguette's divide-and-shape step is 30 minutes where that costs nothing.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {utils}=require('./load-production.cjs');
const S=require('../app/utils/planShapes.ts'),R=require('../app/utils/readinessSigns.ts');
const H=3600000,d=(day,h,m=0)=>new Date(2026,11,day,h,m);
const week=(bed=23)=>{const out=[];for(let day=13;day<=19;day++){out.push({from:d(day,bed),to:d(day+1,7),label:'Sleep night'});if(day>=14&&day<=18)out.push({from:d(day,8,30),to:d(day,18,30),label:'Work · Weekdays'});}return out;};

test('A: the share of the warm bulk before the bedtime retard is half from 21 °C, three quarters at 20 °C and below, a straight line between',()=>{
  for(const T of [21,22,24,28,33])a.equal(S.bulkRetardMinShare(T),0.5,`${T} °C`);
  a.equal(S.bulkRetardMinShare(20.5),0.625);for(const T of [20,19,14])a.equal(S.bulkRetardMinShare(T),0.75);
  // No cliff at 21 °C: a tenth of a degree moves it by 2.5 points.
  let last=S.bulkRetardMinShare(18);
  for(let t=181;t<=220;t++){const s=S.bulkRetardMinShare(t/10);a.ok(s<=last+1e-9&&last-s<=0.0251,`${t/10}`);last=s;}
});

test('A: the bedtime retard of a levain loaf keeps that share, in both modes',()=>{
  let cut=0,warm=0;
  for(const T of [17,18,19,20,21,22,23])for(const pct of [undefined,25,27.5,30])for(const ladder of ['all','hot'])for(let m=0;m<20;m++){
    const mix=new Date(+d(15,15)+m*15*60000),f=utils.starterBulkFactor(pct,T);
    const s=utils.buildSchedule(mix,d(16,20,30),week(),T,45,'hand','pain_levain',1,1,true,f,undefined,ladder);
    if(!s.coldRetardStart||s.coldRetard2Start)continue;
    const full=utils.sourdoughBulkH('pain_levain',T)*f,run=s.bulkFermHours;
    if(run>=full-1e-6)continue;
    if(T>=21)warm++;else cut++;
    a.ok(run>=Math.min(full*S.bulkRetardMinShare(T),full-0.25)-1e-6,`${T} °C ${pct} ${ladder}: ${run} of ${full}`);
  }
  a.ok(warm>0,'at 21 °C and above the retard still acts');a.ok(cut>0,'at 20 °C it acts from three quarters');
});

test('A: persona 2 (19 °C, 27.5 %, bed at 22:30): 3 h 15 of a 5 h 15 bulk is no longer a plan clear of clashes',()=>{
  const f=utils.starterBulkFactor(27.5,19),blocks=week(22.5);
  const s=utils.buildSchedule(d(15,19,5),d(16,20,15),blocks,19,45,'hand','pain_levain',1,1,true,f,undefined,'all');
  a.ok(!(s.coldRetardStart&&+s.coldRetardStart===+d(15,22,30)),'not in the fridge at 22:30');
  a.ok(s.bulkFermHours>=utils.sourdoughBulkH('pain_levain',19)*f-0.25);
  a.ok(s.availabilityConflicts.length>0,'the sheet says so and offers another bake');
});

test('A: the rise check names a shaping time the plan holds, or says nothing',()=>{
  const free=()=>false,at=(o)=>R.laterShapingAt({divisionMin:15,busy:free,...o});
  // Out at 1:00pm for a 6:00pm bake: two hours on the counter, shaped at 3:00pm.
  a.equal(at({takeOut:+d(16,13),endBy:+d(16,17)}),+d(16,15));
  // The final proof keeps its hour: out 1:00pm, bake 4:00pm, shaped by 2:45pm.
  a.equal(at({takeOut:+d(16,13),endBy:+d(16,15)}),+d(16,14,45));
  // Persona 2: out after work at 6:30pm for an 8:15pm bake: no line (an hour out would move the bake).
  a.equal(at({takeOut:+d(16,18,30),endBy:+d(16,19,15)}),null);
  // Never in a busy time.
  const busy=(from,to)=>from<+d(16,16)&&to>+d(16,14,30);
  a.equal(R.laterShapingAt({takeOut:+d(16,13),endBy:+d(16,19),divisionMin:15,busy}),+d(16,14,15));
  a.equal(R.bulkRiseCheckLine(false,'3:00pm'),'Not risen by about half? Leave it out and shape at 3:00pm.');
  a.equal(R.bulkRiseCheckLine(true,'15h00'),'La pâte n’a pas gonflé de moitié\u00a0? Laissez-la dehors et façonnez à 15h00.');
});

test('B: baguettes alone have a 30-minute divide-and-shape step',()=>{
  a.equal(utils.divisionMinutesFor(2,'baguette'),30);a.equal(utils.divisionMinutesFor(6,'baguette'),34);
  for(const s of ['neapolitan','pain_campagne','pain_levain','focaccia','ciabatta','fougasse','brioche',undefined])a.equal(utils.divisionMinutesFor(4,s),15,String(s));
  a.equal(utils.divisionMinutesFor(6),19);
  const free=utils.buildSchedule(d(15,12),d(16,12),[],20,45,'hand','baguette',4,1);
  a.equal(free.divisionMinutes,30);a.equal(+free.coldRetard2Start-+free.divideBallTime,30*60000);
  const act=free.availabilityActions.find(x=>x.id==='divide');a.equal(+act.end-+act.at,30*60000);
  a.equal((+free.bakeStart-+free.finalProofStart)/H,2,'the apprêt is unchanged');
});

test('B: most baguette plans take the 30 minutes; the ones it would cost something keep a whole 15-minute plan',()=>{
  // What each kept plan would have gained (a clash, a night step, a fridge trip) is proved by the round's sweep against main.
  let long=0,kept=0;
  for(const T of [18,20,24,28,31])for(const w of [8,12,18,24,31,36])for(const bh of [11.5,19])for(const ladder of ['all','hot'])for(const blocks of [[],week()]){
    const bake=new Date(+d(16,0)+bh*H),s=utils.buildSchedule(new Date(+bake-w*H),bake,blocks,T,45,'hand','baguette',4,1,false,1,undefined,ladder);
    a.ok([15,30].includes(s.divisionMinutes));if(s.divisionMinutes===30)long++;else kept++;
    if(s.coldRetard2Start)a.equal(+s.coldRetard2Start-+s.divideBallTime,s.divisionMinutes*60000);
  }
  a.ok(long>kept*5,`${long} at 30, ${kept} at 15`);a.ok(kept>0,'the owner’s condition acts');


});

test('B: the guide’s rest matches the step, and the timeline draws the plan’s own minutes',()=>{
  const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
  a.match(read('app/components/BakeGuide.tsx'),/divideMin >= 30 \? \{ \.\.\.step, bold: l === 'fr' \? 'Couvrez et laissez reposer 15\\u00a0min/);
  a.match(read('app/components/Timeline.tsx'),/const divideMin {2}= schedule\.divisionMinutes \?\?/);
});

test('A: with no bake from the requested time on, later days are tried with the levers before the odd hours (cool kitchens only)',()=>{
  const src=fs.readFileSync(path.join(__dirname,'..','app/components/SchedulePicker.tsx'),'utf8');
  a.match(src,/kitchenTemp<BULK_RETARD_COOL_C&&pass==='rest'&&!laterDaysTried&&!found\.length/);
  a.match(src,/if\(laterDayLever\)return \[laterDayLever\];/);
});
