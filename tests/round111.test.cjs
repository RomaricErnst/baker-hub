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
 assert.match(guide,/if \(unmixed && !unmixed\.aside && mark\.step !== unmixed\.step\.step\) mark = \{ step: unmixed\.step\.step, kind: 'now', held: true \};/);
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
 assert.equal(stated[0],'Dough mixed Sat 9:35am'); // round 121: a finish is called one
 assert.equal(stated[1],grid[1]); // every other step keeps the grid
 assert.match(P.planChanges(before,{...after,statedMix:{from:start,to:end}},'fr')[0].text,/^Pâte pétrie .*9h35$/);
 assert.match(page,/rec\?\.stated&&!rec\.started\?\{statedMix:\{from:rec\.actualAt,to:rec\.actualAt\+Math\.round\(\(schedule\.mixingDurationH\?\?0\)\*3600000\)\}\}/);
});

test('a step due now is in the bar on every section; the rest of the balls is a row of "All steps"',()=>{
 // Round 114: the bar's one button reads the section and one line: a due step on every section, else the next one (`barLine`).
 assert.match(page,/if\(\(guideClock\.kind==='now'\|\|guideClock\.at<=now\)&&!barWait\)return dueLine\(guideClock\.title\);/);
 // (as above)
 // Round 113 (A4): the rest of the balls is a step of its own (page, tick, key time), so no extra row is spliced in.
 assert.match(guide,/\{ballsRest && <StepCard .*? title=\{ballsRest\.title\}/);assert.doesNotMatch(guide,/extra: BALLS_REST_ID/);
 assert.match(guide,/const isReading = row\.n === reading, isDue = row\.n === due && dueNow;/);
});

// 25 Dec 2026 (WebKit CI, 390 px, French): "Napolitaine classique · prévu jeu. 20h00" crashed Home. The line measures itself
// after every render; the tail read 118 px beside a shortened name and 119 px beside a whole one (WebKit rounds an inline
// box outward), so a name between the two rooms never settled and React stopped the page.
test('a line that measures itself after every render settles, whatever the browser rounds',()=>{
 const {shrinkRoom}=require('../app/utils/shrinkRoom.ts');
 const LEFT=32;
 const settle=(line,name,tail,measure)=>{let room=null;for(let i=0;i<12;i++){const start=LEFT+(room===null?name:Math.min(name,room));const next=shrinkRoom(room,line,0,measure(start,tail));if(next===room)return room;room=next;}return NaN;};
 const outward=(start,width)=>Math.ceil(start+width-1e-6)-Math.floor(start+1e-6),exact=(start,width)=>width,nearest=(start,width)=>Math.round(start+width)-Math.round(start);
 // The case CI met: 253 px of line, a 117.8 px tail, a name between 133 and 134 px (room 134 whole, 133 shortened).
 assert.ok(Number.isFinite(settle(253,133.4,117.797,outward)));
 for(const measure of [outward,exact,nearest])for(let name=130;name<=140;name+=0.05)for(const tail of [114.297,117.5,117.797,118])for(const line of [183,253]){
  const room=settle(line,name,tail,measure);
  assert.ok(Number.isFinite(room),`${name} ${tail} ${line}`);
  assert.ok(room+tail<=line,'the tail is never cut');
 }
 // A real change of width (rotation, a shorter tail) is followed.
 assert.equal(shrinkRoom(134,300,0,117.8),181);assert.equal(shrinkRoom(134,183,0,117.8),64);assert.equal(shrinkRoom(null,40,0,117.8),24);
 // The component measures sub-pixel widths, never the rounded offsetWidth.
 const fit=read('app/components/FitLine.tsx');
 assert.match(fit,/setRoom\(r => shrinkRoom\(r, line\.clientWidth, lead, tail\)\)/);assert.doesNotMatch(fit,/offsetWidth/);
});
