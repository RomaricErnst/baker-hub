// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {openPreparation}=require('./direct-bar.cjs'); // round 114
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →

// 4 Dec 2026 round 42 (CLAUDE.md, round 42): step footer chips, the clash sheet's count, busy-time chips, Your plan's
// header chips, + Formula and the yeast "?", the preferment's quiet values, Fine-tune's chips, the shopping header,
// weight first with Cups on and an unapplied Adjust edit after a reload. EN/FR, run at 320 and 390.
test.use({serviceWorkers:'block'});
const SGT=s=>Date.parse(s+'+08:00');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const profile=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_profile_v1')||'{}'));
const BLOCKERS=(work)=>({sleep:{enabled:true,from:'23:00',to:'07:00'},work:{enabled:work,from:'09:00',to:'18:00'}});
async function start(page,at,lang,prof={version:1,weekdayAsked:true}){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(p=>{if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);},JSON.stringify(prof));
 await page.goto(lang==='fr'?'/fr':'/');
}
const fwd=page=>page.locator('.bh-batch-actions:visible [data-bh-forward]:visible');
async function toBakeTime(page,fr){
 await page.getByRole('button',{name:'Pizza',exact:true}).tap();
 await page.getByRole('button',{name:fr?'Napolitaine classique':'Classic Neapolitan',exact:true}).tap();
 await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
 await fwd(page).first().tap();await fwd(page).tap();
}
async function setTime(page,fr,at){const t=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});await t.fill(at);await t.blur();}
async function generate(page,fr,at){
 await setTime(page,fr,at);
 await page.getByRole('button',{name:fr?'Générer ma recette':'Generate my recipe',exact:true}).tap();
 const sheet=page.locator('[data-decision-sheet]');await page.waitForTimeout(500);
 if(await sheet.locator('[data-simple-keep-all], [data-simple-keep]').count())await sheet.locator('[data-simple-keep-all], [data-simple-keep]').first().tap();
 await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
}
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);}
/** No chip or chip label wraps: one line box each. */
async function oneLine(loc){for(const el of await loc.all())expect(await el.evaluate(e=>{const r=document.createRange();r.selectNodeContents(e);const lines=new Set([...r.getClientRects()].filter(x=>x.width>1&&x.height>14/* round 114: not the chip's 12 px drawn arrow */).map(x=>Math.round(x.top)));return lines.size;})).toBeLessThanOrEqual(1);}

