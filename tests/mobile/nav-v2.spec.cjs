const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {nextStep}=require('./direct-bar.cjs'); // round 114: past a due step (the bar then holds only "Step done") through All steps
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →

// These contracts cover the replacement journey. Legacy mobile specs remain
// intact as the reference for functionality outside this navigation change.
const destinations=['Mes choix','Recette','Liste de courses','Préparation','Cuisson & service'];
// English labels match BAKE_DESTINATIONS in app/lib/bakeNavigation.ts.
const englishDestinations=['My choices','Recipe','Shopping list','Preparation','Baking & serving'];
const navigator=page=>page.locator('.bh-bake-navigator-trigger');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
async function enterBakeTarget(page,fr=true){
 const value=await page.evaluate(()=>{const date=new Date();date.setDate(date.getDate()+2);date.setHours(19,30,0,0);return new Date(+date-date.getTimezoneOffset()*60000).toISOString().slice(0,16);});
 await (async()=>{const k=page.locator('[data-kitchen-slider]:visible');if(await k.count())await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').tap();})();
 const picker=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
 await picker.fill(value);await picker.blur();
 await expect(page.getByRole('region',{name:fr?'Vos moments clés':'Your key times',exact:true})).toHaveCount(0);
}
async function startCustom(page){
 await page.locator('.bh-batch-actions').locator('[data-bh-forward]:visible').tap();
 await enterBakeTarget(page);
 await page.evaluate(()=>{const el=document.querySelector('[data-customize-link]');if(el){document.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));el.scrollIntoView({block:'center'});}});
 await page.getByRole('button',{name:/^Personnaliser( · | ma recette)/}).tap(); /* round 93: the bake time's Customize is a row, "Customize my bake" / « Personnaliser ma recette » */
}
async function openCustomSection(page,label){
 // The bar opens "Your bake"; Custom answers sit in The basics and Customize (16 Nov 2026).
 await navigator(page).tap();
 const sheet=page.getByRole('dialog',{name:'Votre fournée'});
 const choices=sheet.locator('.bh-journey-choices');
 if(await choices.count())await choices.tap();
 const row=sheet.getByRole('button',{name:new RegExp('^'+label)});
 if(!(await row.count()))for(const group of await sheet.locator('.bh-journey-group[aria-expanded="false"]').all()){await group.tap();if(await row.count())break;}
 await row.first().tap();
}
async function anonymous(page){
 await page.route('http://127.0.0.1:54321/**',route=>route.fulfill({status:401,contentType:'application/json',body:'{"message":"Anonymous journey test"}'}));
}
async function fits(page,locator){
 await expect(locator).toBeVisible();
 const b=await locator.boundingBox();
 expect(b.x).toBeGreaterThanOrEqual(-1);
 expect(b.x+b.width).toBeLessThanOrEqual(page.viewportSize().width+1);
}
async function unobscured(locator){
 await expect.poll(()=>locator.evaluate(el=>{
  const r=el.getBoundingClientRect();
  const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
  return !!top&&(top===el||el.contains(top));
 })).toBe(true);
}
async function noOverflow(page){
 const viewport=page.viewportSize().width;
 const geometry=await page.evaluate(expected=>({expected,innerWidth,visualWidth:visualViewport?.width,htmlWidth:document.documentElement.scrollWidth,htmlClientWidth:document.documentElement.clientWidth,bodyWidth:document.body.scrollWidth,bodyClientWidth:document.body.clientWidth,offenders:[...document.querySelectorAll('body *')].filter(el=>{const r=el.getBoundingClientRect();return r.width>0&&r.right>expected+1;}).slice(-20).map(el=>({tag:el.tagName,className:String(el.className),text:el.textContent.slice(0,100),left:el.getBoundingClientRect().left,right:el.getBoundingClientRect().right,width:el.getBoundingClientRect().width,scrollWidth:el.scrollWidth,clientWidth:el.clientWidth}))}),viewport);
 if(geometry.htmlWidth>viewport)await test.info().attach('horizontal-overflow-geometry',{body:JSON.stringify(geometry,null,2),contentType:'application/json'});
 expect(geometry.htmlWidth,JSON.stringify(geometry)).toBeLessThanOrEqual(viewport);
}
async function navigate(page,label,locale='fr'){
 if(label==='Organisation & horaires')label='Mes choix'; // round 76: My bake is My choices
 if(label==='Setup & timing')label='My choices';
 await navigator(page).scrollIntoViewIfNeeded();
 if(await navigator(page).getAttribute('aria-expanded')!=='true')await navigator(page).tap();
 const nav=page.getByRole('navigation',{name:locale==='fr'?'Votre fournée':'Your bake',exact:true});
 await expect(nav.locator('[data-destination-label]')).toHaveText(locale==='fr'?destinations:englishDestinations);
 await fits(page,nav);
 for(const button of await nav.getByRole('button').all()){
  await fits(page,button);
  expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
 }
 const dough=nav.getByRole('button',{name:locale==='fr'?'Pâte':'Dough',exact:true});
 if((label==='Recette'||label==='Recipe')&&await dough.count())await dough.tap();
 else await nav.getByRole('button').filter({has:page.getByText(label,{exact:true})}).tap();
 await expect(page.locator('.bh-navigator-current')).toContainText(label);
 await expect(navigator(page)).toHaveAttribute('aria-expanded','false');
 await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(0);
 await noOverflow(page);
}
async function seed(page,{mode='custom',bread=true,activeTab='plan',style,locale='fr',fillings,beforeStartMin}={}){
 await anonymous(page);
 const bake=new Date();bake.setDate(bake.getDate()+4);bake.setHours(18,0,0,0);
 // Round 60 (a): Preparation's button names a step ("Go to: … ↓") only within the hour before it; tests of that button
 // open the bake that long before its first step.
 if(beforeStartMin!==undefined)await page.clock.install({time:new Date(+bake-24*3600000-beforeStartMin*60000)});
 const data={version:1,savedAt:Date.now(),tab:mode,bakeType:bread?'bread':'pizza',bakeName:'Navigation audit',styleKey:style||(bread?'baguette':'neapolitan'),numItems:4,itemWeight:bread?250:260,pizzaDiameter:30,ovenType:bread?'standard_bread':'pizza_oven',mixerType:'hand',yeastType:'instant',kitchenTemp:22,humidity:'medium',fridgeTemp:5,flourBlend:{flour1:'bread',flour2:null,ratio1:100},prefermentType:'none',prefermentFlourPct:20,prefOffsetH:0,prefGoesInFridge:false,flourInFridge:false,startTime:+bake-24*3600000,eatTime:+bake,blocks:[],recipeGenerated:true,modeChosen:true,qtyChosen:true,flourChosen:true,prefermentChosen:true,activeStep:99,advancedStep:99,highestStep:99,advancedHighestStep:99,setupOverview:false,activeTab,navigation:{batchView:'style',protocolView:'dough',serviceView:'dough',returnTo:null},sandwichParty:{familyId:style||'baguette',qtys:{},completed:{},shopTicks:{},prepTicks:{},tab:'pick',ingredientOverrides:{}}};
 if(fillings)data.sandwichParty={...data.sandwichParty,qtys:fillings};
 await page.addInitScript(data=>{
  if(sessionStorage.getItem('nav-v2-seeded'))return;
  sessionStorage.setItem('nav-v2-seeded','1');
  localStorage.setItem('bh_session_v1',JSON.stringify(data));
  sessionStorage.setItem('bh_locale_resume',JSON.stringify({activeStep:99,advancedStep:99,setupOverview:false,activeTab:data.activeTab,reviewMode:true}));
 },data);
 await page.goto(locale==='fr'?'/fr':'/');
 await expect(navigator(page)).toBeVisible();
 return data;
}

