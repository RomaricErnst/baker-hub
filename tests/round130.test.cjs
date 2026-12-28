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
