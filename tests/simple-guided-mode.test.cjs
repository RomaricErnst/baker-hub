const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const {data}=require('./load-production.cjs');
const source=fs.readFileSync('app/[locale]/page.tsx','utf8');
const tree=ts.createSourceFile('page.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
let modeFunction;function visit(node){if(ts.isFunctionDeclaration(node)&&node.name?.text==='chooseMode')modeFunction=node.getText(tree);ts.forEachChild(node,visit);}visit(tree);
const compiled=ts.transpileModule(modeFunction,{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
test('restored explicit unbranded flour survives bake-type initialization',()=>{
 let effect;
 function find(node){
  if(ts.isCallExpression(node)&&node.expression.getText(tree)==='useEffect'&&node.arguments[0]?.getText(tree).includes('Only correct the untouched DEFAULT flour'))effect=node.arguments[0].getText(tree);
  ts.forEachChild(node,find);
 }
 find(tree);assert.ok(effect);
 for(const bakeType of ['pizza','bread'])for(const chosen of [false,true]){
  const initial=bakeType==='pizza'?'bread':'pizza00';let value;
  vm.runInNewContext('('+effect+')()',{bakeType,flourChosen:chosen,flourBlend:{flour1:initial,flour2:null,ratio1:100},setFlourBlend:v=>{value=v;}});
  if(chosen)assert.equal(value,undefined,'Explicit flour must not be replaced');
  else assert.equal(value.flour1,bakeType==='pizza'?'pizza00':'bread','Untouched defaults still follow the bake type');
 }
});
function choose(overrides={},key='simple'){
 const writes={};const context={presetSteps:[],setPresetSteps:()=>{},lastCustomCarryRef:{current:null},setLastKitchenTemp:()=>{},applyLastCustomCarry:()=>false,applySimpleCarry:()=>{},isLevainStyle:()=>false,isUnleavened:false,chooseYeast:v=>{writes.setYeastType=v;},loadProfile:()=>null,MIXER_TYPES:data.MIXER_TYPES,customKitchenConfirmed:false,tab:'custom',styleKey:'pain_levain',yeastType:'sourdough',bakeType:'bread',ovenType:null,mixerType:null,flourBlend:{flour1:'bread'},manualHydration:70,manualOil:0,manualSugar:0,prefermentType:'none',prefermentFlourPct:20,customOnlyStateRef:{current:null},suppressNextScrollRef:{current:false},ALL_STYLES:data.ALL_STYLES,getBreadProtocol:()=>undefined,firstIncompleteStep:()=>7,simpleStarterAnswer:null,...overrides};
 for(const name of [...modeFunction.matchAll(/\b(set\w+)\(/g)].map(m=>m[1]))context[name]=v=>{writes[name]=typeof v==='function'?v(3):v;};
 context.confirmSetting=(field,value)=>{writes['confirm:'+field]=value;};
 if(!('starterLocation' in context))context.starterLocation='fridge';
 vm.runInNewContext(compiled+'\nchooseMode("'+key+'");',context);return {writes,context};
}
test('Simple keeps sourdough/style, confirms supported household defaults and preserves temperature',()=>{
 const {writes}=choose();assert.equal(writes.setTab,'simple');assert.equal(writes.setActiveStep,7);assert.equal(writes.setOvenType,'standard_bread');assert.equal(writes.setMixerType,'hand');assert.ok(!('setStyleKey' in writes));assert.ok(!('setYeastType' in writes));assert.ok(!('setKitchenTemp' in writes));
});
test('Simple preserves saved equipment and declines unsupported defaults',()=>{
 let result=choose({ovenType:'dutch_oven',mixerType:'spiral'}).writes;assert.ok(!('setOvenType' in result));assert.ok(!('setMixerType' in result));
 result=choose({getBreadProtocol:()=>({equipment:['wood_fired'],supportedMixers:['stand'],cooking:'oven'})}).writes;assert.equal(result.setOvenType,'wood_fired');assert.equal(result.setMixerType,'stand');
 result=choose({getBreadProtocol:()=>({equipment:['griddle'],supportedMixers:['hand'],cooking:'griddle'})}).writes;assert.equal(result.setOvenType,'griddle');
});
test('Custom opens on equipment with defaults and preserves hydration',()=>{
 const {writes}=choose({tab:'simple'},'custom');assert.equal(writes.setAdvancedStep,3);assert.equal(writes.setOvenType,'standard_bread');assert.equal(writes.setMixerType,'hand');assert.ok(!('setManualHydration' in writes));
});
test('switching view never changes persisted formula choices or invalidates the recipe',()=>{
 for(const [tab,key] of [['custom','simple'],['simple','custom']]){
  const {writes}=choose({tab,ovenType:'dutch_oven',mixerType:'spiral',prefermentType:'poolish',manualHydration:73},key);
  for(const setter of ['setManualHydration','setManualOil','setManualSugar','setPrefermentType','setPrefermentFlourPct','setFlourBlend','setProtocolStale'])assert.ok(!(setter in writes),setter);
 }
});
const React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
function loadComponent(file,stubs={}){
 const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
 const exports={};vm.runInNewContext(code,{exports,require:id=>stubs[id]??require(id)});return exports.default;
}
test('Simple climate keeps approximate temperature and contextual fridge without a humidity editor',()=>{
 const Climate=loadComponent('app/components/ClimatePicker.tsx',{'next-intl':{useLocale:()=> 'en'},'../utils/units':require('../app/utils/units.ts'),'./FitLine':(()=>{const F=({variants})=>React.createElement('span',null,variants[0]);return {__esModule:true,default:F};})()}); // round 88: the storage row is a FitLine
 const props={kitchenTemp:31,fridgeTemp:5,humidity:'humid',onChange(){},onFlourInFridgeChange(){}};
 const simple=renderToStaticMarkup(React.createElement(Climate,{...props,mode:'simple'}));
 const custom=renderToStaticMarkup(React.createElement(Climate,{...props,mode:'custom'}));
 assert.match(simple,/31°C/);assert.match(simple,/aria-expanded="false"/);assert.match(simple,/id="climate-kitchen-editor" hidden=""/);assert.match(simple,/value="31"/);assert.match(simple,/<details><summary[^>]*>Fridge · 5°C — Change<\/summary><section>/);assert.doesNotMatch(simple,/<details open/);
 assert.match(simple,/Retained humidity.*Humid/);assert.doesNotMatch(simple,/Storage humidity|Advanced settings|aria-pressed/);
 const noFridge=renderToStaticMarkup(React.createElement(Climate,{...props,mode:'simple',showFridge:false}));
 assert.doesNotMatch(noFridge,/Fridge temperature|climate-fridge/);assert.match(noFridge,/Flour will be cold at mixing/); // round 86 (D): the shorter label
 const normal=renderToStaticMarkup(React.createElement(Climate,{...props,mode:'simple',humidity:'normal'}));assert.doesNotMatch(normal,/Retained humidity/);
 assert.match(simple,/where the dough rests/);assert.doesNotMatch(custom,/Advanced settings · fridge and flour|Why this temperature/);assert.match(custom,/Fridge temperature/);assert.match(custom,/Storage · Humid, room temperature/); // round 88 (owner): one storage row, its value in the summary
});

// Round 35 (owner): kneading is no longer a profile setting; a stored mixer is never read, Simple kneads by hand.
test('Simple kneads by hand whatever an old profile stored',()=>{
 assert.equal(choose({loadProfile:()=>({mixerType:'stand'})}).writes.setMixerType,'hand');
 assert.equal(choose({loadProfile:()=>({mixerType:'obsolete'})}).writes.setMixerType,'hand');
});
// 12 Nov 2026: Simple assumes hand kneading silently; the recipe no longer offers a mixer switch.
test('the recipe asks no kneading-equipment question',()=>{
 const recipe=require('fs').readFileSync('app/components/RecipeOutput.tsx','utf8');
 assert.doesNotMatch(recipe,/Use a mixer|Utiliser un robot|mixingWaterCaption\(/);
 assert.doesNotMatch(source,/function changeRecipeMixer/);
});
test('returning edited inputs to generated values clears stale recipe status',()=>{
 let effect;function find(n){if(ts.isCallExpression(n)&&n.expression.getText(tree)==='useEffect'&&n.arguments[0]?.getText(tree).includes('generatedRecipeInputKey.current'))effect=n.arguments[0].getText(tree);ts.forEachChild(n,find);}find(tree);
 const generated={current:'original'},previous={current:'original'},writes=[];
 const context={justMade:{current:false}/* round 120 C1 */,generatedRecipeInputKey:generated,previousRecipeInputKey:previous,recipeInputKey:'changed',recipeGenerated:true,isRestoringRef:{current:false},pendingBakeTime:false,mixExecution:undefined,execution:undefined,setProtocolStale:v=>writes.push(v)};
 vm.runInNewContext(ts.transpileModule('('+effect+')()',{}).outputText,context);
 context.recipeInputKey='original';
 vm.runInNewContext(ts.transpileModule('('+effect+')()',{}).outputText,context);
 assert.deepEqual(writes,[true,false]);
});
test('dry yeast spoon hints use useful tolerances without pretending an arbitrary small dose fits a spoon',()=>{
 // Round 106: one spoon rule, on the ⅛ teaspoon grid (yeastSpoonMeasure); the older 15 % hint is gone.
 const dryYeastSpoonHint=require('../app/utils/yeastMeasure.ts').yeastSpoonMeasure;
 assert.match(dryYeastSpoonHint(1.73,'instant','en'),/½ tsp/);
 assert.match(dryYeastSpoonHint(.8,'instant','fr'),/¼ c. à café/);
 for(const [g,type] of [[.227,'instant'],[1,'fresh'],[NaN,'instant']])assert.equal(dryYeastSpoonHint(g,type,'en'),'');
});
test('Customize after the Simple starter answer asks Custom’s own starter questions',()=>{
 const {writes}=choose({tab:'simple',simpleStarterAnswer:'fridge',recipeGenerated:false},'custom');
 assert.equal(writes.setSimpleStarterAnswer,null);assert.equal(writes.setLastFedAge,null);assert.equal(writes.setLastFedTime,null);assert.equal(writes.setPlanningMode,'last_fed');
 assert.ok(!('setStarterLocation' in writes),'where the starter is stays a fact');
 assert.ok('confirm:starterLocation' in writes,'and stays answered in Customize (16 Nov 2026 review)');
 // Round 117 (W2): a made recipe keeps the starter it was planned with, answered, as its oven and flour.
 const made=choose({tab:'simple',simpleStarterAnswer:'fridge',recipeGenerated:true,starterMature:true},'custom').writes;
 for(const name of ['setLastFedAge','setLastFedTime','setPlanningMode','setKnownPeakTime','setStarterEvents'])assert.ok(!(name in made),name);
 assert.equal(made['confirm:starterMature'],'true');assert.equal(made['confirm:starterLocation'],'fridge');
 const kept=choose({tab:'simple',simpleStarterAnswer:null},'custom').writes;assert.ok(!('setLastFedAge' in kept),'real answers are kept');
});
