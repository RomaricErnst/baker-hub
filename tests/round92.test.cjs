// Round 92 (21 Dec 2026, owner "follow what makes sense"): a late baker gets one answer. (1) Adjust timing shows the
// updated plan's card alone while it offers a plan: the key-times editor, which judges the plan the card replaces, is
// not rendered beside it. (2) Preparation's overdue preferment, mix or feed carries "Not yet" beside "Different time?",
// which runs the Recipe's own "Not yet · Update plan" for that step; the updated plan's "Back" returns to Preparation
// when Adjust timing was opened there.
const {test}=require('node:test'),a=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const resolve=Module._resolveFilename;
Module._resolveFilename=function(r,...x){return resolve.call(this,r.startsWith('@/')?path.join(__dirname,'..',r.slice(2)):r,...x);};
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,resolveJsonModule:true},fileName:f}).outputText,f);
require.extensions['.ts']=compile;require.extensions['.tsx']=compile;
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const code=s=>s.split('\n').filter(l=>!/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(l)).join('\n');
const page=code(read('app/[locale]/page.tsx')),picker=code(read('app/components/SchedulePicker.tsx')),guide=code(read('app/components/BakeGuide.tsx'));
const {LateDoneChoice}=require('../app/components/BakeGuide.tsx');

const planned=Date.parse('2026-12-20T21:30:00+08:00'),tapped=Date.parse('2026-12-21T01:00:00+08:00');
const render=(fr,onNotYet)=>renderToStaticMarkup(React.createElement(LateDoneChoice,{fr,plannedAt:planned,tappedAt:tapped,onPlanned(){},onAt(){},onNotYet}));
const text=html=>html.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();

test('LateDoneChoice: "Not yet" beside "Different time?" only with a handler; the Done answers unchanged',()=>{
 const en=render(false,()=>{}),fr=render(true,()=>{}),none=render(false,undefined);
 a.match(text(en),/Different time\? · Not yet$/);
 a.match(text(fr),/À une autre heure \? · Pas encore$/);
 a.equal((en.match(/data-late-not-yet/g)||[]).length,1);
 a.doesNotMatch(none,/data-late-not-yet|Not yet/);
 // Only the two words are added: everything else is the same markup.
 a.equal(text(en).replace(/ · Not yet$/,''),text(none));
 a.match(text(en),/^Done at \S+ \(as planned\) Done just now · \S+ Different time\? · Not yet$/);
 // The pair stays on one line (no wrap inside it).
 a.match(en,/white-space:nowrap[^>]*>.*Different time\?.*data-late-not-yet/);
});

test('Adjust timing: the key-times editor is not rendered while the restart card offers a plan',()=>{
 a.match(picker,/\{startComputed && coherentTimes && !chipsAlone && !replanNoPlan && !\(restartCard && restartOptions\.length > 0\) && \(\(\) => \{/);
 // Its stale sentences live only inside that editor.
 const editorStart=picker.indexOf('!(restartCard && restartOptions.length > 0) && (() => {');
 for(const s of ['Fermentation too long','This change would put preparation in the past']){const i=picker.indexOf(s);a.ok(i>editorStart,s);}
});

test('Preparation "Not yet" runs the Recipe\'s handlers; Back returns where Adjust timing was opened',()=>{
 a.match(page,/function notYetFromPreparation\(request[^)]*\) \{\n\s*if\(request\.kind==='feed'\)updateStarterAfterMissedFeed\(undefined,request\.event\);\n\s*else if\(request\.kind==='mix'\)requestRemainingMixPlan\(\);\n\s*else requestFreshPlan\(\);/);
 a.equal((page.match(/onNotYet=\{notYetFromPreparation\}/g)||[]).length,2);
 // The Recipe keeps the same handlers.
 a.match(page,/onNotYet=\{requestFreshPlan\}/);a.match(page,/onNotYet=\{requestRemainingMixPlan\}/);
 a.equal((page.match(/onCancelReplan=\{cancelFreshPlan\}/g)||[]).length,2);
 a.match(page,/function cancelFreshPlan\(\) \{\n\s*setReplanRequested\(false\);\n\s*if\(fillingsReturn\?\.destination==='protocol'&&!fillingsReturn\.forward\)finishFillings\(\);else openDestination\('recipe'\);/);
 // Only an unrecorded step offers it.
 a.match(guide,/onNotYet: actionDone \|\| !onNotYet \? undefined/);
});
