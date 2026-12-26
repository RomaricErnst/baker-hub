// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {openPreparation}=require('./direct-bar.cjs'); // round 114

// 13 Dec 2026 round 59 (CLAUDE.md, round 59): the contemporary Neapolitan as its own card right after the classic, a
// Simple recipe for it (70 % by hand in a standard home oven: Water 1, then Water 2 only if the dough holds), its own
// pizza photos on the Pizzas screen, and the balls' time out of the fridge on the plan. EN/FR, at 320 and 390.
test.use({serviceWorkers:'block'});
const SHOTS=process.env.R59_SHOTS||'';
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const overflow=page=>page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
const fwdB=page=>page.locator('.bh-batch-actions:visible [data-bh-forward]:visible');
async function start(page,at,lang){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(p=>{if(location.protocol==='about:')return;if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);},JSON.stringify({version:1,weekdayAsked:true}));
 await page.goto(lang==='fr'?'/fr':'/');
}
async function bakeTime(page,fr,bake){
 const t=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
 for(let i=0;i<4;i++){await page.waitForTimeout(300);await t.fill(bake);await t.blur();await page.waitForTimeout(300);if((await t.inputValue())===bake)break;}
}
async function keep(page){
 const sheet=page.locator('[data-decision-sheet]');await page.waitForTimeout(1200);
 if(await sheet.locator('[data-simple-keep-all], [data-simple-keep]').count())await sheet.locator('[data-simple-keep-all], [data-simple-keep]').first().tap();
 await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:90000}).toBe(true);
}
async function shot(page,name){
 const w=page.viewportSize()?.width;
 await page.screenshot({path:SHOTS&&w===320?`${SHOTS}/${name}.png`:test.info().outputPath(`${name}.png`)});
}

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 59 (${lang})`,()=>{
  test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB'});

  test('1: the card after the classic; a Simple contemporary recipe at 70 % with the water reserve; its own photos',async({page})=>{
   test.setTimeout(240000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,Date.parse('2026-12-14T18:00+08:00'),lang);
   await page.getByRole('button',{name:'Pizza',exact:true}).tap();
   const classic=page.getByRole('button',{name:L('Classic Neapolitan','Napolitaine classique'),exact:true});
   const card=page.getByRole('button',{name:L('Contemporary Neapolitan','Napolitaine contemporaine'),exact:true});
   await expect(card).toBeVisible();
   // Right after the classic, in the page's order.
   const order=await page.evaluate(([a,b])=>{const names=[...document.querySelectorAll('button')].map(x=>x.getAttribute('aria-label')||x.textContent||'');return [names.findIndex(n=>n.includes(a)),names.findIndex(n=>n.includes(b))];},[L('Classic Neapolitan','Napolitaine classique'),L('Contemporary Neapolitan','Napolitaine contemporaine')]);
   expect(order[0]).toBeGreaterThanOrEqual(0);expect(order[1]).toBeGreaterThan(order[0]);
   await expect(card.locator('img')).toHaveAttribute('src',/contemporary-margherita/);
   await card.scrollIntoViewIfNeeded();
   await shot(page,`style-picker-${lang}`);
   expect(await overflow(page)).toBeLessThanOrEqual(1);
   await card.tap();
   await page.getByRole('button',{name:L(/^Quantity →$/,/^Quantité →$/)}).tap();
   await fwdB(page).first().tap();await fwdB(page).tap();
   await bakeTime(page,fr,'2026-12-16T19:30');
   await page.getByRole('button',{name:L('Generate my recipe','Générer ma recette'),exact:true}).tap();
   await keep(page);
   const s=await stored(page);
   expect(s.styleKey).toBe('contemporary');
   const reserve=page.locator('[data-water-total]:visible').first(); // round 88: the Recipe's water line (the reserve is Preparation's)
   await expect(reserve).toBeVisible({timeout:20000});
   await expect(page.locator('body')).toContainText(fr?/napolitaines? contemporaines?/i:/contemporary Neapolitan/i);
   await reserve.evaluate(e=>e.scrollIntoView({block:'center'}));await page.waitForTimeout(200);
   await shot(page,`contemporary-recipe-${lang}`);
   expect(await overflow(page)).toBeLessThanOrEqual(1);
   // The Pizzas screen shows the style's own photos.
   await page.locator('.bh-bake-navigator-trigger').first().tap();
   await page.getByRole('dialog').getByRole('button',{name:/^(Pizzas|Pizza menu|Carte des pizzas)/} /* round 73 (3) */).first().tap();
   await page.waitForTimeout(800);
   const img=page.locator('img[src*="--contemporary.webp"]:visible').first();
   await expect(img).toBeVisible({timeout:20000});
   await expect.poll(()=>img.evaluate(e=>e.complete&&e.naturalWidth>0),{timeout:20000}).toBe(true);
   await shot(page,`contemporary-pizzas-${lang}`);
   expect(await overflow(page)).toBeLessThanOrEqual(1);
   expect(errors).toEqual([]);
  });

  test('2: a classic Neapolitan at 20 °C: the balls come out 2 h 15 before the bake',async({page})=>{
   test.setTimeout(240000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{if(!localStorage.getItem('bh_last_equipment_v1'))localStorage.setItem('bh_last_equipment_v1',JSON.stringify({kitchenTemp:20}));});
   await start(page,Date.parse('2026-12-14T18:00+08:00'),lang);
   await page.getByRole('button',{name:'Pizza',exact:true}).tap();
   await page.getByRole('button',{name:L('Classic Neapolitan','Napolitaine classique'),exact:true}).tap();
   await page.getByRole('button',{name:L(/^Quantity →$/,/^Quantité →$/)}).tap();
   await fwdB(page).first().tap();await fwdB(page).tap();
   await bakeTime(page,fr,'2026-12-16T19:30');
   await page.getByRole('button',{name:L('Generate my recipe','Générer ma recette'),exact:true}).tap();
   await keep(page);
   const s=await stored(page);
   expect(s.kitchenTemp).toBe(20);
   // The spell out of the fridge reads 2 h 15 (was 5 h). Round 64: the spells are on Preparation's line (the Recipe
   // shows Key times), opened by the Recipe's link.
   await openPreparation(page,fr); // round 114: from "Your bake" (before the plan starts the Recipe's button is the Pizza menu)
   // Round 78: the spells are the "All steps" sheet's quiet lines.
   await page.locator('section[data-direct-step]:visible [data-all-steps]').tap();
   const row=page.locator('[data-sheet-wait]:visible',{hasText:L('Out of the fridge · 2 h 15','Hors du frigo · 2 h 15')}).first();
   await expect(row).toBeVisible({timeout:20000});
   await row.evaluate(e=>e.scrollIntoView({block:'center'}));await page.waitForTimeout(200);
   await shot(page,`classic-timeout-after-${lang}`);
   expect(errors).toEqual([]);
  });
 });
}
