const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),ts=require('typescript');
require.extensions['.tsx']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,f);
const {utils}=require('./load-production.cjs');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),{NextIntlClientProvider}=require('next-intl');
const Recipe=require('../app/components/RecipeOutput.tsx').default;
const {recommendedFlourName,flourShoppingName,flourGuidanceLines}=require('../app/lib/flourGuidance.ts');
// Round 93 (owner's design): the guided flour reads as two short lines (`flourGuidanceLines`); the tests look for each line.
const shownFlour=(locale)=>flourGuidanceLines(recommendedFlourName('neapolitan',locale));

function render(locale,mode,pref='none',yeast='instant',flourBlend,explicitFlour=false){
 const schedule=utils.buildSchedule(new Date('2026-09-21T08:00Z'),new Date('2026-09-22T18:00Z'),[],24,60,'hand','neapolitan');
 const result=utils.calculateRecipe('neapolitan','home_oven_standard',1,1000,24,'normal',schedule,4,yeast,mode,'hand',undefined,undefined,undefined,flourBlend,pref,null,20);
 const markup=renderToStaticMarkup(React.createElement(NextIntlClientProvider,{locale,messages:require(`../messages/${locale}.json`),timeZone:'UTC'},React.createElement(Recipe,{result,numItems:1,itemWeight:1000,styleName:'Neapolitan',styleKey:'neapolitan',mixerType:'hand',kitchenTemp:24,fermEquivHours:30,mode,prefermentType:pref,flourBlend,explicitFlour})));
 const html=markup.replace(/[\u00a0\u202f]/g,' ');
 return {html,result};
}

test('guided flour identity precedes water and has no dead-end flour hint in both languages',()=>{
 for(const locale of ['fr','en'])for(const pref of ['none','poolish','biga']){
  const {html}=render(locale,'simple',pref);
  const [name,second]=shownFlour(locale);
  const water=require(`../messages/${locale}.json`).recipeOutput.ingredientWater;
  assert.ok(html.indexOf(name)<html.indexOf(`>${water}</div>`),`${locale}/${pref}: flour identity beside first flour ingredient`);
  assert.ok(html.includes(name));assert.ok(html.includes(second));
  assert.doesNotMatch(html,/Bien choisir sa farine|Choosing flour|use Custom setup/);
  assert.doesNotMatch(html,/Recommended flour:|Farine conseillée :/);
 }
});

test('Simple retains explicit flour identities and stage weights without advanced percentage columns',()=>{
 const blend={flour1:'bread',flour2:'rye',flour3:'wholemeal',ratio1:60,ratio2:25,brandProduct:'Selected wheat',customFlour2Name:'Selected rye',customFlour3Name:'Selected wholemeal'};
 for(const locale of ['fr','en'])for(const [pref,yeast] of [['none','instant'],['poolish','instant'],['biga','instant'],['levain','sourdough']]){
  const {html,result}=render(locale,'simple',pref,yeast,blend,true);
  for(const name of ['Selected wheat','Selected rye','Selected wholemeal'])assert.ok(html.includes(name),`${locale}/${pref}: ${name}`);
  assert.ok(!html.includes(recommendedFlourName('neapolitan',locale)));
  assert.doesNotMatch(html,/% of flour · Weight|% de farine · Poids|Of which prefermented flour|Dont farine préfermentée|Choosing flour|Bien choisir sa farine/);
  const plain=html.replace(/<[^>]+>/g,'').replace(/[\u00a0\u202f]/g,' '); // round 114: the figure comes first, "339 g Selected wheat"
  if(result.preferment){
   const pf=result.preferment;
   // Round 52 (3): the whole flour holds the chosen blend; the final dough's first flour is its share less the preferment's.
   const t1=Math.round(result.flour*.6),w2=Math.round(result.flour*.25),w3=result.flour-t1-w2,w1=t1-pf.prefFlour;
   assert.ok(plain.replace(/(\d),(\d)/g,'$1$2').includes(`${w1} gSelected wheat`));
   assert.ok(plain.replace(/(\d),(\d)/g,'$1$2').includes(`${w2} gSelected rye`));
   assert.ok(plain.replace(/(\d),(\d)/g,'$1$2').includes(`${w3} gSelected wholemeal`));
   // Round 7: the poolish/biga stage names the flour it takes instead of "Use your primary flour (…)".
   assert.match(html.slice(html.indexOf('data-stage="preferment"'),html.indexOf('data-stage="final"')).replace(/<[^>]+>/g,''),/Selected wheat/);
  }
  if(result.sourdough){
   const breakdown=result.flourParts.map((part,index)=>part.grams-(index===0?Math.round(result.sourdough.starterGramsMid/2):0));
   for(const grams of breakdown)assert.ok(plain.includes(grams+' g'));
   assert.equal(breakdown.reduce((sum,n)=>sum+n,0),result.flour-Math.round(result.sourdough.starterGramsMid/2));
   // Round 7: the whole dough is open at the top in both modes (was a closed "Total ingredients" in Simple).
   assert.ok(html.indexOf('data-whole-dough')>-1&&html.indexOf('data-whole-dough')<html.indexOf('data-recipe-stages'));
  }
 }
});

