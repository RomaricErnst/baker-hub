// Round 114 (26 Dec 2026, CLAUDE.md "The design since round 114"): the owner's approved v4 design. Phone side:
// tests/mobile/round114.spec.cjs.
const {test}=require('node:test'),a=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,f);
require.extensions['.ts']=compile;require.extensions['.tsx']=compile;
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');

test('photos: an exact match or none',()=>{
 const P=require('../app/utils/stepPhotos.ts');
 const facts=(styleKey,more={})=>({styleKey,mixer:'hand',oven:'home_oven_standard',items:4,...more});
 a.match(P.stepPhoto('mix',facts('neapolitan')),/start-dough/);
 for(const mixer of ['stand','spiral','no_knead'])a.doesNotMatch(P.stepPhoto('mix',facts('neapolitan',{mixer}))??'',/start-dough/,mixer); // a machine shows the machine
 a.ok(P.stepPhoto('cool',facts('pain_campagne',{items:1})));for(const s of ['baguette','focaccia','pain_mie'])a.equal(P.stepPhoto('cool',facts(s)),null,s);
 a.ok(P.toppingPhoto('neapolitan','margherita'));for(const s of ['newyork','pan','roman','pizza_romana'])a.equal(P.toppingPhoto(s,'margherita'),null,s);a.equal(P.toppingPhoto('neapolitan','4_formaggi'),null);
 a.ok(P.servingPhoto('neapolitan',['margherita']));a.equal(P.servingPhoto('neapolitan',['margherita','diavola']),null);a.equal(P.servingPhoto('neapolitan',[]),null);
 // Every picture named is in the app.
 for(const m of read('app/utils/stepPhotos.ts').matchAll(/(\/[\w-]+\/|\$\{S\})([\w-]+-v1)\.webp/g))a.ok(fs.existsSync(path.join(__dirname,'../public',m[1]==='${S}'?'step-photos':m[1],m[2]+'.webp')),m[2]);
});

test('more pizzas than the dough already mixed: one sentence, nothing dropped',()=>{
 const {extraDoughLine:x}=require('../app/utils/extraDough.ts');
 a.equal(x(5,4,false),'Dough for 4: the 5th needs another dough, or smaller balls.');a.equal(x(5,4,true),'Pâte pour 4\u00a0: la 5e demande une autre pâte, ou des pâtons plus petits.');
 a.equal(x(6,4,false),'Dough for 4: the 5th and 6th need another dough, or smaller balls.');a.equal(x(2,1,false),'Dough for 1: the 2nd needs another dough, or smaller balls.');a.equal(x(12,11,false),'Dough for 11: the 12th needs another dough, or smaller balls.');
 a.equal(x(8,4,true),'Pâte pour 4\u00a0: 4 pizzas demandent une autre pâte, ou des pâtons plus petits.');a.equal(x(4,4,false),null);a.equal(x(3,4,false),null);
});

test('a bread list line keeps its tick while it needs no more than when it was ticked',()=>{
 const S=require('../app/lib/sandwich.ts');
 let t=S.setShopTick({},'dough:flour',500,true);
 a.equal(S.shopTicked(t,'dough:flour',500),true);a.equal(S.shopTicked(t,'dough:flour',400),true);a.equal(S.shopTicked(t,'dough:flour',501),false);
 a.equal(S.shopTicked(t,'dough:flour_rye',10),false,'another line');
 t=S.setShopTick(t,'dough:flour',700,true);a.deepEqual(t,{'dough:flour:700':true});a.deepEqual(S.setShopTick(t,'dough:flour',700,false),{});
});

test('the ring follows the plan\'s own moments, and is not drawn without them',()=>{
 const {ringPhases}=require('../app/utils/bakeRing.ts'),H=3600000;
 const acts=[['mix',0],['fold-1',1],['cold-in-2',2],['cold-out-2',8],['preheat',9],['bake',10]].map(([id,h])=>({id,at:h*H}));
 a.deepEqual(ringPhases({computedRecipe:{handsOn:acts}}),[{cold:false,from:0,to:.2},{cold:true,from:.2,to:.8},{cold:false,from:.8,to:1}]);
 a.deepEqual(ringPhases({computedRecipe:{handsOn:acts.filter(x=>!/cold/.test(x.id))}}),[{cold:false,from:0,to:1}]);
 a.deepEqual(ringPhases({computedRecipe:null}),[]);a.deepEqual(ringPhases(null),[]);a.deepEqual(ringPhases({computedRecipe:{handsOn:[{id:'mix',at:0}]}}),[]);
});

test('Home\'s rows reach the end of tomorrow',()=>{
 const J=require('../app/lib/localJournal.ts'),now=new Date(2026,11,24,17,30);
 a.equal(J.homeSoonUntil(+now),+new Date(2026,11,26)-1);
});

test('no glyph arrows, ticks or pencils on the screens this round drew',()=>{
 for(const f of ['app/components/ToppingSelector.tsx','app/components/BakeGuide.tsx','app/components/MyBakes.tsx','app/components/BakeNavigator.tsx','app/components/FlourPicker.tsx','app/[locale]/page.tsx']){
  const code=read(f).split('\n').filter(l=>!/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(l)).join('\n').replace(/\/\/ .*$/gm,'').replace(/\/\*[\s\S]*?\*\//g,'');
  a.doesNotMatch(code.replace(/\? '✓' : ''/,''),/[▾▴▸✎✓]/,f); // the shared-as-text list keeps its ✓
 }
});

test('the one motion stands down under reduced motion',()=>{
 const m=read('app/utils/calmMotion.ts');a.match(m,/prefers-reduced-motion: reduce/);
 // Nothing moves on a path that opens or restores a bake: Home's card opens it in the tap itself.
 a.doesNotMatch(m+read('app/[locale]/page.tsx')+read('app/globals.css'),/startViewTransition|view-transition|movePhotoInto/);
 a.match(read('app/[locale]/page.tsx'),/data-home-primary[\s\S]{0,700}?onClick=\{\(\) => openHomeBake\(p\)\}/);
 a.match(read('app/globals.css'),/@media \(prefers-reduced-motion: no-preference\) \{\n  \.bh-just-ticked/);
});

test('the stylesheet has no selector joined by accident (a clash sheet lost its brown button to one)', () => {
  const css = read('app/globals.css');
  a.doesNotMatch(css, /large-text html/);
  a.doesNotMatch(css, /large-text\s*\/\*/);
  a.match(css, /\n\.bh-decision-sheet \[data-simple-decision\] \.bh-plan-option:first-of-type \{ background: var\(--terra\)/);
});

test('early ticks wait for what comes first; the menu is ticked once complete; the % sits under the weight on a small phone', () => {
  const guide = read('app/components/BakeGuide.tsx'), nav = read('app/components/BakeNavigator.tsx'), page = read('app/[locale]/page.tsx'), css = read('app/globals.css');
  a.match(guide, /every\(k => pageDone\(k\) \|\| k !== duePage && dueNowAt\(pageAt\(k\)\)\)/);
  a.match(nav, /done:recipeMeal\.complete\?\?recipeMeal\.selected/);
  a.match(page, /complete:bakeType==='pizza'\?pizzaTallyN>=numItems:hasFillings/);
  a.match(css, /@media \(max-width:360px\) \{[^@]*\[data-with-pct\] \{ grid-template-columns:92px minmax\(0,1fr\) !important; \}/);
});
