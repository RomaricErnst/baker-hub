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

test('coverage cells: no empty cell in the eight countries (Vietnam since round 97, Thailand since 24 Dec 2026)',()=>{
  let empty=0;
  for(const id of all)for(const place of C.COUNTRIES){const cell=C.coverageCell(id,place);if(cell.name==='empty'||cell.where==='empty')empty++;}
  assert.equal(empty,0);
});

// Round 97 (22 Dec 2026, owner: "Yes" to Vietnam as a shopping country): every item has a Vietnam entry; chains only where
// checked (round 97 sources file): WinMart and Bách Hóa Xanh national, LOTTE Mart and AEON in the large cities, MM Mega
// Market with its member card, Annam Gourmet as the imported-food specialist; GO! / Big C never named (nothing found).
test('Vietnam: every item has a name or "same", a place to look, national chains first; no GO!/Big C',()=>{
  assert.ok(C.COUNTRIES.includes('vietnam'));
  let names=0,specific=0,alts=0;
  for(const id of all){
    const cell=C.coverageCell(id,'vietnam');
    assert.notEqual(cell.name,'empty',id);assert.notEqual(cell.where,'empty',id);
    if(cell.name==='specific')names++;if(cell.where==='specific')specific++;if(cell.alternative)alts++;
    const where=C.countryWhere(id,'vietnam','fr');
    assert.doesNotMatch(where.chains.join(' '),/GO!|Big C|Metro\b/);
    const scopes=where.chains.map(name=>Object.values(C.CHAINS).find(c=>c.name.fr===name&&c.place==='vietnam').scope);
    const firstOther=scopes.findIndex(s=>s!=='national');
    if(firstOther>=0)assert.ok(scopes.slice(firstOther).every(s=>s!=='national'),id);
  }
  assert.ok(names>=15&&specific>=20&&alts>=5,`${names} names, ${specific} specific, ${alts} alternatives`);
  for(const chain of ['winmart','bhx'])assert.equal(C.CHAINS[chain].scope,'national');
  assert.equal(C.CHAINS.mm_vn.name.en,'MM Mega Market (member card)');
});

test('Vietnam: shelf words in brackets, English or French around them; the basket reads Vietnamese shelves',()=>{
  assert.equal(C.localIngredientName('san_marzano','vietnam','en'),'Canned whole peeled tomatoes (cà chua lột vỏ)');
  assert.equal(C.localIngredientName('san_marzano','vietnam','fr'),'Tomates pelées en boîte (cà chua lột vỏ)');
  assert.equal(C.localIngredientName('mozzarella_lm','vietnam','en'),'Shredded mozzarella (phô mai mozzarella bào)');
  assert.equal(C.localIngredientName('dough:flour_bread','vietnam','en'),'Bread flour (bột mì bánh mì or số 13)');
  assert.equal(C.localIngredientName('dough:yeast_instant','vietnam','fr'),'Levure sèche instantanée (men khô)');
  assert.equal(C.localIngredientName('meal:pepper','vietnam','en'),'Red bell pepper (ớt chuông)');
  // Every Vietnamese word sits inside brackets: the UI stays English or French.
  const vi=/[ăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i;
  for(const item of Object.values(C.COUNTRY_ITEMS))for(const v of [item.names?.vietnam,item.note?.vietnam,item.alt?.vietnam?.name,item.alt?.vietnam?.note].filter(Boolean))
    for(const text of [v.en,v.fr])assert.ok(!vi.test(text.replace(/\([^)]*\)/g,'')),text);
});

