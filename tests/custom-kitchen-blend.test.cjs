const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
require('./load-production.cjs');
const {blendSuggestions}=require('../app/lib/blendSuggestions.ts');
const source=fs.readFileSync('app/[locale]/page.tsx','utf8');
const tree=ts.createSourceFile('page.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
function fn(name){let found;function visit(n){if(ts.isFunctionDeclaration(n)&&n.name?.text===name)found=n.getText(tree);ts.forEachChild(n,visit);}visit(tree);return ts.transpileModule(found,{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;}
test('new Custom bake confirms kitchen even when profile supplies all equipment',()=>{
 const context={presetSteps:[],setPresetSteps:()=>{},lastCustomCarryRef:{current:null},setLastKitchenTemp:()=>{},applyLastCustomCarry:()=>false,styleKey:'neapolitan',ovenType:'home_oven_standard',mixerType:'hand',customKitchenConfirmed:false,flourChosen:false,flourAnswered:false,archivedFlourNames:[],isUnleavened:false,yeastType:'instant'};
 assert.equal(vm.runInNewContext(fn('firstIncompleteStep')+'firstIncompleteStep(true)',context),3);
 context.customKitchenConfirmed=true;
 assert.equal(vm.runInNewContext(fn('firstIncompleteStep')+'firstIncompleteStep(true)',context),6);
});
test('equipment leads on to the next Custom step and settles the kitchen (Fridge & water is in Fine-tune since 14 Nov 2026)',()=>{
 let next,confirmed=false;
 const context={presetSteps:[],setPresetSteps:()=>{},lastCustomCarryRef:{current:null},setLastKitchenTemp:()=>{},applyLastCustomCarry:()=>false,styleKey:'neapolitan',customKitchenConfirmed:false,advancedHighestStep:10,CUSTOM_STEPS:[1,2,3,6,7,8,9].map(id=>({id})),flourChosen:false,flourAnswered:false,archivedFlourNames:[],markStepSettled:()=>{},nextUnanswered:()=>6,setAdvancedStep:v=>next=v,setAdvancedHighestStep:()=>{},setCustomKitchenConfirmed:v=>confirmed=v,suppressNextScrollRef:{current:false},scrollToStepTop:()=>{}};
 vm.runInNewContext(fn('nextCustomStep')+fn('advanceAdv')+'advanceAdv(3)',context);assert.equal(next,6);assert.equal(confirmed,true);
 // Round 55 (owner): from Equipment on, forward is the next page in order, never a jump past a page once seen.
 next=undefined;vm.runInNewContext(fn('nextCustomStep')+'globalThis.r=[nextCustomStep(6),nextCustomStep(7),nextCustomStep(8)]',context);assert.equal(JSON.stringify(context.r),'[7,8,9]');
});
test('blend suggestions have a purpose, vary by style and do not strengthen already strong flour',()=>{
 const base={flour1:'pizza00',flour2:null,ratio1:100,w1:260};
 assert.ok(blendSuggestions('neapolitan',base).some(s=>s.id==='caputo_manitoba'));
 assert.ok(!blendSuggestions('neapolitan',{...base,w1:380}).some(s=>s.id==='caputo_manitoba'));
 assert.equal(blendSuggestions('batbout',base)[0].percent,33);
 assert.equal(blendSuggestions('baguette',base)[0].percent,5);
 assert.ok(blendSuggestions('pain_levain',base).some(s=>s.id==='celnat_seigle_t130'));
 assert.deepEqual(blendSuggestions('unknown',base),[]);
 assert.ok(!blendSuggestions('pain_levain',{...base,flour1:'rye'}).some(s=>s.id==='celnat_seigle_t130'));
});
// Round 46 (A): flour 1 is no longer edited apart from its blend. The baker's flours are cards that show every
// component; another flour is that flour alone (singleFlour) and a blend is made on its own page.
test('flour editing identifies the target and cancellation does not commit a blend',()=>{
 const picker=fs.readFileSync('app/components/FlourPicker.tsx','utf8');
 // Round 51 (2): the separate "Another flour or blend" page is gone; the ticked card offers "Blend with another flour".
 // Round 55 (owner): every row of the blend editor has Change and Remove ("Change flour 2" is gone).
 for(const label of ['removeBlendFlour','Blend with another flour','Make a blend','Change the blend'])assert.ok(picker.includes(label),label);
 // Round 64 (owner): "Use this blend" is gone (the blend applies live; it only returned to the list).
 assert.ok(!picker.includes('data-use-blend'));
 assert.ok(picker.includes('const additionRatio = (id: string) => blend.flour2 ? blend.ratio1'));
 // Round 120 (C3): the entry's blend is built by blendOfEntry (its card asks the planner with it), then replaces as before.
 assert.ok(picker.includes('replaceWith(blendOfEntry(f, statedW))')); // round 86 (B): a catalogue pick replaces through replaceWith (the replaced selection is kept)
 assert.ok(picker.includes('name !== blend.brandProduct && name !== blend.customFlour2Name'));
});
