// Round 134 (30 Dec 2026, owner; Tom): a sourdough loaf at 23 °C, a fridge starter a week old, work 8:30-17:30 and nights, opened
// Thursday 7pm. The time floor counted two starter feeds while the plan it allowed at 4pm has one: Saturday noon was refused
// without a search. Each of these bakes has a complete plan, one feed Thursday evening, nothing at work or in the night.
//   node tests/roundtrip/build-path.mjs && node tests/roundtrip/one-feed.mjs .ci-tools/starter-path.js
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {MessageChannel} from 'node:worker_threads';
const require = createRequire(new URL('../../.ci-tools/package.json', import.meta.url));
const {JSDOM} = require('jsdom');
const dom = new JSDOM('<div id="root"></div>', {url:'https://www.bakerhub.app/',runScripts:'outside-only',pretendToBeVisual:true});
dom.window.__bhSearchBudgetMs=1e9; // Round 55: harnesses judge the full search (the app's replan budget is wall-clock)
const w=dom.window, doc=w.document;
const clock=+new Date(2027,0,14,19,0), hour=3600000;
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
 w.localStorage.setItem('bh_profile_v1',JSON.stringify({version:1,blockers:{sleep:{enabled:o.nights!==false,from:'23:00',to:'07:00'},work:{enabled:!!o.work,from:'08:30',to:'17:30'}}}));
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


const S=(d,hh)=>+new Date(2027,0,d,Math.floor(hh),(hh%1)*60);
for(const eat of [12,14,16]){
 const r=await mount({style:'pain_levain',temp:23,loc:'fridge',age:'week',work:true,bake:S(16,eat),fedAgoH:196}),rec=r.rec,s=w.__h.schedule,ev=events(rec).filter(e=>e.t>=clock);
 assert.ok(rec.scheduleValid&&rec.starterValid,`bake ${eat}:00 has no plan`);
 assert.deepEqual(ev.map(e=>e.k),['fridge_out','pre_mix'],`bake ${eat}:00`);
 assert.equal((s.availabilityConflicts??[]).length,0);assert.equal(nightSteps(rec,s).length,0);
 r.m.unmount();await settle();
}
console.log('one-feed: 3 bakes planned');process.exit(0);
