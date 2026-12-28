// Round 125, 28 Dec 2026: eight fresh bakers who had never seen the app. CLAUDE.md, "Round 125".
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
require('./load-production.cjs');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,filename);
const J=require('../app/lib/localJournal.ts'),{ovenTopWord}=require('../app/utils/ovenWords.ts'),utils=require('../app/utils.ts');
const H=3600000,at=(d,h,m=0)=>+new Date(2027,0,d,h,m);

test('Home names the fridge step at its own time, never the start of the rise beside it',()=>{
  const s=(step,when,title,action,done=false)=>({step,at:when,title,page:step>2?'Dough into the fridge':title,phase:'preparation',action,done});
  const plan={steps:[s(1,at(16,21),'Start Dough',true,true),s(3,at(16,21,15),'Let the dough rise',false),s(4,at(16,22,45),'Dough into the fridge',true)],folds:[]};
  const r=J.homeTarget({id:'x',session:{}},plan,at(16,22,50),'en');
  a.equal(r.at,at(16,22,45));a.equal(r.label,'Dough into the fridge');
});
test('soft doughs shaped cold stay out of the fridge two hours at least below 28 °C',()=>{
  for(const style of ['brioche','pain_mie','pain_viennois'])for(const t of [18,21,24]){
    const bake=new Date(2027,0,17,10),p=utils.buildSchedule(new Date(2027,0,16,20,30),bake,[],t,30,'hand',style,1);
    const out=p.coldRetard2End??p.coldRetard1End??p.coldRetardEnd;a.ok(out,`${style} ${t}`);a.ok((+bake-+out)/H>=2-1e-6,`${style} ${t}: ${(+bake-+out)/H}`);
  }
});
test('one word for the top element',()=>{
  a.equal(ovenTopWord('watch the cheese: the grill moves fast',true),'watch the cheese: the broiler moves fast');
});
test('a hands-on step stays 20 minutes into the rise after it',()=>{
  const {clockMark}=require('../app/utils/guideProgress.ts'),s=(step,h,m,action,done=false)=>({step,at:at(16,h,m),phase:'preparation',action,done});
  const day=[s(1,12,15,true),s(2,13,0,false),s(3,14,30,true),s(4,14,45,false),{...s(5,16,15,true),phase:'cooking'}];
  a.equal(clockMark(day,at(16,14,59)).step,3);a.equal(clockMark(day,at(16,15,6)).step,4);
  a.equal(clockMark(day,at(16,13,5)).step,2,'the mix has its own question');
});
test('an oven already on lets the bake move off the quarter hour',()=>{
  const {pastBroken}=require('../app/utils/remainingPlan.ts'),act=(id,h,m)=>({id,at:new Date(at(16,h,m))});
  const old=[act('cold-out',16,15),act('preheat',18,0),act('bake',19,0)],done=[at(16,16,15),at(16,18,0)];
  a.equal(pastBroken(old,[act('cold-out',16,15),act('preheat',17,55),act('bake',19,25)],done,at(16,18,30)),null);
  a.equal(pastBroken(old,[act('cold-out',16,30),act('preheat',18,0),act('bake',19,25)],done,at(16,18,30)),'done');
});
test('the first flour a baker names keeps the rye of a country loaf',()=>{
  const picker=fs.readFileSync(path.join(__dirname,'../app/components/FlourPicker.tsx'),'utf8');
  a.match(picker,/flour2: own\.flour2, ratio1: own\.ratio1/);a.match(picker,/chosen \|\| !own\?\.flour2/);
});
