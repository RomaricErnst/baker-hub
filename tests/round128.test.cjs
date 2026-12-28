// Round 128, 28 Dec 2026. CLAUDE.md, "Round 128".
const {test}=require('node:test'),a=require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const Module = require('node:module');
const resolveFile = Module._resolveFilename;
Module._resolveFilename = function (request, ...args) { return resolveFile.call(this, request.endsWith('/auditedPizzaRecipes') ? path.join(__dirname, '../app/lib/auditedPizzaRecipes.ts') : request.startsWith('@/') ? path.join(__dirname, '..', request.slice(2)) : request, ...args); };
require('./load-production.cjs');
const ts=require('typescript');
require.extensions['.tsx'] = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true }, fileName: f }).outputText, f);
require.extensions['.ts']=require.extensions['.tsx'];
test('round 128: toppings follow the pizza’s area, the usual size as before',()=>{
  const T=require('../app/lib/toppingDatabase.ts');
  a.equal(T.toppingSizeFactor(30,'neapolitan'),1);a.equal(T.toppingSizeFactor(35,'newyork'),1);a.equal(T.toppingSizeFactor(undefined,'neapolitan'),1);
  a.equal(T.toppingSizeFactor(28,'newyork'),0.65);a.equal(T.toppingSizeFactor(26,'pizza_romana'),0.75);
  T.setPizzaSizeFactor(0.5);a.equal(T.toppingMultiplier({qtyPerPizza:{unit:'g'}},'neapolitan'),0.5);a.equal(T.toppingMultiplier({qtyPerPizza:{unit:'drizzle'}},'neapolitan'),1);T.setPizzaSizeFactor(1);
});
test('round 128: a sourdough bake with no plan says so, never a length it cannot know; a ready starter keeps its mix',()=>{
  const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8'),page=read('app/[locale]/page.tsx'),picker=read('app/components/SchedulePicker.tsx'),guide=read('app/components/BakeGuide.tsx');
  a.match(picker,/No plan fits \$\{/);
  a.match(page,/const moveMixAt=recordedMixAt\?\?/);
  a.match(page,/feed&&\+feed\.time<=now&&now<=\+startTime\+mixOnTimeMs/);
  a.match(page,/if\(!sure&&recordedMixAt===undefined&&moveMixAt!==undefined\)/);
  a.match(guide,/const noFolds = dryRolledDough\(styleKey, hydration\)/);
  a.match(guide,/mixDoneAt && mixDoneStated \? mixDoneAt \+ schedule\.mixingDurationH/);
});
test('round 128: a dough shaped minutes after the mix reads as shaped, not as a two-hour bulk',()=>{
  const {stripSegments}=require('../app/components/BakeLine.tsx'),t=h=>+new Date(2027,0,17,7,45)+h*3600000;
  const segs=stripSegments({rows:[{keys:['mix'],at:new Date(t(0))},{keys:['divide'],at:new Date(t(0.1))},{keys:['bake'],bake:true,at:new Date(t(2.3))}],spells:[{kind:'room',from:t(0),to:t(2.25)}]},'en');
  a.equal(segs[0].label.replace(/\u00a0/g,' '),'Shaped 2 h 15');a.equal(segs[0].place,'shaped');
});
