// 31 Dec 2026 round 143 (CLAUDE.md, round 143).
const test=require('node:test'),assert=require('node:assert/strict');
require('./load-production.cjs');
const ts=require('typescript'),fs=require('node:fs');
for(const e of ['.ts','.tsx'])require.extensions[e]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},fileName:f}).outputText,f);
const {startedUntil,clockMark}=require('../app/utils/guideProgress.ts');
const M=60000;
test('a start is the step to do for its own length, then the plan goes on without a second tap',()=>{
  assert.equal(startedUntil(0,45*M),30*M);assert.equal(startedUntil(0),30*M);assert.equal(startedUntil(0,10*M),15*M);
  const steps=[{step:1,at:0,action:true,mix:true,started:true,holdUntil:30*M},{step:2,at:30*M},{step:3,at:150*M,action:true}];
  assert.equal(clockMark(steps,20*M).step,1);assert.equal(clockMark(steps,40*M).step,2);
});
test('a poolish started, nothing after it for hours: the next step is named, not the poolish',()=>{
  const steps=[{step:1,at:0,action:true,asks:'poolish',started:true,holdUntil:30*M},{step:2,at:600*M,action:true,mix:true}];
  assert.equal(clockMark(steps,10*M).step,1);const later=clockMark(steps,45*M);assert.equal(later.step,2);assert.equal(later.kind,'next');
});
test('every phone spec is in the automatic list, or named here with its reason',()=>{
  const list=fs.readFileSync(require('node:path').join(__dirname,'../playwright.mobile.config.cjs'),'utf8');
  const legacy=['early-navigation','fermentation','fresh-bread','sandwich']; // the old interface
  const missing=fs.readdirSync(require('node:path').join(__dirname,'mobile')).filter(f=>f.endsWith('.spec.cjs')).map(f=>f.replace('.spec.cjs','')).filter(n=>!list.includes(`/${n}.spec.cjs`)&&!legacy.includes(n));
  assert.deepEqual(missing,[]);
});
