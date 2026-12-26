// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

// 1 Dec 2026 round 31, EN and FR (times read in Asia/Singapore): the blind review's quick fixes and the design pass A–D.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const forward=page=>page.locator('.bh-step-actions:visible [data-bh-forward]:visible');
const bar=page=>page.locator('.bh-step-actions:visible, [data-companion-action]:visible').last();
async function start(page,at,lang,profile){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 if(profile)await page.addInitScript(p=>{if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);},JSON.stringify(profile));
 await page.goto(lang==='fr'?'/fr':'/');
}
/** Buttons with no accessible name of their own (no label, no text, no labelledby): none on any screen. */
const unnamedButtons=page=>page.evaluate(()=>[...document.querySelectorAll('button,[role="button"]')].filter(b=>{
 const r=b.getBoundingClientRect();if(!r.width||!r.height||b.closest('[aria-hidden="true"]'))return false;
 if(b.getAttribute('aria-label')?.trim()||b.getAttribute('aria-labelledby')||b.getAttribute('title')?.trim())return false;
 const visible=[...b.querySelectorAll('*')].filter(e=>e.getAttribute('aria-hidden')==='true').reduce((t,e)=>t.replace(e.textContent||'',''),b.textContent||'');
 return !visible.trim();}).map(b=>b.outerHTML.slice(0,120)));
