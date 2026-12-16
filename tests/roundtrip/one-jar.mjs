// Round 66 (16 Dec 2026): one jar for two sourdough bakes, and a suggested bake that is the plan choosing it gives (O2).
// Through the real picker (path-entry.tsx).
//  (1) Dana (Denver, 20 °C, counter starter fed Sun 8pm, work 8:30–18:30 + Nights, planned Mon 21 Dec 8pm): her loaf
//      (Sat 10:00, mix Fri 7:15pm) feeds the jar Fri 7:30am at 1:2:2. Her sourdough pizza (Simple, Sat 7:00pm) planned
//      beside it builds its levain from that feed (jarFeeds): its pre-mix feed is the loaf's, its mix in that feed's ready
//      window, valid. The loaf's own steps are busy by their minutes (otherBakeHandsOnBlocks) once the pizza shares.
//      Without jarFeeds (rule B: no other sourdough bake) the plan is the established one: Thu 7:15pm, its own feeds.
//  (2) A French 900 g loaf (22 °C, fridge starter, sleep 23:00–07:00, weekdays 09:00–18:00, Mon 14 Dec 8pm, bake Sat 19
//      Dec 9:00 does not fit): the sheet's Sunday suggestion names the first step of the plan choosing it gives (it said
//      Wed 9:15pm, the plan then started Fri 9:15pm: the replan's lighter run-up, now run by the later-bake search).
//   node tests/roundtrip/build-path.mjs && node tests/roundtrip/one-jar.mjs .ci-tools/starter-path.js
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {MessageChannel} from 'node:worker_threads';
const require = createRequire(new URL('../../.ci-tools/package.json', import.meta.url));
const {JSDOM} = require('jsdom');
const hour = 3600000;
let clock = 0;
const dom = new JSDOM('<div id="root"></div>', {url:'https://www.bakerhub.app/',runScripts:'outside-only',pretendToBeVisual:true});
dom.window.__bhSearchBudgetMs = 1e9;
const w = dom.window, doc = w.document;
w.Date = class extends w.Date{constructor(...a){super(...(a.length?a:[clock]));} static now(){return clock;}};
w.MessageChannel ??= MessageChannel;
w.HTMLElement.prototype.scrollIntoView=()=>{};w.Element.prototype.scrollTo=()=>{};w.scrollTo=()=>{};
w.ResizeObserver=class{constructor(fn){this.fn=fn;}observe(){this.fn([{contentRect:{width:390,height:844}}],this);}unobserve(){}disconnect(){}};
w.IntersectionObserver=class{observe(){}unobserve(){}disconnect(){}};
w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});
w.SVGElement.prototype.getBBox=()=>({x:0,y:0,width:40,height:12});
w.SVGElement.prototype.getComputedTextLength=function(){return (this.textContent||'').length*6;};
w.process={env:{NODE_ENV:'development'}};
console.error=()=>{};console.warn=()=>{};
w.eval(fs.readFileSync(process.argv[2],'utf8'));
const settle=(ms=200)=>new Promise(r=>setTimeout(r,ms));
const D=x=>new w.Date(x);
const wait=async()=>{await settle();await settle(600);let q=0;const dl=Date.now()+600000;while(Date.now()<dl&&q<4){await settle(300);q=doc.querySelector('[data-searching-bakes]')?0:q+1;}};
const feeds=rec=>(rec.fullEvents||[]).filter(e=>['refresh','intermediate_refresh','pre_mix'].includes(e.kind)&&!e.historicalStorage).map(e=>({kind:e.kind,at:+new Date(e.time),ratio:e.feedingRatio}));
async function mount(o){
 clock=o.clock;
 w.localStorage.clear();
 w.localStorage.setItem('bh_profile_v1',JSON.stringify({version:1,blockers:{sleep:{enabled:true,from:'23:00',to:'07:00'},work:{enabled:true,from:o.work[0],to:o.work[1]}}}));
 const m=await w.__mount(doc.querySelector('#root'),{temp:o.temp,style:o.style,loc:o.loc,age:o.age,eat:D(o.bake),start:D(clock),lastFed:D(o.lastFed),
  page:true,full:true,ratioMode:'recommend',mode:'simple',planLadder:'all',levainAuto:true,flour:o.flour,numItems:o.numItems,
  extraBlocks:(o.extra??[]).map(b=>({...b,from:D(b.from),to:D(b.to)})),...(o.jarFeeds?{jarFeeds:o.jarFeeds.map(j=>({...j,busy:j.busy?.map(b=>({...b,from:D(b.from),to:D(b.to)}))}))}:{})});
 await wait();
 return m;
}
const tz=(zone,fn)=>{process.env.TZ=zone;return fn();};

