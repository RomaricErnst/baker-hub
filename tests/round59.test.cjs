// Round 59 (13 Dec 2026, owner decisions): the contemporary Neapolitan (canotto) as its own style, offered in Simple and
// Custom; the time out of the fridge of Neapolitan balls (classic and contemporary) from the yeast model along the
// balls' warming path; the style's home-oven hydration ceiling, poolish share and flour tag; its toppings and its own
// pizza photos (scripts/import-photo-inbox.mjs, the generated manifest).
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const ts=require('typescript'),Module=require('node:module');
const ROOT=path.join(__dirname,'..');
const resolve=Module._resolveFilename;Module._resolveFilename=function(r,...x){return resolve.call(this,r.endsWith('/auditedPizzaRecipes')?path.join(ROOT,'app/lib/auditedPizzaRecipes.ts'):r.startsWith('@/')?path.join(ROOT,r.slice(2)):r,...x)};
const load=Module._load;Module._load=function(id,...x){if(id==='next-intl')return {useLocale:()=>'en',useTranslations:()=>()=>''};return load.call(this,id,...x)};
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},fileName:f}).outputText,f);
require.extensions['.ts']=compile;require.extensions['.tsx']=compile;
const data=require('../app/data.ts'),utils=require('../app/utils.ts'),ym=require('../app/utils/yeastModel.ts');
const sp=require('../app/components/SchedulePicker.tsx'),chart=require('../app/components/FermentChart.tsx');
const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const H=3600000;

test('the style: its own card right after the classic, its numbers, both modes',()=>{
  const keys=Object.keys(data.PIZZA_STYLES);
  a.equal(keys[keys.indexOf('neapolitan')+1],'contemporary');
  const s=data.PIZZA_STYLES.contemporary;
  a.equal(s.name,'Contemporary Neapolitan');a.equal(s.nameFr,'Napolitaine contemporaine');
  a.deepEqual([s.hydration,s.salt,s.oil,s.sugar,s.pref,s.ballW],[70,2.5,0,0,'none',260]);
  a.ok(fs.existsSync(path.join(ROOT,'public',s.image)),s.image);
  // StylePicker lists PIZZA_STYLES in order, in Simple and Custom alike.
  a.match(read('app/components/StylePicker.tsx'),/Object\.keys\(styles\)\.map\(card\)/);
});

test('three engines in step: coldH, rtH and the sweet centre (multi-engine rule)',()=>{
  const src=read('app/utils.ts');
  a.match(src,/contemporary:\s*\{ coldH: 24, rtH: 3, ballOutH24: 3 \}/);
  a.match(src,/neapolitan:\s*\{ coldH: 24, rtH: 2, ballOutH24: 2 \}/);
  const f=sp.STYLE_FERM_DEFAULTS.contemporary;
  a.deepEqual([f.coldH,f.rtH,f.preferredColdH,f.minColdH,f.minTotalFermH],[24,3,48,12,12]);
  a.equal(chart.BALL_STYLE_SWEET_CENTER_H.contemporary,f.coldH+f.rtH);
  a.equal(chart.BALL_STYLE_SWEET_CENTER_H.neapolitan,sp.STYLE_FERM_DEFAULTS.neapolitan.coldH+sp.STYLE_FERM_DEFAULTS.neapolitan.rtH);
  a.ok(utils.BALL_PROOF_STYLES.has('contemporary'));
});

