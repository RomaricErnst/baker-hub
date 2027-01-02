// Round 158, 3 Jan 2027 (the outside production audit of 2 Jan, its points checked in the code). CLAUDE.md, "Round 158".
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const old=Module._resolveFilename;Module._resolveFilename=function(r,...x){return old.call(this,(n=>n.endsWith('/auditedPizzaRecipes')?n+'.ts':n)(r.startsWith('@/')?path.join(__dirname,'..',r.slice(2)):r),...x);};
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},fileName:f}).outputText,f);
require.extensions['.ts']=compile;require.extensions['.tsx']=compile;
const B=require('../app/utils/bakeAgain.ts'),W=require('../app/utils/recipeWhy.ts');

test('a note that says what did not happen offers no change for it',()=>{
  a.equal(B.bakeOutcome('Not over-proofed, just sticky'),'sticky');
  a.equal(B.bakeOutcome('not sticky at all'),null);a.equal(B.bakeOutcome('pas trop collante'),null);a.equal(B.bakeOutcome('Wasn’t too wet'),null);
  a.equal(B.bakeOutcome('not risen enough'),'under');a.equal(B.bakeOutcome('pas assez levé'),'under');a.equal(B.bakeOutcome('Too sticky'),'sticky');a.equal(B.bakeOutcome('pâte collante'),'sticky');
});
test('a rich dough’s yeast is said as the set amount it is',()=>{
  const row=(locale,fixedYeast)=>W.recipeWhyRows({locale,styleKey:'brioche',ovenType:null,hydration:null,manualHydration:false,recommended:0,sum:{style:0,oven:0,kitchen:0,flour:0},flourMeasured:false,fixedYeast,yeast:{kind:'commercial',amount:'4.5 g'},planH:9.75,fridgeH:4.75,kitchenC:22,doughC:null,preferment:null,temp:c=>`${c}°C`}).find(r=>r.key==='yeast').text;
  a.equal(row('en',true),'A set amount for a rich dough, whatever the schedule: go by the rise.');a.match(row('fr',true),/^Une dose fixe/);a.match(row('en',false),/^For 22°C and/);
});
test('the shared list shows each line once',()=>{
  const {sharedSections}=require('../app/[locale]/list/[shareId]/ListClient.tsx');
  const item=(id,category)=>({id,category,name:{en:id,fr:id}}),items=[item('mozz','cheese'),item('cream','base'),item('tom','sauce'),item('basil','finish'),item('salt','spice'),item('odd','new')];
  const s=sharedSections(items,'en');
  a.deepEqual(s.flatMap(x=>x.items.map(i=>i.id)).sort(),items.map(i=>i.id).sort());a.deepEqual(s.map(x=>x.label),['Dairy & Chilled','Sauce & Pantry','Other']);
});
