// 20 Dec 2026 round 87 (CLAUDE.md, round 87): the flour catalogue's duration chips and card tags, owner decision C. One
// function (`durationEvidence`) decides the group a product sits in under a chip and the tag on its card; green only for
// the product's own published cold hours; a W read through the mill ladder is an estimate, never green. The counts are the
// data audit's (/home/claude/bh-r87-scratch/duration-audit.md, audit.cjs) with round 87's one sourced addition (GMI Pizza
// Moderna, "In frigorifero a 4°C fino a 2 giorni": estimated → published for a night and for 2–3 days).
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
const { FLOUR_DB } = require('../lib/flourDatabase.ts');
const D = require('../app/utils/durationEvidence.ts');
const B = require('../app/components/FlourCatalogueBrowser.tsx');
const messages = { en: require('../messages/en.json'), fr: require('../messages/fr.json') };
const text = html => html.replace(/<[^>]+>/g, ' ').replace(/[ \t\n]+/g, ' ');
const browse = (locale, props) => renderToStaticMarkup(React.createElement(NextIntlClientProvider, { locale, messages: messages[locale], timeZone: 'Asia/Singapore' }, React.createElement(B.default, { onChoose() {}, onGeneric() {}, onScan() {}, recommendedIds: [], riseChips: true, styleKey: 'neapolitan', ...props })));

// What the browser lists (round 58: research additions have no photo yet).
const cat = FLOUR_DB.filter(f => f.brand !== 'Generic' && (!!f.bagImage || !!f.addedRound));
const by = id => FLOUR_DB.find(f => f.id === id);
const count = (set, chip) => { const o = { published: 0, estimated: 0, unknown: 0, short: 0 }; for (const f of set) { const e = D.durationEvidence(f, { chip }); o[e.group]++; if (e.group === 'estimated' && e.ladder[1] < D.CHIP_WINDOW[chip][0]) o.short++; } return o; };

test('counts: the audit\'s, plus GMI Pizza Moderna published; round 89\'s evidence clean-up', () => {
  // Round 141: the audit's counts stay on the products it judged; the 40 added since are counted apart.
  const all = FLOUR_DB.filter(f => f.brand !== 'Generic' && (!!f.bagImage || !!f.addedRound)), cat = all.filter(f => f.addedRound !== 141);
  // Round 89: Caputo Cuoco folded into Caputo Saccorosso (300 → 299 listed).
  assert.equal(cat.length, 299);
  assert.equal(all.length, 339);
  assert.deepEqual(count(all.filter(f => f.addedRound === 141), 'overnight'), { published: 0, estimated: 2, unknown: 38, short: 0 });
  // Audit: overnight 16/211/73; 2–3 days 15/98/113/74 (V/E/E✗/U). Pizza Moderna moves E → V in both (round 87: 17/210/73,
  // 16/210/74). Round 89 (owner decisions 1, 3, 5): Petra 1 and 5072 E → V (the mill's sheet via Marchi, "fino a oltre
  // 48 ore"); importer/retailer hours never published: Pasini Verde and Dallagiovanna La Napoletana V → E, Fazer 00 V → U
  // (no W), Uniqua Blu V → E (2–3 days); Cuoco gone (E). Overnight 16/209/74, 2–3 days 15/209/75.
  assert.deepEqual(count(cat, 'overnight'), { published: 16, estimated: 209, unknown: 74, short: 0 });
  assert.deepEqual(count(cat, 'days'), { published: 15, estimated: 96 + 113, unknown: 75, short: 113 });
  const q = w => cat.filter(f => B.matchesFlour(f, w));
  // T65 (the release-gate search): 20 results, overnight 4/6/10 (all four Grands Moulins de Paris), 2–3 days 0/8/12.
  assert.equal(q('T65').length, 20);
  assert.deepEqual(count(q('T65'), 'overnight'), { published: 4, estimated: 6, unknown: 10, short: 0 });
  assert.deepEqual(count(q('T65'), 'days'), { published: 0, estimated: 8, unknown: 12, short: 8 });
  assert.deepEqual(count(q('Caputo'), 'overnight'), { published: 0, estimated: 14, unknown: 0, short: 0 }); // round 89: Cuoco folded into Saccorosso
  assert.deepEqual(count(q('King Arthur'), 'overnight'), { published: 0, estimated: 10, unknown: 0, short: 0 });
  assert.deepEqual(count(q('Grands Moulins'), 'overnight'), { published: 5, estimated: 3, unknown: 0, short: 0 });
  assert.deepEqual(count(q('Petra'), 'days'), { published: 7, estimated: 2, unknown: 0, short: 0 }); // round 89: Petra 1 and 5072 published
});

