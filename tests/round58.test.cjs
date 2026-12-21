// Round 58 (13 Dec 2026): the deep flour research merged into the catalogue; a flour's water from its measured
// absorption (mill or named laboratory) against its type's reference flour, else its type; the card's fit tag from the
// mills' own W tables; one line for a pizza flour much stronger or weaker than the style's usual one; French names of
// kinds of flour find them.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const ts=require('typescript'),Module=require('node:module');
const ROOT=path.join(__dirname,'..');
const resolve=Module._resolveFilename;Module._resolveFilename=function(r,...x){return resolve.call(this,r.startsWith('@/')?path.join(ROOT,r.slice(2)):r,...x)};
const load=Module._load;Module._load=function(id,...x){if(id==='next-intl')return {useLocale:()=>'en'};return load.call(this,id,...x)};
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},fileName:f}).outputText,f);
require.extensions['.ts']=compile;require.extensions['.tsx']=compile;
const data=require('../app/data.ts'),utils=require('../app/utils.ts');
const W=require('../app/utils/flourWater.ts'),L=require('../app/utils/flourWaterLine.ts'),Fit=require('../app/utils/flourFit.ts');
const B=require('../app/components/FlourCatalogueBrowser.tsx');
const DB=require('../lib/flourCatalogue.json');
const by=id=>DB.find(f=>f.id===id);
const blendOf=e=>({flour1:B.flourBehaviour(e),flour2:null,ratio1:100,w1:B.flourEngineW(e),w1Source:B.catalogueWSource(e),brandProduct:`${e.brand} ${e.name}`});

test('catalogue: 53 research products added, each value sourced; the brief\'s corrections applied',()=>{
  const added=DB.filter(f=>f.addedRound===58);a.equal(added.length,53);a.equal(new Set(DB.map(f=>f.id)).size,DB.length);
  for(const f of added){a.ok(f.verification.sources.length,f.id);for(const k of ['w','protein'])if(f[k]!=null&&f[`${k}Published`])a.ok(['mill','specialist'].includes(f.sourcing[k]?.tier)||['mill','specialist'].includes(f.sourcing.wRange?.tier),`${f.id}.${k}`);}
  a.equal(by('petra_5078').type,'0');a.deepEqual(by('petra_5078').wRange,[350,380]);
  a.deepEqual(by('mulino_marino_integrale').wRange,[280,300]);
  a.equal(by('dalla_giovanna_uniqua_blu').protein,14);a.equal(by('laucke_wallaby').protein,11.5);a.equal(by('francine_pizza_00').protein,8.4);
  a.deepEqual(by('bourgeois_la_sauvage_t65').proteinRange,[11,12]);a.equal(by('gmp_t150').protein,12.5);a.equal(by('shipton_organic_no4').protein,11);
  a.equal(by('ebetsu_type_er').protein,12);a.equal(by('showa_dolce').protein,9);a.equal(by('ka_organic_ap').protein,11.7);
  a.deepEqual(by('shipton_t55').absorptionRange,[56,58]);
  // Foricher T80: W 150 is one lot, shown as an estimate and never a stated W until the mill confirms it.
  a.equal(by('foricher_t80').w,150);a.equal(by('foricher_t80').wPublished,false);a.equal(B.catalogueWSource(by('foricher_t80')),'typical');
  // Petra 3 and 9: the mill publishes no W; the invented estimates are gone.
  a.equal(by('petra_3').w,null);a.equal(by('petra_9').w,null);
  // A recorded conflict: Caputo's category page gives Nuvola W 260–280, the product page 270–290 (kept).
  a.deepEqual(by('caputo_nuvola').wRange,[270,290]);a.ok(by('caputo_nuvola').sourcing.wRange.other.some(o=>JSON.stringify(o.value)==='[260,280]'));
});

test('one protein basis: 5 Stagioni and Casillo dry-matter N x 5.70 figures read as-is, N x 6.25',()=>{
  const k=(1-0.14)*6.25/5.70;
  for(const [id,dm] of [['stagioni_gold',14],['stagioni_rossa',13],['stagioni_manitoba',14.5],['stagioni_classica',10],['stagioni_napoletana_verde',11.5],['casillo_pizza_superiore',13.5]]){
    a.equal(by(id).protein,Math.round(dm*k*10)/10,id);a.match(by(id).sourcing.protein.basis,/as-is, N x 6\.25/,id);}
  a.equal(by('stagioni_gold').proteinSpec.operator,'>=');
});

