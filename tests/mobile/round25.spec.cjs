// @ts-check
const { test, expect } = require('../../.ci-tools/node_modules/@playwright/test');
// Round 25 (29 Nov 2026, owner: "the value of the app is to find tricks to match the schedule"). Priya: sourdough pizza,
// 26 °C, starter in the fridge, Fri 27 Nov 7pm → bake Sat 7:30pm, Nights 23:00–7:00. Her bake has no plan (the starter's
// take-out and the pre-mix feed fall in the night). The "Before your recipe" sheet now offers the same evening first,
// found with the requested bake's levers ("Bake at 10:00pm · Feed 1:2:2 the evening before, a little more levain"), then
// the next day and Keep. Choosing it creates a recipe with a valid plan and a green starter (starterTimingValid).
// Round 134: her 7:30pm at 25 °C has a plan now (one feed on Friday evening); the test asks 5:30pm, which has none.
// Round 53: at 26 °C her Saturday 7:30pm now plans the same day at room temperature (tests/mobile/round53.spec.cjs), so
// the levers are walked at 25 °C, below the same-day plan: the same evening with a little more levain, then Sunday.
test.use({serviceWorkers:'block'});
test.use({timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const forward=page=>page.locator('.bh-step-actions:visible [data-bh-forward]:visible');

for(const fr of [false,true]){
 const L=(en,f)=>fr?f:en, lang=fr?'fr':'en';
 test.describe(`round 25 (${lang})`,()=>{
  test.use({locale:fr?'fr-FR':'en-GB'});
  test('Priya (25 °C): the sheet offers the same evening with the levers it needs; choosing it plans that bake',async({page})=>{
   test.setTimeout(180000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.clock.install({time:new Date(SGT('2026-11-27T19:00'))});
   await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
   // Her Nights preset, as a returning baker has it.
   await page.addInitScript(()=>{if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',JSON.stringify({version:1,blockers:{sleep:{enabled:true,from:'23:00',to:'07:00'},work:{enabled:false,from:'09:00',to:'18:00'}}}));});
   await page.goto(fr?'/fr':'/');
   await page.getByRole('button',{name:/^Pizza/}).first().tap();
   await page.getByRole('button',{name:fr?/^Pizza au levain/:/^Sourdough pizza/}).first().tap();
   await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
   await forward(page).tap();
   await page.getByRole('slider').first().fill('25');
   await forward(page).tap();
   await page.getByRole('button',{name:fr?'Au réfrigérateur':'In the fridge',exact:true}).tap();
   await forward(page).tap();
   const date=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
   await date.fill('2026-11-28T17:30');await date.blur();
   const go=page.getByRole('button',{name:fr?'Générer ma recette':'Generate my recipe',exact:true});
   await expect(go).toBeEnabled({timeout:30000});await go.tap();
   const sheet=page.locator('[data-simple-decision]:visible').first();
   const first=sheet.locator('[data-simple-accept]');
   await expect(first).toBeVisible({timeout:60000});
   // The same evening first, saying what changed; then Sunday; then Keep.
   await expect(first).toContainText(L(/^Sat [^·]+ · \d+:\d+pm/,/^Sam\. [^·]+ · \d+h\d+/)) // round 50 (5): option cards carry their day; round 68 (03): it leads;
   await expect(first.locator('[data-suggest-levers]')).toContainText(L(/a little more levain/i,/un peu plus de levain/i));
   await expect(sheet.locator('[data-simple-accept-next]')).toContainText(L(/Sun 29 Nov/,/[dD]im\. 29 nov\./)); // round 68 (03): capitalised as the lead
   expect(await sheet.locator('[data-simple-keep-all], [data-simple-keep]').count()).toBeLessThanOrEqual(1);
   const box=await first.boundingBox();
   expect(box&&box.height>=44).toBeTruthy();
   await page.screenshot({path:test.info().outputPath(`r25-priya-sheet-${lang}.png`)});
   await first.tap();
   // As after Keep (round23.spec): the plan for the chosen bake, then Create my recipe when the sheet did not create it.
   await expect(page.locator('[data-simple-decision]:visible')).toHaveCount(0);
   // Round 28: the card is the "Before your recipe" sheet of Generate, so choosing a bake creates the recipe at once
   // (CLAUDE.md: "answering it creates the recipe"); the "Moved to 10:00pm." note stays on the bake-time screen
   // behind it. Either way the bake chosen is the one planned (checked below).
   await expect.poll(async()=>(await stored(page))?.recipeGenerated||await page.getByText(L(/Moved to \d+:\d+pm\./,/Enfournement déplacé à \d+h\d+\./)).first().isVisible(),{timeout:30000}).toBe(true);
   const create=page.getByRole('button',{name:fr?/^Créer ma recette/:/^Create my recipe/}).filter({visible:true});
   await page.waitForTimeout(800);
   if(!(await stored(page))?.recipeGenerated&&await create.count()&&await create.first().isEnabled())await create.first().tap();
   await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:30000}).toBe(true);
   const s=await stored(page);
   expect(s.eatTime).toBeGreaterThan(SGT('2026-11-28T17:30'));
   expect(s.eatTime).toBeLessThanOrEqual(SGT('2026-11-28T23:00'));
   expect(s.autoStarterPct).toBeGreaterThanOrEqual(22.5);
   expect(s.autoStarterPct).toBeLessThanOrEqual(30);
   // A complete plan with the starter ready at the mix (the green pill: starterTimingValid needs it).
   expect(s.starterTimingValid).not.toBe(false);
   const build=(s.starterEvents||[]).filter(e=>(e.kind??e.type)==='pre_mix').map(e=>+new Date(e.time)).at(-1);
   expect(build).toBeLessThan(s.startTime);
   // Mixed on Saturday, after her night.
   expect(s.startTime).toBeGreaterThanOrEqual(SGT('2026-11-28T07:00'));
   // Nothing in the plan falls in her night.
   await expect(page.locator('[data-recipe-plan] [data-plan-busy]:visible')).toHaveCount(0);
   await page.screenshot({path:test.info().outputPath(`r25-priya-recipe-${lang}.png`)});
   expect(errors).toEqual([]);
  });
 });
}
