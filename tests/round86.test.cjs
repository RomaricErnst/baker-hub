// 20 Dec 2026 round 86 (CLAUDE.md, round 86): the flour picker, owner decisions B and D: a way back to the blend (the
// replaced selection kept until the baker commits), Suggested vs Selected, "Last time" only for a bake that happened,
// the selected bag once, headings by situation, scan and hand entry beside the search, one empty-search answer.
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

const one = (name, w, src = 'exact', f1 = 'pizza00') => ({ flour1: f1, flour2: null, ratio1: 100, w1: w, wOverride: w, w1Source: src, brandProduct: name });
// The original: Nuvola 85 % + Manitoba Oro 15 %, with a W the baker typed for the Nuvola (301, 'manual').
const original = { flour1: 'pizza00', flour2: 'pizza00', ratio1: 85, w1: 301, wOverride: 301, w1Source: 'manual', brandProduct: 'Caputo Nuvola', w2: 370, w2Source: 'exact', customFlour2Name: 'Caputo Manitoba Oro' };
const bagA = one('Caputo Nuvola Super', 330), bagB = one('Caputo Pizzeria', 270);

test('B: the replaced selection is kept once: 85/15 → bag A → bag B still restores the original exactly', () => {
  const { keptSelection, sameBlend } = Picker;
  const k1 = keptSelection(original, bagA, null, true);
  assert.ok(sameBlend(k1, original));
  assert.notEqual(k1, original, 'a copy, not the live object');
  const k2 = keptSelection(bagA, bagB, k1, true);
  assert.equal(k2, k1, 'bag B keeps the ORIGINAL, not bag A');
  assert.equal(k2.ratio1, 85); assert.equal(k2.w1, 301); assert.equal(k2.w1Source, 'manual'); assert.equal(k2.customFlour2Name, 'Caputo Manitoba Oro'); assert.equal(k2.w2, 370);
  // Landing back on the kept selection drops the row; a suggested default is never kept; an exact W typed for the same
  // bag is an edit, not a replacement.
  assert.equal(keptSelection(bagB, JSON.parse(JSON.stringify(original)), k2, true), null);
  assert.equal(keptSelection({ flour1: 'pizza00', flour2: null, ratio1: 100 }, bagA, null, false), null);
  assert.equal(keptSelection(bagA, { ...bagA, w1: 340, w1Source: 'manual' }, null, true), null);
  // A single flour is kept too.
  assert.ok(sameBlend(keptSelection(one('Caputo Nuvola', 280), bagB, null, true), one('Caputo Nuvola', 280)));
  assert.ok(sameBlend({ ...bagA, w3: undefined }, bagA), 'undefined fields do not count');
});

test('B: the restore row names what it restores, fullest first; FR typography', () => {
  const { restoreLabels } = Picker;
  assert.deepEqual(restoreLabels(original, 'en'), ['Restore Nuvola 85% + Manitoba Oro 15%', 'Restore blend 85/15']);
  assert.deepEqual(restoreLabels(original, 'fr'), ['Rétablir Nuvola 85\u202f% + Manitoba Oro 15\u202f%', 'Rétablir le mélange 85/15']);
  assert.deepEqual(restoreLabels(one('Caputo Nuvola', 280), 'en'), ['Restore Caputo Nuvola']);
  assert.deepEqual(restoreLabels(one('Caputo Nuvola', 280), 'fr'), ['Rétablir Caputo Nuvola']);
});

test('B: the restore row sits under the selected card, one 44 px control; none without a kept selection', () => {
  for (const locale of ['en', 'fr']) {
    const html = page(locale, { blend: bagB, chosen: true, restore: original, onRestoreChange() {} });
    assert.equal((html.match(/data-flour-restore/g) || []).length, 1);
    const card = html.indexOf('data-flour-card'), row = html.indexOf('data-flour-restore'), search = html.indexOf('type="search"');
    assert.ok(card < row && row < search, 'card, then the restore row, then the search');
    assert.match(html.slice(row - 400, row + 400), /min-height:44px/);
    assert.ok(text(html).includes(locale === 'fr' ? 'Rétablir Nuvola' : 'Restore Nuvola'));
    assert.ok(!page(locale, { blend: bagB, chosen: true }).includes('data-flour-restore'));
    // Already back on it: no row.
    assert.ok(!page(locale, { blend: original, chosen: true, restore: original }).includes('data-flour-restore'));
  }
  // The page keeps it until a commit: forward off the Flour step clears it, back a step or My choices keeps it.
  const src = read('app/[locale]/page.tsx');
  assert.match(src, /restore=\{flourRestore\} onRestoreChange=\{setFlourRestore\}/);
  assert.match(src, /const backward = tab === 'custom' && activeTab === 'setup' && \(setupOverview \|\| order\.indexOf\(visibleCustomStep\) < order\.indexOf\(6\)\);\n      if \(!backward\) setFlourRestore\(null\);/);
  // A new blend commits.
  assert.match(read('app/components/FlourPicker.tsx'), /if \(blendSlot !== 1\) onRestoreChange\?\.\(null\);/);
});

