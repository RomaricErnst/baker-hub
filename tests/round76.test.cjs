// Round 76 (18 Dec 2026, owner-approved, the "Recipe footer" design, option G, with the agreed departures; coordinator's
// additions A–C): the Recipe goes on to Preparation, "Edit choices" opens the choices screen, the toppings row by party
// size, the Shopping list as one named link above Key times, the serving time under Bake, the summary line that edits,
// "My choices" in Your bake, the routes, hover only where a pointer hovers; Preparation's footer on one line and one word
// for one moment. Display and navigation only: no engine file changes.
const {test}=require('node:test'),a=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const resolve=Module._resolveFilename;
Module._resolveFilename=function(r,...x){return resolve.call(this,r.startsWith('@/')?path.join(__dirname,'..',r.slice(2)):r,...x);};
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,resolveJsonModule:true},fileName:f}).outputText,f);
require.extensions['.ts']=compile;require.extensions['.tsx']=compile;
const copy=require('../app/utils/setupCopy.ts');
const {shortBackLabel}=require('../app/components/BackLabel.ts');
const {BAKE_DESTINATIONS}=require('../app/lib/bakeNavigation.ts');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const page=read('app/[locale]/page.tsx'),guide=read('app/components/BakeGuide.tsx'),nav=read('app/components/BakeNavigator.tsx'),css=read('app/globals.css');
const code=s=>s.split('\n').filter(l=>!/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');

test('4: the toppings row by party size; round 73\'s party words are retired', () => {
  a.equal(copy.toppingsRowLabel(false,true,1),'Choose toppings (optional)');
  a.equal(copy.toppingsRowLabel(false,true,5),'Choose toppings (optional)');
  a.equal(copy.toppingsRowLabel(true,true,4),'Choisir les garnitures (facultatif)');
  a.equal(copy.toppingsRowLabel(false,true,6),'Choose toppings');
  a.equal(copy.toppingsRowLabel(true,true,8),'Choisir les garnitures');
  a.equal(copy.toppingsRowDetail(false,5),null);
  a.equal(copy.toppingsRowDetail(false,6),'Optional · Shopping & bake order');
  a.equal(copy.toppingsRowDetail(true,8),'Facultatif · Courses et ordre de cuisson');
  a.equal(copy.toppingsRowLabel(false,false,8),'Choose fillings (optional)','breads unchanged');
  a.equal(copy.pizzaMenuRowLabel(false,8,3),'Pizza menu · 3 of 8 chosen');
  a.equal(copy.pizzaMenuRowLabel(true,8,3),'Carte des pizzas · 3 sur 8 choisies');
  a.equal(copy.pizzaMenuRowLabel(true,8,1),'Carte des pizzas · 1 sur 8 choisie');
  a.equal(copy.pizzaMenuRowLabel(false,8,9),'Pizza menu · 9 for 8 balls');
  a.equal(copy.pizzaMenuRowLabel(false,1,1),'Pizzas · 1 of 1 chosen','one pizza: the navigator\'s own name');
  a.equal(copy.chooseToppingsLabel,undefined);a.equal(copy.partyEntryDetail,undefined);
  for(const gone of ['Plan your pizza party','Plan your pizzas','Organiser votre soirée pizza','Prévoir vos pizzas'])a.ok(!page.includes(gone),gone);
  // C: « Carte des pizzas · 3 sur 8 choisies » falls back to « Pizzas · … » where it does not fit.
  a.match(page,/fillingsRowLabel\?\?''\)\.replace\(\/\^\[\^·\]\+·\/,'Pizzas ·'\)/);
});

