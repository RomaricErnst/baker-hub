// Round 107 (23 Dec 2026): words, units, countries. Phone spec: tests/mobile/batchC.spec.cjs.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,f);
require.extensions['.tsx']=compile;require.extensions['.ts']=compile;
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const U=require('../app/utils/units.ts'),S=require('../app/utils/shopAmount.ts'),O=require('../app/utils/ovenWords.ts');

test('US reader: toppings in ounces, spoons and cups; metric and French unchanged',()=>{
  a.equal(S.shopQty(300,'g','en','imperial'),'11 oz');a.equal(S.shopQty(70,'g','en','imperial'),'3 oz');a.equal(S.shopQty(225,'g','en','imperial'),'8 oz');
  a.equal(S.shopQty(30,'ml','en','imperial'),'2 tbsp');a.equal(S.shopQty(120,'ml','en','imperial'),'½ cup'); // round 110 (1.5): one rounding, from the millilitres used (½ cup is 118 ml); rounded to the metric shop step first (125 ml) it read "¾ cup"
  a.equal(S.shopQty(300,'g','en','metric'),'300 g');a.equal(S.shopQty(300,'g','fr','imperial'),'300 g');
  a.equal(S.pizzaQty(108,'g','en','imperial'),'3.8 oz');a.equal(S.pizzaQty(108,'g','en','metric'),'108 g');
  a.equal(S.shopQty(300,'g','en'),'300 g','no stored units (a test, the server): metric');
});
test('US reader: canned, cilantro, corn; a topping note in °F and inches',()=>{
  a.equal(U.usEnglish('Tinned tomatoes, fresh coriander and sweetcorn','en',true),'Canned tomatoes, fresh cilantro and corn');
  a.equal(U.usEnglish('Tinned tomatoes','en',false),'Tinned tomatoes');
  const {readerText}=require('../app/utils/readerText.ts');
  a.match(readerText('Cook raw chicken separately to at least 74°C at the centre','en','imperial'),/at least 165°F/);
  a.equal(readerText('Cuire à 74 °C','fr','imperial'),'Cuire à 74 °C');
  a.doesNotMatch(read('app/lib/guideFaq.ts'),/a few euros|quelques euros/);
});
test('the oven\'s top heat: one word per reader, never "grill/grill"',()=>{
  a.equal(O.ovenTopWord('switch to grill/broil right after launch',false),'switch to grill right after launch');
  a.equal(O.ovenTopWord('switch to grill/broil right after launch',true),'switch to broil right after launch');
  a.equal(O.ovenTopWord('flash it under grill',true),'flash it under the broiler');
  a.equal(O.ovenTopWord('Set oven to max with fan',true),'Set oven to max on convection');
  a.equal(O.ovenTopWord('Set oven to max with fan',false),'Set oven to max with fan');
  a.match(read('app/components/BakeGuide.tsx'),/if \(locale !== 'fr'\) out = ovenTopWord\(out\);/);
});
// Batch D (owner, 24 Dec 2026): the order is reversed: where the device is (its time zone) comes first, the language
// decides only where the zone names no country the app can shop in; Vietnam is offered.
test('the country before a choice: the time zone, else the language, else International',()=>{
  a.equal(U.initialShoppingLocation('fr-FR','Asia/Ho_Chi_Minh'),'vietnam','a French phone in Vietnam shops in Vietnam');
  a.equal(U.initialShoppingLocation('fr-FR','Europe/Paris'),'france');
  a.equal(U.initialShoppingLocation('en-US','America/New_York'),'us');
  a.equal(U.initialShoppingLocation('en-GB','Europe/London'),'uk');
  a.equal(U.initialShoppingLocation('fr-FR','Asia/Singapore'),'singapore','the place wins over the language');
  a.equal(U.initialShoppingLocation('en','Asia/Singapore'),'singapore');
  a.equal(U.initialShoppingLocation('de-DE','America/Chicago'),'us');
  a.equal(U.initialShoppingLocation('en','Asia/Ho_Chi_Minh',['singapore']),'international','a country the list does not offer is never returned');
  a.equal(U.initialShoppingLocation('fr-FR','Africa/Lagos'),'france','no country for the zone: the language decides');
  a.equal(U.initialShoppingLocation('en-US','Asia/Tokyo'),'us');
  // 24 Dec 2026: Thailand is offered, so its zone names it, whatever the language.
  a.equal(U.initialShoppingLocation('en','Asia/Bangkok'),'thailand');a.equal(U.initialShoppingLocation('fr-FR','Asia/Bangkok'),'thailand');
  a.equal(U.initialShoppingLocation('en','Africa/Lagos'),'international');
  a.equal(U.initialShoppingLocation('en-GB',undefined),'uk','no zone (a server): the language');
});
test('the French sachet size follows the country',()=>{
  const {yeastSachet}=require('../app/lib/doughShopping.ts');
  a.equal(yeastSachet(1.2,'instant','fr','metric','france'),'1 sachet (5,5 g)');
  a.equal(yeastSachet(1.2,'instant','fr','metric','uk'),'1 sachet (7 g)');
  a.equal(yeastSachet(1.2,'instant','fr','metric','singapore'),'1 sachet','no size where the app knows none');
  a.equal(yeastSachet(1.2,'instant','en','metric','france'),'1 sachet (7 g)','English unchanged');
});
test('beginner: a kneading time, kitchen words for shaping, T45/T55, French labels',()=>{
  const guide=read('app/components/BakeGuide.tsx');
  a.match(guide,/Knead by hand until \$\{kneadGoal\}, about \$\{kneadMinFor\('hand',styleKey\)\} min\./);
  a.match(guide,/Pétrissez à la main jusqu’à une pâte \$\{kneadGoal\}, environ \$\{kneadMinFor\('hand',styleKey\)\} min\./);
  a.match(guide,/'smooth and stretchy'/);a.match(guide,/'lisse et souple'/); // round 155: a wet dough stays sticky
  const fr=JSON.stringify(JSON.parse(read('messages/fr.json')).bakeGuide.divide.pizza);
  a.doesNotMatch(fr,/clé en bas|Préfaçonnage|gluten faible|crée la tension/);a.match(fr,/le pli en dessous/);
  a.match(read('app/lib/flourGuidance.ts'),/neapolitan: \{fr:'Farine à pizza 00 \(ou T45\/T55 du supermarché\)'/);
  a.match(read('app/components/LearnModal.tsx'),/isFr \? 'Conseil pratique' : 'Practical tip'/);
});
test('shared jar: the spans in which another bake has the jar out',()=>{
  const {jarOutSpans}=require('../app/utils/sharedStarter.ts');
  const ev=(kind,time)=>({kind,time:new Date(time)});
  const other={id:'p',name:'the pizzas',mixAt:9000,feedAt:5000,peakAt:8000,ratio:1,need:{mid:80,max:90},events:[ev('fridge_out',1000),ev('refresh',2000),ev('fridge_in',3000),ev('fridge_out',4000),ev('pre_mix',5000)]};
  a.deepEqual(jarOutSpans([other],0),[{name:'the pizzas',from:1000,until:3000},{name:'the pizzas',from:4000,until:9000}]);
  a.deepEqual(jarOutSpans([{...other,mixAt:-1}],0),[],'a bake already mixed has no jar out');
  a.deepEqual(jarOutSpans([],0),[],'rule B: nothing with one bake');
  a.match(read('app/components/BakeGuide.tsx'),/Your jar is already out for \$\{outFor\.name\}/);
});
test('expert: no 0 g flour row in the final dough; a mill name, not a file host',()=>{
  const {recipeStages}=require('../app/utils/recipeStages.ts');
  const stages=recipeStages({flour:987,water:691,salt:25,oil:0,sugar:0,flourParts:[{grams:790},{grams:197}],prefFlourParts:[99,197],preferment:{prefFlour:296,prefWater:296,prefYeastGrams:0.76,finalWater:395,finalYeastGrams:1.97}});
  const final=stages[stages.length-1].rows.filter(r=>r.kind==='flour');
  a.deepEqual(final.map(r=>Math.round(r.grams)),[691]);
  const b=read('app/components/FlourCatalogueBrowser.tsx');
  a.match(b,/if\(site&&FILE_HOST\.test\(site\)\)site=src\.tier==='mill'\?f\.brand:undefined;/);
  const host=new RegExp(/const FILE_HOST=\/(.+)\/i;/.exec(b)[1],'i');
  a.ok(host.test('d23qcdj3t76mte.cloudfront.net'));a.ok(!host.test('mulinocaputo.it'));
});
test('the bread list opens the country page for flour and yeast',()=>{
  a.match(read('app/[locale]/page.tsx'),/doughHelp=\{breadDoughHelp\}/);
  a.match(read('app/components/SandwichParty.tsx'),/data-dough-help/);
  a.doesNotMatch(read('app/components/SandwichParty.tsx'),/from '\.\/ToppingSelector'/,'the bread code does not load the pizza catalogue');
});
