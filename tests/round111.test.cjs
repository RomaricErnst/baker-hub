// Round 111 (24 Dec 2026): Home asks about the mix until the baker answers (owner decision), and round 110's leftovers.
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
require('./load-production.cjs');
const G=require('../app/utils/guideProgress.ts');
const P=require('../app/utils/planChanges.ts');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const guide=read('app/components/BakeGuide.tsx'),page=read('app/[locale]/page.tsx'),nav=read('app/components/BakeNavigator.tsx');
const MIN=60000,H=3600000,NOW=new Date(2026,11,19,8,0).getTime();

test('the mix question stays until it is answered: no later step\'s time ends it, any later tick does',()=>{
 const steps=[{step:1,at:NOW,mix:true,action:true,done:false,phase:'preparation'},{step:2,at:NOW+45*MIN,action:false,done:false,phase:'preparation'},
  {step:3,at:NOW+4*H,action:true,done:false,phase:'preparation'},{step:4,at:NOW+20*H,action:true,done:false,phase:'cooking'}];
 assert.equal(G.missedMixStep(steps,NOW+15*MIN),null);              // not late yet: the step's own tick covers it
 // Round 112 (C1): the oven's time (step 4, 20 h) ends it; no earlier step here does.
 assert.equal(G.missedMixStep(steps,NOW+20*H+MIN),null);
 for(const t of [16*MIN,75*MIN,4*H+MIN,20*H-MIN])assert.equal(G.missedMixStep(steps,NOW+t,undefined,[NOW+75*MIN]).step,1);
 for(const answered of [1,2,3,4])assert.equal(G.missedMixStep(steps.map(s=>s.step===answered?{...s,done:true}:s),NOW+5*H),null);
 // The guide's mark is that step, whatever the clock's own mark is (one mark for the bar and the page's Now).
 assert.equal(G.clockMark(steps,NOW+4*H+MIN).step,3);
 // Round 112: through `openMixQuestion` (a poolish never recorded first; closed at the take-out or the oven).
 assert.match(guide,/if \(unmixed && mark\.step !== unmixed\.step\.step\) mark = \{ step: unmixed\.step\.step, kind: 'now', held: true \};/);
 // A ticked fold is an answer too.
 assert.match(guide,/const unmixed = onMixComplete && !folds\.some\(f => doneFolds\.has\(f\.id\)\) \? openMixQuestion\(/);
});

test('"Plan updated" names a mix the baker timed by the time they gave, to the minute',()=>{
 const before={steps:[{key:'mix',label:'Start Dough',at:NOW},{key:'divide',label:'Divide and shape',at:NOW+3*H}],bake:NOW+30*H};
 const start=NOW+55*MIN,end=start+40*MIN; // finished at 9:35
 const after={steps:[{key:'mix',label:'Start Dough',at:start},{key:'divide',label:'Divide and shape',at:NOW+4*H}],bake:NOW+30*H};
 const grid=P.planChanges(before,after,'en').map(c=>c.text);
 assert.equal(grid[0],'Start Dough Sat 9:00am (was 8:00am)'); // without a stated time: the grid, as before
 const stated=P.planChanges(before,{...after,statedMix:{from:start,to:end}},'en').map(c=>c.text);
 assert.equal(stated[0],'Start Dough Sat 9:35am (was 8:00am)');
 assert.equal(stated[1],grid[1]); // every other step keeps the grid
 assert.match(P.planChanges(before,{...after,statedMix:{from:start,to:end}},'fr')[0].text,/9h35 \(au lieu de 8h00\)$/);
 assert.match(page,/rec\?\.stated&&!rec\.started\?\{statedMix:\{from:rec\.actualAt,to:rec\.actualAt\+Math\.round\(\(schedule\.mixingDurationH\?\?0\)\*3600000\)\}\}/);
});

test('a step due now is in the bar on every section; the rest of the balls is a row of "All steps"',()=>{
 assert.match(nav,/const dueElsewhere=!inGuide&&typeof nextStep==='object'&&!!nextStep\?\.due;/);
 assert.match(nav,/const barDetail:ReactNode=stepLabel&&!dueElsewhere\?/);
 assert.match(guide,/rows\.splice\(i \+ 1, 0, \{ n: own\.n, extra: BALLS_REST_ID, at: ballsRest\.at, title: ballsRest\.title, done: false, folds: null, waits: own\.waits \}\);/);
 assert.match(guide,/const isReading = !row\.extra && row\.n === reading, isDue = !row\.extra && row\.n === due && dueNow;/);
});
