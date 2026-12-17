// Round 53 (7 Dec 2026): the same-day levain plan of a hot kitchen (owner: yes; research in CLAUDE.md, round 53) and the
// round-52 leftovers (a late feed's "Done just now"). Pure parts; the solver's pass and the suggestion lever are swept
// through the real picker (round 53 sweep in CLAUDE.md) and walked in tests/mobile/round53.spec.cjs.
process.env.TZ = 'Asia/Singapore';
const { test } = require('node:test');
const a = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript'), Module = require('node:module');
const resolve = Module._resolveFilename;
Module._resolveFilename = function (r, ...x) { return resolve.call(this, r.startsWith('@/') ? path.join(__dirname, '..', r.slice(2)) : r, ...x); };
const compile = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true }, fileName: f }).outputText, f);
require.extensions['.ts'] = compile; require.extensions['.tsx'] = compile;
const u = require('../app/utils.ts');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const picker = read('app/components/SchedulePicker.tsx'), page = read('app/[locale]/page.tsx'), guide = read('app/components/BakeGuide.tsx');
const about = read('app/[locale]/how-it-works/HowItWorksDetail.tsx');
const H = 3600000;
const at = s => new Date(s + '+08:00');

test('same-day levain: from 26 °C, levain styles with a cold retard only; proof bands from the sources', () => {
  a.equal(u.SAME_DAY_LEVAIN_MIN_C, 26);
  for (const style of ['pain_levain', 'sourdough']) {
    a.ok(u.sameDayLevainAllowed(style, 26), style); a.ok(u.sameDayLevainAllowed(style, 31), style);
    a.ok(!u.sameDayLevainAllowed(style, 25), `${style} 25 °C keeps its cold plan`);
  }
  // Rye levain is room-temperature already; commercial styles never take it.
  for (const style of ['pain_seigle', 'neapolitan', 'baguette', 'pain_campagne']) a.ok(!u.sameDayLevainAllowed(style, 30), style);
  // Weekend Bakery: 26 °C 1–2 h, 28 °C+ 45 min–1.5 h of room proof.
  a.deepEqual(u.sameDayProofBandH(26), { min: 1, mid: 1.5, max: 2 });
  a.deepEqual(u.sameDayProofBandH(28), { min: 0.75, mid: 1.25, max: 1.5 });
  // The window: mix, the engine's levain bulk (× the baker's starter factor), shaping, the proof band.
  const w = u.sameDayLevainWindowH('pain_levain', 30, 1, 45, 'hand', 1, 1);
  const bulk = u.sourdoughBulkH('pain_levain', 30);
  a.ok(Math.abs(bulk - 2.87) < 0.01, 'about 3 h of bulk at 30 °C (Weekend Bakery 2–3 h)');
  a.ok(Math.abs(u.sourdoughBulkH('pain_levain', 26) - 3.79) < 0.01, 'nearly 4 h at 26 °C (Weekend Bakery 3.5–4.5 h)');
  a.ok(Math.abs((w.max - w.min) - 0.75) < 1e-9 && w.min > bulk + 0.75);
  a.ok(u.sameDayLevainWindowH('pain_levain', 30, 1.2, 45, 'hand', 1, 1).min > w.min, 'less levain, longer window');
  a.equal(u.sameDayLevainWindowH('pain_levain', 25, 1, 45, 'hand', 1, 1), null);
});

test('same-day levain: buildSchedule plans it only inside its window; longer windows keep the cold', () => {
  const bake = at('2026-11-27T18:00:00');
  for (const [style, items] of [['pain_levain', 1], ['sourdough', 4]]) for (const T of [26, 28, 30, 31]) for (const ladder of ['all', 'hot']) {
    const w = u.sameDayLevainWindowH(style, T, 1, 45, 'hand', items, 1);
    const start = new Date(+bake - Math.round(w.mid * 4) / 4 * H);
    const s = u.buildSchedule(start, bake, [], T, 45, 'hand', style, items, 1, true, 1, undefined, ladder);
    a.equal(s.sameDayRoom, true, `${style} ${T}`);
    a.equal(s.totalColdHours, 0); a.equal(s.coldRetardStart, null);
    a.ok(!s.preparationInvalid, `${style} ${T} valid`);
    a.equal(s.scheduleNote, 'Same day, no fridge: your warm kitchen does the work.');
    // Shaping at the end of the engine's bulk (quarter hour), the proof to the bake inside the band.
    const proof = (+s.bakeStart - +s.finalProofStart) / H, band = u.sameDayProofBandH(T);
    a.ok(proof >= Math.max(band.min, 0.75) - 0.13 && proof <= band.max + 0.13, `${style} ${T}: proof ${proof}`);
    a.ok(Math.abs(s.bulkFermHours - u.sourdoughBulkH(style, T)) <= 0.13, `${style} ${T}: bulk ${s.bulkFermHours}`);
    // A cold plan's window (≥ 10 h) is unchanged: never the same-day plan.
    for (const h of [10, 12, 18, 30]) {
      const cold = u.buildSchedule(new Date(+bake - h * H), bake, [], T, 45, 'hand', style, items, 1, true, 1, undefined, ladder);
      a.ok(!cold.sameDayRoom, `${style} ${T} ${h} h`);
    }
  }
  // A proof shorter than the band is not a valid plan; below 26 °C a short window is not the same-day plan.
  const tooShort = u.buildSchedule(new Date(+bake - 3.5 * H), bake, [], 30, 45, 'hand', 'pain_levain', 1, 1, true, 1, undefined, 'all');
  a.ok(tooShort.sameDayRoom && tooShort.preparationInvalid);
  a.ok(!u.buildSchedule(new Date(+bake - 6 * H), bake, [], 25, 45, 'hand', 'pain_levain', 1, 1, true, 1, undefined, 'all').sameDayRoom);
});

