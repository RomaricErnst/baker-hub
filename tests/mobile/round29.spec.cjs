// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

// 30 Nov 2026 round 29, EN and FR (times read in Asia/Singapore).
// B1 Persona 11: sourdough pizza, counter starter, 20 °C, work 8:30–18:30 on weekdays and Nights, planned on Monday at
//    11:30 (at work) for Saturday 7:00pm. Main had no plan ("no verified baking time"); the starter is now fed after
//    work, goes into the fridge at its peak before work, and comes out for the last feed: no step in a busy time.
// H3 Pain au levain, fridge starter, 22 °C, Nights, Sunday 11:00: no "Take starter out of the fridge … during a busy
//    time" (the take-out before the first feed is a step the solver now checks).
// H1 en-US: the recipe's flour has its US name; salt reads "3 tsp table salt · 18 g" on the recipe, the shopping list and
//    Preparation's "Use now" (owner, after a best-practice check), never ounces.
// The solver parts are swept in the round-29 sweeps (CLAUDE.md); tests/round29.test.cjs covers the pure parts.
test.use({serviceWorkers:'block'});
const SGT=s=>Date.parse(s+'+08:00');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const forward=page=>page.locator('.bh-step-actions:visible [data-bh-forward]:visible');
async function start(page,at,lang,profile){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 if(profile)await page.addInitScript(p=>{if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);},JSON.stringify(profile));
 await page.goto(lang==='fr'?'/fr':'/');
}
async function generate(page,fr,bake){
 const date=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
 await date.fill(bake);await date.blur();
 const go=page.getByRole('button',{name:fr?'Générer ma recette':'Generate my recipe',exact:true});
 await expect(go).toBeEnabled({timeout:30000});await go.tap();
}
const starterTimes=(s,kind)=>(s.starterEvents||[]).filter(e=>(e.kind??e.type)===kind).map(e=>+new Date(e.time));

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 29 (${lang})`,()=>{
  test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB'});

  test('B1: a counter starter around a working week plans Saturday 7:00pm with no step at work or in the night',async({page})=>{
   test.setTimeout(240000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-11-30T11:30'),lang,{version:1,blockers:{sleep:{enabled:true,from:'23:00',to:'07:00'},work:{enabled:true,from:'08:30',to:'18:30'}}});
   await page.getByRole('button',{name:/^Pizza/}).first().tap();
   await page.getByRole('button',{name:fr?/^Pizza au levain/:/^Sourdough pizza/}).first().tap();
   await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
   await forward(page).tap();
   await page.getByRole('slider').first().fill('20');
   await forward(page).tap();
   await page.getByRole('button',{name:L('On the counter','Sur le plan de travail'),exact:true}).tap();
   await forward(page).tap();
   await generate(page,fr,'2026-12-05T19:00');
   // A plan exists: the recipe is made at once, no "Before your recipe" sheet, no assisted Keep.
   await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:120000}).toBe(true);
   await expect(page.locator('[data-simple-decision]:visible')).toHaveCount(0);
   const s=await stored(page);
   expect(s.eatTime).toBe(SGT('2026-12-05T19:00'));
   expect(s.starterTimingValid).not.toBe(false);
   // Round 62 (refresh by rest): the starter, last fed on Sunday, is not fed now and held in the fridge (round 29's
   // Path B); one or two refreshes go in the free time of the day before the last feed, then the last feed after work
   // on Friday for a Saturday-morning mix. No feed at work (weekdays 8:30–18:30) or in the night (23:00–07:00).
   expect(starterTimes(s,'refresh')).toEqual([]);
   expect(starterTimes(s,'fridge_in')).toEqual([]);
   const feeds=[...starterTimes(s,'intermediate_refresh'),...starterTimes(s,'pre_mix')],last=starterTimes(s,'pre_mix').at(-1);
   expect(feeds.length).toBeGreaterThanOrEqual(2);expect(feeds.length).toBeLessThanOrEqual(3);
   const hm=t=>{const d=new Date(t+8*3600000);return {h:d.getUTCHours()+d.getUTCMinutes()/60,dow:d.getUTCDay()};};
   for(const t of feeds){const {h,dow}=hm(t);expect(h>=7&&h<23).toBe(true);if(dow>=1&&dow<=5)expect(h<8.5||h>=18.5).toBe(true);}
   expect(last).toBeGreaterThanOrEqual(SGT('2026-12-04T18:30'));
   expect(s.startTime).toBe(SGT('2026-12-05T07:00'));
   expect(last).toBeLessThan(s.startTime);
   // Nothing in the plan falls in a busy time (every row, not only the key ones).
   const all=page.locator('[data-plan-all-steps]:visible');
   if(await all.count())await all.first().tap();
   await expect(page.locator('[data-recipe-plan] [data-plan-busy]:visible')).toHaveCount(0);
   await page.screenshot({path:test.info().outputPath(`r29-b1-${lang}.png`),fullPage:true});
   expect(errors).toEqual([]);
  });

  test('H3: a fridge starter’s take-out is never planned in the night when a free one exists',async({page})=>{
   test.setTimeout(240000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-11-30T09:00'),lang,{version:1,blockers:{sleep:{enabled:true,from:'23:00',to:'07:00'},work:{enabled:false,from:'09:00',to:'18:00'}}});
   await page.getByRole('button',{name:L('Bread & meals','Pain & repas'),exact:true}).tap();
   await page.getByRole('button',{name:/^(?:Pain au levain|Sourdough loaf)/}).first().tap();
   for(let i=0;i<8&&!(await page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true}).count());i++){
    const h=(await page.locator('h1').first().innerText()).trim();
    if(/warm|température/i.test(h))await page.getByRole('slider').first().fill('22');
    if(/starter|levain/i.test(h)&&await page.getByRole('button',{name:L('In the fridge','Au réfrigérateur'),exact:true}).count())await page.getByRole('button',{name:L('In the fridge','Au réfrigérateur'),exact:true}).tap();
    await page.locator('[data-bh-forward]:visible').first().tap();await page.waitForTimeout(300);
   }
   await generate(page,fr,'2026-12-06T11:00');
   await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:120000}).toBe(true);
   await expect(page.locator('[data-simple-decision]:visible')).toHaveCount(0);
   const all=page.locator('[data-plan-all-steps]:visible');
   if(await all.count())await all.first().tap();
   // The take-out row exists and is not tagged busy (main: "Fri 5:30am · during a busy time").
   await expect(page.getByText(L(/Starter out of the fridge|Take starter out of the fridge/,/Sortir le levain/)).filter({visible:true}).first()).toBeVisible();
   await expect(page.locator('[data-recipe-plan] [data-plan-busy]:visible')).toHaveCount(0);
   const s=await stored(page);
   expect(s.starterTimingValid).not.toBe(false);
   await page.screenshot({path:test.info().outputPath(`r29-h3-${lang}.png`),fullPage:true});
   expect(errors).toEqual([]);
  });
 });
}

test.describe('round 29 (en-US)',()=>{
 test.use({timezoneId:'America/New_York',locale:'en-US'});
 test('H1: US flour name on the recipe; salt in table-salt teaspoons with grams on the recipe, the shopping list and in Preparation',async({page})=>{
  test.setTimeout(180000);
  await start(page,Date.parse('2026-11-30T12:00:00-05:00'),'en');
  await page.getByRole('button',{name:/^Pizza/}).first().tap();
  await page.getByRole('button',{name:/^New York pizza/}).first().tap();
  await page.getByRole('button',{name:/^Quantity →$/}).tap();
  await forward(page).tap();
  await forward(page).tap();
  await generate(page,false,'2026-12-05T13:00');
  await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
  // Round 93: the recipe shows a guided flour name with its bracketed part on a second line ("Bread flour" / "12.5%+ protein").
  await expect(page.getByText('Bread flour',{exact:true}).filter({visible:true}).first()).toBeVisible();
  await expect(page.getByText('12.5%+ protein',{exact:true}).filter({visible:true}).first()).toBeVisible();
  await expect(page.getByText(/Strong bread flour/).filter({visible:true})).toHaveCount(0);
  const recipe=await page.locator('body').innerText();
  // Salt as US bakers measure it: table-salt teaspoons first, grams beside them, never ounces; one kosher-salt note.
  // The kosher-salt note sits under the label, before the amount.
  expect(recipe).toMatch(/[\d ⅛¼⅜½⅝¾⅞]+ tsp\s+table salt\s+\d+ g\s+Salt/);
  expect(recipe).not.toMatch(/[\d.]+ oz\s*\n?\s*Salt/);
  await expect(page.locator('[data-salt-note]:visible')).toHaveCount(1);
  await expect(page.locator('[data-salt-note]:visible')).toHaveText('Using kosher salt? Diamond Crystal: about double the spoons; weigh it if you can.');
  // On to Preparation: the Start Dough step's "Use now" list.
  const bar=page.locator('.bh-step-actions:visible, [data-companion-action]:visible').last();
  void bar;await page.locator('[data-plan-cue-shop]:visible').tap(); // round 76: the Shopping list is the link above Key times
  await expect(page.locator('.bh-navigator-current')).toContainText('Shopping list');
  const shop=await page.locator('body').innerText();
  // Batch D (E2): on the list "table salt" is the row's name and the amount is "3 ⅛ tsp · 19 g" (it broke between 19 and g).
  // Round 114: the row reads name first, its amount on the right.
  expect(shop).toMatch(/Table salt\s*\n\s*[\d ⅛¼⅜½⅝¾⅞]+\u00a0tsp · \d+\u00a0g/);
  await page.locator('.bh-step-actions:visible, [data-companion-action]:visible').last().getByRole('button').last().tap();
  await expect(page.locator('.bh-navigator-current')).toContainText('Preparation');
  // Open the Start Dough step from the Preparation overview (not the bar's "Next: Start Dough").
  const mix=page.locator('section[data-guide-step]:visible').filter({hasText:'Start Dough'}).first();
  await mix.scrollIntoViewIfNeeded();
  await mix.locator('button, summary, [role="button"]').first().tap();
  const list=page.locator('[data-batch-amounts]:visible').first();
  await expect(list).toBeVisible({timeout:20000});
  const text=await list.innerText();
  // Round 114: the amount stands over the name.
  expect(text).toMatch(/[\d ⅛¼⅜½⅝¾⅞]+\s+tsp\s*\n\s*Salt\s*\n\s*table salt · \d+\s+g/); // round 117: the grams are the line under the name, never cut off
  expect(text).not.toMatch(/[\d.]+ oz\s*\n?\s*Salt/);
  await page.screenshot({path:test.info().outputPath('r29-h1-preparation.png'),fullPage:true});
 });
});
