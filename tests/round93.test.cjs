// Round 93 (21 Dec 2026, owner's designs "Two small changes to Bake time" and "Make the ingredients easier to read").
// (1) The bake time's other bakes read "1 other bake scheduled" and open in place; (2) Customize is a quiet cream row
// under Generate; (3) the Recipe's ingredients card: the view chips in its header, two flour lines, the yield and the
// bowl allowance under Total dough. Display only: no number changes.
const {test}=require('node:test'),a=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const resolve=Module._resolveFilename;
Module._resolveFilename=function(r,...x){return resolve.call(this,r.startsWith('@/')?path.join(__dirname,'..',r.slice(2)):r,...x);};
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,resolveJsonModule:true},fileName:f}).outputText,f);
require.extensions['.ts']=compile;require.extensions['.tsx']=compile;
process.env.TZ='UTC';
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const copy=require('../app/utils/setupCopy.ts');
const Y=require('../app/utils/doughYield.ts');
const {flourGuidanceLines,recommendedFlourName}=require('../app/lib/flourGuidance.ts');
const utils=require('../app/utils.ts');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),{NextIntlClientProvider}=require('next-intl');
const Recipe=require('../app/components/RecipeOutput.tsx').default;

test('1: other bakes: "1 other bake scheduled" / « 1 autre fournée prévue », a toggle with aria-expanded, hidden at zero', () => {
  const sp=read('app/components/SchedulePicker.tsx');
  a.match(sp,/`\$\{quiet\.length\} other bake\$\{many \? 's' : ''\} scheduled`/);
  a.match(sp,/`\$\{quiet\.length\} autre\$\{many \? 's' : ''\} fournée\$\{many \? 's' : ''\} prévue\$\{many \? 's' : ''\}`/);
  a.match(sp,/data-other-bakes-toggle className="bh-other-bakes-toggle" aria-expanded=\{otherBakesOpen\} aria-controls=\{otherBakesListId\}/);
  a.match(sp,/<div id=\{otherBakesListId\} hidden=\{!otherBakesOpen\}>/);
  a.match(sp,/if \(!quiet\.length\) return null;/);
  const css=read('app/globals.css');
  a.match(css,/\.bh-other-bakes-toggle \{[^}]*min-height:44px;[^}]*color:var\(--terra\)/);
  a.match(css,/\.bh-other-bakes-toggle\[aria-expanded="true"\] svg \{ transform:rotate\(180deg\); \}/);
});

test('2: Customize my bake: a cream row (title, sub-line, chevron), same handler, never a second primary', () => {
  a.equal(copy.customizeRowTitle(false),'Customize my bake');a.equal(copy.customizeRowTitle(true),'Personnaliser ma recette');
  a.equal(copy.customizeRowSub(false),'Oven, flour, fermentation & more');a.equal(copy.customizeRowSub(true),'Four, farine, fermentation et plus');
  const page=read('app/[locale]/page.tsx');
  a.match(page,/data-customize-link className="bh-customize-row" onClick=\{\(\)=>\{setAwaitingRecipeChoice\(false\);setCustomBakeQuestion\(true\);chooseMode\('custom'\);\}\}>/);
  const css=read('app/globals.css');
  a.match(css,/\.bh-customize-row \{[^}]*min-height:56px; margin-top:2px;[^}]*border-radius:12px; background:var\(--cream\)/);
  a.doesNotMatch(css.match(/\.bh-customize-row \{[^}]*\}/)[0],/var\(--terra\)/,'no brown fill');
});

test('3: the flour line splits a trailing parenthesis into a second line, same words', () => {
  a.deepEqual(flourGuidanceLines(recommendedFlourName('contemporary','en')),['00 or type 0 pizza flour · medium strength','W 250–340 · e.g. Caputo Nuvola']);
  a.deepEqual(flourGuidanceLines(recommendedFlourName('contemporary','fr')),['Farine à pizza 00 ou type 0 · force moyenne','W 250–340 · par ex. Caputo Nuvola']);
  a.deepEqual(flourGuidanceLines('Strong white bread flour'),['Strong white bread flour']);
  a.deepEqual(flourGuidanceLines('White bread flour, French T65 (85%), and rye flour, French T130 (15%)'),['White bread flour, French T65 (85%), and rye flour, French T130 (15%)']);
});

