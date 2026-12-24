// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

// 2 Dec 2026 round 35 (owner, after a three-adviser review; round 71: the yeast type the baker picked now carries to every
// new bake, Simple included, and the fresh line is gone): Simple never carries the yeast type and plans in instant
// ("≈ ⅓ tsp · or 3.1 g fresh yeast"), the shopping list too; Custom preselects last time's yeast, the Yeast step to check.
// The profile keeps a "Usual oven" only: Simple bakes in it when it is not a standard home oven and says so in one line on
// the bake-time screen ("Baking in your pizza oven · Change"), Change picks another for this bake only.
test.use({serviceWorkers:'block'});
const SGT=s=>Date.parse(s+'+08:00');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
async function start(page,at,lang,profile,last){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([p,l])=>{if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);if(l&&!localStorage.getItem('bh_last_equipment_v1'))localStorage.setItem('bh_last_equipment_v1',l);},[JSON.stringify(profile),last?JSON.stringify(last):null]);
 await page.goto(lang==='fr'?'/fr':'/');
}
async function toBakeTime(page,fr){
 await page.getByRole('button',{name:'Pizza',exact:true}).tap();
 await page.getByRole('button',{name:fr?'Napolitaine classique':'Classic Neapolitan',exact:true}).tap();
 await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
 await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').first().tap();
 await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').tap();
}
async function generate(page,fr){
 const time=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
 await time.fill('2026-12-05T19:00');await time.blur();
 await page.getByRole('button',{name:fr?'Générer ma recette':'Generate my recipe',exact:true}).tap();
 const sheet=page.locator('[data-decision-sheet]');
 if(await sheet.locator('[data-simple-keep-all], [data-simple-keep]').count())await sheet.locator('[data-simple-keep-all], [data-simple-keep]').first().tap();
 await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
}
for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 35 (${lang})`,()=>{
  test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB'});

  // Round 71 (owner, 17 Dec): the yeast type the baker last picked starts every new bake, Simple included; the fridge,
  // oven and mixer still do not. The fresh-yeast line is gone (the yeast's name opens the yeast sheet).
  // Round 72 (6, owner): last time's chosen oven and mixer are used in Simple too; the fridge stays 6 °C.
  test('Simple: last time’s picked fresh yeast, oven and mixer are used (rounds 71, 72); the fridge is not',async({page})=>{
   test.setTimeout(180000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-02T11:00'),lang,{version:1,weekdayAsked:true},{yeast:'fresh',fridgeTemp:3,kitchenTemp:24,mixer:'stand',ovenPizza:'pizza_oven'});
   await toBakeTime(page,fr);
   // Round 105: the oven the plan assumes is stated once, with Change (it was silent without a usual oven).
   await expect(page.locator('[data-usual-oven-text]:visible')).toHaveCount(1);
   await generate(page,fr);
   const s=await stored(page);
   expect(s.yeastType).toBe('fresh');
   expect(s.fridgeTemp).toBe(6);
   expect(s.ovenType).toBe('pizza_oven');
   expect(s.mixerType).toBe('stand');
   await expect(page.locator('[data-yeast-type-open]:visible').first()).toContainText(L('Fresh yeast','Levure fraîche'));
   await page.screenshot({path:test.info().outputPath(`r35-recipe-${lang}.png`)});
   await page.locator('[data-plan-cue-shop]:visible').first().tap(); // round 76: the Shopping list is the named link above Key times
   await expect(page.locator('[data-yeast-type-open]:visible').first()).toContainText(L('Fresh yeast','Levure de boulanger fraîche'),{timeout:20000});
   await expect(page.getByText(/or [\d.]+\s?g fresh yeast|ou [\d,]+\s?g de levure fraîche/)).toHaveCount(0);
   await page.screenshot({path:test.info().outputPath(`r35-shopping-${lang}.png`)});
   expect(errors).toEqual([]);
  });

  test('Simple: the usual pizza oven is used and said in one line, Change picks another for this bake only',async({page})=>{
   test.setTimeout(180000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-02T11:00'),lang,{version:1,weekdayAsked:true,ovenTypePizza:'pizza_oven'});
   await toBakeTime(page,fr);
   await expect(page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true})).toBeVisible();
   const line=page.locator('[data-usual-oven] p');
   await expect(page.locator('[data-usual-oven-text]')).toHaveText(L('Baking in your pizza oven','Cuisson dans votre four à pizza'));
   await expect(page.locator('[data-usual-oven-change]')).toHaveText(L('Change','Modifier'));
   // One line at every width: the text and Change share a row and nothing overflows the screen.
   const vw=page.viewportSize().width;
   const text=await page.locator('[data-usual-oven-text]').boundingBox(), change=await page.locator('[data-usual-oven-change]').boundingBox();
   expect(Math.abs((text.y+text.height/2)-(change.y+change.height/2))).toBeLessThan(4);
   expect(change.x+change.width).toBeLessThanOrEqual(vw);
   expect(await line.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
   // A reader's first touch ends usePageTop's hold on the scroll (as in round34.spec / custom-equipment.spec).
   await page.evaluate(()=>window.dispatchEvent(new Event('touchmove')));
   await line.evaluate(el=>el.scrollIntoView({block:'center'}));
   await page.screenshot({path:test.info().outputPath(`r35-oven-line-${lang}-${vw}.png`)});
   // Change: the family's ovens, the usual one pressed; the standard oven for this bake.
   await page.locator('[data-usual-oven-change]').tap();
   await expect(page.locator('[data-usual-oven-option="pizza_oven"]')).toHaveAttribute('aria-pressed','true');
   await page.locator('[data-usual-oven-option="home_oven_standard"]').tap();
   await expect(page.locator('[data-usual-oven-text]')).toHaveText(L('Baking in your home oven','Cuisson dans votre four'));
   await generate(page,fr);
   expect((await stored(page)).ovenType).toBe('home_oven_standard');
   // The profile keeps its usual oven.
   expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('bh_profile_v1')).ovenTypePizza)).toBe('pizza_oven');
   expect(errors).toEqual([]);
  });

  test('Simple: the longest pizza-oven line (electric) still fits one line',async({page})=>{
   test.setTimeout(120000);
   await start(page,SGT('2026-12-02T11:00'),lang,{version:1,weekdayAsked:true,ovenTypePizza:'electric_pizza'});
   await toBakeTime(page,fr);
   await expect(page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true})).toBeVisible();
   await expect(page.locator('[data-usual-oven-text]')).toHaveText(L('Baking in your electric pizza oven','Cuisson dans votre four électrique'));
   const text=await page.locator('[data-usual-oven-text]').boundingBox(), change=await page.locator('[data-usual-oven-change]').boundingBox();
   expect(Math.abs((text.y+text.height/2)-(change.y+change.height/2))).toBeLessThan(4);
   expect(change.x+change.width).toBeLessThanOrEqual(page.viewportSize().width-8);
  });

  // Round 105: the assumed home oven is stated too ("Baking in a home oven, on a tray · Change").
  test('Simple with a standard usual oven: the assumed oven, said once',async({page})=>{
   test.setTimeout(120000);
   await start(page,SGT('2026-12-02T11:00'),lang,{version:1,weekdayAsked:true,ovenTypePizza:'home_oven_standard'});
   await toBakeTime(page,fr);
   await expect(page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true})).toBeVisible();
   await expect(page.locator('[data-usual-oven-text]:visible')).toHaveText(fr?'Cuisson au four, sur une plaque':'Baking in a home oven, on a tray');
  });

  // Round 71 (owner): last time's picked yeast is the Simple recipe's own yeast (no longer a Custom-only preselection), so
  // Customize keeps it as chosen: fresh before and after, the Yeast step showing it selected.
  test('Customize after a Simple recipe: last time’s picked fresh yeast stays chosen (round 71)',async({page})=>{
   test.setTimeout(180000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-02T11:00'),lang,{version:1,weekdayAsked:true},{yeast:'fresh',fridgeTemp:4,kitchenTemp:24});
   await toBakeTime(page,fr);
   await generate(page,fr);
   expect((await stored(page)).yeastType).toBe('fresh');
   await page.locator('[data-recipe-choices], .bh-step-actions:visible .bh-back-action').first().tap();
   await page.getByRole('button',{name:fr?/^Personnaliser( · | ma recette)/:/^Customize( · | my bake)/}).first().tap(); /* round 93: the bake time's Customize is a row, "Customize my bake" / « Personnaliser ma recette » */
   await expect.poll(async()=>(await stored(page))?.yeastType,{timeout:20000}).toBe('fresh');
   await expect.poll(async()=>(await stored(page))?.fridgeTemp,{timeout:10000}).toBe(4);
   await page.locator('.bh-step-actions:visible').getByRole('button',{name:L('Previous step','Étape précédente'),exact:true}).tap();
   await page.getByRole('button',{name:L('Edit: Yeast','Modifier : Levure'),exact:true}).tap();
   const step=page.locator('#step-7:visible');
   await expect(step.locator('[aria-pressed="true"]')).toContainText(L(/Fresh/,/fraîche/));
   await page.screenshot({path:test.info().outputPath(`r35-custom-yeast-${lang}.png`)});
   expect(errors).toEqual([]);
  });

  test('Kitchen preferences: a Usual oven, no kneading and no yeast',async({page})=>{
   test.setTimeout(120000);
   await start(page,SGT('2026-12-02T11:00'),lang,{version:1,weekdayAsked:true});
   await page.locator('.bh-header-menu').first().tap();
   await page.getByRole('button',{name:L('Kitchen preferences','Préférences de cuisine'),exact:true}).tap();
   await expect(page.getByText(L('Usual oven — pizza','Four habituel — pizza'),{exact:true})).toBeVisible();
   await expect(page.getByText(L('Usual oven — bread','Four habituel — pain'),{exact:true})).toBeVisible();
   await expect(page.getByText(L('Kneading','Pétrissage'),{exact:true})).toHaveCount(0);
   await expect(page.getByText(L('Yeast','Levure'),{exact:true})).toHaveCount(0);
  });
 });
}
