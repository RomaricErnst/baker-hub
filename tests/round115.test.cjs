// Round 115 part 1 (words): dry yeast after a flour-and-water rest goes in dissolved (King Arthur, "Using the autolyse
// method", 2017), a liquid poolish goes in before the rest, the fridge line points at the finger test, baking paper only
// if rated, 4 Formaggi's oil in the order of AVPN's Margherita (6–7 g).
const {test}=require('node:test');
const a=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
const resolve=Module._resolveFilename;
Module._resolveFilename=function(request,...args){return resolve.call(this,request.startsWith('@/')?path.join(__dirname,'..',request.slice(2)):request,...args)};
require.extensions['.tsx']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},fileName:filename}).outputText,filename);
const {utils}=require('./load-production.cjs');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),{NextIntlClientProvider}=require('next-intl');
const Guide=require('../app/components/BakeGuide.tsx').default;
const conf=require('../app/utils/confidenceAdvice.ts');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');

function guide(style,lang,{mixer='hand',numItems=4,weight=260,yeast='instant',temp=21,hours=26,pref='none',measure='scale',oven='home_oven_standard'}={}){
  const start=new Date('2030-06-01T08:00Z'),bake=new Date(+start+hours*3600000);
  const schedule=utils.buildSchedule(start,bake,[],temp,45,mixer,style,numItems,1,yeast==='sourdough');
  const recipe=utils.calculateRecipe(style,oven,numItems,weight,temp,'normal',schedule,6,yeast,'custom',mixer,undefined,undefined,undefined,undefined,pref,null,pref==='none'?undefined:pref==='biga'?50:30);
  const props={schedule,recipe,mixerType:mixer,styleKey:style,kitchenTemp:temp,numItems,oil:recipe.oil>0?1:0,hydration:recipe.hydration??65,ovenType:oven,locale:lang,units:'metric',prefermentType:pref,measure};
  const original=React.useState;let html='';
  for(let step=1;step<=14;step++){
    React.useState=initial=>original(initial===1?step:initial);
    try{html+=renderToStaticMarkup(React.createElement(NextIntlClientProvider,{locale:lang,messages:require('../messages/'+lang+'.json'),timeZone:'UTC'},React.createElement(Guide,props)));}
    finally{React.useState=original;}
  }
  const text=html.replace(/<[^>]+>/g,' ').replace(/&#x27;/g,'\'').replace(/&amp;/g,'&').replace(/[\u00a0\u202f\s]+/g,' ');
  return {text,recipe,schedule};
}
const STIR=/Stir the yeast into a (spoonful|little) of the water kept aside, then add it with the salt\./g;
const DELAYEZ=/Délayez la levure dans (une cuillerée|un peu) de l’eau gardée de côté, puis ajoutez-la avec le sel\./g;

// Round 114: an amount is set in bold inside its line; the text join leaves a space after it that the page does not show.
const tight=text=>text.replace(/ ([:,.])/g,'$1');
test('A1: after a rest, dry instant yeast goes in dissolved, once, in water already counted', () => {
  // The kept water: its own spoon first, the rest only if the dough holds; no grams twice.
  const contemporary=guide('contemporary','en');
  a.ok(contemporary.recipe.waterReserve>0);
  a.equal(contemporary.text.match(STIR)?.length,1);
  a.ok(tight(contemporary.text).includes(`Hold back ${contemporary.recipe.waterReserve} g of the water: a little for the yeast, the rest only if the dough holds.`));
  a.match(contemporary.text,/Water held back · the rest/);a.doesNotMatch(contemporary.text,/Water held back · \d/);
  const fr=guide('contemporary','fr');
  a.equal(fr.text.match(DELAYEZ)?.length,1);
  a.ok(fr.text.includes(`Gardez ${fr.recipe.waterReserve} g de l’eau de côté : un peu pour la levure, le reste seulement si la pâte tient.`));
  a.match(fr.text,/Eau gardée de côté · le reste/);
  // No water kept back by the recipe: the mixing step keeps some.
  const plain=guide('neapolitan','en',{numItems:8,oven:'pizza_oven'});
  a.equal(plain.recipe.waterReserve??0,0);
  a.match(plain.text,/Mix the flour and water\. Keep a spoonful of the water aside for the yeast\./);
  a.match(guide('neapolitan','fr',{numItems:8,oven:'pizza_oven'}).text,/Mélangez la farine et l’eau\. Gardez une cuillerée d’eau de côté pour la levure\./);
  // A dose that may be weighed as a dilution: words true of both ways.
  const small=guide('neapolitan','en',{numItems:2,oven:'pizza_oven'});
  a.ok(small.recipe.yeast.convertedGrams<1);
  a.match(small.text,/Keep a little of the water aside for the yeast\./);a.match(small.text,/Stir the yeast into a little of the water kept aside/);
});

test('A1: only where it applies', () => {
  for(const [name,o,style='contemporary'] of [['fresh',{yeast:'fresh'}],['active dry',{yeast:'active_dry'}],['no rest',{mixer:'stand'}],['no-knead',{mixer:'no_knead'}],['levain',{yeast:'sourdough'},'pain_levain']]){
    const g=guide(style,'en',o);
    a.doesNotMatch(g.text,/Stir the yeast into a (spoonful|little)|for the yeast/,name);
  }
  // Active dry is already activated in part of the measured water: one method.
  a.match(guide('contemporary','en',{yeast:'active_dry'}).text,/Activate the yeast as directed on its packet using part of the measured water\./);
  // Without a scale, a dose shown as a dilution in spoons is already in its water.
  const cups=guide('neapolitan','en',{numItems:1,hours:48,measure:'noScale'});
  if(/No scale: stir/.test(cups.text))a.match(cups.text,/Add the yeast and salt\./);
});

test('A4: a poolish goes in before the rest, a biga after it', () => {
  const p=guide('neapolitan','en',{pref:'poolish',numItems:8});
  a.match(p.text,/Mix the flour, water and prepared poolish\./);
  a.ok(p.text.indexOf('water and prepared poolish')<p.text.indexOf('Cover and rest 30 min'));
  a.doesNotMatch(p.text,/Add the prepared poolish/);
  a.equal(p.text.match(STIR)?.length,1);
  a.match(guide('neapolitan','fr',{pref:'poolish',numItems:8}).text,/Mélangez la farine, l’eau et le poolish préparé\./);
  const b=guide('neapolitan','en',{pref:'biga',numItems:8});
  a.match(b.text,/Add the biga (?:straight from the fridge, )?in small pieces\. Stir the yeast into a spoonful of the water kept aside, then add it with the salt\./);
  a.doesNotMatch(b.text,/water and prepared/);
  // Round 133 (Claire): the poolish goes in with the water on every mixer, rest or not.
  a.match(guide('neapolitan','en',{pref:'poolish',mixer:'stand',numItems:8}).text,/Mix the flour and prepared poolish with the batch’s starting water[\s\S]*Add the yeast and salt\./);
});

test('B1: the fridge line is off the step and only where the bake has a finger test', () => {
  const k={kitchenC:21,planH:24,fridgeH:18,sourdough:false,poolishInFridge:false};
  a.deepEqual(conf.confidenceKeys(k),['fridge']);a.deepEqual(conf.confidenceKeys({...k,noFingerTest:true}),[]);
  a.equal(conf.confidenceLine('fridge','fr'),'Chaque frigo est différent : fiez-vous au test du doigt.');
  a.doesNotMatch(guide('neapolitan','en').text,/Fridge temperature matters|Fridges vary/);
  a.match(guide('neapolitan','en').text,/press a floured fingertip/);
});

test('B2, C1, C2: rated paper only; 4 Formaggi; no unsourced rise figure', () => {
  const faq=read('app/lib/guideFaq.ts');
  a.match(faq,/slide it onto baking paper \(only paper rated for this heat\)/);a.match(faq,/sur du papier cuisson \(seulement s’il supporte cette chaleur\)/);
  const four=require('../app/lib/auditedPizzaRecipes.json').quattro_formaggi.ingredients;
  a.equal(four.find(i=>i.id==='olio_base').qtyPerPizza.amount,8);
  // Kept: one of the four cheeses, not a Margherita's seasoning (Attilio Bachetti's for Ooni: 330 g of pecorino for 11 pizzas).
  const parm=four.find(i=>i.id==='parmigiano');a.equal(parm.qtyPerPizza.amount,30);a.doesNotMatch(JSON.stringify(parm),/sparingly|très peu|parcimonie/);
  for(const l of ['en','fr'])a.doesNotMatch(read(`messages/${l}.json`),/20-40/);
});
