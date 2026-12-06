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
  assert.deepEqual(list.map(r => r.blend.brandProduct), ['Caputo Nuvola', 'Caputo Pizzeria', 'Caputo Cuoco']);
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
  assert.equal(riseFitText('days', 'en'), 'A good fit for 2–3 days in the fridge');
  assert.deepEqual(['day', 'overnight', 'days'].map(b => riseChipLabel(b, 'en')), ['Same day', 'Overnight in the fridge', '2–3 days in the fridge']);
});

test('A: last time is per style from the journal; a catalogue flour is that flour alone; the blend never hides', () => {
  assert.match(page, /const lastOfStyle = recentFlours\(listJournal\(\), styleKey, journalId, b => archivedBlendSelections\(b\)\.length > 0\)\[0\]\?\.blend/);
  assert.match(page, /const keptFlour: FlourBlend \| null = null;/);
  assert.match(picker, /onBlendChange\(singleFlour\(\{/);
  assert.doesNotMatch(picker, /'Your blend'/);
  assert.match(picker, /data-another-flour/);
});
