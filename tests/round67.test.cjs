// Round 67 (16 Dec 2026): the outside mobile review (BakerHub-Mobile-Handoff, items 02–14), owner-approved items.
const {test}=require('node:test'),a=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,f);
require.extensions['.tsx']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
process.env.TZ='UTC';
const K=require('../app/utils/planKeySteps.ts');
const U=require('../app/utils/units.ts');
const H=require('../app/utils/bakeHeadline.ts');
const G=require('../app/utils/guideTitles.ts');
const P=require('../app/utils/panPizza.ts');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const num=s=>Number(s.replace(/[\u202f,]/g,'').replace(/[^\d.]/g,''));

test('02: a Key times short label keeps every action, in verbs', () => {
  const fr=K.keyRowLabelVariants(['cold-out','divide'],['Sortir la pâte du réfrigérateur','Façonner le pain'],true);
  a.deepEqual(fr.slice(1),['Sortir du frigo · façonner','Sortir et façonner']);
  a.ok(!fr.includes('Sortie du frigo')&&!fr.includes('Sortir du frigo'),'never the take-out alone');
  const en=K.keyRowLabelVariants(['cold-out-2','divide'],['Take the shaped loaf out of the fridge','Shape the loaf'],false);
  a.equal(en[1],'Out of the fridge · shape');a.equal(en[en.length-1],'Out & shape');
  a.deepEqual(K.keyRowLabelVariants(['divide'],['Divide and press into the pans'],false),['Divide and press into the pans','Divide & pan']);
  a.deepEqual(K.keyRowLabelVariants(['divide'],['Diviser et presser dans les moules'],true),['Diviser et presser dans les moules','Diviser et étaler']);
  a.equal(K.keyRowLabelVariants(['cold-out','divide'],['Take the dough out of the fridge','Divide and press into the pans'],false).at(-1),'Out, divide & pan');
  a.equal(K.keyRowLabelVariants(['cold-in'],['Mettre la pâte au réfrigérateur'],true)[1],'Mettre au frais');
  a.equal(K.keyRowLabelVariants(['starter-fridge_out-1'],['Sortir le levain du réfrigérateur'],true)[1],'Sortir le levain');
  // Every variant of a two-step row names two things.
  for(const v of K.keyRowLabelVariants(['cold-out','divide'],['Sortir la pâte du réfrigérateur','Diviser et façonner'],true))a.match(v,/façonn|Façonn/);
});

test('03: a card ends where the next one starts (times as shown, on the quarter hour)', () => {
  const g=read('app/components/BakeGuide.tsx');
  a.match(g,/const gapH = \(Math\.round\(next \/ 900000\) - Math\.round\(\+time \/ 900000\)\) \/ 4;/);
});

test('12: two water parts add up to the total as shown, in grams and in ounces', () => {
  for(const units of ['metric','imperial'])for(const total of [490,621,621.4,850,1000.6])for(const part of [7.1*28.35+1,35,50,54.6,201]){
    if(part>=total)continue;
    const [p,r]=U.displayWeightSplit(total,part,units,'en');
    const t=U.displayWeight(total,units,'en');
    a.ok(Math.abs(num(p)+num(r)-num(t))<1e-9,`${p} + ${r} = ${t}`);
  }
  a.deepEqual(U.displayWeightSplit(21.9*28.3495-1,7.1*28.3495+1,'imperial','en'),['7.1 oz','14.8 oz']);
  a.deepEqual(U.displayWeightSplit(621,50,'metric','fr'),['50 g','571 g']);
  a.deepEqual(U.displayWeightSplit(621,0,'metric','en'),['0 g','621 g']);
  const WP=require('../app/components/WaterPreparation.tsx');
  const s=WP.waterSteps({waterGrams:621,targetTemp:16,kitchenTemp:24,fridgeTemp:6,source:'room',locale:'en',units:'imperial'});
  // Round 85: the ice step reads "… with 1.7 oz ice. Let it melt."
  const m=/Mix ([\d.]+) oz (?:water at \d+°F with|from the fridge \+) ([\d.]+) oz/.exec(s.step);a.ok(m,s.step);
  a.equal(Math.round((+m[1]+ +m[2])*10)/10,num(U.displayWeight(621,'imperial','en')));
  const ro=read('app/components/RecipeOutput.tsx');
  a.match(ro,/const waterParts = \(mixingG: number\) => displayWeightSplit\(mixingG, reserve, u, locale\);/);
  // Round 85 (owner A): one Water row with the total; the parts are step 2's words (`reserveWords(start, kept)`).
  a.match(ro,/sub=\{waterSub\(row\.grams, stagedPref \? finalDoughWaterSubNode : waterSubNode, undefined, row\.grams, true\)\} wideSub/);
  a.match(ro,/const \[kept, start\] = mixingG !== undefined \? waterParts\(mixingG\) : \['', ''\];/);
});

