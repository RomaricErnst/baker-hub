// 6 Dec 2026 round 46 (CLAUDE.md, round 46): the three tested redesigns (A flour, B Preparation, C the bake-day
// strip) and five live bugs (D).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
require('./load-production.cjs');
const ts = require('typescript');
require.extensions['.tsx'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true }, fileName: filename }).outputText, filename);
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const page = read('app/[locale]/page.tsx');
const picker = read('app/components/FlourPicker.tsx');
const { recentFlours, flourKey, blendParts, recentFloursTitle, flourDay } = require('../app/utils/recentFlours.ts');
const { riseBand, riseFitText, riseChipLabel } = require('../app/utils/riseBand.ts');

const SGT = s => Date.parse(s + '+08:00');
const single = (name, w = 270) => ({ flour1: 'pizza00', flour2: null, ratio1: 100, w1: w, w1Source: 'typical', brandProduct: name });
const nuvolaOro = { ...single('Caputo Nuvola', 280), flour2: 'manitoba', ratio1: 88, w2: 370, customFlour2Name: 'Caputo Manitoba Oro' };
const entry = (id, day, style, blend, extra = {}) => ({ id, createdAt: SGT(day + 'T09:00'), eatTime: SGT(day + 'T19:00'), styleKey: style,
  session: { tab: 'custom', flourChosen: true, flourBlend: blend, styleKey: style, ...extra } });

test('A: up to 3 distinct flours from the last 5 bakes of this style, newest first, counted', () => {
  const list = recentFlours([
    entry('a', '2026-12-05', 'neapolitan', nuvolaOro),
    entry('b', '2026-11-22', 'neapolitan', single('Caputo Pizzeria')),
    entry('c', '2026-11-15', 'neapolitan', single('Caputo Pizzeria')),
    entry('d', '2026-11-14', 'neapolitan', { ...nuvolaOro, ratio1: 89 }), // same blend at 5 % rounding
    entry('e', '2026-11-10', 'neapolitan', single('Caputo Cuoco', 310)),
    entry('f', '2026-11-01', 'neapolitan', single('Molino Grassi')), // the 6th bake: beyond the last 5
  ], 'neapolitan');
  // Round 89: a saved Caputo Cuoco reads as Caputo Saccorosso, the product it was folded into.
  assert.deepEqual(list.map(r => r.blend.brandProduct), ['Caputo Nuvola', 'Caputo Pizzeria', 'Caputo Saccorosso']);
  assert.deepEqual(list.map(r => r.uses), [2, 2, 1]);
  assert.equal(list[0].last, SGT('2026-12-05T19:00'));
  assert.equal(flourDay(list[0].last, 'en'), 'Sat 5 Dec');
  assert.equal(flourDay(list[0].last, 'fr'), 'sam. 5 déc.');
});

test('A: only chosen flours feed it, per style; the bake on screen is not "last time"', () => {
  const entries = [
    entry('a', '2026-12-05', 'neapolitan', nuvolaOro),
    entry('b', '2026-12-04', 'neapolitan', single('Default'), { flourChosen: false }),
    entry('c', '2026-12-03', 'neapolitan', single('Simple'), { tab: 'simple' }),
    entry('d', '2026-12-02', 'newyork', single('King Arthur Bread Flour', 260)),
  ];
  assert.deepEqual(recentFlours(entries, 'neapolitan').map(r => r.blend.brandProduct), ['Caputo Nuvola']);
  assert.deepEqual(recentFlours(entries, 'newyork').map(r => r.blend.brandProduct), ['King Arthur Bread Flour']);
  assert.deepEqual(recentFlours(entries, 'neapolitan', 'a'), []);
  assert.deepEqual(recentFlours(entries, 'pan'), []);
});

