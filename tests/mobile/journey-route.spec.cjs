const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

// The route agreed on the journey map (12 Nov 2026), walked end to end (round 20, owner: Pizzas are optional; round 76,
// owner: the Recipe goes on to Preparation, the Shopping list is the named link above Key times, "Edit choices" opens the
// choices screen, and the toppings stay one optional row):
// one setup path, sections in order with the same bottom bar, times changed only
// from the plan (in place on the Recipe), My bake holds the choices, and customizing continues in place.
test.use({timezoneId:'Asia/Singapore'});
const bar=page=>page.locator('.bh-step-actions:visible, .bh-recipe-next:visible').last();

for(const fr of [false,true])test(`${fr?'fr':'en'}: the whole route, without detours`,async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 const L=(en,f)=>fr?f:en;
 await page.goto(fr?'/fr':'/');
 // Setup: one straight path to the bake time.
 await page.getByRole('button',{name:'Pizza',exact:true}).tap();
 await page.getByRole('button',{name:L('Classic Neapolitan','Napolitaine classique'),exact:true}).tap();
 await page.locator('.bh-style-confirm').getByRole('button',{name:L(/^Quantity →$/,/^Quantité →$/)}).tap();
 const quantity=page.getByLabel(L('Number of pizzas','Nombre de pizzas'),{exact:true});
 await quantity.fill('4');await quantity.blur();
 await page.locator('.bh-step-actions:visible [data-bh-forward]:visible, .bh-batch-actions:visible [data-bh-forward]:visible').first().tap();
 await (async()=>{const k=page.locator('[data-kitchen-slider]:visible');if(await k.count())await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').tap();})();
 await expect(page.getByRole('heading',{name:L('How would you like to set up your recipe?','Comment définir votre recette ?')})).toHaveCount(0);
 const target=await page.evaluate(()=>{const d=new Date();d.setDate(d.getDate()+2);d.setHours(19,30,0,0);return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16);});
 const time=page.getByLabel(L('Bake date and time','Date et heure de cuisson'),{exact:true});
 await time.fill(target);await time.blur();
 await expect(page.locator('[data-busy-question]')).toContainText(L('When can’t you touch the dough?','Quand ne pouvez-vous pas vous occuper de la pâte ?'));
 // Round 42 (3): one row of chips under the question; the subline sits in the + Add form.
 await expect(page.locator('[data-busy-chips] [data-busy-chip="sleep"]')).toHaveAttribute('aria-pressed','true');

 // Generate: the ingredients show first; the plan never shows above them.
 await page.evaluate(()=>{window.__planFirst=false;const f=()=>{const p=document.querySelector('[data-recipe-plan]');if(p&&p.offsetParent&&p.getBoundingClientRect().top<innerHeight*0.6)window.__planFirst=true;if(!document.querySelector('[data-recipe-plan-steps]')||performance.now()<window.__until)requestAnimationFrame(f);};window.__until=performance.now()+3000;requestAnimationFrame(f);});
 await page.getByRole('button',{name:L('Generate my recipe','Générer ma recette'),exact:true}).tap();
 await expect(page.locator('.bh-navigator-current')).toContainText(L('Recipe','Recette'));
 await page.waitForTimeout(1500);
 expect(await page.evaluate(()=>window.__planFirst)).toBe(false);

 // Recipe: times change from the plan; one bottom bar, no Preparation shortcut.
 await expect(page.locator('[data-go-preparation]')).toHaveCount(0);
 // The water line: no kneading-equipment question, and a "how to get it" toggle only when it has steps (ice).
 await expect(page.getByText(L(/Use a mixer|hand kneading/,/Utiliser un robot|pétrissage à la main/)).filter({visible:true})).toHaveCount(0);
 if(await page.locator('[data-water-help]:visible').count())await expect(page.locator('[data-water-temp]:visible').first()).toContainText(L('ice','glace'));
 // Round 76: the Recipe goes on to Preparation; "Edit choices" (no chevron: it opens the choices screen) on the left;
 // pizzas are one optional row above the bar.
 // Round 114: before the plan starts the Recipe's brown button is the next thing to settle, the Pizza menu.
 const NEXT=L('Pizza menu','Carte des pizzas');
 await expect(bar(page).getByRole('button')).toHaveText([L('Edit choices','Modifier'),NEXT]);
 await expect(bar(page).getByRole('button').first()).toHaveAccessibleName(L('Edit choices','Modifier mes choix'));
 // Round 83: the Pizza menu is the first errand row above Key times (round 76's "Choose toppings (optional)" is gone).
 await expect(page.locator('[data-add-fillings]:visible [data-errand-name]')).toHaveText(L('Pizza menu','Carte des pizzas'));
 await expect(page.locator('[data-add-fillings]:visible [data-errand-status] [data-fit-level]')).toHaveText(L('Optional · Choose your pizzas','Facultatif · Choisir les pizzas'));
 await expect(page.locator('.bh-fillings-invitation')).toHaveCount(0);
 // Start Dough moves in place, on the Recipe: no trip to the timing screen.
 await expect(page.locator('[data-change-times]')).toHaveCount(0);
 await page.locator('[data-plan-edit]').tap();
 await expect(page.locator('[data-plan-editor]')).toBeVisible();
 await expect(page.locator('.bh-navigator-current')).toContainText(L('Recipe','Recette'));
 await page.locator('[data-plan-editor]').getByRole('button',{name:L(/^Close /,/^Fermer /)}).tap();
 await expect(page.locator('[data-plan-editor]')).toHaveCount(0);

 // Round 76: Recipe → Preparation, the Pizza menu (optional) and the Shopping list (the named link) on the way; each bar
 // goes back where the baker came from and on to the next.
 const companion=page.locator('[data-companion-action]:visible');
 await page.locator('[data-add-fillings]:visible').tap();
 await expect(page.locator('.bh-navigator-current')).toContainText(/Pizzas|Pizza menu|Carte des pizzas/);
 // Back reads "‹ Recipe" and keeps "Back to Recipe" as its name (14 Nov 2026).
 await expect(companion.getByRole('button')).toHaveCount(2);
 await expect(companion.getByRole('button').first()).toHaveAccessibleName(L('Back to Recipe','Retour à la recette'));
 await expect(companion.getByRole('button').first().locator('[aria-hidden="true"]')).toHaveText(L('‹ Recipe','‹ Recette'));
 await expect(companion.getByRole('button').last()).toHaveText(L('Skip toppings →','Sans garniture →'));
 // No top "Dough only? Skip" link any more (round 20): the bottom button says it.
 await expect(page.locator('[data-skip-fillings]')).toHaveCount(0);
 // Round 76: nothing picked, "Skip toppings →" goes on to Preparation, whose back is the Recipe.
 await companion.getByRole('button').last().tap();
 await expect(page.locator('.bh-navigator-current')).toContainText(L('Preparation','Préparation'));
 await expect(bar(page).getByRole('button').first()).toHaveAccessibleName(L('Back to Recipe','Retour à la recette'));
 await bar(page).getByRole('button').first().tap();
 await expect(page.locator('.bh-navigator-current')).toContainText(L('Recipe','Recette'));
 // The Recipe's own button: the Pizza menu, back to the Recipe.
 await bar(page).getByRole('button',{name:NEXT,exact:true}).tap();
 await expect(page.locator('.bh-navigator-current')).toContainText(NEXT);
 await expect(companion.getByRole('button').first()).toHaveAccessibleName(L('Back to Recipe','Retour à la recette'));
 await companion.getByRole('button').first().tap();
 await expect(page.locator('.bh-navigator-current')).toContainText(L('Recipe','Recette'));
 // The Shopping list is the second errand row above Key times (round 83: its name, then what it covers).
 await expect(page.locator('[data-plan-cue-shop]:visible')).toHaveAccessibleName(L(/^Shopping list · Dough ingredients only( · |$)/,/^Liste de courses · Pâte seulement( · |$)/));
 await page.locator('[data-plan-cue-shop]:visible').tap();
 await expect(page.locator('.bh-navigator-current')).toContainText(L('Shopping list','Liste de courses'));
 await expect(page.getByRole('button',{name:L('Add toppings — optional','Ajouter des garnitures — facultatif')}).filter({visible:true})).toHaveCount(0);
 // Nothing picked: the shopping list goes back to the Recipe.
 await expect(bar(page).getByRole('button').first()).toHaveAccessibleName(L('Back to Recipe','Retour à la recette'));
 await bar(page).getByRole('button').last().tap();
 await expect(page.locator('.bh-navigator-current')).toContainText(L('Preparation','Préparation'));
 await expect(bar(page).getByRole('button').first()).toHaveAccessibleName(L('Back to Shopping list','Retour aux courses'));
 await expect(page.locator('.bh-late-fillings')).toHaveCount(0);
 const sections=async label=>{const t=page.locator('.bh-bake-navigator-trigger:visible').first();await t.scrollIntoViewIfNeeded();if(await t.getAttribute('aria-expanded')!=='true')await t.tap();await page.getByRole('navigation',{name:L('Your bake','Votre fournée'),exact:true}).getByRole('button',{name:label}).first().tap();};
 await sections(L(/^Baking/,/^Cuisson/));
 await expect(bar(page).getByRole('button').first()).toHaveAccessibleName(L('Back to Preparation','Retour à la préparation'));

 // My bake: the choices only. The bake time asks only the question.
 // Round 76: My bake is "My choices"; after a recipe the screen asks what to change.
 await sections(L(/^My choices/,/^Mes choix/));
 await expect(page.getByRole('heading',{level:1,name:L('What would you like to change?','Que souhaitez-vous modifier\u00a0?'),exact:true})).toBeVisible();
 await expect(page.locator('[data-my-bake-plan]')).toHaveCount(0);
 await page.getByRole('button',{name:L('Edit: Bake time','Modifier : Heure de cuisson'),exact:true}).tap();
 await expect(time).toBeVisible();
 await expect(page.getByText(L('See all hands-on steps','Voir toutes les interventions')).filter({visible:true})).toHaveCount(0);
 // The edit returns to where the baker came from (Baking & serving here).
 const back=page.locator('.bh-step-actions:visible').getByRole('button').last();
 await expect(back).toHaveAccessibleName(L('Back to Baking & serving','Retour à Cuisson & service'));
 await back.tap();
 await expect(page.locator('.bh-navigator-current')).toContainText(L('Baking','Cuisson'));

 // Customizing continues in place: more rows, same page.
 await sections(L(/^My choices/,/^Mes choix/));
 await page.locator('[data-mode-switch]').tap();
 // Round 60 (c): Customize after a Simple recipe walks the Custom pages, Equipment first. Round 88 (owner): the walk's
 // "From your recipe — to check" line under each title is gone.
 await expect(page.getByRole('heading',{level:1,name:L('Your equipment','Votre équipement'),exact:true})).toBeVisible();
 await expect(page.locator('[data-walk-tag]')).toHaveCount(0);
 await expect(page.getByRole('heading',{name:L('How would you like to set up your recipe?','Comment définir votre recette ?')})).toHaveCount(0);
 // Its way back is My choices, now with the Custom rows.
 await page.locator('.bh-step-actions:visible').getByRole('button',{name:L('Previous step','Étape précédente'),exact:true}).tap();
 await expect(page.getByRole('heading',{level:1,name:L('What would you like to change?','Que souhaitez-vous modifier\u00a0?'),exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:L('Edit: Flour','Modifier : Farine'),exact:true})).toBeVisible();
 await expect(page.locator('[data-mode-switch]')).toHaveText(L('Use the recommended settings','Revenir aux réglages conseillés'));
 expect(errors).toEqual([]);
});

