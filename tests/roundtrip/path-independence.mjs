// node run.mjs <bundle.js> [label]
// Round-trip (A -> B -> A) sweep of the real SchedulePicker in jsdom.
// Clock is FROZEN, so any difference between A and A' is a state difference,
// never elapsed time. Criteria unchanged from the 29 Aug harness: card text
// must be identical after returning to the original input; this version also
// compares the solver outputs the parent receives (start, feeds, starter
// events, blocks, validity) and checks the Nights chip agrees with the blocks.
import fs from 'fs';
import {MessageChannel} from 'node:worker_threads';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../../.ci-tools/package.json', import.meta.url));
const { JSDOM } = require('jsdom');

// The later-bake search stops after TARGET_SEARCH_BUDGET_MS (8 s) of work and shows what it found by then
// (round 28). Some cases need about 9 s in CI, so the two paths could stop on either side of a found bake
// ("Thu 5 Nov · 7:45am" against none) depending on the runner's speed alone. This harness compares what the
// search finds, so it lets the search finish; the budget is the app's own (tests/round28.test.cjs).
const budgeted = /TARGET_SEARCH_BUDGET_MS = 8e3/;
const builtBundle = fs.readFileSync(process.argv[2], 'utf8');
if (!budgeted.test(builtBundle)) { console.error('search budget not found in the bundle'); process.exit(1); }
const bundle = builtBundle.replace(budgeted, 'TARGET_SEARCH_BUDGET_MS = 6e5');
const LABEL = process.argv[3] || process.argv[2];
const SETTLE = +(process.env.SETTLE || 400);
const FROZEN = process.env.FREEZE === '0' ? Math.ceil(Date.now()/3600000)*3600000 : Date.parse(process.env.NOW || '2026-09-27T01:00:00Z'); // Sun 09:00 Singapore

const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>',
  { pretendToBeVisual: true, runScripts: 'outside-only', url: 'https://www.bakerhub.app/' });
dom.window.__bhSearchBudgetMs=1e9; // Round 55: harnesses judge the full search (the app's replan budget is wall-clock)
const { window } = dom;
window.MessageChannel ??= MessageChannel;

// ── frozen clock ────────────────────────────────────────────────
const RealDate = window.Date;
class FrozenDate extends RealDate {
  constructor(...a) { if (a.length === 0) super(FROZEN); else super(...a); }
  static now() { return FROZEN; }
}
if (process.env.FREEZE !== '0') window.Date = FrozenDate;

// ── shims jsdom lacks ───────────────────────────────────────────
const P = window.SVGElement.prototype;
P.getBBox = function () { return { x: 0, y: 0, width: 40, height: 12 }; };
P.getComputedTextLength = function () { return (this.textContent || '').length * 6; };
P.getScreenCTM = function () { return { a: 1, d: 1, e: 0, f: 0, inverse: () => ({ a: 1, d: 1, e: 0, f: 0 }) }; };
window.SVGSVGElement.prototype.createSVGPoint = function () { return { x: 0, y: 0, matrixTransform: () => ({ x: 0, y: 0 }) }; };
window.Element.prototype.scrollIntoView = function () {};
window.Element.prototype.scrollTo = function () {};
window.scrollTo = () => {};
class RO { constructor(cb) { this.cb = cb; } observe() { this.cb([{ contentRect: { width: 380, height: 300 } }], this); } unobserve() {} disconnect() {} }
window.ResizeObserver = RO;
window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
window.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
window.IS_REACT_ACT_ENVIRONMENT = false;