test('A: a card names every component and its share; the key rounds shares to 5 %', () => {
  assert.deepEqual(blendParts(nuvolaOro, 'en'), [{ name: 'Caputo Nuvola', pct: 88 }, { name: 'Caputo Manitoba Oro', pct: 12 }]);
  assert.equal(flourKey(nuvolaOro), flourKey({ ...nuvolaOro, ratio1: 89 }));
  assert.notEqual(flourKey(nuvolaOro), flourKey({ ...nuvolaOro, ratio1: 80 }));
  const three = { ...nuvolaOro, ratio1: 70, ratio2: 20, flour3: 'semolina', customFlour3Name: 'Caputo Semola' };
  assert.deepEqual(blendParts(three, 'en').map(p => p.pct), [70, 20, 10]);
  assert.equal(recentFloursTitle('neapolitan', 'en'), 'Your Neapolitan flours');
  assert.equal(recentFloursTitle('neapolitan', 'fr'), 'Vos farines napolitaines');
});

test('A: the catalogue says in words what each flour is a good fit for (millers\' W bands, never a rule)', () => {
  assert.equal(riseBand(240), 'day'); assert.equal(riseBand(250), 'overnight'); assert.equal(riseBand(299), 'overnight'); assert.equal(riseBand(300), 'days');
  assert.equal(riseBand(null), null);
  assert.equal(riseFitText('days', 'en'), 'Holds 2–3 days in the fridge'); // round 55 (owner): the plain tag before a recipe
  assert.deepEqual(['day', 'overnight', 'days'].map(b => riseChipLabel(b, 'en')), ['Same day', 'Overnight', '2–3 days']); // round 51 (3): short chips; the fit line keeps the fridge
});

