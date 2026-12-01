// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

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
   await page.getByRole('button',{name:/^Customize my bake/}).tap();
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