test('one judge: the group and the badge agree for all 339 products × 3 durations; green only from published hours', () => {
  const asks = [{ chip: 'overnight' }, { chip: 'days' }, { coldH: 17 }];
  for (const f of cat) for (const ask of asks) for (const locale of ['en', 'fr']) {
    const ev = D.durationEvidence(f, ask), b = D.durationBadge(ev, ask, locale);
    assert.ok(b, `${f.id} has a tag`);
    assert.equal(b.green, ev.group === 'published', `${f.id} ${JSON.stringify(ask)}: green ⇔ published group`);
    if (ev.group === 'unknown') assert.ok(ev.w == null, `${f.id}: unknown only without a W`);
    if (ev.kind.startsWith('estimated')) assert.match(b.text, /Estimated|estimation|Made for a longer|Faite pour/);
    if (!b.green) assert.doesNotMatch(b.text, /^(Published for this plan|Publié pour ce planning|Published ·|Publié ·)/);
  }
  // No green without the product's own published cold hours covering what is asked, at any plan length or preferment.
  for (const f of cat) for (const coldH of [0, 4, 6, 10, 12, 14, 17, 24, 27, 36.5, 48, 60, 72, 120]) for (const preferment of [null, 'poolish', 'biga']) {
    const ev = D.durationEvidence(f, { coldH, preferment });
    if (!ev.green) continue;
    assert.ok(ev.own && coldH <= ev.own[1] + 0.5 && coldH >= ev.own[0] - 0.5, `${f.id} green at ${coldH} h`);
    assert.equal(preferment, null, `${f.id}: a direct dough's hours never vouch for a ${preferment}`);
  }
});

