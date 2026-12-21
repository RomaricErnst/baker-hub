// 21 Dec 2026 round 89 (CLAUDE.md, round 89): flour evidence clean-up and one label fewer, owner decisions of 21 Dec
// (`/home/claude/bh-tools/round89-flour-evidence.md`): rise hours count only from the mill (Petra's sheet as its distributor
// quotes it included); an importer's or a retailer's hours are shown with their origin and never published; Caputo Cuoco
// is Caputo Saccorosso; the selected bag has no "From another bake" label. Display and catalogue only (rule B).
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
const { FLOUR_DB, getFlourById, resolveSavedFlour, isSelectableFlour, FLOUR_ID_ALIASES } = require('../lib/flourDatabase.ts');
const D = require('../app/utils/durationEvidence.ts');
const B = require('../app/components/FlourCatalogueBrowser.tsx');
const { matchScannedFlour } = require('../app/components/FlourScan.tsx');
const { scanReading } = require('../app/api/flour-scan/route.ts');
const { recentFlours } = require('../app/utils/recentFlours.ts');
const { archivedBlendSelections } = require('../app/lib/flourRecovery.ts');
const by = id => FLOUR_DB.find(f => f.id === id);
const cat = FLOUR_DB.filter(f => f.brand !== 'Generic' && (!!f.bagImage || f.addedRound === 58));
const ASKS = [{ chip: 'overnight' }, { chip: 'days' }, ...[6, 10, 12, 17, 20.75, 24, 36, 48, 60, 72, 96, 144].map(coldH => ({ coldH }))];

test('no green without a mill source: every green tag rests on the product\'s own hours from the mill', () => {
  let greens = 0;
  for (const f of FLOUR_DB) for (const ask of ASKS) {
    const ev = D.durationEvidence(f, ask);
    if (!ev.green) continue;
    greens++;
    const field = ev.upTo ? 'riseColdUpToH' : 'riseColdH';
    assert.equal(f.sourcing[field].tier, 'mill', `${f.id} ${JSON.stringify(ask)}`);
  }
  assert.ok(greens > 0);
  // Every seller's hours (importer, retailer) cite a page and say so in Details.
  for (const f of FLOUR_DB) for (const [field, src] of Object.entries(f.sourcing || {})) {
    if (src.tier !== 'importer' && src.tier !== 'retailer') continue;
    assert.ok(field.startsWith('rise'), `${f.id}.${field}: seller tiers are for rise hours only`);
    assert.ok(src.sources?.length, `${f.id}.${field}`);
    for (const locale of ['en', 'fr']) {
      const word = src.tier === 'importer' ? (locale === 'fr' ? 'Importateur\u202f: ' : 'Importer: ') : (locale === 'fr' ? 'Revendeur\u202f: ' : 'Retailer: ');
      assert.ok(D.durationDetailLines(f, locale).some(l => l.field === field && l.text.startsWith(word)), `${f.id}.${field} ${locale}`);
    }
  }
});

test('Petra 1 and Petra 5072: published up to 48 h in the fridge, the mill\'s sheet via its distributor, green for a night and 2–3 days', () => {
  for (const id of ['petra_1', 'petra_5072']) {
    const f = by(id);
    assert.equal(f.riseColdUpToH, 48); assert.equal(f.sourcing.riseColdUpToH.tier, 'mill'); assert.equal(f.sourcing.riseColdUpToH.via, 'distributor');
    assert.match(f.sourcing.riseColdUpToH.quote, /fino a oltre 48 ore/); assert.match(f.sourcing.riseColdUpToH.sources[0], /marchispa\.it/);
    assert.ok(cat.includes(f), `${id} is listed`);
    for (const chip of ['overnight', 'days']) assert.deepEqual(D.durationBadge(D.durationEvidence(f, { chip }), { chip }, 'en'), { text: 'Published · fridge up to 48\u00a0h', green: true });
    assert.equal(D.durationBadge(D.durationEvidence(f, { chip: 'overnight' }), { chip: 'overnight' }, 'fr').text, 'Publié · frigo jusqu’à 48\u00a0h');
    assert.equal(D.durationEvidence(f, { coldH: 60 }).kind, 'published-short');
    assert.equal(B.figureSource(f, 'riseColdUpToH', false).label, 'Mill’s sheet, via its distributor');
    assert.equal(B.figureSource(f, 'riseColdUpToH', true).label, 'Fiche du moulin, via son distributeur');
  }
});

