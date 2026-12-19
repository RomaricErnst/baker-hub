// Round 30 (1 Dec 2026): short names in the bars. The solver part (no feed a week early) is walked in
globalThis.__bhSearchSync=true; // round 56: a replan's plan is read at once here (in the app it runs in slices)
// tests/mobile/round30.spec.cjs and swept through the real picker (CLAUDE.md, round 30).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript');
require.extensions['.ts'] = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }, fileName: f }).outputText, f);
const { barStepTitle } = require('../app/utils/barStepTitle.ts');
const { shortBackLabel } = require('../app/components/BackLabel.ts');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('the bar names long steps by their short name; the rest pass through', () => {
  assert.equal(barStepTitle('Pétrir la pâte'), 'Pétrir');
  assert.equal(barStepTitle('Last feed before mixing'), 'Last feed');
  assert.equal(barStepTitle('Rafraîchir avant le pétrissage'), 'Rafraîchir');
  assert.equal(barStepTitle('Autolyse, then mixing'), 'Autolyse');
  assert.equal(barStepTitle('Autolyse puis pétrissage'), 'Autolyse');
  assert.equal(barStepTitle('Take the dough out of the fridge'), 'Dough out');
  assert.equal(barStepTitle('Preheat the oven'), 'Preheat');
  assert.equal(barStepTitle('Préchauffer le four'), 'Préchauffer');
  for (const t of ['Start Dough', 'Sortir les pâtons', 'Shape the loaf', 'Fold 1', 'Let the dough rise']) assert.equal(barStepTitle(t), t);
});

test('the next step’s time is its own run in the bar; the step opens from a label that fits', () => {
  const nav = read('app/components/BakeNavigator.tsx');
  assert.match(nav, /data-navigator-when className="bh-navigator-when"/);
  const css = read('app/globals.css');
  assert.match(css, /\.bh-navigator-when \{ flex-shrink:0;/);
  const page = read('app/[locale]/page.tsx');
  assert.match(page, /const barNext=\(prefix:string,title:string,when\?:string\)=>\(\{text:prefix\+title,short:prefix\+barStepTitle\(title\),when\}\)/);
  // Round 50 (3): during a wait the bar names the guide's next action (clockNext).
  // Round 75 (1): a batch's fold keeps its own minute (`exact`).
  assert.match(page, /return barNext\(fr\?'Ensuite : ':'Next: ',clockNext!\.title,whenOf\(new Date\(clockNext!\.at\),'exact' in clockNext!&&!!clockNext!\.exact\)\);/);
  assert.match(nav, /className="bh-bar-full">\{next\.text\}<\/span><span aria-hidden="true" className="bh-bar-short">/);
  const guide = read('app/components/BakeGuide.tsx');
  // Round 81, retired: the section footer of rounds 46–76 (the code this pinned) is gone; Preparation (round 78) and Baking & serving (round 81) are direct guides, their bar is ‹ Previous / Next ›. assert.match(guide, /l==='fr'\?'Commencer':'Start preparation'/);
  // Round 81, retired: the section footer of rounds 46–76 (the code this pinned) is gone; Preparation (round 78) and Baking & serving (round 81) are direct guides, their bar is ‹ Previous / Next ›. assert.match(guide, /l==='fr'\?'Reprendre':'Resume preparation'/);
  // Round 46 (B): Preparation's button is "Next step: <step> ↓" (the "Go to:" button and the pager are gone there).
  // Round 47 (1): the full name and the time, the short name only when two lines are too few.
  // Round 81, retired: the section footer of rounds 46–76 (the code this pinned) is gone; Preparation (round 78) and Baking & serving (round 81) are direct guides, their bar is ‹ Previous / Next ›. assert.match(guide, /const short = `\$\{lead\}\$\{colon\}\$\{barStepTitle\(title\)\}\$\{when \? ` · \$\{when\}` : ''\} ↓`;/);
  assert.equal(shortBackLabel('Back to Shopping list'), '‹ Shopping');
  assert.equal(shortBackLabel('Retour aux courses'), '‹ Courses');
  assert.equal(shortBackLabel('Back to Recipe'), '‹ Recipe');
});

test('1: feeds with no effect are not shown; the plan is chosen and judged as before', () => {
  const picker = read('app/components/SchedulePicker.tsx');
  // Only the winner's rows: the candidates, their scores and validity still read every feed.
  assert.match(picker, /_renderIntermediatesMs = feedsWithoutEffect\(best, best\.renderIntermediatesMs, adjPeakH, ratioMultiplier\) \? \[\] : best\.renderIntermediatesMs;/);
  assert.match(picker, /return restAfter === restWithout;/);
  assert.match(picker, /starterLocation === 'fridge' \|\| cand\.isFridgeHoldPath \|\| cand\.bridgeRefreshMs\?\.length\) return false;/);
  assert.equal((picker.match(/feedsWithoutEffect\(/g) || []).length, 2);
});
