// Round 123, 28 Dec 2026: faults found by the eighth run of the eight bakers. CLAUDE.md, "Round 123".
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
require('./load-production.cjs');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,filename);
const {waitingBalls}=require('../app/utils/readinessSigns.ts'),{normalizeRemainingPlan}=require('../app/utils/remainingPlan.ts');
const H=3600000,at=h=>Date.UTC(2027,0,16,0,0)+h*H;

test('balls shaped late come out later and never keep longer than planned',()=>{
  const plan=waitingBalls({exit:at(15.75),bake:at(19),bakeEnd:null,maxH:3.75});
  const late=waitingBalls({exit:at(17.25),plannedExit:at(15.75),bake:at(19),bakeEnd:null,maxH:3.75});
  a.equal(late.useBy,plan.useBy);
  a.equal(waitingBalls({exit:at(15),plannedExit:at(15.75),bake:at(19),bakeEnd:null,maxH:3.75}).useBy,at(18.75),'out earlier: from then');
});

test('a bake moved with the balls back in the fridge remembers their time out',()=>{
  const plan={key:'k',mix:at(0),bake:at(21),backLead:75};
  a.equal(normalizeRemainingPlan(plan).backLead,75);
  a.equal(normalizeRemainingPlan({...plan,backLead:'x'}),null);
});