test('water: a measured absorption moves the type\'s water by its distance to the type\'s reference, at most 3 points',()=>{
  a.deepEqual(W.ABSORPTION_REFERENCE.pizza00,{pct:59,id:'caputo_pizzeria'});a.equal(W.ABSORPTION_REFERENCE.bread.pct,62);a.equal(W.ABSORPTION_REFERENCE.allpurpose.pct,59);a.equal(W.ABSORPTION_CAP,3);
  // The references are the mills' own sheets in the catalogue.
  for(const [tile,ref] of Object.entries(W.ABSORPTION_REFERENCE)){const e=by(ref.id);a.equal(e.absorptionPct,ref.pct,tile);a.equal(e.sourcing.absorptionPct.tier,'mill',tile);}
  const pts=id=>{const e=by(id);return data.computeBlendProfile(blendOf(e)).hydrationDelta-data.FLOUR_DATA[B.flourBehaviour(e)].hydrationDelta;};
  a.equal(pts('caputo_pizzeria'),0);a.equal(pts('caputo_tipo1'),2);
  a.equal(pts('caputo_americana_super'),3);a.equal(pts('ka_sir_lancelot'),1);
  // Round 59 (owner): only on the same moisture basis (one mill's sheets, one laboratory, or a stated basis alike); Pasini,
  // Shipton (importer), Casillo and Manildra state none comparable with their reference: the type alone (Shipton was −2).
  for(const id of ['pasini_verde','pasini_marrone','shipton_t55','casillo_pizza_superiore','manildra_bakers'])a.equal(pts(id),0,id);
  a.equal(by('ka_special_patent').absorptionBasis,'14% mb');
  // An importer's own farinograph is read against its own measure of Caputo 00 (61.6): Nuvola Super 63.9 → +2.
  a.equal(pts('caputo_nuvola_super'),2);
  // No absorption → the type alone: Nuvola, Manitoba Oro, Saccorosso (round 89: Cuoco folded into it).
  for(const id of ['caputo_nuvola','caputo_manitoba','caputo_saccorosso','ka_bread'])a.equal(pts(id),0,id);
  // A minimum is not a value; an unconfirmed identity is recorded only.
  for(const id of ['stagioni_gold','pasini_ideale_pizza','sriboga_tali_emas_special','pivetti_pizza_red','beksul_strong'])a.equal(by(id).absorptionPct,undefined,id);
  // The engine reads it: Neapolitan, standard home oven, 22 °C, Caputo Americana Super 3 points over Caputo Pizzeria.
  const h=b=>utils.recommendedHydration('neapolitan','home_oven_standard',22,'normal',b,'hand').total;
  a.equal(h(blendOf(by('caputo_americana_super')))-h(blendOf(by('caputo_pizzeria'))),3);
  // A flour entered by hand never borrows a catalogue figure.
  a.equal(data.computeBlendProfile({...blendOf(by('caputo_americana_super')),manualFlour1:{name:'x'}}).hydrationDelta,0);
  // Blends weigh each flour's own water.
  a.equal(data.computeBlendProfile({flour1:'pizza00',flour2:'pizza00',ratio1:50,brandProduct:'Caputo Americana Super',customFlour2Name:'Caputo Pizzeria'}).hydrationDelta,1.5);
});

test('"Why this value?" says how sure the flour\'s water is',()=>{
  a.equal(L.flourWaterBasis(blendOf(by('caputo_pizzeria')),'en').line,'Caputo Pizzeria tests at 58–60% absorption (Caputo).' /* round 90 (6) */);
  a.equal(L.flourWaterBasis(blendOf(by('caputo_pizzeria')),'fr').line,'Caputo Pizzeria, absorption au test 58–60 % (Caputo).');
  a.equal(L.flourWaterBasis(blendOf(by('caputo_nuvola_super')),'en').line,'Caputo Nuvola Super tests at 63.9% absorption (importer).');
  a.equal(L.flourWaterBasis(blendOf(by('caputo_nuvola')),'en').line,'Caputo Nuvola: no absorption published, so its type sets the water; W sets the rise.');
  a.equal(L.flourWaterBasis(blendOf(by('caputo_nuvola')),'fr').line,'Caputo Nuvola : pas d’absorption publiée, son type fixe l’eau ; le W fixe la pousse.');
  a.equal(L.flourWaterBasis(blendOf(by('caputo_nuvola')),'en').measured,false);a.equal(L.flourWaterBasis(blendOf(by('caputo_americana_super')),'en').measured,true);
  // Round 59: a figure on a basis not comparable with the reference is said, and the type sets the water.
  a.equal(L.flourWaterBasis(blendOf(by('shipton_t55')),'en').measured,false);
  a.match(L.flourWaterBasis(blendOf(by('shipton_t55')),'en').line,/tests at 56–58% absorption \(importer\), on a moisture basis not comparable with the reference, so its type sets the water\.$/);
});