for(const locale of ['fr','en'])test(`${locale}: compact recipe menu opens fillings, returns to dough and keeps preparation separate`,async({page},testInfo)=>{
 await seed(page,{bread:false,locale});
 await navigate(page,locale==='fr'?'Préparation':'Preparation',locale);
 await navigator(page).tap();
 const nav=page.getByRole('navigation',{name:locale==='fr'?'Votre fournée':'Your bake',exact:true});
 await expect(nav.locator('[data-destination-label]')).toHaveCount(5);
 const meal=nav.getByRole('button',{name:/^(Pizzas|Pizza menu|Carte des pizzas)$/}) /* round 73 (3): "Pizza menu" for several pizzas */;
 await fits(page,meal);await unobscured(meal);
 await testInfo.attach('compact-recipe-menu',{body:await page.screenshot(),contentType:'image/png'});
 await meal.tap();
 await expect(page.locator('.bh-navigator-current')).toContainText(/Pizzas|Pizza menu|Carte des pizzas/);
 await expect(page.getByRole('heading',{name:locale==='fr'?/^Choisissez \d+ pizzas?$/:/^Choose \d+ pizzas?$/})).toBeVisible(); // round 68 (06): the task is the heading
 await navigator(page).tap();
 await nav.getByRole('button',{name:locale==='fr'?'Recette':'Recipe',exact:true}).tap();
 await expect(page.locator('.bh-navigator-current')).toContainText(locale==='fr'?'Recette':'Recipe');
 await expect(page.getByRole('heading',{name:locale==='fr'?'Quelles pizzas ?':'Which pizzas?',exact:true})).toHaveCount(0);
 await expect.poll(async()=>(await stored(page))?.numItems).toBe(4);
 await navigate(page,locale==='fr'?'Mes choix':'My choices',locale);
 await expect(page.getByRole('heading',{name:locale==='fr'?'Que souhaitez-vous modifier\u00a0?':'What would you like to change?',exact:true})).toBeVisible();
 await noOverflow(page);
});
// Round 114: the step's one "Step done" is in the bottom bar (or at the step's end while it is ahead), so it is looked for on the page.
test('compact menu keeps bread-only recipes unsplit',async({page})=>{
 await seed(page,{style:'brioche'});await navigator(page).tap();
 const nav=page.getByRole('navigation',{name:'Votre fournée',exact:true});
 await expect(nav.locator('[data-destination-label]')).toHaveCount(5);
 await expect(nav.locator('.bh-navigator-recipe')).toHaveCount(0);
 await nav.getByRole('button',{name:/^Recette/}).tap();
 await expect(page.locator('.bh-navigator-name')).toHaveText('Recette');
});

for(const locale of ['fr','en'])test(`${locale}: the recipe names the bake under the section bar; task screens carry it in the bar`,async({page})=>{
 await seed(page,{bread:false,locale});
 for(const label of locale==='fr'?['Recette','Liste de courses','Préparation']:['Recipe','Shopping list','Preparation']){
  await navigate(page,label,locale);
  const recipe=label==='Recette'||label==='Recipe';
  const context=page.locator('.bh-bake-context');
  await expect(context).toHaveCount(recipe?1:0);
  // After the recipe the bar says what comes next in the plan, else the bake on task screens (16 Nov 2026).
  const detail=page.locator('[data-navigator-bake]');
  if(await detail.count())await expect(detail).toContainText(recipe?/Next|Ensuite|Début|Starts/:/pizzas|Next|Ensuite|Début|Starts|\d/);else expect(recipe).toBe(true);
  if(recipe){
   await expect(context).toContainText('Navigation audit');
   const navBounds=await page.locator('.bh-header-stack').boundingBox();
   expect((await context.locator('.bh-page-title').first().boundingBox()).y).toBeGreaterThanOrEqual(navBounds.y+navBounds.height); // round 145: the photo runs under the bar, never the title
  }
 }
});

for(const bread of [false,true])test(`English generated ${bread?'bread':'pizza'}: all destinations, shopping and preparation are usable`,async({page},testInfo)=>{
 await seed(page,{bread,locale:'en',beforeStartMin:30});
 for(const label of ['My choices','Recipe','Baking & serving','Shopping list','Preparation']){
  await navigate(page,label,'en');
  if(label==='Shopping list'){
   await expect(page.getByRole('checkbox').first()).toBeVisible();
   const checkbox=page.getByRole('checkbox').first();
   await checkbox.check();await expect(checkbox).toBeChecked();
  }
  if(label==='Preparation'){
   // A bake without fillings has only the dough guide, so no redundant tabs.
   await expect(page.getByRole('region',{name:'What to prepare',exact:true})).toHaveCount(0);
   await expect(page.locator('.bh-local-progress')).toBeEmpty();
   const actions=page.locator('.bh-step-actions:visible');
   await expect(actions).toHaveCount(1);
   await expect(actions).toHaveCSS('position','fixed');
   for(const fraction of [0,0.5,1]){
    await page.evaluate(f=>window.scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*f),fraction);
    // Round 46 (B): Preparation's one brown button is always there (round 60 (a): the section's way on while the next
    // step is more than an hour away, "Go to: … ↓" within the hour).
    // Round 78: the direct guide's "Next step ›" (or "Baking & serving →" on the last step).
    const start=actions.locator('[data-step-next], [data-direct-oven]').first();
    await unobscured(start);
    const bounds=await start.boundingBox();
    expect(page.viewportSize().height-bounds.y-bounds.height).toBeGreaterThanOrEqual(23);
   }
   // Back goes one section at a time: Shopping list, then the Recipe (nothing picked: Pizzas are optional, round 20).
   await actions.getByRole('button',{name:'Back to Shopping list',exact:true}).tap();
   await expect(page.locator('.bh-navigator-current')).toContainText('Shopping list');
   await page.getByRole('button',{name:'Back to Recipe',exact:true}).filter({visible:true}).last().tap();
   await expect(page.locator('.bh-navigator-name')).toHaveText('Recipe');
   // Toppings are one optional row above the Recipe's bar (round 20), never a button inside the recipe card.
   await expect(page.locator('.bh-fillings-invitation')).toHaveCount(0);
   // Round 83: the Pizza menu / Fillings errand row above Key times, with its status (round 76's toppings button is gone).
   await expect(page.locator('[data-add-fillings]:visible [data-errand-name]')).toHaveText(/^(Fillings|Pizza menu|Pizzas)$/);
   await expect(page.locator('[data-add-fillings]:visible [data-errand-status] [data-fit-level]')).toHaveText(/^Optional · Choose (fillings|your pizzas?)$/);
   await expect(page.locator('.bh-step-actions:visible')).toHaveCount(1);
   await expect(page.locator('.bh-step-actions:visible')).toHaveClass(/bh-recipe-next/);
   await expect(page.locator('.bh-step-actions:visible')).toHaveCSS('position','fixed');
   await navigate(page,'Preparation','en');
   // Round 46 (B): one list; a step opens in place (no tick). Round 52 (1): the button names the due step, else the next
   // one, also once its card is open: a second tap keeps that step (it walked ahead with "Then: …").
   const open=openPrepStep(page);
   // Round 61 (5): the next step's card opens here before it is due, so the one button is the section's way on
   // ("Go to: <the open card>" did nothing); nothing is ticked.
   // Round 65 (T1): the button still names the step ahead (its tap scrolls to the open card); never the way on early.
   await expect(open).toHaveCount(1);
   // Round 78: one step on the page, its bar back and "Next step ›".
   await expect(page.locator('.bh-direct-bar [data-step-next]')).toHaveCount(1);
   await expect(page.locator('[data-direct-oven]:visible')).toHaveCount(0);
   await expect(open.locator('[data-guide-done="true"]')).toHaveCount(0);
  }
 }
 await noOverflow(page);
 await testInfo.attach('english-preparation',{body:await page.screenshot(),contentType:'image/png'});
});

/** Round 60 (a): Baking & serving is a list; its last row (the bake) opens in place. */
/** Round 81: Baking & serving is a direct guide (one oven step per page): Next step › to its last page. */
/** Round 114: a step due has only "Step done" in the bar; the others are reached from "Toutes les étapes". */
const toNext=nextStep;
async function openLastCookingRow(page){
 await expect(page.locator('section[data-guide-phase="cooking"][data-direct-step]:visible')).toHaveCount(1);
 await page.locator('[data-all-steps]:visible').first().tap();await page.locator('[data-sheet-row]').last().tap(); // round 114: from the list; a step due shows no "next"
 return page.locator('section[data-guide-phase="cooking"][data-direct-step]:visible');
}
/** Round 46 (B): the Preparation step open in place on the list. */
// Round 82: a page can hold several steps (one kitchen visit); the page is the section that carries its head.
const openPrepStep=page=>page.locator('section[data-guide-phase="preparation"][data-direct-step]:visible:has([id^="bake-step-"])');

