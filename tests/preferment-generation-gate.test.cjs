const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const source=fs.readFileSync('app/[locale]/page.tsx','utf8');
const declaration=source.match(/const commercialPrefermentPlanReady =[\s\S]*?;/)[0];
function ready(tab,yeastType,prefermentType,prefermentValidity){return vm.runInNewContext(declaration+'\ncommercialPrefermentPlanReady',{tab,yeastType,prefermentType,prefermentValidity});}
test('only current validated commercial preferment permits generation, direct and levain remain available',()=>{
 for(const tab of ['simple','custom'])for(const method of ['poolish','biga']){
  assert.equal(ready(tab,'instant',method,{type:method,valid:false}),false);
  assert.equal(ready(tab,'instant',method,{type:method,valid:true}),true);
  assert.equal(ready(tab,'instant',method,{type:'none',valid:true}),false);
 }
 for(const [tab,yeast,method] of [['custom','instant','none'],['custom','sourdough','levain'],['simple','instant','none']])assert.equal(ready(tab,yeast,method,{type:'none',valid:false}),true);
});
test('direct generate call returns to planner when commercial preferment is invalid',()=>{
 const tree=ts.createSourceFile('page.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);let handler;
 function visit(node){if(ts.isFunctionDeclaration(node)&&node.name?.text==='handleGenerate')handler=node.getText(tree);ts.forEachChild(node,visit);}visit(tree);
 const calls=[],context={execution:undefined,mixExecution:undefined,completedMixAt:undefined,planSearchingRef:{current:false},canGenerate:true,schedule:undefined,scheduleCandidateValid:true,scheduleEditing:false,tab:'custom',styleKey:'neapolitan',commercialPrefermentPlanReady:false,scrollToStepTop(){}};
 for(const name of ['setActiveTab','setSetupOverview','setAdvancedStep'])context[name]=value=>calls.push([name,value]);
 vm.runInNewContext(ts.transpileModule(handler+'\nhandleGenerate()',{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText,context);
 assert.deepEqual(calls,[['setActiveTab','setup'],['setSetupOverview',false],['setAdvancedStep',9]]);
 // Evaluate the real button gate, independently of operand ordering. A
 // valid recipe must not bypass the current commercial-preferment check.
 const generateGate=source.match(/const canGenerate =[\s\S]*?;/)[0];
 for(const tab of ['simple','custom'])for(const commercialPrefermentPlanReady of [false,true])for(const protocolIssue of [undefined,'method','equipment','timing']){
  const allowed=vm.runInNewContext(generateGate+'\ncanGenerate',{schedule:undefined,scheduleCandidateValid:true,scheduleEditing:false,tab,commercialPrefermentPlanReady,starterPlanReady:true,unsupportedEnrichedMethod:false,flourChosen:false,archivedFlourNames:[],simpleRequiredDone:true,customRequiredDone:true,recipe:{protocolIssue},advancedRecipe:{protocolIssue}});
  assert.equal(allowed,commercialPrefermentPlanReady && !protocolIssue,`${tab}: commercial=${commercialPrefermentPlanReady}, protocol=${protocolIssue}`);
 }
});

test('accepted schedule edits persist immediately; changed dates revoke restore exemption',()=>{
 assert.equal((source.match(/onChange=\{handleScheduleChange\}/g)||[]).length,2);
 const declaration=source.match(/const handleScheduleChange =[\s\S]*?\n  };/)[0];
 const compiled=ts.transpileModule(declaration+'\nhandleScheduleChange(st,et,bl,options)',{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
 const restoredDate=new Date('2030-04-03T18:00Z');
 for(const changed of [false,true])for(const preservePlan of [false,true]){
  const clears=[],markers=[],saved=[];
  const context={execution:undefined,planExecution:undefined/* round 113 */,mixExecution:undefined,completedMixAt:undefined,recipeGenerated:false,protocolStale:false,isRestoringRef:{current:false},sessionRestored:true,eatTime:restoredDate,et:new Date(+restoredDate+(changed?3600000:0)),st:new Date(),bl:[],options:{preservePlan},repairKey:()=> 'accepted-key',setAcceptedScheduleRepair:v=>markers.push(v),setSessionRestored:v=>clears.push(v),setStartTime:()=>{},setEatTime:()=>{},setBlocks:()=>{}};
  context.buildSessionPayload=overrides=>overrides;
  context.saveSession=value=>saved.push(value);
  vm.runInNewContext(compiled,context);
  assert.equal(saved.length,preservePlan?1:0);
  if(preservePlan){assert.equal(saved[0].startTime,+context.st);assert.equal(saved[0].eatTime,+context.et);}
  assert.equal(clears.length,changed?1:0);
  assert.deepEqual(markers,[preservePlan?'accepted-key':null]);
 }
 assert.equal((source.match(/savedPrefOffsetHours=\{prefOffsetH\}/g)||[]).length,2);
 assert.equal((source.match(/savedPrefGoesInFridge=\{prefGoesInFridge\}/g)||[]).length,2);
});


test('direct generate call sends unsupported bread protocols back to the relevant choice',()=>{
 const tree=ts.createSourceFile('page.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);let handler;
 function visit(node){if(ts.isFunctionDeclaration(node)&&node.name?.text==='handleGenerate')handler=node.getText(tree);ts.forEachChild(node,visit);}visit(tree);
 const code=ts.transpileModule(handler+'\nhandleGenerate()',{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
 for(const tab of ['simple','custom'])for(const protocolIssue of ['equipment','method','timing']){
  const calls=[],context={execution:undefined,mixExecution:undefined,completedMixAt:undefined,planSearchingRef:{current:false},canGenerate:true,schedule:undefined,scheduleCandidateValid:true,scheduleEditing:false,tab,styleKey:'bagel',commercialPrefermentPlanReady:true,recipe:{protocolIssue},advancedRecipe:{protocolIssue},scrollToStepTop(){}};
  for(const name of ['setActiveTab','setSetupOverview','setActiveStep','setAdvancedStep'])context[name]=value=>calls.push([name,value]);
  vm.runInNewContext(code,context);
  const next=protocolIssue==='equipment'?3:protocolIssue==='timing'?(tab==='custom'?9:7):(tab==='custom'?7:6);
  assert.deepEqual(calls,[['setActiveTab','setup'],['setSetupOverview',false],[tab==='custom'?'setAdvancedStep':'setActiveStep',next]]);
 }
});

test('known peak timing conflict blocks both new and previously generated sourdough plans',()=>{
 const declaration=source.match(/const starterPlanReady =[\s\S]*?;/)[0];
 for(const recipeGenerated of [false,true]) for(const starterTimingValid of [false,true]) {
  assert.equal(vm.runInNewContext(declaration+'\nstarterPlanReady',{yeastType:'sourdough',recipeGenerated,starterTimingValid,starterEvents:[{kind:'known_peak'}],planningMode:'know_peak',knownPeakTime:new Date()}),starterTimingValid);
 }
 const tree=ts.createSourceFile('page.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);let handler;
 function visit(node){if(ts.isFunctionDeclaration(node)&&node.name?.text==='handleGenerate')handler=node.getText(tree);ts.forEachChild(node,visit);}visit(tree);
 const code=ts.transpileModule(handler+'\nhandleGenerate()',{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
 for(const recipeGenerated of [false,true]) {
  const calls=[],context={execution:undefined,mixExecution:undefined,completedMixAt:undefined,planSearchingRef:{current:false},canGenerate:true,schedule:undefined,scheduleCandidateValid:true,scheduleEditing:false,flourChosen:false,tab:'simple',styleKey:'pain_levain',commercialPrefermentPlanReady:true,recipe:{},yeastType:'sourdough',starterEqualWeightsConfirmed:true,starterTimingValid:false,recipeGenerated,starterEvents:[{kind:'known_peak'}],scrollToStepTop(){}};
  for(const name of ['setActiveTab','setSetupOverview','setActiveStep'])context[name]=value=>calls.push([name,value]);
  vm.runInNewContext(code,context);
  assert.deepEqual(calls,[['setActiveTab','setup'],['setSetupOverview',false],['setActiveStep',7]]);
 }
});

test('whole-plan validation gates generation in both modes and directs invalid plans back to scheduling',()=>{
 const gate=source.match(/const canGenerate =[\s\S]*?;/)[0];
 const tree=ts.createSourceFile('page.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);let handler;
 function visit(node){if(ts.isFunctionDeclaration(node)&&node.name?.text==='handleGenerate')handler=node.getText(tree);ts.forEachChild(node,visit);}visit(tree);
 const code=ts.transpileModule(handler+'\nhandleGenerate()',{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
 for(const tab of ['simple','custom'])for(const method of ['none','poolish','biga','levain'])for(const scheduleCandidateValid of [false,true])for(const scheduleEditing of [false,true]){
  const context={customStarterStepId:null,starterStateDescribed:true,execution:undefined,mixExecution:undefined,completedMixAt:undefined,schedule:undefined,tab,prefermentType:method,yeastType:method==='levain'?'sourdough':'instant',scheduleCandidateValid,scheduleEditing,commercialPrefermentPlanReady:true,starterPlanReady:true,unsupportedEnrichedMethod:false,flourChosen:false,archivedFlourNames:[],simpleRequiredDone:true,customRequiredDone:true,recipe:{},advancedRecipe:{}};
  const allowed=vm.runInNewContext(gate+'\ncanGenerate',context);
  assert.equal(allowed,scheduleCandidateValid&&!scheduleEditing,`${tab}/${method}: valid=${scheduleCandidateValid}, editing=${scheduleEditing}`);
  if(!allowed){
   const calls=[];Object.assign(context,{planSearchingRef:{current:false},generationBlocker:undefined,styleKey:'neapolitan',scrollToStepTop(){},openSetupStep(step){calls.push(['setActiveTab','setup'],['setSetupOverview',false],[tab==='custom'?'setAdvancedStep':'setActiveStep',step]);}});
   for(const name of ['setActiveTab','setSetupOverview','setActiveStep','setAdvancedStep'])context[name]=value=>calls.push([name,value]);
   vm.runInNewContext(code,context);
   assert.deepEqual(calls,[['setActiveTab','setup'],['setSetupOverview',false],[tab==='custom'?'setAdvancedStep':'setActiveStep',tab==='custom'?9:7]]);
  }
 }
 const nextOverrides=[];
 function findOverrides(node){
  if(ts.isJsxAttribute(node)&&node.name.getText(tree)==='nextOverride'&&node.initializer?.expression?.getText(tree).includes('scheduleCandidateValid'))nextOverrides.push(node.initializer.expression.getText(tree));
  ts.forEachChild(node,findOverrides);
 }findOverrides(tree);
 assert.equal(nextOverrides.length,2);
 for(const expression of nextOverrides)for(const scheduleCandidateValid of [false,true])for(const scheduleEditing of [false,true]){
  const code=ts.transpileModule('globalThis.result=('+expression+');',{compilerOptions:{target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.React}}).outputText;
  const context={execution:undefined,mixExecution:undefined,completedMixAt:undefined,schedule:undefined,scheduleCandidateValid,scheduleEditing,simpleDecisionPending:false,customDecisionPending:false,simpleClashCardBar:false,customClashCardBar:false,recipeGenerated:false,bakeTimeOnly:false,customQuestionOnly:false,rebakeFinishes:false,eatTime:null,setBakeTimeQuestion(){},setPlanDetail(){},setupReturnLabel:'Retour à la recette',backToGoodPlanButton:{type:'button',props:{'data-back-to-good-plan':true},children:['Retour à la recette']},simpleOrganisationFlow:{generateLabel:'Générer ma recette'},customOrganisationFlow:{steps:[{id:9,chip:'Heure de cuisson'}],generateLabel:'Créer ma recette'},nextCustomStep:()=>9,collectingBakeTime:false,customStarterStepId:null,starterStateDescribed:true,eatTime:new Date(),fr:true,NEXT_CTA:{},React:{createElement:(type,props,...children)=>({type,props,children})}};
  vm.runInNewContext(code,context);
  if(scheduleEditing)assert.equal(context.result,null);
  else if(scheduleCandidateValid)assert.equal(context.result,undefined);
  else if(expression.includes('customDecisionPending')){
   // Custom: never a button that only scrolls; the next step waits, with the reason.
   assert.equal(context.result.type,'div');
   const [hint,button]=context.result.children.filter(child=>child&&typeof child==='object');
   assert.equal(hint.type,'p');assert.equal(hint.children[0],'Ajustez le planning ci-dessus pour continuer.');
   assert.equal(button.type,'button');assert.equal(button.props.disabled,true);assert.equal(button.children[0],'Créer ma recette');
  }
  else {
   // Simple without a decision card: the next step waits with the reason too; no button that only scrolls.
   {const [hint,button]=context.result.children.filter(child=>child&&typeof child==='object');
    assert.equal(context.result.type,'div');assert.equal(hint.children[0],'Ajustez le planning ci-dessus pour continuer.');assert.equal(button.props.disabled,true);}
   // Simple with its decision card shown, before the recipe: the next step waits, disabled, with the reason.
   Object.assign(context,{simpleDecisionPending:true,recipeGenerated:false,simpleOrganisationFlow:{generateLabel:'Créer ma recette'}});
   vm.runInNewContext(code,context);
   assert.equal(context.result.type,'div');
   const [hint,button]=context.result.children.filter(child=>child&&typeof child==='object');
   assert.equal(hint.children[0],'Choisissez une des options ci-dessus.');
   assert.equal(button.props.disabled,true);assert.equal(button.props.onClick,undefined);
   assert.equal(button.children[0],'Créer ma recette');
   // A generated recipe: the bar is always a way back to it (18 Nov 2026 retention), never a disabled button.
   Object.assign(context,{recipeGenerated:true});
   vm.runInNewContext(code,context);
   assert.equal(context.result,context.backToGoodPlanButton);
   // Round 9 (bug G footnote): with the card open the forward slot is empty; the way back is the bar's back control.
   Object.assign(context,{simpleClashCardBar:true});
   vm.runInNewContext(code,context);
   assert.ok(context.result&&context.result!==context.backToGoodPlanButton&&!(context.result.children||[]).some(Boolean),'an empty forward slot');
   Object.assign(context,{simpleDecisionPending:false,recipeGenerated:false,simpleClashCardBar:false});
  }
 }

});

test('scheduler reports canonical committed validation including after actual preparation',()=>{
 const picker=fs.readFileSync('app/components/SchedulePicker.tsx','utf8');
 const declaration=picker.match(/const currentCandidateValid=[^;]+;/)[0];
 const effect=picker.match(/useEffect\(\(\)=>\{onScheduleValidityChange\?\.\(currentCandidateValid\);\},\[currentCandidateValid,onScheduleValidityChange\]\);/)[0];
 for(const startTimeInPast of [false,true])for(const valid of [false,true]){
  const values=[];
  vm.runInNewContext(declaration+effect,{startTimeInPast,currentCandidate:{valid},onScheduleValidityChange:value=>values.push(value),useEffect:callback=>callback()});
  assert.deepEqual(values,[valid]);
 }
});
