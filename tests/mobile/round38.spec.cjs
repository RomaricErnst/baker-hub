// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {openPreparation}=require('./direct-bar.cjs'); // round 114

// 3 Dec 2026 round 38 (CLAUDE.md, round 38). EN/FR, run at 320 and 390.
test.use({serviceWorkers:'block'});
const SGT=s=>Date.parse(s+'+08:00');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const forward=page=>page.locator('.bh-step-actions:visible [data-bh-forward]:visible, .bh-batch-actions:visible [data-bh-forward]:visible').first();
async function start(page,at,lang,profile={version:1,weekdayAsked:true}){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(p=>{if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);},JSON.stringify(profile));
 await page.goto(lang==='fr'?'/fr':'/');
}
async function noOverflow(page){
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
}

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 38 (${lang})`,()=>{
  test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB'});

  test('1: the water line says how the water feels, never "warmer than the room"',async({page})=>{
   test.setTimeout(180000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-02T11:00'),lang);
   await page.getByRole('button',{name:'Pizza',exact:true}).tap();
   await page.getByRole('button',{name:L('Classic Neapolitan','Napolitaine classique'),exact:true}).tap();
   await page.getByRole('button',{name:L(/^Quantity →$/,/^Quantité →$/)}).tap();
   await forward(page).tap();
   // A cool kitchen: the water is warmer than the room.
   await page.getByRole('slider').first().fill('17');
   await forward(page).tap();
   const time=page.getByLabel(L('Bake date and time','Date et heure de cuisson'),{exact:true});
   await time.fill('2026-12-05T19:00');await time.blur();
   await page.getByRole('button',{name:L('Generate my recipe','Générer ma recette'),exact:true}).tap();
   const sheet=page.locator('[data-decision-sheet]');
   if(await sheet.locator('[data-simple-keep-all], [data-simple-keep]').count())await sheet.locator('[data-simple-keep-all], [data-simple-keep]').first().tap();
   await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
   const line=page.locator('[data-water-temp]:visible').first();
   // Round 88 (owner: the Recipe says what, Preparation says how): the Recipe gives the temperature; the feel is
   // Preparation's water line, on the mixing step.
   await expect(line).toHaveText(L(/^At \d+°C$/,/^À \d+\s°C$/));
   await expect(page.getByText(L('warmer than the room','plus chaude que la pièce'),{exact:false})).toHaveCount(0);
   await openPreparation(page,fr); // round 114: from "Your bake" (before the plan starts the Recipe's button is the Pizza menu)
   const prep=page.locator('[data-guide-water] [data-water-temp]:visible').first();
   await expect(prep).toHaveText(L(/^\d+°C, (cool to the touch|barely cool|lukewarm|barely warm|warm)$/i,/^\d+\s°C, (fraîche au toucher|à peine fraîche|à peine tiède|tiède|chaude)$/i));
   await expect(page.getByText(L('warmer than the room','plus chaude que la pièce'),{exact:false})).toHaveCount(0);
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r38-water-${lang}.png`)});
   expect(errors).toEqual([]);
  });

  for(const answer of ['ready','counter'])test(`2: sourdough Start now with a starter ${answer==='ready'?'bubbly now':'on the counter'}`,async({page})=>{
   test.setTimeout(240000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const now=SGT('2026-12-02T10:00');
   await start(page,now,lang);
   await page.getByRole('button',{name:L('Bread & meals','Pain & repas'),exact:true}).tap();
   await page.getByRole('button',{name:/^(?:Pain au levain|Sourdough loaf)$/}).tap();
   await page.getByRole('button',{name:L(/^Quantity →$/,/^Quantité →$/)}).tap();
   await forward(page).tap();
   await page.getByRole('slider').first().fill('22');
   await forward(page).tap();
   await page.getByRole('button',{name:answer==='ready'?L('It’s bubbly and risen right now','Il est bien monté et bullé en ce moment'):L('On the counter','Sur le plan de travail'),exact:true}).tap();
   await forward(page).tap();
   const chip=page.locator('[data-start-now]:visible');
   if(answer==='counter'){
    await expect(page.locator('[data-start-now-note]:visible')).toHaveText(L('Starting now needs a bubbly starter: it needs a feed first.','Commencer maintenant demande un levain bien monté : il faut d’abord le rafraîchir.'));
    await expect(chip).toHaveCount(0);
    return;
   }
   await expect(chip).toContainText(L(/^Start now ?bake (at )?/,/^Commencer maintenant ?cuisson /),{timeout:30000});
   // No "needs a feed first" line; at most the night line when the evening bakes have night steps.
   await expect(page.locator('[data-start-now-note]:visible')).not.toHaveText(L(/needs a feed first/,/rafraîchir/));
   for(const line of await chip.locator('span, small').all())expect(await line.evaluate(e=>e.getClientRects().length)).toBe(1);
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r38-start-now-levain-${lang}.png`)});
   await chip.tap();
   // The plan's first step (the autolyse, 35 min before the mix when kneaded by hand) within 30 minutes; no starter step before the mix.
   await expect.poll(async()=>{const s=await stored(page);return s?.startTime?s.startTime>=now&&s.startTime<=now+(30+35)*60000:false;},{timeout:30000}).toBe(true);
   await expect(page.getByText(L(/· in \d+ min$/,/· dans \d+ min$/)).filter({visible:true})).toHaveCount(1);
   const s=await stored(page);
   const feeds=(s.starterEvents||[]).filter(e=>['refresh','intermediate_refresh','pre_mix','fridge_out','fridge_in'].includes(e.kind)&&e.time>=now&&e.time<s.startTime);
   expect(feeds).toEqual([]);
   const generate=page.getByRole('button',{name:L('Generate my recipe','Générer ma recette'),exact:true});
   await expect(generate).toBeEnabled({timeout:30000});
   await generate.tap();
   await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
   expect((await stored(page)).startTime).toBe(s.startTime);
   expect(errors).toEqual([]);
  });
 });
}
