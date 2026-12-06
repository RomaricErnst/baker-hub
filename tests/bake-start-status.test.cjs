const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),ts=require('typescript');
require('./load-production.cjs');
require.extensions['.tsx']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,f);
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const Status=require('../app/components/BakeStartStatus.tsx').default;
const Feed=require('../app/components/StarterFeedStatus.tsx').default;
const NOW=Date.parse('2030-04-01T12:00Z'),plannedAt=NOW-3600000;
function render(overrides={}){
 const props={fr:false,method:'none',plannedAt,now:NOW,preparing:false,onMade(){},onNotYet(){},onRecipe(){},onNext(){},onUndo(){},...overrides};
 return renderToStaticMarkup(React.createElement(Status,props));
}
test('overdue preparation asks one question in both languages; within 15 minutes one yes, later the two answers (round 26)',()=>{
 for(const fr of [false,true])for(const method of ['none','poolish','biga'])for(const preparing of [false,true]){
  // Within the plan's 15 minutes: in Preparation the step says it (Step done); elsewhere one "Yes, at …".
  const onTime=render({fr,method,preparing,plannedAt:NOW-10*60000});
  if(preparing)assert.equal(onTime,'');
  else assert.match(onTime,fr?/Je commence →/:/Start now →/);
  // 30 minutes late, outside Preparation: one "Yes, at …" no more (the two answers, below).
  if(!preparing)assert.doesNotMatch(render({fr,method,preparing,plannedAt:NOW-60*60000}),fr?/Oui, à/:/Yes, at/);
  // Round 47 (6a, owner): in Preparation the late question is on the step itself, never a card above the list.
  if(preparing){assert.equal(render({fr,method,preparing}),'');continue;}
  // An hour late (round 26, owner B1.2/B1.3): two plain answers, no primary.
  const html=render({fr,method,preparing});
  assert.match(html,fr?/Fait à 11h00 \(comme prévu\)/:/Done at 11:00am \(as planned\)/);
  // Round 28 (H1): for the dough, "just now" is the end of the mix.
  if(method==='none')assert.match(html,fr?/Pétrissage terminé à l’instant · 12h00/:/Finished mixing just now · 12:00pm/);
  else assert.match(html,fr?/Fait à l’instant · 12h00/:/Done just now · 12:00pm/);
  assert.doesNotMatch(html,fr?/Oui, à/:/Yes, at/);
  assert.doesNotMatch(html,/font-weight:600/,'no primary between the two answers');
  assert.equal((html.match(fr?/Pas encore/g:/Not yet/g)||[]).length,1);
  assert.match(html,fr?/À une autre heure \?/:/Different time\?/);
  // The oven's time: Preparation's question has done its job.
  if(preparing)assert.equal(render({fr,method,preparing,ovenDue:true}),'');
 }
});
test('future preparation does not interrupt recipe viewing; a recorded fact does not ask again',()=>{
 assert.equal(render({plannedAt:NOW+3600000}), '');
 const execution={method:'none',actualAt:plannedAt,recordedAt:NOW,inFridge:false,prefHours:0,recipe:{flour:1000,water:620,salt:25,totalDough:1645}};
 for(const preparing of [false,true]){
  const html=render({execution,preparing});
  // In Preparation the recorded fact is said on its step (Completed · time, Change time): no strip.
  if(preparing){assert.equal(html,'');continue;}
  assert.doesNotMatch(html,/Have you mixed|Not yet|Yes, at/);
  // A tap states no time; a time the baker gave is shown with Change time (18 Nov 2026 retention round 4).
  assert.match(html,/<strong>Dough started<\/strong>/); // round 23
  assert.match(html,/Different time\?/);
  assert.match(html,/Undo completion/);
  const stated=render({execution:{...execution,stated:true},preparing});
  assert.match(stated,/Dough started · /);assert.match(stated,/Change time/);
  if(preparing)assert.doesNotMatch(html,/Go to preparation|Next step/,'already in preparation: no self-navigation action');
 }
});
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
test('planned mixing: no card before its time, in Preparation or outside it',()=>{
 for(const fr of [false,true])for(const preparing of [false,true]){
  assert.equal(render({fr,method:'none',plannedAt:NOW+30*60000,preparing}), '');
  assert.equal(render({fr,method:'none',plannedAt:NOW+5*60000,preparing}), '');
 }
});
// 16 Nov 2026 retention review: at the planned minute the honest answer is "starting now".
test('the first 45 minutes after the planned start offer a start, not the did-you question',()=>{
 for(const fr of [false,true]){
  const html=render({fr,plannedAt:NOW-10*60000});
  assert.match(html,fr?/C’est l’heure de pétrir/:/Time to mix the dough/);
  assert.match(html,fr?/Je commence →/:/Start now →/);
  assert.doesNotMatch(html,/Not yet|Pas encore|Have you mixed|Avez-vous pétri/);
  assert.equal(render({fr,plannedAt:NOW-10*60000,preparing:true}),'','in Preparation the step marked Now takes over');
  assert.match(render({fr,plannedAt:NOW-46*60000}),fr?/Avez-vous pétri/:/Have you mixed/);
 }
});

test('another day reads "Fait le …"; a question the clock has moved past goes (18 Nov 2026 retention round 3)',()=>{
 const html=render({fr:true,plannedAt:NOW-26*3600000});
 assert.match(html,/Fait le .* \(comme prévu\)/);
 assert.equal(render({superseded:true}),'','an unanswered question never stays once a later step is Now');
});
