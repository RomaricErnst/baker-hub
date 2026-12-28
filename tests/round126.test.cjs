// Round 126, 28 Dec 2026 (owner): a mix never confirmed no longer hides the step that is due. CLAUDE.md, "Round 126".
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
require('./load-production.cjs');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,f);
const J=require('../app/lib/localJournal.ts'),MIN=60000,at=(h,m=0)=>+new Date(2027,0,16,h,m);
const s=(step,h,m,title,action=true,x={})=>({step,at:at(h,m),title,page:title,phase:'preparation',action,done:false,...x});
const steps=[s(1,12,0,'Start Dough',true,{mix:true}),s(2,12,45,'Let the dough rise',false),s(3,15,0,'Divide and shape'),s(4,15,15,'Dough into the fridge')];
const plan=(done=[])=>({steps:steps.map(x=>({...x,done:done.includes(x.step)})),folds:[{id:'fold-1',at:at(13,15),title:'Fold 1'}],mixClosesAt:at(20)});
const home=(h,m,done)=>J.homeTarget({id:'x',session:{}},plan(done),at(h,m),'en');
test('the late mix is the question until a later step has come; then that step leads and the question is beside it',()=>{
  a.equal(home(12,20).ask,'mix');a.equal(home(13,5).ask,'mix');
  let t=home(13,20);a.deepEqual([t.label,t.current,t.ask,t.aside],['Fold 1',true,undefined,'mix']);
  t=home(14,40);a.deepEqual([t.label,t.current,t.aside],['Divide and shape',false,'mix']);
  t=home(15,5);a.deepEqual([t.label,t.current,t.aside],['Divide and shape',true,'mix']);
});
test('an answer, or a later tick, ends it',()=>{
  a.equal(home(15,5,[1]).aside,undefined);a.equal(home(15,20,[3]).aside,undefined);
});