// The rule, independently: the time whose fermentation (r(T) along T(t) = Ta − (Ta − 6)·e^(−t/τ)) equals N h at 24 °C.
const tau=ym.thermalTauH(260,70),tauC=ym.thermalTauH(270,62);
const heq=(Ta,t,tt)=>ym.pathHeq(6,[{hours:t,envC:Ta,tauH:tt}]).heq;
test('time out of the fridge: N h at 24 °C along the warming path, minimum 13 °C core and 1 h, maximum twice the fermentation and 6 h',()=>{
  const table={neapolitan:{18:2.5,20:2.25,22:2.25,24:2,26:2,28:1.75,30:1.75,32:1.5},contemporary:{18:4,20:3.5,22:3.25,24:3,26:2.75,28:2.75,30:2.5,32:2.25}};
  for(const [style,rows] of Object.entries(table))for(const [T,want] of Object.entries(rows)){
    const o=utils.ballTimeOut(style,+T);a.equal(o.targetH,want,`${style} ${T} °C`);
    const N=style==='contemporary'?3:2,t=style==='contemporary'?tau:tauC;
    a.ok(Math.abs(heq(+T,o.targetH,t)-heq(24,N,t))<=heq(+T,o.targetH+0.125,t)-heq(+T,o.targetH,t)+1e-9,`${style} ${T}: fermentation of ${N} h at 24 °C`);
    a.ok(o.minH>=1&&o.minH<=o.targetH&&o.maxH>=o.targetH&&o.maxH<=6,`${style} ${T} bounds`);
    a.ok(heq(+T,o.maxH,t)<=2*heq(24,N,t)+1e-9,`${style} ${T}: max within twice the fermentation`);
    a.ok(o.minH*4%1===0&&o.targetH*4%1===0&&o.maxH*4%1===0,'quarter hours');
  }
  // The core reaches 13 °C at the minimum (1 h at least).
  const at20=utils.ballTimeOut('neapolitan',20);a.equal(at20.minH,1.25);a.equal(at20.maxH,3.5);
  // A cool kitchen (below 16 °C): the minimum is the time out itself.
  const cool=utils.ballTimeOut('contemporary',14);a.equal(cool.minH,cool.targetH);
  // Other styles and sourdough pizza keep the engine's warm-up and proof.
  // Round 106: New York balls have the classic's 2 h (its own ball's warming path); Pizza romana keeps the generic bounds.
  a.deepEqual(utils.ballTimeOut('newyork',20),{minH:1.25,targetH:2.25,maxH:3.5,warmH:1.25});a.equal(utils.ballTimeOut('pizza_romana',20),null);a.equal(utils.ballTimeOut('sourdough',20),null);a.equal(utils.ballTimeOut('neapolitan',20,true),null);
});

test('the plan: balls leave the fridge the time out before the bake (classic 20 °C: 5 h → 2 h 15); the fridge takes the rest',()=>{
  const start=new Date('2026-12-14T08:00:00Z'),bake=new Date(+start+30*H);
  for(const [style,out] of [['neapolitan',2.25],['contemporary',3.5]]){
    const s=utils.buildSchedule(start,bake,[],20,45,'hand',style,4,1,false,1,undefined,'all');
    a.ok(s.coldRetard2End,`${style}: balls in the fridge`);
    a.equal((+s.bakeStart-+s.coldRetard2End)/H,out,style);
    a.equal((+s.rtWarmupEnd-+s.coldRetard2End)/H,1.25,`${style}: warm-up to 13 °C`);
  }
  // Round 106: New York balls come out 2 h 15 before the bake at 20 °C (was 5 h); Pizza romana keeps its 45 min warm-up and
  // 3.5 h proof (5 h out at 20 °C).
  const ny=utils.buildSchedule(start,bake,[],20,45,'hand','newyork',4,1,false,1,undefined,'all');
  a.equal((+ny.bakeStart-+ny.coldRetard2End)/H,2.25);
  const rom=utils.buildSchedule(start,bake,[],20,45,'hand','pizza_romana',4,1,false,1,undefined,'all');
  a.equal((+rom.bakeStart-+rom.coldRetard2End)/H,5);
  // Busy until 18:00 for a 19:30 bake: the balls may come out at 18:00 (1 h 30, above the 1 h 15 minimum at 20 °C).
  const eat=new Date('2026-12-17T19:30:00Z'),mix=new Date(+eat-26*H);
  const work=[{label:'Work',from:new Date('2026-12-17T09:00:00Z'),to:new Date('2026-12-17T18:00:00Z')}];
  const busy=utils.buildSchedule(mix,eat,work,20,45,'hand','neapolitan',4,1,false,1,undefined,'all');
  a.equal(+busy.coldRetard2End,+new Date('2026-12-17T18:00:00Z'));
});

test('an entered amount: the proof fit stays within the balls\' maximum (twice the fermentation, never 6 h)',()=>{
  const start=new Date('2026-12-14T08:00:00Z'),bake=new Date(+start+30*H);
  const s=utils.buildSchedule(start,bake,[],20,45,'hand','neapolitan',4,1,false,1,{rtScale:3,proof:true},'all');
  a.equal((+s.bakeStart-+s.coldRetard2End)/H,utils.ballTimeOut('neapolitan',20).maxH);
  a.equal(utils.BALL_PROOF_MAX_H,6);
});

