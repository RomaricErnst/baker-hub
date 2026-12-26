// Raised levain % through the real picker (17 Nov 2026 cool-kitchen review). A 9-to-5
// baker (busy weekdays 9:00–17:30, nights 23:00–7:00), 19 °C kitchen, fridge 5 °C, a
// fridge-kept starter fed five days ago, one pain au levain, bake Saturday 10:00. The
// default bulk runs into the night after an evening mix; the planner raises the levain %
// (never above 30 %, never over a baker-entered %, only with enough starter) and times
// the levain build before work. Runs in any TZ: every time is local.
//   node tests/roundtrip/build-path.mjs && node tests/roundtrip/levain-raise.mjs .ci-tools/starter-path.js
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {MessageChannel} from 'node:worker_threads';
const require = createRequire(new URL('../../.ci-tools/package.json', import.meta.url));
const {JSDOM} = require('jsdom');
const dom = new JSDOM('<div id="root"></div>', {url:'https://www.bakerhub.app/',runScripts:'outside-only',pretendToBeVisual:true});
dom.window.__bhSearchBudgetMs=1e9; // Round 55: harnesses judge the full search (the app's replan budget is wall-clock)
const w=dom.window, doc=w.document;
const clock=+new Date(2026,10,17,19,30), hour=3600000;
w.Date=class extends w.Date{constructor(...a){super(...(a.length?a:[clock]));} static now(){return clock;}};
w.MessageChannel??=MessageChannel;
w.HTMLElement.prototype.scrollIntoView=()=>{};w.Element.prototype.scrollTo=()=>{};w.scrollTo=()=>{};
w.ResizeObserver=class{constructor(fn){this.fn=fn;}observe(){this.fn([{contentRect:{width:390,height:844}}],this);}unobserve(){}disconnect(){}};
w.IntersectionObserver=class{observe(){}unobserve(){}disconnect(){}};
w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});
w.SVGElement.prototype.getBBox=()=>({x:0,y:0,width:40,height:12});
w.SVGElement.prototype.getComputedTextLength=function(){return (this.textContent||'').length*6;};
w.process={env:{NODE_ENV:'development'}};
const errors=[];w.addEventListener('error',e=>errors.push(String(e.error||e.message)));
console.error=()=>{};
w.eval(fs.readFileSync(process.argv[2],'utf8'));
const settle=(ms=200)=>new Promise(r=>setTimeout(r,ms));
const fmt=ms=>new Date(ms).toLocaleString('en-GB',{weekday:'short',hour:'2-digit',minute:'2-digit'});
const FEEDS=['refresh','intermediate_refresh','pre_mix'];

async function run(o){
 w.localStorage.clear();
 w.localStorage.setItem('bh_profile_v1',JSON.stringify({version:1,blockers:{sleep:{enabled:o.busy!=='none',from:'23:00',to:'07:00'},work:{enabled:o.busy==='weekdays+nights',from:'09:00',to:'17:30'}}}));
 w.__bhTrace=[];
 const eat=new w.Date(o.bake??+new Date(2026,10,21,10,0));
 const m=await w.__mount(doc.querySelector('#root'),{temp:o.temp??19,style:'pain_levain',loc:o.loc??'fridge',age:o.age??'days45',eat,start:new w.Date(clock),
  lastFed:new w.Date(clock+(o.fedH??-120)*hour),page:true,full:true,ratioMode:'recommend',starterBulkFactor:1,levainAuto:o.auto??true,noCoolBulk:o.noCoolBulk,bakerPct:o.bakerPct,raiseFits:o.raiseFits,
  flour:508,fridgeTemp:5,numItems:1,mixer:o.mixer??'no_knead',flourStrength:o.ftm??1});
 await settle();await settle();
 const deadline=Date.now()+90000;
 while(doc.querySelector('[data-searching-bakes]')&&Date.now()<deadline)await settle(400);
 await settle();
 const rec={...w.__h.rec},s=w.__h.schedule,tr=w.__bhTrace.at(-1);
 const blocks=(rec.blocks||[]).map(b=>b.split('|').slice(-2).map(Number));
 const busyAt=t=>blocks.some(([a,b])=>a<=t&&t<b);
 const events=(rec.events||'').split(',').filter(Boolean).map(e=>{const[k,t]=e.split('@');return{k,t:Number(t)};});
 const conflicts=[...doc.querySelectorAll('[data-availability-conflicts] > li')].length;
 const choices=doc.querySelectorAll('.bh-target-choices button').length;
 let remount;
 if(o.remount){
  // Fine-tune mounts a new picker over the page's state (17 Nov 2026 retention: the raised
  // plan, found with the revival started from the mix, read "no time" there).
  w.__remountPicker();await settle();await settle();
  remount={valid:w.__h.rec.scheduleValid===true&&w.__h.rec.starterValid!==false,start:w.__h.rec.start,events:w.__h.rec.events,
   message:doc.querySelector('.bh-plan-state')?.textContent.trim()};
 }
 const out={rec,s,tr,events,conflicts,choices,remount,feeds:events.filter(e=>FEEDS.includes(e.k)&&e.t>clock),busyFeeds:events.filter(e=>e.k!=='last_fed'&&e.t>clock&&busyAt(e.t)),
  kept:rec.bake===+eat,valid:rec.scheduleValid===true&&rec.starterValid!==false};
 m.unmount();await settle();
 return out;
}

