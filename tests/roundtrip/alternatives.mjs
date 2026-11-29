// Round 25 (29 Nov 2026, owner: "the value of the app is to find tricks to match the schedule"): a sourdough bake that
// does not fit is offered the nearest later bake on the requested day that the requested bake's levers plan (the
// fallback ratio passes, then a raised levain %), before the default search's next-day suggestion. Through the real
// picker. Priya: sourdough pizza, 26 °C, a fridge-kept starter (Simple's week), Fri 27 Nov 7:00pm, bake Sat 7:30pm,
// Nights 23:00–7:00. Runs in any TZ: every time is local.
//   node tests/roundtrip/build-path.mjs && node tests/roundtrip/alternatives.mjs .ci-tools/starter-path.js
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {MessageChannel} from 'node:worker_threads';
const require = createRequire(new URL('../../.ci-tools/package.json', import.meta.url));
const {JSDOM} = require('jsdom');
const dom = new JSDOM('<div id="root"></div>', {url:'https://www.bakerhub.app/',runScripts:'outside-only',pretendToBeVisual:true});
const w=dom.window, doc=w.document;
const clock=+new Date(2026,10,27,19,0), hour=3600000;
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
const fmt=ms=>new Date(+ms).toLocaleString('en-GB',{weekday:'short',hour:'2-digit',minute:'2-digit'});
const SAT=(h,m=0)=>+new Date(2026,10,28,h,m), SUN=(h,m=0)=>+new Date(2026,10,29,h,m);
const quietSteps=['refresh','intermediate_refresh','pre_mix','fridge_in','fridge_out'];

async function mount(o){
 w.localStorage.clear();
 w.localStorage.setItem('bh_profile_v1',JSON.stringify({version:1,blockers:{sleep:{enabled:o.nights!==false,from:'23:00',to:'07:00'},work:{enabled:!!o.work,from:'09:00',to:'18:00'}}}));
 w.__bhTrace=[];
 const m=await w.__mount(doc.querySelector('#root'),{temp:o.temp??26,style:o.style??'sourdough',loc:o.loc??'fridge',age:o.age??'week',eat:new w.Date(o.bake??SAT(19,30)),start:new w.Date(clock),
  lastFed:new w.Date(Math.floor((clock-(o.fedAgoH??196)*hour)/900000)*900000),page:true,full:true,ratioMode:o.ratioMode??'recommend',mode:o.mode??'simple',planLadder:(o.mode??'simple')==='simple'?'all':'hot',
  levainAuto:true,bakerPct:o.bakerPct,flour:620,numItems:4});
 await settle();await settle();
 const deadline=Date.now()+120000;
 while(doc.querySelector('[data-searching-bakes]')&&Date.now()<deadline)await settle(300);
 await settle(400);
 const seen=new Map();
 for(const b of doc.querySelectorAll('[data-suggest-bake]'))if(!seen.has(+b.dataset.suggestBake))
  seen.set(+b.dataset.suggestBake,{bake:+b.dataset.suggestBake,levers:b.querySelector('[data-suggest-levers]')?.textContent??null,button:b});
 return {m,rec:{...w.__h.rec},suggestions:[...seen.values()],sheet:doc.querySelector('[data-simple-decision]')};
}
const events=rec=>(rec.events||'').split(',').filter(Boolean).map(e=>{const[k,t]=e.split('@');return{k,t:Number(t)};});
// Hands-on steps from 22:00 to 07:00 the baker did not declare free: with her own Nights, those inside the night.
const nightSteps=(rec,s)=>{
 const blocks=(rec.blocks||[]).map(b=>b.split('|').slice(-2).map(Number));
 const inside=t=>blocks.some(([a,b])=>t>a&&t<b);
 const dough=(s?.availabilityActions??[]).filter(a=>a.id!=='bake'&&+a.at>=clock).map(a=>+a.at);
 const starter=events(rec).filter(e=>quietSteps.includes(e.k)&&e.t>=clock).map(e=>e.t);
 return [...dough,...starter].filter(inside);
};

