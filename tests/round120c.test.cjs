// Round 120 part C, 28 Dec 2026: three faults found by the bakers of round 119. CLAUDE.md, "Round 120, part C".
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
require('./load-production.cjs');
const ts=require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true }, fileName: filename }).outputText, filename);
const Module=require('node:module'),resolve=Module._resolveFilename;
Module._resolveFilename=function(request,...args){return resolve.call(this,request.startsWith('@/')?path.join(__dirname,'..',request.slice(2)):request,...args);};
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const D=require('../app/utils/durationEvidence.ts');
const page=read('app/[locale]/page.tsx'),guide=read('app/components/BakeGuide.tsx');

test('C1: a recipe just made is never "changed" until the baker touches the page',()=>{
  a.match(page,/generatedRecipeInputKey\.current = recipeInputKey;\n    justMade\.current = true;/);
  a.match(page,/if \(changed && recipeGenerated && \(justMade\.current \|\|/);
  for(const e of ['pointerdown','keydown'])a.ok(page.includes(`window.addEventListener('${e}', touched, true)`),e);
});

test('C2: the button after the flour and water is the starter and salt; its page leaves out what is done',()=>{
  a.ok(guide.indexOf("'data-step-mix-add'")<guide.indexOf("'data-step-next': String(nextPage)"));
  a.match(guide,/\(kneadingNow \? \[\] : addingNow \? mixSequence\.slice\(mixAddFrom \+ \(preMixAutolyse > 0 \? 0 : 1\)\) : mixSequence\)/);
  a.match(guide,/Math\.max\(Date\.now\(\), mixAdd\.at\)/,'a tap before its time is that step at the plan\'s time');
});

test('C3: a flour that shortens the plan never "holds" it; the hours are the updated plan\'s',()=>{
  const ev=kind=>({own:null,upTo:false,total:null,w:260,wStated:false,ladder:[12,36],kind,green:kind==='published',group:'estimated'}),ask={coldH:21.25};
  const text=(kind,after,l='en')=>D.durationBadge(ev(kind),ask,l,after).text;
  a.equal(text('estimated',null),'Estimated to hold this plan · fridge 21\u00a0h\u00a015');
  a.equal(text('estimated',21.25),'Estimated to hold this plan · fridge 21\u00a0h\u00a015');
  a.equal(text('estimated',24),'Estimated to hold this plan · fridge 21\u00a0h\u00a015','a longer plan is still held');
  a.equal(text('estimated',19),'Would shorten your plan · fridge 19\u00a0h, not 21\u00a0h\u00a015');
  a.equal(text('estimated',19,'fr'),'Raccourcirait votre planning · frigo 19\u00a0h au lieu de 21\u00a0h\u00a015');
  a.equal(text('estimated',0),'Would shorten your plan · no fridge');
  a.equal(D.durationBadge({...ev('published'),own:[10,24]},ask,'en',19).green,false,'never green for a plan about to change');
  a.equal(text('estimated-short',19),'Estimated to hold less than your plan');
  // One planner: the card asks the function the picker applies, at the flour's own tolerance.
  a.match(page,/automaticAnchor\(blocks, eatTime, strength\)/);a.match(page,/flourStrength: strength, tang/);
});
