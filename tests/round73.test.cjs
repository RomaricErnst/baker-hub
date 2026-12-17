// Round 73 (17 Dec 2026): credibility inside the app, owner-approved items 1–7. Every explanation is the calculation's own:
// the panel reads the recipe's hydration sum, the yeast model's inputs and the plan's hours; the flour figures their
// catalogue evidence; the Neapolitan reference the constants the app already holds.
const {test}=require('node:test'),a=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const resolve=Module._resolveFilename;
Module._resolveFilename=function(r,...x){return resolve.call(this,r.startsWith('@/')?path.join(__dirname,'..',r.slice(2)):r,...x);};
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,resolveJsonModule:true},fileName:f}).outputText,f);
require.extensions['.ts']=compile;require.extensions['.tsx']=compile;
process.env.TZ='Asia/Singapore';
const utils=require('../app/utils.ts');
const W=require('../app/utils/recipeWhy.ts');
const copy=require('../app/utils/setupCopy.ts');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const page=read('app/[locale]/page.tsx');
const temp=c=>`${Math.round(c)}°C`,tempFr=c=>`${Math.round(c)}\u00a0°C`;

test('1: "Why this recipe?" reads the recipe\'s own sum and the yeast model\'s inputs', () => {
  // Classic Neapolitan, home oven, 22 °C: the sum the recipe uses.
  const sum=utils.recommendedHydration('neapolitan','home_oven_standard',22,'normal',utils.recipeFlourBlend?undefined:undefined,'hand');
  const rows=W.recipeWhyRows({locale:'en',styleKey:'neapolitan',ovenType:'home_oven_standard',hydration:sum.total,manualHydration:false,recommended:sum.total,sum,flourMeasured:false,
    yeast:{kind:'commercial',amount:'1.2 g'},planH:23.5,fridgeH:18.5,kitchenC:22,doughC:23,preferment:null,temp});
  a.deepEqual(rows.map(r=>r.key),['hydration','yeast','kitchen']);
  a.equal(rows[0].lead,`${sum.total}% water`);
  a.equal(rows[0].text,`Naples: about 55–62.5% in an oven above 450°C. This style starts at 62%. Your oven adds 4 points: ${sum.total}%.`);
  a.equal(rows[1].lead,'Yeast 1.2 g');
  a.equal(rows[1].text,'For 22°C and 23 h 30 from mixing to baking, 18 h 30 of it in the fridge.');
  a.equal(rows[2].text,'The water is set for a dough at 23°C after mixing.');
  // The Naples line only beside a home oven above its range; a pizza oven reads the sum alone.
  const po=utils.recommendedHydration('neapolitan','pizza_oven',22,'normal',undefined,'hand');
  const r2=W.recipeWhyRows({locale:'en',styleKey:'neapolitan',ovenType:'pizza_oven',hydration:po.total,manualHydration:false,recommended:po.total,sum:po,flourMeasured:false,yeast:null,planH:null,fridgeH:0,kitchenC:22,doughC:null,preferment:null,temp});
  a.doesNotMatch(r2[0].text,/Naples/);a.equal(r2.length,1);
  // A typed hydration is the baker's, with the recommendation beside it.
  const r3=W.recipeWhyRows({locale:'fr',styleKey:'contemporary',ovenType:'home_oven_standard',hydration:72,manualHydration:true,recommended:70,sum,flourMeasured:false,
    yeast:{kind:'commercial',amount:null},planH:27,fridgeH:21,kitchenC:18,doughC:23,preferment:{type:'poolish',pct:30,hours:9.5,place:'room'},temp:tempFr});
  a.equal(r3[0].text,'Votre choix\u00a0; conseillé 70\u202f%.');
  a.equal(r3[1].lead,'Levure de la pâte finale');
  a.equal(r3[1].text,'Pour 18\u00a0°C et 27 h du pétrissage à la cuisson, dont 21 h au réfrigérateur.');
  a.equal(r3[2].lead,'Poolish 30\u202f%');
  a.equal(r3[2].text,'30\u202f% de la farine fermente 9 h 30 à température ambiante avant le pétrissage.');
  // A levain says why its share is what it is.
  const r4=W.recipeWhyRows({locale:'en',styleKey:'pain_levain',ovenType:'dutch_oven',hydration:78,manualHydration:false,recommended:78,sum:{style:78,oven:0,kitchen:0,flour:0},flourMeasured:false,
    yeast:{kind:'levain',pct:15,source:'raised'},planH:22,fridgeH:9.75,kitchenC:30,doughC:null,preferment:null,temp});
  a.equal(r4[1].lead,'15% levain');a.equal(r4[1].text,'Raised to fit your times: 30°C and 22 h from mixing to baking, 9 h 45 of it in the fridge.');
  // A recorded bake's recipe may carry only its weighed grams (retention-round2's Maya): no row for what it lacks, no throw.
  a.deepEqual(W.recipeWhyRows({locale:'en',styleKey:'neapolitan',ovenType:'home_oven_standard',hydration:undefined,manualHydration:false,recommended:66,sum,flourMeasured:false,yeast:null,planH:25.5,fridgeH:20,kitchenC:30,doughC:undefined,preferment:null,temp}),[]);
  // Hours read like the plan's own bar.
  a.equal(W.planHours(18.5),'18 h 30');a.equal(W.planHours(0.75),'45 min');a.equal(W.planHours(24),'24 h');
});