test('cases: exact product, unknown W with hours, estimate only, plan longer than published, Caputo Pizzeria at 27 h', () => {
  const ov = { chip: 'overnight' };
  // Exact name: GMP T65 Tradition (W estimated, fridge 12–24 h at 4 °C) is published for a night, green.
  const tr = D.durationEvidence(by('gmp_t65'), ov);
  assert.equal(tr.group, 'published'); assert.deepEqual(D.durationBadge(tr, ov, 'en'), { text: 'Published · fridge 12–24\u00a0h', green: true });
  assert.equal(D.durationBadge(tr, ov, 'fr').text, 'Publié · frigo 12–24\u00a0h');
  // Unknown W, published hours: GMP 00234 (10–15 h). Round 89: Fazer 00's "up to 72 hours" is a wholesaler's (Kespro), never
  // published: with no W it is unknown.
  assert.equal(D.durationEvidence(by('fazer_suomalainen_00'), ov).group, 'unknown');
  for (const id of ['gmp_froment_t65_00234']) { const f = by(id); assert.ok(f, id); assert.equal(D.durationEvidence(f, ov).group, 'published', id); }
  // Estimated W only: Celnat T65.
  const celnat = cat.find(f => /celnat/i.test(f.id) && B.matchesFlour(f, 'T65'));
  const ce = D.durationEvidence(celnat, ov);
  assert.equal(ce.group, 'estimated'); assert.deepEqual(D.durationBadge(ce, ov, 'en'), { text: 'Estimated to hold a night', green: false });
  assert.equal(D.durationBadge(ce, { coldH: 17 }, 'fr') && D.durationBadge(D.durationEvidence(celnat, { coldH: 17 }), { coldH: 17 }, 'fr').text, 'Devrait tenir ce planning (estimation) · frigo 17\u00a0h');
  assert.match(D.durationEstimateLine(celnat, 'en'), /^Estimated: about \d+–\d+\u00a0h in the fridge for a direct dough, from W\u00a0~\d+ \(Molini Lario’s table\)\. Not published for this flour\.$/);
  // A plan longer than published: Campaillette 12–14 h, 17 h plan.
  const camp = by('gmp_campaillette_grand_siecle'), cp = D.durationEvidence(camp, { coldH: 17 });
  assert.equal(cp.kind, 'published-short');
  assert.deepEqual(D.durationBadge(cp, { coldH: 17 }, 'en'), { text: 'Published up to 14\u00a0h in the fridge; your plan has 17\u00a0h', green: false });
  assert.equal(D.durationBadge(cp, { coldH: 17 }, 'fr').text, 'Publié jusqu’à 14\u00a0h au frigo\u202f; votre planning en a 17\u00a0h');
  // Within published hours: green, naming the dough's fridge hours; with a poolish it says the hours are a direct dough's.
  assert.deepEqual(D.durationBadge(D.durationEvidence(by('gmp_t65'), { coldH: 17 }), { coldH: 17 }, 'en'), { text: 'Published for this plan · fridge 12–24\u00a0h', green: true }); // owner, 21 Dec: the mill's own range
  // A plan shorter than the mill's figure: grey, neutral (owner, 21 Dec): Caputo Nuvola 48 h on a 20 h 45 plan.
  const nv = D.durationEvidence(by('caputo_nuvola'), { coldH: 20.75 });
  assert.equal(nv.kind, 'published-long'); assert.equal(nv.green, false);
  assert.equal(D.durationBadge(nv, { coldH: 20.75 }, 'en').text, 'Published for 48\u00a0h in the fridge; your plan has 20\u00a0h\u00a045');
  assert.equal(D.durationBadge(nv, { coldH: 20.75 }, 'fr').text, 'Publié pour 48\u00a0h au froid\u202f; votre planning en prévoit 20\u00a0h\u00a045');
  assert.doesNotMatch(D.durationBadge(nv, { coldH: 20.75 }, 'en').text + D.durationBadge(nv, { coldH: 20.75 }, 'fr').text, /Fine|Convient|less|moins|longer|plus long/);
  assert.deepEqual(D.durationBadge(D.durationEvidence(by('gmp_t65'), { coldH: 17, preferment: 'poolish' }), { coldH: 17, preferment: 'poolish' }, 'en'), { text: 'Published for a direct dough, not a poolish', green: false });
  // Mill contradictions never read green for a longer plan: Caputo Pizzeria (8–12 h). Round 89: Polselli's hours are an
  // importer's, so Classica and Vivace read as estimates from W (never "The mill gives").
  for (const [id, h] of [['polselli_classica', 17], ['polselli_vivace', 24]]) assert.equal(D.durationEvidence(by(id), { coldH: h }).kind, 'estimated', id);
  for (const [id, h] of [['caputo_pizzeria', 27], ['caputo_pizzeria', 17]]) {
    const ev = D.durationEvidence(by(id), { coldH: h });
    assert.equal(ev.kind, 'total-short', `${id} ${h}`); assert.equal(ev.green, false);
  }
  assert.equal(D.durationBadge(D.durationEvidence(by('caputo_pizzeria'), { coldH: 27 }), { coldH: 27 }, 'en').text, 'The mill gives 8–12\u00a0h; your plan is longer');
  assert.equal(D.durationBadge(D.durationEvidence(by('caputo_pizzeria'), { coldH: 27 }), { coldH: 27 }, 'fr').text, 'Le moulin indique 8–12\u00a0h\u202f; votre planning est plus long');
  // Details: the conflict in the mill's own words; the published hours with their source.
  const pz = D.durationDetailLines(by('caputo_pizzeria'), 'en').find(l => l.kind === 'conflict');
  assert.equal(pz.text, 'The mill gives 8–12\u00a0h of rising; its product page also says “long-rising doughs”.');
  assert.equal(D.durationDetailLines(by('caputo_pizzeria'), 'fr').find(l => l.kind === 'conflict').text, 'Le moulin indique 8–12\u00a0h de pousse\u202f; sa page produit parle aussi de «\u00a0pâtes à longue maturation\u00a0».');
  assert.deepEqual(D.durationDetailLines(by('gmi_pizza_moderna'), 'en').map(l => l.text), ['Fridge up to 48\u00a0h', 'Room temperature 8–12\u00a0h']);
  assert.ok(D.durationDetailLines(by('caputo_saccorosso'), 'en').some(l => l.kind === 'vague'));
});