// Round 61e planned her Saturday 10:00 at the default levain with its bulk ended in the fridge at 23:00, after less than
// three quarters of it. Round 115 (owner, 26 Dec 2026): in a cool kitchen a plan that runs more of its bulk before the
// fridge is preferred when nothing is worse: the levain is raised, the same bake, mixed Friday evening, the bulk before the
// night. Without the preference (noCoolBulk) the plan is round 61e's, unchanged.
{
 const plain=await run({busy:'weekdays+nights',noCoolBulk:true});
 assert.ok(plain.kept&&plain.valid&&plain.rec.autoPct===undefined,'today\'s plan: no raise');
 assert.equal(+plain.s.coldRetardStart,+new Date(2026,10,20,23,0),'the bulk into the fridge at bedtime');
}
{
 const ten=await run({busy:'weekdays+nights',remount:true});
 assert.ok(ten.kept&&ten.valid,'Saturday 10:00 kept with a valid plan');
 assert.ok(ten.rec.autoPct>22.5&&ten.rec.autoPct<=30,`raised levain ${ten.rec.autoPct}`);
 assert.deepEqual(ten.busyFeeds,[],'no starter step in busy time');
 assert.equal(ten.conflicts,0,'no listed clash');
 assert.equal(ten.tr?.pill,'green');
 const h=p=>-5.368*Math.log(p)-0.6014,full=5*2**0.3*h(ten.rec.autoPct/100)/h(0.225); // the engine's bulk at 19 °C
 assert.ok(ten.s.bulkFermHours>=full-0.26,`the whole bulk first: ${ten.s.bulkFermHours} of ${full}`);
 assert.ok(+ten.s.bulkFermStart+ten.s.bulkFermHours*hour<=+new Date(2026,10,20,23,0),'the bulk ends before the night');
 assert.ok(ten.remount.valid&&ten.remount.start===ten.rec.start&&ten.remount.events===ten.rec.events,'remount keeps it');
 console.log('Sat 10:00, Custom',ten.rec.autoPct+'%',fmt(+new Date(ten.rec.start)),'bulk',ten.s.bulkFermHours,'fridge',ten.s.coldRetardStart&&fmt(+ten.s.coldRetardStart),'shape',fmt(+ten.s.divideBallTime));
}
const SAT8=+new Date(2026,10,21,8,0);
// Her bake at 8:00: raised, kept, nothing hands-on in busy time, green, levain build before work.
const her=await run({busy:'weekdays+nights',remount:true,bake:SAT8});
assert.ok(her.kept&&her.valid,'Saturday 8:00 kept with a valid plan');
assert.equal(her.conflicts,0,'no listed clash');
assert.deepEqual(her.busyFeeds,[],'no starter step in busy time');
assert.ok(her.rec.autoPct>22.5&&her.rec.autoPct<=30,`raised levain ${her.rec.autoPct}`);
assert.equal(her.tr?.pill,'green');
const mix=+new Date(her.rec.start);
assert.ok(new Date(mix).getDay()===5&&new Date(mix).getHours()>=17,`evening mix ${fmt(mix)}`);
const build=her.feeds.filter(e=>e.k==='pre_mix').at(-1);
assert.ok(build&&new Date(build.t).getDay()===5&&new Date(build.t).getHours()>=7&&+build.t<+new Date(2026,10,20,9,0),`levain build before work: ${build&&fmt(build.t)}`);
const bulkEnd=+her.s.bulkFermStart+her.s.bulkFermHours*hour;
assert.ok(bulkEnd<=+new Date(2026,10,20,23,0)&&+her.s.divideBallTime<+new Date(2026,10,20,23,0),'bulk and shaping before the night');
assert.ok(her.remount.valid,`raised plan still valid on a remounted picker: ${her.remount.message}`);
assert.equal(her.remount.start,her.rec.start,'remount keeps the mix');
assert.equal(her.remount.events,her.rec.events,'remount keeps the starter plan');
console.log('her bake',her.rec.autoPct+'%',fmt(mix),'build',fmt(build.t),'shape',fmt(+her.s.divideBallTime));