// Round 114: no typed ✓ or ▾: a pressed chip is filled, a chevron is drawn.
for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 42 (${lang})`,()=>{
  test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB'});

  test('1: the step footer is one row of chips, one panel open at a time; fold times only on the collapsed row',async({page})=>{
   test.setTimeout(180000);
   await start(page,SGT('2026-12-04T17:00'),lang);
   await toBakeTime(page,fr);await generate(page,fr,'2026-12-05T19:30');
   await openPreparation(page,fr); // round 114: from "Your bake" (before the plan starts the Recipe's button is the Pizza menu)
   // Round 78: the fold times are on the rise's row of "All steps" (the overview); a row opens its step.
   // Round 82: the rise is no page; each fold is a row and a page of its own, the first with the rise's instructions.
   await page.locator('section[data-direct-step]:visible [data-all-steps]').tap();
   // Coordinator (20 Dec): the rise's set-up (and its "Why" notes) is on the mix's page, so the chips are read there.
   await expect(page.getByRole('dialog').locator('[data-sheet-row]').filter({hasText:L(/Fold 1/,/Rabat 1/)}).first()).toBeVisible();
   const bulkRow=page.getByRole('dialog').locator('[data-sheet-row]').filter({hasText:L(/Start Dough/,/Pétrir/)}).first();
   await bulkRow.tap();
   const step=page.locator('section[data-guide-title]:visible').filter({has:page.locator('[data-step-footer]')}).first();
   const footer=step.locator('[data-step-footer]');
   await expect(footer).toHaveAttribute('role','group');
   // Round 84 (owner): no Why chip; its reasons are clauses of their lines.
   await expect(footer.getByRole('button',{name:L('Why these steps','Pourquoi ces étapes'),exact:true})).toHaveCount(0);
   const tips=footer.getByRole('button',{name:L(/tips$/,/^Astuces/)});
   const ask=footer.getByRole('button',{name:L('Ask about this step','Poser une question sur cette étape'),exact:true});
   await expect(tips).toHaveText(L('Tips','Astuces'));await expect(ask).toHaveText(L('Ask about this step','Poser une question')); // round 114: shorter in French; its accessible name keeps the step
   for(const c of [tips,ask]){expect((await c.boundingBox()).height).toBeGreaterThanOrEqual(44);await expect(c).toHaveAttribute('aria-pressed','false');}
   await oneLine(footer.locator('button'));
   // While the step is open its header does not repeat the folds.
   await expect(step.locator('[data-guide-title] button, button').first()).not.toContainText(L('Fold 1 ·','Rabat 1 ·'));
   await tips.tap();await expect(tips).toHaveAttribute('aria-pressed','true');
   await expect(step.locator('[data-step-panel="why"]')).toHaveCount(0);await expect(step.locator('[data-step-panel="tips"]')).toBeVisible();
   await ask.tap();await expect(step.locator('[data-step-panel="tips"]')).toBeHidden();
   await expect(step.locator('[data-step-ask] input, [data-step-ask] textarea').first()).toBeVisible();
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r42-footer-${lang}.png`)});
  });

  test('2 + 3: busy chips (weekday asked by its chip), the clash sheet counts, lists behind See which, one way back',async({page})=>{
   test.setTimeout(180000);
   await start(page,SGT('2026-12-01T11:00'),lang,{version:1,blockers:BLOCKERS(false)});
   await toBakeTime(page,fr);await setTime(page,fr,'2026-12-03T14:00');
   const chips=page.locator('[data-busy-chips]:visible');
   await expect(page.locator('[data-busy-question]:visible')).toHaveText(L('When can’t you touch the dough?','Quand ne pouvez-vous pas vous occuper de la pâte ?'));
   const sleep=chips.locator('[data-busy-chip="sleep"]'),week=chips.locator('[data-busy-chip="weekday"]'),add=chips.locator('[data-busy-add]');
   await expect(sleep).toHaveText(L('Asleep 11pm–7am','Nuit 23h–7h'));await expect(sleep).toHaveAttribute('aria-pressed','true');
   await expect(week).toHaveText(L('Weekday daytimes 9am–6pm','Journées en semaine 9h–18h'));await expect(week).toHaveAttribute('aria-pressed','false');
   await expect(add).toHaveText(L('+ Add','+ Ajouter'));
   await expect(chips.getByRole('button',{name:L('Edit hours for Asleep','Modifier les heures de Nuit'),exact:true})).toHaveCount(1);
   await oneLine(chips.locator('button'));
   for(const b of await chips.locator('button').all())expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r42-busy-${lang}.png`)});
   // One tap answers the weekday question (saved) and applies it.
   await week.tap();
   await expect(week).toHaveAttribute('aria-pressed','true');
   await expect.poll(async()=>(await profile(page)).weekdayAsked).toBe(true);
   expect((await profile(page)).blockers.work.enabled).toBe(true);
   await expect(page.locator('[data-weekday-ask]')).toHaveCount(0);
   // The sentence counts; the steps sit behind See which; one link back.
   await page.getByRole('button',{name:fr?'Générer ma recette':'Generate my recipe',exact:true}).tap();
   const sheet=page.locator('[data-decision-sheet]');
   // Round 69 (03): the count is the heading, the day and hours under it; "See the 4 steps".
   await expect(sheet.locator('[data-clash-heading]')).toHaveText(L(/^\d+ steps during work$/,/^\d+ étapes pendant le travail$/),{timeout:30000});
   await expect(sheet.locator('[data-clash-span]')).toHaveText(L(/ · 9am–6pm$/,/ · 9h–18h$/));
   const which=sheet.locator('[data-clash-steps]');
   const n=Number((await sheet.locator('[data-clash-heading]').textContent()).match(/\d+/)[0]);
   await expect(which.locator('summary')).toHaveText(L(`See the ${n} steps`,`Voir les ${n} étapes`));
   await which.locator('summary').tap();await expect(which.locator('li')).toHaveCount(n);
   await expect(sheet.locator('[data-simple-keep-all] small:not([data-option-busy])')).toHaveText(L(new RegExp(`^I keep this time and handle the ${n}\\ssteps\\.$`),new RegExp(`^Je garde cet horaire et j’assure les ${n}\\sétapes\\.$`))); // round 68 (03); round 69: a no-break space
   await expect(sheet.locator('[data-choose-another-time]')).toHaveCount(0);
   await expect(sheet.locator('.bh-back-action')).toHaveCount(1);
   await expect(sheet.locator('[data-decision-sheet-close]')).toHaveText(L('Back to the bake time','Retour à l’heure de cuisson'));
   // The later bake is the one brown button; Keep is outlined.
   expect(await sheet.locator('[data-simple-accept]').evaluate(b=>getComputedStyle(b).backgroundColor)).toBe('rgb(107, 68, 35)');
   expect(await sheet.locator('[data-simple-keep-all]').evaluate(b=>getComputedStyle(b).backgroundColor)).not.toBe('rgb(107, 68, 35)');
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r42-clash-${lang}.png`)});
   await sheet.locator('[data-decision-sheet-close]').tap();
   await expect(sheet).toHaveCount(0);
   await expect(page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true})).toBeVisible();
  });

  test('4: Your plan header chips; no weekday line (round 52)',async({page})=>{
   test.setTimeout(180000);
   await start(page,SGT('2026-12-01T11:00'),lang,{version:1});
   await toBakeTime(page,fr);await generate(page,fr,'2026-12-03T19:00');
   const plan=page.locator('[data-recipe-plan]:visible');
   await expect(plan.locator('#bh-recipe-plan-title')).toHaveText(L('Key times','Horaires clés'));
   // Round 43: the Bake Line shows every row, so the "All steps" chip is gone.
   await expect(plan.locator('[data-plan-all-steps]')).toHaveCount(0);
   await oneLine(plan.locator('[data-plan-header] button'));
   // Round 52 (4): no question about a busy time the baker did not switch on.
   await expect(page.locator('[data-weekday-line]')).toHaveCount(0);
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r42-plan-${lang}.png`)});
  });

  test('5 + 9 + 10: the yeast "?"; Cups on keeps weight first; an unapplied Adjust edit does not survive a reload',async({page})=>{
   test.setTimeout(180000);
   await start(page,SGT('2026-12-02T11:00'),lang);
   await toBakeTime(page,fr);await generate(page,fr,'2026-12-05T19:00');
   // Round 71: the other yeasts are in the yeast sheet, opened from the yeast's name (44 px); the "?" only with the weighing help.
   const help=page.locator('[data-yeast-type-open]:visible').first();
   expect((await help.boundingBox()).height).toBeGreaterThanOrEqual(44);
   expect(await page.locator('.bh-recipe-output:visible').first().evaluate(e=>e.innerText)).not.toMatch(L(/fresh yeast/,/levure fraîche/));
   await help.tap();
   await expect(page.locator('[data-yeast-sheet] [data-yeast-option="fresh"]')).toContainText(L('Fresh yeast','Levure fraîche'));
   await page.locator('[data-yeast-sheet-close]').tap();
   const before=await stored(page);
   // Cups on: Use now leads with the weight.
   await page.locator('[data-view-chip="cups"]:visible').tap();
   await openPreparation(page,fr); // round 114: from "Your bake" (before the plan starts the Recipe's button is the Pizza menu)
   // Round 78: Preparation opens on its first step, Start Dough (a preview from the Recipe).
   await expect(page.locator('[data-direct-title]:visible')).toHaveText(L('Start Dough','Pétrir la pâte'));
   const flourRow=page.locator('[data-batch-amounts] [data-amount]').filter({hasText:L('Flour','Farine')}).first();
   await expect(flourRow).toContainText(/\d[\d,.]*\s?g/);
   await expect(flourRow.locator('[data-use-now-vol]')).toContainText(L('cup','tasse'));
  });

  test('10: an Adjust edit not applied does not survive a reload',async({page})=>{
   test.setTimeout(180000);
   await start(page,SGT('2026-12-02T11:00'),lang);
   await toBakeTime(page,fr);await generate(page,fr,'2026-12-05T19:00');
   const before=await stored(page);
   await page.locator('[data-view-chip="pct"]:visible').tap();
   await page.locator('[data-adjust-pct]:visible').tap();
   const hyd=page.getByLabel(L('Hydration, % of flour','Hydratation, % de farine'),{exact:true}).filter({visible:true});
   await hyd.fill('70');await hyd.blur();
   await page.waitForTimeout(1000);
   const saved=await stored(page);
   expect(saved.manualHydration??null).toBe(before.manualHydration??null);
   expect(saved.tab).toBe('simple');
   await page.reload();
   const resume=page.locator(HOME_RESUME).first();if(await resume.isVisible().catch(()=>false))await resume.tap();
   await expect.poll(async()=>{const s=await stored(page);return [s?.tab,s?.manualHydration??null,s?.recipeGenerated];}).toEqual(['simple',before.manualHydration??null,true]);
  });

  test('5: Simple sourdough: + Formula is a third chip; three chips fit',async({page})=>{
   test.setTimeout(240000);
   await start(page,SGT('2026-12-01T10:00'),lang);
   await page.getByRole('button',{name:L('Bread & meals','Pain & repas'),exact:true}).tap();
   await page.getByRole('button',{name:/^(?:Pain au levain|Sourdough loaf)/}).first().tap();
   for(let i=0;i<8&&!(await page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true}).count());i++){
    const counter=page.getByRole('button',{name:L('On the counter','Sur le plan de travail'),exact:true});
    if(await counter.count())await counter.tap();
    await page.locator('[data-bh-forward]:visible').first().tap();await page.waitForTimeout(300);
   }
   await setTime(page,fr,'2026-12-03T18:00');
   const go=page.getByRole('button',{name:L('Generate my recipe','Générer ma recette'),exact:true});
   await expect(go).toBeEnabled({timeout:30000});await go.tap();
   const keep=page.locator('.bh-plan-option').filter({hasText:fr?/^Garder/:/^Keep/});
   for(let i=0;i<40&&!(await stored(page))?.recipeGenerated;i++){if(await keep.count())await keep.first().tap();await page.waitForTimeout(1000);}
   const chip=page.getByRole('button',{name:L('Show the whole formula','Afficher la formule complète'),exact:true}).filter({visible:true});
   await expect(chip).toHaveText(L('Formula','Formule'),{useInnerText:true}); // round 93: no plus signs
   await expect(page.locator('[data-whole-formula]')).toBeHidden();
   await chip.tap();await expect(chip).toHaveAttribute('aria-pressed','true');
   await expect(page.locator('[data-whole-formula]')).toBeVisible();
   // Round 93: each chip is a pill (a span) inside its 44 px target: no pill grows to a second line.
   for(const pill of await page.locator('[data-view-chips]:visible button > span').all())expect(await pill.evaluate(e=>e.getBoundingClientRect().height)).toBeLessThan(40);
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r42-formula-${lang}.png`)});
  });

  test('6 + 7: the preferment reads its values with Adjust/Change; Fine-tune opens on Hydration, Salt, Yeast',async({page})=>{
   test.setTimeout(240000);
   await start(page,SGT('2026-12-02T11:00'),lang);
   await toBakeTime(page,fr);await setTime(page,fr,'2026-12-05T19:00');
   await page.locator('[data-customize-link]').evaluate(b=>b.click());
   // Round 55 (owner rule): no preferment preselected on a first Custom bake (the step is answered by a tap below).
   await expect(page.locator('#step-3:visible')).toBeVisible({timeout:20000});
   const f=()=>page.locator('.bh-step-actions:visible [data-bh-forward], [data-bh-forward]:visible').first();
   for(let i=0;i<10&&!(await page.locator('#step-8:visible').count());i++){
    if(await f().isDisabled()){
     const flour=page.getByText('Caputo Pizzeria',{exact:true}).filter({visible:true});
     if(await flour.count())await flour.first().tap();
     else await page.locator('[id^="step-"]:visible [role="button"][aria-pressed], [id^="step-"]:visible button[aria-pressed]').first().tap();
    }
    await f().tap();
   }
   await page.locator('#step-8:visible').getByRole('button',{name:/^Poolish/}).first().tap();
   const flourLine=page.locator('[data-pref-flour-line]:visible');
   await expect(flourLine).toContainText(L('Flour in the poolish 20%','Farine dans le poolish 20 %'));
   await expect(page.locator('[data-pref-pct-panel]')).toBeHidden();
   await flourLine.getByRole('button',{name:L('Adjust the flour in the poolish','Régler la farine dans le poolish'),exact:true}).tap();
   await expect(page.locator('[data-pref-pct-panel]')).toBeVisible();
   const store=page.locator('[data-pref-storage-line]:visible');
   await expect(store).toContainText(L('Where it ferments: we choose for your timing','Où il fermente : selon votre planning'));
   await expect(page.locator('[data-poolish-storage]')).toBeHidden();
   await store.getByRole('button',{name:L('Change where the poolish ferments','Changer où le poolish fermente'),exact:true}).tap();
   await expect(page.locator('[data-poolish-storage]')).toBeVisible();
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r42-preferment-${lang}.png`),fullPage:true});
   for(let i=0;i<8&&!(await page.locator('[data-finetune-chips]:visible').count());i++){
    if(await f().isDisabled()){const opt=page.getByRole('button',{name:/^(Instant dry yeast|Levure sèche instantanée)/}).filter({visible:true});if(await opt.count())await opt.first().tap();}
    await f().tap();await page.waitForTimeout(600);
   }
   const ftChips=page.locator('[data-finetune-chips]:visible button');
   await expect(ftChips).toHaveText([L('+ Oil','+ Huile'),L('+ Sugar','+ Sucre'),L('+ Water','+ Eau'),L('+ Fridge','+ Frigo')]); // round 45 (5)
   await expect(page.getByLabel(L('Oil, % of flour','Huile, % de farine'),{exact:true})).toHaveCount(0);
   await oneLine(ftChips);
   await page.locator('[data-finetune-chip="temps"]').tap();
   await expect(page.locator('[data-finetune-group="process"]:visible')).toHaveText(L('Fridge & temperatures','Frigo et températures'));
   await expect(page.locator('[data-finetune-chip="temps"]')).toHaveCount(0);
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r42-finetune-${lang}.png`),fullPage:true});
  });

  test('8: the shopping list names its ingredients in the header',async({page})=>{
   test.setTimeout(180000);
   await start(page,SGT('2026-12-02T11:00'),lang);
   await toBakeTime(page,fr);await generate(page,fr,'2026-12-05T19:00');
   await page.locator('[data-plan-cue-shop]:visible').first().tap(); // round 76: the Shopping list is the named link above Key times
   const names=page.locator('[data-names-control]:visible');
   // Round 95: the control names what it sets ("Ingredient names: …" / « Noms des ingrédients : … »).
   await expect(names).toHaveText(L(/^Where you shop: .+$/,/^Pays des courses\u202f: .+$/));
   expect((await names.boundingBox()).height).toBeGreaterThanOrEqual(44);
   await names.tap();await expect(page.locator('[data-names-options] button').first()).toBeVisible();
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r42-shopping-${lang}.png`)});
  });
 });
}