test('Polselli, Pasini and Casillo are never green; their seller hours read with their origin', () => {
  const ids = FLOUR_DB.filter(f => /^(polselli|pasini|casillo|mulino_casillo)/.test(f.id)).map(f => f.id);
  assert.ok(ids.includes('polselli_classica') && ids.includes('pasini_marrone') && ids.includes('casillo_pizza_superiore'));
  for (const id of ids) for (const ask of ASKS) {
    const ev = D.durationEvidence(by(id), ask);
    assert.equal(ev.green, false, `${id} ${JSON.stringify(ask)}`);
    assert.notEqual(ev.group, 'published', id);
    assert.notEqual(ev.kind, 'total-short', `${id}: an importer's total is never "the mill gives"`);
  }
  const lines = (id, l) => D.durationDetailLines(by(id), l).map(x => x.text);
  assert.ok(lines('pasini_marrone', 'en').includes('Importer: 1–\u20603\u00a0days at 0–\u20604\u00a0°C'));
  assert.ok(lines('pasini_marrone', 'fr').includes('Importateur\u202f: 1 à 3\u00a0jours à 0–\u20604\u00a0°C'));
  assert.ok(lines('polselli_vivace', 'en').includes('Importer: 16–\u206018\u00a0h (room or fridge not stated)'));
  assert.equal(B.figureSource(by('pasini_marrone'), 'riseColdH', false).site, 'brickovenbaker.com');
  // Casillo: an importer's "long fermentation" is no longer said to be the mill's.
  assert.ok(!lines('casillo_pizza_superiore', 'en').some(t => /The mill/.test(t)));
  assert.doesNotMatch(by('pasini_marrone').note, /Manufacturer describes/);
});

test('5 Stagioni: no unsourced hours; Oro\'s 18–21 h is the mill\'s, storage not stated, never green', () => {
  assert.doesNotMatch(by('stagioni_gold').note + by('stagioni_rossa').note, /\d+\s*-\s*\d+\s*h/);
  assert.ok(D.durationDetailLines(by('stagioni_gold'), 'en').some(l => l.text === 'Mill: 18–21\u00a0h (room or fridge not stated)'));
  assert.ok(D.durationDetailLines(by('stagioni_gold'), 'fr').some(l => l.text === 'Moulin\u202f: 18–21\u00a0h (ambiante ou frigo non précisé)'));
  for (const ask of ASKS) assert.equal(D.durationEvidence(by('stagioni_gold'), ask).green, false);
  assert.equal(by('stagioni_rossa').riseColdH, undefined, 'the unattributed booklet adds nothing');
  const g = by('dalla_giovanna_uniqua_gialla');
  assert.ok(g && !g.riseColdH && !g.riseRoomH, 'Uniqua Gialla: the retailer\'s hours are not added');
});

test('Caputo Cuoco is Caputo Saccorosso: one product, found by either name, the Details line', () => {
  assert.equal(by('caputo_cuoco'), undefined);
  const s = by('caputo_saccorosso');
  assert.deepEqual([s.wRange, s.protein], [[300, 320], 13]);
  assert.deepEqual(cat.filter(f => B.matchesFlour(f, 'Cuoco')).map(f => f.id), ['caputo_saccorosso']);
  assert.ok(cat.filter(f => B.matchesFlour(f, 'Saccorosso')).some(f => f.id === 'caputo_saccorosso'));
  // Round 90 (coordinator): Caputo's US site sells it as Chef's Flour; Cuoco is the European/UK 1 kg bag.
  assert.deepEqual(s.specificationNote, { en: 'Also sold as Cuoco (1\u00a0kg) and Chef’s Flour', fr: 'Aussi vendue sous les noms Cuoco (1\u00a0kg) et Chef’s Flour', enShort: 'Also: Cuoco, Chef’s Flour', frShort: 'Aussi\u00a0: Cuoco, Chef’s Flour' });
  assert.equal(matchScannedFlour('Caputo Cuoco')?.id, 'caputo_saccorosso');
  assert.equal(scanReading('{"name":"Caputo Cuoco 00","w":310,"protein":13,"source":"database"}').source, 'database');
  assert.equal(FLOUR_ID_ALIASES.caputo_cuoco.keptName, `${s.brand} ${s.name}`);
});