for(const mode of ['simple','custom'])for(const bread of [false,true]){
 test(`${mode} ${bread?'bread':'pizza'}: style and quantity precede mode, optional fillings preserve the batch`,async({page},testInfo)=>{
  // Freeze the clock so the two-batch baguette collision reproduces on any test day.
  await page.clock.setFixedTime(Date.parse('2026-11-01T04:55:00Z'));
  await anonymous(page);await page.goto('/fr');
  await expect(navigator(page)).toHaveCount(0);
  await page.getByRole('button',{name:bread?'Pain & repas':'Pizza',exact:true}).tap();
  await expect(page.getByRole('heading',{name:bread?'Choisissez votre pain':'Quel style de pizza ?',exact:true})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Comment définir votre recette ?',exact:true})).toHaveCount(0);
  const continueBeforeChoice=page.locator('.bh-batch-actions').locator('[data-bh-forward]:visible');
  await continueBeforeChoice.scrollIntoViewIfNeeded();
  await expect(continueBeforeChoice).toBeVisible();
  await expect(continueBeforeChoice).toBeDisabled();
  const style=page.locator('.bh-batch-content').getByRole('button',{name:bread?'Baguette':'Napolitaine classique',exact:true});
  await style.tap();
  await expect(style).toHaveAttribute('aria-pressed','true');
  const confirmation=page.locator('.bh-style-confirm').getByRole('button',{name:/^Quantité →$/});
  await unobscured(confirmation);
  const confirmationBounds=await confirmation.boundingBox();
  expect(confirmationBounds.y).toBeGreaterThanOrEqual(0);
  expect(confirmationBounds.y+confirmationBounds.height).toBeLessThanOrEqual(page.viewportSize().height);
  await expect(page.getByRole('heading',{name:bread?'Choisissez votre pain':'Quel style de pizza ?',exact:true})).toBeVisible();
 await page.locator('.bh-batch-actions').getByRole('button',{name:/^Quantité →$/}).tap();
  const quantity=page.getByLabel(bread?'Nombre de baguettes':'Nombre de pizzas',{exact:true});
  await quantity.fill('5');await quantity.blur();
  await expect.poll(async()=>({style:(await stored(page))?.styleKey,count:(await stored(page))?.numItems})).toEqual({style:bread?'baguette':'neapolitan',count:5});
  const chosenStyle=(await stored(page)).styleKey;
  // From-scratch setup is dough-only. Optional meal planning follows recipe generation.
  await expect(page.getByRole('button',{name:'Ajouter des garnitures — facultatif',exact:true})).toHaveCount(0);
  await expect(quantity).toHaveValue('5');
  expect((await stored(page)).styleKey).toBe(chosenStyle);
  const organise=page.locator('.bh-batch-actions').locator('[data-bh-forward]:visible');
  const quantityActions=page.locator('.bh-batch-actions');
  await expect(quantityActions).toHaveClass(/bh-step-actions/);
  await expect(quantityActions).toHaveCSS('position','fixed');
  await expect(page.getByText('Horaire de cuisson souhaité (facultatif)',{exact:true})).toHaveCount(0);
  for(const fraction of [0,.5,1]){
   await page.evaluate(f=>window.scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*f),fraction);
   await unobscured(organise);
   const r=await organise.boundingBox();
   expect(page.viewportSize().height-r.y-r.height).toBeGreaterThanOrEqual(23);
  }
  await expect.poll(()=>quantityActions.evaluate(el=>{
   const slot=el.closest('.bh-step-action-slot');
   return !!slot&&slot.getBoundingClientRect().height>=el.getBoundingClientRect().height;
  })).toBe(true);
  await organise.scrollIntoViewIfNeeded();
  await fits(page,organise);
  await unobscured(organise);
  const action=await organise.boundingBox();
  expect(action.height).toBeGreaterThanOrEqual(44);
  expect(action.y+action.height).toBeLessThanOrEqual(page.viewportSize().height+1);
  await noOverflow(page);
  await testInfo.attach('quantity-single-action-no-bottom-tabs',{body:await page.screenshot(),contentType:'image/png'});
  await organise.tap();
  await (async()=>{const k=page.locator('[data-kitchen-slider]:visible');if(await k.count())await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').tap();})();
  const timing=page.locator('#step-7:visible');
  await expect(timing).toBeVisible();
  await timing.getByRole('button',{name:'Étape précédente',exact:true}).tap();
  // Previous step from the bake time returns to the kitchen, then to quantity.
  await expect(page.locator('[data-kitchen-slider]:visible')).toBeVisible();
  await page.locator('.bh-batch-actions:visible').getByRole('button',{name:'Étape précédente',exact:true}).tap();
  await expect(quantity).toHaveValue('5');
  await organise.tap();
  await enterBakeTarget(page);
  if(mode==='custom'){
   await page.evaluate(()=>{const el=document.querySelector('[data-customize-link]');if(el){document.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));el.scrollIntoView({block:'center'});}});
   await page.getByRole('button',{name:/^Personnaliser( · | ma recette)/}).tap(); /* round 93: the bake time's Customize is a row, "Customize my bake" / « Personnaliser ma recette » */
   await expect(page.locator('#step-3:visible')).toBeVisible();
  }else{
   const generate=page.getByRole('button',{name:'Générer ma recette',exact:true});
   await generate.tap();
   // Five 320 g baguettes are one hand-mixed dough: Simple never asks the baker to reduce the bake.
   await expect(page.getByRole('button',{name:'Réduire ma quantité',exact:true})).toHaveCount(0);
   await expect.poll(async()=>(await stored(page))?.recipeGenerated).toBe(true);
   await (async()=>{const t=page.locator('.bh-bake-navigator-trigger:visible');if(await t.getAttribute('aria-expanded')!=='true')await t.tap();await page.getByRole('navigation',{name:'Votre fournée',exact:true}).getByRole('button',{name:/^Préparation/}).first().tap();})();
   await page.locator('section[data-direct-step]:visible [data-all-steps]').tap(); // round 78: the summary is in "All steps"
   await page.locator('[data-preparation-timing]:visible').getByRole('button',{name:'Ajuster les horaires',exact:true}).tap();
   await expect(timing).toBeVisible();
  }
  await expect.poll(async()=>(await stored(page)).tab).toBe(mode);
  await expect.poll(async()=>(await stored(page))?.numItems).toBe(5);
  expect((await stored(page)).styleKey).toBe(chosenStyle);
 });

 test(`${mode} ${bread?'bread':'pizza'}: generated bake exposes five consistent destinations`,async({page},testInfo)=>{
  await seed(page,{mode,bread});
  const before=await stored(page);
  for(const label of ['Liste de courses','Préparation','Cuisson & service','Recette','Mes choix']){
   await navigate(page,label);
   await expect(page.locator('#bh-bottom-nav')).toHaveCount(0);
  }
  const after=await stored(page);
  for(const key of ['tab','bakeType','styleKey','numItems','itemWeight','recipeGenerated'])expect(after[key],key).toEqual(before[key]);
  await testInfo.attach('six-destinations-return-to-bake',{body:await page.screenshot(),contentType:'image/png'});
 });
}

test('plain bread has useful shopping without requiring any filling selection',async({page},testInfo)=>{
 await seed(page,{bread:true,style:'pain_campagne'});
 await navigate(page,'Liste de courses');
 const flour=page.getByRole('checkbox',{name:/farine/i}).first();
 await expect(flour).toBeVisible();
 await flour.check();
 await expect(flour).toBeChecked();
 await navigate(page,'Recette');
 await navigate(page,'Liste de courses');
 await expect(flour).toBeChecked();
 expect(Object.keys((await stored(page)).sandwichParty?.qtys||{})).toHaveLength(0);
 await noOverflow(page);
 await testInfo.attach('plain-bread-shopping',{body:await page.screenshot(),contentType:'image/png'});
});

test('generated country bread offers no fillings (round 56, owner: a loaf to slice has none)',async({page},testInfo)=>{
 await seed(page,{bread:true,style:'pain_campagne'});
 const before=await stored(page);
 await expect(page.locator('[data-add-fillings]:visible')).toHaveCount(0);
 await noOverflow(page);
 await testInfo.attach('country-bread-recipe',{body:await page.screenshot(),contentType:'image/png'});
 await navigator(page).tap();
 const nav=page.getByRole('navigation',{name:'Votre fournée',exact:true});
 await expect(nav.getByText('Garnitures',{exact:true})).toHaveCount(0);
 await nav.getByRole('button',{name:/^Recette/}).tap();
 await expect(page.locator('.bh-navigator-current')).toContainText('Recette');
 expect((await stored(page)).numItems).toBe(before.numItems);
 await expect.poll(async()=>(await stored(page))?.styleKey).toBe('pain_campagne');
});

