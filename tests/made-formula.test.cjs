const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const {utils}=require('./load-production.cjs');
const {recordedYeastFits}=require('../app/utils/bakeExecution.ts');
const {YEAST_DOSE_B}=require('../app/utils/yeastModel.ts');
const source=fs.readFileSync('app/[locale]/page.tsx','utf8');
const tree=ts.createSourceFile('page.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
let helper;function visit(node){if(ts.isFunctionDeclaration(node)&&node.name?.text==='madeFormulaMatches')helper=node.getText(tree);ts.forEachChild(node,visit);}visit(tree);
const code=ts.transpileModule(helper,{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
const H=3600000,start=new Date('2030-04-02T08:00Z'),bake=new Date('2030-04-03T10:00Z');
for(const styleKey of ['neapolitan','baguette','pan'])for(const method of ['none','poolish','biga'])test(`${styleKey} ${method}: remaining-time validation respects the weighed formula`,()=>{
 const context={mixExecution:undefined,prefTempForBalance:undefined,calculateRecipe:utils.calculateRecipe,styleKey,ovenType:'home_oven_standard',numItems:4,itemWeight:260,kitchenTemp:22,humidity:'normal',fridgeTemp:5,yeastType:'instant',mixerType:'hand',manualHydration:undefined,manualOil:undefined,manualSugar:undefined,flourChosen:false,flourBlend:undefined,priorityOverride:undefined,prefermentFlourPct:20,manualSalt:undefined,targetDoughTemp:undefined,flourInFridge:false,wastePct:undefined,wasteAllowance:undefined /* round 7: the page passes the effective allowance; none here, as the weighed recipe below */,feedToMixH:undefined,measuredFlourTemp:undefined,measuredPrefermentTemp:undefined,totalFlourTarget:undefined,recordedYeastFits,YEAST_DOSE_B};
 vm.createContext(context);vm.runInContext(code,context);
 const schedule=utils.buildSchedule(start,bake,[],22,45,'hand',styleKey,4);
 const hours=method==='biga'?48:method==='poolish'?18:0;
 const recipe=utils.calculateRecipe(styleKey,'home_oven_standard',4,260,22,'normal',schedule,5,'instant','custom','hand',undefined,undefined,undefined,undefined,method,undefined,20,undefined,undefined,false,undefined,method!=='none',undefined,hours||undefined);
 const fact={method,inFridge:method!=='none',recipe};
 assert.equal(context.madeFormulaMatches(fact,schedule,{prefHours:hours}),!recipe.protocolIssue);
 const shifted=utils.buildSchedule(start,new Date(+bake+12*H),[],22,45,'hand',styleKey,4);
 // A weighed direct dough holds its yeast: a substantially different exposure cannot be green with it. A made
 // preferment holds only its own dose, sized for its own window (yeast model, 19 Nov 2026); the final dough's
 // yeast is weighed at the mix for the dough's new path, so the same poolish or biga still fits.
 if(!recipe.protocolIssue&&styleKey!=='pan')assert.equal(context.madeFormulaMatches(fact,shifted,{prefHours:hours}),method!=='none','a weighed direct dough cannot be green with old yeast; a made preferment stays valid');
 // Round 113 (reason: a poolish made late was refused every plan on a dose sized for its planned hours): what is made is
 // judged by its own window of hours (`prefWindow`), as one started now; other flour or water is another preferment.
 if(recipe.preferment){const other=change=>({...fact,recipe:{...recipe,preferment:{...recipe.preferment,...change}}});
  assert.equal(context.madeFormulaMatches(other({prefYeastGrams:recipe.preferment.prefYeastGrams*1.2}),schedule,{prefHours:hours}),!recipe.protocolIssue);
  assert.equal(context.madeFormulaMatches(other({prefFlour:recipe.preferment.prefFlour+20}),schedule,{prefHours:hours}),false);}
 assert.deepEqual(fact.recipe,recipe,'checking never changes the used ingredients');
});

// Round 20 (critical 3): a dough mixed 25 minutes off the plan keeps a plan whose dose is within the readiness band.
test('a mixed dough fits a plan whose yeast is within the readiness band, not a third-decimal match',()=>{
 assert.ok(recordedYeastFits(1.2,1.2,YEAST_DOSE_B));
 assert.ok(recordedYeastFits(1.2,1.25,YEAST_DOSE_B),'4 % more yeast called for: budget 0.96');
 assert.ok(recordedYeastFits(1.2,1.1,YEAST_DOSE_B),'8 % less: budget 1.08');
 assert.ok(!recordedYeastFits(1.2,1.5,YEAST_DOSE_B),'25 % more: budget 0.82');
 assert.ok(!recordedYeastFits(1.2,0.9,YEAST_DOSE_B),'25 % less: budget 1.28');
});
