const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
require('./load-production.cjs');
const {doughShoppingItems,yeastShoppingName,shoppingAmount}=require('../app/lib/doughShopping.ts');
const base={flour:616,salt:15,oil:0,sugar:0,yeast:{convertedGrams:2.88,yeastType:'instant'},sourdough:null,preferment:null};
const list=(recipe,extra={})=>doughShoppingItems({recipe,yeastType:'instant',locale:'en',flourName:'Bread flour',...extra});

test('the list names the yeast the amount was computed for',()=>{
 const yeast=list(base).find(item=>item.tickKey==='dough_2');
 // Round 71: the yeast row is marked as such (its name opens the yeast sheet).
 a.deepEqual(yeast,{tickKey:'dough_2',kind:'yeast',name:'Instant dry yeast',amount:'1 sachet (7 g)',hint:'you’ll use 2.9 g'});
 a.equal(list(base,{locale:'fr'}).find(item=>item.tickKey==='dough_2').amount,'1 sachet (5,5 g)');
 a.equal(list({...base,yeast:{convertedGrams:9,yeastType:'instant'}}).find(item=>item.tickKey==='dough_2').amount,'9 g');
 a.equal(list(base,{locale:'fr'}).find(item=>item.tickKey==='dough_2').name,'Levure de boulanger sèche instantanée');
 const fresh=list({...base,yeast:{convertedGrams:8.64,yeastType:'fresh'}},{yeastType:'fresh',locale:'fr'}).find(item=>item.tickKey==='dough_2');
 a.equal(fresh.name,'Levure de boulanger fraîche');a.equal(fresh.amount,'8,6 g');
 a.equal(yeastShoppingName('active_dry','en'),'Active dry yeast');
 // A preferment carries the yeast: its dose and its type are the ones to buy.
 const pref=list({...base,yeast:null,preferment:{prefYeastGrams:0.4,prefYeastType:'active_dry'}}).find(item=>item.tickKey==='dough_2');
 // Round 65: a preferment dose under 1 g is diluted from a 5 g base: the list says the base is bought too.
 a.deepEqual(pref,{tickKey:'dough_2',kind:'yeast',name:'Active dry yeast',amount:'1 sachet (7 g)',hint:'you’ll use 0.4 g · plus 5 g to dilute for the preferment'});
 a.equal(list({...base,yeast:null,sourdough:{}},{yeastType:'sourdough'}).find(item=>item.tickKey==='dough_2').name,'Starter');
 for(const item of list(base))a.doesNotMatch(item.name,/^Yeast$|^Levure$|IDY/);
});

test('sugar and oil are on the list whenever the recipe has them',()=>{
 a.equal(list(base).some(item=>/Sugar|oil/.test(item.name)),false);
 const items=list({...base,oil:18,sugar:3.4});
 a.deepEqual(items.find(item=>item.name==='Sugar'),{tickKey:'dough_sugar',name:'Sugar',amount:'3.4 g'});
 a.deepEqual(items.find(item=>item.name==='Olive oil'),{tickKey:'dough_3',name:'Olive oil',amount:'18 g',kind:'oil'});
 a.equal(list({...base,sugar:74},{locale:'fr'}).find(item=>item.name==='Sucre').amount,'74 g');
});

test('quantities follow the selected units, with one format',()=>{
 const metric=list({...base,oil:18});
 a.deepEqual(metric.map(item=>item.amount),['616 g','15 g','1 sachet (7 g)','18 g']);
 const imperial=list({...base,oil:18},{units:'imperial'});
 // Salt in imperial: table-salt teaspoons with grams (round 29 H1, owner); pack sizes stay in ounces.
 a.deepEqual(imperial.map(item=>item.amount),['21.7 oz','2 ½\u00a0tsp · 15\u00a0g','1 packet (¼ oz)','0.6 oz']); // batch D (E2): the name carries "table salt"; a number keeps its unit
 a.equal(imperial.find(item=>item.tickKey==='dough_1').name,'Table salt');
 for(const item of [...metric,...imperial].filter(item=>item.tickKey!=='dough_2'&&!(item.tickKey==='dough_1'&&imperial.includes(item))))a.match(item.amount,/^[\d.,]+ (g|oz)$/);
 const parts=list({...base,flourParts:[{key:'bread',name:'Bread flour',nameFr:'Farine T65',grams:554.4},{key:'rye',name:'Rye flour',nameFr:'Farine de seigle',grams:61.6}]},{locale:'fr'});
 a.deepEqual(parts.slice(0,2),[{tickKey:'dough_flour_bread',name:'Farine T65',amount:'554 g'},{tickKey:'dough_flour_rye',name:'Farine de seigle',amount:'62 g'}]);
});

test('amounts typed without a space and single pieces are normalised where the list is shown',()=>{
 a.equal(shoppingAmount('616g'),'616 g');a.equal(shoppingAmount('300 g'),'300 g');a.equal(shoppingAmount('2.9 g'),'2.9 g');
 a.equal(shoppingAmount('250ml'),'250 ml');a.equal(shoppingAmount('1 pcs'),'1 pc');a.equal(shoppingAmount('2 pcs'),'2 pcs');a.equal(shoppingAmount('—'),'—');
 const source=fs.readFileSync('app/components/ToppingSelector.tsx','utf8');
 // Round 31, item 2: topping totals go through shopQty (app/utils/shopAmount.ts): a count with no noun is the number alone.
 a.match(source,/return shopQty\(total, unit, locale\);/);
 a.match(source,/\{shoppingAmount\(ing\.amount\)\}/);
 a.doesNotMatch(source,/>\{ing\.amount\}</);
});
