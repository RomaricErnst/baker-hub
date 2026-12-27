const {test}=require('node:test'),a=require('node:assert/strict');
const fs=require('node:fs'),ts=require('typescript');
require.extensions['.tsx']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,f);
const {utils}=require('./load-production.cjs');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),{NextIntlClientProvider}=require('next-intl');
const Recipe=require('../app/components/RecipeOutput.tsx').default;
function make(yeast='instant',pref='none',blend){
 const schedule=utils.buildSchedule(new Date('2026-09-21T08:00Z'),new Date('2026-09-22T18:00Z'),[],24,60,'hand','neapolitan');
 return utils.calculateRecipe('neapolitan','home_oven_standard',1,1000,24,'normal',schedule,4,yeast,'custom','hand',undefined,undefined,undefined,blend,pref,null,20,undefined,undefined,false,1.5,false,undefined,12);
}
function render(result,pref='none',flourBlend,locale='en',raw=false,extra={}){
 const html=renderToStaticMarkup(React.createElement(NextIntlClientProvider,{locale,messages:require(`../messages/${locale}.json`),timeZone:'UTC'},React.createElement(Recipe,{result,numItems:1,itemWeight:1000,styleName:'Neapolitan',styleKey:'neapolitan',mixerType:'hand',kitchenTemp:24,fermEquivHours:30,mode:'custom',prefermentType:pref,flourBlend,wastePct:1.5,...extra})));
 return raw?html:html.replace(/<[^>]+>/g,'').replace(/[\u00a0\u202f]/g,' ');
}
test('direct, starter and preferment total rows include the mixing allowance',()=>{
 for(const [yeast,pref] of [['instant','none'],['sourdough','levain'],['instant','poolish'],['instant','biga']]){
  const r=make(yeast,pref);a.equal(r.totalDough,1015);
  const text=render(r,pref);a.match(text,/1,015 gTotal dough/i);a.doesNotMatch(text,/1,000 gTotal dough/i); // round 114: the figure, then the name
 }
});
test('starter flour blend breakdown sums to flour added after starter subtraction',()=>{
 for(const blend of [{flour1:'bread',flour2:'rye',ratio1:60},{flour1:'bread',flour2:'rye',flour3:'wholemeal',ratio1:60,ratio2:25}]){
  const r=make('sourdough','levain',blend),text=render(r,'levain',blend);
  const added=r.flourParts.map((part,i)=>part.grams-(i===0?Math.round(r.sourdough.starterGramsMid/2):0));
  a.equal(added.length,blend.flour3?3:2);
  a.equal(added.reduce((sum,n)=>sum+n,0),r.flour-Math.round(r.sourdough.starterGramsMid/2));
  for(const grams of added)a.ok(text.includes(grams+' g'));

 }
});
test('preferment baker percentages describe the selected seed yeast actually weighed',()=>{
 for(const pref of ['poolish','biga']){
  const r=make('fresh',pref);
  // Distinct doses make an accidental reference to unused final-dough yeast observable.
  r.preferment.prefYeastGrams=r.flour*.0025;r.yeast.convertedPct=1.2;delete r.preferment.finalYeastGrams;
  const whole=x=>render(x,pref,undefined,'en',true).match(/<section (?:aria-label="(?:Total ingredients|Quantités totales)"|data-whole-dough[^>]*)>([\s\S]*?)<\/section>/)?.[1].replace(/<[^>]+>/g,'');
  const section=whole(r);
  a.ok(section);a.match(section,/[\d. ]+[\s\u00a0]?gFresh yeast0\.25%/i);a.doesNotMatch(section,/Fresh yeast1\.2%/i);
  // A poolish past its peak with all the yeast: the whole dough shows the total, the final dough its share.
  const stageYeast=x=>(render(x,pref,undefined,'en',true).split('data-recipe-stages')[1]??'').replace(/<[^>]+>/g,'').match(/Fresh yeast/g)?.length??0;
  a.equal(stageYeast(r),1,'no final-dough yeast line when the preferment holds it all');
  if(pref==='poolish'){r.preferment.finalYeastGrams=r.flour*.001;a.match(whole(r),/gFresh yeast0\.35%/i);a.equal(stageYeast(r),2,'one more line, in the final dough');}
 }
});

