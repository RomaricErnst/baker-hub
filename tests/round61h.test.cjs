// Round 61h (14 Dec 2026, owner option B): three one-time pointers anchored on the real controls replace round 60's
// hint card (CLAUDE.md, Round 61h). Phone spec: tests/mobile/round61h.spec.cjs.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,f);
require.extensions['.tsx']=compile;require.extensions['.ts']=compile;
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const P=require('../app/utils/pointers.ts');
const page=read('app/[locale]/page.tsx'),comp=read('app/components/OnboardingPointers.tsx'),config=read('playwright.mobile.config.cjs');

test('seen store: once per device; round 60 card counts for the bar and the Menu; "all" pre-dismisses',()=>{
  a.deepEqual([...P.readSeenPointers(null,null)],[]);
  a.deepEqual([...P.readSeenPointers(null,'1')].sort(),['bar']); // round 108: the Menu's pointer is gone
  a.deepEqual([...P.readSeenPointers('all',null)],P.POINTER_ORDER);
  a.deepEqual([...P.readSeenPointers('["button","bogus"]',null)],['button']);
  a.deepEqual([...P.readSeenPointers('{not json',null)],[]);
  a.equal(P.writeSeenPointers(new Set(['strip','bar'])),'["bar","strip"]');
  a.equal(P.writeSeenPointers(new Set(P.POINTER_ORDER)),'all');
});

test('queue: one at a time, in order; the Menu after the bar; the button and the strip never together',()=>{
  const none=new Set();
  a.equal(P.nextPointer({bar:true},none),'bar');
  // Round 108: no Menu pointer; one pointer per visit; none over a title or a control.
  a.deepEqual(P.POINTER_ORDER,['bar','button','strip']);
  a.match(comp,/if \(shownThisVisit\.current \|\| POINTER_ORDER\.every/);
  a.match(comp,/const next = clearPlace\(a, node\.current\?\.offsetHeight \|\| 64\);\s+if \(!next\) \{ setPlace\(p => p \? null : p\); return; \}/); // round 114: the other side is tried before it waits
  a.equal(P.nextPointer({button:true,strip:true},none),'button');
  a.equal(P.nextPointer({button:true,strip:true},new Set(['button'])),'strip');
  a.equal(P.nextPointer({strip:true},new Set(['strip'])),null);
  a.match(comp,/if \(cur\) \{/,'a pointer on screen holds the queue');
});

test('placement: below a top control, above a bottom one, inside the screen, arrow on the control',()=>{
  const top=P.placePointer({left:250,top:10,width:60,height:44},320,568,{});
  a.equal(top.side,'below');a.equal(top.top,64);a.ok(top.left>=8&&top.left+top.width<=312);
  a.equal(top.left+top.arrowX,Math.min(280,top.left+top.width-16));
  const bottom=P.placePointer({left:16,top:500,width:288,height:48},320,568,{});
  a.equal(bottom.side,'above');a.equal(bottom.bottom,568-500+10);a.equal(bottom.width,304);a.equal(bottom.left+bottom.arrowX,160);
  const wide=P.placePointer({left:0,top:60,width:390,height:60},390,664,{aimX:70});
  a.equal(wide.width,360);a.equal(wide.left,8);a.equal(wide.arrowX,62);
});

test('texts: the owner strings, EN and FR, no glyphs',()=>{
  a.equal(P.POINTER_TEXT.bar.fr,'Touchez pour naviguer dans votre fournée');
  a.equal(P.POINTER_TEXT.button.fr,'Ce bouton suit votre fournée : il vous mène à l’étape du moment');
  a.equal(P.POINTER_TEXT.strip.en,'Where your dough is now — the dot is now');
  for(const t of Object.values(P.POINTER_TEXT))for(const s of [t.en,t.fr])a.doesNotMatch(s,/[↑↗→↓\u{1F300}-\u{1FAFF}]/u);
});

test('page and component: the card is gone; never a tap or focus taken; waits for sheets and the keyboard',()=>{
  a.doesNotMatch(page,/data-controls-hint|controlsHint/);
  a.match(page,/<OnboardingPointers fr=\{fr\} keyboardOpen=\{keyboardOpen\}/);
  a.match(comp,/pointerEvents: 'none'/);a.match(comp,/pointerEvents: 'auto'/);
  a.doesNotMatch(comp,/\.focus\(/);
  a.match(comp,/\[role="dialog"\], \[role="alertdialog"\], \[aria-modal="true"\]/);
  a.match(comp,/background: 'var\(--char\)', border/);a.match(comp,/color: 'var\(--cream\)'/);a.match(comp,/color: 'var\(--terra-on-dark\)'/);
  // Contrast on #2B2420: cream #F0EBE0 and --terra-on-dark #C88A52 both ≥ 4.5:1.
  const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=0.03928?v/12.92:((v+0.055)/1.055)**2.4);return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2];};
  const ratio=(x,y)=>(Math.max(lum(x),lum(y))+0.05)/(Math.min(lum(x),lum(y))+0.05);
  a.ok(ratio('#F0EBE0','#2B2420')>=4.5);a.ok(ratio('#C88A52','#2B2420')>=4.5);
  a.match(comp,/aria-live="polite"/);a.match(comp,/role="note"/);
  a.match(read('app/globals.css'),/prefers-reduced-motion: no-preference\) \{ \.bh-pointer/);
  a.match(config,/bh_pointers_v1/,'the phone suite starts with the pointers seen');
});