test('1, 2, 3: the Recipe footer, no "Follow step by step", the serving time under Bake', () => {
  const c=code(page);
  a.match(c,/data-edit-choices aria-label=\{fr\?'Modifier mes choix':'Edit choices'\} onClick=\{openSetupReview\}><span style=\{\{whiteSpace:'nowrap'\}\}>\{fr\?'Modifier':'Edit choices'\}<\/span>/);
  a.match(c,/oneLineCta\(`\$\{\(fr\?'Préparation':'Preparation'\)\} →`\)/);
  a.match(c,/data-recipe-next[^\n]*planEdit\|\|preheatEdit\|\|\(weekdayHost&&decisionSheet\)\?\{\.\.\.SECONDARY_CTA/,'the conditions that make it secondary are kept');
  a.equal((c.match(/\{activeTab==='plan'&&recipeFooter\}/g)||[]).length,2,'Simple and Custom share one footer');
  a.ok(!c.includes('data-plan-all-prep'));a.ok(!c.includes('Follow step by step'));a.ok(!c.includes('Suivre pas à pas'));
  a.ok(!c.includes('#EEF1E9'),'the green box is gone');
  a.match(c,/`Pizzas out ~\$\{range\}`/);a.match(c,/`Pizzas prêtes vers \$\{range\}`/);
  a.match(c,/`Ready ~\$\{shown\}`/);a.match(c,/\$\{eatPlural\?'Prêtes':'Prête'\} vers \$\{shown\}/);
  a.match(c,/`Ready to slice ~\$\{shown\}`/);a.match(c,/`À trancher vers \$\{shown\}`/);
  a.match(c,/r\.bake&&answer&&<FitLine as="span" data-plan-answer=""[^\n]*color:'var\(--sage-text\)'/);
});

test('5: one named Shopping list link, three states, no "Starts soon" sentence', () => {
  const c=code(page);
  a.ok(!c.includes('Starts soon: first step'));a.ok(!c.includes('Ça commence bientôt'));
  a.ok(!c.includes('Check you have flour, salt and'));
  a.match(c,/link\('begun',\[\]\)/);
  a.match(c,/link\('check',\[fr\?'Vérifier les ingrédients':'Check ingredients'\]\)/);
  a.match(c,/const dest=fr\?'Liste de courses':'Shopping list';/);
  a.match(c,/fr\?\[`d’ici \$\{long\} soir`,`d’ici \$\{short\} soir`,`d’ici \$\{short\}`\]:\[`Shop by \$\{short\} evening`,`By \$\{short\} evening`,`By \$\{short\}`\]/);
  a.match(c,/const begun=first<=now\|\|!!mixExecution\|\|!!execution\|\|shownFeedRecords\.length>0\|\|!!guideClock\?\.done\?\.length;/);
  a.match(c,/data-plan-cue-why/);a.match(c,/data-starter-until/);
});

test('6, 7: the summary line edits the choices; the choices screen asks what to change', () => {
  const c=code(page);
  a.match(c,/data-summary-edit aria-label=\{fr\?`Modifier mes choix\\u00a0: \$\{line\}`:`Edit choices: \$\{line\}`\} onClick=\{openSetupReview\}/);
  a.match(c,/position:'relative',zIndex:1,padding:'16px 0 8px',margin:'-16px 0 -8px'/); // 44 px of reach, above the pointer's own
  a.match(c,/aria-label=\{fr \? 'Renommer la fournée' : 'Rename this bake'\}/,'the title keeps its rename name');
  a.match(c,/flow\.recipeGenerated \? \(fr \? 'Que souhaitez-vous modifier\\u00a0\?' : 'What would you like to change\?'\) : \(fr \? 'Revoir mes choix' : 'Review my choices'\)/);
  a.match(c,/flow\.onReview && <button[^\n]*'Revoir mes choix' : 'Review my choices'/,'the walk\'s own review button stays');
});

test('8: "My choices" in Your bake', () => {
  const batch=BAKE_DESTINATIONS.find(d=>d.id==='batch');
  a.equal(batch.en,'My choices');a.equal(batch.fr,'Mes choix');
  a.match(nav,/batch:\{en:'Style, quantity, time',fr:'Style, quantité, heure'\}/);
});

test('9: routes', () => {
  const c=code(page);
  a.match(c,/next==='protocol'&&destination==='recipe'&&!browsingFillings\)openPreparationFromRecipe\(\)/);
  a.match(c,/if\(fillingsReturn\?\.forward&&!hasFillings\)\{setFillingsReturn\(null\);setPrepFromRecipe\(true\);setProtocolView\('dough'\);openDestination\('protocol'\);return;\}/);
  a.match(c,/numItems>1\?\(fr\?'Retour à la carte des pizzas':'Back to Pizza menu'\)/);
  a.equal(shortBackLabel('Back to Pizza menu'),'‹ Pizza menu');
  a.equal(shortBackLabel('Retour à la carte des pizzas'),'‹ Carte des pizzas');
  a.equal(shortBackLabel('Back to Recipe'),'‹ Recipe');
});