test('Details: no estimated water range; a published one, or one line when the recipe sits outside it',()=>{
  a.equal(B.flourWaterDetail(by('caputo_nuvola'),false,60),null);
  a.equal(B.flourWaterDetail(by('petra_5063'),false,62).text,'Suggested water · 55–70%');
  a.deepEqual(B.flourWaterDetail(by('petra_5063'),false,72),{outside:true,text:'Your recipe: 72% water (style, oven, kitchen); the mill suggests 55–70%.'});
  // Round 91: GMP Tradition T65's own sheet (00033) gives 690–710 g per kg; 00231 (67–71 %) is the Label Rouge product.
  a.equal(B.flourWaterDetail(by('gmp_t65'),true,null).text,'Recette du moulin · 69–71 % d’eau');
  a.equal(B.flourWaterDetail(by('caputo_pizzeria'),false,null).text,'Absorption · 58–60%');
});

test('fit tag: the plan\'s fridge hours against the mills\' tables',()=>{
  a.deepEqual(Fit.coldHoldFromW(190),[18,36]);a.deepEqual(Fit.coldHoldFromW(250),[24,48]);a.deepEqual(Fit.coldHoldFromW(300),[36,60]);a.deepEqual(Fit.coldHoldFromW(380),[60,120]);
  const fit=(id,h)=>{const e=by(id),w=require('../lib/flourDatabase.ts').publishedW(e);return Fit.planFit(e,w??B.catalogueW(e),w!=null,h);};
  a.equal(fit('caputo_pizzeria',24),'fits');a.equal(fit('caputo_pizzeria',72),'less');
  a.equal(fit('caputo_manitoba',24),'longer');a.equal(fit('caputo_manitoba',60),'fits');
  // A product's own published cold hours win: GMI Pizza Italiana, up to 72 h (round 89: Fazer's 72 h is a retailer's, never published).
  a.equal(fit('gmi_pizza_italiana',72),'fits');a.equal(fit('fazer_suomalainen_00',72),null);a.equal(fit('caputo_nuvola',3),'fits');
  a.equal(Fit.strengthVsStyle(370,true,true),'strong');a.equal(Fit.strengthVsStyle(370,false,true),null);a.equal(Fit.strengthVsStyle(370,true,false),null);a.equal(Fit.strengthVsStyle(190,true,true),'weak');
});

test('search: French and English names of a kind of flour find it',()=>{
  const cat=DB.filter(f=>f.brand!=='Generic'),n=q=>cat.filter(f=>B.matchesFlour(f,q));
  a.ok(n('farine à pain').some(f=>f.id==='ka_bread'));a.ok(n('farine de force').some(f=>f.id==='caputo_manitoba'||B.flourBehaviour(f)==='manitoba'));
  a.ok(n('farine de force').some(f=>f.id==='foricher_t45'));a.ok(n('farine complète').length>10);a.ok(n('farine de seigle').every(f=>B.flourBehaviour(f)==='rye'));
  a.ok(n('Nuvola').length>=2);a.equal(n('Nuvola Super').length,1);
});

test('About states the absorption rule with the code\'s numbers',()=>{
  const about=fs.readFileSync(path.join(ROOT,'app/[locale]/how-it-works/HowItWorksDetail.tsx'),'utf8');
  a.ok(about.includes('Caputo Pizzeria 59 % for a pizza 00, King Arthur&rsquo;s bread flour 62 %, its all-purpose 59 % — at most 3 points either way, and only when both figures are on the same moisture basis'));
  a.ok(about.includes('Caputo Americana Super, 61–63 %, takes 3 points more than a pizza 00'));
  a.ok(about.includes('Caputo Pizzeria 59 % pour une 00 à pizza, la farine à pain de King Arthur 62 %, sa tout usage 59 % — au plus 3 points'));
  a.equal(by('caputo_americana_super').absorptionPct,62);
});