// (1) Dana's pizza beside her loaf.
{
 const L='Sourdough loaf · other bake';
 const at=(d,h,m=0)=>tz('America/Denver',()=>+new Date(2026,11,d,h,m));
 process.env.TZ='America/Denver';
 const base={clock:at(21,20),style:'sourdough',temp:20,loc:'rt',age:'yesterday',lastFed:at(20,20),bake:at(26,19),work:['08:30','18:30'],flour:620,numItems:4,
  // The loaf's busy times as the page gives them today (timeline allowances: its whole Friday evening), and by its steps.
  extra:[{from:at(25,18,45),to:at(25,23,15),label:L},{from:at(26,7),to:at(26,7,30),label:L},{from:at(26,10),to:at(26,10,45),label:L}]};
 const loafFeed={at:at(25,7,30),peakAt:1798251261780,ratio:2,label:L,
  busy:[[25,18,30,18,45],[25,19,15,19,30],[25,19,45,20,0],[26,7,0,7,15],[26,10,0,10,45]].map(([d,h,m,h2,m2])=>({from:at(d,h,m),to:at(d,h2,m2),label:L}))};
 let m=await mount(base);
 const alone={...w.__h.rec};
 assert.equal(+new Date(alone.start),at(24,19,15),'rule B: no jar feed, the established plan (Thu 7:15pm)');
 assert.ok(!feeds(alone).some(f=>f.at===loafFeed.at),'its own feeds');
 m.unmount();await settle();
 m=await mount({...base,jarFeeds:[loafFeed]});
 const shared={...w.__h.rec};
 const mix=+new Date(shared.start);
 assert.ok(shared.scheduleValid&&shared.starterValid,'the shared plan is valid');
 const pre=feeds(shared).filter(f=>f.kind==='pre_mix').at(-1);
 assert.equal(pre.at,loafFeed.at,'its pre-mix feed is the loaf\'s Fri 7:30am');
 assert.equal(pre.ratio,2,'at the loaf\'s ratio');
 const tol=Math.max(1,Math.min(3,(loafFeed.peakAt-loafFeed.at)/hour*0.15));
 assert.ok(mix>loafFeed.at&&(mix-loafFeed.peakAt)/hour<=tol&&(loafFeed.peakAt-mix)/hour<=tol+0.5,'mix in the loaf feed\'s ready window');
 assert.equal(mix,at(25,19),'Fri 7:00pm, before the loaf\'s 7:15pm mix');
 assert.ok((shared.blocks||[]).some(b=>b.startsWith(L+'|'+at(25,19,15))),'the loaf\'s busy times by its steps go with the plan');
 m.unmount();await settle();
 console.log('one jar: Dana\'s pizza shares the loaf\'s Fri 7:30am feed, mix Fri 7:00pm, valid');
}

// (2) O2: the Sunday suggestion's first step is the plan's first step once chosen.
{
 process.env.TZ='Europe/Paris';
 const at=(d,h,m=0)=>+new Date(2026,11,d,h,m);
 const m=await mount({clock:at(14,20),style:'pain_levain',temp:22,loc:'fridge',age:'week',lastFed:at(14,20)-196*hour,bake:at(19,9),work:['09:00','18:00'],flour:520,numItems:1});
 assert.ok(!(w.__h.rec.scheduleValid&&w.__h.rec.starterValid),'Sat 9:00 does not fit');
 const sunday=[...doc.querySelectorAll('[data-suggest-bake]')].find(b=>+b.dataset.suggestBake===at(20,9));
 assert.ok(sunday,'Sunday 9:00 is offered');
 // Round 68 (03) words the first commitment "Start Fri Dec 18 · 9:15pm" (it was "first step …").
 const said=/(?:first step|Start) (\w{3}) Dec (\d+) · (\d+):(\d\d)(am|pm)/.exec(sunday.textContent);
 assert.ok(said,'the suggestion names its first step: '+sunday.textContent);
 const first=at(+said[2],(+said[3]%12)+(said[5]==='pm'?12:0),+said[4]);
 sunday.click();await wait();
 const rec=w.__h.rec;
 assert.ok(rec.scheduleValid&&rec.starterValid,'the chosen bake is valid');
 assert.equal(rec.bake,at(20,9));
 // The plan's first step: the starter's take-out before its first feed (fridge starter), no feed before it.
 const feed=feeds(rec).sort((a,b)=>a.at-b.at)[0];
 assert.ok(feed.at>=first&&feed.at-first<=3*hour,`first step ${new Date(first)} is the plan's (take-out before the feed at ${new Date(feed.at)})`);
 m.unmount();await settle();
 console.log('O2: the Sunday suggestion names the plan\'s own first step');
}
process.exit(0);
