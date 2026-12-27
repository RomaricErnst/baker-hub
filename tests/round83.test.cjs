// Round 83 (20 Dec 2026, owner-approved spec "the Recipe's errands in the navigator's order"): two compact rows between
// the ingredients and Key times, the Pizza menu (Fillings for breads with fillings) then the Shopping list, each with one
// status line from one source (`menuStatus`, `shoppingStatus` in app/utils/errandStatus.ts) that "Your bake" reads too;
// round 76's toppings button and the shopping link under Key times are gone; a ticked shopping line whose amount went up
// reads unticked with a quiet "+100 g". Display and navigation only: no engine file changes.
const {test}=require('node:test'),a=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const resolve=Module._resolveFilename;
Module._resolveFilename=function(r,...x){return resolve.call(this,r.startsWith('@/')?path.join(__dirname,'..',r.slice(2)):r,...x);};
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,resolveJsonModule:true},fileName:f}).outputText,f);
require.extensions['.ts']=compile;require.extensions['.tsx']=compile;
const {menuStatus,shoppingStatus,shoppingCoverage}=require('../app/utils/errandStatus.ts');
const {shopMeasure,amountMeasure,growthMark}=require('../app/utils/shopAmount.ts');
const copy=require('../app/utils/setupCopy.ts');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const page=read('app/[locale]/page.tsx'),nav=read('app/components/BakeNavigator.tsx'),shop=read('app/components/ToppingSelector.tsx'),css=read('app/globals.css'),session=read('app/lib/session.ts');
const code=s=>s.split('\n').filter(l=>!/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
const NB='\u00a0';
const pz=(fr,count,picks)=>({fr,pizza:true,count,picks});
const M={name:'Margherita',qty:2},MA={name:'Marinara',qty:2};

test('1: the Pizza menu status, every state, EN/FR', () => {
  a.deepEqual(menuStatus(pz(false,4,[])),['Optional · Choose your pizzas']);
  a.deepEqual(menuStatus(pz(true,4,[])),['Facultatif · Choisir les pizzas']);
  a.deepEqual(menuStatus(pz(false,1,[])),['Optional · Choose your pizza']);
  a.deepEqual(menuStatus(pz(true,1,[])),['Facultatif · Choisir la pizza']);
  a.deepEqual(menuStatus(pz(false,4,[M])),['2 of 4 pizzas chosen']);
  a.deepEqual(menuStatus(pz(true,4,[M])),['2 sur 4 pizzas choisies']);
  // Round 85 (owner E): one pizza agrees, « 1 pizza sur 4 choisie ».
  a.deepEqual(menuStatus(pz(true,4,[{name:'Margherita',qty:1}])),['1 pizza sur 4 choisie']);
  // All picked: the short menu where it fits, else the count (FitLine picks the first that fits one line).
  a.deepEqual(menuStatus(pz(false,4,[M,MA])),[`2${NB}×${NB}Margherita · 2${NB}×${NB}Marinara`,'4 of 4 pizzas chosen']);
  a.deepEqual(menuStatus(pz(true,4,[M,MA])),[`2${NB}×${NB}Margherita · 2${NB}×${NB}Marinara`,'4 sur 4 pizzas choisies']);
  a.deepEqual(menuStatus(pz(false,1,[{name:'Margherita',qty:1}])),[`1${NB}×${NB}Margherita`,'1 of 1 pizza chosen']);
  // Over-picked: the navigator's words since round 23 ("9 pizzas for 8 balls").
  a.deepEqual(menuStatus(pz(false,4,[M,MA,{name:'Diavola',qty:1}])),['5 pizzas for 4 balls']);
  a.deepEqual(menuStatus(pz(true,4,[M,MA,{name:'Diavola',qty:1}])),['5 pizzas pour 4 pâtons']);
});

test('1: breads with fillings read "Fillings" states; a loaf without fillings has no row', () => {
  a.deepEqual(menuStatus({fr:false,pizza:false,count:2,picks:[],breadPicked:false}),['Optional · Choose fillings']);
  a.deepEqual(menuStatus({fr:true,pizza:false,count:2,picks:[],breadPicked:false}),['Facultatif · Choisir les garnitures']);
  a.deepEqual(menuStatus({fr:false,pizza:false,count:2,picks:[],breadPicked:true}),['Fillings chosen']);
  a.deepEqual(menuStatus({fr:true,pizza:false,count:2,picks:[],breadPicked:true}),['Garnitures choisies']);
  a.match(page,/const menuRowName=bakeType==='pizza'\?pizzaMenuName\(fr,numItems\):\(fr\?'Garnitures':'Fillings'\);/);
  // The row is drawn only where the bake offers fillings (pizza, or a FILLINGS_BREADS loaf).
  a.match(page,/\{fillingsStep&&errandRow\('menu',menuRowName,menuStatusAll,/);
});

test('1: the Shopping list status: coverage, then the time cue, which shortens and goes', () => {
  a.equal(shoppingCoverage({...pz(false,4,[]),fillings:true}),'Dough ingredients only');
  a.equal(shoppingCoverage({...pz(true,4,[]),fillings:true}),'Pâte seulement');
  a.equal(shoppingCoverage({...pz(false,4,[M]),fillings:true}),'Dough for 4 pizzas · Toppings for 2');
  a.equal(shoppingCoverage({...pz(true,4,[M]),fillings:true}),'Pâte pour 4 pizzas · Garnitures pour 2');
  a.equal(shoppingCoverage({...pz(false,4,[M,MA]),fillings:true}),'Dough and toppings for all 4 pizzas');
  a.equal(shoppingCoverage({...pz(true,4,[M,MA]),fillings:true}),'Pâte et garnitures pour les 4 pizzas');
  a.equal(shoppingCoverage({...pz(false,2,[M]),fillings:true}),'Dough and toppings for both pizzas');
  a.equal(shoppingCoverage({...pz(false,1,[{name:'Margherita',qty:1}]),fillings:true}),'Dough and toppings for your pizza');
  a.equal(shoppingCoverage({...pz(false,4,[M,MA,{name:'Diavola',qty:1}]),fillings:true}),'Dough for 4 pizzas · Toppings for 5');
  a.equal(shoppingCoverage({fr:false,pizza:false,count:2,picks:[],breadPicked:true,fillings:true}),'Dough and fillings');
  a.equal(shoppingCoverage({fr:true,pizza:false,count:2,picks:[],breadPicked:false,fillings:true}),'Pâte seulement');
  a.equal(shoppingCoverage({fr:false,pizza:false,count:2,picks:[],fillings:false}),'Dough ingredients');
  a.equal(shoppingCoverage({fr:true,pizza:false,count:2,picks:[],fillings:false}),'Ingrédients de la pâte');
  a.deepEqual(shoppingStatus({...pz(false,4,[]),fillings:true,cues:['Shop today']}),['Dough ingredients only · Shop today','Dough ingredients only']);
  a.deepEqual(shoppingStatus({...pz(true,4,[]),fillings:true,cues:['aujourd’hui']}),['Pâte seulement · aujourd’hui','Pâte seulement']);
  a.deepEqual(shoppingStatus({...pz(false,4,[M]),fillings:true,cues:['Shop by Wed evening','By Wed evening','By Wed']}),
    ['Dough for 4 pizzas · Toppings for 2 · Shop by Wed evening','Dough for 4 pizzas · Toppings for 2 · By Wed evening','Dough for 4 pizzas · Toppings for 2 · By Wed','Dough for 4 pizzas · Toppings for 2']);
  // Once preparation has begun there is no cue: the coverage alone.
  a.deepEqual(shoppingStatus({...pz(false,4,[M,MA]),fillings:true,cues:[]}),['Dough and toppings for all 4 pizzas']);
  // The cue keeps round 76's states (planCue: shop | check | begun).
  a.match(page,/const planCue=\(\(\)=>\{/);
  a.match(page,/return \{state:'check',cues:\[fr\?'Vérifier les ingrédients':'Check ingredients'\]/);
  a.match(page,/if\(begun\)return \{state:'begun',cues:\[\],lines:null\}/);
  a.match(page,/cues:shopCues\}/); // round 113 (B10)
});

test('1, 3: the rows sit before Key times; the toppings button and the link under the heading are gone', () => {
  const c=code(page);
  a.match(c,/\{errands\}\n\s*<div data-plan-header/);
  a.doesNotMatch(c,/data-plan-cue-shop[^\n]*FitLine as="span" variants=\{variants\} style=\{\{textDecoration:'underline'/);
  a.doesNotMatch(c,/SECONDARY_CTA,margin:'4px 0 12px'/);
  a.doesNotMatch(c,/toppingsRowLabel|toppingsRowDetail|pizzaMenuRowLabel|fillingsRowLabel|fillingsRowDetail/);
  a.equal(copy.toppingsRowLabel,undefined);a.equal(copy.toppingsRowDetail,undefined);a.equal(copy.pizzaMenuRowLabel,undefined);
  // One row: a 44 px button with the name, one status line (wraps rather than cut) and ›.
  // Round 85 (owner E): 48 px rows (47 inside the hairline).
  a.match(css,/\.bh-errand-row \{[^}]*min-height:48px/);
  a.match(page,/<FitLine key=\{variants\.join\('\|'\)\} as="span" wrapLast data-errand-status=""/);
  a.match(page,/<span aria-hidden="true" className="bh-errand-go"><Arrow\/><\/span>/); // round 114: the arrow is drawn, not typed
  // 4: the footer is unchanged.
  a.match(page,/data-edit-choices aria-label=\{fr\?'Modifier mes choix':'Edit choices'\}/);
  a.match(page,/oneLineCta\(`\$\{\(fr\?'Préparation':'Preparation'\)\} →`\)/);
});

test('2: Your bake reads the same status strings', () => {
  a.match(page,/status:menuStatusAll,active:browsingFillings/);
  a.match(page,/shoppingStatus=\{recipeGenerated\?shoppingStatusVariants:undefined\}/);
  a.match(nav,/sub:recipeMeal\.status\?\?/);
  a.match(nav,/sub:shoppingStatus\?\?/);
  a.match(nav,/Array\.isArray\(part\.sub\)\?<FitLine key=\{part\.sub\.join\('\|'\)\} as="span" wrapLast variants=\{part\.sub\}\/>/);
});

test('5: a ticked line whose amount went up reads unticked, with a quiet mark', () => {
  a.equal(shopMeasure(100,'g'),100);a.equal(shopMeasure(101,'g'),125);a.equal(shopMeasure(99,'g'),100);a.equal(shopMeasure(95,'g'),100);
  a.equal(shopMeasure(2.2,'slices'),3);a.equal(shopMeasure(1.2,'tbsp'),1);a.equal(shopMeasure(3,'drizzle'),2);
  a.deepEqual(amountMeasure('1,056 g','en'),{value:1056,unit:'g'});
  a.deepEqual(amountMeasure('1\u202f056 g','fr'),{value:1056,unit:'g'});
  a.deepEqual(amountMeasure('3,1 g','fr'),{value:3.1,unit:'g'});
  a.deepEqual(amountMeasure('3 ⅛ tsp table salt · 19 g','en'),{value:19,unit:'g'});
  a.equal(amountMeasure('≈ ⅓ tsp','en'),undefined);
  a.equal(growthMark(100,'g','en'),`+100${NB}g`);
  a.equal(growthMark(100,'g','fr'),`+100${NB}g`);
  a.equal(growthMark(2,'slices','en'),`+2${NB}slices`);
  a.equal(growthMark(0.5,'tbsp','fr'),`+½${NB}c. à soupe`);
  // The list: shown ticked only when the amount has not grown since the tick; a tap re-ticks at the new amount.
  a.match(shop,/const shownTicked = \(id: string, amount: number \| undefined\) => !!ticked\[id\] && grewBy\(id, amount\) === 0;/);
  a.match(shop,/if \(grewBy\(id, amount\) > 0\) \{ setTickAmounts\(prev => \(\{ \.\.\.prev, \[id\]: amount! \}\)\); return; \}/);
  a.match(shop,/`\$\{storagePrefix\}_shop_tick_amounts_v1`/);
  // The amounts travel with the ticks (session snapshot, previous bake) and are cleared with them.
  a.match(session,/shopTickAmounts\?: Record<string, number>/);
  a.match(session,/'bh_shop_tick_amounts_v1'/);
  const removals=(page.match(/localStorage\.removeItem\('bh_shop_ticks_v1'\);\n\s*localStorage\.removeItem\('bh_shop_tick_amounts_v1'\);/g)??[]).length;
  a.equal(removals,2);
});
