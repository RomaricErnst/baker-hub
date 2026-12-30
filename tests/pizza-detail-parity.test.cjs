const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),ts=require('typescript'),Module=require('node:module'),path=require('node:path');
const resolve=Module._resolveFilename;
Module._resolveFilename=function(request,...args){return resolve.call(this,request.endsWith('/auditedPizzaRecipes') ? path.join(__dirname,'../app/lib/auditedPizzaRecipes.ts') : request.startsWith('@/')?path.join(__dirname,'..',request.slice(2)):request,...args)};
require('./load-production.cjs');
require.extensions['.tsx']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},fileName:filename}).outputText,filename);
require.extensions['.ts']=require.extensions['.tsx'];
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const {PizzaIngredientDetails}=require('../app/components/ToppingSelector.tsx');
test('pizza detail gives one-pizza quantities and style-specific before/after instructions',()=>{
 const pizza={ingredients:[{id:'sauce',name:{en:'Sauce',fr:'Sauce'},bakeOrder:'before',bakeOrderByStyle:{pan:'after'},qtyPerPizza:{amount:40,unit:'g'},qtyMultiplierByStyle:{pan:1.5},prepNote:{en:'Base instruction',fr:'Instruction de base'},prepNoteByStyle:{pan:{en:'Add sauce stripes',fr:'Ajoutez des bandes de sauce'}}},{id:'cheese',name:{en:'Cheese',fr:'Fromage'},bakeOrder:'before',qtyPerPizza:{amount:100,unit:'g'}}]};
 for(const locale of ['en','fr']){
  const html=renderToStaticMarkup(React.createElement(PizzaIngredientDetails,{pizza,locale,styleKey:'pan'}));
  assert.ok(html.indexOf(locale==='fr'?'Fromage':'Cheese')<html.indexOf('Sauce'));
  assert.match(html,/60 g/);assert.match(html,/100 g/);
  assert.ok(html.includes(locale==='fr'?'Ajoutez des bandes de sauce':'Add sauce stripes'));
  assert.doesNotMatch(html,/Base instruction|Instruction de base|Alternatives/);
 }
});
test('preferment range retains exact one-point adjustment',()=>{
 const source=fs.readFileSync('app/components/PrefermentPicker.tsx','utf8');
 // Round 59: the style's own range (prefermentFlourPctFor: 10–60, the contemporary poolish 10–50), still one point a step.
 assert.match(source,/<input type="range"[^>]*min=\{flourPctMin\} max=\{flourPctMax\} step=\{1\}/);
});
test('pizza detail keeps close and quantity controls outside its bounded scrolling body',()=>{
 const {PizzaSheet}=require('../app/components/ToppingSelector.tsx');
 const pizza={id:'margherita',name:{en:'Margherita',fr:'Margherita'},ingredients:Array.from({length:30},(_,n)=>({id:String(n),name:{en:'Ingredient '+n,fr:'Ingrédient '+n},bakeOrder:'before',qtyPerPizza:{amount:10,unit:'g'}}))};
 const html=renderToStaticMarkup(React.createElement(PizzaSheet,{pizza,qty:1,locale:'en',onQtyChange:()=>{},onClose:()=>{}}));
 assert.match(html,/role="dialog" aria-modal="true"/);
 assert.match(html,/max-height:calc\(100dvh - 12px - env\(safe-area-inset-top, 0px\)\)/);
 assert.match(html,/data-pizza-detail-scroll="[^"]*" style="[^"]*min-height:0;overflow-y:auto/);
 assert.ok(html.indexOf('Close pizza details')<html.indexOf('data-pizza-detail-scroll'));
 assert.ok(html.indexOf('How many?')>html.indexOf('Ingredient 29'));
 assert.match(html,/touch-action:pan-y/);
});
test('French shopping references translate generic Italian delis without changing retailer names',()=>{
 const {ingredientHelpData}=require('../app/components/ToppingSelector.tsx');
 const item={whereToFind:{france:{shops:['Grand Frais','Italian delis','Monoprix']}}};
 assert.deepEqual(ingredientHelpData(item,'france','fr').shops,['Grand Frais','Épiceries italiennes','Monoprix']);
 assert.deepEqual(ingredientHelpData(item,'france','en').shops,['Grand Frais','Italian delis','Monoprix']);
});

test('large pizza quantities have a labelled numeric input in the detail sheet',()=>{
 const {PizzaSheet}=require('../app/components/ToppingSelector.tsx');
 const pizza={id:'margherita',name:{en:'Margherita',fr:'Margherita'},ingredients:[]};
 const html=renderToStaticMarkup(React.createElement(PizzaSheet,{pizza,qty:24,locale:'en',onQtyChange(){},onClose(){}}));
 assert.match(html,/<input[^>]*type="number"[^>]*aria-label="Quantity · Margherita"[^>]*value="24"/);
});

test('fresh finishing herbs are not sorted into the drain station merely for taking zero minutes',()=>{
 const PrepTab=require('../app/components/pizzaParty/PrepTab.tsx').default;
 for(const locale of ['en','fr']){
  const html=renderToStaticMarkup(React.createElement(PrepTab,{locale,selectedPizzas:{margherita:1},styleKey:'neapolitan',onGoToBake(){},onGoToShopping(){},onGoToPizzas(){}}));
  // Round 113 (B9): the groups are the work asked for; a herb only has to be taken out.
  const herbs=html.indexOf(locale==='fr'?'À ouvrir et sortir':'Open &amp; take out');
  assert.ok(herbs>=0);assert.ok(html.slice(herbs).includes(locale==='fr'?'Basilic':'Fresh basil'));
 }
});

test('catalogue offers one mortadella choice and topping copy does not impose Roman dough',()=>{
 const {CATALOGUE_PIZZAS,getPizzaById}=require('../app/lib/toppingDatabase.ts');
 const choices=CATALOGUE_PIZZAS.filter(p=>p.ingredients.some(i=>i.id==='mortadella'));
 assert.equal(choices.length,1);
 assert.ok(choices[0].compatibleStyles.includes('neapolitan'));
 assert.ok(choices[0].compatibleStyles.includes('roman'));
 const pizza=getPizzaById('prosciutto_stracciatella_romana');
 assert.doesNotMatch(JSON.stringify([pizza.name,pizza.story]),/Roman|romaine/);
});
// Round 133
test('counted toppings follow the grams bought: olives and thin slices as well as slices',()=>{
  const {spoonTotalNote:n}=require('../app/components/ToppingSelector.tsx');
  require('node:assert/strict').equal(n('8–10 olives',30,60,'g',true),'16–20 olives');require('node:assert/strict').equal(n('6–8 thin slices',60,120,'g',false),'12–16 thin slices');
  require('node:assert/strict').equal(n('6–8 tranches fines',60,120,'g',true),'12–16 tranches fines');require('node:assert/strict').equal(n('8–10 slices',60,180,'g',false),'24–30 slices');
});
