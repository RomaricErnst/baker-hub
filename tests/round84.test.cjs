// Round 84 (20 Dec 2026, owner decision "Approve the cuts. Recheck the numbers."): shorter step tips, readiness signs in the
// instructions, no "Why" chip. Editorial principle: instructions say what to do, readiness signs when to proceed, tips how
// to succeed, Ask handles exceptions. Display only: no engine file changes.
const {test}=require('node:test'),a=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const resolve=Module._resolveFilename;
Module._resolveFilename=function(r,...x){return resolve.call(this,r.startsWith('@/')?path.join(__dirname,'..',r.slice(2)):r,...x);};
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,resolveJsonModule:true},fileName:f}).outputText,f);
require.extensions['.ts']=compile;require.extensions['.tsx']=compile;
const {pieceTolerance,pieceWeightAnswer}=require('../app/utils/pieceTolerance.ts');
const {GUIDE_FAQ}=require('../app/lib/guideFaq.ts');
const {WOOD_OVEN_FAQ,WOOD_FIRE_GUIDE,WOOD_FIRE_SOURCES}=require('../app/lib/woodOvenFaq.ts');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const guide=read('app/components/BakeGuide.tsx'),en=JSON.parse(read('messages/en.json')),fr=JSON.parse(read('messages/fr.json'));
const code=s=>s.split('\n').filter(l=>!/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(l)).join('\n');
const notes=o=>{const out=[];const walk=v=>{if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object'){if(typeof v.note==='string')out.push(v.note);Object.values(v).forEach(walk);}};walk(o);return out;};

test('D1: no Why chip; its matcher is gone and its non-reasons with it', () => {
  a.ok(!fs.existsSync(path.join(__dirname,'..','app/utils/stepWhy.ts')));
  a.doesNotMatch(code(guide),/splitStepWhy|splitLineWhy|'Pourquoi'|data-step-panel="why"|data-step-why/);
  for (const [m,gone] of [[en,['as hot as it goes','as hot as your oven allows','final proof begins now','a clear tub shows the rise','follow this cold-fermentation schedule','eyeballing leads to uneven baking','hesitation causes sticking']],[fr,['aussi chaud que votre four le permet','l’apprêt commence maintenant','un récipient transparent montre la pousse','sans balance les pâtons seront inégaux']]])
    for (const g of gone) a.ok(!notes(m.bakeGuide).some(n=>n.includes(g)),g);
  // A reason that stays is a clause of its own line.
  a.ok(notes(en.bakeGuide).includes('where the temperature is steadiest'));
  a.ok(notes(fr.bakeGuide).includes('là où la température est la plus stable'));
  a.doesNotMatch(read('app/utils/breadProfiles.ts'),/Follow the dough, not only the clock|Observez la pâte, pas seulement l’heure/);
});

test('D2: the weight tolerance follows the piece weight', () => {
  a.deepEqual(pieceTolerance(260),{lo:250,hi:270});
  a.deepEqual(pieceTolerance(320),{lo:305,hi:335});
  a.deepEqual(pieceTolerance(600),{lo:575,hi:625});
  a.deepEqual(pieceTolerance(80),{lo:75,hi:85});
  const fmt=g=>`${g} g`;
  const ans=pieceWeightAnswer(GUIDE_FAQ.divide[1].q,260,true,true,fmt);
  a.match(ans.a.en,/^For 260 g balls, aim for roughly 250–270 g\./);
  a.match(ans.a.fr,/^Pour des pâtons de 260 g, visez environ 250 à 270\u00a0g\./);
  a.match(pieceWeightAnswer(GUIDE_FAQ.divide[1].q,600,false,true,fmt).a.en,/^For 600 g pieces, aim for roughly 575–625 g\./);
  a.doesNotMatch(JSON.stringify(GUIDE_FAQ),/nobody will notice|personne ne verra|±5 g is invisible/);
});

test('D3: one end-of-rise cue, no universal percentage, no diagnosis from the rise alone', () => {
  a.match(guide,/'Look for a visible rise, bubbles at the sides and gently rounded edges\. The dough should wobble slightly when you move the bowl\.'/);
  a.match(guide,/'La pâte a pris du volume\. Des bulles apparaissent sur les côtés, les bords sont légèrement bombés et la pâte tremble un peu quand on bouge le bol\.'/);
  a.doesNotMatch(code(guide),/Risen by about half|environ 50 %/);
  // Both the plan row's cue and the page's "Before shaping" read the same sentence.
  a.equal((guide.match(/bulkEndSign/g)||[]).length,3);
  a.doesNotMatch(code(guide),/bulk\.pitfallsBase/);
  a.doesNotMatch(JSON.stringify(GUIDE_FAQ.bulk),/describes|%/);
  a.doesNotMatch(JSON.stringify(GUIDE_FAQ.starter),/1–2h|1 ou 2 heures|deux heures/);
  a.equal(GUIDE_FAQ.starter.length,4); // round 106: the slow-after-the-fridge answer (King Arthur: one or two feedings; doubles in 6 to 8 hours)
});

test('D4: no hands tip that contradicts the fold instruction (wet hand) for oiled doughs', () => {
  a.doesNotMatch(code(guide),/use lightly oiled hands for stretch & folds/);
  a.doesNotMatch(code(guide),/huilez légèrement vos mains pour les rabats/);
});

test('D5: the poolish shows one sign at mixing and its collapse answer; photo captions off for preferments', () => {
  a.match(guide,/Before adding the poolish:/);
  a.match(guide,/small bubbles across its surface/);
  a.match(guide,/faqOverride=\{isPoolish \? \[GUIDE_FAQ\.poolish\[0\]\] : \[GUIDE_FAQ\.biga\[4\]\]\}/);
  a.equal(GUIDE_FAQ.poolish[0].q.en,'My poolish collapsed — is it ruined?');
  a.match(guide,/kind=\{isPoolish \? 'poolish' : 'biga'\} locale=\{l\} caption=\{false\}/);
  a.match(guide,/data-preferment-guide href=\{l === 'fr' \? '\/fr\/biga-and-poolish' : '\/biga-and-poolish'\}/);
});

test('D6: six background fire answers in one guide; launch, sticking, turning and heat recovery stay on Bake', () => {
  a.equal(WOOD_FIRE_GUIDE.length,6);
  const kept=WOOD_OVEN_FAQ.bake.filter(e=>!WOOD_FIRE_GUIDE.includes(e)).map(e=>e.q.en);
  a.deepEqual(kept,['The base burns before the top is done','The pizza sticks to the peel: what should I do?','When should I start turning the pizza?','With wood: how do I recover heat between pizzas?']);
  a.match(WOOD_FIRE_SOURCES.en,/Forno Bravo/);a.match(WOOD_FIRE_SOURCES.fr,/Ooni/);
  a.equal((guide.match(/links=\{!isBread && ovenType==='pizza_oven' \? woodFireLink : undefined\}/g)||[]).length,2);
});

test('D7, D10: full starter advice on the first feed; elsewhere inline; the last feed keeps its decision in view', () => {
  a.match(guide,/inline=\{index === firstFeed \? undefined : \{ label: l === 'fr' \? 'Conseils pour le levain' : 'Starter advice' \}\}/);
  a.match(guide,/Has the starter risen and filled with bubbles\? Check whether it is still rising, at its peak or already falling\./);
  a.match(guide,/Le levain a-t-il monté et fait des bulles \? Vérifiez s’il monte encore, s’il est à son pic ou s’il commence à redescendre\./);
  a.match(guide,/event\.kind === 'pre_mix' && <StarterStates/);
  for (const s of ['Still rising:','At its peak:','Already falling:','Monte encore :','À son pic :','Commence à redescendre :']) a.ok(guide.includes(s),s);
});

test('D8, D9: cooling tips once, on Cool; no unsourced oven-door figure', () => {
  a.match(guide,/cool:\['Conseils de refroidissement','Cooling tips'\]/);
  a.match(GUIDE_FAQ.cool[0].a.en,/crumb finishes setting/);
  a.ok(!GUIDE_FAQ.bake.some(e=>/cool before cutting/.test(e.q.en)));
  for (const m of [en,fr]) a.ok(!notes(m.bakeGuide).some(n=>/20–30/.test(n)));
  a.ok(!notes(en.bakeGuide).some(n=>/cutting hot/.test(n)));
});

test('Biga 0 g row: a flour that went whole into the preferment has no row at the mix', () => {
  a.match(guide,/const allInPref = !!recipe\?\.preferment && prefermentFlourByPart\(recipe\)\[index\] >= part\.grams - 0\.5/);
  a.match(guide,/if \(allInPref\) return \[\];/);
});
