const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),ts=require('typescript');
require('./load-production.cjs');
require.extensions['.tsx']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,f);
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
// Round 114: the "Have you mixed?" card is gone (the step asks); the starter feed's question stays.
const Feed=require('../app/components/StarterFeedStatus.tsx').default;
const NOW=Date.parse('2030-04-01T12:00Z'),plannedAt=NOW-3600000;
test('missed starter feed asks one equivalent question without an additional confirmation',()=>{
 for(const fr of [false,true]){
  const html=renderToStaticMarkup(React.createElement(Feed,{fr,plannedAt,onFed(){},onNotYet(){}}));
  assert.match(html,fr?/Avez-vous rafraîchi le levain/:/Have you fed the starter/);
  assert.equal((html.match(fr?/Oui, le/g:/Yes, at/g)||[]).length,1);
  assert.equal((html.match(fr?/Pas encore/g:/Not yet/g)||[]).length,1);
  assert.doesNotMatch(html,/dialog|Are you sure|Êtes-vous sûr/);
 }
});


// Round 21 (P, owner): the separate "Start Dough / Done now" card in Preparation is gone; the step's own Step done and
// "Different time?" (prefilled with the tap's clock) record the mix. Outside Preparation nothing is asked before the time.
// 16 Nov 2026 retention review: at the planned minute the honest answer is "starting now".
