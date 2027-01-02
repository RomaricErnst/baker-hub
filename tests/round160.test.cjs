// Round 160, 3 Jan 2027 (second visits of the seventh group; no engine change). CLAUDE.md, "Round 160".
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const old=Module._resolveFilename;Module._resolveFilename=function(r,...x){return old.call(this,(n=>n.endsWith('/auditedPizzaRecipes')?n+'.ts':n)(r.startsWith('@/')?path.join(__dirname,'..',r.slice(2)):r),...x);};
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},fileName:f}).outputText,f);
require.extensions['.ts']=compile;require.extensions['.tsx']=compile;
const G=require('../app/utils/guideProgress.ts'),{withOneOliveOil}=require('../app/components/ToppingSelector.tsx');

test('the olive oil to buy holds the toppings’ oil too',()=>{
  const sections=[{items:[{id:'evo_oil',unit:'ml',totalAmount:40}]}],at=(amount,locale)=>withOneOliveOil(sections,[{name:'Olive oil',amount,kind:'oil',hint:'x'}],locale).recipeIngredients[0].amount;
  a.equal(at('104\u00a0g','en'),'140\u00a0g');a.equal(at('104 g','fr'),'140 g');a.equal(at('3.7 oz','en'),'5 oz');a.equal(at('2 tbsp','en'),'2 tbsp');
});
test('at one minute, what there is to do comes before a wait',()=>{
  const T=1e12,x=(step,at,o)=>({step,at,done:false,phase:'protocol',...o});
  a.equal(G.clockMark([x(1,T-9e6,{action:true}),x(2,T,{}),x(3,T,{phase:'cooking',action:true})],T+60000).step,3);
  a.equal(G.clockMark([x(1,T,{action:true,mix:true}),x(2,T,{}),x(3,T+9e6,{phase:'cooking',action:true})],T+60000).step,1);
});
test('the dough out and the oven on at the same minute: the dough first, the oven ten minutes later, ticks or none',()=>{
  const M=60000,T=1e12,s=(tick)=>[{step:1,at:T-600*M,action:true,mix:true,done:tick},{step:2,at:T-500*M,action:true,done:tick},{step:3,at:T,action:true},{step:4,at:T,action:true,phase:'cooking'},{step:5,at:T+45*M,action:true,phase:'cooking'}].map(x=>({phase:'protocol',done:false,...x}));
  for(const tick of [false,true]){const at=m=>G.clockMark(s(tick),T+m*M).step;a.equal(at(1),3);a.equal(at(11),4);a.equal(at(44),4);a.equal(at(46),5);}
  const on=s(true);on[3].done=true;a.equal(G.clockMark(on,T+20*M).step,3,'an oven ticked on leaves the dough to do');
});
