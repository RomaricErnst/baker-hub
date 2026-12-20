// 7 Dec 2026 round 51 (CLAUDE.md, round 51): the owner's review of the equipment, flour and rise chips, and two engine
globalThis.__bhSearchSync=true; // round 56: a replan's plan is read at once here (in the app it runs in slices)
// items carried from round 50 (the suggestion search's budget, the revival take-out in the clock night).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
require('./load-production.cjs');
const ts = require('typescript');
// The flour catalogue imports JSON by default: transpile with esModuleInterop (this file only).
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
const page = read('app/[locale]/page.tsx');
const picker = read('app/components/SchedulePicker.tsx');
const DecisionList = require('../app/components/DecisionList.tsx').default;
const FlourPicker = require('../app/components/FlourPicker.tsx').default;
const { riseChipLabel, riseFitText, riseNote } = require('../app/utils/riseBand.ts');
const messages = { en: require('../messages/en.json'), fr: require('../messages/fr.json') };
const intl = (locale, el) => renderToStaticMarkup(React.createElement(NextIntlClientProvider, { locale, messages: messages[locale], timeZone: 'Asia/Singapore' }, el));
const text = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('1: why a card is preselected is a tag on the ticked card only; the Kneading panel has no oven line', () => {
  const options = [{ id: 'hand', image: '', title: 'Hand knead', tagline: 'By hand' }, { id: 'stand', image: '', title: 'Stand mixer', tagline: 'Hook' }];
  const html = renderToStaticMarkup(React.createElement(DecisionList, { options, selectedId: 'hand', selectedTag: 'As last time', onSelect() {} }));
  assert.equal((html.match(/data-carry-tag/g) || []).length, 1);
  // The card is named by its option first (the tag follows the title in the reading order, drawn above it: order -1).
  assert.ok(html.indexOf('Hand knead') < html.indexOf('As last time') && html.indexOf('As last time') < html.indexOf('Stand mixer'));
  assert.match(html, /order:-1/);
  // Another card ticked: no tag anywhere (the page passes the tag only while the carried value is the one ticked).
  assert.doesNotMatch(renderToStaticMarkup(React.createElement(DecisionList, { options, selectedId: '', selectedTag: 'As last time', onSelect() {} })), /data-carry-tag/);
  assert.match(page, /const ovenCarryTag = ovenPicked && carriedEquip\.oven && carriedEquip\.oven === ovenType \?/);
  assert.match(page, /const mixerCarryTag = mixerPicked && carriedEquip\.mixer && carriedEquip\.mixer === mixerType \?/);
  assert.doesNotMatch(page, /'Change oven'|'Modifier le four'/);
  // No floating carry line left (equipment, yeast, preferment, starter): every carryNote sits on a ticked card.
  assert.doesNotMatch(page, /<p data-(equipment-profile|yeast-last|pref-preset|starter-last)/);
  assert.match(page, /selectedTag=\{lastYeastShown && yeastPicked && yeastType === lastYeastShown \? carryNote\(fr,'last'\) : null\}/);
  assert.match(page, /selectedTag=\{prefPresetWhy&&prefermentChosen\?/);
  assert.match(page, /lastStarterAnswer===answer&&simpleStarterAnswer===answer&&<span data-starter-last data-carry-tag/);
});

const B = (f1, w1, name, extra = {}) => ({ flour1: f1, flour2: null, ratio1: 100, w1, wOverride: w1, w1Source: 'typical', brandProduct: name, ...extra });
const blend = { ...B('pizza00', 280, 'Caputo Nuvola'), flour2: 'manitoba', ratio1: 88, w2: 370, w2Source: 'typical', customFlour2Name: 'Caputo Manitoba Oro' };
const recent = [{ key: 'k1', blend, last: Date.parse('2026-12-06T11:00Z'), uses: 1 }, { key: 'k2', blend: B('pizza00', 270, 'Caputo Pizzeria'), last: Date.parse('2026-11-22T11:00Z'), uses: 2 }];
const flourPage = (locale, props) => intl(locale, React.createElement(FlourPicker, { onBlendChange() {}, bakeType: 'pizza', mode: 'custom', styleKey: 'neapolitan', ...props }));

test('2: one flour page: the baker\'s flours, then "Or choose another" with the search; blend actions on the ticked card', () => {
  for (const locale of ['en', 'fr']) {
    const fr = locale === 'fr';
    const html = flourPage(locale, { blend, chosen: true, recent });
    const t = text(html);
    assert.match(html, /data-flour-list/);
    assert.match(html, /data-flour-search-title/);
    assert.ok(t.includes(fr ? 'Remplacer le mélange' : 'Replace blend')); // round 86 (D): the heading by situation (a blend is selected)
    assert.ok(html.indexOf('data-flour-list') < html.indexOf('type="search"'), 'cards before the search');
    for (const gone of ['data-another-flour', 'data-make-blend', 'data-flour-now', 'data-flour-back', 'data-flour-page-title']) assert.ok(!html.includes(gone), gone);
    assert.ok(!t.includes(fr ? 'Votre farine pour l’instant' : 'Your flour now'));
    // The ticked blend card offers "Change the blend"; only one card carries an action.
    assert.equal((html.match(/data-change-blend="change"/g) || []).length, 1);
    assert.ok(t.includes(fr ? 'Modifier le mélange' : 'Change the blend'));
    // A single flour ticked: "Blend with another flour".
    const single = flourPage(locale, { blend: B('pizza00', 270, 'Caputo Pizzeria'), chosen: true, recent });
    assert.equal((single.match(/data-change-blend="start"/g) || []).length, 1);
    assert.ok(text(single).includes(fr ? 'Mélanger avec une autre farine' : 'Blend with another flour'));
    // A flour picked below (not among the last picks) is the ticked card at the top.
    const picked = flourPage(locale, { blend: B('bread', 300, 'King Arthur Bread Flour'), chosen: true, recent });
    const firstCard = picked.slice(picked.indexOf('data-flour-card'));
    assert.match(firstCard.slice(0, 2000), /data-selected="true"/);
    assert.ok(firstCard.indexOf('King Arthur Bread Flour') < firstCard.indexOf('Caputo Pizzeria'));
    // A first-timer: the search part alone, the style's default named once by its full name.
    const first = flourPage(locale, { blend: { flour1: 'pizza00', flour2: null, ratio1: 100 }, chosen: false, recent: [] });
    assert.ok(!first.includes('data-flour-list')); assert.ok(text(first).includes(fr ? 'Choisir une farine' : 'Choose flour')); // round 86 (D)
    assert.match(first, /type="search"/);
    assert.equal((first.match(/data-flour-default/g) || []).length, 1);
    // The catalogue shows a few suggestions and "View all" on its heading (round 86, D; it was "Show all flours" under the list).
    assert.ok(text(html).includes(fr ? 'Tout voir ›' : 'View all ›'));
  }
});

test('3: short rise chips; "Your plan" only with a recipe\'s plan, said under the chips', () => {
  assert.deepEqual(['day', 'overnight', 'days'].map(b => riseChipLabel(b, 'en')), ['Same day', 'Overnight', '2–3 days']);
  assert.deepEqual(['day', 'overnight', 'days'].map(b => riseChipLabel(b, 'fr')), ['Dans la journée', 'Une nuit', '2–3 jours']);
  // The fridge stays in the note and in each flour's fit line.
  assert.match(riseNote('overnight', 'en'), /a night in the fridge/);
  assert.match(riseFitText('days', 'fr'), /2–3 jours au frigo/);
  for (const locale of ['en', 'fr']) {
    const none = flourPage(locale, { blend, chosen: true, recent, planColdH: null });
    assert.ok(!none.includes('data-rise-plan'));
    // Round 55 (owner): no "Your plan" line and no rise preselected: each card's tag reads against the plan.
    const plan = flourPage(locale, { blend, chosen: true, recent, planColdH: 20 });
    assert.equal((plan.match(/data-rise-plan/g) || []).length, 0);
    // Round 87 (owner C): each card reads against the dough's fridge hours, an estimate in grey (no green "Fits your overnight plan").
    assert.ok(text(plan).includes(locale === 'fr' ? 'Devrait tenir ce planning (estimation)' : 'Estimated to hold this plan'));
  }
  assert.match(page, /planColdH=\{recipeGenerated && eatTime && schedule \?/);
});

test('4: the same day\'s levers never use up the default search\'s budget', () => {
  assert.match(picker, /if\(sink\)sink\.phase='levers';\n      sameDayLever=yield\* leverOnDay\(0,found\[0\]\);/);
  assert.match(picker, /if\(inLevers&&worked>budget\)sink\.stopLevers=true;\n      const counted=worked-leverWork;\n[\s\S]{0,400}?if\(\(counted>budget\|\|worked>2\*budget\)&&!\(nothingYet&&worked<=4\*budget\)\)\{/); // round 70 (6)
  assert.match(picker, /!lever&&!sink\?\.stopLevers;/);
});

test('5: a revival refresh is never taken out in the clock night without a declared night', () => {
  assert.match(picker, /const ownNight = !!revivalBlocks\?\.some\(b => \(b\.label \?\? ''\)\.endsWith\(' night'\)\);/);
  assert.match(picker, /if \(!ownNight && takeOutInNight\(ideal\)\) \{/);
});