const errors = [];
window.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
const origErr = console.error;
console.error = (...a) => { const s = a.map(String).join(' '); if (!/act\(|not wrapped|Warning:/.test(s)) errors.push(s.slice(0, 300)); };

window.process = { env: { NODE_ENV: 'development', NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'placeholder' } };
window.eval(bundle);
const mount = window.__mount;
if (!mount) { origErr('bundle did not expose __mount'); process.exit(1); }

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const doc = window.document;

function buttons() { return [...doc.querySelectorAll('button,[role=button]')]; }
function clickBy(re) {
  const el = buttons().find((e) => re.test((e.textContent || '').replace(/\s+/g, ' ').trim()));
  if (!el) return false;
  el.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
  return true;
}
// Round 31 (design A2): the busy presets are checkboxes in rows ("Asleep", "Weekday daytimes"). The Asleep row is
// always shown; it counts as the Nights control only when the window holds a night (as the old chip did).
function busyBox(kind) { return doc.querySelector(`[data-busy-row="${kind}"] [data-busy-chip]`); }
function clickBusy(kind) { const b = busyBox(kind); if (!b) return false; b.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true })); return true; }
function nightsChip() { const row = doc.querySelector('[data-busy-row="sleep"]'); return row && row.dataset.busyNights !== '0' ? row.querySelector('[data-busy-chip]') : undefined; }

function signature() {
  const text = (doc.getElementById('root').textContent || '').replace(/\s+/g, ' ').trim();
  const r = window.__h.rec;
  // Plan data the parent receives. undefined/null are the same (a field the
  // component simply has not emitted yet). Parent blocks are reported apart:
  // the parent only receives blocks on a commit, on main as on the branch.
  const n = (v) => (v === undefined ? null : v);
  const offer=doc.querySelector('.bh-target-presets .bh-target-choices button')?.textContent ?? null;
  const data = JSON.stringify({ offer, start: n(r.start), feed: n(r.feed), fridgeOut: n(r.fridgeOut), events: n(r.events),
    scheduleValid: n(r.scheduleValid), starterValid: n(r.starterValid), nextRatio: n(r.nextRatio) });
  return { text, data, blocks: JSON.stringify(r.blocks??[]), valid:r.scheduleValid===true };
}
// The parent only receives blocks on an explicit commit (true on main as well),
// so chip-vs-parent-blocks is not a valid invariant here. The mount race is
// caught by the round-trip itself: A (chip ON at mount) must equal C.
function chipAgrees() {
  const chip = nightsChip();
  if (!chip) return true;
  const on = chip.getAttribute('aria-pressed') === 'true'; // round 42 (3): toggle chips
  const hasNight = (window.__h.rec.blocks || []).some((b) => b.split('|')[0].endsWith(' night'));
  return on === hasNight;
}
function firstDiff(a, b) {
  let k = 0; while (k < Math.min(a.length, b.length) && a[k] === b[k]) k++;
  return `@${k}: «${a.slice(Math.max(0, k - 20), k + 70)}» vs «${b.slice(Math.max(0, k - 20), k + 70)}»`;
}


