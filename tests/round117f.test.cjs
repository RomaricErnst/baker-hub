// Round 117 (F), 27 Dec 2026: the plan after something is forgotten (round 116, p7 and p8). CLAUDE.md, "Round 117, part F".
process.env.TZ='Europe/Brussels';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {data}=require('./load-production.cjs');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const {remainingPlan}=require('../app/utils/remainingPlan.ts');
const page=read('app/[locale]/page.tsx'),guide=read('app/components/BakeGuide.tsx');
const at=(d,h,m=0)=>+new Date(2027,0,d,h,m);

test('F1: a late mix with every plan in the night still gets the nearest bake, only when asked for a last resort',()=>{
  const base={step:'mix',at:at(16,8,30),planned:{mix:at(16,7),bake:at(16,20)},doughMs:13*3600000,prefWindow:null,
    check:(mix,bake)=>({ok:+bake>=at(16,21),actions:[{id:'fold-1',at:new Date(at(16,23,30))}]}),nights:acts=>({steps:acts.length,wakeUps:0}),allowedNights:{steps:0,wakeUps:0}};
  a.equal(remainingPlan(base),null,'a recorded mix: as before');
  const found=remainingPlan({...base,lastResort:true});
  a.deepEqual([found.bake,found.ok,found.sameBake],[at(16,21),true,false]);
  // A plan without new night steps wins over the last resort.
  a.equal(remainingPlan({...base,lastResort:true,check:(m,b)=>({ok:+b>=at(16,21),actions:+b>=at(16,22)?[]:[{id:'fold-1',at:new Date(at(16,23,30))}]})}).bake,at(16,22));
});

test('F1: "Not yet" doses the dough anew: nothing is in the bowl; an entered amount stays the baker\'s',()=>{
  a.match(page,/const fresh=effectiveYeastOverride===undefined\?mixedRule\(at,from,'fresh',fact\):null;/);
  a.match(page,/if\(kept\.ok&&kept\.moves&&kept\.sameBake\)return/,'the bowl\'s own plan first, as "Finished just now" finds it');
  a.match(page,/openRescue\(madePreferment\(\)\?'mix-after':'mix'\);/);
});

test('F2: the poolish\'s limit is its peak plus the planner\'s tolerance',()=>{
  // Lucas: 0.195 g instant in 188 g of flour at 21 °C, made at 10:00: usable until late evening, not at 7:50 the next day.
  const peak=data.poolishPeakHours(0.195/188*100,false,21,6,{massG:376}),until=peak+data.poolishPastPeakToleranceH(false,21,peak);
  a.ok(until>11&&until<14.5,String(until));
  a.match(page,/fact\.actualAt\+\(peak\+poolishPastPeakToleranceH\(!!fact\.inFridge,kitchenTemp,peak\)\)\*3600000/);
});

test('F3, F4: the balls\' own limits: the last pizza for a moved bake, the shortest time out for a forgotten take-out',()=>{
  a.match(page,/const tooLong=wait&&\(wait\.staggerMin!==null\|\|\+bake>wait\.useBy\);/);a.match(page,/const fine=found\.fine&&!tooLong;/);
  a.match(guide,/Date\.now\(\) \+ lateBalls\.minH \* 3600000/);
});

test('F7: the starter-and-salt control never touches the mix',()=>{
  const add=guide.slice(guide.indexOf('const addControl = '),guide.indexOf("/** Round 82: the rise's readiness sign, on the page"));
  a.match(add,/data-mix-add/);a.doesNotMatch(add,/setDoneSteps|onMixComplete/);
});
