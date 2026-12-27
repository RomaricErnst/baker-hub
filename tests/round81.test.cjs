// Round 81 (19 Dec 2026, owner: "a few repeats at the end of preparation, need to streamline"): the oven steps live in one
// place. Preparation's direct guide (round 78) ends before the oven; Baking & serving is the same direct guide (one oven
// step per page, ‹ Previous step / Next step ›, the first page's back ‹ Preparation, the last page's way on the rating or
// the pizzas' bake order); "All steps" still lists the whole day, the oven last. One sentence per fact inside the oven
// steps: the floor check is the Bake step's launch condition, "Allow 30–45 min" goes when the time line gives the
// duration. Navigation and copy only: no engine file changes.
const {test}=require('node:test'),a=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const resolve=Module._resolveFilename;
Module._resolveFilename=function(r,...x){return resolve.call(this,r.startsWith('@/')?path.join(__dirname,'..',r.slice(2)):r,...x);};
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,resolveJsonModule:true},fileName:f}).outputText,f);
require.extensions['.tsx']=compile;
const {utils}=require('./load-production.cjs');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),{NextIntlClientProvider}=require('next-intl');
const Guide=require('../app/components/BakeGuide.tsx').default;
const en=require('../messages/en.json'),fr=require('../messages/fr.json');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const guide=read('app/components/BakeGuide.tsx'),page=read('app/[locale]/page.tsx');
const code=s=>s.split('\n').filter(l=>!/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
const D=new Date(Date.now()+2*86400000).toISOString().slice(0,10);
const schedule=(style='neapolitan')=>utils.buildSchedule(new Date(D+'T08:00Z'),new Date(D+'T18:00Z'),[],22,45,'hand',style);
const props=(extra={})=>({schedule:schedule(extra.styleKey),mixerType:'hand',styleKey:'neapolitan',kitchenTemp:22,numItems:4,oil:0,hydration:65,locale:'en',...extra});
const render=(p,lang='en')=>renderToStaticMarkup(React.createElement(NextIntlClientProvider,{locale:lang,messages:lang==='fr'?fr:en,timeZone:'UTC'},React.createElement(Guide,p)));
/** Every step open in turn through the phase-less pager (the same step cards), joined. */
const pager=(p,lang='en')=>{const o=React.useState;let html='';for(let s=1;s<=12;s++){React.useState=v=>o(v===1?s:v);try{html+=render(p,lang);}finally{React.useState=o;}}return html;};
/** The open card of a step in the pager's renders (the longest of its sections). */
const part=(html,title)=>html.split(`data-guide-title="${title}"`).slice(1).map(x=>x.split('</section>')[0]).sort((x,y)=>y.length-x.length)[0];
const sections=html=>[...html.matchAll(/<section\b([^>]*data-guide-phase[^>]*)>/g)].map(m=>({title:m[1].match(/data-guide-title="([^"]*)"/)[1],phase:m[1].match(/data-guide-phase="([^"]*)"/)[1],hidden:/\bhidden=""/.test(m[1]),direct:/data-direct-step="true"/.test(m[1])}));

test('1: Preparation ends before the oven; the oven steps are Baking & serving\'s pages only',()=>{
  for(const styleKey of ['neapolitan','pain_campagne']){
    const prep=sections(render(props({styleKey,phase:'preparation'}))),cook=sections(render(props({styleKey,phase:'cooking'})));
    a.ok(prep.length&&cook.length);
    // Each step is a page of exactly one section: the oven's (Preheat, Bake, the loaf's cooling) only in Baking & serving.
    for(const s of prep)a.equal(s.hidden,s.phase!=='preparation',styleKey+' prep '+s.title);
    for(const s of cook)a.equal(s.hidden,s.phase!=='cooking',styleKey+' cook '+s.title);
    a.ok(prep.filter(s=>!s.hidden).every(s=>!/Preheat|^Bake |Cool /.test(s.title)),styleKey);
    // Both sections are the direct guide (round 78's step page).
    a.ok(cook.filter(s=>!s.hidden).every(s=>s.direct));a.ok(prep.filter(s=>!s.hidden).every(s=>s.direct));
  }
  const c=code(guide);
  // Round 82: a page (one kitchen visit, possibly several steps) belongs to one section; a step reads as its page.
  // Was: a.match(c,/const inList = \(n: number\) => !!phase && stepRefs\.current\[n\]\?\.dataset\.guidePhase === phase;/);
  a.match(c,/const inList = \(n: number\) => \{ if \(!phase\) return false; const p = pageByKey\.get\(pageKeyOf\(n\)\); return p \? p\.phase === phase : stepRefs\.current\[n\]\?\.dataset\.guidePhase === phase; \};/);
  a.doesNotMatch(c,/prepCookSteps|ovenRowHere|const overviewAction =/);
  // Preparation's last page leads on with "Baking & serving →" (it starts nothing): the due oven step, else the landing.
  a.match(c,/'data-direct-oven': ''[\s\S]{0,900}goToSectionStep\(nextPage\)/); // round 114: the button names the oven's first step
});

test('1: the green line and "All steps" read the whole day; a row of the other section opens that section on its step',()=>{
  const c=code(guide);
  // Round 82: the day is read page by page (one kitchen visit each), the oven's last; the sheet has one row per page.
  // Was: dayOrder = [...sectionSteps('preparation'), ...sectionSteps('cooking')]; nextOutstanding({ read: s, …; dayOrder.map(n => { const folds = foldsOf(n);
  a.match(c,/const dayOrder = directOn \? guidePages\.map\(p => p\.key\) : \[\];/);
  // Round 114: the green line is gone; the bar's button reads the same order (`nextPage`).
  a.match(c,/dayOrder\[dayOrder\.indexOf\(readStep\) \+ 1\]/);
  a.match(c,/const rows: SheetRow\[\] = dayOrder\.map\(k => \{ const acts = pageActions\(k\);/);
  a.match(c,/onPick=\{n => \{ setSheetOpen\(false\); if \(inList\(n\)\) goDirect\(n\); else goToSectionStep\(n\); \}\}/);
  // A home row or reminder at an oven step's time opens Baking & serving on it (round 60's routing, kept).
  a.match(c,/if \(phase && targetPhase && targetPhase !== phase\) \{ goToSectionStep\(step\); return; \}/);
  // Round 102: the row's section and step travel as one arrival (was: setGuideOpenAt, then openDestination('service')).
  a.match(page,/const section=cool\?'service':rowStepPhase\?\(rowStepPhase==='cooking'\?'service':'protocol'\):oven\?'service':'protocol';/);
  // A step chosen by the baker is the arrival's step (round 102; it was kept by an `explicitArrival` flag beside the
  // landing rule): the page issues it, the guide of that section opens it.
  a.match(c,/if \(target === 'cooking'\) onNavigateToCooking\?\.\(step\); else onNavigateToPreparation\?\.\(step\);/);
  a.match(page,/onNavigateToCooking=\{step=>\{setServiceView\('dough'\);openDestination\('service',step\?\{step\}:\{\}\);\}\}/);
});

test('2: Baking & serving opens on the due oven step, else the step last read, else Preheat; its own memory',()=>{
  const c=code(guide);
  // Round 102: one rule for both sections (`resolveArrival`: the due page of this section, else the page on screen,
  // else the page last read there, else the first); it was a cooking branch of the landing effect.
  a.match(c,/remembered: rememberedKey > 0 && inList\(rememberedKey\) \? rememberedKey : 0, first: pageOrder\[0\] \?\? 0 \}\);/);
  a.match(c,/const rememberedHere = phase === 'cooking' \? rememberedCook\.current : rememberedRead\.current;/);
  a.match(c,/localStorage\.setItem\(progressKey \+ ':open:cook:view', String\(openRow\)\)/);
  // Round 82: the remembered step reads as the page that shows it.
  // Was: a.match(c,/const readStep = !directOn \? 0 : openRow > 0 && inList\(openRow\) \? openRow\n\s+: directDue \|\| \(rememberedHere > 0/);
  // Round 102: an arrival's step is the step shown in the same render.
  a.match(c,/const readStep = !directOn \? 0 : arrivalOutcome\?\.kind === 'open' \? arrivalOutcome\.page : openKey > 0 && inList\(openKey\) \? openKey\n\s+: directDue \|\| \(rememberedKey > 0/);
  // The page's section title is for screen readers there too; the bar's "Next" gives way to the green line likewise.
  a.match(page,/\(destination==='protocol'&&protocolView==='dough'\|\|destination==='service'&&serviceView==='dough'\) && eatTime && <h1 className="bh-page-title bh-visually-hidden" data-section-title>/);
  // Round 114: the bar says the next step on every section (`barLine`).
});

test('2: the last oven page goes on to the rating once every step is done, else the bake order with pizzas, else nothing',()=>{
  const c=code(guide);
  // Round 101 (7): a pizza bake past its bake time also ends on the rating (with pizzas chosen, "My pizzas" carries it).
  a.match(c,/if \(\(cookingAllDone \|\| pizzaBakePassed && !bakeOrderOnBar\) && onRate\) \{ const rate = oneLineCta\(fr \? 'Noter cette fournée' : 'Rate this bake'\);/);
  // Round 95: the button names the page it opens, the cards page "My pizzas" / « Mes pizzas » (it read "Bake order").
  a.match(c,/if \(bakeOrderOnBar\) \{ const order = oneLineCta\(fr \? 'Mes pizzas' : 'My pizzas'\);/);
  a.match(c,/return <>\{undo\}\{back\}<div ref=\{setDoneHost\} className="bh-done-host"\/><span \/><\/>;/);
  for(const [lang,label] of [['en','My pizzas →'],['fr','Mes pizzas →']]){
    const html=render(props({phase:'cooking',locale:lang,pizzasChosen:true,onNavigateToPizzaParty:()=>{}}),lang);
    a.ok(html.includes(`aria-label="${label}"`),lang);
    a.equal((html.match(/data-cook-pizzas/g)||[]).length,1,lang+': the bar holds it, not the step as well');
    a.doesNotMatch(render(props({phase:'cooking',locale:lang,onNavigateToPizzaParty:()=>{}}),lang),/data-cook-pizzas/);
  }
  // One brown control in the bar: back on the left (‹ Preparation on the first page, the section the baker came from).
  a.match(c,/: backSection \? <button type="button" className="bh-back-action" data-step-source onClick=\{backSection\.onClick\}>/);
  a.match(page,/backSection=\{destination==='service'\?\{label:fr\?'Retour à la préparation':'Back to Preparation'/);
});

test('3: one sentence per fact: the floor check is the Bake step\'s launch condition; "Allow 30–45 min" goes with a timed preheat',()=>{
  const steps=(m,k)=>JSON.stringify(m.bakeGuide[k].pizzaOven.steps);
  a.match(steps(en,'bake'),/"bold":"Launch when the floor reads 400–450°C","note":"check it with an infrared thermometer"/);
  a.match(steps(fr,'bake'),/"bold":"Enfournez quand la sole affiche 400–450\u00a0°C","note":"contrôlez-la au thermomètre infrarouge"/);
  for(const m of [en,fr]){a.doesNotMatch(steps(m,'preheat'),/infrared|infrarouge/);a.doesNotMatch(steps(m,'bake'),/one last time|une dernière fois/);}
  for(const [lang,construction] of [['en','tabletop'],['fr','tabletop'],['en',undefined],['fr',undefined],['en','masonry']]){
    const html=pager(props({ovenType:'pizza_oven',ovenConstruction:construction,locale:lang}),lang);
    const pre=part(html,lang==='fr'?'Préchauffer le four':'Preheat the oven'),bake=part(html,lang==='fr'?'Cuire les pizzas':'Bake the pizzas');
    a.doesNotMatch(pre,/Allow 30–45 min|Comptez 30–45 min|Allow the full preheat|Respectez le préchauffage complet/,`${lang} ${construction}: the time line gives the duration`);
    a.doesNotMatch(pre,/infrared|infrarouge|Check the floor temperature|Contrôlez la température de la sole/,`${lang} ${construction}: the floor check is the Bake step's`);
    a.match(bake.replace(/<\/?strong[^>]*>/g,''),lang==='fr'?/Enfournez quand la sole affiche 400–450/:/Launch when the floor reads 400–450/);
    if(construction==='masonry')a.match(bake,/let it recover between pizzas/);
  }
  // The reasons stay, under the preheat's time line (the direct page's detail).
  const c=code(guide);
  a.match(c,/overviewNote=\{preheatReason \?\? undefined\}/);
  for(const s of ['The stone must heat through, not just its surface.','La pierre doit chauffer à cœur, pas seulement en surface.','Flame active throughout: the mass must saturate, not just the surface.','The cavity must be fully saturated with steam.','The tray must hold its heat through each pizza.'])a.ok(guide.includes(s),s);
  // Untimed preheat (no planned preheat): the duration line stays.
  const untimed=props({ovenType:'pizza_oven',ovenConstruction:'tabletop'});untimed.schedule={...untimed.schedule,preheatStart:undefined};
  a.match(part(pager(untimed),'Preheat the oven').replace(/<\/?strong[^>]*>/g,''),/Allow 30–45 min to preheat/);
  // The steam oven's message list (breads with no bake profile of their own): "Allow full preheat" goes with a timed preheat.
  a.match(c,/\.filter\(\(_, index\) => !\(ovenType === 'steam_oven' && index === 1 && preheatTimed\)\)/);
  a.match(en.bakeGuide.preheat.steam.steps[1].bold,/^Allow full preheat/);
});

test('coordinator: the countdown joins the step\'s time line; its time is said once',()=>{
  const c=code(guide);
  a.match(c,/\{early && at !== undefined && <span data-not-yet>\{` · \$\{notYetIn\(at, clockNow\(\), locale\)\}`\}<\/span>\}/);
  a.doesNotMatch(c,/<p data-not-yet/);a.doesNotMatch(c,/Not yet: at|Pas encore : à/);
});