test('catalogue additions carry their source and quote; the engine reads none of them', () => {
  const m = by('gmi_pizza_moderna');
  assert.equal(m.riseColdUpToH, 48); assert.equal(m.sourcing.riseColdUpToH.tier, 'mill'); assert.match(m.sourcing.riseColdUpToH.quote, /fino a 2 giorni/);
  const s = by('caputo_saccorosso');
  assert.deepEqual(s.usesPublished, ['long_cold']); assert.match(s.sourcing.usesPublished.quote, /refrigerator cells/);
  const other = by('caputo_pizzeria').sourcing.riseTotalH.other.find(o => o.phrase);
  assert.match(other.quote, /long-rising doughs/); assert.match(other.source, /professional-pizzeria/);
  for (const f of ['app/utils.ts', 'app/data.ts', 'app/components/SchedulePicker.tsx']) assert.doesNotMatch(read(f), /riseColdUpToH|usesPublished|durationEvidence/, f);
});

test('the list: two chips; groups in order; the show-all row; the empty verified group; no chip, no duration tags', () => {
  for (const locale of ['en', 'fr']) {
    const fr = locale === 'fr';
    const none = browse(locale, {});
    assert.equal((none.match(/data-rise-chip=/g) || []).length, 2);
    assert.ok(!none.includes('data-rise-chip="day"'), 'Same day is gone');
    assert.ok(text(none).includes(fr ? 'Combien de temps au frigo\u00a0?' : 'How long in the fridge?'));
    assert.ok(!none.includes('data-fit-kind="estimated'), 'no estimate shown without a chip or a plan');
    const ov = browse(locale, { band: 'overnight' });
    assert.ok(text(ov).includes(fr ? 'Durée publiée pour une nuit au froid (16)' : 'Published for a night in the fridge (16)')); // round 89: 17 → 16
    assert.ok(text(ov).includes(fr ? 'Afficher tous les résultats (339)' : 'Show all results (339)')); // round 89: Cuoco folded
    assert.ok(!ov.includes('data-duration-group="estimated"'), 'groups 2 and 3 behind the row');
    assert.equal((ov.match(/data-fit-kind="published"/g) || []).length, 16);
    // A plan: the tag reads against the dough's fridge hours; no "Fine for this plan" and no mix-to-bake hours.
    const plan = browse(locale, { planColdH: 27 });
    assert.doesNotMatch(plan, /Fine for this plan|Convient à ce planning/);
  }
  const browser = read('app/components/FlourCatalogueBrowser.tsx');
  assert.doesNotMatch(browser, /riseBand\(|planFit\(|planSummary/);
  assert.match(read('app/[locale]/page.tsx'), /planColdH=\{recipeGenerated && eatTime && schedule \? schedule\.totalColdHours : null\}/);
  assert.equal(D.durationNoMatch('overnight', 'fr'), 'Aucune correspondance vérifiée pour une nuit au froid');
  assert.deepEqual(D.durationShowAll('T65', 20, 'en'), ['Show all T65 results (20)', 'Show all (20)']);
  assert.deepEqual(D.durationShowAll('T65', 20, 'fr'), ['Afficher tous les résultats T65 (20)', 'Tout afficher (20)']);
});