for(const bread of [true,false])test(`late ${bread?'bread fillings':'pizza toppings'} return to the exact dough step and keep completion and quantities`,async({page},testInfo)=>{
 // Round 70 (A): before its first step Preparation is a preview with nothing to tick; this test ticks, so it opens live.
 await seed(page,{activeTab:'guide',bread,beforeStartMin:-1});
 await navigate(page,'Préparation');
 await expect(page.locator('.bh-local-progress')).toBeEmpty();
 // Round 46 (B): steps open in place. Mixing records an actual time, so this navigation test ticks the first later
 // step that has a tick (waits have none), then opens the step after it. Round 60 (a): the bake is days away, so the
 // one button is the section's way on; the rows are opened in place directly.
 const current=openPrepStep(page);
 // Round 78: one step on the page; "Suivante ›" walks the steps in order (it never ticks).
 const nextStep=page.locator('.bh-direct-bar [data-step-next]');
 let ticked=-1;
 // Round 114: a later step is ticked early only once nothing before it is still to do: the mix first (it is due).
 await page.locator('[data-step-done]:visible input').first().click();
 for(let i=1;i<6&&ticked<0;i++){
  await toNext(page);
  // Round 82: an action on a page of several has its own named control ("Façonnage fait"); the folds are pages.
  const done=page.locator('[data-step-done]:visible input, [data-fold-tick]:visible input').first();
  // Round 50 (4): a step ticked more than 30 minutes ahead asks once; Tick ticks.
  if(await done.count()){await done.click();const yes=current.locator('[data-early-tick-yes]');if(await yes.count())await yes.click();await expect(done).toBeChecked();ticked=i;}
 }
 expect(ticked).toBeGreaterThan(0);
 await toNext(page);
 await expect(current).toHaveCount(1);
 const stepLabel=await current.getAttribute('data-guide-title');
 const progress=await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([key])=>key.startsWith('bh_guide_done_v2:')&&!key.endsWith(':view'))));
 expect(Object.keys(progress).length).toBeGreaterThan(0);
 const before=await stored(page);
 // The fillings button sits on the Preparation summary, not inside each step.
 await navigate(page,bread?'Garnitures':'Carte des pizzas'); // round 73 (3)
 if(bread){
  const article=page.getByRole('article').filter({has:page.getByRole('heading',{name:'Jambon-beurre',exact:true})});
  await article.getByRole('spinbutton').fill('2');
  await article.getByRole('spinbutton').blur();
 }else{
  const card=page.getByRole('group',{name:/^Margherita(?: · \d+)?$/});
  await card.getByRole('button',{name:/^\+/}).tap();
  await card.getByRole('button',{name:/^\+/}).tap();
 }
 await expect.poll(async()=>bread?(await stored(page))?.sandwichParty?.qtys?.['baguette-jambon-beurre']:Object.values((await stored(page))?.pizzaParty?.qtys||{}).reduce((sum,n)=>sum+n,0)).toBe(2);
 await expect.poll(async()=>(await stored(page))?.navigation?.returnTo?.destination).toBe('protocol');
 // Resume a persisted catalogue detour, not only the in-memory return path.
 // A reload mid-bake reopens it where it was, without a Resume card.
 await page.reload();
 await expect(page.locator(HOME_RESUME)).toHaveCount(0);
 await expect(page.getByRole('dialog',{name:'Ma sélection',exact:true})).toHaveCount(0);
 // The catalogue has its own heading while the return still points to Preparation.
 await expect(page.locator('.bh-navigator-current')).toContainText(bread?'Garnitures':/Pizzas|Pizza menu|Carte des pizzas/);
 const back=page.getByRole('button',{name:/^Retour à la préparation(?: →)?$/});
 await back.scrollIntoViewIfNeeded();
 await fits(page,back);
 await unobscured(back);
 const b=await back.boundingBox();
 expect(b.height).toBeGreaterThanOrEqual(44);
 expect(b.y+b.height).toBeLessThanOrEqual(page.viewportSize().height+1);
 await testInfo.attach('late-fillings-return-action',{body:await page.screenshot(),contentType:'image/png'});
 await back.tap();
 await expect(page.locator('.bh-navigator-current')).toContainText('Préparation');
 await expect(current).toHaveAttribute('data-guide-title',stepLabel);
 const choices=page.getByRole('region',{name:'À préparer',exact:true});
 const toPrepToppings=async()=>{await navigator(page).tap();await page.getByRole('navigation',{name:'Votre fournée',exact:true}).getByRole('button',{name:bread?/^Préparer les garnitures/:/^Garnitures/}).tap();await expect(page.locator('.bh-navigator-current')).toContainText('Garnitures');};
// Round 114: Preparation has no "Pâte / Garnitures" tabs; the toppings are a page of their own, under Preparation in
 // "Votre fournée", and the dough's page is where it was.
 await expect(choices).toHaveCount(0);
 await toPrepToppings();
 await expect(page.locator('section[data-direct-step]:visible')).toHaveCount(0);
 await navigate(page,'Préparation');
 await expect(current).toHaveAttribute('data-guide-title','Pointage')/* Round 114: the mix is ticked above, so the step due is the rise; never one read ahead */;
 expect(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([key])=>key.startsWith('bh_guide_done_v2:')&&!key.endsWith(':view'))))).toEqual(progress);
 await expect.poll(async()=>bread?(await stored(page))?.sandwichParty?.qtys?.['baguette-jambon-beurre']:Object.values((await stored(page))?.pizzaParty?.qtys||{}).reduce((sum,n)=>sum+n,0)).toBe(2);
 const after=await stored(page);
 for(const key of ['styleKey','numItems','itemWeight','eatTime','recipeGenerated'])expect(after[key],key).toEqual(before[key]);
 if(bread)expect(after.sandwichParty.qtys['baguette-jambon-beurre']).toBe(2);
 else expect(Object.values(after.pizzaParty?.qtys||{})).toContain(2);
 await navigate(page,'Cuisson & service');
 if(bread){await expect(choices.getByRole('button')).toHaveText(['Guide de cuisson','Assembler et servir']);await choices.getByRole('button',{name:'Assembler et servir',exact:true}).tap();}
 else{await expect(choices).toHaveCount(0);/* round 60 (a): Baking & serving is a list; the Bake row opens in place with its button to the cooking order */await openLastCookingRow(page);/* round 81: the Bake page's way on (the bar) is the bake order; round 95: the cards page's quiet link "‹ Guide de cuisson" replaced "← Four et conseils de cuisson" */await page.locator('.bh-direct-bar [data-cook-pizzas]').tap();await expect(page.getByRole('button',{name:'Guide de cuisson',exact:true}).filter({visible:true})).toBeVisible();}
 if(bread)await expect(page.getByRole('button',{name:'Un sandwich prêt',exact:true})).toBeVisible();
 // A late preparation detour must return to the active cooking queue or assembly view.
 await page.getByRole('button',{name:/^(?:Préparer les garnitures|Revoir la préparation des garnitures)$/}).tap();
 await expect(page.locator('.bh-navigator-current')).toContainText('Garnitures');
 await expect.poll(async()=>(await stored(page))?.navigation?.prepReturnToService).toBe('fillings');
 if(!bread){
  // The standard bar (round 20): back to the shopping list.
  await page.getByRole('button',{name:'Retour aux courses',exact:true}).filter({visible:true}).last().tap();
  await navigate(page,'Cuisson & service'); // round 114: from "Votre fournée"; it opens on the pizzas it was left on
 }else await page.getByRole('button',{name:'Revenir à l’assemblage →',exact:true}).tap();
 await expect(page.locator('.bh-navigator-current')).toContainText('Cuisson & service');
 if(bread)await expect(page.getByRole('button',{name:'Un sandwich prêt',exact:true})).toBeVisible();
 else await expect(page.getByRole('button',{name:'Guide de cuisson',exact:true}).filter({visible:true})).toBeVisible();
 await navigate(page,'Préparation');
 await expect(current).toHaveAttribute('data-guide-title','Pointage')/* the section opens on the step due (the mix is ticked), never on one read ahead */;
 expect(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([key])=>key.startsWith('bh_guide_done_v2:')&&!key.endsWith(':view'))))).toEqual(progress);
 await noOverflow(page);
 // The recommended forward path must include dough and baking, not jump
 // directly from shopping through toppings to serving.
 await navigate(page,'Liste de courses');
 await page.locator('[data-shopping-next]:visible').tap(); // round 114: it names the step it opens
 await expect(page.locator('section[data-direct-step]:visible')).toHaveCount(1);
 // Round 78: "Suivante ›" walks every step to the last, whose way on is "Cuisson & service →"; the fillings' own
 // preparation is the Garnitures tab of Preparation (the last step no longer leads to it).
 for(let i=0;i<20&&!(await page.locator('[data-direct-oven]:visible').count());i++)await toNext(page);
 await expect(page.locator('[data-direct-oven]')).toHaveAccessibleName(/^Étape suivante\u00a0: Préchauffer/);
 await toPrepToppings();
 await expect(page.locator('.bh-navigator-current')).toContainText('Garnitures');
 await navigate(page,'Cuisson & service');
 await expect(page.locator('.bh-navigator-current')).toContainText('Cuisson & service');
 // Round 114: from "Votre fournée" the section opens on the view it was left on (the pizzas, the assembly), as before; its
 // own "Guide de cuisson" leads to the oven's steps.
 await page.getByRole('button',{name:'Guide de cuisson',exact:true}).filter({visible:true}).first().tap();
 if(bread)await expect(choices.getByRole('button',{name:'Guide de cuisson',exact:true})).toHaveAttribute('aria-pressed','true');else await expect(choices).toHaveCount(0);
 // Round 81: Baking & serving is a direct guide; its last page's way on is the bake order on the bar (pizza), the
 // fillings' own button on the step (bread).
 await openLastCookingRow(page);
 if(bread)await page.getByRole('button',{name:'Assembler mes sandwichs →',exact:true}).tap();else await page.locator('[data-cook-pizzas]:visible').tap();
 if(bread)await expect(choices.getByRole('button',{name:'Assembler et servir',exact:true})).toHaveAttribute('aria-pressed','true');else await expect(page.getByRole('button',{name:'Guide de cuisson',exact:true}).filter({visible:true})).toBeVisible();
 expect(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([key])=>key.startsWith('bh_guide_done_v2:')&&!key.endsWith(':view'))))).toEqual(progress);
 await noOverflow(page);

});

