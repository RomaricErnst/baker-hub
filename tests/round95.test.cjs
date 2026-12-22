// Round 95 (22 Dec 2026, the French mobile review "from plan to oven", owner "Ok. Go ahead."; verification
// /home/claude/bh-r95-scratch/verification.md). (1) Each blend flour has its own identity and cups: two flours of one
// type (Caputo Nuvola and Manitoba Oro are both 'pizza00') shared one tick and the first flour's cups; (2) the wordmark
// goes Home; (3) "Your 4 pizzas" once every ball has its pizza; (4) the "too late" line names busy times when they are
// the cause; (12) the bar's "Next" only on that step's section; the cards page "My pizzas"; French wording.
// No recipe or plan number changes.
const {test}=require('node:test'),a=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const resolve=Module._resolveFilename;
Module._resolveFilename=function(r,...x){return resolve.call(this,r.startsWith('@/')?path.join(__dirname,'..',r.slice(2)):r,...x);};
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,resolveJsonModule:true},fileName:f}).outputText,f);
require.extensions['.ts']=compile;require.extensions['.tsx']=compile;
process.env.TZ='UTC';
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const shop=require('../app/lib/doughShopping.ts');
const K=require('../app/utils/kitchenMeasures.ts');
const utils=require('../app/utils.ts');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),{NextIntlClientProvider}=require('next-intl');
const Recipe=require('../app/components/RecipeOutput.tsx').default;
const BakeTab=require('../app/utils/bakeCards.ts');
const NB=/[\u00a0\u202f]/g;

// The review's bake: 648 g of flour, 85 % Caputo Nuvola, 15 % Caputo Manitoba Oro, both catalogue type 0 → 'pizza00'.
const blend=[{key:'pizza00',name:'Caputo Nuvola',nameFr:'Caputo Nuvola',grams:551,pct:85},{key:'pizza00',name:'Caputo Manitoba Oro',nameFr:'Caputo Manitoba Oro',grams:97,pct:15}];
const recipe={flour:648,salt:18,flourParts:blend,yeast:{convertedGrams:1.4,yeastType:'instant'},sourdough:null,preferment:null};

test('1: a same-type blend: two identities, the first unchanged (saved ticks match), each row its own cups', () => {
  for(const locale of ['fr','en']) for(const units of ['metric','imperial']){
    const items=shop.doughShoppingItems({recipe,yeastType:'instant',locale,units,flourName:'x',measure:'noScale'});
    const [nuvola,oro]=items;
    a.equal(nuvola.tickKey,'dough_flour_pizza00','the first flour keeps its identity');
    a.equal(oro.tickKey,'dough_flour_pizza00_1');
    a.notEqual(nuvola.hint,oro.hint,`${locale} ${units}: two different cups`);
    // Each row's cups are its own grams' cups, the unrounded component included (550.8 g and 97.2 g of the review).
    const own=g=>{const v=K.volumeText('flour',g,units,locale);return v.charAt(0).toLowerCase()+v.slice(1);};
    a.equal(nuvola.hint,own(551));a.equal(oro.hint,own(97));
    a.equal(own(550.8),own(551));a.equal(own(97.2),own(97));
  }
  const fr=shop.doughShoppingItems({recipe,yeastType:'instant',locale:'fr',units:'metric',flourName:'x',measure:'noScale'});
  a.equal(fr[0].hint.replace(NB,' '),'environ 4 tasses ¼');a.equal(fr[1].hint.replace(NB,' '),'environ ¾ tasse');
  // With a scale nothing is added: grams stay the list's amounts, the same as before.
  const scale=shop.doughShoppingItems({recipe,yeastType:'instant',locale:'fr',units:'metric',flourName:'x'});
  a.deepEqual(scale.slice(0,2).map(i=>[i.amount.replace(NB,' '),i.hint]),[['551 g',undefined],['97 g',undefined]]);
});

