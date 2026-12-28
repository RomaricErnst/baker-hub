// Round 130, 29 Dec 2026. CLAUDE.md, "Round 130".
const {test}=require('node:test'),a=require('node:assert/strict');
require('./load-production.cjs');
const {openHandStep,openHandLine}=require('../app/utils/guideProgress.ts');
const at=(h,m=0)=>+new Date(2027,0,30,h,m),s=(step,h,m,x={})=>({step,at:at(h,m),phase:'preparation',...x});
const day=(shape={},bake={})=>[s(1,12,0,{action:true,mix:true,done:true}),s(2,12,30),s(3,16,0,{action:true,...shape}),s(4,16,15),s(5,17,30,{action:true,phase:'cooking'}),s(6,18,30,{action:true,phase:'cooking',...bake})];
test('a hands-on step left open is named beside the oven, once its time has come',()=>{
  a.equal(openHandStep(day(),at(17)),null,'before the oven the clock leads');
  a.equal(openHandStep(day(),at(17,32)).step,3);a.equal(openHandStep(day(),at(18,35)).step,3);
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
