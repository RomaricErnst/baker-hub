const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const {data}=require('./load-production.cjs');
const {getBreadProtocol}=require('../app/utils/breadProfiles.ts');
const source=fs.readFileSync('app/[locale]/page.tsx','utf8');
const tree=ts.createSourceFile('page.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
const wanted=new Set(['compactPiadina','enrichedDirectOnly','directMethodOnly','showPrefermentChoice','levainStyle','levainCustom','levainPrefCustom','starterStepValue','SIMPLE_STEPS','CUSTOM_STEPS']),pieces=[];
function visit(node){
 if(ts.isVariableDeclaration(node)&&ts.isIdentifier(node.name)&&wanted.has(node.name.text))pieces.push('const '+node.getText(tree)+';');
 if(ts.isFunctionDeclaration(node)&&['nextUnanswered','stepAnswered'].includes(node.name?.text))pieces.push(node.getText(tree));
 ts.forEachChild(node,visit);
}visit(tree);
const compiled=ts.transpileModule('const totalFlourTarget=undefined;\n'+pieces.join('\n')+'\n({simple:SIMPLE_STEPS,custom:CUSTOM_STEPS,nextUnanswered})',{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
function model(isUnleavened,styleKey=isUnleavened?'piadina':'baguette'){ 
 return vm.runInNewContext(compiled,{confirmed:()=>false /* round 50 (10): the Flour row reads a default taken on its step */,presetSteps:[],setPresetSteps:()=>{},lastCustomCarryRef:{current:null},setLastKitchenTemp:()=>{},applyLastCustomCarry:()=>false,displayWeight:require('../app/utils/units.ts').displayWeight,displayTemp:require('../app/utils/units.ts').displayTemp,formatPercent:require('../app/utils/units.ts').formatPercent,cToDisplay:require('../app/utils/units.ts').cToDisplay,tempUnit:require('../app/utils/units.ts').tempUnit,fridgeTemp:6,units:'metric',locale:'en',isLevainStyle:data.isLevainStyle,planningMode:'last_fed',lastFedAge:null,knownPeakTime:null,starterLocation:'rt',prefStartTime:null,isUnleavened,fr:false,styleKey,tab:'simple',breadProtocol:getBreadProtocol(styleKey),styleDisplayName:key=>key,qtyChosen:true,numItems:4,itemWeight:140,ovenType:isUnleavened?'griddle':'standard_bread',mixerType:'hand',ovenDisplayName:'Equipment',localName:o=>o?.name??null,MIXER_TYPES:data.MIXER_TYPES,profileFields:new Set(),kitchenTemp:22,HUMIDITY_LABEL:{normal:'normal'},humidity:'normal',yeastType:'instant',enrichedDirectOnly:false,YEAST_TYPES:data.YEAST_TYPES,t:key=>key,bakeType:'bread',eatTime:null,startTime:new Date(),formatTime:()=>'',locale:'en',blocks:[],flourChosen:false,recipeGenerated:false,archivedFlourNames:[],flourSummary:()=>'',prefermentChosen:true,prefermentType:'none',PREFERMENT_TYPES:data.PREFERMENT_TYPES,manualHydration:undefined,advancedRecipe:null,ALL_STYLES:data.ALL_STYLES});
}
test('unleavened Simple and Custom setup skip yeast/preferment without breaking forward navigation',()=>{
 const {simple,custom,nextUnanswered}=model(true);
 assert.deepEqual(Array.from(simple,s=>s.id),[1,2,3,7]);
 assert.deepEqual(Array.from(custom,s=>s.id),[1,2,3,6,10,9]); // Fridge & water lives in Fine-tune (14 Nov 2026)
 assert.equal(nextUnanswered(simple,3,4),7);
 assert.equal(nextUnanswered(custom,3,5),6); // flour remains an explicit Custom choice
 const flourConfirmed=custom.map(s=>s.id===6?{...s,value:'chosen wheat flour'}:s);
 assert.equal(nextUnanswered(flourConfirmed,6,7),10); // fine-tune before rest/cook, no hidden method gap
});
test('Simple groups yeast into Kitchen while Custom retains yeast and preferment pages',()=>{
 const {simple,custom}=model(false);
 assert.deepEqual(Array.from(simple,s=>s.id),[1,2,3,7]);assert.ok(custom.some(s=>s.id===7));assert.ok(custom.some(s=>s.id===8));
 assert.match(simple.find(s=>s.id===3).value,/Instant/);
});

test('fixed direct formulas remove the method from progress, review and both navigation directions',()=>{
 for(const style of ['brioche','pain_viennois','bagel','pita','greek_pita','kebab_bread','batbout','laffa','pan_bagnat']){
  const {custom,nextUnanswered}=model(false,style);
  assert.deepEqual(Array.from(custom,s=>s.id),[1,2,3,6,7,10,9],style);
  assert.equal(nextUnanswered(custom,7,7),10,style+' forward');
  assert.equal(custom[custom.findIndex(s=>s.id===9)-1].id,10,style+' back');
 }
 for(const style of ['baguette','focaccia','ciabatta','panuozzo','neapolitan'])assert.ok(model(false,style).custom.some(s=>s.id===8),style+' keeps real choice');
});

test('quantity has no separate timing editor; schedule remains the timing authority',()=>{
 assert.doesNotMatch(source,/chooseEarlyBakeTime|Preferred baking time \(optional\)|Horaire de cuisson souhaité \(facultatif\)/);
 assert.match(source,/const handleScheduleChange/);
 const quantity=source.slice(source.indexOf('<PrototypeQuantityPicker'),source.indexOf('</BottomActions>',source.indexOf('<PrototypeQuantityPicker')));
 assert.doesNotMatch(quantity,/setEatTime|setStartTime/);
});