test('fillings chosen after the Recipe lead on to Shopping without changing the dough',async({page})=>{
 await seed(page,{bread:true});
 await navigate(page,'Recette');
 const before=await stored(page);
 await page.locator('[data-add-fillings]:visible').tap();
 const article=page.getByRole('article').filter({has:page.getByRole('heading',{name:'Jambon-beurre',exact:true})});
 await article.getByRole('spinbutton').fill('1');
 await article.getByRole('spinbutton').blur();
 await expect.poll(async()=>(await stored(page))?.sandwichParty?.qtys?.['baguette-jambon-beurre']).toBe(1);
 await page.locator('[data-companion-action]:visible').getByRole('button',{name:'Liste de courses →',exact:true}).tap(); // round 23: as the Recipe's forward button
 await expect(page.locator('.bh-navigator-current')).toContainText('Liste de courses');
 await expect(page.getByRole('button',{name:'Retour aux garnitures',exact:true}).filter({visible:true})).toHaveCount(1);
 const after=await stored(page);
 for(const key of ['styleKey','numItems','itemWeight','eatTime','recipeGenerated'])expect(after[key],key).toEqual(before[key]);
 await noOverflow(page);
});

test('bread family card on home starts afresh, the unfinished bake kept; wraps and meal examples are discoverable',async({page})=>{
 await anonymous(page);await page.goto('/fr');
 await page.getByRole('button',{name:'Pain & repas',exact:true}).tap();
 await expect(page.getByRole('heading',{name:'Choisissez votre pain',exact:true})).toBeVisible();
 await expect(page.getByRole('link',{name:'Pitas & wraps',exact:true})).toBeVisible();
 const wrap=page.getByRole('button',{name:/^Pain à wrap · Laffa/});
 // One photo while browsing; the meal idea joins it once the bread is chosen.
 await expect(wrap.locator('img')).toHaveCount(1);
 await expect(wrap).toHaveAttribute('data-meal-src',/\.webp$/);
 const brioche=page.getByRole('button',{name:/^Brioche\b/});await expect(brioche.locator('img')).toHaveCount(1);
 await page.getByRole('button',{name:/^Pita à poche/}).tap();
 await page.locator('.bh-batch-actions').getByRole('button',{name:/^Quantité →$/}).tap();
 const quantity=page.getByLabel('Nombre de pièces',{exact:true});await quantity.fill('5');await quantity.blur();
 // The style is changed with Previous step (or the step summary); no recap line.
 await expect(page.locator('.bh-batch-context')).toHaveCount(0);
 await page.locator('.bh-batch-actions:visible').getByRole('button',{name:'Étape précédente',exact:true}).tap();
 await page.locator('.bh-style-confirm').getByRole('button',{name:'Étape précédente',exact:true}).tap();
 await expect(page.getByRole('dialog')).toHaveCount(0);
 await expect(page.getByRole('heading',{name:'Que souhaitez-vous préparer ?',exact:true})).toBeVisible();
 // Round 18 (H2): a family card on home always starts a fresh bake; the unfinished one is kept (My bakes).
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null')?.numItems)).toBe(5);
 await page.getByRole('button',{name:'Pain & repas',exact:true}).tap();
 await expect(page.getByRole('heading',{name:'Choisissez votre pain',exact:true})).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>JSON.parse(JSON.parse(localStorage.getItem('bh_previous_bake_v1')).session).numItems)).toBe(5);
 await page.getByRole('button',{name:/^Pita à poche/}).tap();
 await page.locator('.bh-batch-actions').getByRole('button',{name:/^Quantité →$/}).tap();
 await expect(quantity).not.toHaveValue('5');
 await noOverflow(page);
});

test('landing photos stay above text and bread meal examples are readable',async({page})=>{
 await anonymous(page);await page.goto('/fr');
 for(const card of await page.locator('.bh-opening-choice').all()){
  await expect(card).toBeVisible();
  expect(await card.evaluate(el=>{
   const media=el.querySelector('.bh-opening-photo').getBoundingClientRect(); // round 114: one picture each
   const copy=el.querySelector('.bh-opening-name').getBoundingClientRect();
   return copy.top>=media.top&&copy.bottom<=media.bottom+1&& // round 145: the name is on the photo, whole
   [...el.querySelectorAll('img')].every(img=>{const r=img.getBoundingClientRect();return r.top>=media.top-1&&r.bottom<=media.bottom+1&&r.right<=media.right+1;});
  })).toBe(true);
 }
 await page.getByRole('button',{name:'Pain & repas',exact:true}).tap();
 const loaves=page.locator('#bread-group-loaves').locator('..').locator('.bh-bread-style-card');
 await expect(loaves).toHaveCount(6);
 const sources=[];
 // Browsing: one photo per bread, no captions; the meal idea is on the card as data.
 for(const card of await loaves.all()){
  await card.scrollIntoViewIfNeeded();
  const photos=card.locator('.bh-bread-photo');await expect(photos).toHaveCount(1);
  await expect(card.locator('.bh-bread-photo-caption')).toHaveCount(0);
  // Round 67 (07): a square thumbnail with the name beside it (it was above a wide photo).
  const title=await card.locator('.bh-bread-card-title').boundingBox(),photo=await photos.first().boundingBox();
  expect(title.x).toBeGreaterThanOrEqual(photo.x+photo.width);
  await expect.poll(()=>photos.locator('img').evaluateAll(images=>images.every(img=>img.complete&&img.naturalWidth>0))).toBe(true);
  sources.push(await card.getAttribute('data-meal-src'));
 }
 // Round 31, item 10: choosing a bread keeps its one photo (the "The bread / Tartine idea" pair is gone).
 const chosen=loaves.first();await chosen.tap();
 await expect(chosen.locator('.bh-bread-photo')).toHaveCount(1);
 await expect(chosen.locator('.bh-bread-photo-caption')).toHaveCount(0);
 // Round 56 (owner): a meal idea only for a bread that offers fillings; of the loaves, the pain de mie alone.
 expect(sources.filter(Boolean).length).toBe(1);await noOverflow(page);
 await page.getByRole('button',{name:'Pain à wrap · Laffa',exact:true}).tap();
 await page.locator('.bh-batch-actions').getByRole('button',{name:/^Quantité →$/}).tap();
 await expect(page.getByLabel('Nombre de pièces',{exact:true})).toBeVisible();
});

