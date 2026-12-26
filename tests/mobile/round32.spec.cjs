// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {openPreparation}=require('./direct-bar.cjs'); // round 114

// 2 Dec 2026 round 32 (live check after round 31).
// (1) en-US Custom recipe: the salt row "3 tsp table salt · 18 g" sat in the 80 px weight track on one line and made the
//     page 56 px wider than the screen (the bottom bar fell off it). The amount now stacks inside the track.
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
const overflow=page=>page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);

{
 test.describe('round 32 en-US',()=>{
  // Each phone project's width (320 and 390 in CI).
  test.use({timezoneId:'America/New_York',locale:'en-US'});
  test('1: the Custom recipe fits the screen with salt in teaspoons and grams',async({page})=>{
   test.setTimeout(180000);
   const width=page.viewportSize().width;
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,Date.parse('2026-12-02T12:00:00-05:00'),'en',{version:1,weekdayAsked:true});
   await page.getByRole('button',{name:/^Pizza/}).first().tap();
   await page.getByRole('button',{name:'Classic Neapolitan',exact:true}).tap();
   await page.getByRole('button',{name:/^Quantity →$/}).tap();
   await page.locator('.bh-step-actions:visible [data-bh-forward]:visible, .bh-batch-actions:visible [data-bh-forward]:visible').first().tap();
   const k=page.locator('[data-kitchen-slider]:visible');if(await k.count())await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').tap();
   const time=page.getByLabel('Bake date and time',{exact:true});
   await time.fill('2026-12-05T19:00');await time.blur();
   await page.evaluate(()=>window.dispatchEvent(new Event('touchmove')));
   await page.locator('[data-customize-link]').evaluate(el=>el.scrollIntoView({block:'center'}));
   await page.getByRole('button',{name:/^Customize( · | my bake)/}).tap(); /* round 93: the bake time's Customize is a row, "Customize my bake" / « Personnaliser ma recette » */
   // Walk Custom, choosing the first option wherever a step waits for one, until the recipe is made.
   const create=page.getByRole('button',{name:/^Create my recipe/}).filter({visible:true});
   for(let i=0;i<20&&!(await create.count());i++){
    const step=page.locator('[id^="step-"]:visible').first();
    if(await forward(page).isDisabled()){
     const flour=page.getByText('Caputo Pizzeria',{exact:true}).filter({visible:true});
     const direct=page.getByRole('button',{name:/^Direct dough/}).filter({visible:true});
     if(await flour.count())await flour.first().tap();
     else if(await direct.count())await direct.first().tap();
     else await step.locator('[aria-pressed="false"], [role="button"]').first().tap();
    }
    if(await create.count())break;
    await forward(page).tap();
   }
   await create.first().tap();
   const sheet=page.locator('[data-decision-sheet]');
   if(await sheet.count())await sheet.locator('[data-simple-keep-all], [data-simple-keep], [data-simple-accept]').first().tap().catch(()=>{});
   await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
   const salt=page.locator('[data-stacked-amount]:visible').first();
   await expect(salt).toBeVisible();
   await expect(salt).toContainText(/[\d ⅛¼⅜½⅝¾⅞]+ tsp/);
   await expect(salt).toContainText(/table salt/);
   await expect(salt).toContainText(/\d+ g/);
   // The amount stays inside its row, and the page is no wider than the screen.
   const box=await salt.boundingBox();expect(box.x+box.width).toBeLessThanOrEqual(width);
   expect(await overflow(page)).toBeLessThanOrEqual(0);
   await page.screenshot({path:test.info().outputPath(`r32-1-custom-${width}.png`),fullPage:true});
   expect(errors).toEqual([]);
  });
 });
}