const at=h=>new RealDate(FROZEN+h*3600000);
let failures=0,cases=0;
// The plan is read once no search runs and it is the same over two reads a second (or SETTLE×2) apart.
async function settled(){
 const timeout=Date.now()+180000;
 while(doc.querySelector('[data-searching-bakes]') && Date.now()<timeout) await wait(50);
 if(doc.querySelector('[data-searching-bakes]'))throw Error('Repair search failed to settle');
 for(let previous=signature().data;Date.now()<timeout;){
  await wait(Math.max(SETTLE*2,1000));
  while(doc.querySelector('[data-searching-bakes]') && Date.now()<timeout) await wait(50);
  const now=signature().data;if(now===previous)break;previous=now;
 }
}
async function solve(sc,path=[],nightsToggles=0){
 window.localStorage.clear();
 if(sc.commercial)window.localStorage.setItem('bh_profile_v1',JSON.stringify({version:1,blockers:{sleep:{enabled:false,from:'23:00',to:'07:00'},work:{enabled:false,from:'09:00',to:'18:00'}}}));
 const el=doc.getElementById('root');el.innerHTML='';
 const root=await mount(el,{...sc,start:at(0),lastFed:at(-sc.ageHours),page:true,full:true});
 await wait(SETTLE*3);
 for(const horizon of path){
 const target=at(horizon),value=target.getFullYear()+'-'+String(target.getMonth()+1).padStart(2,'0')+'-'+String(target.getDate()).padStart(2,'0')+'T'+String(target.getHours()).padStart(2,'0')+':'+String(target.getMinutes()).padStart(2,'0');
 const input=doc.querySelector('input[type="datetime-local"]');
 Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set.call(input,value);
 input.dispatchEvent(new window.Event('input',{bubbles:true}));input.dispatchEvent(new window.Event('change',{bubbles:true}));
 input.dispatchEvent(new window.FocusEvent('focusout',{bubbles:true}));
 await wait(SETTLE*2+50);
 if(window.__h.rec.bake!==+target) throw Error('Date edit failed to commit '+target.toISOString());
 // Edits come SETTLE×2 apart, faster than a replan with the night rule's second search: a replan running at the next edit
 // is cancelled, and must leave nothing behind (round 62: its probe settings did, so the end plan differed). RAPID=0
 // settles each step instead.
 if(process.env.RAPID==='0')await settled();
}
 // Round 62: Nights off and on again, SETTLE×2 apart, while the replan of the last edit may still run.
 for(let t=0;t<nightsToggles;t++){if(!clickBusy('sleep'))throw Error('Nights control not found');await wait(SETTLE*2+50);}
 await settled();
 const result=signature();
 root.unmount();await wait(10);return result;
}
// Deterministic seed makes the failing case reproducible in any CI shard.
let seed=139703;
const random=n=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return Math.floor(seed/4294967296*n);};
const count=Number(process.env.PATH_CASES??200);
const shards=Number(process.env.PATH_SHARDS??1),shard=Number(process.env.PATH_SHARD??0);
if(shard===0){
 const tuesday=new RealDate(FROZEN);
 tuesday.setDate(tuesday.getDate()+(2-tuesday.getDay()+7)%7);
 tuesday.setHours(0,0,0,0);
 const midnight=(+tuesday-FROZEN)/3600000;
 const sc={temp:22,style:'neapolitan',loc:'rt',age:'today',ageHours:4,ratioMode:'keep',commercial:true,eat:at(midnight+45)};
 const moved=await solve(sc,[midnight]),fresh=await solve({...sc,eat:at(midnight)});
 if(!moved.valid || JSON.parse(moved.data).start>=tuesday.toISOString() || moved.data!==fresh.data) throw Error('Backward poolish edit '+moved.data+' fresh '+fresh.data+' '+moved.text.slice(-2400));
}
// Round 62: a counter-starter levain whose plan runs the night rule's second search (Dana: 21 °C, fed the day before,
// bake four days away), its bake changed twice SETTLE×2 apart and Nights turned off and on: the same plan as fresh.
if(shard===0){
 const sc={temp:21,style:'pain_levain',loc:'rt',age:'yesterday',ageHours:24,ratioMode:'recommend',eat:at(98)};
 const fresh=await solve(sc),via=await solve({...sc,eat:at(48)},[62,98],2);
 cases++;
 if(fresh.data!==via.data||fresh.blocks!==via.blocks){failures++;origErr('RAPID EDITS',firstDiff(fresh.data,via.data),firstDiff(fresh.blocks,via.blocks));}
}
for(let index=0;index<count;index++){
 const horizon=24+random(145)/4;
 const ageHours=[6,26,168][random(3)];
 const sc={temp:18+random(14),style:random(2)?'pain_levain':'sourdough',loc:random(2)?'rt':'fridge',
   age:ageHours===168?'week':ageHours===26?'yesterday':'today',ageHours,ratioMode:random(2)?'keep':'recommend',eat:at(horizon)};
 const path=[60+random(48)/4,18+random(24)/4];
 const extra=random(3);
 for(let edit=0;edit<extra;edit++)path.push(24+random(144)/4);
 path.push(horizon);
 if(index%shards!==shard || index<Number(process.env.PATH_FROM??0))continue;
 const direct=await solve(sc);
 const via=await solve({...sc,eat:at(48)},path);
 cases++;
 if(direct.data!==via.data||direct.blocks!==via.blocks){
  failures++;origErr('PATH DIFFERENCE',index,sc,path,firstDiff(direct.data,via.data),firstDiff(direct.blocks,via.blocks));
  break;
 }
}
console.log({cases,failures,runtimeErrors:errors});
process.exit(failures||errors.length?1:0);
