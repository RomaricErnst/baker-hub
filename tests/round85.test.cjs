// Round 85 (20 Dec 2026, owner decisions A and E): (A) one final-dough Water row with the total and its %, the target
// temperature, then two ordered actions: (1) the ice mix (or the fridge/room split, or the feel; none when there is
// nothing to prepare) and (2) "Start with 537 g. Hold back 75 g. Add only if the dough holds."; the batch card reads
// "306 g each · 268 g now + 38 g held" with "If mixing separately, follow the batch amounts throughout." and says when
// the per-batch hold-back is rounded. (E) the Recipe's errand rows: 16 px above, 48 px rows, 22 px below, the Shopping
// list's deadline on the name line, « 1 pizza sur 4 choisie ». Display only: recipes and plans unchanged.
const {test}=require('node:test'),a=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,resolveJsonModule:true},fileName:f}).outputText,f);
require.extensions['.tsx']=compile;
const {utils}=require('./load-production.cjs');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),{NextIntlClientProvider}=require('next-intl');
const Recipe=require('../app/components/RecipeOutput.tsx').default;
const {waterRowLine}=require('../app/components/WaterPreparation.tsx');
const {menuStatus,shoppingStatus,shoppingCoverage,shoppingDeadline}=require('../app/utils/errandStatus.ts');
const {mixingBatchPlan,splitAmount}=require('../app/utils/mixingBatches.ts');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const recipeSrc=read('app/components/RecipeOutput.tsx'),guide=read('app/components/BakeGuide.tsx'),page=read('app/[locale]/page.tsx'),css=read('app/globals.css');
const text=html=>html.replace(/<[^>]+>/g,'\n').replace(/[\u00a0\u202f]/g,' ').split('\n').map(s=>s.trim()).filter(Boolean);

// A Custom poolish recipe (4 × 260 g Neapolitan, by hand at 28 °C: a reserve), then the cases forced on its numbers.
function make(pref='poolish',n=4,T=28,mixer='hand'){
  const schedule=utils.buildSchedule(new Date('2026-09-21T08:00Z'),new Date('2026-09-22T18:00Z'),[],T,60,mixer,'neapolitan');
  return utils.calculateRecipe('neapolitan','home_oven_standard',n,260,T,'normal',schedule,4,'instant','custom',mixer,undefined,undefined,undefined,undefined,pref,null,20,undefined,undefined,false,1.5,false,undefined,12);
}
function render(result,{pref='poolish',locale='en',kitchenTemp=28,mode='custom',extra={}}={}){
  return renderToStaticMarkup(React.createElement(NextIntlClientProvider,{locale,messages:require(`../messages/${locale}.json`),timeZone:'UTC'},
    React.createElement(Recipe,{result,numItems:4,itemWeight:260,styleName:'Neapolitan',styleKey:'neapolitan',mixerType:'hand',kitchenTemp,fermEquivHours:30,mode,prefermentType:pref,wastePct:1.5,...extra})));
}
const finalStage=html=>{const at=html.indexOf('data-recipe-stages');a.ok(at>0,'stages');return html.slice(at);};
const waterRowOf=lines=>{const f=Math.max(0,lines.findIndex(l=>/^(Final dough|Pâte finale)$/.test(l)));const i=lines.findIndex((l,k)=>/^(Water|Eau)$/.test(l)&&k>f);a.ok(i>=0,'a Water row');return lines.slice(i-2,i+12);};

// Round 88 (owner, 21 Dec: "the Recipe says what, Preparation says how") supersedes the two numbered actions: the Water row
// keeps its total and gives ONE grey line, the ice split or the temperature; the reserve and the ice's handling are
// Preparation's (tests/round88.test.cjs). These tests keep round 85's one-row rule with the new line.
test('A: the final dough has one Water row: its total and one line, the ice split (round 88)', () => {
  const r=make();a.ok(r.waterReserve>0,'a reserve');
  const T=r.waterTemp;
  r.waterTemp=3;
  const fw=r.preferment.finalWater;
  for(const locale of ['en','fr']){
    const html=render(r,{locale}),stage=finalStage(html),lines=text(stage);
    a.doesNotMatch(stage,/>(Water|Eau) [12]</,'no Water 1 / Water 2 rows');
    const row=waterRowOf(lines);
    a.ok(row.join(' ').replace(/ +g\b/g,' g').replace(/[ \u00a0]+/g,' ').includes(`${fw} g`),`the total ${fw} g on the Water row (${row.join(' | ')})`);
    const wl=waterRowLine({waterGrams:fw,targetTemp:3,kitchenTemp:28,fridgeTemp:4,source:'room',locale,units:'metric'});
    a.ok(wl.ice,'ice');
    if(locale==='fr')a.match(wl.text,/\u202fg/,'FR units keep their narrow no-break space');
    const [w,ice]=wl.text.replace(/[\u00a0\u202f]/g,' ').match(/\d+(?= g)/g).map(Number);
    a.equal(w+ice,fw,'the split makes the whole final-dough water (the poolish water is its own row)');
    a.ok(row.includes(wl.text.replace(/[\u00a0\u202f]/g,' ')),'the split on the row');
    a.ok(!row.some(l=>/Let it melt|Laissez fondre|Start with|Commencez avec/.test(l)),'no actions on the Recipe');
    a.doesNotMatch(stage,/data-water-steps/,'no numbered list');
    a.ok(fw<r.water);
  }
  r.waterTemp=T;
});

