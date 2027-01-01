// 6 Dec 2026 round 47 (CLAUDE.md, round 47): guidance after the recipe and on bake day. Display only: plans unchanged.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
require('./load-production.cjs');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const page = read('app/[locale]/page.tsx');
const guide = read('app/components/BakeGuide.tsx');
const status = read('app/components/BakeStartStatus.tsx');
const picker = read('app/components/FlourPicker.tsx');
const { formatCountdown } = require('../app/utils/duration.ts');
const { planChanges, PLAN_CHANGES_SHOWN } = require('../app/utils/planChanges.ts');
const { bakeTitleName } = require('../app/utils/bakeTitle.ts');
process.env.TZ = process.env.TZ || 'UTC';

test('1: "Next step" follows the clock, names the step and its time, never ticks', () => {
  // Round 48 (2): measured against the step the bar names (barStep); an over step is never named.
  // Round 50 (3, owner): the clock's due action, never the open card; "Then" when the due step is the open card.
  // Round 81, retired: the section footer of rounds 46–76 (the code this pinned) is gone; Preparation (round 78) and Baking & serving (round 81) are direct guides, their bar is ‹ Previous / Next ›. assert.match(guide, /const due: Due \| null = guideMark/);
  // Round 76 (B): the rule is one helper, `dueNowAt`, read by the header too.
  // Round 81, retired: the section footer of rounds 46–76 (the code this pinned) is gone; Preparation (round 78) and Baking & serving (round 81) are direct guides, their bar is ‹ Previous / Next ›. assert.match(guide, /const dueNow = dueNowAt\(target\.at, exactFold, now\);/); // round 55: Now when the bar says it // round 52 (1): no "Then" on the due card
  // The label carries the step's name and time; short name when it does not fit. Round 76 (owner: one line): "Now ↓" /
  // "Next step ↓" only when even the step's short name alone does not fit at 320 px; the accessible name keeps it all.
  // Round 81, retired: the section footer of rounds 46–76 (the code this pinned) is gone; Preparation (round 78) and Baking & serving (round 81) are direct guides, their bar is ‹ Previous / Next ›. assert.match(guide, /const full = `\$\{lead\}\$\{colon\}\$\{title\}\$\{when \? ` · \$\{when\}` : ''\} ↓`;/);
  // Round 81, retired: the section footer of rounds 46–76 (the code this pinned) is gone; Preparation (round 78) and Baking & serving (round 81) are direct guides, their bar is ‹ Previous / Next ›. assert.match(guide, /const short = `\$\{lead\}\$\{colon\}\$\{barStepTitle\(title\)\}/);
  // Round 76 (A): one line (the time kept to the last); Baking & serving's own button keeps two.
  // Round 81, retired: the section footer of rounds 46–76 (the code this pinned) is gone; Preparation (round 78) and Baking & serving (round 81) are direct guides, their bar is ‹ Previous / Next ›. assert.match(guide, /<FitCta lines=\{1\}/);
  // It only opens the step (navigateGuideStep), never a completion.
  const call = guide.slice(guide.indexOf('<FitCta lines={1}'), guide.indexOf('<FitCta lines={1}') + 900);
  // Round 81, retired: the section footer of rounds 46–76 (the code this pinned) is gone; Preparation (round 78) and Baking & serving (round 81) are direct guides, their bar is ‹ Previous / Next ›. assert.match(call, /onClick=\{\(\) => \{ foldScrollRef\.current = foldId; if \(openHereTarget && !foldId\) \{ document\.getElementById\(`bake-step-\$\{go\}`\)\?\.scrollIntoView\(\{ block: 'start' \}\); return; \} navigateGuideStep\(go\); \}\}/) /* round 65 */;
  assert.doesNotMatch(call, /onDone|toggleStepCompletion|setDoneSteps/);
});