test('Vietnam: where to look for mozzarella and flour, and the help sheet',()=>{
  assert.deepEqual(C.countryWhere('fior_di_latte','vietnam','en').chains,['Annam Gourmet (Ho Chi Minh City, Hanoi)']);
  assert.deepEqual(C.countryWhere('mozzarella_lm','vietnam','en').chains,['Bách Hóa Xanh','LOTTE Mart','AEON']);
  assert.deepEqual(C.countryWhere('dough:flour_bread','vietnam','en').chains,['WinMart','Bách Hóa Xanh','LOTTE Mart','AEON','MM Mega Market (member card)','Lazada (online)','Tiki (online)']);
  assert.deepEqual(C.countryWhere('dough:flour_00','vietnam','en'),{chains:['Annam Gourmet (Ho Chi Minh City, Hanoi)'],types:['Baking supplier','Imported-food shop','Online'],
    alternative:{name:'Bread flour (bột mì số 13)',note:'On every supermarket shelf; in a home oven the rim is chewier and browns faster.'}});
  const {ingredientHelpData}=require('../app/components/ToppingSelector.tsx');
  const fior=[...PIZZAS].flatMap(p=>p.ingredients).find(i=>i.id==='fior_di_latte');
  const en=ingredientHelpData(fior,'vietnam','en');
  assert.deepEqual(en.shops.slice(0,3),['Annam Gourmet (Ho Chi Minh City, Hanoi)','Imported-food shop','Online']);
  assert.ok(en.alternatives.some(a=>a.name==='Shredded mozzarella (phô mai mozzarella bào)'));
  const fr=ingredientHelpData({id:'dough:flour_bread'},'vietnam','fr');
  assert.deepEqual(fr.shops.slice(0,2),['WinMart','Bách Hóa Xanh']);
});

test('Vietnam: a browser in Vietnam starts on Vietnam; flour names follow the place',()=>{
  const U=require('../app/utils/units.ts');
  for(const tag of ['vi-VN','en-VN','fr-VN','vi'])assert.equal(U.defaultShoppingLocation(tag),'vietnam',tag);
  assert.equal(U.defaultShoppingLocation('en-SG'),'singapore');
  global.window={};global.localStorage={getItem:k=>k==='bh_shopping_location'?'vietnam':null};
  try{
    const F=require('../app/lib/flourGuidance.ts');
    assert.equal(F.recommendedFlourName('pain_levain','en'),'Bread flour (bột mì bánh mì or số 13)');
    assert.equal(F.recommendedFlourName('pain_mie','fr'),'Farine tout usage (bột mì đa dụng), sans levure incorporée');
    assert.equal(F.recommendedFlourName('neapolitan','en'),'00 pizza flour (Pizzeria type or equivalent)');
  }finally{delete global.window;delete global.localStorage;}
});

// Thailand (24 Dec 2026, owner: "Do add Thailand."): every item has a Thailand entry; chains only where checked (the round's
// sources file): Big C, Lotus's and Tops across the country, Villa Market, Gourmet Market and Foodland mostly in Bangkok,
// Makro with its wholesale packs, Lazada for 00 flour; MaxValu never named (nothing found).
test('Thailand: every item has a name or "same", a place to look, national chains first; no MaxValu',()=>{
  assert.ok(C.COUNTRIES.includes('thailand'));
  let names=0,specific=0,alts=0;
  for(const id of all){
    const cell=C.coverageCell(id,'thailand');
    assert.notEqual(cell.name,'empty',id);assert.notEqual(cell.where,'empty',id);
    if(cell.name==='specific')names++;if(cell.where==='specific')specific++;if(cell.alternative)alts++;
    for(const l of ['en','fr']){
      const where=C.countryWhere(id,'thailand',l);
      assert.doesNotMatch(where.chains.join(' '),/MaxValu|Metro\b|WinMart|AEON/);
      assert.ok(where.types.every(Boolean)&&where.types.length>0,id);
      const scopes=where.chains.map(name=>Object.values(C.CHAINS).find(c=>c.name[l]===name&&c.place==='thailand').scope);
      const firstOther=scopes.findIndex(s=>s!=='national');
      if(firstOther>=0)assert.ok(scopes.slice(firstOther).every(s=>s!=='national'),id);
    }
  }
  assert.deepEqual([names,specific,alts],[18,50,6]);
  for(const chain of ['bigc','lotuss','tops_th'])assert.equal(C.CHAINS[chain].scope,'national');
  // A shop that is not across the country says where it is, or what it is.
  for(const chain of Object.values(C.CHAINS).filter(c=>c.place==='thailand'&&c.scope!=='national'))for(const l of ['en','fr'])assert.match(chain.name[l],/\(.+\)/);
  assert.equal(C.CHAINS.makro_th.name.en,'Makro (wholesale packs)');
});