test('1: blends of different types keep their identities; three flours of one type get one each', () => {
  a.deepEqual(shop.flourPartIds([{key:'pizza00'},{key:'bread'}]),['pizza00','bread']);
  a.deepEqual(shop.flourPartIds([{key:'pizza00'},{key:'pizza00'},{key:'pizza00'}]),['pizza00','pizza00_1','pizza00_2']);
  a.deepEqual(shop.flourPartIds([{key:'bread'},{key:'pizza00'},{key:'bread'}]),['bread','pizza00','bread_2']);
  // The bread list (page.tsx) builds its row ids the same way.
  a.match(read('app/[locale]/page.tsx'),/id:`flour_\$\{flourPartIds\(cr\.flourParts!\)\[index\]\}`/);
});

function render(locale,cups){
  const schedule=utils.buildSchedule(new Date('2026-09-21T08:00Z'),new Date('2026-09-22T18:00Z'),[],22,60,'hand','neapolitan');
  const base=utils.calculateRecipe('neapolitan','home_oven_standard',4,260,22,'normal',schedule,6,'instant','custom','hand',undefined,undefined,undefined,undefined,'none',null,20,undefined,undefined,undefined,1.5);
  const result={...base,flour:648,flourParts:blend};
  return renderToStaticMarkup(React.createElement(NextIntlClientProvider,{locale,messages:require(`../messages/${locale}.json`),timeZone:'UTC'},
    React.createElement(Recipe,{result,numItems:4,itemWeight:260,styleName:'neapolitan',styleKey:'neapolitan',mixerType:'hand',kitchenTemp:22,fermEquivHours:20,mode:'custom',prefermentType:'none',bakeType:'pizza',wastePct:1.5,view:{pct:false,cups},onViewChange:()=>{}}))).replace(NB,' ');
}

test('1: the Recipe: each blend flour row carries its own cups with Cups on, none with it off', () => {
  for(const locale of ['fr','en']){
    const on=render(locale,true);
    const lines=[...on.matchAll(/data-cups[^>]*>([^<]*)</g)].map(m=>m[1]);
    a.ok(lines.includes(K.cupsLine('flour',551,'metric',locale).replace(NB,' ')),`${locale}: Nuvola's cups`);
    a.ok(lines.includes(K.cupsLine('flour',97,'metric',locale).replace(NB,' ')),`${locale}: Manitoba's cups`);
    a.notEqual(K.cupsLine('flour',551,'metric',locale),K.cupsLine('flour',97,'metric',locale));
    a.doesNotMatch(render(locale,false),/data-cups/);
  }
});

test('2: the wordmark marks the history entry as home before it loads the page (the plan is saved first)', () => {
  const page=read('app/[locale]/page.tsx');
  const at=page.indexOf('onLogo={bakeType && !showProductHome ? () => { saveSession(buildSessionPayload());');
  a.ok(at>0);
  const line=page.slice(at,page.indexOf('\n',at));
  a.ok(line.includes("try { history.replaceState({...history.state, bhAllSteps: undefined, bakerNavigation: {home: true}}, ''); } catch {} window.location.assign(fr ? '/fr' : '/');"));
  a.ok(line.indexOf('saveSession')<line.indexOf('replaceState'),'the plan is saved first');
});

