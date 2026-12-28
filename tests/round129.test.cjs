// Round 129, 29 Dec 2026. CLAUDE.md, "Round 129".
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
require('./load-production.cjs');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const at=(h,m)=>+new Date(2027,0,30,h,m);
test('a mix answered late keeps the tray step the one to do',()=>{
  const {clockMark}=require('../app/utils/guideProgress.ts'),s=(step,h,m,action,x={})=>({step,at:at(h,m),phase:'preparation',action,...x});
  const day=[s(1,12,15,true,{mix:true,done:true,answer:true}),s(2,13,0,false),s(3,14,30,true),s(4,14,45,false),{...s(5,16,15,true),phase:'cooking'}];
  a.equal(clockMark(day,at(14,59)).step,3);
});
test('a rich dough’s fixed yeast gets a sign to watch, never a change that does nothing',()=>{
  const B=require('../app/utils/bakeAgain.ts'),U=require('../app/utils.ts');
  const o={fr:true,kitchenTemp:21,hydration:65,hydrationMin:60,temp:c=>`${c} °C`,pct:v=>`${v} %`};
  a.equal(B.bakeAgainOffer('under',{...o,fixedYeast:true}),null);a.equal(B.bakeAgainOffer('under',o).kitchenTemp,19);
  a.ok(B.bakeAgainOffer('sticky',{...o,fixedYeast:true}));
  a.match(B.fixedYeastAdvice('under',true),/presque doublé/);a.equal(B.fixedYeastAdvice('sticky',true),null);
  a.equal(U.fixedYeastDough('pain_mie',4),true);a.equal(U.fixedYeastDough('baguette',0),false);
  a.match(read('app/[locale]/page.tsx'),/kitchenTemp:kitchenAnswered\?rebakeApplied\?\.kitchenTemp\?\?kitchenTemp:null/);
});
test('one pan bake: the guide and the pizza card agree',()=>{
  const P=require('../app/utils/panPizza.ts');
  a.match(P.panBakeLines('home_oven_standard',true)[0],/12 à 15 min, grille basse/);
  a.match(P.panBakeLines('pizza_oven',false)[0],/8–12 min, away from the flame/);
  a.doesNotMatch(read('app/utils/panPizza.ts'),/20–30 min of preheating/);
});
test('Home names the starter and salt when the bar does; the oven tick leaves the balls question; later ticks move the bake',()=>{
  a.match(read('app/lib/localJournal.ts'),/function mixSecondHalf/);
  a.match(read('app/components/BakeGuide.tsx'),/st\.at > step\.at && st\.phase !== 'cooking'\) \? null/);
  a.match(read('app/[locale]/page.tsx'),/const mixedByLater=/);
});
