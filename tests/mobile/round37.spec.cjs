// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →

// 3 Dec 2026 round 37 (the big run before friends; CLAUDE.md, round 37). EN/FR, run at 320 and 390.
test.use({serviceWorkers:'block'});
const SGT=s=>Date.parse(s+'+08:00');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
async function start(page,at,lang,profile={version:1,weekdayAsked:true}){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(p=>{if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);},JSON.stringify(profile));
 await page.goto(lang==='fr'?'/fr':'/');
}
async function toBakeTime(page,fr){
 await page.getByRole('button',{name:'Pizza',exact:true}).tap();
 await page.getByRole('button',{name:fr?'Napolitaine classique':'Classic Neapolitan',exact:true}).tap();
 await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
 await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').first().tap();
 await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').tap();
}
async function generate(page,fr,at='2026-12-05T19:00'){
 const time=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
 await time.fill(at);await time.blur();
 await page.getByRole('button',{name:fr?'Générer ma recette':'Generate my recipe',exact:true}).tap();
 const sheet=page.locator('[data-decision-sheet]');
 if(await sheet.locator('[data-simple-keep-all], [data-simple-keep]').count())await sheet.locator('[data-simple-keep-all], [data-simple-keep]').first().tap();
 await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
}
/** Nothing wider than the screen. */
async function noOverflow(page){
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
}

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 37 (${lang})`,()=>{
  test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB'});

  test('12: Simple recipe: Baker’s % shows the column, remembered; Adjust opens Fine-tune in Custom',async({page})=>{
   test.setTimeout(180000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-02T11:00'),lang);
   await toBakeTime(page,fr);
   await generate(page,fr);
   await expect(page.locator('[data-pct-header]')).toHaveCount(0);
   // Round 41: the toggle is the "+ %" chip in the list's header.
   const toggle=page.locator('[data-view-chip="pct"]:visible');
   await expect(toggle).toHaveText(page.viewportSize().width<360?L('Baker\'s %','En %')/* round 114: words at 320 too */:L('Baker\'s %','% boulanger'),{useInnerText:true}); // round 93: no plus sign
   await toggle.tap();
   await expect(page.locator('[data-pct-header]:visible')).toHaveCount(1);
   await expect(page.locator('[data-pct-header]')).toContainText(L('% of flour','% de farine'));
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r37-bakers-pct-${lang}.png`),fullPage:true});
   expect(JSON.parse(await page.evaluate(()=>localStorage.getItem('bh_recipe_view_v1'))).pct).toBe(true);
   await page.reload();
   const resume=page.locator(HOME_RESUME).first();if(await resume.isVisible())await resume.tap();
   await expect(page.locator('[data-pct-header]:visible')).toHaveCount(1);
   // Round 41 (2): "Adjust %" opens Fine-tune for this recipe; the bake stays the Simple bake it is.
   await page.locator('[data-adjust-pct]:visible').tap();
   await expect.poll(async()=>(await stored(page))?.tab).toBe('simple');
   await expect(page.getByRole('heading',{level:1}).filter({visible:true}).first()).toContainText(L('Fine-tune','Peaufine'));
   expect(errors).toEqual([]);
  });

  test('4: an open Preparation step: the forward button is one line, filled brown, full width beside Previous',async({page})=>{
   test.setTimeout(180000);
   await start(page,SGT('2026-12-02T11:00'),lang);
   await toBakeTime(page,fr);
   await generate(page,fr);
   // Round 60 (a): the button names a step ("Go to: … ↓") within the hour before it: open Preparation then.
   const mixAt=(await stored(page)).startTime;
   await page.goto('about:blank');await page.clock.setSystemTime(new Date(mixAt-30*60000));await page.goto(fr?'/fr':'/');
   const resume=page.locator(HOME_RESUME).first();
   await expect(resume.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:15000});
   if(await resume.isVisible().catch(()=>false))await resume.tap();
   // Batch B (WebKit CI): give the guide's step a moment to show before going on through the bar; the instant check let
   // the phone's speed decide whether a second entry (the bar's sheet, the due page) followed Home's card.
   await page.locator('section[data-direct-step]:visible').first().waitFor({state:'visible',timeout:4000}).catch(()=>{});
   if(!(await page.locator('section[data-direct-step]:visible').count())){
    await page.locator('.bh-bake-navigator-trigger').first().tap();
    await page.getByRole('dialog').getByRole('button',{name:fr?/^Préparation/:/^Preparation/}).first().tap();
   }
   // Round 46 (B): open the first step in place; the bar's one button ("Go to: … ↓", or "Go to ↓" when the
   // title would not fit) is one line, filled brown.
   // Round 78: Preparation opens on a step; the bar's brown "Next step ›" is one line.
   const next=page.locator('.bh-direct-bar [data-step-next]');
   await expect(next).toBeVisible();
   const box=await next.boundingBox();
   const vw=page.viewportSize().width;
   // Round 47 (1): the step's name and time, on two lines at most.
   expect(box.height).toBeLessThanOrEqual(66);
   expect(box.width).toBeGreaterThan(vw*0.45);
   await expect.poll(()=>next.evaluate(b=>getComputedStyle(b).backgroundColor)).toBe('rgb(107, 68, 35)');
   expect(await next.evaluate(b=>b.scrollWidth<=b.clientWidth+1)).toBe(true);
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r37-step-bar-${lang}.png`)});
  });
 
  test('17: (round 52, 4) no question about the weekday daytimes the baker did not switch on',async({page})=>{
   test.setTimeout(180000);
   await start(page,SGT('2026-12-01T11:00'),lang,{version:1});
   await toBakeTime(page,fr);
   await generate(page,fr,'2026-12-03T19:00');
   await expect(page.locator('[data-weekday-line]')).toHaveCount(0);
   await noOverflow(page);
  });

  test('13: too late for a Neapolitan: one plain "Make it faster" option, pan pizza ready by the requested time',async({page})=>{
   test.setTimeout(180000);
   await start(page,SGT('2026-12-02T11:00'),lang);
   await toBakeTime(page,fr);
   const time=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
   await time.fill('2026-12-02T15:00');await time.blur();
   await page.getByRole('button',{name:fr?'Générer ma recette':'Generate my recipe',exact:true}).tap();
   const faster=page.locator('[data-faster-style]:visible');
   await expect(faster).toHaveAttribute('data-faster-style','pan');
   await expect(faster).toContainText(L(/^Make it faster: .+, ready by 3:00pm( \d pans? instead of \d pizzas)?$/,/^Plus rapide : .+, prête pour 15h00( \d moules? au lieu de \d pizzas)?$/));
   // One brown button at most on screen while the sheet is open, and the option is not it.
   expect(await faster.evaluate(b=>getComputedStyle(b).backgroundColor)).not.toBe('rgb(107, 68, 35)');
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r37-faster-${lang}.png`)});
   await faster.tap();
   await expect.poll(async()=>(await stored(page))?.styleKey).toBe('pan');
  });

  for(const last of [null,'none']){
   test(`10: Custom Preferment step preselected (${last?'as last time':'never without a choice'})`,async({page})=>{
    test.setTimeout(180000);
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    if(last)await page.addInitScript(()=>{if(!localStorage.getItem('bh_last_equipment_v1'))localStorage.setItem('bh_last_equipment_v1',JSON.stringify({prefChosenPizza:'none'}) /* round 45 (4): a tapped choice */);});
    await start(page,SGT('2026-12-02T11:00'),lang);
    await toBakeTime(page,fr);
    const time=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
    await time.fill('2026-12-04T11:00');await time.blur();
    await page.locator('[data-customize-link]').evaluate(b=>b.click());
    // Round 55 (owner rule): only a preferment the baker chose before is preselected; a first Custom bake has none.
    if(last){await expect.poll(async()=>(await stored(page))?.prefermentChosen,{timeout:20000}).toBe(true);
     expect((await stored(page)).prefermentType).toBe('none');}
    else{await page.waitForTimeout(1500);expect((await stored(page))?.prefermentChosen??false).toBe(false);}
    const fwd=()=>page.locator('.bh-step-actions:visible [data-bh-forward], [data-bh-forward]:visible').first();
    for(let i=0;i<10&&!(await page.locator('#step-8:visible').count());i++){
     if(await fwd().isDisabled()){
      const flour=page.getByText('Caputo Pizzeria',{exact:true}).filter({visible:true});
      if(await flour.count())await flour.first().tap();
      else await page.locator('[id^="step-"]:visible [role="button"][aria-pressed], [id^="step-"]:visible button[aria-pressed]').first().tap();
     }
     await fwd().tap();
    }
    const note=page.locator('#step-8:visible [aria-pressed="true"] [data-carry-tag]');
    // Round 48 (10): the note names the method, above the cards. Round 55: never "Fits your timing".
    if(last)await expect(note).toContainText(L('As last time','Comme la dernière fois'));
    else await expect(page.locator('#step-8:visible [data-carry-tag]')).toHaveCount(0);
    await noOverflow(page);
    await page.screenshot({path:test.info().outputPath(`r37-preferment-${last??'fits'}-${lang}.png`)});
    expect(errors).toEqual([]);
   });
  }

  test('11: Start now beside Today: the earliest bake whose plan starts within 15 minutes; both chips fit',async({page})=>{
   test.setTimeout(180000);
   await start(page,SGT('2026-12-02T11:00'),lang);
   await toBakeTime(page,fr);
   const chip=page.locator('[data-start-now]:visible');
   const t0=Date.now();
   await expect(chip).toContainText(L(/^Start now ?bake (at )?/,/^Commencer maintenant ?cuisson /));
   console.log('start-now chip after',Date.now()-t0,'ms');
   // Beside the Today chip (owner), each on its own lines, never cut.
   await expect(page.locator('[data-today-chip]:visible')).toHaveCount(1);
   expect((await page.locator('[data-today-chip]:visible').boundingBox()).height).toBeLessThan(60);
   for(const line of await chip.locator('span, small').all())expect(await line.evaluate(e=>e.getClientRects().length)).toBe(1);
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r37-start-now-${lang}.png`)});
   await chip.tap();
   await expect.poll(async()=>{const s=await stored(page);return s?.startTime?s.startTime>=SGT('2026-12-02T11:00')&&s.startTime<=SGT('2026-12-02T11:30'):false;},{timeout:20000}).toBe(true);
  });
 });
}