test('hydration: base 70; at most 70 % in a home oven with the water reserve; pizza ovens take their delta',()=>{
  for(const oven of ['home_oven_standard','home_oven_steel'])for(const T of [18,22,30]){
    const h=utils.recommendedHydration('contemporary',oven,T,'normal',undefined,'hand');a.equal(h.total,70,`${oven} ${T}`);a.equal(h.reserve,true);
  }
  a.equal(utils.recommendedHydration('contemporary','home_oven_standard',22,'normal',undefined,'hand').cap,70);
  a.equal(utils.recommendedHydration('contemporary','pizza_oven',22,'normal',undefined,'hand').total,68);
  a.equal(utils.recommendedHydration('contemporary','pizza_oven',22,'normal',undefined,'hand').cap,undefined);
  a.equal(utils.recommendedHydration('neapolitan','home_oven_standard',22,'normal',undefined,'hand').total,66,'the classic is unchanged');
  const start=new Date('2026-12-14T08:00:00Z');
  const r=utils.calculateRecipe('contemporary','home_oven_standard',4,260,22,'normal',utils.buildSchedule(start,new Date(+start+30*H),[],22,45,'hand','contemporary',4,1),6,'instant','simple');
  a.equal(r.hydration,70);a.ok(r.waterReserve>0);
  const water1=(r.water-r.waterReserve)/r.flour*100;a.ok(water1>=64.5&&water1<=66.5,`Water 1 ${water1.toFixed(1)} %`);
  a.equal(utils.TARGET_FDT.contemporary,23);
});

test('preferment: Simple direct; Custom poolish 30 % in 10–50 % with one guidance line; others unchanged',()=>{
  a.deepEqual(data.prefermentFlourPctFor('contemporary','poolish'),{suggested:30,min:10,max:50});
  a.deepEqual(data.prefermentFlourPctFor('contemporary','biga'),{suggested:20,min:10,max:60});
  a.deepEqual(data.prefermentFlourPctFor('neapolitan','poolish'),{suggested:20,min:10,max:60});
  a.ok(data.PREFERMENT_TYPES.poolish.bestFor.includes('contemporary'));
  const page=read('app/[locale]/page.tsx');
  a.doesNotMatch(page,/prefermentFlourPct ?\?\? ?20\b/);
  a.match(page,/Less poolish: milder, more forgiving\. More: more aroma and stretch, but a slacker dough that rises faster after mixing\./);
  a.match(page,/Moins de poolish : goût plus doux, pâte plus tolérante\./);
});

test('flour: 00 by default; a flour its mill names for the style, or a type 0, reads "Fits this style"',()=>{
  a.equal(data.STYLE_DEFAULT_BLENDS.contemporary,undefined,'no preset blend: the 00 default');
  const src=read('app/components/FlourCatalogueBrowser.tsx');
  // Round 86 (D): not where the list's heading already names the style (`!headingNamesStyle`).
  // Round 87 (owner C): a style statement, never beside a duration chip (`!band`); the tag carries its kind.
  a.match(src,/!band&&styleKey==='contemporary'&&!headingNamesStyle&&\(\(\(f\.usesPublished[^)]*\)\?\?\[\]\)\.includes\('contemporary'\)\|\|f\.type==='0'\)\)return \{text:locale==='fr'\?'Adaptée à ce style':'Fits this style',kind:'style'\}/);
  const DB=require('../lib/flourCatalogue.json');
  a.ok(DB.find(f=>f.id==='caputo_nuvola').usesPublished.includes('contemporary'));
});

test('toppings: every Neapolitan pizza is offered for the contemporary; its preparation notes are the classic\'s',()=>{
  const db=require('../app/lib/toppingDatabase.ts'),tt=require('../app/lib/toppingTypes.ts');
  for(const p of db.PIZZAS)a.equal(p.compatibleStyles.includes('contemporary'),p.compatibleStyles.includes('neapolitan'),p.id);
  const sm=db.PIZZAS.flatMap(p=>p.ingredients).find(i=>i.prepNoteByStyle?.neapolitan);
  a.equal(tt.stylePrepNote(sm,'contemporary'),sm.prepNoteByStyle.neapolitan);
  a.equal(tt.stylePrepNote(sm,'newyork'),sm.prepNoteByStyle.newyork);
});