async function pizzaToBakeTime(page,fr){
 await page.getByRole('button',{name:/^Pizza/}).first().tap();
 // Speed tags (design C): the engine's shortest plan, Neapolitan best overnight.
 await expect(page.locator('[data-speed-tag]').first()).toBeVisible();
 await expect(page.getByRole('button',{name:fr?/napolitaine/i:/^Classic Neapolitan/}).first()).toHaveAccessibleDescription(fr?/Prêt au plus tôt 8 heures après le début, idéal sur une nuit/:/Ready at the earliest 8 hours after you start, best overnight/);
 await page.getByRole('button',{name:fr?/napolitaine/i:/^Classic Neapolitan/}).first().tap();
 await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
 await forward(page).tap();await forward(page).tap();
}

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 31 (${lang})`,()=>{
  test.use({locale:fr?'fr-FR':'en-GB'});

  test('quick fixes on a short-notice pizza night: today chip, the too-late sheet, starts soon, no scale, shopping, one bar',async({page})=>{
   test.setTimeout(240000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-02T11:00'),lang);
   await pizzaToBakeTime(page,fr);
   const date=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
   // C: the Today chip leads the suggestions (Neapolitan at 11:00: the earliest plan today).
   await expect(page.locator('[data-today-chip]')).toHaveText(fr?/^Aujourd’hui · \d+h\d\d$/:/^Today · \d+:\d\d(am|pm)$/);
   expect(await unnamedButtons(page)).toEqual([]);
   // 4: 7:00pm is too soon: the earliest start, how late, and the bake that fits.
   await date.fill('2026-12-02T19:00');await date.blur();
   // A: the busy question in words; Asleep ticked; the weekday row unticked (never pre-applied), no question for today.
   // Round 42 (3): toggle chips under the question.
   const busy=page.locator('[data-busy-section]');
   await expect(busy.locator('[data-busy-question]')).toContainText(L('When can’t you touch the dough?','Quand ne pouvez-vous pas vous occuper de la pâte ?'));
   await expect(busy.getByRole('button',{name:fr?/^Nuit 23h–7h$/:/^Asleep 11pm–7am$/})).toHaveAttribute('aria-pressed','true');
   const weekdayChip=busy.locator('[data-busy-chip="weekday"]');if(await weekdayChip.count())await expect(weekdayChip).toHaveAttribute('aria-pressed','false');
   await expect(busy.locator('[data-weekday-ask]')).toHaveCount(0);
   expect(await busy.innerText()).not.toMatch(/\bwork\b|travail|Jours ouvrés/i);
   await page.getByRole('button',{name:L('Generate my recipe','Générer ma recette'),exact:true}).tap();
   await expect(page.getByText(fr?/^Vous pouvez commencer au plus tôt à \d+h\d\d, soit \d+ (min|h)/:/^The earliest you can start is \d+:\d\d(am|pm)\. That's \d+ (minutes|h)/)).toBeVisible();
   expect(await unnamedButtons(page)).toEqual([]);
   await page.locator('.bh-plan-option, [data-suggest-bake]').filter({hasText:fr?/^(Cuire|Enfourner|\S+\.? \d)/:/^(Bake|[A-Z][a-z]{2} \d)/}) /* round 50 (5): the option carries its day; round 68 (03): it leads with it */.first().tap();
   await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
   // 5: Start Dough within 3 h: one line above the plan, its last words open the shopping list.
   // Round 47 (2): folded into the one line under Your plan's title.
   // Round 76: one named link, "Shopping list · Check ingredients ›" (the sentence is gone).
   // Round 83: the cue is the Shopping list errand row's time part, after what the list covers.
   await expect(page.locator('[data-recipe-plan] [data-plan-cue-shop][data-shop-state="check"]')).toHaveAccessibleName(L('Shopping list · Dough ingredients only · Check ingredients','Liste de courses · Pâte seulement · Vérifier les ingrédients'));
   // B (i): Simple's water in ml under the grams; (ii) no scale: the volume is the amount.
   await expect(page.locator('[data-vol]').first()).toBeVisible();
   // Round 41: "No kitchen scale?" is the "+ Cups" chip; the weight stays the amount, cups a grey line under it.
   const cupsChip=page.locator('[data-view-chip="cups"]:visible');
   await cupsChip.tap();
   await expect(page.locator('[data-cups-note]:visible')).toContainText(L('Cups are approximate','Tasses approximatives'));
   await expect(page.getByText(fr?/^≈ \d+[ ½¼¾⅛⅜⅝⅞]*\u00a0tasses?/:/^≈ \d+[ ½¼¾⅛⅜⅝⅞]*\u00a0cups?(\s\+\s[\d ½]+\stbsp)?$/).first()).toBeVisible();
   expect(JSON.parse(await page.evaluate(()=>localStorage.getItem('bh_recipe_view_v1'))).cups).toBe(true);
   await cupsChip.tap();
   expect(JSON.parse(await page.evaluate(()=>localStorage.getItem('bh_recipe_view_v1'))).cups).toBe(false);
   await page.screenshot({path:test.info().outputPath(`r31-recipe-${lang}.png`),fullPage:true});
   // 2: pick pizzas, then the shopping list rounds to what a shop sells; one olive oil line; tinned tomatoes first.
   await page.locator('[data-add-fillings]:visible').first().tap();
   for(let i=0;i<4;i++)await page.getByRole('button',{name:fr?/^\+ Margherita/:/^\+ Margherita/}).first().tap();
   await bar(page).getByRole('button').last().tap();
   await expect(page.locator('.bh-navigator-current')).toContainText(L('Shopping list','Liste de courses'));
   const list=await page.locator('body').innerText();
   expect(list).not.toMatch(/\d\.\d{3,}|\d+[.,]\d+ (leaves|drizzles|feuilles|filets)|\d{2,}[.,]\d+ g\b/);
   // Round 96: the shopping country's shelf name (en-GB → UK "Tinned plum tomatoes…", fr-FR → France « Tomates pelées en conserve »).
   expect(list).toMatch(fr?/Tomates pelées en (boîte|conserve)/:/Tinned (plum )?tomatoes/);
   expect((list.match(fr?/huile d’olive/gi:/olive oil/gi)||[]).length).toBeLessThanOrEqual(1);
   expect(await unnamedButtons(page)).toEqual([]);
   // 8: Preparation: one bottom bar.
   await bar(page).getByRole('button').last().tap();
   await expect(page.locator('.bh-navigator-current')).toContainText(L('Preparation','Préparation'));
   await expect(page.locator('.bh-step-actions:visible, .bh-guide-step-nav:visible')).toHaveCount(1);
   // Round 61 (5): the next step's card is open and not yet due, so the one button is the way on (toppings, as pizzas are picked).
   await expect(page.locator('.bh-direct-bar [data-step-next]:visible, [data-direct-oven]:visible')).toHaveCount(1); // round 46 (B): the bar's one button; round 78: the direct guide's Next
   expect(await unnamedButtons(page)).toEqual([]);
   expect(errors).toEqual([]);
  });

  test('C: at 4pm a Neapolitan is too late for today; a pita at 11am is not',async({page})=>{
   test.setTimeout(120000);
   await start(page,SGT('2026-12-02T16:00'),lang);
   await pizzaToBakeTime(page,fr);
   await expect(page.locator('[data-too-late-today]')).toHaveText(fr?/^Trop tard pour aujourd’hui : cette pâte demande environ \d+ h\.$/:/^Too late for today: this dough needs about \d+ h\.$/);
   await expect(page.locator('[data-today-chip]')).toHaveCount(0);
   await page.clock.setSystemTime(new Date(SGT('2026-12-02T11:00')));
   await page.goto(fr?'/fr':'/');
   await page.getByRole('button',{name:L('Bread & meals','Pain & repas'),exact:true}).tap();
   const pita=page.locator('.bh-bread-style-card').filter({hasText:/pita/i}).first();
   await expect(pita.locator('[data-speed-tag]')).toContainText(L('From 3 h','Dès 3 h'));
   await expect(page.locator('.bh-bread-style-card').filter({hasText:/levain|Sourdough loaf/}).first().locator('[data-speed-tag]')).toContainText(L('Needs a starter','Avec levain'));
   await pita.tap();
   for(let i=0;i<6&&!(await page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true}).count());i++){await page.locator('[data-bh-forward]:visible').first().tap();await page.waitForTimeout(300);}
   await expect(page.locator('[data-today-chip]')).toHaveText(fr?/^Aujourd’hui · (12h30|19h00)$/:/^Today · (12:30pm|7:00pm)$/);
  });

  test('A: the weekday question is asked once and remembered; later bakes fold the section',async({page})=>{
   test.setTimeout(120000);
   await start(page,SGT('2026-12-02T11:00'),lang);
   await pizzaToBakeTime(page,fr);
   const date=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
   await date.fill('2026-12-04T19:00');await date.blur();
   // Round 42 (3): the weekday question is its chip: off until tapped, one tap answers yes and saves it.
   const chip=page.locator('[data-busy-chip="weekday"]:visible');
   await expect(chip).toHaveText(L('Weekday daytimes 9am–6pm','Journées en semaine 9h–18h'));
   await expect(chip).toHaveAttribute('aria-pressed','false');
   await chip.tap();await expect(chip).toHaveAttribute('aria-pressed','true');
   const profile=await page.evaluate(()=>JSON.parse(localStorage.getItem('bh_profile_v1')||'{}'));
   expect(profile.weekdayAsked).toBe(true);
   expect(profile.blockers?.work?.enabled).toBe(true);
   // A new bake: never asked again; the chip carries the saved answer.
   await page.goto(fr?'/fr':'/');
   await pizzaToBakeTime(page,fr);
   // The proposal is already 4 Dec 7:00pm, so filling it sends no change: the blur confirms it, as a phone's Done does.
   {const again=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});await again.fill('2026-12-04T19:00');await again.blur();}
   await expect(page.locator('[data-busy-chip="weekday"]:visible')).toHaveAttribute('aria-pressed','true');
   await expect(page.locator('[data-weekday-ask]')).toHaveCount(0);
  });

  test('A: a carer’s own time is named in the clash, never "work"',async({page})=>{
   test.setTimeout(120000);
   await start(page,SGT('2026-12-02T11:00'),lang,{version:1,weekdayAsked:true,blockers:{sleep:{enabled:true,from:'23:00',to:'07:00'},work:{enabled:false,from:'09:00',to:'18:00'}},
    customBusy:[{id:'c1',label:fr?'École':'School run',repeat:'daily',from:'14:30',to:'17:00'}]});
   await pizzaToBakeTime(page,fr);
   await page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true}).fill('2026-12-03T17:30');
   await page.getByRole('button',{name:L('Generate my recipe','Générer ma recette'),exact:true}).tap();
   const sheet=page.getByRole('dialog').filter({hasText:L('Before your recipe','Avant votre recette')});
   if(await sheet.count()){await expect(sheet).toContainText(fr?'pendant « École »':'during “School run”');expect(await sheet.innerText()).not.toMatch(/\bwork\b|travail/i);}
   expect(await page.locator('body').innerText()).not.toMatch(/\bwork hours\b|heures de travail|Jours ouvrés/i);
  });

  test('D: a Simple sourdough recipe reads one list, what goes in the bowl',async({page})=>{
   test.setTimeout(240000);
   await start(page,SGT('2026-12-01T10:00'),lang);
   await page.getByRole('button',{name:L('Bread & meals','Pain & repas'),exact:true}).tap();
   await page.getByRole('button',{name:/^(?:Pain au levain|Sourdough loaf)/}).first().tap();
   for(let i=0;i<8&&!(await page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true}).count());i++){
    const counter=page.getByRole('button',{name:L('On the counter','Sur le plan de travail'),exact:true});
    if(await counter.count())await counter.tap();
    await page.locator('[data-bh-forward]:visible').first().tap();await page.waitForTimeout(300);
   }
   const date=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
   await date.fill('2026-12-03T18:00');await date.blur();
   const go=page.getByRole('button',{name:L('Generate my recipe','Générer ma recette'),exact:true});
   await expect(go).toBeEnabled({timeout:30000});await go.tap();
   const keep=page.locator('.bh-plan-option').filter({hasText:fr?/^Garder/:/^Keep/});
   for(let i=0;i<40&&!(await stored(page))?.recipeGenerated;i++){if(await keep.count())await keep.first().tap();await page.waitForTimeout(1000);}
   await expect(page.locator('#bh-whole-dough-title')).toHaveText(L('What goes in the bowl','Ce qui va dans le saladier'));
   await expect(page.locator('[data-bowl-list]')).toContainText(L('Starter, bubbly','Levain, bien actif'));
   await expect(page.locator('[data-bowl-list]')).toContainText(fr?/dans le pot\./:/in the jar\./);
   // Round 42 (5): the whole formula is the "+ Formula" view chip.
   await expect(page.locator('[data-view-chip="formula"]:visible')).toHaveText(L('Formula','Formule'),{useInnerText:true}); // round 93: no plus signs
   await expect(page.locator('[data-recipe-stages]:visible')).toHaveCount(0);
   expect(await page.locator('body').innerText()).not.toMatch(/Liquid starter · 100% hydration|Levain liquide · 100 %/);
  });
 });
}

// 9: at 150 % zoom (260 px) the header and the main button fit.
test('9: 260 px — Home, the section and Menu side by side, the Recipe button whole',async({page})=>{
 test.setTimeout(120000);
 await page.setViewportSize({width:260,height:560});
 await start(page,SGT('2026-12-02T11:00'),'fr');
 await pizzaToBakeTime(page,true);
 await page.getByLabel('Date et heure de cuisson',{exact:true}).fill('2026-12-02T19:30');
 await page.getByRole('button',{name:'Générer ma recette',exact:true}).tap();
 await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
 const home=await page.locator('[data-logo-home]').boundingBox(),bar=await page.locator('.bh-bake-navigator-trigger').boundingBox(),menu=await page.locator('.bh-header-menu').boundingBox();
 expect(home.x+home.width).toBeLessThanOrEqual(bar.x+1);expect(bar.x+bar.width).toBeLessThanOrEqual(menu.x+1);
 const cut=await page.evaluate(()=>[...document.querySelectorAll('.bh-step-actions .bh-cta-text')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent));
 expect(cut).toEqual([]);
});
