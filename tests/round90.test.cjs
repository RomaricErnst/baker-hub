// 21 Dec 2026 round 90 (CLAUDE.md, round 90): the flour search finds every bag (the baker's own flours are rows of the
// list, never cards that searches hid), French and Italian types typed any way, and the honest labels.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
require('./load-production.cjs');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true }, fileName: filename }).outputText, filename);
require.extensions['.tsx'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true }, fileName: filename }).outputText, filename);
const resolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...args) {
  if (request.startsWith('@/')) request = path.join(__dirname, '..', request.slice(2));
  return resolve.call(this, request, ...args);
};
process.env.TZ = process.env.TZ || 'UTC';
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { NextIntlClientProvider } = require('next-intl');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const Picker = require('../app/components/FlourPicker.tsx');
const FlourPicker = Picker.default;
const messages = { en: require('../messages/en.json'), fr: require('../messages/fr.json') };
const intl = (locale, el) => renderToStaticMarkup(React.createElement(NextIntlClientProvider, { locale, messages: messages[locale], timeZone: 'Asia/Singapore' }, el));
const text = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const page = (locale, props) => intl(locale, React.createElement(FlourPicker, { onBlendChange() {}, bakeType: 'pizza', mode: 'custom', styleKey: 'contemporary', ...props }));


const B = require('../app/components/FlourCatalogueBrowser.tsx');
const { FLOUR_DB } = require('../lib/flourDatabase.ts');
const by = id => FLOUR_DB.find(f => f.id === id);
const listed = FLOUR_DB.filter(f => f.brand !== 'Generic' && (!!f.bagImage || f.addedRound === 58));
const hits = q => listed.filter(f => B.matchesFlour(f, q)).map(f => f.id).sort();
const one = (name, w, src = 'exact', f1 = 'pizza00') => ({ flour1: f1, flour2: null, ratio1: 100, w1: w, wOverride: w, w1Source: src, brandProduct: name });

test('2: "T 65", "t65", "T-65" and "type 65" find exactly what "T65" finds; a bare 65 inside 365 never answers a type', () => {
  for (const t of ['45', '55', '65', '80', '110', '150']) {
    const ref = hits(`T${t}`);
    assert.ok(ref.length > 0, `T${t} finds flours`);
    for (const q of [`t${t}`, `T ${t}`, `T-${t}`, `t-${t}`, `type ${t}`, `Type ${t}`]) assert.deepEqual(hits(q), ref, q);
  }
  const ws = by('whole_foods_365_bread') ?? listed.find(f => /365/.test(f.name));
  assert.ok(ws, 'a product with 365 in its name');
  assert.ok(!B.matchesFlour(ws, 'T 65') && !B.matchesFlour(ws, 'T-65') && !B.matchesFlour(ws, 't65'));
  assert.ok(B.matchesFlour(by('gmp_t65'), 'T 65'));
  // Italian types: "Type 00", "tipo 00" and "00" are one query; "00" of a longer number never answers it.
  const ref00 = hits('00');
  assert.ok(ref00.includes('caputo_pizzeria'));
  assert.deepEqual(hits('Type 00'), ref00); assert.deepEqual(hits('tipo 00'), ref00); assert.deepEqual(hits('TIPO 00'), ref00);
  assert.ok(!B.tokenIn('farine 1000', '00') && B.tokenIn('caputo 00 pizzeria', '00') && !B.tokenIn('whole foods 365', 't65'));
  // Ordinary words still match inside words ("nuvo" finds Nuvola).
  assert.ok(B.matchesFlour(by('caputo_nuvola'), 'nuvo'));
});

test('1: saved flours are searched with the catalogue; an exact catalogue identity is its row, nothing is dropped', () => {
  const rows = [
    { key: 'super', entryId: 'caputo_nuvola_super', entries: [by('caputo_nuvola_super')], searchText: 'Caputo Nuvola Super' },
    { key: 'blend', entries: [by('caputo_nuvola_super'), by('caputo_pizzeria')], searchText: 'Caputo Nuvola Super Caputo Pizzeria' },
    { key: 'ownW', entries: [by('caputo_pizzeria')], searchText: 'Caputo Pizzeria' },
    { key: 'manual', entries: [], searchText: 'Moulin local T65' },
  ];
  const ids = new Set(listed.map(f => f.id));
  const keys = (q, passes = null) => B.savedResults(rows, q, ids, passes).map(r => r.key);
  // The plain product merges into its catalogue row (which the browser marks with its history); the rest stand alone.
  assert.deepEqual(keys('nuvola super'), ['blend']);
  assert.ok(listed.some(f => f.id === 'caputo_nuvola_super' && B.matchesFlour(f, 'nuvola super')), 'its catalogue row is found');
  // Tokens may come from different flours of a blend.
  assert.deepEqual(keys('super pizzeria'), ['blend']);
  assert.deepEqual(keys('pizzeria'), ['blend', 'ownW']);
  assert.deepEqual(keys('T 65'), ['manual']);
  assert.deepEqual(keys('brand that does not exist'), []);
  // A filter (no query) keeps every saved flour one of whose products passes; a hand-typed flour has none.
  assert.deepEqual(keys('', f => f.brand === 'Caputo'), ['blend', 'ownW']);
  assert.deepEqual(keys(''), ['blend', 'ownW', 'manual']);
});