test('Custom: editable weight and sequential equipment preserve choices when going back',async({page},testInfo)=>{
 await anonymous(page);await page.goto('/fr');
 await page.getByRole('button',{name:'Pizza',exact:true}).tap();
 await page.locator('.bh-batch-content').getByRole('button',{name:'Napolitaine classique',exact:true}).tap(); // round 59: the contemporary card sits beside it
 await page.locator('.bh-batch-actions').getByRole('button',{name:/^Quantité →$/}).tap();
 // Size, crust and weight sit behind Adjust on Quantity, in every path.
 const weight=page.getByLabel('Pâte par pizza (g)',{exact:true});
 await expect(weight).toHaveCount(0);
 await page.locator('[data-adjust-weight]').tap();
 await page.getByRole('button',{name:/^Grande/}).tap();
 await page.getByRole('button',{name:'Généreuse',exact:true}).tap();
 const sized=Number((await page.locator('[data-each-pizza]').innerText()).match(/(\d+)\s*g/)[1]);
 expect(sized).toBeGreaterThan(260);
 await page.locator('[data-adjust-grams]').tap();
 await weight.fill('300');await weight.blur();
 await expect(weight).toHaveValue('300');
 const reset=page.getByRole('button',{name:/^Revenir au poids conseillé/});
 await expect(reset).toBeVisible();await reset.tap();
 await expect(reset).toHaveCount(0);
 await expect(page.locator('[data-each-pizza]')).toContainText(new RegExp(`${sized}\\s*g`));
 await expect.poll(async()=>(await stored(page))?.itemWeight).toBe(sized);
 await startCustom(page);
 await openCustomSection(page,'Peaufiner');
 await expect(page.getByLabel('Diamètre',{exact:false})).toHaveCount(0);
 await openCustomSection(page,'Équipement');
 const step=page.locator('#step-3');
 await expect(step.getByRole('heading',{name:'Four',exact:true})).toBeVisible();
 await step.getByRole('button',{name:/Four à pizza compact/}).tap();
  await step.locator('.bh-step-actions').locator('[data-bh-forward]:visible').tap();
  await expect(step.getByRole('heading',{name:'Pétrissage',exact:true})).toBeVisible();
 await step.getByRole('button',{name:/Robot pâtissier/}).tap();
  await step.locator('.bh-step-actions').getByRole('button',{name:'Étape précédente',exact:true}).tap();
  await expect(step.getByRole('heading',{name:'Four',exact:true})).toBeVisible();
 await expect.poll(async()=>(await stored(page))?.mixerType).toBe('stand');
  await step.locator('.bh-step-actions').locator('[data-bh-forward]:visible').tap();
  await step.locator('.bh-step-actions').locator('[data-bh-forward]:visible').tap();
 // Equipment leads to Flour: Fridge & water lives in Fine-tune since 14 Nov 2026.
 const climate=page.locator('#step-6');await expect(climate).toBeVisible();
 const actionBar=climate.locator('.bh-step-actions');
 const forward=actionBar.locator('[data-bh-forward]:visible');
 async function fixedAction(){
  await expect.poll(()=>actionBar.evaluate(el=>getComputedStyle(el).position)).toBe('fixed');
  await fits(page,actionBar);await unobscured(forward);
  const geometry=await actionBar.boundingBox();
  expect(Math.abs(geometry.y+geometry.height-page.viewportSize().height)).toBeLessThanOrEqual(2);
  const slot=await climate.locator('.bh-step-action-slot').boundingBox();
  expect(slot.height).toBeGreaterThanOrEqual(geometry.height-1);
 }
 // Reproduce the report at the top, with expanded sections, and while scrolling.
 await fixedAction();
 // "Your bake" is a modal sheet (16 Nov 2026): it covers the bar while open, and closing it gives the bar back.
 await navigator(page).tap();await expect(page.getByRole('dialog',{name:'Votre fournée'})).toBeVisible();
 await page.keyboard.press('Escape');await fixedAction();await noOverflow(page);
 await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight/2));
 await fixedAction();
 // Stuck geometry only means something once the page has scrolled; a step
 // shorter than the screen (the kitchen step after the kitchen moved to the
 // bake time) has nothing to scroll.
 await expect.poll(()=>page.evaluate(()=>{
  if(window.scrollY===0)return true;
  const header=document.querySelector('.bh-header-stack').getBoundingClientRect();
  const bar=document.querySelector('.bh-bake-navigator-trigger').getBoundingClientRect();
  return Math.abs(header.top)<2 && bar.top>=header.top && bar.bottom<=header.bottom+1;
 })).toBe(true);
 await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));await fixedAction();
 const lastField=climate.locator('input:visible,select:visible').last();
 // Round 86 (D): the search sits right under the sticky bars at the page's end; scrollIntoViewIfNeeded leaves an element
 // already inside the viewport where it is, so it is centred explicitly (the check is the field's reach, not the scroll).
 await lastField.evaluate(el=>el.scrollIntoView({block:'center'}));
 await unobscured(lastField);
 const back=climate.getByRole('button',{name:'Étape précédente',exact:true});
 await back.scrollIntoViewIfNeeded();await fits(page,back);await unobscured(back);
 await noOverflow(page);
 await testInfo.attach('climate-back-and-continue',{body:await page.screenshot(),contentType:'image/png'});
 await climate.getByRole('button',{name:'Étape précédente',exact:true}).tap();
 // Round 55 (owner): back from Flour lands on Kneading, the Equipment page the baker left.
 await expect(step.getByRole('heading',{name:'Pétrissage',exact:true})).toBeVisible();
 await expect.poll(async()=>(await stored(page))?.mixerType).toBe('stand');
 await expect.poll(async()=>(await stored(page))?.ovenType).toBe('pizza_oven');
 await step.getByRole('button',{name:/Pétrin (?:à spirale|spiral)/}).tap();
 await expect.poll(async()=>(await stored(page))?.waterMethod).toBe('direct');
  // The ice method sits in Fine-tune's Fridge & water group, with a spiral mixer only.
  await openCustomSection(page,'Peaufiner');
  const fine=page.locator('#step-10');
  // Round 42 (7): the water rows open from "+ Water".
  // The page holds a new step at its top until the reader scrolls (usePageTop): mark a finger scroll (Chromium snapped the chip back under the bar).
  await page.evaluate(()=>window.dispatchEvent(new Event('touchmove')));
  {const water=fine.locator('[data-finetune-chip="water"]:visible');if(await water.count()){await water.evaluate(el=>el.scrollIntoView({block:'center'}));await water.tap();}}
  const cooling=fine.getByRole('combobox',{name:/Si un refroidissement est nécessaire/});
  await expect(cooling).toHaveValue('direct');
  await expect(fine.getByText('Vérifiez que votre pétrin accepte la glace.',{exact:true})).toBeVisible();
  await cooling.selectOption('premelt');
  await openCustomSection(page,'Équipement');
  await step.locator('.bh-step-actions').locator('[data-bh-forward]:visible').tap();
  await step.getByRole('button',{name:/Pétrin (?:à spirale|spiral)/}).tap();
  await expect.poll(async()=>(await stored(page))?.waterMethod).toBe('premelt');
 await step.getByRole('button',{name:/Robot pâtissier/}).tap();
 await expect.poll(async()=>(await stored(page))?.waterMethod).toBe('premelt');
});

test('Custom: batch details are conditional and setup headings reset above the fold',async({page})=>{
 await anonymous(page);await page.goto('/fr');
 await page.getByRole('button',{name:'Pizza',exact:true}).tap();
 await page.locator('.bh-batch-content').getByRole('button',{name:'Napolitaine classique',exact:true}).tap(); // round 59: the contemporary card sits beside it
 await page.locator('.bh-batch-actions').getByRole('button',{name:/^Quantité →$/}).tap();
 const count=page.getByLabel('Nombre de pizzas',{exact:true});
 await count.fill('7');await count.blur();
 await startCustom(page);
 const step=page.locator('#step-3');
 await step.getByRole('button',{name:/Four à pizza compact/}).tap();
 await expect(step.getByRole('button',{name:/Four à pizza compact/})).toHaveAttribute('aria-pressed','true');
  await step.locator('.bh-step-actions').locator('[data-bh-forward]:visible').tap();
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(0);
 await step.getByRole('button',{name:/Robot pâtissier/}).tap();
 await expect(step.getByRole('textbox',{name:'Nombre de pétrissées',exact:true})).toHaveValue('2');
 await step.getByRole('button',{name:/Pétrin (?:à spirale|spiral)/}).tap();
 await expect(step.getByRole('textbox',{name:'Nombre de pétrissées',exact:true})).toHaveCount(0);
 // One spiral batch with room to spare needs no batch card (14 Nov 2026).
 await expect(step.getByRole('region',{name:'Nombre de pétrissées',exact:true})).toHaveCount(0);
 await expect(step.getByText('Capacité de mon pétrin')).toHaveCount(0);
 
 // Equipment leads straight to Flour (Fridge & water is in Fine-tune since 14 Nov 2026).
 await step.locator('.bh-step-actions').locator('[data-bh-forward]:visible').tap();
  const flour=page.locator('#step-6');
  await expect(flour).toBeVisible();await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(0);
  await unobscured(flour.getByRole('heading',{name:'Quelle farine utilisez-vous ?',exact:true}));
  const search=flour.getByRole('searchbox');
  await search.fill('Nuvola');
  // Leave search focused: one real tap must select, even after typing.
  await flour.getByRole('button',{name:/^Caputo Nuvola W/}).tap();
  // Round 46 (A): the chosen flour is a card on the baker's flours; round 51 (2): the search stays on the same page.
  await expect(flour.locator('[data-flour-card][data-selected=true]')).toContainText('Caputo Nuvola');
  await expect(search).toBeVisible();
  await search.fill('Pizzeria');
  await flour.getByRole('button',{name:/^Caputo Pizzeria W/}).tap();
  await expect(flour.locator('[data-flour-card][data-selected=true]')).toContainText('Caputo Pizzeria');
  await flour.locator('.bh-step-actions').locator('[data-bh-forward]:visible').tap();
  await expect(flour).toHaveCount(0);await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(0);
});


