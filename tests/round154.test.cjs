// Round 154 (owner, 2 Jan 2027): one limit for a shaped dough whose bake moves later, 115 % of its whole fermentation.
process.env.TZ='Asia/Bangkok';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
require('./load-production.cjs');
const U=require('../app/utils.ts'),C=require('../app/utils/chillBack.ts');
const H=3600000,Q=900000,bake=new Date(2027,0,16,19);
const plan=(style,T,h,to=bake)=>U.buildSchedule(new Date(+bake-h*H),to,[],T,45,'hand',style,1,1,false,1,+to===+bake?undefined:{rtScale:1,held:{bake:+bake}},'all');
const heq=(p,style,T)=>U.doughThermalPath(p,1,700,72,T,6,24).heq;
const extra=(style,T,h)=>{const need=heq(plan(style,T,h),style,T);let n=0;while(n<40&&!C.overFermented(heq(plan(style,T,h,new Date(+bake+(n+1)*Q)),style,T),need))n++;return n/4;};
test('the wait allowed follows the kitchen and the plan, and is far from the three hours of before',()=>{
  const seen={};
  for(const T of [18,22,26,30])for(const style of ['brioche','focaccia','pain_campagne'])for(const h of [8,24]){const x=extra(style,T,h);(seen[T]??=[]).push(x);a.ok(x>=.5&&x<=2.5,`${style} ${T} ${h}: ${x}`);}
  const mean=T=>seen[T].reduce((p,c)=>p+c)/seen[T].length;
  // The same share on the counter alone: a day at room temperature with little yeast has more hours to give.
  a.ok(extra('roman',22,24)>extra('roman',22,8));
  a.ok(mean(18)>mean(22)&&mean(22)>mean(30),JSON.stringify(seen));
});
test('the fridge reads the same whole dough: what came before the shaping counts on both sides',()=>{
  const D=(h)=>+new Date(2027,0,5,Math.floor(h),(h%1)*60),o={from:D(14),startC:24,plannedBake:D(16.5),planned:[],bake:D(19),chill:{from:D(14),to:D(18)},kitchenTemp:24,fridgeTemp:6,massG:900,hydrationPct:65};
  const alone=C.shapedRiseShare(o),whole=C.shapedRiseShare({...o,beforeHeq:3});
  a.ok(Math.abs(whole-1)<Math.abs(alone-1));a.equal(C.shapedRiseShare({...o,beforeHeq:0}),alone);
  a.equal(C.overFermented(1.15,1),false);a.equal(C.overFermented(1.16,1),true);a.equal(C.overFermented(NaN,1),false);
});
test('balls out of the fridge keep their own rule; every way to move a bake reads the limit',()=>{
  const s=fs.readFileSync(path.join(__dirname,'..','app/[locale]/page.tsx'),'utf8');
  a.match(s,/if\(ballsOwnRule\(\)\)return false;/);a.equal((s.match(/kept\(bakeMoveAt\(/g)||[]).length,3);a.match(s,/found\.ok&&!overRisen\(/);
});
test('signs before the oven are states, never "cover it"; a small loaf stands lower in its tin',()=>{
  const {atTheOven,smallLoafRim}=require('../app/utils/loafTin.ts'),{BREAD_PROTOCOLS}=require('../app/utils/breadProfiles.ts');
  let n=0;for(const [k,p] of Object.entries(BREAD_PROTOCOLS))if(['focaccia','brioche','pain_mie','pain_viennois'].includes(k))for(const l of ['en','fr'])for(const line of p.proof[l]){n++;a.doesNotMatch(atTheOven(line),/^(Cover|Couvrez|Keep|Gardez)/,`${k} ${l}: ${atTheOven(line)}`);}
  a.ok(n>=6);
  const t='Elle montera à environ 1 cm sous le bord.';a.match(smallLoafRim(t,'brioche',500),/2 à 3 cm/);a.equal(smallLoafRim(t,'brioche',650),t);a.equal(smallLoafRim(t,'baguette',500),t);
});
