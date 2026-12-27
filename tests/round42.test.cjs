// 4 Dec 2026 round 42 (CLAUDE.md, round 42): eight UX simplifications, weight first with Cups, an unapplied Adjust edit
// never survives a reload, and a suggested levain bake keeps the plan it was found with.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
require('./load-production.cjs');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const guide = read('app/components/BakeGuide.tsx');
const picker = read('app/components/SchedulePicker.tsx');
const page = read('app/[locale]/page.tsx');
const out = read('app/components/RecipeOutput.tsx');
const pref = read('app/components/PrefermentPicker.tsx');
const shop = read('app/components/ToppingSelector.tsx');

test('1: one row of quiet chips under the step (Why, Tips, Ask), one panel at a time, chips only with content', () => {
  // Round 84 (owner): no Why chip; its reasons are clauses of their lines.
  assert.doesNotMatch(guide, /label: fr \? 'Pourquoi' : 'Why'/);
  assert.match(guide, /label: fr \? 'Astuces' : 'Tips'/);
  assert.match(guide, /label: fr \? 'Poser une question' : 'Ask about this step', name: fr \? 'Poser une question sur cette étape' : 'Ask about this step'/); // Round 114: words, not a chip
  // Round 82: the counts may be the page's (one chip row for a page of several cards).
  assert.doesNotMatch(guide, /footerCounts\.why > 0 \?/);
  assert.match(guide, /footerCounts\.tips > 0 \?/);
  assert.match(guide, /onTap=\{\(\) => setFooterPanel\(p => p === c\.kind \? null : c\.kind\)\}/);
  assert.match(guide, /aria-pressed=\{on\}/);
  assert.match(guide, /minHeight: 44, minWidth: 44/);
  // The fold times stay on the collapsed row only.
  assert.match(guide, /overview && overviewNote && !\(open && noteClosedOnly\)/);
  assert.match(guide, /noteClosedOnly overviewNote=\{<>\{schedule\.availabilityActions\?\.filter\(a=>a\.id\.startsWith\('fold-'\)\)/); // round 56: and the readiness cue while rising
  // The step's own text for Maestro leaves the footer out.
  assert.match(guide, /\[data-step-footer\], \[data-step-panel\]/);
});

test('2: the clash sheet counts the steps, lists them behind See which, and has one way back', () => {
  assert.match(picker, /\? \(isFr\?`\$\{simpleConflicts\.length\} étapes tombent \$\{during\}\.`:`\$\{simpleConflicts\.length\} steps fall \$\{during\}\.`\)/);
  // Round 69 (03): the summary names the count, "See the 4 steps".
  assert.match(picker, /\{isFr\?`Voir les \$\{simpleConflicts\.length\} étapes`:`See the \$\{simpleConflicts\.length\} steps`\}/);
  assert.doesNotMatch(picker, /data-choose-another-time|'Choisir une autre heure'/);
  assert.match(picker, /\{isFr\?'Retour à l’heure de cuisson':'Back to the bake time'\}/);
  // Round 68 (03): an option's second line is its first commitment, "Start Fri 18 Dec · 9:15pm" / « Début … ».
  // Round 71: with its date always (fmtCardDT), the bake day included.
  assert.match(picker, /isFr\?`Début \$\{fmtCardDT\(firstStep\?\?/);assert.match(picker, /:`Start \$\{fmtCardDT\(firstStep\?\?/);
  const bw = require('../app/utils/busyWords.ts');
  assert.equal(bw.busyWhen({ labels: ['Work · Fri'], fr: false, workHours: { from: '09:00', to: '18:00' } }), 'in your weekday daytime (9am–6pm)');
  assert.equal(bw.busyWhen({ labels: ['Work · Fri'], fr: true, workHours: { from: '09:00', to: '18:00' } }), 'pendant vos journées en semaine (9h–18h)');
});

test('3: busy times are one row of toggle chips; the weekday chip is the question, asked once and saved', () => {
  assert.match(picker, /'Quand ne pouvez-vous pas vous occuper de la pâte \?':'When can\\u2019t you touch the dough\?'/);
  assert.match(picker, /\$\{isFr\?ASLEEP\.fr:ASLEEP\.en\} \$\{hoursRange/);
  assert.match(picker, /\$\{isFr\?'Journées en semaine':WEEKDAY_DAYTIMES\.en\} \$\{hoursRange/);
  assert.match(picker, /\{isFr\?'\+ Ajouter':'\+ Add'\}/);
  assert.match(picker, /`Edit hours for \$\{kind==='sleep'\?'Asleep':'Weekday daytimes'\}`/);
  assert.match(picker, /if\(!workAnswered&&!isWorkActive\)\{answerWeekday\(true\);return;\}/);
  assert.match(picker, /We keep every hands-on step out of these times\. Repeating times are saved for next time\./);
  // Another bake's chip only when it overlaps this bake's window.
  assert.match(picker, /all\.some\(b => b\.label === block\.label && \+b\.to > \+blockerWindowStart && \+b\.from < \+pendingEatTime\)/);
  // Stored labels unchanged.
  assert.match(picker, /label\.startsWith\('Work · '\)/);
  assert.match(picker, /label\.endsWith\(' night'\)/);
  assert.doesNotMatch(picker, /data-weekday-ask|data-weekday-yes|data-weekday-no/);
});

test('4: Your plan carries its links as header chips; the weekday line is one short question', () => {
  // Round 64 (owner): the Recipe's plan is "Key times" / « Horaires clés ».
  assert.match(page, /\{fr\?'Horaires clés':'Key times'\}/);
  // Round 43: the Bake Line shows every row, so the "All steps" chip is gone.
  // Round 114: "All steps" is the strip's own button on a step (`stepStrip`), not a chip of the Recipe's plan.
  assert.match(page, /fr\?'Changer les heures':'Change times'/);
  // Round 52 (4): the weekday question is gone (it asked about a busy time never switched on).
  assert.doesNotMatch(page, /Free then\? /);
});

test('5: + Formula chip for Simple sourdough; the yeast row reads weight · spoon with a "?"', () => {
  assert.match(out, /simpleSourdough && chip\(formulaOn, fr \? 'Formule' : 'Formula', fr \? 'Afficher la formule complète' : 'Show the whole formula'/);
  assert.match(out, /aria-label=\{locale === 'fr' \? 'Comment mesurer la levure' : 'How to measure the yeast'\}/);
  // Round 48 (3): with Cups on, a dose no spoon reaches reads as a dilution in spoons.
  assert.match(out, /const yeastSub = yeastInfo \? \(yeastSpoon \|\| spoonDilutionFor\(yeastInfo\.convertedGrams,yeastInfo\.yeastType\) \|\| undefined\) : undefined;/);
  // Round 71: the other yeasts' amounts moved to the yeast sheet, opened from the type's name.
  assert.doesNotMatch(out, /'Avec une autre levure : ' : 'With another yeast: '/);
  // A preferment's stage keeps its own weighing disclosure; the direct dough's row has the "?".
  assert.doesNotMatch(out, /setWeighOpen/);
});

test('6: the preferment reads its flour share and storage quietly, with Adjust and Change', () => {
  assert.match(pref, /fr \? `Farine dans \$\{selected === 'biga' \? 'la biga' : 'le poolish'\} ` : `Flour in the \$\{selected\} `/);
  assert.match(pref, /\{fr \? 'Régler' : 'Adjust'\}/);
  assert.match(pref, /fr \? `Où \$\{selected === 'biga' \? 'elle' : 'il'\} fermente : ` : 'Where it ferments: '/);
  assert.match(pref, /\{fr \? 'Changer' : 'Change'\}/);
  assert.match(page, /fr\?'selon votre planning':'we choose for your timing'/);
});

test('7: Fine-tune opens on Hydration, Salt and Yeast; the rest from chips', () => {
  // Round 45 (5): the fourth chip reads "Fridge" / « Frigo » so the row fits 320 px; its name keeps the full phrase.
  for (const [en, fr] of [['Oil', 'Huile'], ['Sugar', 'Sucre'], ['Water', 'Eau'], ['Fridge', 'Frigo']])
    assert.match(page, new RegExp(`label:fr\\?'${fr}':'${en}'`));
  assert.match(page, /const showOil = oilAllowed && \(\(style\?\.oil \?\? 0\)>0/);
  assert.match(page, /const showTemps = !!ftOpen\.temps \|\| targetDoughTemp!==undefined \|\| wastePct!==undefined \|\| fridgeTemp!==6 \|\| fridgeTimeH!==undefined/);
});

test('8: the pantry group under the buy list and the names control in the header', () => {
  assert.match(shop, /`Vous les avez peut-être \(\$\{pantry\.length\}\)` : `You may have these \(\$\{pantry\.length\}\)`/);
  // Round 95 (owner: the country is what it sets): the control reads, "Ingredient names: Singapore" / « Noms des ingrédients : Singapour ».
  assert.match(shop, /`Pays des courses\$\{NNBSP\}: \$\{currentLocationLabel\}` : `Where you shop: \$\{currentLocationLabel\}`\}<Chevron/ /* round 114: a drawn arrow */);
  assert.doesNotMatch(shop, /you may have it|vous l’avez peut-être'/);
});

test('9: weight first with Cups on: shopping yeast, Use now, the starter card', () => {
  const { doughShoppingItems } = require('../app/lib/doughShopping.ts');
  const recipe = { flour: 600, salt: 17, oil: 20, yeast: { convertedGrams: 1.2, yeastType: 'instant' } };
  const none = doughShoppingItems({ recipe, yeastType: 'instant', locale: 'en', flourName: 'Flour', simple: true, measure: 'noScale' });
  assert.match(none.find(i => i.tickKey === 'dough_2').hint, /^you’ll use 1\.2.g · ≈ ⅜.tsp/); // round 106: the ⅛ teaspoon grid (was a heaped ⅓ tsp)
  assert.match(guide, /return \{ value: weight, sub: vol \};/);
  assert.match(out, /const jarAmount = \(g: number\) => noScale \? `\$\{g\} g \(≈ \$\{starterCups/);
});

test('10: an open, unapplied Adjust is saved as the bake before it', () => {
  assert.match(page, /const adjusting = adjustOpen \? adjustRef\.current : null;\n    if \(adjusting && !adjusting\.finishing\) \{/);
});

test('11: a suggested bake found with a raised levain keeps that raise when chosen', () => {
  assert.match(picker, /const pct=candidate\.cool\?candidate\.cool\.pct:candidate\.levers\?\.pct\?\?null;appliedLeverRef\.current=pct!=null\?\{bake:\+candidate\.bake,pct\}:null;/); // round 115: or a cool kitchen's plan's own %
  assert.match(picker, /const mayRaise=\(pct:number,ratios:number\[\]\)=>pct===leverPct\|\|!!canRaiseStarterPct\?\.\(pct,ratios\);/);
  assert.equal((picker.match(/if\(!mayRaise\(pct,ratios\)\)break;/g) || []).length, 2);
  // The path harness can read the plan's own feed-to-mix hours, as the page's canRaiseStarterPct does.
  assert.match(read('tests/roundtrip/path-entry.tsx'), /sc\.feedToMixLive\?liveFeedToMixH:undefined/);
});

test('home rows: the name may wrap to two lines beside its time; no arrow beside ⋯', () => {
  // Round 67 (13): two set lines, the bake and its quantity, then the next step and its time (each one line, never cut mid-time).
  // Round 94 (owner design): the card's first line is the time and the step, never cut; the name line shortens.
  // Round 114: the card's first line is the time, the second the step; the name line is its own.
  assert.match(page, /data-home-time className=\{began \? 'bh-home-question' : 'bh-home-time'\}/);
  assert.doesNotMatch(page, /<span aria-hidden="true" style=\{\{flexShrink: 0, marginLeft: 'auto'\}\}>→<\/span><\/button>/);
});
