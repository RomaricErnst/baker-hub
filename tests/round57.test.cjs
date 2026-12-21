// Round 57 (9 Dec 2026, owner): a protocol adapted to the flour. (2) a mill-published W is stated (fermentation only);
// (3) a biga whose strongest flour has a known W under 300 gets one quiet line; (1) bassinage, (6) home-oven rim.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const resolve=Module._resolveFilename,original=Module._load;
Module._resolveFilename=function(r,...x){return resolve.call(this,r.startsWith('@/')?path.join(__dirname,'..',r.slice(2)):r,...x)};
Module._load=function(id,parent,main){if(id==='next-intl')return {useLocale:()=>'en',useTranslations:()=>()=>''};return original.call(this,id,parent,main);};
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,resolveJsonModule:true},fileName:f}).outputText,f);
require.extensions['.tsx']=compile;require.extensions['.ts']=compile;
const B=require('../app/components/FlourCatalogueBrowser.tsx');
const BF=require('../app/utils/bigaFlour.ts');
const DB=require('../lib/flourCatalogue.json');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const pick=id=>{const f=DB.find(x=>x.id===id);a.ok(f,id);return f;};
const asBlend=(id,extra={})=>{const f=pick(id);return {flour1:B.flourBehaviour(f),flour2:null,ratio1:100,w1:B.flourEngineW(f),w1Source:B.catalogueWSource(f),brandProduct:`${f.brand} ${f.name}`,...extra};};

test('(3) biga note: a known W under 300 says so, with the published range; 300+ or unknown W says nothing',()=>{
  a.equal(BF.bigaLightFlourLine(BF.bigaLightFlour(asBlend('caputo_nuvola')),false),'Nuvola (W 270–290) is light for a long biga: a poolish suits it better.');
  a.equal(BF.bigaLightFlourLine(BF.bigaLightFlour(asBlend('caputo_nuvola')),true),'Nuvola (W 270–290) est un peu faible pour une biga longue : un poolish lui convient mieux.');
  a.ok(BF.bigaLightFlour(asBlend('caputo_pizzeria')));
  // Round 89: Caputo Cuoco is folded into Caputo Saccorosso (the same W 300–320).
  for(const id of ['caputo_saccorosso','petra_5037','caputo_manitoba','stagioni_gold'])a.equal(BF.bigaLightFlour(asBlend(id)),null,id);
  a.equal(BF.bigaLightFlour(asBlend('caputo_bio')),null,'estimated W: no note');
  a.equal(BF.bigaLightFlour({flour1:'pizza00',flour2:null,ratio1:100}),null,'default flour');
  // The biga takes the strongest flour: Nuvola with Manitoba Oro is fine.
  const oro=pick('caputo_manitoba');
  a.equal(BF.bigaLightFlour(asBlend('caputo_nuvola',{flour2:'pizza00',ratio1:70,w2:B.flourEngineW(oro),w2Source:'exact',customFlour2Name:`${oro.brand} ${oro.name}`})),null);
  // A W the baker typed is known too.
  a.equal(BF.bigaLightFlour({flour1:'pizza00',flour2:null,ratio1:100,w1:240,w1Source:'manual',brandProduct:'My 00'}).wText,'W 240');
});

test('(3) the note sits on the Preferment step and under the Recipe\'s biga stage, with the poolish as a quiet way',()=>{
  const picker=read('app/components/PrefermentPicker.tsx'),out=read('app/components/RecipeOutput.tsx'),page=read('app/[locale]/page.tsx');
  a.match(picker,/data-biga-flour-note/);a.match(picker,/data-biga-use-poolish[^>]*onClick=\{\(\) => onSelect\('poolish'\)\}/);
  a.match(out,/data-biga-flour-note/);a.match(out,/data-biga-see-poolish/);
  a.match(page,/bigaNote=\{bigaFlourLine\}/);a.match(page,/openSetupStep\(8,true\)/);
});

const {utils,data}=require('./load-production.cjs');
const start=new Date('2026-12-09T08:00Z');
const plan=style=>utils.buildSchedule(start,new Date(+start+24*3600000),[],22,45,'hand',style,4,1,false);
const recipe=(style,oven,T,mixer,hum='normal',extra={})=>utils.calculateRecipe(style,oven,4,style in data.PIZZA_STYLES?260:450,T,hum,plan(style),6,'instant','simple',mixer);