test('A: no ice: the temperature alone, never the grams twice; nothing about the reserve (round 88)', () => {
  const r=make();
  r.waterTemp=28;
  let lines=waterRowOf(text(finalStage(render(r))));
  a.ok(lines.includes('At 28°C'),lines.join('|'));
  a.ok(!lines.some(l=>/Hold back|Start with|^Mix /.test(l)),lines.join('|'));
  r.waterTemp=3;const res=r.waterReserve;delete r.waterReserve;
  lines=waterRowOf(text(finalStage(render(r))));
  a.ok(lines.some(l=>/^\d+ g water \+ \d+ g ice$/.test(l)),lines.join('|'));
  r.waterReserve=res;
});

test('A: the whole dough keeps its total water; Simple\'s water row uses the same line', () => {
  const r=make('none',4,28);a.ok(r.waterReserve>0);
  r.waterTemp=3;
  const lines=text(render(r,{pref:'none',mode:'simple'}));
  a.ok(lines.some(l=>/^\d+ g water \+ \d+ g ice$/.test(l)),'Simple: the split');
  a.ok(!lines.some(l=>/Let it melt|Start with|Hold back/.test(l)),'Simple: no actions');
  const custom=text(render(make(),{}));
  const whole=custom.slice(custom.findIndex(l=>/^Whole dough$/.test(l)));
  const r2=make();
  a.ok(whole.slice(0,whole.findIndex(l=>/^Total dough$/i.test(l))).join(' ').replace(/[ \u00a0]+/g,' ').includes(`${r2.water.toLocaleString('en-US')} g`),'the whole dough\'s Water is the total');
});

test('A: the 10-pizza case at 28 °C: 612 / 537 + 75; two batches of 306 g: 268 + 38 each, labelled rounded', () => {
  // The reviewer's numbers: 612 g final water, 75 g held back, 474 g water + 138 g ice.
  const parts=(water,reserve,count)=>Array.from({length:count},(_,i)=>{const w=splitAmount(water,count,i,0);const k=Math.min(w,Math.round(reserve*w/water));return [w,w-k,k];});
  a.deepEqual(parts(612,75,2),[[306,268,38],[306,268,38]]);
  a.equal(268*2+38*2,612);a.notEqual(38*2,75,'536 + 76, not 537 + 75: rounding, so the batch line says so');
  a.deepEqual(parts(611,75,2),[[306,268,38],[305,268,37]]);a.equal(38+37,75,'adds up: no rounding note');
  a.deepEqual(parts(244,30,2),[[122,107,15],[122,107,15]]);
  // The batch card: total each, then now + held; the follow line only with batches; the rounding note only when it differs.
  a.match(recipeSrc,/`\$\{wStr\(Math\.round\(waterPerBatch\)\)\}\$\{each \? ' each' : ''\} · \$\{now\} now \+ \$\{held\} held`/);
  a.match(recipeSrc,/`\$\{wStr\(Math\.round\(waterPerBatch\)\)\}\$\{each \? ' chacune' : ''\} · \$\{now\} maintenant \+ \$\{held\} en réserve`/);
  a.match(recipeSrc,/\{effectiveBatches > 1 && <p data-batch-follow/);
  a.match(recipeSrc,/If mixing separately, follow the batch amounts throughout\.\$\{batchRounded \? ' They are rounded\.' : ''\}/);
  a.match(recipeSrc,/Si vous pétrissez séparément, suivez les quantités par pétrissée\.\$\{batchRounded \? ' Elles sont arrondies\.' : ''\}/);
  // mixingBatchPlan only exposes its totals (the portions are unchanged).
  const r=make('poolish',10);const plan=mixingBatchPlan(r,'spiral',2,0);
  a.equal(plan.totals.water,r.preferment.finalWater);a.equal(plan.portion.water,splitAmount(r.preferment.finalWater,2,0,0));
});

test('A: Preparation uses the Recipe\'s labels (no Water 1 / Water 2)', () => {
  const code=s=>s.split('\n').filter(l=>!/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
  a.doesNotMatch(code(guide),/\(Water [12]\)|\(eau [12]\)|Water \$\{part \+ 1\}|Eau \$\{part \+ 1\}|Reserve · Water 2|eau 2 de côté/);
  // Round 88 (owner): the hold-back is said where the water goes in, "Hold back 75 g; add it only if the dough holds."
  a.match(guide,/andWater\}\$\{rest\}\. \$\{holdBackWords\(waterAmount\(keptWater\), false, iceInMix, stirYeast\)\}/);
  a.match(guide,/andWater\}\$\{rest\}\. \$\{holdBackWords\(waterAmount\(keptWater\), true, iceInMix, stirYeast\)\}/);
  a.match(guide,/`Water held back · \$\{waterAmount\(keptWater\)\}`/);a.match(guide,/`Eau gardée de côté · \$\{waterAmount\(keptWater\)\}`/);
  a.doesNotMatch(code(recipeSrc),/'Eau 1' : 'Water 1'|'Eau 2' : 'Water 2'/);
});

