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
