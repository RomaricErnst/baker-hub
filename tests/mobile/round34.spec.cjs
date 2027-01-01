// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

// 2 Dec 2026 round 34 (owner, option C): the kitchen temperature is asked on every bake, preset to last time's value
// ("Last time: 24°C"); Simple never uses last time's oven, mixer or flour; Custom shows Equipment and Flour preselected
// from last time ("As last time — check it for this bake"), never skipped.
test.use({serviceWorkers:'block'});
const SGT=s=>Date.parse(s+'+08:00');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const forward=page=>page.locator('.bh-step-actions:visible [data-bh-forward]:visible').first();
async function start(page,at,lang,profile){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 if(profile)await page.addInitScript(p=>{if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);},JSON.stringify(profile));
 await page.goto(lang==='fr'?'/fr':'/');
}


const LAST={ovenPizza:'pizza_oven',mixer:'stand',kitchenTemp:24,fridgeTemp:5,flourPizza:{flour1:'manitoba',flour2:null,ratio1:100}};
// Round 46 (A): the flour comes back per style, from the journal (a Neapolitan bake whose flour the baker chose).
const T0=Date.parse('2026-11-28T09:00+08:00');
const JOURNAL=[{v:1,id:'r34-last',createdAt:T0,updatedAt:T0,styleKey:'neapolitan',bakeType:'pizza',eatTime:T0+10*3600000,rating:5,note:'',photoIds:[],accountEventId:null,
 session:{version:1,savedAt:T0,tab:'custom',flourChosen:true,styleKey:'neapolitan',bakeType:'pizza',recipeGenerated:true,flourBlend:{flour1:'manitoba',flour2:null,ratio1:100}}}];