test('an old saved id or name migrates to the kept product, with the same numbers', () => {
  assert.equal(getFlourById('caputo_cuoco')?.id, 'caputo_saccorosso');
  assert.equal(isSelectableFlour('caputo_cuoco'), true);
  assert.deepEqual([resolveSavedFlour('caputo_cuoco').status, resolveSavedFlour('caputo_cuoco').flour.id], ['selectable', 'caputo_saccorosso']);
  const old = { flour1: 'pizza00', flour2: 'manitoba', ratio1: 85, w1: 310, wOverride: 310, w1Source: 'exact', brandProduct: 'Caputo Cuoco', customFlour2Name: 'Caputo Manitoba Oro' };
  const now = B.withCatalogueRules(old), sac = B.withCatalogueRules({ ...old, brandProduct: 'Caputo Saccorosso' });
  assert.equal(now.brandProduct, 'Caputo Saccorosso');
  assert.deepEqual(now, sac, 'the same W, W source and flour type as the kept product');
  assert.deepEqual([now.w1, now.w1Source, now.flour1], [310, 'exact', 'pizza00']);
  assert.equal(B.withCatalogueRules({ ...old, w1Source: 'manual', w1: 305 }).w1, 305, 'a typed W is kept');
  assert.deepEqual(archivedBlendSelections(old), [], 'never "no longer available"');
  const entry = { id: 'j1', createdAt: Date.parse('2026-12-01T10:00Z'), styleKey: 'neapolitan', session: { tab: 'custom', flourChosen: true, flourBlend: old } };
  assert.equal(recentFlours([entry], 'neapolitan')[0].blend.brandProduct, 'Caputo Saccorosso');
});

test('no "From another bake" string is reachable; a planned bake\'s flour has no label', () => {
  const files = [];
  const walk = d => { for (const n of fs.readdirSync(path.join(__dirname, '..', d))) { const p = path.join(d, n); if (fs.statSync(path.join(__dirname, '..', p)).isDirectory()) walk(p); else if (/\.(tsx?|json)$/.test(n)) files.push(p); } };
  walk('app'); walk('messages'); walk('lib');
  for (const f of files) assert.doesNotMatch(read(f), /From another bake|D’une autre fournée|D'une autre fournée/, f);
  // The bag on screen is the planned bake's own (same key), not tapped on this visit.
  const future = [{ key: require('../app/utils/recentFlours.ts').flourKey(one('Caputo Nuvola', 280)), blend: one('Caputo Nuvola', 280), last: Date.parse('2099-12-31T11:00Z'), uses: 1 }];
  for (const locale of ['en', 'fr']) {
    const html = page(locale, { blend: one('Caputo Nuvola', 280), chosen: true, recent: future });
    assert.equal((html.match(/data-flour-tag/g) || []).length, 0, 'the selected bag from a planned bake: no pill');
    const past = page(locale, { blend: one('Caputo Nuvola', 280), chosen: true, recent: [{ ...future[0], last: Date.parse('2026-12-06T11:00Z') }] });
    assert.match(text(past), locale === 'fr' ? /Dernière fois · / : /Last time · /);
  }
});

test('rule B: the engine reads none of the evidence fields', () => {
  for (const f of ['app/utils.ts', 'app/data.ts', 'app/components/SchedulePicker.tsx']) assert.doesNotMatch(read(f), /riseColdUpToH|riseColdH|durationEvidence|aliases|flourAliases/, f);
});