test('D: headings by situation above the search (Choose / Change flour / Replace blend); blend entry unchanged', () => {
  const cases = [[{ blend: { flour1: 'pizza00', flour2: null, ratio1: 100 }, chosen: false }, 'Choose flour', 'Choisir une farine'],
    [{ blend: bagA, chosen: true }, 'Change flour', 'Changer de farine'],
    [{ blend: original, chosen: true }, 'Replace blend', 'Remplacer le mélange']];
  for (const [props, en, fr] of cases) for (const locale of ['en', 'fr']) {
    const html = page(locale, props);
    const h = html.match(/data-flour-search-title[^>]*>([^<]+)</);
    assert.equal(h && h[1], locale === 'fr' ? fr : en);
    // Scan beside the heading, the hand entry beside Filters: one route each, nothing under the list.
    assert.equal((html.match(/data-flour-scan/g) || []).length, 1);
    assert.equal((html.match(/data-flour-manual/g) || []).length, 1);
    assert.ok(!text(html).includes(locale === 'fr' ? 'Saisir ma farine' : 'Enter my flour'));
    assert.ok(text(html).includes(locale === 'fr' ? 'Saisir à la main' : 'Enter manually'));
  }
  assert.ok(text(page('en', { blend: bagA, chosen: true })).includes('Blend with another flour'));
  assert.ok(text(page('fr', { blend: bagA, chosen: true })).includes('Mélanger avec une autre farine'));
  const src = read('app/components/FlourPicker.tsx');
  assert.match(src, /'Ajouter une troisième farine' : 'Add a third flour'/);
  assert.match(src, /'Ajouter une deuxième farine' : 'Add a second flour'/);
});

test('B: Suggested for the unnamed default (with or without the baker\'s flours), Selected for a deliberate pick', () => {
  const def = { flour1: 'pizza00', flour2: null, ratio1: 100 };
  const recent = [{ key: 'k', blend: one('Caputo Nuvola', 280), last: Date.parse('2026-12-06T11:00Z'), uses: 1 }];
  for (const locale of ['en', 'fr']) {
    const fr = locale === 'fr';
    for (const r of [[], recent]) {
      const html = page(locale, { blend: def, chosen: false, recent: r });
      assert.equal((html.match(/data-flour-default/g) || []).length, 1, 'the flour this bake uses is said');
      assert.ok(text(html).includes(fr ? 'Suggérée' : 'Suggested'));
      assert.ok(!text(html).includes(fr ? 'Sélectionnée' : 'Selected'));
    }
    const picked = page(locale, { blend: bagA, chosen: true });
    assert.match(picked, new RegExp(`data-flour-tag[^>]*>${fr ? 'Sélectionnée' : 'Selected'}<`));
    assert.ok(!picked.includes('data-flour-default'));
  }
});

test('B: "Last time" only for a bake that has happened; a planned one has no label (round 89, owner)', () => {
  const past = [{ key: 'k', blend: one('Caputo Nuvola', 280), last: Date.parse('2026-12-06T11:00Z'), uses: 1 }];
  const future = [{ key: 'k', blend: one('Caputo Nuvola', 280), last: Date.parse('2099-12-31T11:00Z'), uses: 1 }];
  for (const locale of ['en', 'fr']) {
    const fr = locale === 'fr';
    assert.ok(text(page(locale, { blend: bagB, chosen: true, recent: past })).includes(fr ? 'Dernière fois' : 'Last time')); // round 88: « Dernière fois » (one line)
    const t = text(page(locale, { blend: bagB, chosen: true, recent: future }));
    assert.ok(!t.includes(fr ? 'Dernière fois' : 'Last time'));
    // Round 89 (owner): "From another bake" is gone; a bake still to come gives no label and no pill.
    assert.ok(!t.includes(fr ? 'D’une autre fournée' : 'From another bake'));
    // Only the bag tapped for this bake says "Selected"; the planned bake's card has no pill.
    assert.equal((page(locale, { blend: bagB, chosen: true, recent: future }).match(/data-flour-tag/g) || []).length, 1);
  }
});