async function toQuantity(page,fr){
 await page.getByRole('button',{name:'Pizza',exact:true}).tap();
 await page.getByRole('button',{name:fr?'Napolitaine classique':'Classic Neapolitan',exact:true}).tap();
 await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
}
for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 34 (${lang})`,()=>{
  test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB'});
  test.beforeEach(async({page})=>{
   await page.addInitScript(([last,journal])=>{if(!localStorage.getItem('bh_last_equipment_v1'))localStorage.setItem('bh_last_equipment_v1',last);if(!localStorage.getItem('bh_journal_v1'))localStorage.setItem('bh_journal_v1',journal);},[JSON.stringify(LAST),JSON.stringify(JOURNAL)]);
  });
  // Round 72 (6, owner): supersedes (3): Simple plans with last time's chosen oven, mixer and the style's last flour.
  test('Simple: the kitchen is asked, preset to last time; last time’s oven, mixer and flour are used (round 72)',async({page})=>{
   test.setTimeout(180000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-02T11:00'),lang,{version:1,weekdayAsked:true});
   await toQuantity(page,fr);
   await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').first().tap();
   // The Kitchen page, every bake: the slider at last time's 24 °C, said once under it.
   await expect(page.locator('[data-kitchen-slider]:visible')).toHaveCount(1);
   await expect(page.locator('[data-last-kitchen]')).toHaveText(fr?'La dernière fois : 24\u00a0°C':'Last time: 24°C');
   await page.screenshot({path:test.info().outputPath(`r34-kitchen-${lang}.png`)});
   await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').tap();
   const time=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
   await time.fill('2026-12-05T19:00');await time.blur();
   await page.getByRole('button',{name:fr?'Générer ma recette':'Generate my recipe',exact:true}).tap();
   const sheet=page.locator('[data-decision-sheet]');
   if(await sheet.locator('[data-simple-keep-all], [data-simple-keep]').count())await sheet.locator('[data-simple-keep-all], [data-simple-keep]').first().tap();
   await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
   const s=await stored(page);
   expect(s.kitchenTemp).toBe(24);
   expect(s.ovenType).toBe('pizza_oven');
   expect(s.mixerType).toBe('stand');
   expect(s.flourChosen).toBe(true);expect(s.flourBlend?.flour1).toBe('manitoba');
   expect(errors).toEqual([]);
  });
  // Round 146 (Wei): the same bake, left at the Kitchen page and reopened from Home, kept neither.
  test('Simple, left at the kitchen and reopened: last time’s oven and mixer still hold (round 146)',async({page})=>{
   test.setTimeout(180000);
   await start(page,SGT('2026-12-02T11:00'),lang,{version:1,weekdayAsked:true});
   await toQuantity(page,fr);
   await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').first().tap();
   await expect(page.locator('[data-kitchen-slider]:visible')).toHaveCount(1);
   await page.waitForTimeout(1800);
   await page.reload();
   const draft=page.locator('[data-home-row=draft],[data-home-more][data-live-setup]').first();
   await expect(draft.or(page.locator('[data-kitchen-slider]:visible')).first()).toBeVisible({timeout:20000});
   if(await draft.isVisible())await draft.tap();
   await expect(page.locator('[data-kitchen-slider]:visible')).toHaveCount(1);
   await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').tap();
   await expect.poll(async()=>{const s=await stored(page);return [s?.ovenType,s?.mixerType].join();},{timeout:20000}).toBe('pizza_oven,stand');
  });
  test('Custom: Equipment and Flour are shown, preselected from last time, never skipped',async({page})=>{
   test.setTimeout(180000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-02T11:00'),lang,{version:1,weekdayAsked:true});
   await toQuantity(page,fr);
   await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').first().tap();
   await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').tap();
   const time=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
   await time.fill('2026-12-05T19:00');await time.blur();
   await page.evaluate(()=>window.dispatchEvent(new Event('touchmove')));
   await page.locator('[data-customize-link]').evaluate(el=>el.scrollIntoView({block:'center'}));
   await page.getByRole('button',{name:fr?/^Personnaliser( · | ma recette)/:/^Customize( · | my bake)/}).tap(); /* round 93: the bake time's Customize is a row, "Customize my bake" / « Personnaliser ma recette » */
   // Equipment: last time's pizza oven chosen and named as last time's.
   const step=page.locator('#step-3:visible');
   await expect(step).toBeVisible();
   await expect(step.locator('[aria-pressed="true"] [data-carry-tag]')).toHaveText(L('As last time','Comme la dernière fois') /* round 45 (2); round 51 (1): a tag on the ticked card */);
   await expect(step.locator('[aria-pressed="true"]')).toHaveCount(1);
   await page.screenshot({path:test.info().outputPath(`r34-equipment-${lang}.png`)});
   // One tap per panel: the oven, then the kneading (last time's stand mixer chosen), then the Flour step, shown.
   const forward=()=>page.locator('.bh-step-actions:visible [data-bh-forward]:visible').first();
   await forward().tap();
   await expect(step.locator('[aria-pressed="true"]')).toHaveCount(1);
   await forward().tap();
   await expect(page.locator('#step-6:visible')).toBeVisible();
   // Last time's flour, chosen: one tap continues.
   await expect.poll(async()=>(await stored(page))?.flourBlend?.flour1,{timeout:10000}).toBe('manitoba');
   await expect(forward()).toBeEnabled();
   expect(errors).toEqual([]);
  });
  test('Customize after a Simple recipe: Equipment and Flour show last time’s choices and are still to check',async({page})=>{
   test.setTimeout(180000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-02T11:00'),lang,{version:1,weekdayAsked:true});
   await toQuantity(page,fr);
   await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').first().tap();
   await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').tap();
   const time=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
   await time.fill('2026-12-05T19:00');await time.blur();
   await page.getByRole('button',{name:fr?'Générer ma recette':'Generate my recipe',exact:true}).tap();
   const sheet=page.locator('[data-decision-sheet]');
   if(await sheet.locator('[data-simple-keep-all], [data-simple-keep]').count())await sheet.locator('[data-simple-keep-all], [data-simple-keep]').first().tap();
   await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
   expect((await stored(page)).ovenType).toBe('pizza_oven'); // round 72 (6): Simple already plans in it
   // My choices › Customize: last time's Custom oven and flour preselected, the two steps named as still to check.
   await page.locator('[data-recipe-choices], .bh-step-actions:visible .bh-back-action').first().tap();
   await page.getByRole('button',{name:fr?/^Personnaliser( · | ma recette)/:/^Customize( · | my bake)/}).first().tap(); /* round 93: the bake time's Customize is a row, "Customize my bake" / « Personnaliser ma recette » */
   await expect.poll(async()=>(await stored(page))?.ovenType,{timeout:20000}).toBe('pizza_oven');
   await expect.poll(async()=>(await stored(page))?.flourBlend?.flour1,{timeout:10000}).toBe('manitoba');
   // Round 60 (c): Customize opens the Equipment step itself (the walk; My choices' "Equipment →" is gone), last time's
   // oven chosen and named.
   await expect(page.locator('#step-3:visible [aria-pressed="true"] [data-carry-tag]')).toHaveText(L('As last time','Comme la dernière fois') /* round 45 (2); round 51 (1): a tag on the ticked card */);
   await expect(page.locator('[data-walk-tag]')).toHaveCount(0); // round 88 (owner): the walk's "to check" line is gone
   // Back on My choices, round 35: the recipe's yeast is to check too; Equipment, now seen, is no longer (Flour, Yeast).
   await page.locator('.bh-step-actions:visible').getByRole('button',{name:L('Previous step','Étape précédente'),exact:true}).tap();
   await expect(page.locator('[data-review-check]')).toHaveCount(2);
   await expect(page.locator('[data-review-check]').first()).toHaveText(L('As last time — to check','Comme la dernière fois — à vérifier'));
   await page.screenshot({path:test.info().outputPath(`r34-customize-${lang}.png`),fullPage:true});
   expect(errors).toEqual([]);
  });
 });
}