const recent = [
  { key: 'caputo nuvola super@100', blend: one('Caputo Nuvola Super', 330), last: Date.UTC(2026, 11, 12, 12), uses: 1 },
  { key: 'blend', blend: { flour1: 'pizza00', flour2: 'pizza00', ratio1: 85, w1: 330, wOverride: 330, w1Source: 'exact', brandProduct: 'Caputo Nuvola Super', w2: 270, w2Source: 'exact', customFlour2Name: 'Caputo Pizzeria' }, last: Date.UTC(2026, 11, 5, 12), uses: 1 },
  { key: 'caputo nuvola@100', blend: one('Caputo Nuvola', 280), last: Date.UTC(2026, 10, 28, 12), uses: 1 },
];

test('1: at rest the selected bag is the only card; up to two of the baker\'s flours lead the list, once each', () => {
  for (const locale of ['en', 'fr']) {
    const html = page(locale, { blend: one('King Arthur 00 Pizza Flour', 200, 'typical'), chosen: true, recent });
    assert.equal((html.match(/data-flour-card/g) || []).length, 1, 'one card: the selection');
    const results = html.slice(html.indexOf('data-flour-results'));
    // Nuvola Super is its catalogue row, with its history; the blend is its own row; the third bag waits for a search.
    assert.equal((results.match(/data-flour-details[^>]*· Caputo Nuvola Super"/g) || []).length, 1, 'Nuvola Super once');
    assert.match(results, new RegExp(locale === 'fr' ? 'Dernière fois · sam\\. 12 déc\\.' : 'Last time · Sat 12 Dec'));
    assert.match(results, /data-flour-saved="blend"/);
    // The third bag is not among the two leading rows; where it is an ordinary suggestion its row carries its history.
    assert.ok(!/data-flour-saved="caputo nuvola@100"/.test(results));
    const rowsText = results.split('data-flour-row=').slice(1).map(text);
    assert.match(rowsText[0], /Caputo Nuvola Super/); assert.match(rowsText[1], /Nuvola Super 85/);
    // Most recent first: Nuvola Super (12 Dec), then the blend (5 Dec).
    assert.ok(results.indexOf('caputo_nuvola_super.webp') < results.indexOf('data-flour-saved="blend"'));
    // No card for a previous bag above the search.
    const above = html.slice(0, html.indexOf('type="search"'));
    assert.ok(!above.includes('Caputo Nuvola Super'));
  }
});

test('3–6: honest labels (other results, blend W, the absorption line and the blend tail)', () => {
  const D = require('../app/utils/durationEvidence.ts');
  assert.equal(D.durationGroupTitle('estimated', 'overnight', 14, 'en'), 'Other results (14)');
  assert.equal(D.durationGroupTitle('estimated', 'days', 3, 'fr'), 'Autres résultats (3)');
  const picker = read('app/components/FlourPicker.tsx');
  assert.match(picker, /`W du mélange ~\$\{blendW\}` : `Blend W ~\$\{blendW\}`/);
  assert.ok(!/Blend strength|Force du mélange/.test(picker));
  const L = require('../app/utils/flourWaterLine.ts');
  const tile = e => B.flourBehaviour(e);
  const blendOf = (a, b, r) => ({ flour1: tile(a), ratio1: r, brandProduct: `${a.brand} ${a.name}`, flour2: tile(b), customFlour2Name: `${b.brand} ${b.name}` });
  // Both flours read from their sheets: no tail (Pizzeria is the reference itself, 0 points, not "by type").
  assert.equal(L.flourWaterBasis(blendOf(by('caputo_nuvola_super'), by('caputo_pizzeria'), 85), 'en').line, 'Caputo Nuvola Super tests at 63.9% absorption (importer).');
  // A flour with no absorption of its own is named.
  const manitoba = by('caputo_manitoba');
  assert.equal(L.flourWaterBasis(blendOf(by('caputo_nuvola_super'), manitoba, 85), 'en').line, 'Caputo Nuvola Super tests at 63.9% absorption (importer); Caputo Manitoba Oro: by flour type.');
  assert.equal(L.flourWaterBasis(blendOf(by('caputo_nuvola_super'), manitoba, 85), 'fr').line, 'Caputo Nuvola Super, absorption au test 63,9\u202f% (importateur)\u202f; Caputo Manitoba Oro\u00a0: selon son type.');
  // No longer than the line it replaced.
  for (const [locale, old] of [['en', 'Caputo Pizzeria absorbs 58–60% water (Caputo’s sheet).'], ['fr', 'Caputo Pizzeria absorbe 58–60\u202f% d’eau (fiche Caputo).']]) {
    const line = L.flourWaterBasis({ flour1: 'pizza00', ratio1: 100, brandProduct: 'Caputo Pizzeria' }, locale).line;
    assert.ok(line.length <= old.length, `${line} (${line.length}) vs ${old.length}`);
  }
});