test('3: "Your 4 pizzas" once every ball has its pizza; the selection link stays; the edit sheet is "My selection"', () => {
  const sel=read('app/components/ToppingSelector.tsx');
  a.match(sel,/menuComplete \? \(l === 'fr' \? \(numItems > 1 \? `Vos \$\{numItems\} pizzas` : 'Votre pizza'\) : \(numItems > 1 \? `Your \$\{numItems\} pizzas` : 'Your pizza'\)\)/);
  a.match(sel,/const menuComplete = countKnown && numItems > 0 && Object\.values\(qtys\)\.reduce\(\(a, b\) => a \+ b, 0\) === numItems;/);
  a.match(sel,/\{!menuComplete&&\(l === 'fr' \? `Choisissez une pizza pour chacun/);
  a.match(sel,/: \(l === 'fr' \? 'Ma sélection' : 'My selection'\);/);
  a.doesNotMatch(sel,/'Mes pizzas' : 'My pizzas'/);
});

test('4: "too late for today" names its cause: the dough\'s length, else busy times in the same slot, else no line', () => {
  const sp=read('app/components/SchedulePicker.tsx');
  a.match(sp,/if\(now\+need\*3600000>latest\)return \{candidate:null,tooLateH:Math\.max\(1,Math\.round\(need\)\),tooLateBusy:false\};/);
  a.match(sp,/return busy\?\{candidate:null,tooLateH:null,tooLateBusy:true\}:null;/);
  a.match(sp,/data-too-late-today="busy"[^>]*>\{isFr\?'Trop tard pour aujourd’hui avec vos indisponibilités\.':'Too late for today with your busy times\.'\}/);
});

test('12: the bar says "Next" only on the section of that step', () => {
  const page=read('app/[locale]/page.tsx');
  a.match(page,/const sameSection=\(section:'protocol'\|'service'\)=>!\(destination==='protocol'\|\|destination==='service'\)\|\|destination===section;/);
  a.match(page,/if\(!sameSection\(clockNext!\.cooking\?'service':'protocol'\)\)return undefined;/);
  a.match(page,/if\(!sameSection\(next\.key==='bake'\?'service':'protocol'\)\)return undefined;/);
});

test('C: the cards page: "My pizzas", the count "0 of 4 baked" / « 0 sur 4 cuites », the partial menu, no question', () => {
  a.equal(BakeTab.bakedCountLabel(0,4,true),'0 sur 4 cuites');
  a.equal(BakeTab.bakedCountLabel(3,4,true),'3 sur 4 cuites');
  a.equal(BakeTab.bakedCountLabel(0,1,true),'0 sur 1 cuite');
  a.equal(BakeTab.bakedCountLabel(0,4,false),'0 of 4 baked');
  a.equal(BakeTab.partialMenuLine(1,10,true),'1 pizza choisie sur 10');
  a.equal(BakeTab.partialMenuLine(3,10,true),'3 pizzas choisies sur 10');
  a.equal(BakeTab.partialMenuLine(1,10,false),'1 pizza chosen of 10');
  a.equal(BakeTab.chooseRestLabel(9,true),'Choisir les 9 autres');
  a.equal(BakeTab.chooseRestLabel(9,false),'Choose the other 9');
  a.equal(BakeTab.chooseRestLabel(1,true),'Choisir la dernière');
  const tab=read('app/components/pizzaParty/BakeTab.tsx');
  a.doesNotMatch(tab,/Quelle pizza part|Which pizza goes next|\$\{baked\} \/ \$\{qty\}|\$\{totalDone\} \/ \$\{totalOrdered\}/);
  a.match(tab,/'Touchez une pizza pour voir sa fiche\.' : 'Tap a pizza to see its card\.'/);
  // The descriptions moved to each pizza's own card, nothing lost.
  a.match(tab,/data-sheet-story[^>]*>\{pizzaStory\(pizza, l, styleKey\)\}/);
  a.equal((tab.match(/pizzaStory\(/g)||[]).length,1,'the story is on the pizza card only, not on the grid');
  // The guide's forward button names the page it opens.
  a.match(read('app/components/BakeGuide.tsx'),/const order = oneLineCta\(fr \? 'Mes pizzas' : 'My pizzas'\);/);
});

test('B: French wording: the kitchen question, the names control and its one line, U+202F before the colon/question mark', () => {
  const page=read('app/[locale]/page.tsx');
  a.match(page,/\{fr\?'À quelle température reposera la pâte\\u202f\?':'How warm is it where the dough rests\?'\}/);
  const sel=read('app/components/ToppingSelector.tsx');
  a.match(sel,/`Pays des courses\$\{NNBSP\}: \$\{currentLocationLabel\} ▾` : `Where you shop: \$\{currentLocationLabel\} ▾`/);
  a.match(sel,/'Adapte les noms, marques et magasins à ce pays\.' : 'Matches product names, brands and shops to this country\.'/);
  a.match(sel,/const NNBSP = '\\u202f';/);
  a.doesNotMatch(sel,/`Noms : \$\{currentLocationLabel\}/);
});