test('small yeast precision and dilution instructions stay in one initially closed disclosure',()=>{
 for(const locale of ['en','fr'])for(const pref of ['none','poolish','biga']){
  const r=make('instant',pref);
  if(r.preferment)r.preferment.prefYeastGrams=.04;
  else {r.yeast.convertedGrams=.04;r.yeast.hitMinFloor=true;r.yeast.dilutionTip=utils.commercialDilution(.04,r.water);}
  const html=render(r,pref,undefined,locale,true);
  // The help opens from the yeast row itself, in the stage for preferments (16 Nov 2026).
  const label=locale==='fr'?'comment la peser':'how to weigh it';
  const messages0=require(`../messages/${locale}.json`);
  if(pref==='none'){
   // Round 42 (5): a direct dough's row reads the weight and its spoon with a small "?" (How to measure the yeast); the
   // weighing help and the other yeasts open from it, hidden until then.
   a.match(html,new RegExp('data-yeast-help="true" aria-expanded="false" aria-label="'+(locale==='fr'?'Comment mesurer la levure':'How to measure the yeast')+'"'),`${locale}/${pref}`);
   const at=html.indexOf('data-yeast-help-body');a.ok(at>0);a.match(html.slice(at,at+40),/hidden=""/);
   const body=html.slice(at);a.ok(body.includes(messages0.recipeOutput.precisionScaleTitle));a.ok(body.includes(messages0.recipeOutput.dilutionTitle));
   a.ok(!html.slice(0,at).includes(messages0.recipeOutput.precisionScaleTitle));
   continue;
  }
  const match=html.match(new RegExp('<details([^>]*)><summary[^>]*>'+label+'([\\s\\S]*?)</details>'));
  a.ok(match,`${locale}/${pref}`);a.doesNotMatch(match[1],/\bopen\b/);
  const messages=require(`../messages/${locale}.json`);
  a.ok(match[2].includes(messages.recipeOutput.precisionScaleTitle));
  a.ok(match[2].includes(pref==='none'?messages.recipeOutput.dilutionTitle:locale==='fr'?'Jetez le reste':'Discard the leftover'));
  a.doesNotMatch(match[2],/<details/);
  const outside=html.replace(match[0],'');a.ok(!outside.includes(messages.recipeOutput.precisionScaleTitle));
 }
});

test('total formula percentages accompany total weights, never remaining stage water',()=>{
 for(const pref of ['biga','poolish']){
  const r=make('instant',pref),html=render(r,pref,undefined,'en',true);
  const totals=html.match(/<section (?:aria-label="(?:Total ingredients|Quantités totales)"|data-whole-dough[^>]*)>([\s\S]*?)<\/section>/)[1].replace(/<[^>]+>/g,'');
  // Round 113 (A2): the flour not chosen is named as on the shopping list and in My choices, never a bare "Flour".
  a.match(totals,new RegExp(Math.round(r.flour)+'[ \u00a0]gFlour00 pizza flour[A-Za-z ]*100%'));
  a.match(totals,new RegExp(Math.round(r.water)+'[ \u00a0]gWater[^0-9]*[0-9.]+%'));
  // Round 7 (owner): no "Of which prefermented flour" row; the poolish stage below shows its flour.
  a.doesNotMatch(totals,/Of which prefermented flour/);
  a.doesNotMatch(html,/Baker’s percentages/);
 }
});

test('custom percentage basis and liquid starter assumption are explicit at ingredients',()=>{
 for(const locale of ['fr','en']){
  const text=render(make('sourdough','levain'),'levain',undefined,locale);
  a.ok(text.includes(locale==='fr'?'% de farine':'% of flour'));
  a.ok(text.includes(locale==='fr'?'Levain liquide · 100 % d’hydratation':'Liquid starter · 100% hydration'));
 }
});

test('blend recipe totals show separate named flour weights and conserve stage allocation',()=>{
 const blend={flour1:'bread',flour2:'rye',flour3:'wholemeal',ratio1:60,ratio2:25,brandProduct:'Wheat bag',customFlour2Name:'Rye bag',customFlour3Name:'Wholemeal bag'};
 for(const pref of ['none','poolish','biga'])for(const locale of ['en','fr']){
  const r=make('instant',pref,blend),html=render(r,pref,blend,locale,true);
  a.equal(r.flourParts.reduce((sum,p)=>sum+p.grams,0),r.flour);
  const content=(pref==='none'?html:html.match(/<section (?:aria-label="(?:Total ingredients|Quantités totales)"|data-whole-dough[^>]*)>([\s\S]*?)<\/section>/)[1]).replace(/<[^>]+>/g,'').replace(/[\u00a0\u202f]/g,' ');
  for(const part of r.flourParts){a.ok(content.includes(part.name));a.ok(content.includes(part.grams+' g'));}
  // Round 52 (3): the blend is the chosen share of the whole flour; the preferment comes out of the first flour.
  if(r.preferment)a.equal(r.flourParts[0].grams,Math.max(Math.round(r.flour*.6),r.preferment.prefFlour));
 }
});