test('page landing survives delayed Safari viewport changes and history restore without pulling back user scrolling',async({page},info)=>{
 await anonymous(page);await page.goto('/fr');
 await page.getByRole('button',{name:'Pizza',exact:true}).tap();
 await page.locator('.bh-batch-content').getByRole('button',{name:'Napolitaine classique',exact:true}).tap(); // round 59: the contemporary card sits beside it
 await page.locator('.bh-batch-actions').getByRole('button',{name:/^Quantité →$/}).tap();
 // Reproduce the recording: scroll the long quantity page, let the browser
 // viewport expand, then enter the short mode page via its bottom action.
 await page.evaluate(()=>{document.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));window.scrollTo(0,document.documentElement.scrollHeight);});
 const originalSize=page.viewportSize();
 await page.setViewportSize({...originalSize,height:originalSize.height+70});
 await page.locator('.bh-batch-actions').locator('[data-bh-forward]:visible').tap();
 await (async()=>{const k=page.locator('[data-kitchen-slider]:visible');if(await k.count())await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').tap();})();
 await expect(page.locator('.bh-header-stack .bh-bake-navigator')).toHaveCount(1);
 await expect(page.locator('.bh-header-stack .bh-bake-navigator-trigger')).toHaveCount(1); // round 114: one bar, in the header
 await expect(page.locator('.bh-header-stack')).toHaveCSS('position','sticky');
 // Keep enough document height to reproduce a retained scroll offset even
 // when this particular two-card page otherwise fits the test viewport.
 await page.addStyleTag({content:'[data-navigation-page]{min-height:calc(100dvh + 300px)!important}'});
 const heading=page.locator('#step-7 .bh-page-title').first() /* round 114: the question is the page's title */;
 const clearHeading=async(atTop=true)=>{
  if(atTop)await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(0);
  await expect.poll(()=>heading.evaluate(el=>{
   const r=el.getBoundingClientRect(),bar=document.querySelector('.bh-bake-navigator').getBoundingClientRect();
   const hit=document.elementFromPoint(r.x+8,r.y+2);
   return r.top>=bar.bottom&&!!hit&&(hit===el||el.contains(hit));
  })).toBe(true);
 };
 await clearHeading();
 // Safari may retain an offset without a resize after the initial frames.
 await page.waitForTimeout(150);
 await page.evaluate(()=>window.scrollTo({top:85,behavior:'instant'}));
 await clearHeading(false);
 // A visual-viewport scroll can happen independently from window resize.
 await page.evaluate(()=>{window.scrollTo({top:85,behavior:'instant'});window.visualViewport?.dispatchEvent(new Event('scroll'));});
 await clearHeading(false);
 // Model a late browser viewport adjustment, after the initial two frames.
 await page.evaluate(()=>window.scrollTo({top:35,behavior:'instant'}));
 const size=page.viewportSize();await page.setViewportSize({...size,height:size.height+80});
 await clearHeading();
 await info.attach('full-mode-heading-after-viewport-change',{body:await page.screenshot(),contentType:'image/png'});
 // A new deliberate reading gesture ends landing ownership.
 await page.evaluate(()=>{document.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));window.scrollTo({top:65,behavior:'instant'});});
 const readingY=await page.evaluate(()=>scrollY);expect(readingY).toBeGreaterThan(0);
 // A deliberate scroll keeps both navigation controls in reach.
 await expect.poll(()=>page.evaluate(()=>{
  const header=document.querySelector('.bh-header-stack').getBoundingClientRect();
  const bar=document.querySelector('.bh-bake-navigator-trigger').getBoundingClientRect();
  return Math.abs(header.top)<2 && bar.top>=header.top && bar.bottom<=header.bottom+1;
 })).toBe(true);
 await page.setViewportSize(size);await page.waitForTimeout(100);
 expect(await page.evaluate(()=>scrollY)).toBe(readingY);
 // BFCache pageshow is a fresh arrival even when React does not remount.
 await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
 await clearHeading();
 await page.reload();await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(0);
});

for(const bread of [false,true])test(`clean preparation ${bread?'bread':'pizza'}: shared progress and actions follow instructions`,async({page})=>{
 await seed(page,{activeTab:'guide',bread,beforeStartMin:30});
 await navigate(page,'Préparation');
 await expect(page.getByRole('region',{name:'À préparer',exact:true})).toHaveCount(0);
 // Round 46 (B): one progression, no pager: no step numbers, no "Vue d’ensemble"; a step opens in place.
 await expect(page.locator('.bh-local-progress')).toBeEmpty();
 const current=openPrepStep(page);
 // Round 61 (5): 30 min before the start its card is open here, not yet due: the button is the section's way on.
 // Round 65 (T1): the button names the step ahead; never the way on before the oven.
 // Round 78: a direct guide: one step on the page, no step number, the bar's "Suivante ›"; the overview is a sheet.
 await expect(current).toHaveCount(1);
 await expect(page.locator('.bh-direct-bar [data-step-next]')).toHaveCount(1);
 await expect(page.locator('[data-direct-oven]:visible')).toHaveCount(0);
 await expect(page.locator('.bh-local-progress')).not.toContainText(/Étape \d/);
 await expect(current).not.toContainText(/Étape \d/);
 expect(await page.locator('[data-guide-phase="preparation"]:visible').count()).toBe(1);
 await current.locator('[data-all-steps]').tap();
 expect(await page.getByRole('dialog').locator('[data-sheet-row]').count()).toBeGreaterThan(1);
 await page.getByRole('dialog').getByRole('button',{name:'Fermer',exact:true}).tap();
 await noOverflow(page);
});

for(const bread of [false,true])test(`late ${bread?'bread':'pizza'} surplus keeps the quantity decision explicit`,async({page})=>{
 await seed(page,{activeTab:'guide',bread,style:bread?'pita':'neapolitan'});
 await navigate(page,'Préparation');
 await navigate(page,bread?'Garnitures':'Carte des pizzas'); // round 73 (3)
 if(bread){
  const input=page.getByRole('article').first().getByRole('spinbutton');
  await input.fill('6');await input.blur();
 }else{
  const card=page.getByRole('group',{name:/^Margherita(?: · \d+)?$/});
  for(let i=0;i<6;i++)await card.getByRole('button',{name:/^\+/}).tap();
 }
 await expect.poll(async()=>(await stored(page))?.numItems).toBe(4);
 if(bread){
  await page.getByRole('button',{name:'Vérifier la quantité de pain',exact:true}).tap();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect.poll(async()=>(await stored(page))?.numItems).toBe(4);
  await page.getByRole('dialog').getByRole('button',{name:/^Retour à la préparation/}).tap();
 }else{
  // Round 45 (10): the surplus is said under the title with both fixes; the bar goes back as usual (inform, don't force).
  await expect(page.locator('[data-over-pick]')).toContainText('retirez 2 pizzas');
  await page.getByRole('button',{name:/^Retour à la préparation/}).filter({visible:true}).last().tap();
 }
 await expect(page.locator('.bh-navigator-current')).toContainText('Préparation');
 expect((await stored(page)).numItems).toBe(4);
});

for(const mode of ['simple','custom']){
 for(const bread of [true,false])test(`${mode}: ${bread?'bread':'plain pizza'} finishes with save and share`,async({page})=>{
  await seed(page,{mode,bread,activeTab:'service',beforeStartMin:-1440}); // round 114: at the bake's time (a step far ahead has no "Étape faite")
  // Round 81: Baking & serving is a direct guide; its last page (Next step › to the end).
  const cooling=await openLastCookingRow(page);
  await page.locator('[data-step-done]:visible input').check();
  const end=page.getByRole('region',{name:'Fin de la fournée',exact:true});
  await expect(end).toBeVisible();
  await expect(end.getByRole('button',{name:'Enregistrer',exact:true})).toBeVisible();
  await expect(end.getByRole('button',{name:'Partager',exact:true})).toBeVisible();
  await page.locator('[data-step-done]:visible input').uncheck();
  await expect(end).toHaveCount(0);
 });
 for(const recipe of [{style:'baguette',id:'baguette-jambon-beurre'},{style:'laffa',id:'laffa-shawarma-poulet'}])test(`${mode}: ${recipe.style} assembly finishes with save and share`,async({page})=>{
  await seed(page,{mode,bread:true,style:recipe.style,activeTab:'service',fillings:{[recipe.id]:1}});
  await page.getByRole('region',{name:'À préparer',exact:true}).getByRole('button',{name:'Assembler et servir',exact:true}).tap();
  const end=page.getByRole('region',{name:'Fin de la fournée',exact:true});
  await expect(end).toHaveCount(0);
  await page.getByRole('button',{name:recipe.style==='laffa'?'Un wrap prêt':'Un sandwich prêt',exact:true}).tap();
  await expect(end).toContainText('Tout est prêt. Bon appétit !');
  await expect(end.getByRole('button',{name:'Enregistrer',exact:true})).toBeVisible();
  await expect(end.getByRole('button',{name:'Partager',exact:true})).toBeVisible();
  await page.reload();
  await expect(page.locator(HOME_RESUME)).toHaveCount(0);
  await expect(end).toBeVisible();
  await page.getByRole('button',{name:'Annuler le dernier',exact:true}).tap();
  await expect(end).toHaveCount(0);
 });
}