// Round 56 (owner, 9 Dec): fillings by type of bread, one list (breadNavigation's FILLINGS_BREADS). A bread to fill gets
// "Choose fillings (optional)" on the Recipe and in Your bake; a loaf to slice, an enriched or sharing bread has none,
// even a saved bake that had tartines picked (kept in its data, readable, simply not offered).
async function seedBread(page,{style,fr,picks}){
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 const bake=new Date();bake.setDate(bake.getDate()+4);bake.setHours(18,0,0,0);
 const data={version:1,savedAt:Date.now(),tab:'simple',bakeType:'bread',bakeName:'Route audit',styleKey:style,numItems:2,itemWeight:500,pizzaDiameter:30,ovenType:'standard_bread',mixerType:'hand',yeastType:'instant',kitchenTemp:22,humidity:'medium',fridgeTemp:5,flourBlend:{flour1:'bread',flour2:null,ratio1:100},prefermentType:'none',prefermentFlourPct:20,prefOffsetH:0,prefGoesInFridge:false,flourInFridge:false,startTime:+bake-24*3600000,eatTime:+bake,blocks:[],recipeGenerated:true,modeChosen:true,qtyChosen:true,flourChosen:true,prefermentChosen:true,activeStep:99,advancedStep:99,highestStep:99,advancedHighestStep:99,setupOverview:false,activeTab:'plan',navigation:{batchView:'style',protocolView:'dough',serviceView:'dough',returnTo:null},
  sandwichParty:{familyId:picks?'tartine':(style==='pain_mie'?'pain_mie':style),qtys:picks??{},completed:{},shopTicks:{},prepTicks:{},tab:'pick',ingredientOverrides:{}}};
 await page.addInitScript(data=>{
  if(sessionStorage.getItem('route-seeded'))return;
  sessionStorage.setItem('route-seeded','1');
  localStorage.setItem('bh_session_v1',JSON.stringify(data));
  sessionStorage.setItem('bh_locale_resume',JSON.stringify({activeStep:99,advancedStep:99,setupOverview:false,activeTab:'plan',reviewMode:true}));
 },data);
 await page.goto(fr?'/fr':'/');
 await expect(page.locator('.bh-bake-navigator-trigger:visible').first()).toBeVisible();
}
for(const fr of [false,true])test(`${fr?'fr':'en'}: fillings by type of bread (round 56)`,async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const L=(en,f)=>fr?f:en;
 const openNav=async()=>{const t=page.locator('.bh-bake-navigator-trigger:visible').first();if(await t.getAttribute('aria-expanded')!=='true')await t.tap();return page.getByRole('navigation',{name:L('Your bake','Votre fournée'),exact:true});};
 // A bread to fill: the row and the navigator entry.
 await seedBread(page,{style:'baguette',fr});
 // Round 83: the row is the "Fillings" errand with its status; Your bake reads the same status.
 await expect(page.locator('[data-add-fillings]:visible [data-errand-name]')).toHaveText(L('Fillings','Garnitures'));
 await expect(page.locator('[data-add-fillings]:visible [data-errand-status] [data-fit-level]')).toHaveText(L('Optional · Choose fillings','Facultatif · Choisir les garnitures'));
 let nav=await openNav();
 await expect(nav.getByText(L('Fillings','Garnitures'),{exact:true})).toHaveCount(1);
 await expect(nav).toContainText(L('Optional · Choose fillings','Facultatif · Choisir les garnitures'));
 // A loaf to slice with tartines saved: no row, no entry, no fillings on the shopping list or in Preparation.
 await page.evaluate(()=>sessionStorage.removeItem('route-seeded'));
 // Batch CI: the first tab is closed first, so its own saves (the two tabs share storage) cannot reach the second
 // (WebKit 320 FR once showed the tartine's avocado on the loaf's list; not reproduced).
 const ctx=page.context();await page.close();
 const page2=await ctx.newPage();page2.on('pageerror',e=>errors.push(e.message));
 await seedBread(page2,{style:'pain_campagne',fr,picks:{'tartine-avocat-oeuf':2}});
 await expect(page2.locator('[data-add-fillings]')).toHaveCount(0);
 const t2=page2.locator('.bh-bake-navigator-trigger:visible').first();await t2.tap();
 nav=page2.getByRole('navigation',{name:L('Your bake','Votre fournée'),exact:true});
 await expect(nav.getByText(L('Fillings','Garnitures'),{exact:true})).toHaveCount(0);
 await nav.getByRole('button',{name:L(/^Shopping/,/^Liste de courses/)}).first().tap();
 await expect(page2.locator('.bh-navigator-current')).toContainText(L('Shopping list','Liste de courses'));
 await expect(page2.getByRole('button',{name:L(/fillings/i,/garnitures/i)}).filter({visible:true})).toHaveCount(0);
 // The list first (round 123: the check passed before the list was there).
 await expect(page2.locator('[data-shop-row]:visible').first()).toBeVisible();await page2.waitForTimeout(500);
 await expect(page2.getByText(L(/avocado/i,/avocat/i)).filter({visible:true})).toHaveCount(0);
 await bar(page2).getByRole('button').last().tap();
 await expect(page2.locator('.bh-navigator-current')).toContainText(L('Preparation','Préparation'));
 await expect(page2.locator('.bh-preparation-tabs')).toHaveCount(0);
 expect(errors).toEqual([]);
});
