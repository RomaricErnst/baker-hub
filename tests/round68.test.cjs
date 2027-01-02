// Round 68 (16 Dec 2026): BakerHub-Mobile-Clarity (round two), owner-approved items 01–08, and the owner's item-08 decision
// (the automatic title is the style's name).
const {test}=require('node:test'),a=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,f);
process.env.TZ='UTC';
const T=require('../app/utils/bakeTitle.ts');
const H=require('../app/utils/bakeHeadline.ts');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');

test('08 (owner): a pizza bake is named by its style; the summary gives the quantity beside the date', () => {
  a.equal(T.bakeTitleName('pizza','roman',2,19,false,'Roman tray pizza'),'Roman tray pizza');
  a.equal(T.bakeTitleName('pizza','roman',2,12,true,'Romaine sur plaque'),'Romaine sur plaque');
  a.equal(T.bakeTitleName('bread','baguette',2,9,false,'Baguette'),'Baguettes');
  const at=new Date(Date.UTC(2026,11,16,19,30));
  a.equal(H.recipeSummaryLine('pizza','roman',2,at,'en','700 g',true),'Wed 16 Dec · 7:30pm · 2 × 700 g');
  a.match(H.recipeSummaryLine('pizza','roman',2,at,'en','700 g',false),/2 × 700 g Roman tray$/); // a name the baker typed keeps the style
  const page=read('app/[locale]/page.tsx');
  a.match(page,/const line=recipeSummaryLine\(bakeType,styleKey,numItems,eatTime,locale,each,!bakeName\.trim\(\)\);/); // round 76: the line is a button
  const ro=read('app/components/RecipeOutput.tsx');
  a.match(ro,/\(locale === 'fr' \? 'Ingrédients' : 'Ingredients'\)\}/);
  // Round 93 (owner's design): the chips are outlined pills inside the card (round 68's borderless off state is gone).
  // Round 114: the view chips are text actions; on, a cream fill marks them (no outline).
  a.match(read('app/globals.css'),/\.bh-view-chip\[aria-pressed="true"\] > span \{ background:var\(--cream\)/);
});

test('01: the saved bake starts at its earliest step, the starter take-out included, named by its verb', () => {
  const j=read('app/components/BakeJournal.tsx');
  a.match(j,/withStarterTakeOut\(/);a.match(j,/fr \? 'Sortir le levain' : 'Take the starter out'/);
  a.match(j,/data-journal-start/);a.match(j,/data-journal-began/);a.match(j,/data-journal-next/);a.match(j,/fr \? 'Enfourner' : 'Bake'/);
});

test('02: a home row opens its step in Preparation; toppings from its ⋯ sheet; the time first', () => {
  const page=read('app/[locale]/page.tsx');
  // Round 69 (01): the row passes its step's time, and lands on it.
  // Round 94: the card's step when it came from the guide's saved plan; else the clock (a wait, a fold, no snapshot).
  // Round 102: the row's step is named whether ahead or due now, by its time and its label (one arrival).
  a.match(page,/rowOpensStep\.current = row\.resume \? false : row\.label \? \{at: row\.at, label: row\.label, \.\.\.\(row\.cooling \? \{cool: true\} : \{\}\)\} : row\.current \? false : \{at: row\.at\}; landOnOpenStep\(\);/); // round 104: a bake saved without its steps resumes
  a.match(page,/if\(bakedDone&&!cool\|\|\(!named&&!\(execution\|\|mixExecution\|\|firstDue<=now\+12\*3600_000\)\)\)return;/);
  a.match(page,/onResumeToppings=\{entry =>/);
  a.match(read('app/components/BakeJournal.tsx'),/data-resume-toppings/);
  // Round 77 (B): a row asking about a missed step fits its question with FitLine.
  // Round 94 (owner design): the time first, then the step ("Wed 8:00am · Start Dough"), on the card's first line; a plain
  // row takes the short question.
  a.match(page,/: `\$\{row\.current && row\.at <= now \+ 60000 \? \(fr \? 'Maintenant' : 'Now'\) : whenOf\(row\.at, row\.exact\)\} · \$\{stepOf\(row\)\}`;/);
});

test('03: clash options lead with the day and time; the keep option says it in words', () => {
  const sp=read('app/components/SchedulePicker.tsx');
  // Round 69 (03): the same full date on every option (whenRow); a no-break space keeps the count with its noun.
  a.match(sp,/return whenRow\(simpleSuggestion\.bake,\{'data-suggest-when':''\}\);/);
  a.match(sp,/`Début \$\{fmtCardDT\(/);/* round 71: the start always with its date */a.match(sp,/Je garde cet horaire et j’assure les \$\{simpleConflicts\.length\}\\u00a0étapes\./);
  a.match(sp,/I keep this time and handle the \$\{simpleConflicts\.length\}\\u00a0steps\./);
});

test('04: the navigator sheet rows are 54 px with an arrow for each page change', () => {
  const css=read('app/globals.css'),nav=read('app/components/BakeNavigator.tsx');
  a.match(css,/\.bh-journey-part \{ display:grid; grid-template-columns:minmax\(0,1fr\) auto; align-items:center; column-gap:8px; width:100%; min-height:54px; padding:6px 0;/);
  a.match(nav,/\{!part\.current&&!part\.locked&&<span className="bh-journey-go"><Arrow\/><\/span>\}/); // round 114: a drawn arrow
});

test('05: the reserve step leads with the decision', () => {
  const g=read('app/components/BakeGuide.tsx');
  // Round 85 (owner A): the Recipe's labels, "Water held back · 50 g" / « Eau gardée de côté · 50 g ».
  a.match(g,/`Water held back · \$\{waterAmount\(keptWater\)\}`/);a.match(g,/`Eau gardée de côté · \$\{waterAmount\(keptWater\)\}`/);
  a.match(g,/'Slack and sticky\?','Leave the reserve out\.'\]/); // round 155: a wet dough has its own words
  a.match(g,/'Molle et collante\u00a0\?','N’ajoutez pas la réserve\.'\]/);
});

test('06: Pizzas: the task in the heading with + Create; style and Filters fixed; the name above the photo', () => {
  const t=read('app/components/ToppingSelector.tsx');
  a.match(t,/`Choose \$\{numItems\} pizza\$\{numItems === 1 \? '' : 's'\}`/);a.match(t,/'\+ Créer' : '\+ Create'/);
  a.match(t,/data-filter-controls/);a.match(t,/data-filters-open onClick=\{\(\) => setFilterSheetKey\('all'\)\}/);
  a.doesNotMatch(t,/className="filter-scroll"/);
  // Round 114: two pizzas to a row, the photo, then the name and − / + under it.
  a.match(t,/className="bh-pizza-grid"/);a.match(t,/className="bh-pizza-card-count"/);
});

test('07: My bakes rows say the name, the day and the next step (round 114)', () => {
  const j=read('app/components/BakeJournal.tsx');
  // Round 114: the name leads a row, then the day and how many, then the next step.
  a.match(j,/data-journal-when/);a.match(j,/className="bh-bake-row-name"/);
});
