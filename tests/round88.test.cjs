// Round 88 (21 Dec 2026, owner-approved "Recipe water row, ingredient card, flour page trim"):
// (1) the Recipe's Water row says what (its grams, then ONE grey line: the ice split, or the temperature), Preparation's
// mixing step says how (the ice with a mixer or by hand, and the reserve where the water goes in); no "Let it melt";
// numbers unchanged. (2) The ingredients sit in one light card. (3) Flour page: no "to check" line (one StepPage line for
// all five Customize pages, removed everywhere), no style heading, one label on the selected bag, the storage as one row
// under it, Filters closed unless a filter is in use.
const {test}=require('node:test'),a=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
const resolve=Module._resolveFilename;
Module._resolveFilename=function(request,...args){return resolve.call(this,request.startsWith('@/')?path.join(__dirname,'..',request.slice(2)):request,...args)};
require.extensions['.tsx']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,resolveJsonModule:true},fileName:filename}).outputText,filename);
const {utils}=require('./load-production.cjs');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),{NextIntlClientProvider}=require('next-intl');
const WP=require('../app/components/WaterPreparation.tsx');
const {storageSummary}=require('../app/components/ClimatePicker.tsx');
const Guide=require('../app/components/BakeGuide.tsx').default;
const Recipe=require('../app/components/RecipeOutput.tsx').default;
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const code=s=>s.split('\n').filter(l=>!/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(l)).join('\n');
const plain=s=>s.replace(/[\u00a0\u202f]/g,' ');

