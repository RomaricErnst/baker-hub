const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const source=fs.readFileSync('app/[locale]/page.tsx','utf8');
const tree=ts.createSourceFile('page.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
function declaration(name){let found;function visit(n){if(ts.isVariableDeclaration(n)&&n.name.getText(tree)===name)found=n.getText(tree);ts.forEachChild(n,visit);}visit(tree);assert.ok(found);return found;}
test('summary reports each chosen flour with its actual two or three slot ratio',()=>{
 const context={flourBlend:{flour1:'one',flour2:'two',flour3:'three',ratio1:70,ratio2:20,brandProduct:'First brand',customFlour2Name:'Second brand',customFlour3Name:'Third brand'},FLOUR_DATA:{one:{name:'Generic'},two:{name:'Second'},three:{name:'Third'}},localName:x=>x.name,locale:'en',formatPercent:require('../app/utils/units.ts').formatPercent};
 const code=ts.transpileModule('const '+declaration('flourSummary')+'; result=flourSummary();', {}).outputText;
 vm.runInNewContext(code,context);assert.equal(context.result,'70% First brand + 20% Second brand + 10% Third brand');
 context.flourBlend.flour3=null;vm.runInNewContext('{'+code+'}',context);assert.equal(context.result,'70% First brand + 30% Second brand');
});
test('review includes calendar date and fridge temperature without changing stored values',()=>{
 require('./load-production.cjs');
 const {formatBakeDateTime,cToDisplay,tempUnit,displayTemp}=require('../app/utils/units.ts');
 for(const [locale,expected] of [['fr','lun. 4 mars · 18h30'],['en','Mon 4 Mar · 6:30pm']]){
  const context={eatTime:new Date(2030,2,4,18,30),fr:locale==='fr',locale,formatBakeDateTime,cToDisplay,tempUnit,displayTemp,units:'metric',kitchenAnswered:false,isUnleavened:false,kitchenLabel:'',kitchenTemp:23,fridgeTemp:5};
  vm.runInNewContext(ts.transpileModule('const '+declaration('reviewTiming')+'; const '+declaration('reviewKitchen')+'; result=[reviewTiming,reviewKitchen];', {}).outputText,context);
  assert.equal(context.result[0],expected);
  // Round 21 (P): « 5 °C » in French (a no-break space), "5°C" in English.
  assert.match(context.result[1],locale==='fr'?/réfrigérateur 5\u00a0°C/i:/fridge 5°C/i);
 }
});
test('both review actions regenerate stale recipes and expose explicit edits; guide footer removed',()=>{
 assert.equal((source.match(/onBackToRecipe=\{finishSetupEdit\}/g)||[]).length,2);
 let handler;
 function visit(n){if(ts.isFunctionDeclaration(n)&&n.name?.text==='finishSetupEdit')handler=n.getText(tree);ts.forEachChild(n,visit);}visit(tree);
 assert.ok(handler);
 for(const [recipeGenerated,protocolStale,fillingsReturn,expected] of [[false,false,null,'generate'],[true,true,null,'generate'],[true,false,{destination:'protocol'},'return'],[true,false,null,'recipe']]){
  const calls=[];
  const context={generatedRecipeInputKey:{current:null},planReplanPending:false,replanReturn:null,tab:'simple',recipeGenerated,protocolStale,canGenerate:true,previousRecipeInputKey:{current:'current'},recipeInputKey:'current',fillingsReturn,handleGenerate(accepted){assert.equal(accepted,true);calls.push('generate');},setSetupOverview(value){assert.equal(value,false);},finishFillings(){calls.push('return');},openDestination(value){calls.push(value);}};
  vm.runInNewContext(ts.transpileModule(handler+';finishSetupEdit();',{}).outputText,context);
  assert.deepEqual(calls,[expected]);
 }
 assert.match(source,/Mettre à jour ma recette/);assert.match(source,/aria-label=\{fr \? `Modifier : \$\{row\.label\}` : `Edit: \$\{row\.label\}`\}/);
 assert.match(source,/prefermentFlourPct \?\? prefPctDefault/); // round 59: the style's own default share (20 %, the contemporary poolish 30 %)
 assert.doesNotMatch(source,/Share \+ party — end of the journey|← Recette|Voir ma recette/);
});

test('first recipe action uses the current locale when a restored starter event has an old label',()=>{
 require('./load-production.cjs');
 const {starterActionLabelFor}=require('../app/utils/starterBuild.ts');
 for(const [fr,expected] of [[true,'Rafraîchir avant le pétrissage'],[false,'Last feed before mixing']]){
  const firstStarterAction={kind:'pre_mix',label:'Pre-mix Feed',time:new Date(0)};
  const context={firstStarterAction,starterEvents:[firstStarterAction],shownStarterEvents:[firstStarterAction],guideStarterEvents:[firstStarterAction],fr,starterActionLabelFor};
  vm.runInNewContext(ts.transpileModule('const '+declaration('firstRecipeActionLabel')+';result=firstRecipeActionLabel;',{}).outputText,context);
  assert.equal(context.result,expected);
 }
});