test('anonymous save can reopen account sign-in after local save',async({page})=>{
 await seed(page,{bread:false,activeTab:'recipe'});
 // Round 114: keeping the bake in the account is Menu's first row (and the Recipe's foot), no longer a header button.
 const save=async()=>{await page.locator('.bh-header-menu').tap();await page.locator('#bakerhub-menu [data-keep-account]').getByRole('button',{name:'Garder dans mon compte',exact:true}).tap();};
 await save();
 const menu=page.getByRole('dialog',{name:'Menu',exact:true});
 await expect(menu).toContainText('Connectez-vous pour enregistrer cette recette dans votre compte');
 await page.keyboard.press('Escape');
 await expect(menu).toHaveCount(0);
 await save();
 await expect(menu).toContainText('Connectez-vous pour enregistrer cette recette dans votre compte');
});

test.describe('guided piadina with cooking time set in planning',()=>{
 test.use({timezoneId:'UTC'});
 test('two setup steps lead to preparation, completion notes and a new bake',async({page},testInfo)=>{
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.clock.setFixedTime(new Date('2030-05-10T10:00:00Z'));
  await anonymous(page);await page.goto('/fr');
  await page.getByRole('button',{name:'Pain & repas',exact:true}).tap();
  await page.locator('.bh-batch-content').getByRole('button',{name:'Galette à garnir · Piadina',exact:true}).tap();
  await page.locator('.bh-batch-actions').getByRole('button',{name:/^Quantité →$/}).tap();
  await page.getByLabel('Nombre de pièces',{exact:true}).fill('5');
  await page.getByLabel('Nombre de pièces',{exact:true}).blur();
  await expect(page.getByLabel('Horaire de cuisson souhaité',{exact:true})).toHaveCount(0);
  await page.locator('.bh-batch-actions').locator('[data-bh-forward]:visible').tap();
  const plan=page.getByRole('region',{name:'Repos et cuisson',exact:true});
  await expect(plan).toBeVisible();
  const cookingTime=page.getByLabel('Quand commencer la cuisson des piadinas ?',{exact:true});
  await cookingTime.fill('');await cookingTime.blur();await expect(cookingTime).toHaveValue('');
  await expect(plan.getByRole('button',{name:'Valider le planning',exact:true})).toHaveCount(0);
  await cookingTime.fill('2030-05-10T18:00');await cookingTime.blur();
  await expect(cookingTime).toHaveValue('2030-05-10T18:00');
  await page.getByRole('button',{name:'Générer ma recette',exact:true}).tap();
  await expect.poll(async()=>(await stored(page))?.eatTime).toBe(Date.parse('2030-05-10T18:00:00Z'));
  await expect.poll(async()=>{const s=await stored(page);return {generated:s?.recipeGenerated,style:s?.styleKey,oven:s?.ovenType,count:s?.numItems};}).toEqual({generated:true,style:'piadina',oven:'griddle',count:5});
  // Round 70 (A): live from the first step's time (before it Preparation is a preview with nothing to tick).
  await page.clock.setFixedTime(new Date((await stored(page)).startTime+60000));
  await navigate(page,'Préparation');
  // Round 46 (B): the steps open in place; a wait (the rest) has no tick. Round 60 (a): the mix is hours away, so the
  // one brown button is the way on to Cuisson & service; the first row is opened in place.
  // Round 65 (T1): the mix hours away, the button names it ("Ensuite : … ↓"), never Cuisson & service.
  // Round 78: the direct guide opens on the mix (due), "Suivante ›" walks the steps.
  await expect(page.locator('.bh-direct-bar [data-step-next]')).toHaveCount(1);
  await expect(openPrepStep(page)).toHaveCount(1);
  // Round 50 (3): the button names the next ACTION by the clock (the rest, a wait, is not one): once the mix is ticked
  // it leads to Cuisson & service.
  for(let i=0;i<3;i++){
   if(await page.locator('[data-direct-oven]:visible, section[data-guide-phase="cooking"]:visible:has([id^="bake-step-"])').count())break;
   const step=openPrepStep(page);
   await expect(step).toHaveCount(1);
   const tick=page.locator('[data-step-done]:visible input').first();
   // Round 50 (4): a step ticked more than 30 minutes ahead asks once; Tick ticks.
   if(await tick.count()){await tick.click();const yes=step.locator('[data-early-tick-yes]');if(await yes.count())await yes.click();await expect(tick).toBeChecked();}
   if(i<2)await toNext(page);
  }
  // Round 114: a step far ahead has no "Étape faite": the oven's steps are ticked at their time.
  await page.clock.setFixedTime(new Date('2030-05-10T18:00:00Z'));
  await navigate(page,'Cuisson & service');
  // Round 81: Cuisson & service is a direct guide like Preparation; each page is ticked, Suivante › to the next.
  const cooking=page.locator('section[data-guide-phase="cooking"][data-direct-step]:visible');
  for(let i=0;i<6;i++){
   // Round 82: the griddle heats 5 min before cooking (the same quarter hour): one page, each action with its own control.
   // Round 114: once done, a step's control moves above the bar: the next one still to do is looked for again.
   for(let k=0;k<4;k++){const box=page.locator('[data-step-done]:visible:not([data-done-place="undo"]) input').first();if(!await box.count())break;await box.click();await page.waitForTimeout(250);}
   if(!(await page.locator('.bh-direct-bar [data-step-next]').count()))break;
   await nextStep(page);
  }
  const end=page.getByRole('region',{name:'Fin de la fournée',exact:true});
  await expect(end.getByRole('button',{name:'Enregistrer',exact:true})).toBeVisible();
  // Round 101 (8): one notes field, in the bake's rating sheet (round101.spec.cjs); the end of the bake has no second box.
  await expect(end.getByRole('textbox',{name:'Mes notes pour la prochaine fois',exact:true})).toHaveCount(0);
  await noOverflow(page);
  await testInfo.attach('piadina-completion-notes',{body:await page.screenshot(),contentType:'image/png'});
  await end.getByRole('button',{name:'Refaire cette recette',exact:true}).tap();
  await expect(page.getByRole('dialog',{name:'Refaire cette recette ?',exact:true})).toHaveCount(0);
  // Bake again opens on how much (18 Nov 2026 retention round 3).
  await expect(page.getByLabel('Nombre de pièces',{exact:true})).toBeVisible();
  await expect.poll(async()=>{const s=await stored(page);return {generated:s?.recipeGenerated,count:s?.numItems,style:s?.styleKey};}).toEqual({generated:false,count:5,style:'piadina'});
  await expect(end).toHaveCount(0);expect(errors).toEqual([]);
 });
});

for(const locale of ['fr','en'])test(`${locale}: My bake combines setup with choices and section menu does not move content`,async({page})=>{
 await seed(page,{bread:false,locale});
 const label=locale==='fr'?'Mes choix':'My choices'; // round 76
 await navigate(page,label,locale);
 await expect(page.getByRole('heading',{name:locale==='fr'?'Que souhaitez-vous modifier\u00a0?':'What would you like to change?',exact:true})).toBeVisible();
 const heading=page.getByRole('heading',{name:locale==='fr'?'Que souhaitez-vous modifier\u00a0?':'What would you like to change?',exact:true});
 const before=await heading.boundingBox();
 await navigator(page).tap();
 const after=await heading.boundingBox();
 expect(after.y).toBe(before.y);
 await expect(page.locator('[data-destination-label]')).toHaveCount(5);
 await expect(page.locator('.bh-header').getByRole('button',{name:/^(Back|Retour)$/})).toHaveCount(0);
 await page.keyboard.press('Escape');
 await expect(navigator(page)).toHaveAttribute('aria-expanded','false');
});