test('D: the selected bag appears once: its card carries the photo and Details; the suggestions leave it out', () => {
  for (const locale of ['en', 'fr']) {
    const html = page(locale, { blend: one('Caputo Nuvola', 280), chosen: true });
    const card = html.slice(html.indexOf('data-flour-card'), html.indexOf('type="search"'));
    assert.match(card, /src="\/images\/flours\/caputo_nuvola\.webp"/);
    assert.match(card, /data-flour-details/);
    assert.match(card, /object-fit:contain/);
    const results = html.slice(html.indexOf('data-flour-results'));
    assert.ok(!results.includes('caputo_nuvola.webp'), 'Nuvola not listed again');
    assert.ok(results.includes('caputo_nuvola_super.webp'), 'Nuvola Super stays distinct');
    assert.match(html, new RegExp(locale === 'fr' ? 'Autres farines courantes' : 'Other popular flours'));
    // A flour with no pack image: no placeholder on the card.
    const manual = page(locale, { blend: { ...one('Moulin local T65', 220, 'manual', 'bread'), manualFlour1: { type: 'bread' } }, chosen: true });
    assert.ok(!manual.slice(manual.indexOf('data-flour-card'), manual.indexOf('type="search"')).includes('<img'));
  }
  // In search results the selected bag is marked Selected and pressed (one state, one wording).
  const browser = read('app/components/FlourCatalogueBrowser.tsx');
  assert.match(browser, /selected=\{!!selId&&f\.id===selId\|\|!!mine\?\.selected\}/); // round 90: a saved flour's catalogue row can be the selection
  assert.match(browser, /\.filter\(f=>active\|\|\(f\.id!==selId&&!restingIds\.has\(f\.id\)\)\)/); // round 90: at rest, neither the selection nor the saved rows shown first
  assert.match(browser, /aria-pressed=\{selected\} onClick=\{onChoose\}/);
  assert.match(browser, /data-flour-row-selected[^>]*>\{fr\?'Sélectionnée':'Selected'\}/);
});

test('D: catalogue rows: one quiet list, 1 px dividers, a fixed contained photo column, 16 px names that wrap, 44 px Details', () => {
  const { FlourProductButton } = require('../app/components/FlourCatalogueBrowser.tsx');
  const { FLOUR_DB } = require('../lib/flourDatabase.ts');
  const entry = FLOUR_DB.find(f => f.id === 'caputo_nuvola_super');
  const html = intl('en', React.createElement(FlourProductButton, { entry, onChoose() {} }));
  assert.match(html, /border-bottom:1px solid var\(--border\)/);
  assert.doesNotMatch(html, /border-radius:12px/);
  assert.match(html, /width:48px/); assert.match(html, /object-fit:contain/);
  assert.match(html, /font-size:16px;font-weight:600/);
  assert.match(html, /min-height:76px/);
  assert.match(html, /data-flour-details[^>]*style="[^"]*min-height:44px/);
  assert.ok(text(html).includes('Caputo Nuvola Super'));
});

test('D: empty search reads one answer: "No matching flour", Clear search, "Clear filters" only with a filter on', () => {
  const browser = read('app/components/FlourCatalogueBrowser.tsx');
  assert.match(browser, /'Aucune farine trouvée':'No matching flour'/);
  assert.match(browser, /'Try a shorter name, or enter the details printed on your bag\.'/);
  assert.match(browser, /\{!!query&&<button type="button" data-flour-clear-search/);
  assert.match(browser, /\{filtersActive&&<button type="button" data-filters-clear-none/);
  assert.doesNotMatch(browser, /data-flour-none-manual|Still selected|Toujours sélectionnée/);
});

test('B: a confident scan match replaces (and keeps the restore row); a low-confidence one shows its candidate first', () => {
  const src = read('app/components/FlourPicker.tsx');
  assert.match(src, /if\(match&&result\.confidence==='low'\)\{setScanCandidate\(match\);setRoad\(null\);\}else if\(match\)\{selectDBEntry\(match\);\}/);
  assert.match(src, /data-scan-candidate/);
  assert.match(read('app/components/FlourScan.tsx'), /extractedResult\.confidence === 'low' \? \(isFr \? 'Vérifier la correspondance →' : 'Check the match →'\)/);
});

test('D: storage keeps its short label and value; cold flour stays visible and independent of the product', () => {
  const climate = read('app/components/ClimatePicker.tsx');
  // Round 88 (owner): one storage row ("Storage · Normal, room temperature ›") opening the same two settings.
  assert.match(climate, /label = fr \? 'Stockage' : 'Storage'/);
  assert.match(climate, /'Farine froide au pétrissage' : 'Flour will be cold at mixing'/);
  // Humidity and cold flour are page state, never part of the blend: a product switch leaves them as they are.
  const src = read('app/components/FlourPicker.tsx');
  assert.doesNotMatch(src, /setHumidity|setFlourInFridge/);
});
