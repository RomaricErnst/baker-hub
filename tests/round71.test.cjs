// Round 71 (17 Dec 2026, owner-approved): the bake-time screen without the assumptions line and with Customize as a quiet
// row under Generate; every start time with its day; the yeast selector on the Recipe and the Shopping list (amounts only,
// never the plan); a larger sleep-chip pencil; the guide's pizza-oven pointer; the Recipe's oven named only when chosen.
const {test}=require('node:test'),a=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {utils}=require('./load-production.cjs');
process.env.TZ='UTC';
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const page=read('app/[locale]/page.tsx');

test('1: no assumptions line before Generate; nothing unchosen listed as chosen', () => {
  a.doesNotMatch(page,/data-simple-assumptions|simpleAssumptions|customizeSubtitle/);
  a.doesNotMatch(read('app/utils/setupCopy.ts'),/simpleAssumptions|customizeSubtitle/);
});

test('2: Customize is one quiet row directly under Generate, not in the bottom bar', () => {
  const block=page.slice(page.indexOf('data-generate-recipe'),page.indexOf('data-generate-recipe')+1200);
  // Round 93 (owner's design): a cream row with a title and a sub-line (`customizeRowTitle`/`customizeRowSub`), right under Generate.
  a.match(block,/<button type="button" data-customize-link className="bh-customize-row"/);a.match(block,/\{customizeRowTitle\(fr\)\}/);
  a.doesNotMatch(block,/customDesc|outlined/);
});

