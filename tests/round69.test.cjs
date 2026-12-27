// Round 69 (16 Dec 2026): the outside review "Keep the baker's place" (round three), owner-approved items 0–5.
const {test}=require('node:test'),a=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const resolve=Module._resolveFilename;
Module._resolveFilename=function(request,...args){return resolve.call(this,request.endsWith('/auditedPizzaRecipes')?path.join(__dirname,'../app/lib/auditedPizzaRecipes.ts'):request.startsWith('@/')?path.join(__dirname,'..',request.slice(2)):request,...args)};
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,f);
process.env.TZ='UTC';
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const J=require('../app/utils/sharedStarter.ts');
const {starterBuild}=require('../app/utils/starterBuild.ts');
const {PIZZAS}=require('../app/lib/toppingDatabase.ts');
const {pizzaAdvanceLead}=require('../app/lib/toppingTypes.ts');

test('0: a home row always names its quantity; at 320 px the weekday goes first, never the quantity', () => {
  const page=read('app/[locale]/page.tsx');
  a.match(page,/const count = jarEntries\.length > 1 \? '' : bakeCount\(/); // no longer dropped for twin rows
  // Round 77 (C): same name, time and quantity add their order.
  // Round 94 (owner design): the card's second line is the name and the quantity; the name shortens, the quantity stays whole.
  // Round 114: the name line may wrap instead of shortening; the quantity is always in it.
  a.match(page,/data-home-name className="bh-home-name">\{\[pp\.name, pp\.tail\.replace\(/); // its count and its word stay together ("4 pizzas")
  // The last form shortens the name inline in a measured room (not flex: its text stays one phrase), the count whole after it.
  // Round 94: the time moved to the card's first line; the second keeps the count and order whole (\`parts\`).
  a.match(page,/tail: \[count, twin\]\.filter\(Boolean\)\.join\(' · '\)/);
});

test('01: a named task lands on its opened step; the navigator keeps the overview', () => {
  const hook=read('app/hooks/usePageTop.ts');
  a.match(hook,/export type PageAnchor=\{find:\(\)=>\{el:HTMLElement;offset:number\}\|null;fallback\?:number\}/);
  a.match(hook,/const ANCHOR_SETTLE_MS=1500;/);
  a.match(hook,/if\(interacted\|\|performance\.now\(\)>until\)return;/); // any reader input ends the hold
  const page=read('app/[locale]/page.tsx');
  // Round 102: the row's step is named whether ahead or due now, by its time and its label (one arrival).
  a.equal((page.match(/landOnOpenStep\(\);/g)||[]).length,2); // home row; round 104: the "Not yet" card's Start now (round 114: the two status cards are gone)
  // Round 102: the row's request is the one arrival (it replaced `guideOpenAt`, round 96's section and the guide's
  // 5-second test for a request made before it mounted): it carries its section, leaving that section voids it, and
  // the guide drops an arrival for another section where it would consume it.
  a.match(page,/openDestination\(section,\{way:named\?'home':'resume',\.\.\.\(cool\?\{cool\}:named\?\{at:namedRow\.at,label:namedRow\.label\}:\{\}\)\}\);/);
  a.match(page,/if\(guideArrival&&destination!==\(guideArrival\.section==='cooking'\?'service':'protocol'\)\)setGuideArrival\(null\);/);
  a.match(page,/arrival=\{guideArrival\} onArrived=\{arrived\}/);
  a.equal((page.match(/landOnOpenStep\(\);/g)||[]).length,2); // home row; round 104: the "Not yet" card's Start now (round 114: the two status cards are gone)
  const guide=read('app/components/BakeGuide.tsx');
  a.match(guide,/if \(pageArrival && directOn && pageArrival\.section !== phase\) \{ seenArrival\.current = pageArrival\.n;/);
});

test('02: the Recipe remembers where it was left, per bake, and returns there from Pizzas or the Shopping list', () => {
  const page=read('app/[locale]/page.tsx');
  a.match(page,/key\.startsWith\('recipe:'\)&&\/\^\(batch:fillings\|shopping:\)\/\.test\(prev\)/);
  a.match(page,/recipePlaces\.current\.set\(currentJournalId\(\)\?\?'draft',memo\)/);
  const src=read('app/utils/pageAnchor.ts');
  a.match(src,/export function rememberPlace/);a.match(src,/export function findPlace/);
});

test('03: the clash sheet states the cost once; both options share one date format, the time on the right', () => {
  const sp=read('app/components/SchedulePicker.tsx');
  a.match(sp,/`\$\{simpleConflicts\.length\} étapes \$\{clashWhere\}`/);a.match(sp,/`\$\{simpleConflicts\.length\} steps \$\{clashWhere\}`/);
  a.match(sp,/if\(k==='weekday'\)return isFr\?'pendant le travail':'during work';/);
  a.match(sp,/`Voir les \$\{simpleConflicts\.length\} étapes`/);a.match(sp,/`See the \$\{simpleConflicts\.length\} steps`/);
  a.match(sp,/return whenRow\(simpleSuggestion\.bake,\{'data-suggest-when':''\}\);/);
  a.match(sp,/\{whenRow\(pendingEatTime,\{'data-keep-when':''\}\)\}/);
  a.match(sp,/isFr\?'hors travail et nuit':'clear of work and sleep'/);
  a.match(sp,/`Décaler de \$\{d\}`/);
  a.doesNotMatch(sp,/\{optionLine\('keep'\)\}\n        <\/button>\}\n        \{mode==='custom'/); // Keep has no second statement of the clash
});

test('04: a shared final feed says where it goes: each dough\'s levain by oven time, then the jar', () => {
  const day=Date.UTC(2026,11,20);
  const use=(id,name,feedH,mixH,bakeH,mid,max,createdAt)=>({id,name,feedAt:day+feedH*3600e3,peakAt:day+(feedH+6)*3600e3,mixAt:day+mixH*3600e3,ratio:1,need:{mid,max},createdAt,bakeAt:day+bakeH*3600e3});
  const A=use('a','the loaf',8,14,33,140,150,1),B=use('b','the loaf',8.25,14.5,34.25,140,150,2);
  const s=J.sharedStarterFeedFor(B,[A],day);
  a.ok(s);
  a.equal(s.first.dough,140);a.equal(s.second.dough,140);
  const when=(own,other)=>{const d=new Date(own);const t=`${d.getUTCHours()%12||12}:${String(d.getUTCMinutes()).padStart(2,'0')}${d.getUTCHours()<12?'am':'pm'}`;return t;};
  const d=J.sharedFeedDestinations(s,false,when);
  a.deepEqual(d.map(x=>x.label),['9:00am loaf','10:15am loaf','Keep in the jar']);
  a.equal(d[0].grams+d[1].grams+d[2].grams,s.build.total); // made = used + kept
  // The French name of a bake carries its article: « le pain » → « Pain de 9h00 ».
  const fr=J.sharedFeedDestinations({...s,first:{...s.first,name:'le pain'},second:{...s.second,name:'les pizzas'}},true,own=>new Date(own).getUTCHours()+'h00');
  a.deepEqual(fr.map(x=>x.label),['Pain de 9h00','Pizzas de 10h00','Reste dans le bocal']);
  // A name the baker gave stays as typed, with no time when the two names differ.
  const own=J.sharedFeedDestinations({...s,first:{...s.first,name:'Campagne'},second:{...s.second,name:'the pizzas'}},false,when);
  a.deepEqual(own.map(x=>x.label),['Campagne','10:15am pizzas','Keep in the jar']);
  a.equal(starterBuild(140,150,1).total,s.first.grams);
  const ro=read('app/components/RecipeOutput.tsx');
  a.match(ro,/`\$\{seed\} g each · starter, flour and water`/);a.match(ro,/`\$\{seed\} g de chaque · levain, farine et eau`/);
  a.match(ro,/isFr \? 'Premier rafraîchi' : 'First feed'/);
  a.match(ro,/isFr \? 'Dans la pâte' : 'In the dough'/);
  a.doesNotMatch(ro,/goes in \$\{sharedStarterFeed\.dough\}/); // the amount line above the feeds is gone
});

test('05 (coordinator): the description stays; the prep badge carries the one decisive lead', () => {
  const p=PIZZAS.find(x=>x.id==='patate_rosmarino');
  a.deepEqual(pizzaAdvanceLead(p,'roman','en'),{full:'drain 30 min ahead',short:'30 min ahead',lead:30});
  a.deepEqual(pizzaAdvanceLead(p,'roman','fr'),{full:'égoutter 30 min avant',short:'30 min avant',lead:30});
  a.equal(pizzaAdvanceLead(PIZZAS.find(x=>x.id==='teglia_patata_provola'),'roman','en').full,'pre-cook'); // a cook step with no lead of its own
  // Cooked at service, never ahead: an egg cooked separately, halloumi grilled and added after baking, labneh never cooked.
  for(const id of ['bismarck','halloumi_zaatar','zaatar_labneh'])a.equal(pizzaAdvanceLead(PIZZAS.find(x=>x.id===id),'neapolitan','en'),null,id);
  // A cooking time under 20 min is not a lead: no "pre-cook 5 min ahead".
  for(const x of PIZZAS)for(const l of ['en','fr']){const r=pizzaAdvanceLead(x,'neapolitan',l);if(r&&/\d/.test(r.full))a.ok(r.lead>=20,x.id);}
  const sel=read('app/components/ToppingSelector.tsx');
  a.match(sel,/`\$\{pizza\.prepMinutes\} min active`/);a.match(sel,/`\$\{pizza\.prepMinutes\} min de travail`/);
  a.match(sel,/variants=\{advance \? \[`\$\{active\} · \$\{advance\.full\}`, `\$\{active\} · \$\{advance\.short\}`, `\$\{pizza\.prepMinutes\} min · \$\{advance\.short\}`, advance\.short\] : \[active\]\}/);
  a.doesNotMatch(sel,/data-pizza-advance/); // the two description lines are the story again
});
