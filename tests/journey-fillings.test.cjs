const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),ts=require('typescript');
require('./load-production.cjs');
require.extensions['.tsx']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},fileName:filename}).outputText,filename);
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const Invitation=require('../app/components/FillingsInvitation.tsx').default;
const Coverage=require('../app/components/pizzaParty/SelectionCoverage.tsx').default;
const render=(component,props)=>renderToStaticMarkup(React.createElement(component,props));

test('empty invitation is one accessible optional button without introductory reading',()=>{
  for(const fr of [true,false])for(const pizza of [true,false]){
    const html=render(Invitation,{fr,pizza,styleKey:pizza?'neapolitan':'baguette',count:4,selectedCount:0,onChoose:()=>{},compact:true});
    assert.equal((html.match(/<button/g)||[]).length,1);
    assert.doesNotMatch(html,/<h2|<p>/);
    assert.match(html,fr?/Ajouter des garnitures — facultatif/:pizza?/Add toppings — optional/:/Add fillings — optional/);
    assert.match(html,/min-height:44px/);
  }
});

test('bread serving count never becomes a fraction of loaf count',()=>{
  for(const fr of [true,false]){
    const html=render(Invitation,{fr,pizza:false,styleKey:'baguette',count:4,selectedCount:6,onChoose:()=>{},compact:true});
    assert.match(html,fr?/6 portions/:/6 servings/);
    assert.doesNotMatch(html,/sur 4|out of 4|of 4|exceeds|dépasse/);
  }
});

test('pizza partial and excess selections remain explicit; no toppings is not a warning',()=>{
  for(const locale of ['fr','en']){
    const empty=render(Coverage,{locale,selected:0,planned:4});
    assert.match(empty,locale==='fr'?/Pâte uniquement/:/Dough ingredients only/);
    assert.doesNotMatch(empty,/séparément|separately/);
    const partial=render(Coverage,{locale,selected:2,planned:4});
    assert.match(partial,locale==='fr'?/vos 2 pizzas choisies · 2 à choisir/:/your 2 chosen pizzas · 2 still to choose/);
    const excess=render(Coverage,{locale,selected:6,planned:4});
    assert.match(excess,/plus que les 4 pâtons|more than your 4 dough balls/);
  }
});

// In the journey the Shopping list goes back to Pizzas (backLabel) and carries no toppings link;
// the line under the title links to them only where shopping has no Pizzas step before it (an existing base).
test('shopping has at most one toppings action, a soft link in the line under its title',()=>{
  const source=fs.readFileSync('app/components/ToppingSelector.tsx','utf8');
  const shopping=source.slice(source.indexOf('function ShoppingList('),source.indexOf('// ───',source.indexOf('function ShoppingList(')+30));
  assert.equal((shopping.match(/onGoPizzas/g)||[]).filter(Boolean).length>=1,true);
  assert.doesNotMatch(shopping,/onClick=\{\(\) => onGoPizzas\?\.\(\)\}/);
  const bread=fs.readFileSync('app/components/SandwichParty.tsx','utf8');
  // Round 50 (11): a plain loaf (tartine) offers no fillings on its list; round 56: nor a bread without a family.
  assert.match(bread,/tab==='shop' \? \(!backLabel&&!!familyId&&\(familyId!=='tartine'\|\|total>0\)&&<button[^\n]+onClick=\{\(\)=>go\('pick'\)\}/);
  // 14 Nov 2026 (Romaric): "2 still to choose" is a soft link to Pizzas, also in the journey.
  assert.match(shopping,/onChoose=\{onGoPizzas\}/);
});

test('generated shopping uses active-only shared actions while existing bases retain their route',()=>{
  const pizza=fs.readFileSync('app/components/ToppingSelector.tsx','utf8');
  assert.match(pizza,/active && onBackToRecipe && <BottomActions>/);
  assert.match(pizza,/!onBackToRecipe && <button/);
  assert.match(pizza,/onBackToRecipe=\{onBackToRecipe\}/);
  const bread=fs.readFileSync('app/components/SandwichParty.tsx','utf8');
  assert.match(bread,/onBackToRecipe \? active&&<BottomActions>/);
  for(const source of [pizza,bread]){
    assert.match(source,/Retour à la recette/);
    assert.match(source,/Back to Recipe/);
    // Round 30: the forward control names its destination in one line at 320 px.
    assert.match(source,/'Preparation'/);
  }
  const existing=fs.readFileSync('app/components/ExistingBaseJourney.tsx','utf8');
  const label=existing.split('\n').find(line=>line.includes('const selectionDoneLabel='));
  assert.match(label,/Retour /);
  assert.match(label,/Back to /);
  assert.doesNotMatch(label,/Valider et|Confirm and/);
});

test('empty existing-base direct edits can return while initial selection remains required',()=>{
  const source=fs.readFileSync('app/components/ToppingSelector.tsx','utf8');
  const expression=source.match(/const selectionActionDisabled = ([^;]+);/)[1];
  const disabled=new Function('totalQty','onSelectionDone','baseReady','directSelectionReturn',`return (${expression});`);
  const done=()=>{};
  assert.equal(disabled(0,done,true,true),false,'removing the last topping preserves origin return');
  assert.equal(disabled(0,done,true,false),true,'initial existing-base selection still requires toppings');
  assert.equal(disabled(0,undefined,true,true),true,'no return handler cannot become an enabled action');
  assert.equal(disabled(0,done,false,true),false,'from-scratch optional selection remains skippable');
  assert.equal(disabled(1,done,true,true),false);
  const footer=source.slice(source.indexOf('{/* ── Sticky bar — always visible'));
  assert.match(footer,/disabled=\{selectionActionDisabled\}/);
  assert.match(footer,/opacity:selectionActionDisabled \? \.65 : 1/);
  const handler=footer.match(/onClick=\{\(\) => (\(totalQty===0[^\n]+?)\} style=/)[1];
  let returned=0,reviewed=0;
  const click=new Function('totalQty','directSelectionReturn','numItems','onSelectionDone','setSummarySheetOpen',`return (${handler});`);
  click(0,true,4,()=>returned++,()=>reviewed++);
  assert.equal(returned,1,'zero goes straight back without restoring a selection or opening review');
  assert.equal(reviewed,0);
});