test('Thailand: Thai shelf words in brackets only, English or French around them',()=>{
  assert.equal(C.localIngredientName('san_marzano','thailand','en'),'Canned whole peeled tomatoes (มะเขือเทศปอกเปลือก)');
  assert.equal(C.localIngredientName('san_marzano','thailand','fr'),'Tomates pelées en boîte (มะเขือเทศปอกเปลือก)');
  assert.equal(C.localIngredientName('mozzarella_lm','thailand','en'),'Shredded mozzarella (มอสซาเรลล่าชีส)');
  assert.equal(C.localIngredientName('fior_di_latte','thailand','fr'),'Boule de mozzarella fraîche');
  assert.equal(C.localIngredientName('dough:flour_bread','thailand','en'),'Bread flour (แป้งขนมปัง)');
  assert.equal(C.localIngredientName('dough:flour_plain','thailand','fr'),'Farine tout usage (แป้งอเนกประสงค์)');
  assert.equal(C.localIngredientName('dough:flour_wholemeal','thailand','en'),'Whole wheat flour (แป้งโฮลวีท)');
  assert.equal(C.localIngredientName('dough:flour_rye','thailand','en'),'Rye flour (แป้งไรย์)');
  assert.equal(C.localIngredientName('dough:yeast_instant','thailand','fr'),'Levure sèche instantanée (ยีสต์สำเร็จรูป)');
  assert.equal(C.localIngredientName('meal:pepper','thailand','en'),'Red bell pepper (พริกหวาน)');
  const thai=/[\u0E00-\u0E7F]/;let withThai=0;
  for(const item of Object.values(C.COUNTRY_ITEMS))for(const v of [item.names?.thailand,item.note?.thailand,item.alt?.thailand?.name,item.alt?.thailand?.note].filter(Boolean))
    for(const text of [v.en,v.fr]){if(thai.test(text))withThai++;assert.ok(!thai.test(text.replace(/\([^)]*\)/g,'')),text);}
  assert.ok(withThai>20);
  // Thai never reaches another country's cell, a chain's name or a shop type.
  for(const item of Object.values(C.COUNTRY_ITEMS))for(const [place,v] of Object.entries(item.names??{}))if(place!=='thailand')assert.ok(!thai.test(v.en+v.fr));
  for(const c of Object.values(C.CHAINS))assert.ok(!thai.test(c.name.en+c.name.fr));
  for(const label of Object.values(C.SHOP_TYPE_LABEL))assert.ok(!thai.test(label.en+label.fr));
});

