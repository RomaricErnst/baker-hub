// Round 96 (22 Dec 2026, owner: "make database of country ingredient exhaustive and useful"; owner addition: where to look
// leads with chains found across the whole country). app/lib/countryIngredients.ts: every shopping item (toppings, bread
// meals, the dough) has a shelf name per country or "same everywhere", and at least one place to look in each of the six
// countries; International has a generic entry. Chains are only those checked for the kind (sources file of the round).
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const resolve=Module._resolveFilename;
Module._resolveFilename=function(request,...args){return resolve.call(this,request.endsWith('/auditedPizzaRecipes')?path.join(__dirname,'../app/lib/auditedPizzaRecipes.ts'):request.startsWith('@/')?path.join(__dirname,'..',request.slice(2)):request,...args)};
const load=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},fileName:filename}).outputText,filename);
require.extensions['.ts']=load;require.extensions['.tsx']=load;
require.extensions['.css']=module=>{module.exports=new Proxy({},{get:(_,key)=>key==='__esModule'?false:String(key)});};
const {PIZZAS,DESSERT_PIZZAS}=require('../app/lib/toppingDatabase.ts');
const {SANDWICH_INGREDIENTS}=require('../app/lib/sandwichCatalog.ts');
const {FLOUR_DATA,ALL_STYLES}=require('../app/data.ts');
const C=require('../app/lib/countryIngredients.ts');

const toppingIds=[...new Set([...PIZZAS,...DESSERT_PIZZAS].flatMap(p=>p.ingredients.map(i=>i.id)))];
const mealIds=Object.keys(SANDWICH_INGREDIENTS).filter(id=>!id.startsWith('bread_')).map(id=>`meal:${id}`);
const doughIds=[...new Set([...Object.keys(FLOUR_DATA).map(k=>C.flourKindFor(k,undefined)),...Object.keys(ALL_STYLES).map(s=>C.flourKindFor(undefined,s)),
  ...['instant','active_dry','fresh'].map(C.yeastItemFor),'salt','sugar','olive_oil','milk','eggs','butter','rice_flour','fleur_de_sel','flour_semolina'])].map(id=>`dough:${id}`);
const all=[...toppingIds,...mealIds,...doughIds];

test('every shopping item has a shelf name or "same everywhere"',()=>{
  assert.ok(toppingIds.length>=190&&mealIds.length>=70,`${toppingIds.length} toppings, ${mealIds.length} meal items`);
  const missing=all.filter(id=>!C.COUNTRY_ITEMS[id]);
  assert.deepEqual(missing,[]);
  for(const id of all){const item=C.COUNTRY_ITEMS[id];assert.ok(item.same||item.names&&Object.keys(item.names).length,id);}
});

test('every item has a place to look in each of the six countries, and a generic International entry',()=>{
  for(const id of all){
    for(const place of C.COUNTRIES){const where=C.countryWhere(id,place,'en');assert.ok(where.chains.length+where.types.length>0,`${id} ${place}`);}
    const intl=C.countryWhere(id,'international','fr');
    assert.ok(intl.types.length>0,`${id} international`);assert.deepEqual(intl.chains,[],`${id}: no chain for International`);
  }
});

test('chains are named only in their own country, national first, with both languages',()=>{
  for(const [id,chain] of Object.entries(C.CHAINS)){assert.ok(chain.name.en&&chain.name.fr,id);}
  for(const id of all)for(const place of C.COUNTRIES){
    const where=C.countryWhere(id,place,'en');
    const chains=where.chains.map(name=>Object.values(C.CHAINS).find(c=>c.name.en===name&&c.place===place));
    assert.ok(chains.every(Boolean),`${id} ${place}: ${where.chains}`);
    // Every national chain comes before any specialist.
    const firstOther=chains.findIndex(c=>c.scope!=='national');
    if(firstOther>=0)assert.ok(chains.slice(firstOther).every(c=>c.scope!=='national'),`${id} ${place}`);
  }
  // France leads with the national chains, never Grand Frais / Monoprix / Metro (owner rule).
  for(const id of all){const fr=C.countryWhere(id,'france','fr').chains.join(' ');assert.doesNotMatch(fr,/Grand Frais|Monoprix|Metro/);}
});

