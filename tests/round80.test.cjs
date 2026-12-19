// Round 80 (19 Dec 2026, owner-approved "one-view screens use the height they have"): Home's photo strips take the height
// the screen has left. The sizing function: today's size at small heights, the cap on very tall ones, an equal split,
// measured from the space actually left; re-measured only on a width change or a height change over 100 px.
const {test}=require('node:test'),a=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},fileName:f}).outputText,f);
require.extensions['.ts']=compile;require.extensions['.tsx']=compile;
const F=require('../app/utils/fillHeight.ts');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const code=s=>s.split('\n').filter(l=>!/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');

// Home with no bake at 393 wide, measured in Chromium: block top 72, 48 px kept below, 416 px of content of which two
// 88 px strips (title, promise line, card names and lines).
const home=(viewportH,extra={})=>({viewportH,blockTop:72,bottomMargin:48,contentH:416,current:88,count:2,min:F.HOME_STRIP_MIN,cap:F.HOME_STRIP_CAP,...extra});

test('small screens keep today\'s size (the minimum)',()=>{
 // 320 × 568 as measured: the title wraps, the cards end at 539 px, 48 px kept below: no room left.
 a.equal(F.fillPictureHeight(home(568,{contentH:467})),88);
 a.equal(F.fillPictureHeight(home(480)),88); // never smaller
 // With a Resume card above (block top 190) and the compact 68 px strips.
 a.equal(F.fillPictureHeight(home(568,{blockTop:190,min:F.HOME_STRIP_MIN_COMPACT,current:68,contentH:349})),68);
});
test('very tall screens stop at the cap',()=>{
 a.equal(F.fillPictureHeight(home(852)),200);
 a.equal(F.fillPictureHeight(home(1400)),200);
 a.equal(F.HOME_STRIP_CAP,200);
});
test('the spare height is split equally and measured, not estimated',()=>{
 // 664 − 72 − 48 − (416 − 176) = 304 → 152 each.
 a.equal(F.fillPictureHeight(home(664)),152);
 // The same answer whatever height the strips have when measured (the content grows with them).
 a.equal(F.fillPictureHeight(home(664,{current:152,contentH:416-176+304})),152);
 // Three areas share it three ways.
 a.equal(F.fillPictureHeight({...home(664),count:3,contentH:240+264}),Math.floor((664-72-48-240)/3));
 // A taller block above (a Resume card, bake rows) leaves less.
 a.ok(F.fillPictureHeight(home(664,{blockTop:190}))<F.fillPictureHeight(home(664)));
 a.equal(F.fillPictureHeight(home(Number.NaN)),88);
});
test('a toolbar collapsing never resizes; rotation and standalone do',()=>{
 a.equal(F.shouldRefit(null,{w:393,h:852}),true);
 a.equal(F.shouldRefit({w:393,h:852},{w:393,h:790}),false); // Safari's bars, under 100 px
 a.equal(F.shouldRefit({w:393,h:752},{w:393,h:852}),false); // exactly 100 px: still a toolbar
 a.equal(F.shouldRefit({w:393,h:664},{w:393,h:852}),true); // entering standalone
 a.equal(F.shouldRefit({w:393,h:852},{w:852,h:393}),true); // rotation
 a.equal(F.FILL_MAX_WIDTH,699);
});
test('Home wires it: one variable, today\'s sizes as fallbacks, no centring once filled, desktop unchanged',()=>{
 const css=read('app/globals.css'),oc=code(read('app/components/OpeningChoices.tsx')),page=read('app/[locale]/page.tsx');
 a.match(css,/\.bh-opening-foods \{[^}]*height:var\(--bh-strip-h,88px\)/);
 a.match(css,/\.bh-opening-foods\.is-compact \{ height:var\(--bh-strip-h,68px\); \}/);
 a.match(css,/@media\(min-width:700px\)[^\n]*\.bh-opening-foods \{ height:173px; \}/);
 a.match(css,/\.bh-home-fill\[data-filled\] \.bh-home-fill-content \{ justify-content:flex-start; \}/);
 a.match(oc,/fillPictureHeight\(/);a.match(oc,/shouldRefit\(/);a.match(oc,/visualViewport/);
 a.match(oc,/data-early-family=\{choice\.type\}/); // the early-tap script's hook
 a.match(page,/data-home-fill className="bh-home-fill"/);
 a.doesNotMatch(page,/minHeight: 'calc\(100dvh - 260px\)'/);
});