// The same evening on a weak and a strong flour (21 Nov 2026, round 8): the levain % and its
// raise no longer follow flour strength, so the planner tries the same ladder and keeps the
// bake with a raised levain in the same range; the starter's ready band is the same too.
for(const ftm of [0.75,1.35]){
 const f=await run({busy:'weekdays+nights',ftm,bake:SAT8});
 assert.ok(f.kept&&f.valid,`ftm ${ftm}: Saturday 8:00 kept`);
 assert.deepEqual(f.busyFeeds,[],`ftm ${ftm}: no starter step in busy time`);
 assert.ok(f.rec.autoPct>22.5&&f.rec.autoPct<=30,`ftm ${ftm}: raised levain ${f.rec.autoPct}`);
 const fmix=+new Date(f.rec.start);
 assert.ok(new Date(fmix).getDay()===5&&new Date(fmix).getHours()>=17,`ftm ${ftm}: evening mix ${fmt(fmix)}`);
 const fEnd=+f.s.bulkFermStart+f.s.bulkFermHours*hour;
 assert.ok(fEnd<=+new Date(2026,10,20,23,0)&&+f.s.divideBallTime<+new Date(2026,10,20,23,0),`ftm ${ftm}: bulk and shaping before the night`);
 console.log('flour',ftm,f.rec.autoPct+'%',fmt(fmix),'shape',fmt(+f.s.divideBallTime));
}

// A baker-entered 20 % is never raised: the requested bake does not fit, another day is offered.
const typed=await run({busy:'weekdays+nights',bakerPct:20,bake:SAT8});
assert.equal(typed.rec.autoPct,undefined,'a baker-entered % is not raised');
assert.ok(!typed.valid,'no valid plan for Saturday 8:00 at 20 %');
assert.ok(typed.choices>0,'another bake time is offered');

// Not enough starter for the raise: the default % stays and the bake is not kept.
const short=await run({busy:'weekdays+nights',raiseFits:false,bake:SAT8});
assert.equal(short.rec.autoPct,undefined,'no raise without enough starter');
assert.ok(!short.valid);