for(const mode of ['simple','custom']){
 // The requested bake has no plan (the take-out and the pre-mix feed fall in the night): unchanged.
 const priya=await mount({mode});
 assert.ok(!(priya.rec.scheduleValid===true&&priya.rec.starterValid!==false),`${mode}: Sat 7:30pm has no plan`);
 assert.equal(priya.rec.autoPct,undefined,`${mode}: no raise for the requested bake`);
 // Two suggestions: the same evening with the levers first, the default search's next-day bake second.
 assert.equal(priya.suggestions.length,2,`${mode}: two suggestions, got ${priya.suggestions.map(s=>fmt(s.bake))}`);
 const [first,second]=priya.suggestions;
 assert.equal(first.bake,SAT(22,0),`${mode}: Saturday 10:00pm first, got ${fmt(first.bake)}`);
 assert.equal(first.levers,'Feed 1:2:2 the evening before, a little more levain');
 assert.ok(new Date(second.bake).getDay()===0&&second.levers===null,`${mode}: the default search's Sunday bake second (${fmt(second.bake)})`);
 if(mode==='simple'){
  assert.ok(priya.sheet,'the Before your recipe sheet');
  assert.ok(priya.sheet.querySelector('[data-simple-accept]')&&priya.sheet.querySelector('[data-simple-accept-next]'),'both ways in the sheet');
  assert.equal(priya.sheet.querySelectorAll('[data-simple-keep-all]').length,1,'and Keep');
 }
 // Choosing it plans that bake: valid, green, the raised % and 1:2:2, nothing hands-on in her night.
 w.__bhTrace=[];first.button.click();await settle();await settle();await settle(500);
 const rec={...w.__h.rec},tr=w.__bhTrace.at(-1),s=w.__h.schedule;
 assert.equal(rec.bake,SAT(22,0));
 assert.ok(rec.scheduleValid===true&&rec.starterValid!==false,`${mode}: the chosen bake has a valid plan`);
 assert.equal(tr?.pill,'green',`${mode}: green pill`);
 assert.ok(rec.autoPct>=22.5&&rec.autoPct<=30,`${mode}: raised levain ${rec.autoPct}`);
 assert.equal(rec.nextRatio,2,`${mode}: feed 1:2:2`);
 const build=events(rec).filter(e=>e.k==='pre_mix').at(-1);
 assert.ok(build&&new Date(build.t).getDay()===5&&new Date(build.t).getHours()>=17,`${mode}: the build the evening before (${build&&fmt(build.t)})`);
 assert.deepEqual(nightSteps(rec,s),[],`${mode}: no step in the night`);
 // Card ≡ strip ≡ scoring on the chosen plan.
 const strip=doc.querySelector('[data-starter-strip]');
 assert.ok(strip,'starter strip');
 assert.ok(Math.abs(Number(strip.dataset.peakMs)-tr.peakMs)<=60000,'strip peak = card peak');
 assert.ok(tr.mixMs>=Number(strip.dataset.bandFrom)-0.26*hour&&tr.mixMs<=Number(strip.dataset.bandTo)+0.26*hour,'green: Start Dough in the ready window');
 assert.equal(doc.querySelector('[data-simple-decision]'),null,'no sheet after choosing');
 // A remounted picker (Fine-tune, Change times) keeps it.
 w.__remountPicker();await settle();await settle();await settle(400);
 assert.ok(w.__h.rec.scheduleValid===true&&w.__h.rec.starterValid!==false,`${mode}: still valid on a remounted picker`);
 assert.equal(w.__h.rec.events,rec.events,`${mode}: same starter plan on a remount`);
 priya.m.unmount();await settle();
 console.log(mode,'Priya →',fmt(rec.bake),rec.autoPct+'%','1:'+rec.nextRatio,'build',fmt(build.t),'mix',fmt(Date.parse(rec.start)));
}

// A baker-entered levain % is never raised; a kept ratio is never changed: neither lever is said.
for(const [o,word] of [[{bakerPct:20},/more levain/],[{ratioMode:'keep'},/Feed 1:/]]){
 const r=await mount(o);
 for(const s of r.suggestions)assert.ok(!word.test(s.levers??''),`${JSON.stringify(o)}: ${s.levers}`);
 r.m.unmount();await settle();
}
// A bake with a plan asks nothing: no suggestion is searched.
const fits=await mount({bake:SAT(22,0),mode:'custom'});
assert.ok(fits.rec.scheduleValid===true&&fits.rec.starterValid!==false&&fits.rec.autoPct>=22.5,'Sat 10:00pm itself plans with the raise');
assert.equal(fits.suggestions.length,0);
fits.m.unmount();await settle();
// Without her Nights the default search's own plans stand: the same suggestion as before, no levers needed.
const free=await mount({nights:false,bake:SAT(7,0)});
for(const s of free.suggestions)assert.equal(s.levers,null,`no levers without busy times: ${s.levers}`);
free.m.unmount();await settle();
assert.ok(SUN(0)>0);
assert.deepEqual(errors,[],'no runtime errors');
console.log('alternatives: ok');
process.exit(0);
