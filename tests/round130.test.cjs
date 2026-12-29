// Round 130, 29 Dec 2026. CLAUDE.md, "Round 130".
const {test}=require('node:test'),a=require('node:assert/strict');
require('./load-production.cjs');
const {openHandStep,openHandLine}=require('../app/utils/guideProgress.ts');
const at=(h,m=0)=>+new Date(2027,0,30,h,m),s=(step,h,m,x={})=>({step,at:at(h,m),phase:'preparation',...x});
const day=(shape={},bake={})=>[s(1,12,0,{action:true,mix:true,done:true}),s(2,12,30),s(3,16,0,{action:true,...shape}),s(4,16,15),s(5,17,30,{action:true,phase:'cooking'}),s(6,18,30,{action:true,phase:'cooking',...bake})];
test('a hands-on step left open is named beside the oven, once its time has come',()=>{
  a.equal(openHandStep(day(),at(17)),null,'before the oven the clock leads');
  a.equal(openHandStep(day(),at(17,32)).step,3);a.equal(openHandStep(day(),at(18,35)).step,5,'round 131: a cold oven first');
  a.equal(openHandStep(day({done:true}),at(17,32)),null);a.equal(openHandStep(day({}, {done:true}),at(18,50)),null);
  a.equal(openHandStep(day().map(x=>({...x,done:false})),at(17,32)),null,'a baker who ticks nothing follows the clock');
  a.equal(openHandLine('Shape the brioche',false),'Shape the brioche: done?');a.equal(openHandLine('Façonner',true),'Façonner\u00a0: fait\u00a0?');
});
test('a step in the night is said on the bake time, before the recipe',()=>{
  const {handsOnSummary,handsOnLine}=require('../app/utils/handsOn.ts'),steps=[{id:'mix',at:new Date(at(16,30))},{id:'cold-out',at:new Date(at(4)+86400000)}],sum=handsOnSummary(steps);
  const o={first:steps[0].at,now:at(14),locale:'fr',nightFree:false,showStart:false,latestEvening:new Date(at(22,45)),deepNight:[steps[1].at]};
  a.match(handsOnLine(sum,o).variants[0],/un la nuit, à 4h$/);a.match(handsOnLine(sum,{...o,locale:'en',deepNight:[steps[1].at,steps[1].at]}).variants[0],/2 at night, from 4am$/);
  a.match(handsOnLine(sum,{...o,deepNight:[]}).variants[0],/ce soir jusqu’à 22h45$/);
});
const fs=require('node:fs'),path=require('node:path'),read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('late steps: a bake is offered only when the plan takes it, the count asks about the mix, an unready starter is not kept',()=>{
  const page=read('app/[locale]/page.tsx'),guide=read('app/components/BakeGuide.tsx'),picker=read('app/components/SchedulePicker.tsx');
  a.equal((page.match(/canMoveBake=\{moveMixAt!==undefined\?/g)||[]).length,2);
  a.match(guide,/!canMoveBake\(new Date\(next\)\)\) next -= 900000/);
  a.match(page,/if\(!sure&&mixUnanswered\(\)\)\{openDestination\('recipe'\)[^}]*setMixAsk\('count'\)/);
  a.match(page,/own\.move\.why==='past'/);
  a.match(picker,/!\(starterLateLine&&simpleSuggestion\)&&<button type="button" className="bh-plan-option" data-simple-keep-all/);
  a.match(guide,/!\(ballsGoBack && spell === 2\)/);
  a.match(page,/cr\.enrichment\) return 0/);
});
test('the loaf tin follows the loaf',()=>{
  const {loafTin,withLoafTin}=require('../app/utils/loafTin.ts');
  a.equal(loafTin('brioche',500),'22 × 11 cm');a.equal(loafTin('pain_mie',1000),'30 × 11 cm');a.equal(loafTin('brioche',80),null);a.equal(loafTin('baguette',500),null);
  a.match(withLoafTin('tin, about 22 × 11 cm for 500–700 g. It','brioche',1000),/about 30 × 11 cm\. It/);a.match(withLoafTin('22 × 11 cm pour 500 à 700 g.','brioche',600),/500 à 700/);
});
test('a rest that begins after the oven came due does not hide it',()=>{
  const {clockMark}=require('../app/utils/guideProgress.ts');
  const pita=[s(1,17,0,{action:true,mix:true,done:true}),s(2,19,15,{action:true,done:true}),s(3,19,31),s(4,19,45,{action:true}),{...s(5,19,30,{action:true}),phase:'cooking'},{...s(6,20,0,{action:true}),phase:'cooking'}];
  a.equal(clockMark(pita,at(19,32)).step,5);
  a.equal(clockMark(pita.map(x=>x.step===5?{...x,done:true}:x),at(19,32)).step,3);
});