test('11: the tray weight link is short and a 44 px target', () => {
  a.equal(P.trayWords('roman',false).ownWeight,'Set weight');a.equal(P.trayWords('pan',true).ownWeight,'Ajuster');
  a.match(read('app/components/PrototypeQuantityPicker.tsx'),/data-tray-own-weight onClick=\{\(\) => setOwnWeightOpen\(true\)\} style=\{\{ \.\.\.quietLink, minWidth: 44 \}\}/);
});

test('04: weights 18 px bold tabular, names 16 px, % 14 px; the total aligned', () => {
  const ro=read('app/components/RecipeOutput.tsx');
  a.match(ro,/fontSize: range \? '\.82rem' : compact \? '15px' : '18px', lineHeight: 1\.2,/);
  a.match(ro,/fontSize: compact \? '14px' : '16px', lineHeight: compact \? undefined : 1\.4,/);
  a.match(ro,/fontSize: '18px', lineHeight: 1\.2, fontWeight: 700, color: 'var\(--gold-text\)'/);
  a.match(ro,/<span data-pct style=\{\{ fontSize: compact \? 13 : 14,/);
});

test('13: a home row names the bake and its quantity; generated step names translate', () => {
  a.equal(H.bakeCount('pizza','roman',2,false),'2 trays');a.equal(H.bakeCount('pizza','roman',2,true),'2 plaques');
  a.equal(H.bakeCount('pizza','pan',1,true),'1 moule');a.equal(H.bakeCount('pizza','neapolitan',4,false),'4 pizzas');
  a.equal(H.bakeCount('bread','baguette',2,true),'2 baguettes');
  a.equal(G.translateGuideTitle('Mix and knead','fr'),'Frasage et pétrissage');
  const page=read('app/[locale]/page.tsx');
  // Round 69 (0, owner): twin rows keep the quantity too.
  a.match(page,/const count = jarEntries\.length > 1 \? '' : bakeCount\(row\.entry\.bakeType, row\.entry\.styleKey, row\.entry\.numItems, fr\);/);
  // Round 77 (B): a missed step the plan depends on is asked about first.
  a.match(page,/const next = row\.rate \? \(fr \? 'Noter' : 'Rate'\) : row\.ask \? missedStepQuestion\(row\.ask, fr\) : row\.label \? barStepTitle\(row\.label\) : '';/);
});

test('05/06/07/08/09/10: layout and vocabulary', () => {
  const page=read('app/[locale]/page.tsx'),oc=read('app/components/OpeningChoices.tsx'),sp=read('app/components/StylePicker.tsx'),g=read('app/components/BakeGuide.tsx'),ts2=read('app/components/ToppingSelector.tsx'),css=read('app/globals.css');
  // 05: name above the photos, short copy, shallower crop; the promise gives way with a saved bake; FR no-break space.
  a.match(oc,/'Round, tray or pan\.'/);a.match(oc,/'Loaves, sandwiches & wraps\.'/);a.match(oc,/'Ronde, en plaque ou en moule\.'/);a.match(oc,/'Pains, sandwichs et wraps\.'/);
  a.match(css,/\.bh-opening-foods \{ display:grid; width:100%; height:var\(--bh-strip-h,88px\);/); // round 80: 88 px is the minimum, grown into spare height
  a.match(page,/\{!homeHasBake && <p data-home-promise/);a.match(page,/'Que souhaitez-vous préparer\\u00a0\?'/);
  // 06: the start bold 16 px, metadata 14 px, title 24 px on the bake-time step.
  a.match(page,/data-hands-on-start style=\{\{display:'block',fontSize:16,fontWeight:700/);
  a.match(page,/style=\{step\.group === 'plan' \? \{ fontSize: 24 \} : undefined\}/);
  // 07: a bread card is a square thumbnail beside its words; the tick on the photo.
  a.match(css,/\.dough-style-card\.bh-bread-style-card \{ grid-template-columns:88px minmax\(0,1fr\);/);a.match(sp,/data-style-tick aria-hidden="true" className="bh-bread-tick"/);
  // 08: one tinted next action, from `mark` (state), never a passive step.
  a.match(g,/const nextAction = overview && !!mark && !done && !passive;/);a.match(g,/background: nextAction \? 'var\(--cream\)' : 'transparent'/);
  // 09: a chevron opens in place (no ▾ glyph on the folds), the shop link navigates with an arrow; CLAUDE.md says it.
  a.match(read('app/globals.css'),/\.bh-go::after \{ content:"\\2192" \/ "";/);
  a.match(page,/data-key-folds className="bh-fold-chevron"/);a.match(read('app/globals.css'),/\.bh-fold-chevron::after \{ content:"";/);
  a.match(read('CLAUDE.md'),/Interaction vocabulary \(round 67\)/);
  // 10: the active filters, count and Clear in one row; a filter leaves only by its own tap.
  a.match(ts2,/data-active-more aria-expanded=\{showAllActive\}/);a.match(ts2,/\{l === 'fr' \? 'Effacer' : 'Clear'\}/);
  a.doesNotMatch(ts2,/label: d,\n/);
});
