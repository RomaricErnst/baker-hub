// Round 37 (10): which preferment Custom preselects when there is no last time, by the planner's own check at the bake
// (earliestPrefermentBake, maxDays 0: biga, else poolish, else direct). Rule B report: a first-timer's Custom Preferment
// step was unselected before (a tap was required); this counts what it now starts on.
//   TZ=Asia/Singapore node tests/round37-preferment-sweep.cjs
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const resolve=Module._resolveFilename;
Module._resolveFilename=function(r,...x){return resolve.call(this,r.startsWith('@/')?path.join(__dirname,'..',r.slice(2)):r,...x);};
const compile=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},fileName:filename}).outputText,filename);
require.extensions['.ts']=compile;require.extensions['.tsx']=compile;
const sp=require('../app/components/SchedulePicker.tsx');
const H=3600000,now=new Date(2026,11,3,12,0).getTime();
const counts={},rows=[];
for(const styleKey of ['neapolitan','newyork','baguette','pain_campagne'])for(const kitchenTemp of [18,22,26,30])for(const ahead of [8,12,18,24,36,48,72]){
 const bake=new Date(Math.round((now+ahead*H)/900000)*900000);
 const fits=(type,storages)=>{try{const r=sp.earliestPrefermentBake({fridgeTemp:6,flourStrength:1,preheatMin:45,mixerType:'hand',numItems:4,mixingBatches:1,doughMassG:1056,hydrationPct:65,prefermentFlourPct:20,
  type,storages,from:bake,now,maxDays:0,blocks:[],allowNight:true,kitchenTemp,styleKey});return !!r&&+r.bake===+bake;}catch{return false;}};
 const pick=fits('biga',kitchenTemp<=20?[true,false]:[true])?'biga':fits('poolish',[true,false])?'poolish':'none';
 counts[pick]=(counts[pick]||0)+1;rows.push([styleKey,kitchenTemp,ahead,pick].join(' '));
}
console.log(JSON.stringify(counts));
if(process.argv.includes('-v'))console.log(rows.join('\n'));