test('A: last time is per style from the journal; a catalogue flour is that flour alone; the blend never hides', () => {
  assert.match(page, /const lastOfStyle = recentFlours\(listJournal\(\), styleKey, journalId, b => archivedBlendSelections\(b\)\.length > 0\)\[0\]\?\.blend/);
  assert.match(page, /const keptFlour: FlourBlend \| null = null;/);
  assert.match(picker, /replaceWith\(singleFlour\(\{/); // round 86 (B): through replaceWith, which keeps what it replaced
  assert.doesNotMatch(picker, /'Your blend'/);
  assert.match(read('app/components/FlourCatalogueBrowser.tsx'), /data-flour-search-title/); assert.match(picker, /heading=\{searchHeading\}/); // round 51 (2): one page; round 86 (D): its heading reads by situation (Choose / Change flour / Replace blend)
});

// ── B. Preparation: one progression on Your plan's rail ─────────────────────────────────────────────────────────
const guide = read('app/components/BakeGuide.tsx');
test('B: Preparation opens steps in place on the rail; "Next step: X ↓" never ticks; waits have no Step done', () => {
  // Round 60 (a): both sections are lists; the oven's rows on Preparation's list open in place too.
  // Round 81, retired: the section footer of rounds 46–76 (the code this pinned) is gone; Preparation (round 78) and Baking & serving (round 81) are direct guides, their bar is ‹ Previous / Next ›. assert.match(guide, /if \(phase && \(targetPhase === phase \|\| ovenRowHere\)\) \{\n      pinnedOpen\.current = 0; scrollRowRef\.current = step;\n      setOpenRow\(step\); setCurrentStep\(0\);/);
  assert.match(guide, /const model = buildBakeLine\(\{ locale: l, start: new Date\(prep\[0\]\.at\)/);
  // Round 50 (5): the day beside Now when the next step is another day.
  // Round 81, retired: the section footer of rounds 46–76 (the code this pinned) is gone; Preparation (round 78) and Baking & serving (round 81) are direct guides, their bar is ‹ Previous / Next ›. assert.match(guide, /`Now \$\{nowDay\}\$\{formatClock\(new Date\(now\), l\)\} · nothing to do until \$\{until\}`/);
  // Round 81, retired: the section footer of rounds 46–76 (the code this pinned) is gone; Preparation (round 78) and Baking & serving (round 81) are direct guides, their bar is ‹ Previous / Next ›. assert.match(guide, /`Maintenant \$\{nowDay\}\$\{formatClock\(new Date\(now\), l\)\} · rien à faire avant \$\{until\}`/);
  // The bar's primary opens the next step; it calls no tick (onDone) on the way.
  // Round 47 (1): the label names the step and its time (two lines at most).
  // Round 76 (A): one line; the time stays to the last (`end`); the accessible name keeps the whole step.
  // Round 81, retired: the section footer of rounds 46–76 (the code this pinned) is gone; Preparation (round 78) and Baking & serving (round 81) are direct guides, their bar is ‹ Previous / Next ›. assert.match(guide, /<FitCta lines=\{1\} full=\{full\} short=\{short\} shorter=\{when \? `\$\{barStepTitle\(title\)\} · \$\{when\} ↓` : `\$\{lead\}\$\{colon\}\$\{barStepTitle\(title\)\} ↓`\} bare=\{when \? `\$\{barStepTitle\(title\)\} ↓` : undefined\} last=\{when \? `\$\{dueNow \? lead : \(l === 'fr' \? 'Étape suivante' : 'Next step'\)\} ↓` : undefined\} name=\{`\$\{lead\}\$\{colon\}\$\{target\.title\}\$\{when \? ` · \$\{when\}` : ''\}`\} onClick=\{\(\) => \{ foldScrollRef\.current = foldId; if \(openHereTarget && !foldId\) \{ document\.getElementById\(`bake-step-\$\{go\}`\)\?\.scrollIntoView\(\{ block: 'start' \}\); return; \} navigateGuideStep\(go\); \}\}/); // round 50 (3), round 52 (1); round 65: an open card is scrolled to
  // Round 82: a wait shown as part of a page has no control (`part !== 'wait'`).
  assert.match(guide, /!held && !lateHere && \(action \?\? !passive\) && part !== 'wait' && lateAsk === null && !earlyAsk && <label data-step-done/); // round 50 (4)
  // Round 81 (coordinator): the countdown joins the step's time line ("· in 24 h 15"); no second "Not yet: at <time>".
  assert.match(guide, /return locale === 'fr' \? `dans\\u00a0\$\{whole\}` : `in\\u00a0\$\{whole\}`;/ /* round 108: the count never breaks (no-break spaces) */);
  assert.doesNotMatch(guide.split('\n').filter(l=>!/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n'), /Not yet: at|Pas encore : à/);
  // A wait is never the step that opens; the next thing to do opens when due within 30 minutes.
  // Round 47 (6a): a late timed step (its question on it) comes first.
  assert.match(guide, /const step = lateTimedStep \|\| \(guideMark \? \(markAction \? guideMark\.step : nextActionStep && !nextActionStep\.cooking \? nextActionStep\.step : 0\)/);
  assert.match(guide, /`All \$\{prepCount\} steps, in order · `/);
  assert.match(guide, /`Les \$\{prepCount\} étapes, dans l’ordre · `/);
  assert.match(page, /<span data-prep-count-slot\/>/);
});

// ── C. The bake-day strip ───────────────────────────────────────────────────────────────────────────────────────
const { buildBakeLine } = require('../app/utils/bakeLine.ts');
const { stripSegments, stripShown, stripLayout } = require('../app/components/BakeLine.tsx');
const at = s => new Date(SGT(s));
const poolishLine = () => buildBakeLine({ locale: 'en', start: at('2026-12-05T09:45'), startKey: 'preferment', steps: [
  { key: 'mix', at: at('2026-12-05T21:30'), label: 'Start Dough' }, { key: 'cold-in', at: at('2026-12-05T23:00'), label: 'Into the fridge' },
  { key: 'cold-out', at: at('2026-12-06T09:15'), label: 'Take out' }, { key: 'preheat', at: at('2026-12-06T10:45'), label: 'Preheat' } ],
  bakeAt: at('2026-12-06T11:30'), bakeEnd: at('2026-12-06T12:00'), actions: [
  { id: 'mix', at: at('2026-12-05T21:30') }, { id: 'cold-in', at: at('2026-12-05T23:00') }, { id: 'cold-out', at: at('2026-12-06T09:15') } ],
  preferment: { at: at('2026-12-05T09:45'), name: 'Poolish' } });
test('C: the strip is the dough\'s places in words, the preferment as one, then the oven; no steps', () => {
  const segs = stripSegments(poolishLine(), 'en');
  assert.deepEqual(segs.map(s => s.label.replace(/ /g, ' ')), ['Poolish 11 h 45', 'Bulk 1 h 30', 'Fridge 10 h 15', 'Out 2 h 15', 'Oven'] /* round 55: the first room spell is the bulk; round 61 (item 9): the oven has its word */);
  assert.deepEqual(segs.map(s => s.kind), ['room', 'room', 'fridge', 'out', 'oven']);
  assert.equal(stripSegments(poolishLine(), 'fr')[2].label.replace(/ /g, ' '), 'Frigo 10 h 15');
  const layout = stripLayout(segs, 328, l => l.length * 6.5);
  assert.ok(Math.abs(layout[layout.length - 1].x1 - 328) < 0.01, 'fills the width');
  // Round 48 (7): every segment keeps a word, its label or its length.
  assert.ok(layout.filter((l, i) => segs[i].kind !== 'oven' && (l.showLabel || l.short)).length === segs.length - 1);
});
test('C: hidden when the dough goes to fewer than 2 places besides the oven and the bake is 12 h or less', () => {
  assert.equal(stripShown(poolishLine()), true);
  const focaccia = buildBakeLine({ locale: 'en', start: at('2026-12-05T09:30'), startKey: 'mix', steps: [{ key: 'divide', at: at('2026-12-05T11:45'), label: 'Spread' }],
    bakeAt: at('2026-12-05T15:00'), actions: [{ id: 'mix', at: at('2026-12-05T09:30') }] });
  assert.equal(stripShown(focaccia), true); // round 55 (Bangkok): every plan with a place for the dough shows its strip
  const longRoom = buildBakeLine({ locale: 'en', start: at('2026-12-05T06:00'), startKey: 'mix', steps: [], bakeAt: at('2026-12-05T19:00'), actions: [{ id: 'mix', at: at('2026-12-05T06:00') }] });
  assert.equal(stripShown(longRoom), true);
  assert.match(page, /line=\{barLineModel&&stripShown\(barLineModel\)\?<BakeLineStrip /);
});

// ── D. Live bugs ────────────────────────────────────────────────────────────────────────────────────────────────
test('D1: "Have you mixed?" goes once a later hands-on step of the dough has begun, during a long rest too', () => {
  assert.match(page, /const laterStepBegun=\(after:number\)=>\(schedule\?\.availabilityActions\?\?\[\]\)\.some\(a=>!\/\^\(mix\|preferment\|autolyse\)\/\.test\(a\.id\)&&\+a\.at>after\+60_000&&\+a\.at<=executionClock\);/);
  assert.match(page, /\|\|laterStepBegun\(mixExecution\?mixExecution\.actualAt:promptedMixAt\)\}/);
});
test('D2/D5: no "Start preparation →" mid-bake in Preparation; the bar button fits one line or reads its short label', () => {
  // Round 81, retired: the section footer of rounds 46–76 (the code this pinned) is gone; Preparation (round 78) and Baking & serving (round 81) are direct guides, their bar is ‹ Previous / Next ›. assert.match(guide, /data=\{\{ 'data-guide-next': true, 'data-prep-next': true/);
  // Round 47 (1): one line, or two for Preparation's "Next step: <step> · <time> ↓".
  assert.match(guide, /const pick = fits\(full\) \? 'full' : !shorter \|\| fits\(short\) \? 'short' : !bare \|\| large \|\| fits\(shorter\) \? 'shorter' : !last \|\| fits\(bare\) \? 'bare' : 'last';/); // round 55: larger text never reads the bare label; round 76: 'last' only when even bare does not fit
});
test('D3/D4: a wait is never "now" on the bar (where the dough is, then the next thing to do); a wait has no Step done', () => {
  assert.match(page, /const barWait = !!guideClock&&guideClock\.kind==='now'&&guideClock\.action===false&&!!guideClock\.nextAction;/);
  assert.match(page, /if\(barLineModel&&barWait&&barNowLine\)return \{text:barNowLine\.text,tail:barNowLine\.time\?' '\+barNowLine\.time:'',sr:barNowLine\.full,now:true,due:!!barNowLine\.due\};/ /* round 110 (2.6): a due step is said on every section */);
});
