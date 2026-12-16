// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

// 2 Dec 2026 round 33 (owner): a requested bake that cannot be met is offered the next evening, not the next morning.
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

// Thu 3 Dec 4:00pm, a Neapolitan for 9:00pm: too little time. Round 32 offered Fri 7:45am; the owner wants Fri 9:00pm,
// the requested time on the next day, and one quiet way to choose another time (the picker opens at the suggestion).
for(const lang of ['en','fr']){
 const fr=lang==='fr';
 test.describe(`round 33 (${lang})`,()=>{
  test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB'});
  test('the too-little-time sheet offers the next evening, and "Choose another time" opens the bake time there',async({page})=>{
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
   expect(await offers.first().getAttribute('data-suggest-bake')).toBe(String(SGT('2026-12-04T21:00')));
   await expect(offers.first()).toContainText(fr?/[vV]en\. 4 déc\. · 21h00/:/Fri 4 Dec · 9:00pm/); // round 68 (03): capitalised as the lead
   expect(await offers.count()).toBeLessThanOrEqual(2);
   // The sentence says what the dough needs (its shortest plan), not the next evening's own span.
   await expect(sheet).toContainText(fr?/Cette pâte demande environ 8 h 15 entre le pétrissage et la cuisson/:/This dough needs about 8 h 15 from mixing to baking/);
   // One quiet way to another time: not a filled button.
   // Round 42 (2): one link, "Back to the bake time", which opens the picker there (round 33's "Choose another time").
   await expect(sheet.locator('[data-choose-another-time]')).toHaveCount(0);
   const other=sheet.locator('[data-decision-sheet-close]');
   await expect(other).toHaveText(fr?'Retour à l’heure de cuisson':'Back to the bake time');
   await expect(other).toHaveClass(/bh-back-action/);
   await page.screenshot({path:test.info().outputPath(`r33-sheet-${lang}.png`)});
   await other.tap();
   await expect(sheet).toHaveCount(0);
   // Round 37: the picker opens on the baker's own date; the suggestion is not applied.
   await expect(time).toHaveValue('2026-12-03T21:00');
   await expect(time).toBeFocused();
   expect((await stored(page))?.recipeGenerated??false).toBe(false);
   expect(errors).toEqual([]);
  });
 });
}