// Free or warm bakes are unchanged: same plan with and without the raise wiring.
for(const o of [{busy:'none'},{busy:'none',temp:25},{busy:'nights',temp:25},{busy:'none',loc:'rt',age:'today',fedH:-11.5}]){
 const a=await run({...o,auto:false}),b=await run({...o,noCoolBulk:true});
 assert.equal(b.rec.autoPct,undefined,`${JSON.stringify(o)}: no raise`);
 assert.equal(b.rec.start,a.rec.start,`${JSON.stringify(o)}: same mix`);
 assert.deepEqual(b.events,a.events,`${JSON.stringify(o)}: same starter plan`);
}
// Plans the established search finds are not re-timed by the fallbacks (17 Nov 2026
// follow-up: these nights-only bakes moved their mix or ratio when the from-mix revival
// and a Stage 2 availability check ran outside the fallback passes).
for(const [o,mixAt,buildAt,ratio] of [
 [{busy:'nights',bake:+new Date(2026,10,21,12,0),mixer:'hand'},new Date(2026,10,20,8,0),new Date(2026,10,19,22,45),1],
 // Round 6 (B3, owner): its fridge-kept starter's run-up was refresh Tue, fridge Wed–Fri, pre-mix Fri 8:30;
 // one revival feed (Thu 9:15, 1:5:5) meeting the pre-mix feed Thu 22:45 replaces it (eveningRevival); mix Fri 7:45.
 // Round 29 (H3): the plan the established search found here showed its starter's take-out before the first feed in the
 // night; that take-out now counts as a step (implicitTakeOutMs, starterHandsOnActions), so the search goes on to a plan
 // clear of the night and the evening revival (which needs a found plan with a fridge spell) does not apply: feed Thu
 // 22:45 (take-out before it in the evening), last feed Fri 7:30, mix Fri 13:00, 1:1:1 (was mix Fri 7:45, 1:5:5).
 [{busy:'nights',temp:25,bake:+new Date(2026,10,21,8,0),mixer:'hand'},new Date(2026,10,20,13,0),new Date(2026,10,20,7,30),1],
 // Round 7 (B3): a counter starter's first feed after its rest (fed 11.5 h before) rises with the rest stretch,
 // so the build that peaks at the same 7:45 mix is an hour earlier and lighter (was 22:45 at 1:4:4; now 21:45 at 1:2:2).
 // Round 62: this bake is more than three days away, so the counter starter's depletion is judged at its first planned
 // feed: the build no longer follows a 2½-day rest alone (it would be depleted by then). One refresh Thursday morning
 // (9:15), then the build at 22:00 at 1:4:4, peaking at the same 7:45 mix.
 [{busy:'nights',temp:25,bake:+new Date(2026,10,21,8,0),mixer:'hand',loc:'rt',age:'today',fedH:-11.5},new Date(2026,10,20,7,45),new Date(2026,10,19,22,0),4],
]){
 const r=await run({...o,noCoolBulk:true}),label=JSON.stringify(o); // the established search (round 115's preference comes after it)
 assert.ok(r.kept&&r.valid,`${label}: kept`);
 assert.equal(+new Date(r.rec.start),+mixAt,`${label}: mix ${fmt(+new Date(r.rec.start))}`);
 const last=r.feeds.filter(e=>e.k==='pre_mix').at(-1);
 assert.equal(last?.t,+buildAt,`${label}: levain build ${last&&fmt(last.t)}`);
 assert.equal(r.rec.nextRatio,ratio,`${label}: ratio`);
}
// Round 62 (owner): a counter starter fed the day before, planned Tuesday evening for Saturday 10:00 (more than three days
// away), 21 °C, kneaded by hand, work and nights. Its depletion is judged at its first planned feed: nothing is fed "now"
// (no refresh this evening, no fridge hold), one or two refreshes sit in her free time before the levain build, the build
// before work on Friday, the mix after work, the bulk retarded at bedtime. The same plan whether the starter was fed
// yesterday evening or this morning, and a remounted picker keeps it.
{
 const o={busy:'weekdays+nights',loc:'rt',age:'yesterday',fedH:-24,temp:21,mixer:'hand',remount:true};
 const far=await run(o);
 assert.ok(far.kept&&far.valid,'round 62: Saturday 10:00 kept with a valid plan');
 assert.equal(far.tr?.pill,'green');
 assert.deepEqual(far.busyFeeds,[],'round 62: no starter step in busy time');
 assert.ok(far.feeds.every(e=>e.t>clock+24*hour),`round 62: no feed in the first 24 h: ${far.feeds.map(e=>e.k+' '+fmt(e.t))}`);
 assert.ok(!far.events.some(e=>e.t>clock&&['refresh','fridge_in','fridge_out'].includes(e.k)),'round 62: no refresh now, no fridge hold');
 const refreshes=far.feeds.filter(e=>e.k==='intermediate_refresh'),farBuild=far.feeds.filter(e=>e.k==='pre_mix').at(-1);
 assert.ok(refreshes.length>=1&&refreshes.length<=2&&farBuild,`round 62: one or two refreshes before the build: ${far.feeds.map(e=>e.k+' '+fmt(e.t))}`);
 assert.ok(refreshes.every(e=>e.t<farBuild.t)&&farBuild.t-refreshes.at(-1).t<=24*hour,'round 62: the last refresh within a day of the build');
 const farMix=+new Date(far.rec.start);
 assert.equal(farMix%900000,0,`round 62: Start Dough on the quarter hour ${fmt(farMix)}`);
 assert.ok(new Date(farMix).getDay()===5&&new Date(farMix).getHours()>=17,`round 62: evening mix ${fmt(farMix)}`);
 assert.ok(far.remount.valid&&far.remount.start===far.rec.start&&far.remount.events===far.rec.events,`round 62: remount keeps it: ${far.remount.message}`);
 const morning=await run({...o,age:'today',fedH:-11.5,remount:false});
 assert.equal(morning.rec.start,far.rec.start,'round 62: fed this morning, the same mix');
 assert.deepEqual(morning.feeds,far.feeds,'round 62: fed this morning, the same feeds');
 console.log('round 62',fmt(farMix),far.feeds.map(e=>e.k+' '+fmt(e.t)).join(', '),'ratio 1:'+far.rec.nextRatio);
}
assert.deepEqual(errors,[],'no runtime errors');
console.log('levain-raise: ok');
process.exit(0);