test('selected unbranded flour names use the recipe language in both modes',()=>{
 const blend={flour1:'pizza00',flour2:null,ratio1:100};
 for(const locale of ['fr','en'])for(const mode of ['simple','custom'])for(const pref of ['none','poolish','biga']){
  const {html}=render(locale,mode,pref,'instant',blend,true);
  const expected=locale==='fr'?'Farine à pizza 00':'Pizza flour 00';
  assert.ok(html.includes(expected),`${locale}/${mode}: localized selected flour`);
  if(locale==='fr')assert.ok(!html.includes('Pizza flour 00'));
 }
});

test('guided starter accounting: whole flour at the top, the flour added beside the levain in the final dough',()=>{
 for(const locale of ['fr','en']){
  const {html,result}=render(locale,'simple','levain','sourdough');
  assert.ok(shownFlour(locale).every(line=>html.includes(line)));
  const half=Math.round(result.sourdough.starterGramsMid/2);
  // Round 7: the whole dough gives the total flour, the final dough what is added beside the levain.
  assert.match(html.slice(0,html.indexOf('data-recipe-stages')).replace(/<[^>]+>/g,'|').replace(/[\u00a0\u202f]/g,' '),new RegExp(`\\|${result.flour}\\|+ ?g\\|`));
  assert.match(html.slice(html.indexOf('data-stage="final"')).replace(/<[^>]+>/g,'|').replace(/[\u00a0\u202f]/g,' '),new RegExp(`\\|${result.flour-half}\\|+ ?g\\|`));
 }
});

test('custom products and three-flour blends are not replaced with generic buying guidance',()=>{
 const flourBlend={flour1:'bread',flour2:'rye',flour3:'wholemeal',ratio1:60,ratio2:25,brandProduct:'Selected wheat',customFlour2Name:'Selected rye',customFlour3Name:'Selected wholemeal'};
 for(const locale of ['fr','en'])for(const pref of ['none','poolish']){
  const {html}=render(locale,'custom',pref,'instant',flourBlend);
  for(const name of ['Selected wheat','Selected rye','Selected wholemeal'])assert.ok(html.includes(name));
  assert.ok(!html.includes(recommendedFlourName('neapolitan',locale)));
  assert.doesNotMatch(html,/Bien choisir sa farine|Choosing flour/);
 }
});

test('preferment and starter total flour identities do not misstate final-dough blend ratios',()=>{
 const blend={flour1:'bread',flour2:'rye',flour3:'wholemeal',ratio1:60,ratio2:25,brandProduct:'Selected wheat',customFlour2Name:'Selected rye',customFlour3Name:'Selected wholemeal'};
 for(const locale of ['fr','en'])for(const [pref,yeast] of [['poolish','instant'],['biga','instant'],['levain','sourdough']]){
  const {html,result}=render(locale,'custom',pref,yeast,blend);
  const totalSection=html.match(/<section (?:aria-label="(?:Total ingredients|Quantités totales)"|data-whole-dough[^>]*)>([\s\S]*?)<\/section>/)?.[1];
  assert.ok(totalSection,`${locale}/${pref}: total ingredients are retained`);
  for(const name of ['Selected wheat','Selected rye','Selected wholemeal'])assert.ok(totalSection.includes(name));
  assert.ok(!totalSection.includes('Selected wheat + Selected rye'));
  assert.doesNotMatch(totalSection,/(?:60|25|15)\s*%\s*Selected/);
  assert.equal(flourShoppingName('neapolitan',locale,'custom',blend,false),'Selected wheat + Selected rye + Selected wholemeal');
  if(result.preferment){
   const pf=result.preferment;
   const primaryFinal=Math.round(pf.finalFlour*blend.ratio1/100);
   assert.ok(pf.prefFlour+primaryFinal>result.flour*blend.ratio1/100,'Primary-flour preferment makes whole-recipe proportions differ');
   assert.match(html.slice(html.indexOf('data-stage="preferment"'),html.indexOf('data-stage="final"')).replace(/<[^>]+>/g,''),/Selected wheat/);
   assert.ok(html.includes('data-recipe-stages'));
  }
 }
 for(const locale of ['fr','en']){
  assert.equal(flourShoppingName('neapolitan',locale,'custom',blend),'60 % Selected wheat + 25 % Selected rye + 15 % Selected wholemeal');
  assert.equal(flourShoppingName('neapolitan',locale,'custom',{...blend,ratio1:100},false),'Selected wheat');
 }
});
