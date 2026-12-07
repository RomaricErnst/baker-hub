// Round 33 (2 Dec 2026, owner): a requested bake that cannot be met is offered the next evening (CLAUDE.md, round 33). Phone side: tests/mobile/round33.spec.cjs.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const resolveFile = Module._resolveFilename;
Module._resolveFilename = function (request, ...args) { return resolveFile.call(this, request.endsWith('/auditedPizzaRecipes') ? path.join(__dirname, '../app/lib/auditedPizzaRecipes.ts') : request.startsWith('@/') ? path.join(__dirname, '..', request.slice(2)) : request, ...args); };
require('./load-production.cjs');
require.extensions['.tsx'] = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true }, fileName: f }).outputText, f);
require.extensions['.ts'] = require.extensions['.tsx'];

const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const sa = require('../app/utils/scheduleAvailability.ts');
const at = (d, h, m = 0) => new Date(2026, 11, d, h, m);

test('laterBakePreferred: the requested day, else the requested clock time or later', () => {
  const thu9 = at(3, 21);
  assert.equal(sa.laterBakePreferred(at(3, 22, 30), thu9), true, 'the same day stays first (9:00pm → 10:30pm)');
  assert.equal(sa.laterBakePreferred(at(4, 7, 45), thu9), false, 'not the next morning');
  assert.equal(sa.laterBakePreferred(at(4, 21), thu9), true, 'the next day at 9:00pm');
  assert.equal(sa.laterBakePreferred(at(4, 21, 30), thu9), true, 'or after it that day');
  assert.equal(sa.laterBakePreferred(at(5, 12, 30), at(3, 12, 30)), true, 'a lunch bake → a later lunch');
  assert.equal(sa.laterBakePreferred(at(4, 11), at(3, 12, 30)), false);
});

test('every suggestion path prefers them, and the sheet has one quiet "Choose another time"', () => {
  const picker = read('app/components/SchedulePicker.tsx');
  assert.match(picker, /const preferredBake=\(bake:Date\)=>!eatTimeSet\|\|laterBakePreferred\(bake,pendingEatTime\);/);
  assert.match(picker, /if\(found\.length&&!preferredBake\(bake\)\)break;/);
  assert.match(picker, /&&\(!first\|\|\+bake<\+first\.bake\)&&preferredBake\(bake\)\)?;/); // round 50: one filter for both days
  assert.match(picker, /if\(option&&!laterBakePreferred\(option\.bake,pendingEatTime\)\)return null;/);
  assert.match(picker, /if\(prefer&&!laterBakePreferred\(bake,prefer\)\)continue;/);
  // Round 42 (2): one link, "Back to the bake time", which opens the picker on the baker's own date (round 33/37's
  // "Choose another time" folded into it).
  assert.doesNotMatch(picker, /data-choose-another-time/);
  assert.match(picker, /data-decision-sheet-close style=\{\{minHeight:44,display:'block'\}\} onClick=\{\(\)=>\{\n *\(onDecisionSheetBack\?\?onDecisionSheetClose\)\?\.\(\);\n *const input=dateInputRef\.current;\n *if\(input\?\.isConnected\)\{try\{input\.focus\(\{preventScroll:false\}\);input\.showPicker\?\.\(\);/);
  assert.match(read('app/[locale]/page.tsx'), /return \(eatTime\?earliestPrefermentBake\(\{\.\.\.args,prefer:eatTime\}\):null\)\?\?earliestPrefermentBake\(args\);/);
});

test('the sheet says what the dough needs, its shortest plan, when the next evening is offered', () => {
  const picker = read('app/components/SchedulePicker.tsx');
  assert.match(picker, /const shownNeedH=shortest!==null&&shortest<neededH&&awayH<shortest\?shortest:neededH;/);
  assert.match(picker, /`This dough needs about \$\{formatDuration\(shownNeedH,lang\)\} from mixing to baking\./);
});