test('3: every start time carries its day, today included', () => {
  const {dayClock,soonStartLabel}=require('../app/utils/startNotice.ts');
  const {handsOnLine}=require('../app/utils/handsOn.ts');
  const now=Date.UTC(2026,11,17,10,0),at=new Date(Date.UTC(2026,11,17,16,30));
  a.equal(dayClock(at,'en'),'Thu 4:30pm');
  a.equal(dayClock(at,'fr'),'jeu. 16h30');
  const line=handsOnLine({moments:7,minutes:40},{first:at,now,locale:'en',nightFree:true});
  a.equal(line.start,'Start Thu 4:30pm');
  a.equal(handsOnLine({moments:7,minutes:40},{first:at,now,locale:'fr',nightFree:true}).start,'Début jeu. 16h30');
  const soon=soonStartLabel(at,+at-90*60000,'en');
  a.match(soon,/^Thu 4:30pm · in 1 h 30/);
  a.doesNotMatch(soon,/today|tomorrow/);
  a.match(read('app/components/BakeGuide.tsx'),/Preview · starts \$\{start\}/);
  const picker=read('app/components/SchedulePicker.tsx');
  a.match(picker,/data-suggest-start>\{isFr\?`Début \$\{fmtCardDT\(/);
  a.match(picker,/`Mix \$\{dayClock\(mixShown,'en'\)\}, bake at/);
  // Round 77 (B): a row asking about a missed step has no time.
  // Round 94 (owner design "A clear way back into the bake": "6:45pm · Preheat oven", "Wed 8:00am · Start dough"): on
  // home, today's step reads its clock alone, another day's its weekday too (supersedes "today included" for home).
  a.match(page,/at\.toDateString\(\) === new Date\(now\)\.toDateString\(\) \? formatClock\(at, locale\) : dayClock\(at, locale\);/);
});

test('4: the yeast type changes amounts only; the plan is the same for every type', () => {
  const start=new Date(Date.UTC(2026,11,18,8,0)),bake=new Date(Date.UTC(2026,11,19,11,30));
  const plan=utils.buildSchedule(start,bake,[],22,45,'hand','neapolitan',4,1,false,1,undefined,'all');
  const r=Object.fromEntries(['instant','active_dry','fresh'].map(y=>[y,utils.calculateRecipe('neapolitan','home_oven_standard',4,260,22,'normal',plan,6,y,'simple','hand')]));
  // The engine doses instant-equivalent: the same % of the flour, converted.
  a.ok(Math.abs(r.active_dry.yeast.convertedGrams/r.instant.yeast.convertedGrams-1.33)<0.02);
  a.ok(Math.abs(r.fresh.yeast.convertedGrams/r.instant.yeast.convertedGrams-3)<0.02);
  // The dough's weight is the same; the heavier fresh yeast takes its grams from the flour and water (the engine's own sum).
  a.ok(Math.abs(r.fresh.totalDough-r.instant.totalDough)<=1);
  a.ok(Math.abs(r.fresh.flour-r.instant.flour)<=2);
  // Applied at once, no replan: pickYeastType marks the change as a confirmation and never sets planReplanPending.
  const pick=page.slice(page.indexOf('function pickYeastType'),page.indexOf('function lastPickedYeast'));
  a.match(pick,/confirmationAt\.current = Date\.now\(\)/);
  a.doesNotMatch(pick,/setPlanReplanPending|setProtocolStale|chooseYeast/);
  a.match(page,/yeastType==='sourdough', prefermentType, offset, storage, tang, resetKey\]/);
  // The Recipe's and the lists' yeast names open the sheet; the "or 3.1 g fresh yeast" alternative and the conversion line are gone.
  a.match(read('app/components/RecipeOutput.tsx'),/label=\{<YeastTypeButton name=\{yeastTypeName\}/);
  a.doesNotMatch(read('app/components/RecipeOutput.tsx'),/yeastConversion|With another yeast/);
  a.match(read('app/components/ToppingSelector.tsx'),/ing\.kind === 'yeast' \? <YeastTypeButton/);
  a.match(read('app/components/SandwichParty.tsx'),/item\.id==='yeast'\?<DoughYeastName/);
  const {doughShoppingItems}=require('../app/lib/doughShopping.ts');
  const items=doughShoppingItems({recipe:r.instant,yeastType:'instant',locale:'en',flourName:'00 pizza flour',simple:true});
  const yeast=items.find(i=>i.kind==='yeast');
  a.ok(yeast);a.equal(yeast.name,'Instant dry yeast');
  a.doesNotMatch(JSON.stringify(items),/fresh yeast|levure fraîche/);
  // The last type picked carries to new bakes; a Simple Bake again keeps a picked type.
  a.match(page,/const picked = isLevainStyle\(styleKey\) \? null : lastPickedYeast\(\);/);
  a.match(page,/!\(snap\.confirmedSettings \?\? \[\]\)\.includes\(`yeast=\$\{snap\.yeastType\}`\)\) setYeastType\('instant'\)/);
  const sheet=read('app/components/YeastChoice.tsx');
  a.match(sheet,/'Which yeast do you have\?'/);a.match(sheet,/'Quelle levure avez-vous \?'/);
  a.match(sheet,/minHeight: 44/);
});

test('5: the sleep chip pencil is larger, its target at least 44 px', () => {
  const picker=read('app/components/SchedulePicker.tsx');
  a.match(picker,/minHeight:44,minWidth:48,padding:'0 12px 0 6px',border:0,background:'transparent',font:'inherit',fontSize:22,/);
});

test('6, 7: the pizza-oven pointer and the Recipe line name the oven only when it was chosen', () => {
  a.match(page,/const ovenExplicit = !!ovenType && \(confirmed\('oven', ovenType\) \|\| \(tab === 'simple' && \(simpleOvenChanged/);
  a.match(page,/const ovenCustomizeHint = tab === 'simple' && bakeType === 'pizza' && !ovenExplicit/);
  // Round 72 (7): the pointer moved from the guide's preheat step to the Recipe's quiet line under the title.
  a.match(page,/if\(ovenCustomizeHint\)return 'customize';/);
  // Round 73 (1): the line sits inside "Why this recipe?" (it took the line's place under the summary).
  a.match(page,/\{fr\?'Un four à pizza\\u00a0\? ':'Using a pizza oven\? '\}<button type="button" data-oven-customize onClick=\{customizeFromSimple\}/);
  a.doesNotMatch(read('app/components/BakeGuide.tsx'),/ovenCustomize|data-oven-customize/);
  a.match(page,/const oven=ovenExplicit\?/);
});