test('photos: one per pizza for the style, listed by the generated manifest, never a missing file',()=>{
  const {PIZZA_STYLE_PHOTOS}=require('../app/lib/pizzaStylePhotos.ts'),img=require('../app/lib/approvedPizzaImage.ts');
  a.equal(PIZZA_STYLE_PHOTOS.contemporary.length,124);
  for(const [style,ids] of Object.entries(PIZZA_STYLE_PHOTOS))for(const id of ids)a.ok(fs.existsSync(path.join(ROOT,`public/pizzas/${id}--${style}.webp`)),`${id}--${style}`);
  const listed=fs.readdirSync(path.join(ROOT,'public/pizzas')).filter(f=>/--[a-z_]+\.webp$/.test(f));
  a.equal(listed.length,Object.values(PIZZA_STYLE_PHOTOS).flat().length,'every style photo is in the manifest');
  a.equal(img.approvedPizzaImage('margherita','contemporary'),'/pizzas/margherita--contemporary.webp');
  a.equal(img.approvedPizzaImage('margherita','newyork'),'/pizzas/margherita--newyork.webp');
  a.equal(img.approvedPizzaImage('ny_pepperoni_slice','newyork'),'/pizzas/ny_pepperoni_slice.webp'); // its home style: the pizza's own photo
  a.equal(img.approvedPizzaImage('margherita'),'/pizzas/margherita.webp');
  for(const f of ['app/components/ToppingSelector.tsx'])a.match(read(f),/approvedPizzaImage\(pizza\.id, styleKey\)/);
  a.match(read('app/components/pizzaParty/BakeTab.tsx'),/approvedPizzaImage\(pizzaId, styleKey\)/);
  a.ok(fs.existsSync(path.join(ROOT,'scripts/import-photo-inbox.mjs')));
});

test('About states the rule with the engine\'s numbers (EN and FR); Maestro reads the style and the rule',()=>{
  const about=read('app/[locale]/how-it-works/HowItWorksDetail.tsx');
  const q=h=>({1.5:'1½',1.75:'1¾',2:'2',2.25:'2¼',2.5:'2½',2.75:'2¾',3:'3',3.5:'3½',4:'4'})[h];
  const c=T=>q(utils.ballTimeOut('neapolitan',T).targetH),k=T=>q(utils.ballTimeOut('contemporary',T).targetH);
  a.ok(about.includes(`the classic and New York ${c(18)} hours before the bake at 18 °C, ${c(20)} at 20 °C, ${c(24)} at 24 °C, ${c(28)} at 28 °C, ${c(32)} at 32 °C; the contemporary ${k(18)}, ${k(20)}, ${k(24)}, ${k(28)} and ${k(32)}.`));
  a.match(about,/never more than 6 hours: the longest rise of shaped balls published/);
  a.match(about,/\['Contemporary Neapolitan', '24 h', '3 h'\]/);a.match(about,/\['Napolitaine contemporaine', '24 h', '3 h'\]/);
  a.match(about,/la classique et la new-yorkaise 2 h 30 avant la cuisson à 18 °C, 2 h 15 à 20 °C, 2 heures à 24 °C, 1 h 45 à 28 °C, 1 h 30 à 32 °C ; la contemporaine 4 heures, 3 h 30, 3 heures, 2 h 45 et 2 h 15\./);
  const mc=require('../app/utils/maestroContext.ts');
  const start=new Date('2026-12-14T08:00:00Z'),s=utils.buildSchedule(start,new Date(+start+30*H),[],20,45,'hand','contemporary',4,1,false,1,undefined,'all');
  const r=utils.calculateRecipe('contemporary','pizza_oven',4,260,20,'normal',s,6,'instant','simple');
  const ctx=mc.buildMaestroContext({recipe:r,schedule:s,styleKey:'contemporary',numItems:4,hydration:r.hydration,kitchenTemp:20});
  a.match(ctx,/STYLE: contemporary Neapolitan \(canotto\)/);a.match(ctx,/fermentation of 3 h out of the fridge in a 24°C kitchen/);
  // Round 106: New York reads the balls' rule too (2 h); a style with the generic bounds reads neither line.
  const ny=mc.buildMaestroContext({recipe:r,schedule:s,styleKey:'newyork',numItems:4,hydration:r.hydration,kitchenTemp:20});
  a.doesNotMatch(ny,/STYLE:/);a.match(ny,/fermentation of 2 h out of the fridge in a 24°C kitchen/);
  const classic=mc.buildMaestroContext({recipe:r,schedule:s,styleKey:'pizza_romana',numItems:4,hydration:r.hydration,kitchenTemp:20});
  a.doesNotMatch(classic,/STYLE:|BALLS OUT/);
});