test('Thailand: where to look for mozzarella, tomatoes, flour and yeast, and the help sheet',()=>{
  assert.deepEqual(C.countryWhere('fior_di_latte','thailand','en').chains,['Tops','Villa Market (mostly Bangkok)','Gourmet Market (mostly Bangkok)','Makro (wholesale packs)']);
  assert.deepEqual(C.countryWhere('mozzarella_lm','thailand','en').chains,['Big C','Lotus’s','Tops','Villa Market (mostly Bangkok)','Gourmet Market (mostly Bangkok)','Makro (wholesale packs)']);
  assert.deepEqual(C.countryWhere('san_marzano','thailand','fr').chains,['Big C','Lotus’s','Tops','Villa Market (surtout Bangkok)','Makro (conditionnements de gros)']);
  assert.deepEqual(C.countryWhere('dough:flour_bread','thailand','en').chains,['Big C','Lotus’s','Tops','Villa Market (mostly Bangkok)']);
  assert.deepEqual(C.countryWhere('dough:yeast_instant','thailand','en').chains,['Big C','Lotus’s','Tops','Gourmet Market (mostly Bangkok)','Foodland (Bangkok, Pattaya)','Makro (wholesale packs)']);
  assert.deepEqual(C.countryWhere('dough:flour_00','thailand','en'),{chains:['Tops','Lazada (online)'],types:['Baking supplier','Imported-food shop','Online'],
    alternative:{name:'Bread flour (แป้งขนมปัง)',note:'In hypermarkets across the country; in a home oven the rim is chewier and browns faster.'}});
  // Fresh yeast: no shop found, so none named; instant yeast is the way.
  const fresh=C.countryWhere('dough:yeast_fresh','thailand','en');
  assert.deepEqual(fresh.chains,[]);assert.equal(fresh.alternative.name,'Instant dried yeast, a third of the weight');
  const {ingredientHelpData}=require('../app/components/ToppingSelector.tsx');
  const fior=[...PIZZAS].flatMap(p=>p.ingredients).find(i=>i.id==='fior_di_latte');
  const en=ingredientHelpData(fior,'thailand','en');
  assert.deepEqual(en.shops.slice(0,5),['Tops','Villa Market (mostly Bangkok)','Gourmet Market (mostly Bangkok)','Makro (wholesale packs)','Imported-food shop']);
  assert.ok(en.alternatives.some(a=>a.name==='Mozzarella block or shredded (มอสซาเรลล่าชีส)'));
  const fr=ingredientHelpData({id:'dough:flour_bread'},'thailand','fr');
  assert.deepEqual(fr.shops.slice(0,3),['Big C','Lotus’s','Tops']);
  // Vietnam's cells did not move.
  assert.deepEqual(C.countryWhere('dough:flour_00','vietnam','en').types,['Baking supplier','Imported-food shop','Online']);
  assert.deepEqual(C.countryWhere('fior_di_latte','vietnam','en').types,['Imported-food shop','Online']);
});

test('Thailand: a browser in Thailand, or its time zone, starts on Thailand; flour names follow the place',()=>{
  const U=require('../app/utils/units.ts');
  for(const tag of ['th-TH','en-TH','fr-TH','th'])assert.equal(U.defaultShoppingLocation(tag),'thailand',tag);
  for(const [tag,place] of [['en-SG','singapore'],['vi-VN','vietnam'],['en-GB','uk'],['fr-FR','france'],['en','international']])assert.equal(U.defaultShoppingLocation(tag),place);
  assert.equal(U.placeFromTimeZone('Asia/Bangkok'),'thailand');
  assert.equal(U.initialShoppingLocation('fr','Asia/Bangkok'),'thailand');
  // Batch D (E1, owner): the place wins over the language: a British phone in Bangkok shops in Thailand (was the UK).
  assert.equal(U.initialShoppingLocation('en-GB','Asia/Bangkok'),'thailand');assert.equal(U.initialShoppingLocation('en-GB','Asia/Tokyo'),'uk','no country for the zone: the language');
  global.window={};global.localStorage={getItem:k=>k==='bh_shopping_location'?'thailand':null};
  try{
    const F=require('../app/lib/flourGuidance.ts');
    assert.equal(F.recommendedFlourName('pain_levain','en'),'Bread flour (แป้งขนมปัง)');
    assert.equal(F.recommendedFlourName('pain_complet','fr'),'Farine complète (แป้งโฮลวีท)');
    assert.equal(F.recommendedFlourName('pain_mie','fr'),'Farine tout usage (แป้งอเนกประสงค์), sans levure incorporée');
    assert.equal(F.recommendedFlourName('neapolitan','en'),'00 pizza flour (Pizzeria type or equivalent)');
  }finally{delete global.window;delete global.localStorage;}
});