function bake(style,{mixer='hand',temp=30,numItems=4,weight=260,hours=26}={}){
  const start=new Date('2030-06-01T08:00Z'),end=new Date(+start+hours*3600000);
  const schedule=utils.buildSchedule(start,end,[],temp,45,mixer,style,numItems,1,false);
  const recipe=utils.calculateRecipe(style,'home_oven_standard',numItems,weight,temp,'normal',schedule,6,'instant','custom',mixer);
  return {schedule,recipe};
}
function guideText(style,lang,opts={}){
  const {schedule,recipe}=bake(style,opts),mixer=opts.mixer??'hand',temp=opts.temp??30;
  const props={schedule,recipe,mixerType:mixer,styleKey:style,kitchenTemp:temp,numItems:opts.numItems??4,oil:recipe.oil>0?1:0,hydration:recipe.hydration??65,ovenType:'home_oven_standard',locale:lang,units:'metric'};
  const original=React.useState;let html='';
  for(let step=1;step<=4;step++){
    React.useState=initial=>original(initial===1?step:initial);
    try{html+=renderToStaticMarkup(React.createElement(NextIntlClientProvider,{locale:lang,messages:require('../messages/'+lang+'.json'),timeZone:'UTC'},React.createElement(Guide,props)));}
    finally{React.useState=original;}
  }
  return {text:plain(html.replace(/<[^>]+>/g,' ').replace(/&#x27;/g,'\'').replace(/&amp;/g,'&').replace(/\s+/g,' ')),recipe,schedule};
}
const iceOf=(recipe,temp,mixer)=>WP.waterSplit({waterGrams:recipe.water,targetTemp:recipe.waterTemp,kitchenTemp:temp,fridgeTemp:4,source:'room',idealWaterTemp:recipe.thermal?.idealWaterTemp,directIceSupported:mixer==='spiral'})?.ice??0;

test('1: the Recipe water line is the ice split, else the temperature; the parts add up; FR spacing', () => {
  const ice=WP.waterRowLine({waterGrams:421,targetTemp:7,kitchenTemp:28,fridgeTemp:4,source:'room',locale:'en',units:'metric'});
  a.equal(ice.ice,true);
  const [w,i]=ice.text.match(/^(\d+) g water \+ (\d+) g ice$/).slice(1).map(Number);a.equal(w+i,421);
  // The owner's screenshot: 339 g water + 82 g ice for 421 g at 7 °C (byte-identical to the old step's amounts).
  a.equal(ice.text,'339 g water + 82 g ice');
  const fr=WP.waterRowLine({waterGrams:421,targetTemp:7,kitchenTemp:28,fridgeTemp:4,source:'room',locale:'fr',units:'metric'});
  a.equal(fr.text,'339\u202fg d’eau + 82\u202fg de glace');
  a.deepEqual(WP.waterRowLine({waterGrams:421,targetTemp:21,kitchenTemp:21,fridgeTemp:4,source:'room',locale:'en',units:'metric'}),{text:'At 21°C',ice:false});
  a.equal(WP.waterRowLine({waterGrams:421,targetTemp:21,kitchenTemp:21,fridgeTemp:4,source:'room',locale:'fr',units:'metric'}).text,'À 21\u00a0°C');
  // A fridge/room split or a feel is no longer on the Recipe (Preparation's water line keeps it): the temperature alone.
  a.equal(WP.waterRowLine({waterGrams:421,targetTemp:20,kitchenTemp:24,fridgeTemp:6,source:'room',locale:'en',units:'metric'}).text,'At 20°C');
});

test('1: the Recipe shows no numbered list and no reserve sentence, Simple and Custom', () => {
  const {recipe}=bake('neapolitan',{temp:28});a.ok(recipe.waterReserve>0,'a reserve by hand at 28 °C');
  recipe.waterTemp=7;
  for(const mode of ['simple','custom'])for(const locale of ['en','fr']){
    const html=renderToStaticMarkup(React.createElement(NextIntlClientProvider,{locale,messages:require(`../messages/${locale}.json`),timeZone:'UTC'},
      React.createElement(Recipe,{result:recipe,numItems:4,itemWeight:260,styleName:'Neapolitan',styleKey:'neapolitan',mixerType:'hand',kitchenTemp:28,fermEquivHours:26,mode,wastePct:1.5})));
    a.doesNotMatch(html,/data-water-steps|data-water-reserve|Let it melt|Laissez fondre|Hold back|Gardez .* de côté/,`${mode} ${locale}`);
    a.match(html,/data-water-split/,`${mode} ${locale}: the split line`);
    a.equal((html.match(/data-ingredient-card/g)||[]).length,1,'one ingredient card');
  }
});

test('1: Preparation says how: the ice by hand or with a mixer, the reserve where the water goes in', () => {
  for(const lang of ['en','fr']){
    const hand=guideText('neapolitan',lang,{mixer:'hand',temp:30});
    a.ok(iceOf(hand.recipe,30,'hand')>0,'ice at 30 °C');
    a.ok(hand.text.includes(lang==='fr'?'Remuez jusqu’à ce que la glace ait fondu.':'Stir until the ice is gone.'),'by hand: stir');
    a.ok(!/Add the ice with the water|Ajoutez la glace avec/.test(hand.text));
    const kept=hand.recipe.waterReserve;a.ok(kept>0);
    a.ok(hand.text.includes(lang==='fr'?`Gardez ${kept} g d’eau de côté, pas la glace : un peu pour la levure, le reste seulement si la pâte tient.`:`Keep ${kept} g of the water aside, not the ice: a little for the yeast, the rest only if the dough holds.`/* round 115 (A1) */),'the reserve on the mixing step');
    // The ice comes before the water goes in.
    a.ok(hand.text.indexOf(lang==='fr'?'Remuez jusqu’à':'Stir until')<hand.text.indexOf(lang==='fr'?'Mélangez la farine':'Mix the flour'));
    const stand=guideText('neapolitan',lang,{mixer:'stand',temp:30});
    a.ok(iceOf(stand.recipe,30,'stand')>0);
    a.ok(stand.text.includes(lang==='fr'?'Ajoutez la glace avec l’eau ; elle fond pendant le pétrissage.':'Add the ice with the water; it melts as it mixes.'),'mixer: with the water');
    a.ok(!/Stir until the ice|Remuez jusqu’à ce que la glace/.test(stand.text));
    a.doesNotMatch(hand.text+stand.text,/Let it melt|Laissez fondre|measured ice during mixing/);
    // No ice: nothing about ice.
    const cool=guideText('neapolitan',lang,{mixer:'hand',temp:20});
    a.equal(iceOf(cool.recipe,20,'hand'),0);
    a.doesNotMatch(cool.text,/the ice|la glace/);
  }
  a.equal(WP.iceMixWords('spiral',false),'Add the ice with the water; it melts as it mixes.');
  a.equal(WP.iceMixWords('no_knead',true),'Remuez jusqu’à ce que la glace ait fondu.');
  a.equal(WP.holdBackWords('15\u202fg',true),'Gardez 15\u202fg de côté\u00a0; ajoutez-les seulement si la pâte tient.');
});

test('1: "Let it melt" is gone from the app; the numbers stay the engine\'s', () => {
  for(const f of ['app/components/WaterPreparation.tsx','app/components/RecipeOutput.tsx','app/components/BakeGuide.tsx'])
    a.doesNotMatch(code(read(f)),/Let it melt|Laissez fondre/,f);
  // The row reads the same split the guide and the shopping list read (`waterSplit`), no new arithmetic.
  a.match(read('app/components/WaterPreparation.tsx'),/export function waterRowLine[\s\S]*?const split = waterSplit\(args\);/);
});

test('2: the ingredient card: white, 1 px border, 18 px radius, the card shadow, 16 px inside; errands outside', () => {
  const css=read('app/globals.css');
  a.match(css,/\.bh-ingredient-card \{ min-width:0; padding:16px; background:var\(--card\); border:1px solid var\(--border\); border-radius:18px; box-shadow:var\(--card-shadow\); \}/);
  const ro=read('app/components/RecipeOutput.tsx');
  const open=ro.indexOf('<div data-ingredient-card'),close=ro.indexOf('</PctColumn.Provider>\n      </div>');
  a.ok(open>0&&close>open,'the card wraps the table');
  a.ok(!ro.slice(open,close).includes('afterIngredients'),'what follows the table stays outside');
  a.doesNotMatch(ro,/data-errand/,'the errand rows are the page\'s, outside RecipeOutput');
});

test('3: flour page: no walk line, no style heading, one label, storage row under the bag, filters closed', () => {
  const page=read('app/[locale]/page.tsx'),picker=read('app/components/FlourPicker.tsx'),cat=read('app/components/FlourCatalogueBrowser.tsx');
  a.doesNotMatch(page,/data-walk-tag|pageTag/);
  a.doesNotMatch(picker,/data-recent-title/);
  a.match(picker,/tag: tapped \? selectedTag : historyOf\(r\)/); // round 90: only the selected bag is a card
  a.match(picker,/\{card\.selected && storage\}/);
  a.match(page,/storage=\{flourChosen \? <div style=\{\{marginTop:4\}\}><ClimatePicker/);
  a.match(cat,/<details data-flour-filters open=\{filtersOpen\|\|filtersActive\} onToggle=\{e=>setFiltersOpen\(e\.currentTarget\.open\)\}>/);
  a.match(cat,/const \[filtersOpen,setFiltersOpen\]=useState\(false\);/);
  a.deepEqual(storageSummary('normal',false,false),['Storage · Normal, room temperature','Storage · Normal, room temp.','Normal, room temp.']);
  a.equal(storageSummary('normal',false,true)[0],'Stockage · normale, température ambiante');
  a.equal(storageSummary('humid',true,false)[0],'Storage · Humid, cold from the fridge');
  a.equal(storageSummary('very-humid',true,true)[2],'Très humide, du frigo');
});