test('French strings carry French typography; every text field has EN and FR',()=>{
  const texts=[];
  for(const item of Object.values(C.COUNTRY_ITEMS)){
    for(const v of Object.values(item.names??{}))texts.push(v);
    for(const v of Object.values(item.note??{}))texts.push(v);
    for(const a of Object.values(item.alt??{}))texts.push(a.name,a.note);
  }
  for(const v of Object.values(C.SHOP_TYPE_LABEL))texts.push(v);
  for(const v of texts){assert.ok(v.en&&v.fr,JSON.stringify(v));assert.doesNotMatch(v.fr,/ [:;!?%»]|« /,v.fr);}
});

test('local names: a US vs UK vs France basket reads differently; International keeps the app name',()=>{
  const basket=['rocket','aubergine','courgette','san_marzano','fior_di_latte','spring_onion','prawns_fresh'];
  const names=place=>basket.map(id=>C.localIngredientName(id,place,'en')??'(app name)');
  assert.deepEqual(names('us'),['Arugula','Eggplant','Zucchini','Canned whole peeled tomatoes','Fresh mozzarella (ball)','Scallions (green onions)','Raw shrimp, peeled']);
  assert.equal(C.localIngredientName('san_marzano','uk','en'),'Tinned plum tomatoes (whole or chopped)');
  assert.equal(C.localIngredientName('san_marzano','france','fr'),'Tomates pelées en conserve');
  assert.ok(basket.every(id=>C.localIngredientName(id,'international','en')===undefined));
  assert.equal(C.localIngredientName('dough:yeast_instant','uk','en'),'Fast action dried yeast');
  assert.equal(C.localIngredientName('dough:yeast_instant','australia','en'),'Instant dried yeast');
  assert.equal(C.localIngredientName('meal:pepper','australia','en'),'Red capsicum');
});

test('where to look: checked chains for mozzarella and flour, shop types elsewhere',()=>{
  assert.deepEqual(C.countryWhere('fior_di_latte','uk','en').chains,['Tesco','Asda','Morrisons','Aldi','Lidl']);
  assert.deepEqual(C.countryWhere('fior_di_latte','singapore','en').chains,['FairPrice','Cold Storage']);
  assert.deepEqual(C.countryWhere('dough:flour_00','france','fr').chains,['Carrefour','Intermarché','Auchan']);
  assert.deepEqual(C.countryWhere('dough:flour_bread','us','en').chains,['Walmart','Kroger (and its banners)']);
  assert.deepEqual(C.countryWhere('dough:flour_bread','singapore','en').chains,['FairPrice','Cold Storage','Phoon Huat (baking supplier)']);
  // A kind never checked names no chain: guanciale reads its shop types only.
  assert.deepEqual(C.countryWhere('guanciale','us','en'),{chains:[],types:['Italian deli','Delicatessen','Online']});
  assert.match(C.countryWhere('dough:flour_00','international','en').note,/tipo 00/);
});

test('the help sheet: national chains first, then shop types, then the older list, stale names renamed or dropped',()=>{
  const {ingredientHelpData}=require('../app/components/ToppingSelector.tsx');
  const fior=[...PIZZAS].flatMap(p=>p.ingredients).find(i=>i.id==='fior_di_latte');
  const fr=ingredientHelpData(fior,'france','fr');
  assert.deepEqual(fr.shops.slice(0,6),['Carrefour','Intermarché','Super U / Hyper U','Auchan','Tout supermarché','Épicerie italienne']);
  assert.ok(fr.shops.indexOf('Grand Frais')>5,'Grand Frais only as an extra');
  const sg=ingredientHelpData(fior,'singapore','en');
  assert.deepEqual(sg.shops.slice(0,2),['FairPrice','Cold Storage']);
  assert.ok(!sg.shops.includes('Marketplace'));
  const flourUs=ingredientHelpData({id:'dough:flour_00'},'us','en');
  assert.ok(flourUs.available);assert.deepEqual(flourUs.alternatives.map(a=>a.name),['Bread flour']);
  const anyUk=[...PIZZAS].flatMap(p=>p.ingredients).flatMap(i=>ingredientHelpData(i,'uk','en').shops);
  assert.ok(!anyUk.includes('Oriental City'),'closed in 2008');
});

test('coverage cells: no empty cell in the six countries',()=>{
  let empty=0;
  for(const id of all)for(const place of C.COUNTRIES){const cell=C.coverageCell(id,place);if(cell.name==='empty'||cell.where==='empty')empty++;}
  assert.equal(empty,0);
});