// (2) Too little time: Thu 3 Dec 4:00pm, a Neapolitan for 9:00pm. The sheet offered "Bake at Fri 12:30am", inside
//     Asleep 11pm–7am, as its only option. A suggested bake is never in the baker's sleep (nor, without one, 22:00–07:00).
for(const lang of ['en','fr']){
 const fr=lang==='fr';
 test.describe(`round 32 (${lang})`,()=>{
  test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB'});
  test('2: the too-little-time sheet offers a bake outside the night',async({page})=>{
   test.setTimeout(180000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-03T16:00'),lang);
   await page.getByRole('button',{name:'Pizza',exact:true}).tap();
   await page.getByRole('button',{name:fr?'Napolitaine classique':'Classic Neapolitan',exact:true}).tap();
   await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
   await page.locator('.bh-step-actions:visible [data-bh-forward]:visible, .bh-batch-actions:visible [data-bh-forward]:visible').first().tap();
   const k=page.locator('[data-kitchen-slider]:visible');if(await k.count())await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').tap();
   const time=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
   await time.fill('2026-12-03T21:00');await time.blur();
   await page.getByRole('button',{name:fr?'Générer ma recette':'Generate my recipe',exact:true}).tap();
   const sheet=page.locator('[data-decision-sheet]');
   const offers=sheet.locator('[data-suggest-bake]');
   await expect(offers.first()).toBeVisible({timeout:60000});
   for(const ms of await offers.evaluateAll(els=>els.map(e=>+e.dataset.suggestBake))){
    const d=new Date(ms+8*3600000),h=d.getUTCHours(),m=d.getUTCMinutes();
    // Outside Asleep 11pm–7am, the bake and its 45 min preheat (on at 7:00 at the earliest).
    expect(h*60+m>=7*60+45&&h<23,`offered ${d.toISOString()}`).toBe(true);
   }
   await page.screenshot({path:test.info().outputPath(`r32-2-sheet-${lang}.png`)});
   expect(errors).toEqual([]);
  });
 });
}

// (3) Weekday daytimes 9am–6pm, a Neapolitan for Thu 7:30pm, Keep: the Recipe said "Take the dough out at 5:00pm, when
//     you're free" while the plan row read "during a busy time". The line now follows the row's rule.
//     Round 59: a Neapolitan's balls now leave the fridge after work (their time out), so the busy take-out is read on a
//     New York pizza, as the round 59 unit tests do.
test.describe('round 32 (en) busy exit',()=>{
 test.use({timezoneId:'Asia/Singapore',locale:'en-GB'});
 test('3: no "when you’re free" for a take-out inside a busy time',async({page})=>{
  test.setTimeout(180000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await start(page,SGT('2026-12-02T11:00'),'en');
  await page.getByRole('button',{name:'Pizza',exact:true}).tap();
  // Round 106: New York balls have their time out too; read on a thin Roman pizza (generic bounds).
  await page.getByRole('button',{name:/^Thin Roman/}).tap();
  await page.getByRole('button',{name:/^Quantity →$/}).tap();
  await page.locator('.bh-step-actions:visible [data-bh-forward]:visible, .bh-batch-actions:visible [data-bh-forward]:visible').first().tap();
  const k=page.locator('[data-kitchen-slider]:visible');if(await k.count())await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').tap();
  const time=page.getByLabel('Bake date and time',{exact:true});
  await time.fill('2026-12-03T19:30');await time.blur();
  const yes=page.locator('[data-busy-chip="weekday"][aria-pressed="false"]:visible');if(await yes.count())await yes.tap();
  await page.getByRole('button',{name:'Generate my recipe',exact:true}).tap();
  const sheet=page.locator('[data-decision-sheet]');
  if(await sheet.locator('[data-simple-keep-all], [data-simple-keep]').count())await sheet.locator('[data-simple-keep-all], [data-simple-keep]').first().tap();
  await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
  const body=await page.locator('body').innerText();
  // The scenario's take-out is in the weekday daytime (round 43: a gold ring on its dot; the words for screen readers).
  // Round 64: the take-out is a key time; the Recipe draws no ring (no glyphs), the words stay for screen readers.
  const out=page.locator('[data-recipe-plan-steps] li[data-key-time]').filter({hasText:/out of the fridge/});
  await expect(out.locator('[data-plan-busy]')).toHaveCount(1);
  expect(body).not.toMatch(/Take the dough out at ((9|10|11):\d\dam|(12|1|2|3|4|5):\d\dpm), when you're free/);
  const s=await stored(page);
  for(const line of await page.locator('[data-short-out]:visible').allInnerTexts()){
   expect(line).not.toMatch(/((9|10|11):\d\dam|(12|1|2|3|4|5):\d\dpm)/);
  }
  expect(s.recipeGenerated).toBe(true);
  expect(errors).toEqual([]);
 });
});

// (7, 8) Preparation's "Use now" carries the recipe's own volume lines (water in ml, salt in teaspoons); without a scale
//     the volume is the amount, and the recipe's yeast leads with its spoon.
test.describe('round 32 (en) volumes',()=>{
 test.use({timezoneId:'Asia/Singapore',locale:'en-GB'});
 test('7–8: "Use now" has the ml and spoon lines; no scale puts the spoon first',async({page})=>{
  test.setTimeout(180000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await start(page,SGT('2026-12-02T11:00'),'en',{version:1,weekdayAsked:true});
  await page.getByRole('button',{name:'Pizza',exact:true}).tap();
  await page.getByRole('button',{name:'Classic Neapolitan',exact:true}).tap();
  await page.getByRole('button',{name:/^Quantity →$/}).tap();
  await page.locator('.bh-step-actions:visible [data-bh-forward]:visible, .bh-batch-actions:visible [data-bh-forward]:visible').first().tap();
  const k=page.locator('[data-kitchen-slider]:visible');if(await k.count())await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').tap();
  const time=page.getByLabel('Bake date and time',{exact:true});
  await time.fill('2026-12-04T19:00');await time.blur();
  await page.getByRole('button',{name:'Generate my recipe',exact:true}).tap();
  const sheet=page.locator('[data-decision-sheet]');
  if(await sheet.locator('[data-simple-keep-all], [data-simple-keep]').count())await sheet.locator('[data-simple-keep-all], [data-simple-keep]').first().tap();
  await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
  // No scale (round 41: the "+ Cups" chip): the yeast's spoon on its line, the grams the amount.
  await page.locator('[data-view-chip="cups"]:visible').tap();
  await expect(page.getByText(/^(≈ |a scant |a heaped )?[⅛¼⅓⅜½⅝¾⅞\d][^ ]*\stsp( ·|\s*$)/).filter({visible:true}).first()).toBeVisible();
  // To Preparation's Start Dough: "Use now" reads the volumes too.
  const bar=page.locator('.bh-step-actions:visible, [data-companion-action]:visible').last();
  void bar;await openPreparation(page,false); // round 114: from "Your bake" (the Recipe's button is the Pizza menu)
  await expect(page.locator('.bh-navigator-current')).toContainText('Preparation');
  const mix=page.locator('section[data-guide-step]:visible').filter({hasText:'Start Dough'}).first();
  await mix.scrollIntoViewIfNeeded();
  await mix.locator('button, summary, [role="button"]').first().tap();
  const list=page.locator('[data-batch-amounts]:visible').first();
  await expect(list).toBeVisible({timeout:20000});
  const text=await list.innerText();
  // Round 42 (9): weight first with Cups on, the volume beneath; an ml line equal to the grams is shown once (round 37).
  expect(text).toMatch(/Water\s*\n?\s*\d+\s?g/);
  expect(text).not.toMatch(/Water\s*\n?\s*(\d+)\s?g\s*\n\s*\1\s?ml/);
  expect(text).toMatch(/Salt\s*\n?\s*\d+\s?g\s*\n\s*[\d ⅛¼⅜½⅝¾⅞]+\stsp table salt/);
  await page.screenshot({path:test.info().outputPath('r32-7-use-now.png'),fullPage:true});
  expect(errors).toEqual([]);
 });
});