test('3: the yield in the bake\'s own words; never "dough balls" for bread', () => {
  a.equal(Y.doughYieldLine('pizza','neapolitan',4,'260 g',false),'4 dough balls × 260 g');
  a.equal(Y.doughYieldLine('pizza','neapolitan',4,'260 g',true),'4 pâtons de 260 g');
  a.equal(Y.doughYieldLine('pizza','neapolitan',1,'260 g',true),'1 pâton de 260 g');
  a.equal(Y.doughYieldLine('pizza','roman',2,'700 g',false),'2 trays × 700 g');
  a.equal(Y.doughYieldLine('pizza','roman',2,'700 g',true),'2 plaques de 700 g');
  a.equal(Y.doughYieldLine('pizza','pan',1,'900 g',false),'1 pan × 900 g');
  a.equal(Y.doughYieldLine('bread','baguette',3,'300 g',false),'3 baguettes × 300 g');
  a.equal(Y.doughYieldLine('bread','pain_levain',1,'900 g',true),'1 pain de 900 g');
  a.equal(Y.doughYieldLine('bread','focaccia',1,'900 g',false),'1 tray × 900 g');
  a.equal(Y.bowlAllowanceLine('16 g',false),'16 g extra in case dough sticks to the bowl.');
  a.equal(Y.bowlAllowanceLine('16 g',true),'16 g de plus au cas où la pâte colle au bol.');
});

function render(locale,{style='neapolitan',bakeType='pizza',numItems=4,itemWeight=260,wastePct=1.5,mode='simple',pref='none'}={}){
  const schedule=utils.buildSchedule(new Date('2026-09-21T08:00Z'),new Date('2026-09-22T18:00Z'),[],22,60,'hand',style);
  const result=utils.calculateRecipe(style,bakeType==='pizza'?'home_oven_standard':'standard_bread',numItems,itemWeight,22,'normal',schedule,6,'instant',mode,'hand',undefined,undefined,undefined,undefined,pref,null,20,undefined,undefined,undefined,wastePct);
  const html=renderToStaticMarkup(React.createElement(NextIntlClientProvider,{locale,messages:require(`../messages/${locale}.json`),timeZone:'UTC'},
    React.createElement(Recipe,{result,numItems,itemWeight,styleName:style,styleKey:style,mixerType:'hand',kitchenTemp:22,fermEquivHours:20,mode,prefermentType:pref,bakeType,wastePct,view:{pct:false,cups:false},onViewChange:()=>{}}))).replace(/[\u00a0\u202f]/g,' ');
  return {html,result};
}

test('3: Total dough is followed by the yield and the allowance; none at 0; the numbers are the recipe\'s', () => {
  for(const locale of ['en','fr']){
    const {html,result}=render(locale);
    const bowl=Math.round(result.totalDough*1.5/101.5);
    a.ok(result.totalDough>4*260,'the allowance is in the total');
    a.match(html,locale==='fr'?/data-total-yield[^>]*>4 pâtons de 260 g</:/data-total-yield[^>]*>4 dough balls × 260 g</);
    a.match(html,new RegExp(`data-total-bowl[^>]*>${bowl} g ${locale==='fr'?'de plus au cas où la pâte colle au bol\\.':'extra in case dough sticks to the bowl\\.'}<`));
    a.doesNotMatch(html,/for the bowl<|pour le bol</);
    // The view chips: inside the card, no plus signs, aria-pressed.
    const card=html.slice(html.indexOf('data-ingredient-card'));
    a.match(card,/data-view-chip="pct" aria-pressed="false"/);a.match(card,/data-view-chip="cups" aria-pressed="false"/);
    a.doesNotMatch(html,/>\+ /);
    const zero=render(locale,{wastePct:0});
    a.doesNotMatch(zero.html,/data-total-bowl/);a.match(zero.html,/data-total-yield/);
  }
});