test('10: every :hover rule sits in a hover media query', () => {
  const stack=[],outside=[];
  // Walk the blocks (comments removed): a selector with :hover must be inside @media (hover: hover).
  const re=/([^{}]*)\{|\}/g;let m;const src=css.replace(/\/\*[\s\S]*?\*\//g,'');
  while((m=re.exec(src))){
    if(m[0]==='}'){stack.pop();continue;}
    const sel=m[1].trim();stack.push(sel);
    if(!sel.startsWith('@')&&/:hover/.test(sel)&&!stack.slice(0,-1).some(s=>/^@media[^{]*hover\s*:\s*hover/.test(s)))outside.push(sel);
  }
  a.deepEqual(outside,[]);
  a.match(css,/@media \(hover:hover\) \{ \.bh-opening-choice:hover/);
});

test('A, B: Preparation\'s footer on one line; the header says Now by the footer\'s rule', () => {
  const c=code(guide);
  a.match(c,/const dueNowAt = \(at: number, exact = false, now = Date\.now\(\)\) => at <= now \+ 60000 \|\| \(!exact && Math\.round\(at \/ 900000\) \* 900000 <= now\);/);
  a.match(c,/now: dueNowAt\(nextActionStep\.at, batchTimes && !!nextActionStep\.fold\)/);
  // Round 81, retired: the section footer of rounds 46–76 (the code this pinned) is gone; Preparation (round 78) and Baking & serving (round 81) are direct guides, their bar is ‹ Previous / Next ›. a.match(c,/const dueNow = dueNowAt\(target\.at, exactFold, now\);/);
  // Round 81, retired: the section footer of rounds 46–76 (the code this pinned) is gone; Preparation (round 78) and Baking & serving (round 81) are direct guides, their bar is ‹ Previous / Next ›. a.match(c,/target\.title\.replace\(\/\^\(\?:Batch\|Pétrissée\) \\d\+ · \/, ''\)/);
  // Round 81, retired: the section footer of rounds 46–76 (the code this pinned) is gone; Preparation (round 78) and Baking & serving (round 81) are direct guides, their bar is ‹ Previous / Next ›. a.match(c,/<FitCta lines=\{1\} full=\{full\} short=\{short\}[^\n]*bare=\{when \? `\$\{barStepTitle\(title\)\} ↓` : undefined\}/);
});

test('D: why a preferment, on /biga-and-poolish, with its sources; the Preferment step\'s words', () => {
  const c=read('app/[locale]/biga-and-poolish/content.tsx'),pg=read('app/[locale]/biga-and-poolish/page.tsx'),refs=read('app/[locale]/how-it-works/references.tsx');
  const en=c.slice(c.lastIndexOf('return ('));const fr=c.slice(c.indexOf('if (fr) return ('),c.lastIndexOf('return ('));
  // First section, above "Two preferments", in both languages.
  a.ok(en.indexOf('Why not just ferment the whole dough longer?')<en.indexOf('<H2>Two preferments</H2>'));
  a.ok(fr.indexOf('Pourquoi ne pas simplement fermenter toute la pâte plus longtemps\u202f?')<fr.indexOf('<H2>Deux préferments</H2>'));
  for(const s of ['Flavour from part of the flour.','Fermentation on its own terms.','Easier timing.','No preferment is needed for a great pizza.','it gives most of what a preferment gives'])a.ok(en.includes(s),s);
  for(const s of ['Le goût, sur une partie de la farine.','Une fermentation à part.','Un horaire plus simple.','Une très bonne pizza se fait aussi sans préferment.'])a.ok(fr.includes(s),s);
  // Claims without a source opened are softened or dropped: no sugar "left to brown", no "keeps its strength", no
  // biga "for very wet doughs", nothing "nutty" for the biga.
  a.doesNotMatch(c,/enough sugar|keeps its strength|very wet doughs|pâtes très hydratées/);
  a.match(en,/a wet poolish makes a more extensible dough with mild, buttery, nutty notes; a stiff biga brings structure/);
  // No past tense, no marketing (round 74's wording rules run over this file too); French spacing.
  a.doesNotMatch(c,/\b(replaced|earlier|previously|used to)\b|auparavant/i);
  a.doesNotMatch(fr.replace(/\{\/\*[\s\S]*?\*\/\}/g,''),/ [:;?!]/,'no plain space before French punctuation');
  // The sources, on the page and in How Baker Hub calculates.
  for(const s of ['The Dough Before the Dough','Is Poolish Overrated?','Weekend Bakery, Poolish & biga','as quoted by Ooni'])a.ok(pg.includes(s),s);
  for(const h of ['https://wordloaf.substack.com/p/the-dough-before-the-dough','https://bakingsteel.com/blogs/recipes/poolish-is-overrated','https://ooni.com/blogs/ooni-insights/biga-vs-poolish'])a.ok(refs.includes(`href: '${h}'`),h);
  a.doesNotMatch(refs.replace(/https:\/\/[^'"\s]+/g,''),/2026/);
  // The Preferment step's card words (the taglines it shows) and the data's descriptions say the same.
  const en2=require('../messages/en.json').preferment,fr2=require('../messages/fr.json').preferment,data=read('app/data.ts');
  a.equal(en2.poolish.tagline,'Extensible dough; mix it the evening before.');
  a.equal(fr2.poolish.tagline,'Pâte plus extensible\u202f; à préparer la veille au soir.');
  a.equal(en2.biga.tagline,'Structure; holds at its peak longer.');
  a.equal(fr2.biga.tagline,'De la structure, et elle tient plus longtemps à son pic.');
  a.ok(data.includes(`desc: '${en2.poolish.tagline}'`)&&data.includes(`descFr: '${fr2.biga.tagline}'`));
});
