// Round 80 (19 Dec 2026, owner-approved "one-view screens use the height they have"): Home's photo strips take the height
// the screen has left. The sizing function: today's size at small heights, the cap on very tall ones, an equal split,
// measured from the space actually left; re-measured only on a width change or a height change over 100 px.
const {test}=require('node:test'),a=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},fileName:f}).outputText,f);
require.extensions['.ts']=compile;require.extensions['.tsx']=compile;
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const code=s=>s.split('\n').filter(l=>!/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');

// Round 114: the two families are two pictures side by side at a fixed shape, so nothing is measured or grown any more.
test('Home: two pictures side by side, a fixed shape, no measuring',()=>{
 const oc=code(read('app/components/OpeningChoices.tsx'));
 a.doesNotMatch(oc,/fillPictureHeight|shouldRefit|visualViewport/);
 a.match(oc,/data-early-family=\{choice\.type\}/); // the early-tap script's hook
});