test('same-day levain: a fallback pass after every cold pass, a last lever for suggestions, one line on the plan', () => {
  // Order in replanCurrentSchedule: established search, raised levain, the after-work hold, then the same-day pass, then S1.
  const hold = picker.indexOf('// Round 29 (B1): a counter starter with still no plan'), same = picker.indexOf('// Round 53 (owner): no plan with the style\'s cold fits'),
    s1 = picker.indexOf('// Round 27 (S1, owner: "very important"): no plan clear of the busy times at this bake');
  a.ok(hold > 0 && same > hold && s1 > same, 'same-day pass between the hold and S1');
  a.match(picker, /sameDayRef\.current=true;\s*try\{\s*probeBulkFactorRef\.current=baseFactor;\s*const sameFound=yield\* replanStarterG\(candidateBlocks,overrides\);\s*const same=yield\* sameDayOnGridG\(sameFound/); // round 56: in slices
  a.match(picker, /if\(same&&!sameDayNightSteps\(same,candidateBlocks,pendingEatTime\)\.length\)/);
  // The lever comes after the raised levain, and the sheet says it.
  a.ok(picker.indexOf('return yield* sameDay();\n  }') > picker.indexOf('for(const pct of raisedStarterPcts(kitchenTemp)){\n      yield;'));
  a.ok(picker.includes("if(levers?.sameDay)return isFr?'Le jour même, sans frigo':'Same day, no fridge';"));
  a.ok(page.includes("'Le jour même, sans frigo : votre cuisine chaude fait le travail.' : 'Same day, no fridge: your warm kitchen does the work.'"));
  a.match(page, /\{sameDayLine && <p data-same-day/);
});

test('About states the same-day plan with its numbers and sources', () => {
  const en = about.slice(0, about.indexOf('  fr: {')), fr = about.slice(about.indexOf('  fr: {')); // round 74: How it works holds the text
  a.equal(u.SAME_DAY_LEVAIN_MIN_C, 26);
  a.equal(Math.round(u.sourdoughBulkH('pain_levain', 30)), 3); a.equal(Math.ceil(u.sourdoughBulkH('pain_levain', 26)), 4);
  a.ok(en.includes('In a kitchen at 26 °C or more, when no plan with the fridge fits your bake, the levain dough can be mixed and baked the same day, all at room temperature'));
  a.ok(en.includes('about 3 hours at 30 °C, nearly 4 at 26 °C') && en.includes('45 minutes to 1½ hours of proof to the oven from 28 °C, 1 to 2 hours below'));
  a.ok(en.includes('Weekend Bakery and The Perfect Loaf') && en.includes('Hamelman'));
  a.ok(fr.includes('Dans une cuisine à 26 °C ou plus, quand aucun planning avec le frigo ne tient avant votre cuisson, la pâte au levain peut être pétrie et cuite le jour même'));
  a.ok(fr.includes('environ 3 heures à 30 °C, presque 4 à 26 °C') && fr.includes('45 minutes à 1 h 30 d’apprêt jusqu’au four dès 28 °C, 1 à 2 heures en dessous'));
  a.doesNotMatch(about, /never skips the fridge|ne se passe jamais du frigo/);
});

test('round 52 leftover: a late "Done just now" feed keeps the 5-minute time it said, its amounts, and says the mix stays', () => {
  // The label and the record share the 5-minute grid.
  a.match(guide, /const shownNow=finishLeadMs!==undefined\?tappedAt:five\(tappedAt\);/);
  a.ok(guide.includes('`Done just now · ${formatClock(new Date(shownNow),locale)}`'));
  a.ok(read('app/components/StarterFeedStatus.tsx').includes('onFed(Math.min(Date.now(),five))'));
  // The done step: its recorded time instead of the plan's, its amounts as done, and one line when nothing else moved.
  a.match(guide, /doneReplacesTime: !mixing && !firstAction && !!feedRecordOf\(starterFeed\)\?\.stated/);
  a.match(guide, /eventSeed = shared\?\.seed \?\? record\?\.seed \?\? own\.seed/);
  a.ok(guide.includes('`Pétrissage toujours à ${') && guide.includes('`Mix stays at ${'));
  a.match(page, /records=records\.map\(\(record,i\)=>i===records\.length-1\?\{\.\.\.record,mixKept:\+startTime\}:record\)/);
  a.match(page, /seed:doneBuild\.seed,flour:doneBuild\.flour/);
  // The record keeps the extra fields through normalisation.
  const ex = require('../app/utils/bakeExecution.ts');
  const rec = { kind: 'pre_mix', plannedAt: 1, actualAt: 2, recordedAt: 3, ratio: 1, stated: true, seed: 20, flour: 20, mixKept: 9 };
  a.deepEqual(ex.normalizeStarterFeedRecords([rec])[0], rec);
});