test('E: « 1 pizza sur 4 choisie »; the deadline is its own wording, the coverage the status line', () => {
  const pz=(fr,count,picks)=>({fr,pizza:true,count,picks});
  a.deepEqual(menuStatus(pz(true,4,[{name:'Margherita',qty:1}])),['1 pizza sur 4 choisie']);
  a.deepEqual(menuStatus(pz(true,10,[{name:'Margherita',qty:1}])),['1 pizza sur 10 choisie']);
  a.deepEqual(menuStatus(pz(true,4,[{name:'Margherita',qty:2}])),['2 sur 4 pizzas choisies']);
  a.deepEqual(menuStatus(pz(false,4,[{name:'Margherita',qty:1}])),['1 of 4 pizzas chosen']);
  a.deepEqual(shoppingDeadline(['aujourd’hui']),['Aujourd’hui']);
  a.deepEqual(shoppingDeadline(['d’ici lundi soir','d’ici lun. soir','d’ici lun.']),['D’ici lundi soir','D’ici lun. soir','D’ici lun.']);
  a.deepEqual(shoppingDeadline(['Shop by Mon evening','By Mon evening','By Mon']),['Shop by Mon evening','By Mon evening','By Mon']);
  a.deepEqual(shoppingDeadline([]),[]);
  const input={fr:false,pizza:true,count:4,picks:[{name:'Margherita',qty:1}],fillings:true};
  a.equal(shoppingCoverage(input),'Dough for 4 pizzas · Toppings for 1');
  // The accessible name keeps coverage and the full deadline (round 83's words).
  a.deepEqual(shoppingStatus({...input,cues:['Shop today']})[0],'Dough for 4 pizzas · Toppings for 1 · Shop today');
  a.match(page,/\[shoppingCoverage\(\{\.\.\.errandInput,fillings:pizzaPartyEnabled\|\|sandwichEnabled\}\)\]/);
  a.match(page,/`\$\{fr\?'Liste de courses':'Shopping list'\} · \$\{shoppingStatusVariants\[0\]\}`,shoppingDeadline\(shopCues\)/);
  a.match(page,/<FitLine key=\{cue\.join\('\|'\)\} as="span" wrapLast data-errand-cue=""/);
});

test('E: spacing and rows: 16 px above, 48 px rows (47 inside the hairline), 22 px below, no box', () => {
  a.match(css,/\.bh-errands \{ margin:-16px 0 22px; border-bottom:1px solid var\(--border\); \}/);
  a.match(css,/\.bh-errand-row \{[^}]*min-height:48px; padding:4px 0; border:0; border-top:1px solid var\(--border\);[^}]*background:none;/);
  // Round 88 (owner): the ingredients sit in one card; the errands stay outside it (the 8 px stage rule went with the card).
  // Round 114: no card: the ingredients are plain rows under hairlines.
  a.doesNotMatch(css,/\.bh-ingredient-card \{[^}]*border-radius:18px/);
  a.doesNotMatch(css.match(/\.bh-errands \{[^}]*\}/)[0],/background|border-radius/);
  // The empty yeast-notes column no longer adds 20 px above the errands.
  a.match(recipeSrc,/\{yeastInfo && !hasPref && \(yeastInfo\.notRecommended \|\| filteredWarnings\.length > 0 \|\| !!entryNote\) && \(/);
});
