// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

// 6 Dec 2026 round 45 (CLAUDE.md, round 45): the owner's 5 Dec review, the quick items. The owner's own bake: a
// Custom Neapolitan with a poolish, a tabletop oven and a spiral mixer at 28 °C, Sat 5 Dec 9:20 for Sun 11:30.
// EN/FR, run at 320 and 390.
test.use({serviceWorkers:'block'});
const SGT=s=>Date.parse(s+'+08:00');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const lastStore=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_last_equipment_v1')||'{}'));
async function start(page,at,lang,last){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([p,l])=>{if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);if(l&&!localStorage.getItem('bh_last_equipment_v1'))localStorage.setItem('bh_last_equipment_v1',l);},[JSON.stringify({version:1,weekdayAsked:true}),last?JSON.stringify(last):null]);
 await page.goto(lang==='fr'?'/fr':'/');
}
const fwdB=page=>page.locator('.bh-batch-actions:visible [data-bh-forward]:visible');
const fwd=page=>page.locator('.bh-step-actions:visible [data-bh-forward], [data-bh-forward]:visible').first();
async function toBakeTime(page,fr){
 await page.getByRole('button',{name:'Pizza',exact:true}).tap();
 await page.getByRole('button',{name:fr?'Napolitaine classique':'Classic Neapolitan',exact:true}).tap();
 await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
 await fwdB(page).first().tap();await fwdB(page).tap();
 const t=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});await t.fill('2026-12-06T11:30');await t.blur();
}
/** Walk Custom to Fine-tune without choosing anything the step preselected; `pick` taps a preferment on its step. */
async function walkToFineTune(page,pick){
 for(let i=0;i<12&&!(await page.locator('[data-finetune-chips]:visible').count());i++){
  if(pick&&await page.locator('#step-8:visible').count())await page.locator('#step-8:visible').getByRole('button',{name:new RegExp('^'+pick)}).first().tap();
  if(await fwd(page).isDisabled()){
   const flour=page.getByText('Caputo Pizzeria',{exact:true}).filter({visible:true});
   if(await flour.count())await flour.first().tap();
   else{const opt=page.getByRole('button',{name:/^(Instant dry yeast|Levure sèche instantanée)/}).filter({visible:true});if(await opt.count())await opt.first().tap();else await page.locator('[id^="step-"]:visible [role="button"][aria-pressed], [id^="step-"]:visible button[aria-pressed]').first().tap();}
  }
  await fwd(page).tap();await page.waitForTimeout(500);
 }
}
async function create(page){
 await fwd(page).tap();await page.waitForTimeout(1200);
 const sheet=page.locator('[data-decision-sheet]');
 if(await sheet.locator('[data-simple-keep-all], [data-simple-keep]').count())await sheet.locator('[data-simple-keep-all], [data-simple-keep]').first().tap();
 await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
}
const lines=loc=>loc.evaluate(e=>{const r=document.createRange();r.selectNodeContents(e);return new Set([...r.getClientRects()].filter(x=>x.width>1).map(x=>Math.round(x.top))).size;});
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);}

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 45 (${lang})`,()=>{
  test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB'});

  test('the owner’s bake: subtitle, notes, preferment, chips, water, editor, toppings row, more pizzas than balls',async({page})=>{
   test.setTimeout(300000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   // Last time's oven and mixer, and a preferment stored under the round-37 key (which also held walked-past presets).
   await start(page,SGT('2026-12-05T09:20'),lang,{ovenPizza:'pizza_oven',mixer:'spiral',kitchenTemp:28,prefPizza:'poolish'});
   await toBakeTime(page,fr);
   // 1: the subtitle. Round 63 (item 2): it says what the recipe is made with (it named Custom's steps, "oven, flour,
   // preferment, water…"); one line where it fits, two at most.
   // Round 65 (review 13): the same words, one quiet line directly above Generate.
   // Round 71 (owner): no assumptions line; Customize is one quiet row under Generate.
   await expect(page.locator('[data-simple-assumptions]')).toHaveCount(0);
   await expect(page.locator('[data-customize-link]')).toHaveText(L(/^Customize my bake/,/^Personnaliser ma recette/)); /* round 93: the bake time's Customize is a row, "Customize my bake" / « Personnaliser ma recette » */
   await page.locator('[data-customize-link]').evaluate(b=>b.click());
   // 2: why the oven is preselected, in two words.
   await expect(page.locator('#step-3:visible [aria-pressed="true"] [data-carry-tag]')).toHaveText(L('As last time','Comme la dernière fois'));
   // 4: the old key is not read: the step says it fits the timing, never "As last time".
   for(let i=0;i<8&&!(await page.locator('#step-8:visible').count());i++){
    if(await fwd(page).isDisabled()){const flour=page.getByText('Caputo Pizzeria',{exact:true}).filter({visible:true});if(await flour.count())await flour.first().tap();}
    await fwd(page).tap();await page.waitForTimeout(400);
   }
   // Round 55 (owner rule): nothing preselected without a choice (the old key is not read either); the baker taps Poolish (a biga does not fit this bake).
   await expect(page.locator('#step-8:visible [aria-pressed="true"]')).toHaveCount(0);
   await expect(page.locator('#step-8:visible [data-carry-tag]')).toHaveCount(0);
   await walkToFineTune(page,'Poolish');
   // 5: every chip on one row.
   const chips=page.locator('[data-finetune-chips]:visible button');
   await expect(chips).toHaveText([L('+ Oil','+ Huile'),L('+ Sugar','+ Sucre'),L('+ Water','+ Eau'),L('+ Fridge','+ Frigo')]);
   expect(await chips.evaluateAll(bs=>new Set(bs.map(b=>Math.round(b.getBoundingClientRect().top))).size)).toBe(1);
   for(const c of await chips.all())expect((await c.boundingBox()).height).toBeGreaterThanOrEqual(44);
   await expect(page.locator('[data-finetune-chip="temps"]')).toHaveAttribute('aria-label',L('Show fridge & temperatures','Afficher le frigo et les températures'));
   await noOverflow(page);
   await create(page);
   // 4: only a tapped preferment is remembered as the baker's choice.
   expect((await lastStore(page)).prefChosenPizza).toBe('poolish');
   // 6: 28 °C with a spiral: ice, not most of the water from the fridge.
   // Round 65 (owner): the water's one step with its ice.
   // Round 85 (owner A): step 1 is a sentence, "… with 53 g ice. Let it melt."
   // Round 88 (owner): the Recipe's one line is the split, "339 g water + 82 g ice"; the how is Preparation's.
   await expect(page.getByText(L(/^\d+ g water \+ \d+ g ice$/,/^\d+\s?g d’eau \+ \d+\s?g de glace$/)).first()).toBeVisible();
   await expect(page.getByText(L(/from the fridge \+/,/sortis du réfrigérateur \+/))).toHaveCount(0);
   // 7: the time editor.
   const edit=page.locator('[data-plan-edit]');
   await edit.last().scrollIntoViewIfNeeded();await edit.last().tap();
   const editor=page.locator('[data-plan-editor]');await expect(editor).toBeVisible();
   const inp=editor.locator('input[step="900"]');
   // A time typed off the grid lands on it, and the shortfall is never "0 min"; it is said on the row, no box above.
   await inp.fill('2026-12-06T04:02');await inp.blur();
   await expect(inp).toHaveValue('2026-12-06T04:00');
   const note=editor.locator('.bh-key-note');
   await expect(note).toHaveText(L('Time before baking: 7 h 30; this protocol needs at least 8 h. Short by 30 min.','Temps avant cuisson : 7 h 30 ; ce protocole demande au moins 8 h. Il manque 30 min.'));
   // WebKit CI reached this draft through the method check ("Preferment maturation: 13 h; recommended window: 8 h–24 h",
   // 13 h inside it); whichever check catches it, the hours are the cause and nothing sends the baker to the busy times.
   await expect(page.locator('.bh-plan-notice:visible')).toHaveCount(0);
   await expect(editor.getByRole('button',{name:L('Change these times','Modifier ces moments')})).toHaveCount(0);
   // A time in the night: the busy sentence in the same place, the nearest free time and "I'll handle…", never "Change these times".
   await inp.fill('2026-12-06T02:00');await inp.blur();
   // The first step in the night: Start Dough, or the poolish's chill/take-out when the plan's storage puts it earlier.
   await expect(note).toContainText(L('Step during unavailable hours: ','Étape pendant une indisponibilité : '));
   await expect(editor.getByRole('button',{name:L('Change these times','Modifier ces moments')})).toHaveCount(0);
   const cover=editor.locator('[data-editor-cover]');
   await expect(cover).toHaveText(L(/^I’ll handle (this step|these \d steps)$/,/^Je m’occupe de (cette étape|ces \d étapes)$/));
   expect((await cover.boundingBox()).height).toBeGreaterThanOrEqual(44);
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r45-editor-${lang}.png`)});
   await cover.tap();
   await expect(editor).toHaveCount(0);
   // After the update the line names what moved (and the total yeast when it changes by a tenth, with the poolish's storage).
   // Round 47 (3): each change before → after.
   await expect(page.locator('[data-plan-note]')).toContainText(L(/^Recipe updated: Make Poolish \w{3} \d+:\d{2}(am|pm) \(was [^)]+\) · Start Dough Sun 2:00am \(was [^)]+\)/,/^Recette mise à jour : Préparer le poolish \S+ \d+h\d{2} \(au lieu de [^)]+\) · Pétrir la pâte dim\. 2h00 \(au lieu de [^)]+\)/));
   await expect.poll(async()=>(await stored(page))?.startTime).toBe(SGT('2026-12-06T02:00'));
   expect((await stored(page)).blocks.some(b=>(b.coveredActions??[]).some(c=>c.id==='mix'))).toBe(true);
   // 8: the toppings row.
   const add=page.locator('[data-add-fillings]:visible');
   // Round 83: the Pizza menu errand row: its name on one line, its status naming pizzas, never dough balls.
   await expect(add.locator('[data-errand-name]')).toHaveText(L('Pizza menu','Carte des pizzas'));
   await expect(add.locator('[data-errand-status] [data-fit-level]')).toHaveText(L('Optional · Choose your pizzas','Facultatif · Choisir les pizzas'));
   expect(await lines(add.locator('[data-errand-name]'))).toBe(1);
   // 10: six pizzas for four balls: informed, never forced.
   await add.tap();
   const card=page.getByRole('group',{name:/^Margherita(?: · \d+)?$/});
   for(let i=0;i<6;i++)await card.getByRole('button',{name:/^\+/}).tap();
   const over=page.locator('[data-over-pick]');
   await expect(over).toContainText(L('6 pizzas for 4 balls','6 pizzas pour 4 pâtons'));
   // Round 70 (10, owner): over-picked, the one brown button is the fix ("Remove 2 pizzas"); Shopping stays in "Your bake".
   await expect(page.locator('[data-fix-over-pick]')).toHaveText(L(/^Remove 2 pizzas/,/^Retirer 2 pizzas/));
   await page.locator('.bh-bake-navigator-trigger').first().tap();
   await page.getByRole('dialog').getByRole('button',{name:L(/^Shopping/,/^Liste de courses|^Courses/)}).first().tap();
   // The shopping list says it again, with the one-tap fix.
   const coverage=page.locator('[data-testid="selection-coverage"]:visible');
   await expect(coverage).toContainText(L('Toppings for 6 pizzas: more than your 4 dough balls.','Garnitures pour 6 pizzas : plus que les 4 pâtons prévus.'));
   await coverage.locator('[data-remove-extra]').tap();
   await expect(coverage).toContainText(L('Toppings for your 4 pizzas','Garnitures pour vos 4 pizzas'));
   await noOverflow(page);
   expect(errors).toEqual([]);
  });

  test('a preferment the baker taps is remembered as last time’s',async({page})=>{
   test.setTimeout(240000);
   await start(page,SGT('2026-12-05T09:20'),lang,null);
   await toBakeTime(page,fr);
   await page.locator('[data-customize-link]').evaluate(b=>b.click());
   await walkToFineTune(page,'Poolish');
   await create(page);
   expect((await lastStore(page)).prefChosenPizza).toBe('poolish');
   expect((await stored(page)).prefermentTapped).toBe('poolish');
  });
 });
}