test('2: countdowns beyond 48 h read in days', () => {
  assert.equal(formatCountdown(136, 'en'), '5 days 16 h');
  assert.equal(formatCountdown(136, 'fr'), '5 j 16 h');
  assert.equal(formatCountdown(146.75, 'en'), '6 days 3 h');
  assert.equal(formatCountdown(72, 'en'), '3 days');
  assert.equal(formatCountdown(47.5, 'en'), '47 h 30');
  assert.equal(formatCountdown(5.5, 'fr'), '5 h 30');
  // Every "in …" countdown goes through it.
  assert.match(guide, /const left = formatCountdown\(/);
  assert.match(read('app/utils/bakeLine.ts'), /const left = formatCountdown\(/);
  assert.match(read('app/components/SchedulePicker.tsx'), /is \$\{formatCountdown\(awayH,lang\)\} away/);
  assert.doesNotMatch(page, /your (?:mix|bake) is in \$\{bakerHours\(/);
});

test('2: one line under Your plan: shop, then the first step; Starts soon folded in (one line, never two)', () => {
  // Round 83: the cue's words are the Shopping list row's time part (`planCue`); planCueView keeps the starter lines.
  assert.match(page, /const planCue=\(\(\)=>\{/);
  // Round 48 (5): a day and a reason ("Shop before Thu evening: first step …").
  // Round 50 (6): "Shop by Monday evening (first step: Tuesday 7:45pm, kneading)".
  // Round 76 (owner): one named link, "Shopping list · Shop by Thu evening ›" (the destination first).
  assert.match(page, /`Shop by \$\{short\} evening`/);
  // Round 64 (owner): the "(first step: …)" part is gone; the first key time says it.
  assert.doesNotMatch(page, /première étape : \$\{stepWhen\}/);
  // Round 76: "Starts soon: …" is gone (Start Dough's "in 1 h 30" says it); "Shopping list · Check ingredients ›".
  assert.doesNotMatch(page, /Starts soon: first step/);
  assert.doesNotMatch(page, /startsSoonView/);
  assert.equal((page.match(/cue=\{planCueView\}/g) || []).length, 2);
});

const SGT = s => Date.parse(s + '+08:00');
const snap = (o = {}) => ({
  steps: [
    { key: 'mix', label: 'Start Dough', at: SGT('2026-12-12T10:30') },
    { key: 'folds', label: 'Stretch & fold', at: SGT('2026-12-12T11:15') },
    { key: 'fridge-in', label: 'Refrigerate the dough balls', at: SGT('2026-12-12T13:00') },
    { key: 'take-out', label: 'Take the dough out of the fridge', at: SGT('2026-12-13T10:45') },
  ], bake: SGT('2026-12-13T12:30'), yeastG: 1.2, fridgeH: 21.75, ...o,
});

test('3: changes are named, before → after: the moved steps, the fridge and the yeast', () => {
  process.env.TZ = 'Asia/Singapore';
  const before = snap();
  const after = snap({ steps: before.steps.map(s => s.key === 'mix' ? { ...s, at: SGT('2026-12-12T08:15') } : s.key === 'folds' ? { ...s, at: SGT('2026-12-12T09:00') } : s), yeastG: 1.3, fridgeH: 19.75 });
  const list = planChanges(before, after, 'en');
  assert.deepEqual(list.map(c => c.kind), ['step', 'fridge', 'yeast', 'step']);
  assert.match(list[0].text, /^Start Dough Sat 8:15am \(was 10:30am\)$/);
  assert.equal(list[1].text, 'fridge 19¾ h (was 21¾ h)');
  assert.equal(list[2].text, 'yeast 1.3 g (was 1.2 g)');
  assert.equal(PLAN_CHANGES_SHOWN, 2); // round 124: two, the rest one tap away
  const fr = planChanges(before, after, 'fr');
  assert.match(fr[0].text, /^Start Dough sam\. 8h15 \(au lieu de 10h30\)$/);
  assert.equal(fr[1].text, 'frigo 19¾ h (au lieu de 21¾ h)');
  // A plan that drops the fridge says it in words.
  assert.equal(planChanges(before, snap({ fridgeH: 0 }), 'en').find(c => c.kind === 'fridge').text, 'no fridge (was 21¾ h)');
  assert.equal(planChanges(before, snap({ fridgeH: 0 }), 'fr').find(c => c.kind === 'fridge').text, 'sans frigo (au lieu de 21¾ h)');
  assert.equal(planChanges(snap({ fridgeH: 0 }), before, 'en').find(c => c.kind === 'fridge').text, 'fridge 21¾ h (none before)');
  // Nothing moved: nothing said.
  assert.deepEqual(planChanges(before, snap(), 'en'), []);
  // A bake moved is named first.
  const moved = planChanges(before, snap({ bake: SGT('2026-12-13T13:00') }), 'en');
  assert.equal(moved[0].text, 'Bake Sun 1:00pm (was 12:30pm)');
});

test('3: the line shows three, then "and 2 more"; one base, frozen when the change begins', () => {
  assert.match(page, /fr\?`et \$\{more\} de plus`:`and \$\{more\} more`\}<Chevron/ /* round 114: a drawn arrow */);
  assert.match(page, /setChangeBase\(acceptedSnapRef\.current\);\n        const moved = acceptedPlanMove\(/);
  // Round 113: one place says what a record moved (`applyRecord`), a preferment's or a mix's, never a tap's.
  assert.match(page, /if\(o\.say&&recipeGenerated\)\{setChangeBase\(acceptedSnapRef\.current\);setPlanMoved/);
  assert.equal((page.match(/say:!tap&&!onPlan/g) || []).length, 3);
  assert.match(page, /if\(planSettled&&!planRegenPending\.current&&currentPlanSnap\)acceptedSnapRef\.current=currentPlanSnap;/);
  // Preparation shows no half-updated plan before Update recipe.
  assert.match(page, /destination==='protocol'&&protocolView==='dough'&&!\(recipeGenerated&&protocolStale\)/);
});

test('3: the automatic name takes the bake hour (round 55: it follows a moved bake unless named)', () => {
  // Round 68 (owner, item 08): the style names a pizza bake; the hour no longer does (nameHour kept for old bakes).
  assert.equal(bakeTitleName('pizza', 'neapolitan', 4, 12, false, 'Classic Neapolitan'), 'Classic Neapolitan');
  // Round 55 (Montréal): the automatic name follows the bake's hour each time the recipe is made, unless named.
  assert.match(page, /if \(eatTime && !bakeName\.trim\(\) && \(nameHour === undefined \|\| recipeGenerated\)\) setNameHour\(eatTime\.getHours\(\)\);/);
  assert.match(page, /nameHour \?\? \(eatTime \? eatTime\.getHours\(\) : undefined\)/);
  assert.match(read('app/components/BakeJournal.tsx'), /entry\.session\?\.nameHour/);
});

test('4: no scale: feeds, Use now and the shopping list carry cups; no "Weigh" when Cups is on', () => {
  assert.match(guide, /\+\(measure === 'noScale' \? feedCups\(eventSeed, eventPart\) : ''\)/);
  assert.match(guide, /\['water','milk','salt','oil','sugar','butter','flour','starter'\] as const/);
  assert.match(page, /row\.id === 'starter_feed_flour' \? 'flour'/);
  // Round 69 (04): the hint joins the cups and the shared feed's part.
  assert.match(page, /const hint = \[vol \? vol\.charAt\(0\)\.toLowerCase\(\) \+ vol\.slice\(1\) : null, share, jarSeedHint\]/);
  assert.match(page, /tickKey: 'dough_starter_feeds', name: starterFeedFlourName, amount: [^\n]*hint/);
  for (const re of [/'Measure the flour and water\.'/, /'Divide the dough' : 'Weigh dough and divide'/, /'Measure each flour according/, /measure === 'noScale' \? 'Measure' : 'Weigh'/])
    assert.match(guide, re);
  assert.match(read('app/utils/panPizza.ts'), /noScale \? 'Divide the dough'/);
});

test('5: folded rows, the flour page kept, saved at once; the base flour drawn once', () => {
  assert.match(guide, /data-step-folded/);
  assert.match(guide, /folded: phase === 'preparation' && stepPhase === 'preparation' && currentStep === 0 && \(actionDone \|\|/);
  assert.match(page, /\}, \[activeStep, advancedStep, setupOverview, flourChosen, flourBlend, flourView, prefermentType, prefermentChosen, yeastType\]\);/);
  assert.match(page, /initialView=\{flourView\} onViewChange=\{setFlourView\}/);
  assert.equal((picker.match(/tag=\{isFr\?'Votre farine':'Your flour'\}/g) || []).length, 1);
});

test('6: the late question is on the step; Baking & serving opens on the bar\'s step', () => {
  assert.match(guide, /const lateHere = overview && open && !done && !started && !preview && !planPreview && !!onDoneAt && !!lateQuestion/); // round 70 (A): never in a preview
  // The late timed step is the one the list opens, so its question is in view.
  assert.match(guide, /const step = lateTimedStep \|\| \(guideMark \?/);
  assert.match(guide, /'Have you mixed the dough\?'/);
  // Round 114: the status card is gone (one button names the step due; the record is made on the step), so this is read on the step.
  // Round 60 (a): Baking & serving is a list; the bar's oven step is the one it opens (overviewOpens).
  assert.match(guide, /const step = guideMark\?\.cooking && !stepIsDone\(guideMark\.step\) \? guideMark\.step : firstPendingCooking;/);
});

test('round 47 CI: the too-close preferment sentence: whole hours, the total the sum of the parts', () => {
  assert.match(page, /const left=\(h:number\)=>h>48\?formatCountdown\(Math\.round\(h\),locale\):hours\(h\);/);
  assert.match(page, /const total=\(a:number,b:number\)=>formatDuration\(Math\.max\(1,Math\.round\(a\)\)\+Math\.max\(1,Math\.round\(b\)\),locale\);/);
  assert.match(page, /about \$\{total\(split\.prefH,split\.doughH\)\} before baking; your bake is in \$\{left\(Math\.max\(0,leftH\)\)\}\./);
});