test('recipe shows only the recipe (timing lives in Preparation) with the selected salt percentage and weighed yeast',()=>{
 for(const locale of ['en','fr']){
  const result=make();result.saltPct=2.8;result.salt=Math.round(result.flour*.028);result.yeast.convertedGrams=.54;
  const html=render(result,'none',undefined,locale,true);
  const text=html.replace(/<[^>]+>/g,'').replace(/[\u00a0\u202f]/g,' ');
  a.doesNotMatch(text,locale==='fr'?/Ajuster les horaires|Cuire /:/Adjust timing|· Bake /);
  a.match(text,locale==='fr'?/Sel2,8 %/:/Salt2.8%/);
  a.ok(text.includes(locale==='fr'?'0,5 g':'0.5 g'),'yeast reads to what a kitchen scale shows');
 }
});

test('yeast rows offer a practical measure when a spoon would miss the dose',()=>{
 for(const locale of ['en','fr'])for(const pref of ['none','poolish'])for(const dose of [.227,.54,.8]){
  const r=make('instant',pref);
  if(r.preferment)r.preferment.prefYeastGrams=dose;
  else {r.yeast.convertedGrams=dose;r.yeast.grams=dose;r.yeast.dilutionTip=null;}
  const html=render(r,pref,undefined,locale,false,{mode:'simple'});
  if(dose===.8)a.match(html,locale==='fr'?/¼ c. à café/:/¼ tsp/);
  else {
   // Round 42 (5): a direct dough's yeast help is the row's "?"; a preferment keeps its stage disclosure.
   if(pref==='none')a.ok(html.includes(require(`../messages/${locale}.json`).recipeOutput.precisionScaleTitle),'the weighing help behind the row’s "?"');
   else a.match(html,locale==='fr'?/comment la peser/:/how to weigh it/);
   if(pref!=='none')a.ok(html.includes(require(`../messages/${locale}.json`).recipeOutput.precisionScaleTitle));
  }
 }
});

test('poolish stage names the same chill time as the generated thermal schedule',()=>{
 const r=make('instant','poolish');
 const mixingTime=new Date(2026,10,3,17,15);
 for(const locale of ['en','fr']){
  r.thermal.prefermentCooldownHours=1.25;
  const text=render(r,'poolish',undefined,locale,false,{mixingTime});
  a.match(text,locale==='fr'?/Placez le poolish au frigo.*16\s*h\s*00/:/Refrigerate the poolish.*4:00pm/i);
  r.thermal.prefermentCooldownHours=0;
  a.doesNotMatch(render(r,'poolish',undefined,locale,false,{mixingTime}),/Placez la poolish au réfrigérateur|Refrigerate the poolish/i);
 }
});

// 14 Nov 2026: the container question is gone from both modes; nothing used its answer.
test('no recipe asks for a fermentation container',()=>{
 for(const locale of ['en','fr']){
  const label=locale==='fr'?'Récipient de fermentation':'Fermentation container';
  const simple=render(make(),'none',undefined,locale,false,{mode:'simple',onContainerCapacityChange(){}});
  const custom=render(make(),'none',undefined,locale,false,{mode:'custom',onContainerCapacityChange(){}});
  a.ok(!simple.includes(label),`${locale} simple`);
  a.ok(!custom.includes(label),`${locale} custom`);
 }
});
test('water percentage is the hydration set, and the starter flour line reads as a sentence',()=>{
 const r=make('sourdough','levain');
 const set=Math.round(r.water/r.flour*100);
 const text=render(r,'levain');
 a.doesNotMatch(text,/\d+\.\d%\s*hydration/);
 const fr=render(r,'levain',undefined,'fr');
 // Round 7: the whole dough gives the total flour and the final dough what is added, so no "+ N g from the starter" line.
 a.doesNotMatch(fr,/apportés par le levain/);
 a.doesNotMatch(fr,/équivalent\+|g via le levain/);
 a.ok(set>0);
});

test('custom preferment recipes put the whole dough first, the stages below in the same % column',()=>{
 for(const pref of ['poolish','biga']){
  const html=render(make('instant',pref),pref,undefined,'en',true);
  a.ok(html.indexOf('data-whole-dough')>-1&&html.indexOf('data-whole-dough')<html.indexOf('data-recipe-stages'));
  const stages=html.slice(html.indexOf('data-recipe-stages')).replace(/<[^>]+>/g,'');
  // Round 7 (owner): Custom's % column runs through the stages too, as % of the whole dough's flour, so the stages add up.
  const r=make('instant',pref);
  a.match(stages,new RegExp('Water(At room temperature)?'+(Math.round(r.preferment.prefWater/r.flour*1000)/10)+'%'));
  a.doesNotMatch(stages,/Remaining water/);
  a.doesNotMatch(html.replace(/<[^>]+>/g,''),/hydration/i);
 }
});
