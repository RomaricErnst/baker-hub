// Round 74 (17 Dec 2026): readable from outside. Public pages, server-rendered: About (short: who and why), How
// Baker Hub calculates (the science, moved from About) and five guides. Every number on a page is the engines'
// own: the page bodies are rendered here from their source and checked against the functions and tables that plan
// a bake. Wording: present tense, no repository paths, no marketing words. Crawlers: sitemap, metadata, the
// locale redirect skipped for crawlers.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const ROOT=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(ROOT,p),'utf8');
const {utils,data}=require('./load-production.cjs'); // first: its own .ts hook, then ours (JSX, JSON defaults)
const ts=require('typescript'),Module=require('node:module');
const resolve=Module._resolveFilename;
Module._resolveFilename=function(request,...args){let name=request.startsWith('@/')?path.join(ROOT,request.slice(2)):request;if(name.endsWith('/auditedPizzaRecipes'))name+='.ts';return resolve.call(this,name,...args)};
const compile=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,resolveJsonModule:true},fileName:filename}).outputText,filename);
require.extensions['.tsx']=compile;require.extensions['.ts']=compile;
const React=require(path.join(ROOT,'node_modules/react')),{renderToStaticMarkup}=require(path.join(ROOT,'node_modules/react-dom/server'));

const L='app/[locale]';
const GUIDES=['neapolitan-pizza','biga-and-poolish','flour-guide','sourdough','pizza-party'];
const text=html=>html.replace(/<[^>]+>/g,' ').replace(/&#x27;|&#39;/g,'’').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/[ \t\n\r]+/g,' ').trim(); // keep no-break spaces
const body=(file,fr)=>{const C=require(path.join(ROOT,file)).default;return text(renderToStaticMarkup(React.createElement(C,{fr})));};
const words=t=>t.split(' ').filter(w=>/[\p{L}\p{N}]/u.test(w)).length;
const stripComments=s=>s.replace(/\{\/\*[\s\S]*?\*\/\}/g,'').replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[^:'"`\\])\/\/[^\n]*/g,'$1');
const pageFiles=()=>[`${L}/about`,`${L}/how-it-works`,...GUIDES.map(g=>`${L}/${g}`),'app/components/site']
  .flatMap(d=>fs.readdirSync(path.join(ROOT,d)).filter(f=>f.endsWith('.tsx')).map(f=>`${d}/${f}`));

test('every public page is a server page: no client code in its files, metadata from the shared table',()=>{
  for(const f of pageFiles()){
    if(f.endsWith('PageBackLink.tsx')||/yeast(Model|Sources)Section/.test(f))continue; // the Back link and the yeast chart are the client parts
    const s=read(f);
    a.doesNotMatch(s,/^'use client'/m,f);a.doesNotMatch(s,/\buse(State|Effect|Locale|Translations)\(/,f);
  }
  for(const slug of ['about','how-it-works',...GUIDES])a.ok(read(`${L}/${slug}/page.tsx`).includes(`pageMetadata(locale, '/${slug}')`),slug);
  const meta=require('../app/lib/siteMeta.ts');
  a.deepEqual(meta.SITE_GUIDES.map(g=>g.slug),['how-it-works',...GUIDES]);
  for(const g of meta.SITE_GUIDES){a.ok(meta.SITE_PAGES.includes('/'+g.slug));a.equal(meta.guideHref('fr',g.slug),'/fr/'+g.slug);a.equal(meta.guideHref('en',g.slug),'/'+g.slug);}
});

test('wording: present tense, no repository paths, no marketing words, in both languages',()=>{
  const banned=[/docs\//i,/\.md\b/i,/github/i,/\breplaced\b/i,/\bearlier\b/i,/\bprevious(ly)?\b/i,/\bused to\b/i,/2026/,/remplac[ée]/i,/auparavant/i,/\bne \w+ plus\b.*\bdésormais\b/i,
    /AI[- ]powered|powered by AI|propulsé par l’IA|intelligence artificielle/i,
    /\b(revolutionary|ultimate|world-class|cutting-edge|game-chang\w*|seamless(ly)?|effortless(ly)?|powerful|amazing|incredible|unrivalled|unmatched|best-in-class|state-of-the-art|smartest|most accurate)\b/i,
    /\b(révolutionnaire|ultime|incroyable|puissant|inégalé|sans égal|parfaite?s?)\b/i,/\bperfect(ly)?\b/i];
  for(const f of pageFiles()){
    // Round 75: links are not words (a source's own address may hold one, "the-ultimate-guide").
    const s=stripComments(read(f)).replace(/The Perfect Loaf/g,'').replace(/https:\/\/[^'"\s]+/g,'');
    for(const re of banned)a.doesNotMatch(s,re,`${f} matches ${re}`);
  }
  // Simulated sweeps are engine checks, never bakes.
  const sum=read(`${L}/how-it-works/summary.tsx`);
  a.match(sum,/These are checks of the engine, not bakes/);a.match(sum,/Ce sont des vérifications du moteur, pas des fournées/);
});

test('About is short and says who and why; the science is on How Baker Hub calculates, said once',()=>{
  for(const fr of [false,true]){
    const t=body(`${L}/about/content.tsx`,fr);
    a.ok(words(t)<450,`About ${fr?'FR':'EN'} ${words(t)} words`);
    a.match(t,fr?/Pourquoi Baker Hub existe/:/Why Baker Hub exists/);
    a.match(t,/rom@bakerhub\.app/);
    a.match(t,fr?/Ni mesure d’audience, ni publicité, ni suivi/:/No analytics, no advertising, no tracking/);
    a.doesNotMatch(t,/Heq|1[.,]41|157|Rosso|farinograph|fermentation tolerance|tolérance à la fermentation/i,'no science on About');
  }
  // The science sections and the yeast model live on How Baker Hub calculates.
  const d=read(`${L}/how-it-works/HowItWorksDetail.tsx`);
  for(const t of ['The sourdough engine','The yeast engine','Schedule engine','Water temperature','What the models leave out','Le moteur de levain','Le moteur de levure'])a.ok(d.includes(`title: '${t}'`),t);
  for(const t of ['Why Baker Hub exists','Beta & feedback','Pizzas — from dough to table'])a.ok(!d.includes(`title: '${t}'`),t);
  a.doesNotMatch(d,/'use client'|useState/);a.match(d,/<details className="bh-fold"|<Fold /);
  // The summary is short; the detail is folded by the browser (its text is in the page).
  // Round 75 (6): the summary is split in the first level's parts (the short version, then what is calculated, estimated
  // and checked, each a fold); together they stay a summary.
  const sumParts=fr=>{const m=require(path.join(ROOT,`${L}/how-it-works/summary.tsx`));return ['ShortVersion','Calculated','Estimated','Checked'].map(k=>text(renderToStaticMarkup(React.createElement(m[k],{fr})))).join(' ');};
  for(const fr of [false,true]){const t=sumParts(fr);a.ok(words(t)>=300&&words(t)<=900,`summary ${words(t)}`);a.ok(t.includes(fr?'1,5\u202f%':'1.5%'),'bowl loss');}
  a.equal(require('../app/utils/doughAllowance.ts').DEFAULT_WASTE_PCT,1.5);
});

test('the guides are readable lengths in EN and FR',()=>{
  for(const g of GUIDES)for(const fr of [false,true]){const n=words(body(`${L}/${g}/content.tsx`,fr));a.ok(n>=330&&n<=900,`${g} ${fr?'FR':'EN'} ${n}`);}
});

test('Neapolitan: the Naples reference, the styles and the home-oven adaptations are the engines\'',()=>{
  const N=require(`../${L}/neapolitan-pizza/content.tsx`);
  const {STYLE_FERM_DEFAULTS}=require('../app/components/SchedulePicker.tsx');
  for(const k of ['neapolitan','contemporary']){
    a.equal(N.NEAPOLITAN_BLUEPRINT[k].coldH,STYLE_FERM_DEFAULTS[k].coldH,k);a.equal(N.NEAPOLITAN_BLUEPRINT[k].rtH,STYLE_FERM_DEFAULTS[k].rtH,k);
    a.equal(N.NEAPOLITAN_BLUEPRINT[k].ballOutH24,utils.ballTimeOut(k,24).targetH,k);
  }
  const en=body(`${L}/neapolitan-pizza/content.tsx`,false),fr=body(`${L}/neapolitan-pizza/content.tsx`,true);
  for(const s of ['62% water, 2.8% salt','70% water, 2.5% salt','a dough of 23 °C','above 450 °C','60–90 seconds','About 55–62.5% water','8–24 h of fermentation','8–10 min in a standard home oven','5–7 min on a stone or steel','+4 points in a standard home oven, +3 with a stone or steel; a pizza oven takes 2 away','at 70% at most','24 h in the fridge then 2 h at room temperature for the classic, 24 h then 3 h','reaches 13 °C','never more than 6 hours','not a certified pizza'])a.ok(en.includes(s),s);
  for(const s of ['62\u202f% d’eau, 2,8\u202f% de sel','70\u202f% d’eau, 2,5\u202f% de sel','au-dessus de 450\u00a0°C','Environ 55–62,5\u202f% d’eau','+4 points dans un four standard','pas une pizza certifiée','13\u00a0°C'])a.ok(fr.includes(s),s);
  const q=h=>({1.5:'1½ h',1.75:'1¾ h',2:'2 h',2.25:'2¼ h',2.5:'2½ h',2.75:'2¾ h',3:'3 h',3.25:'3¼ h',3.5:'3½ h',4:'4 h'})[h];
  for(const T of N.BALL_TEMPS)a.ok(en.includes(`${T}\u00a0°C ${q(utils.ballTimeOut('neapolitan',T).targetH)} ${q(utils.ballTimeOut('contemporary',T).targetH)}`),`balls at ${T}`);
  a.match(fr,/18\u00a0°C 2\u00a0h\u00a030 4\u00a0h/);
  const rw=require('../app/utils/recipeWhy.ts');a.deepEqual([rw.NAPLES_HYDRATION,rw.NAPLES_OVEN_C,rw.NAPLES_BAKE_S,rw.NAPLES_ROOM_H],[[55,62.5],450,[60,90],[8,24]]);
  a.equal(utils.BALL_STRETCH_C,13);a.equal(utils.BALL_PROOF_MAX_H,6);a.equal(utils.HOME_OVEN_MAX_HYDRATION.contemporary,70);
  a.ok(utils.recommendedHydration('contemporary','home_oven_standard',22,'medium').total<=70);
  a.doesNotMatch(en+fr,/AVPN|certified Neapolitan|certifiée? AVPN/i,'no AVPN claim');
});

test('Biga and poolish: windows, media and doses are the planner\'s and the recipe\'s',()=>{
  const B=require(`../${L}/biga-and-poolish/content.tsx`);
  const {getPrefPeakH_RT,getPrefOptH}=require('../app/components/FermentChart.tsx');
  const {commercialPrefermentWindow}=require('../app/components/SchedulePicker.tsx');
  for(const [T,h] of B.POOLISH_ROOM_AIMS)a.equal(getPrefPeakH_RT('poolish',T,'neapolitan'),h,`poolish at ${T}`);
  a.deepEqual(commercialPrefermentWindow('poolish',true,22,'neapolitan',6),{min:B.POOLISH_FRIDGE.min,max:B.POOLISH_FRIDGE.max});
  a.equal(getPrefOptH('poolish',22,true,'neapolitan',6),B.POOLISH_FRIDGE.atSix);a.equal(22-1.5*6,B.POOLISH_FRIDGE.atSix);
  a.deepEqual(commercialPrefermentWindow('poolish',false,22,'neapolitan',6),B.POOLISH_ROOM_AT_22);
  // How Baker Hub calculates states the same window (it said "never beyond 16 hours", a cap that never binds).
  a.deepEqual(commercialPrefermentWindow('poolish',false,22,'baguette',6),{min:10.5,max:14});
  a.equal(Math.max(...[10,14,18,22,24,28,32].flatMap(T=>['neapolitan','baguette'].map(k=>commercialPrefermentWindow('poolish',false,T,k,6).max))),14);
  const how=read(`${L}/how-it-works/HowItWorksDetail.tsx`);
  a.ok(how.includes('(narrower when warm): 9½ to 13 hours at 22 °C, 10½ to 14 for bread.'));
  a.ok(how.includes('(moins en cuisine chaude) : de 9 h 30 à 13 heures à 22 °C, de 10 h 30 à 14 heures pour le pain.'));
  a.doesNotMatch(how,/never beyond 16|au-delà de 16/);
  a.deepEqual(commercialPrefermentWindow('biga',true,22,'neapolitan',6),{min:24,max:58});a.deepEqual(commercialPrefermentWindow('biga',false,18,'neapolitan',6),{min:12,max:20});
  const en=body(`${L}/biga-and-poolish/content.tsx`,false),fr=body(`${L}/biga-and-poolish/content.tsx`,true);
  for(const s of ['100% hydration, between 30% and 70%','45% hydration, between 25% and 60%','11 h at 22 °C, 9 h at 24 °C, 5 h at 28 °C','9½ to 13 h at 22 °C','(13 h at 6 °C)','8 to 24 h','Biga, fridge 48 h 24 to 58 h','Biga, cool spot (about 18 °C) 16 h 12 to 20 h','at 20 °C or cooler','about 0.7 times','about 1.55 times'])a.ok(en.includes(s),s);
  for(const s of ['100\u202f% d’hydratation','45\u202f% d’hydratation','environ 0,7 fois','environ 1,55 fois','à 20\u00a0°C ou moins'])a.ok(fr.includes(s),s);
  const ym=require('../app/utils/yeastModel.ts');a.equal(ym.YEAST_MEDIUM_POOLISH,0.7);a.equal(ym.YEAST_MEDIUM_BIGA,1.55);
  // The worked doses are the recipe's own, recomputed here.
  for(const e of B.DOSE_EXAMPLES){
    const r=data.computePrefermentRecipe(e.kind,1000,650,e.kitchen,6,e.fridge,e.kind==='biga'?40:30,'instant',e.hours);
    const p=Math.round(r.prefYeastGramsIDY/r.prefFlour*10000)/100;
    a.equal(B.exampleDosePct(e),p);a.ok(en.includes(`${e.hours}\u00a0h ${p}%`),`${e.kind} ${e.hours} h ${p}%`);
  }
  a.equal(B.exampleDosePct(B.DOSE_EXAMPLES[3]),0.17,'Giorilli’s cool-spot biga, 16 h at 18 °C');
});

test('Flour guide: tolerances, water, W anchors, absorption cap and the catalogue\'s counts',()=>{
  const F=require(`../${L}/flour-guide/content.tsx`);
  const en=body(`${L}/flour-guide/content.tsx`,false),fr=body(`${L}/flour-guide/content.tsx`,true);
  for(const [k,t,h] of [['manitoba','1.35','+3'],['strong00','1.2','+2'],['pizza00','1.0','0'],['bread','0.9','+1'],['semolina','0.85','−1'],['wholemeal','0.8','+4'],['allpurpose','0.75','−2'],['rye','0.7','+6']]){
    a.equal(String(data.FLOUR_DATA[k].fermTolerance).replace(/^1$/,'1.0'),t,k);a.equal(data.FLOUR_DATA[k].hydrationDelta,Number(h.replace('−','-')),k);
    a.ok(en.includes(`${data.FLOUR_DATA[k].name} ${t} ${h}`),k);
  }
  for(const w of F.W_ANCHORS){const v=data.ftmFromW(w);a.ok(en.includes(`${v===1?'1.0':v} at W ${w}`),`W ${w}`);}
  a.ok(fr.includes('0,75 à W\u00a0130')&&fr.includes('1,35 à W\u00a0360'));
  a.equal(require('../app/utils/flourWater.ts').ABSORPTION_CAP,3);a.ok(en.includes('at most 3 points either way'));
  // Counts: recomputed from the catalogue, never typed.
  const db=require('../lib/flourCatalogue.json');const tier=(e,f)=>['mill','specialist'].includes(e.sourcing?.[f]?.tier);
  const c=F.catalogueCounts();
  a.equal(c.flours,db.length);a.equal(c.brands,new Set(db.map(e=>e.brand)).size);a.equal(c.countries,new Set(db.map(e=>e.country)).size);
  a.equal(c.withW,db.filter(e=>(e.wRange&&tier(e,'wRange'))||(typeof e.w==='number'&&e.w>0&&tier(e,'w'))).length);
  a.ok(en.includes(`The catalogue holds ${c.flours} flours from ${c.brands} brands in ${c.countries} countries`));
  a.ok(en.includes(`Today ${c.withW} flours have a published W, ${c.withProtein} a published protein and ${c.withAbsorption} a published absorption`));
  // The provenance labels are the catalogue's own (round 73).
  const browser=read('app/components/FlourCatalogueBrowser.tsx');
  for(const s of ['Manufacturer specification','Published reference','Typical for this flour type (estimate)'])a.ok(browser.includes(s)&&en.includes(s),s);
  a.doesNotMatch(en+fr,/Protein (sets|changes) the water|les protéines (fixent|changent) l’eau/i);
});

test('Sourdough: peaks, ratios, readiness, warm-ups and the levain are the solver\'s',()=>{
  const S=require(`../${L}/sourdough/content.tsx`);
  const {getPrefPeakH_RT,getStarterFridgeWarmupH}=require('../app/components/FermentChart.tsx');
  const q=h=>Math.round(h*4)/4;
  for(const [T,h] of S.PEAK_TABLE)a.equal(q(getPrefPeakH_RT('sourdough',T)),h,`peak at ${T}`);
  const en=body(`${L}/sourdough/content.tsx`,false),fr=body(`${L}/sourdough/content.tsx`,true);
  for(const s of ['18\u00a0°C 10¼ h','22\u00a0°C 6¾ h','26\u00a0°C 4½ h','30\u00a0°C and warmer 3 h','1:2:2 takes about 1.35 times','1:5:5 1.8 times','1:10:10 2.15 times','15% of its time to peak','between 1 and 3 hours','“Starter ready ~4–7pm”'])a.ok(en.includes(s),s);
  for(const [T,h] of [[22,1.5],[27,1],[29,0.75],[31,0.5]])a.equal(getStarterFridgeWarmupH(T),h);
  a.ok(en.includes('1½ h to warm in a kitchen below 26 °C, 1 h up to 28 °C, 45\u00a0min up to 30 °C and 30\u00a0min above'));
  for(const T of S.LEVAIN_TEMPS){const p=utils.referenceStarterPct(T),b=q(utils.sourdoughBulkH('pain_levain',T));a.ok(en.includes(`${T}\u00a0°C ${p}% ${({2.75:'2¾',3.75:'3¾',5:'5',6.5:'6½'})[b]} h`),`levain at ${T}: ${p} ${b}`);}
  a.equal(Math.max(...utils.raisedStarterPcts(22)),30);a.ok(en.includes('up to 30% of the flour')&&fr.includes('jusqu’à 30\u202f% de la farine'));
  a.ok(fr.includes('« Levain prêt ~16h–19h »'.replace('« ','«\u00a0').replace(' »','\u00a0»')));
  a.ok(fr.includes('1,35 fois ce temps'));
});

test('Pizza party: the menu, filters, area factor and pace are the app\'s',()=>{
  const P=require(`../${L}/pizza-party/content.tsx`);
  const T=require('../app/lib/toppingDatabase.ts'),pace=require('../app/utils/partyPacing.ts');
  const en=body(`${L}/pizza-party/content.tsx`,false),fr=body(`${L}/pizza-party/content.tsx`,true);
  a.ok(en.includes(`${T.PIZZAS.length} savoury and ${T.DESSERT_PIZZAS.length} dessert pizzas`));
  // The filters the Pizzas screen offers, in its order.
  const sel=read('app/components/ToppingSelector.tsx');const shown=[...sel.slice(sel.indexOf("showSec('diet') && (")).matchAll(/\['(\w+)', l === 'fr' \? '([^']+)' : '([^']+)'\]|\['(\w+)', '([^']+)'\]/g)].slice(0,4).map(m=>m[1]||m[4]);
  a.deepEqual(P.DIET_FILTERS.map(d=>d.tag),shown);
  for(const d of P.DIET_FILTERS){a.ok(en.includes(d.en),d.en);a.ok(fr.includes(d.fr),d.fr);}
  a.doesNotMatch(en,/Halal|Kosher|No pork|Nut-free/,'only the filters the screen has');
  a.equal(T.NY_TOPPING_AREA,1.35);a.ok(en.includes('1.35 times the toppings of a 30 cm pizza'));
  a.equal(pace.PARTY_PACING_FROM,6);a.ok(en.includes('From 6 pizzas'));
  a.ok(en.includes(`Pizza oven ${pace.minutesPerPizza('pizza_oven')}\u00a0min`)&&en.includes(`Home oven with a steel or stone ${pace.minutesPerPizza('home_oven_steel')}\u00a0min`)&&en.includes(`Standard home oven ${pace.minutesPerPizza('home_oven_standard')}\u00a0min`));
  const tip=m=>pace.longServiceTip({wave:1,waveMin:15,waves:6,totalMin:m,order:[]},false);
  a.equal(tip(P.LONG_SERVICE_MIN-1),null);a.ok(tip(P.LONG_SERVICE_MIN));a.ok(en.includes('A service of 90 minutes or more'));
  a.ok(en.includes('about 220 °C: use it only if it is rated for this heat'));
});

test('crawlers: the sitemap lists every public page; a crawler is never redirected by language',()=>{
  const sitemap=require('../app/sitemap.ts').default;
  const urls=sitemap().map(e=>e.url);
  for(const g of ['how-it-works',...GUIDES,'about'])for(const pre of ['','/fr'])a.ok(urls.includes(`https://www.bakerhub.app${pre}/${g}`),g);
  const robots=require('../app/robots.ts').default();a.equal(robots.rules[0].allow,'/');a.ok(robots.sitemap.endsWith('/sitemap.xml'));
  const proxy=read('proxy.ts');
  const re=new RegExp(proxy.match(/const CRAWLER = \/(.*)\/i;/)[1],'i');
  for(const ua of ['Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)','Mozilla/5.0 (compatible; bingbot/2.0)','facebookexternalhit/1.1','Twitterbot/1.0','ClaudeBot/1.0','Claude-User/1.0','GPTBot/1.1','curl/8.5.0','python-requests/2.31'])a.ok(re.test(ua),ua);
  for(const ua of ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1','Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'])a.ok(!re.test(ua),ua);
  a.match(proxy,/headers\.delete\('accept-language'\)/);
});

test('ways in: the Menu lists the guides, the app links them in context, and a guide\'s button opens its flow',()=>{
  const header=read('app/components/Header.tsx');
  a.match(header,/SITE_GUIDES\.map\(g => <Link key=\{g\.slug\} style=\{menuButton\} href=\{guideHref\(locale, g\.slug\)\} onClick=\{\(\) => \{ markPageBack\(\); setMenuOpen\(false\); \}\}>/);
  const page=read(`${L}/page.tsx`);
  a.match(page,/data-why-how href=\{fr\?'\/fr\/how-it-works':'\/how-it-works'\}/);
  a.match(page,/data-neapolitan-guide href=\{fr\?'\/fr\/neapolitan-pizza':'\/neapolitan-pizza'\}/);
  a.match(read('app/components/PrefermentPicker.tsx'),/data-preferment-guide href=\{fr \? '\/fr\/biga-and-poolish' : '\/biga-and-poolish'\}/);
  a.match(read('app/components/FlourCatalogueBrowser.tsx'),/data-flour-guide href=\{fr\?'\/fr\/flour-guide':'\/flour-guide'\}/);
  // A guide's button: the family's style page, the style selected where it names one.
  a.match(page,/const make=entryUrl\.searchParams\.get\('make'\);\s*if\(make==='pizza'\|\|make==='bread'\)/);
  a.match(page,/entryStyleRef\.current=style;/);
  a.ok(read(`${L}/neapolitan-pizza/page.tsx`).includes("'?make=pizza&style=neapolitan'"));
  a.ok(read(`${L}/sourdough/page.tsx`).includes("'?make=bread&style=pain_levain'"));
  a.ok('pain_levain' in data.BREAD_STYLES&&'neapolitan' in data.PIZZA_STYLES);
  // One brown button per page: the way into the app; the end-of-page Back is secondary.
  a.doesNotMatch(read('app/components/site/PageBackLink.tsx'),/bh-primary|background: TERRA/);
});