test('(1) bassinage: 65 %+ by hand or in a 26 °C+ kitchen keeps the full water and holds 8 % back as Water 2',()=>{
  // Hot kitchen, by hand: no −2, the reserve is the margin.
  const hot=utils.recommendedHydration('neapolitan','home_oven_standard',30,'normal',null,'hand');
  a.equal(hot.reserve,true);a.equal(hot.kitchen,0);a.equal(hot.total,utils.recommendedHydration('neapolitan','home_oven_standard',30,'normal',null).total+2);
  const r=recipe('neapolitan','home_oven_standard',30,'hand');
  a.equal(r.hydration,hot.total);a.equal(r.waterReserve,Math.round(r.water*0.08/5)*5);
  a.ok(r.waterReserve/r.water>=0.05&&r.waterReserve/r.water<=0.10);
  // A stand mixer in a cool kitchen: no reserve, today's sum. A hot kitchen with a mixer: the reserve.
  // Round 60 (g, FB C13): a mixer above 65 % keeps a Water 2 too (the hydration sum is unchanged); at 65 % or less, none.
  const standCool=recipe('neapolitan','home_oven_standard',22,'stand');
  a.ok(standCool.hydration>65&&standCool.waterReserve>0);
  a.equal(standCool.hydration,utils.recommendedHydration('neapolitan','home_oven_standard',22,'normal',null,'stand').total);
  a.equal(recipe('neapolitan','pizza_oven',22,'stand').waterReserve,undefined);
  a.ok(recipe('neapolitan','home_oven_standard',30,'stand').waterReserve>0);
  // Under 65 %: no reserve, and the hot −2 stays (pizza oven Neapolitan, 30 °C).
  const low=recipe('neapolitan','pizza_oven',30,'hand');a.equal(low.waterReserve,undefined);
  a.equal(low.hydration,utils.recommendedHydration('neapolitan','pizza_oven',30,'normal',null).total);
  // Very humid counts as the hot −2 does.
  a.equal(utils.recommendedHydration('neapolitan','home_oven_standard',22,'very-humid',null,'hand').reserve,true);
});

test('(1) Water 1 never goes under the style floor; enriched doughs never get a reserve; the DDT counts both waters',()=>{
  const b=recipe('baguette','standard_bread',30,'hand');
  a.ok(b.waterReserve>0);a.ok((b.water-b.waterReserve)/b.flour*100>=65-0.5,'baguette floor 65');
  for(const st of ['brioche','pain_mie','pain_viennois'])a.equal(recipe(st,'standard_bread',30,'hand').waterReserve,undefined,st);
  // The water temperature is solved for all the water (both waters at the line's temperature).
  const r=recipe('neapolitan','home_oven_standard',30,'hand');
  a.ok(r.thermal&&Math.abs(r.thermal.doughTempC-r.thermal.targetDoughTemp)<1.5);
});

test('(1) the Recipe and the guide say Water 1 / Water 2, only if the dough holds',()=>{
  const out=read('app/components/RecipeOutput.tsx'),guide=read('app/components/BakeGuide.tsx');
  // Round 88 (owner): the Recipe gives the water's amount; "only if the dough holds" is Preparation's (`holdBackWords`).
  a.doesNotMatch(out,/data-water-reserve/);a.match(guide,/holdBackWords\(waterAmount\(keptWater\)/);
  const wp=read('app/components/WaterPreparation.tsx');a.match(wp,/only if the dough holds/);a.match(wp,/seulement si la pâte tient/);
  // Round 68 (05): the guide's reserve step leads with its decision ("Reserve · 50 g", then smooth / slack).
  // Round 85 (owner A): the Recipe's labels in Preparation, "Water held back · 50 g".
  a.match(guide,/`Water held back · \$\{waterAmount\(keptWater\)\}`/);
  a.match(guide,/'Leave the reserve out\.'/);a.match(guide,/'N’ajoutez pas la réserve\.'/);
  a.doesNotMatch(guide,/hydration>70&&mixerType/);
});

test('(6) home oven: the rim untouched with the air pushed to it, a full preheat at the top setting, the grill, the tray\'s limit',()=>{
  for(const lang of ['en','fr']){
    const m=JSON.parse(read(`messages/${lang}.json`)).bakeGuide.bake;
    const std=JSON.stringify(m.homeStandard),steel=JSON.stringify(m.homeSteel);
    if(lang==='en'){
      a.match(std,/pushing the air to the edge, and leave a 1–2 cm rim untouched/);a.match(std,/highest setting after a full preheat \(45 min or more\)/);
      a.match(std,/broiler\/grill/);a.match(std,/A thin tray stores little heat/);a.match(std,/baking steel/);
      a.match(steel,/pushing the air to the edge/);a.doesNotMatch(std,/Low temperature/);
    }else{
      a.match(std,/pousser l’air vers le bord/);a.match(std,/four à son maximum après un préchauffage complet/);a.match(std,/sous le gril/);
      a.match(std,/Une plaque fine stocke peu de chaleur/);a.match(steel,/pousser l’air vers le bord/);
    }
  }
  const {ovenTopWord}=require('../app/utils/ovenWords.ts');
  a.match(ovenTopWord('1–2 min under the broiler/grill',true),/the broiler,?/);a.match(ovenTopWord('1–2 min under the broiler/grill',false),/the grill/);
});

test('(1) batch merge: a hot kitchen keeps the −2 where the floor leaves no room for the reserve (pan 68 %, not 69 % with no Water 2)',()=>{
  const U=require('../app/utils.ts');
  const plan=U.buildSchedule(new Date('2026-12-09T08:00Z'),new Date('2026-12-10T08:00Z'),[],22,45,'hand','pan',4,1,false);
  for(const [T,hum] of [[28,'normal'],[22,'very-humid']]){
    const h=U.recommendedHydration('pan','pizza_oven',T,hum,null,'hand');
    a.equal(h.total,68,`${T} ${hum}`);a.equal(h.reserve,false);
    const r=U.calculateRecipe('pan','pizza_oven',4,260,T,hum,plan,6,'instant','simple',null);
    a.equal(r.hydration,68);a.equal(r.waterReserve,undefined);
  }
  // A dough with room above its floor still takes the reserve in place of the −2.
  const n=U.recommendedHydration('neapolitan','home_oven_standard',30,'normal',null,'hand');
  a.equal(n.total,66);a.equal(n.reserve,true);
});