test('1: the page builds the panel from the recipe on screen and keeps the quiet line inside it', () => {
  a.match(page,/<details data-why-recipe /);
  a.match(page,/const hydSum=recommendedHydration\(styleKey,ovenType as OvenType,kitchenTemp,humidity,recipeFlourBlend\(styleKey,'custom',flourChosen\?flourBlend:undefined\),mixerType \?\? 'hand'\);/);
  a.match(page,/amount:r\.preferment\|\|!Number\.isFinite\(r\.yeast\.convertedGrams\)\?null:formatYeastDose\(r\.yeast\.convertedGrams,locale\)/);
  a.match(page,/fridgeH:schedule\.totalColdHours\?\?0/);
  a.match(page,/\{fr\?'Comment Baker Hub calcule →':'How Baker Hub calculates →'\}/);
  a.match(page,/data-why-how href=\{fr\?'\/fr\/how-it-works':'\/how-it-works'\} onClick=\{\(\)=>markPageBack\(\)\}/); // round 74: the science page
  // Collapsed, it takes the quiet line's height (44 px target, 21 px in the flow).
  a.match(page,/lineHeight:'44px',margin:'-12px 0 -11px'/);
});

test('2: Customize says what it opens, by product, one line at 320 px', () => {
  a.equal(copy.customizeLabel(false,{levain:false,preferments:['none','poolish','biga','levain']}),'Customize · oven, flour, poolish & biga');
  a.equal(copy.customizeLabel(true,{levain:false,preferments:['none','poolish','biga','levain']}),'Personnaliser · four, farine, poolish, biga');
  a.equal(copy.customizeLabel(false,{levain:true,preferments:[]}),'Customize · starter, feeds, flour');
  a.equal(copy.customizeLabel(true,{levain:true,preferments:[]}),'Personnaliser · levain, rafraîchis, farine');
  a.equal(copy.customizeLabel(false,{levain:false,preferments:['none','poolish']}),'Customize · oven, flour, poolish');
  a.equal(copy.customizeLabel(false,{levain:false,preferments:[]}),'Customize · oven, flour, yeast');
  a.match(page,/data-customize-link className="bh-back-action" style=\{\{justifySelf:'center',margin:0,paddingLeft:0,paddingRight:0,whiteSpace:'nowrap'/);a.match(page,/>\{customizeRowLabel\}<\/button>/);
});

test('3: the pizza row grows with the party; the navigator names the menu', () => {
  a.equal(copy.chooseToppingsLabel(false,true,2),'Choose toppings');
  a.equal(copy.chooseToppingsLabel(false,true,3),'Plan your pizzas');
  a.equal(copy.chooseToppingsLabel(false,true,5),'Plan your pizzas');
  a.equal(copy.chooseToppingsLabel(false,true,6),'Plan your pizza party');
  a.equal(copy.chooseToppingsLabel(true,true,8),'Organiser votre soirée pizza');
  a.equal(copy.partyEntryDetail(false,5),null);
  a.equal(copy.partyEntryDetail(false,6),'Toppings, shopping, serving order');
  a.equal(copy.partyEntryDetail(true,8),'Garnitures, courses, ordre de service');
  a.equal(copy.chooseToppingsLabel(false,false,8),'Choose fillings (optional)','breads unchanged');
  a.equal(copy.pizzaMenuName(false,1),'Pizzas');a.equal(copy.pizzaMenuName(false,4),'Pizza menu');a.equal(copy.pizzaMenuName(true,4),'Carte des pizzas');
});

test('4: biology reads as an estimate; grams stay exact', () => {
  const pt=require('../app/utils/peakTime.ts');
  a.equal(pt.readyLabel({from:new Date(2026,11,17,16),to:new Date(2026,11,17,19)},false),'ready ~4–7pm');
  a.equal(pt.readyLabel({from:new Date(2026,11,17,16),to:new Date(2026,11,17,19)},true),'prêt ~16h–19h');
  const sp=read('app/components/SchedulePicker.tsx');
  const code=sp.split('\n').filter(l=>!/^\s*\/\//.test(l)).join('\n'); // comments may name the old words
  for(const s of ['your dough will still be great','peaks right when you\'ll mix','so it peaks at mix','dough will still be good','la pâte sera quand même bonne'])a.ok(!code.includes(s),s);
  a.match(page,/`Recommended \$\{formatPercent\(recommendedHyd,locale\)\} · `/);
});

test('5: flour figures carry their provenance from the catalogue\'s own evidence', () => {
  const {FLOUR_DB}=require('../lib/flourDatabase.ts');
  const B=require('../app/components/FlourCatalogueBrowser.tsx');
  const nuvola=FLOUR_DB.find(f=>f.id==='caputo_nuvola');
  const w=B.figureSource(nuvola,B.strengthField(nuvola),false);
  a.equal(w.kind,'mill');a.equal(w.label,'Manufacturer specification');a.equal(w.site,'mulinocaputo.it');a.match(w.checked,/2026/);
  // Every catalogue figure: a mill or specialist value has a recorded tier, anything else reads as an estimate.
  let est=0,mill=0,spec=0;
  for(const f of FLOUR_DB)for(const field of [B.strengthField(f),'protein']){const s=B.figureSource(f,field,false);
    const tier=f.sourcing?.[field]?.tier;
    if(s.kind==='estimate'){est++;a.ok(tier!=='mill'&&tier!=='specialist');a.equal(s.label,'Typical for this flour type (estimate)');}
    else{a.equal(s.kind,tier);s.kind==='mill'?mill++:spec++;a.equal(s.label,s.kind==='mill'?'Manufacturer specification':'Published reference');}
    if(s.checked)a.ok(f.sourcing[field].checked,'a date only where one is recorded');}
  a.ok(mill>0&&spec>0&&est>0);
  a.equal(B.figureSource(nuvola,'w',true).label,'Valeur type pour cette farine (estimation)','Nuvola\'s single W is the catalogue\'s estimate');
});

test('6: the Neapolitan reference shows only what differs, from the app\'s own figures', () => {
  const rows=W.neapolitanAdaptations({locale:'en',ovenType:'home_oven_standard',ovenName:'Home oven (standard)',hydration:66,bakeMinutes:'8–10',planH:23.5,fridgeH:18.5,temp});
  a.deepEqual(rows.map(r=>[r.label,r.naples,r.here]),[
    ['Oven','Wood-fired, above 450°C','Home oven (standard)'],
    ['Hydration','About 55–62.5%, depending on the flour','66%'],
    ['Bake','60–90\u00a0s','8–10\u00a0min'],
    ['Fermentation','8–24 h at room temperature','23 h 30, 18 h 30 of it in the fridge'],
  ]);
  // A pizza oven at 60 % over 12 h at room temperature: nothing to adapt.
  a.deepEqual(W.neapolitanAdaptations({locale:'en',ovenType:'pizza_oven',ovenName:'Pizza oven',hydration:60,bakeMinutes:null,planH:12,fridgeH:0,temp}),[]);
  const P=require('../app/utils/partyPacing.ts');
  a.equal(P.homeOvenBakeMinutes('home_oven_standard'),'8–10');a.equal(P.homeOvenBakeMinutes('home_oven_steel'),'5–7');a.equal(P.homeOvenBakeMinutes('pizza_oven'),null);
  for(const s of [W.neapolitanAdaptations,W.recipeWhyRows].map(String))a.doesNotMatch(s,/AVPN[- ]?(certified|compliant)|conforme|certifi/i);
});

test('7: the question box offers the step\'s own questions instead of an example', () => {
  const {askSuggestions}=require('../app/components/BakeGuide.tsx');
  a.deepEqual(askSuggestions('bulk',false),['Dough barely rising?','Has it risen enough?']);
  a.deepEqual(askSuggestions('starter',false),['Starter still rising?','Starter not rising?']);
  a.deepEqual(askSuggestions('shape',false),['Dough springs back?','It tears when I shape it?']);
  a.deepEqual(askSuggestions('pizza_maestro',false)[0],'Base pale or burnt?');
  a.deepEqual(askSuggestions('poolish',true)[0],'Le poolish retombe déjà\u00a0?');
  const guide=read('app/components/BakeGuide.tsx');
  a.doesNotMatch(guide,/placeholder=\{askPlaceholder/);
  a.match(guide,/data-ask-suggestion onClick=\{\(\) => \{ setQ\(text\); ask\(text\); \}\}/);
});
