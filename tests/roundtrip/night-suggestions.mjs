// Round 32 (2): a suggested bake (the sheet's later bake, Custom's list, another day, the short warm-up) never falls in
// the baker's sleep, nor, when they declared none, in the night 22:00–07:00 (bake or preheat). Through the real picker:
// Neapolitan direct and with a poolish, and sourdough pizza × 22/28 °C × busy times (Asleep 23:00–07:00, Asleep + weekday
// daytimes 9:00–18:00, weekday daytimes only, none) × bakes 5/8/20/30 h after Thu 3 Dec 4:00pm × Simple/Custom.
// Prints the suggestions in a night and each plan's signature (start, feed, events, validity, blocks) as JSON lines, so
// two bundles (main and the branch) can be compared:
//   node tests/roundtrip/build-path.mjs && node tests/roundtrip/night-suggestions.mjs .ci-tools/starter-path.js > after.jsonl
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {MessageChannel} from 'node:worker_threads';
const require = createRequire(new URL('../../.ci-tools/package.json', import.meta.url));
const {JSDOM} = require('jsdom');
const dom = new JSDOM('<div id="root"></div>', {url:'https://www.bakerhub.app/',runScripts:'outside-only',pretendToBeVisual:true});
dom.window.__bhSearchBudgetMs=1e9; // Round 55: harnesses judge the full search (the app's replan budget is wall-clock)
const w=dom.window, doc=w.document;
const clock=+new Date(2026,11,3,16,0), hour=3600000;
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
// The later-bake search stops after 8 s of work (round 28); let it finish so both bundles are judged on what it finds.
w.eval(fs.readFileSync(process.argv[2],'utf8').replace(/TARGET_SEARCH_BUDGET_MS = 8e3/,'TARGET_SEARCH_BUDGET_MS = 6e5'));
const settle=(ms=200)=>new Promise(r=>setTimeout(r,ms));
const PREHEAT=45;
const presets={nights:{sleep:true,work:false},both:{sleep:true,work:true},work:{sleep:false,work:true},none:{sleep:false,work:false}};
const minute=t=>{const d=new Date(t);return d.getHours()*60+d.getMinutes();};
// In the baker's Asleep 23:00–07:00 (the bake a long step: inside from 23:00; the preheat a quick one: strictly inside),
// else, with no sleep declared, a bake or preheat starting 22:00–07:00.
function inNight(bake,sleep){
 const b=minute(bake),h=minute(bake-PREHEAT*60000);
 if(sleep)return b>=23*60||b<7*60||h>23*60||h<7*60;
 return b>=22*60||b<7*60||h>=22*60||h<7*60;
}
const only=process.env.ONLY;
let index=0;
for(const kind of ['direct','poolish','sourdough'])for(const temp of [22,28])for(const busy of Object.keys(presets))for(const ahead of [5,8,20,30])for(const mode of ['simple','custom']){
 index++;if(only&&!only.split(',').includes(String(index)))continue;
 const p=presets[busy];
 w.localStorage.clear();
 w.localStorage.setItem('bh_profile_v1',JSON.stringify({version:1,weekdayAsked:true,blockers:{sleep:{enabled:p.sleep,from:'23:00',to:'07:00'},work:{enabled:p.work,from:'09:00',to:'18:00'}}}));
 const el=doc.querySelector('#root');el.innerHTML='';
 const root=await w.__mount(el,{temp,style:kind==='sourdough'?'sourdough':'neapolitan',commercial:kind!=='sourdough',preferment:kind==='direct'?'none':'poolish',loc:'rt',age:'today',
  eat:new w.Date(clock+ahead*hour),start:new w.Date(clock),lastFed:new w.Date(clock-6*hour),page:true,full:true,ratioMode:'recommend',mode,planLadder:mode==='simple'?'all':'hot',numItems:4});
 await settle();await settle();
 const deadline=Date.now()+180000;
 while(doc.querySelector('[data-searching-bakes]')&&Date.now()<deadline)await settle(300);
 await settle(400);
 const bakes=[...new Set([...doc.querySelectorAll('[data-suggest-bake]')].map(b=>+b.dataset.suggestBake))];
 const warm=[...doc.querySelectorAll('[data-short-warmup-bake]')].map(b=>+b.dataset.shortWarmupBake);
 const rec=w.__h.rec;
 const plan=JSON.stringify({start:rec.start,feed:rec.feed,fridgeOut:rec.fridgeOut,events:rec.events,valid:rec.scheduleValid,starterValid:rec.starterValid,blocks:rec.blocks});
 const night=[...bakes,...warm].filter(b=>inNight(b,p.sleep));
 process.stdout.write(JSON.stringify({index,kind,temp,busy,ahead,mode,suggestions:[...bakes,...warm].map(b=>new Date(b).toString().slice(0,21)),night:night.length,plan})+'\n');
 root.unmount();await settle(10);
}
process.stderr.write(JSON.stringify({runtimeErrors:errors.slice(0,5)})+'\n');
process.exit(0);
