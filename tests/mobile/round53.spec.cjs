// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →

// 8 Dec 2026 round 53 (CLAUDE.md, round 53), EN and FR (times read in Asia/Singapore).
// Arjun: a 30 °C kitchen, a starter kept in the fridge, asleep 22:30–6:00, free on Friday, plans on waking for a pain au
// levain at 6:00pm the same day. No plan with the fridge fits (the levain dough's cold needs the evening before); the
// same-day room plan does: the starter out of the fridge after the night, fed, the mix around 1pm, no fridge for the dough,
// and one line on the plan. A bake too early for it is offered a same-day bake in the sheet ("Same day, no fridge").
// The solver parts are swept through the real picker (round 53 sweep in CLAUDE.md); tests/round53.test.cjs covers the rest.
test.use({serviceWorkers:'block'});
const SGT=s=>Date.parse(s+'+08:00');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
async function start(page,at,lang,profile){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(p=>{if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);},JSON.stringify(profile));
 await page.goto(lang==='fr'?'/fr':'/');
}
const PROFILE={version:1,blockers:{sleep:{enabled:true,from:'22:30',to:'06:00'},work:{enabled:false,from:'07:00',to:'19:00'}}};
async function toBakeTime(page,fr){
 const L=(en,f)=>fr?f:en;
 await page.getByRole('button',{name:L('Bread & meals','Pain & repas'),exact:true}).tap();
 await page.getByRole('button',{name:/^(?:Pain au levain|Sourdough loaf)/}).first().tap();
 for(let i=0;i<8&&!(await page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true}).count());i++){
  const h=(await page.locator('h1').first().innerText()).trim();
  if(/warm|température/i.test(h))await page.getByRole('slider').first().fill('30');
  if(/starter|levain/i.test(h)&&await page.getByRole('button',{name:L('In the fridge','Au réfrigérateur'),exact:true}).count())await page.getByRole('button',{name:L('In the fridge','Au réfrigérateur'),exact:true}).tap();
  await page.locator('[data-bh-forward]:visible').first().tap();await page.waitForTimeout(300);
 }
}
async function generate(page,fr,bake){
 const date=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
 await date.fill(bake);await date.blur();
 const go=page.getByRole('button',{name:fr?'Générer ma recette':'Generate my recipe',exact:true});
 await expect(go).toBeEnabled({timeout:30000});await go.tap();
}

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 53 (${lang})`,()=>{
  test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB'});

  test('Arjun: a same-day pain au levain at 30 °C, planned on waking, no fridge for the dough, said in one line',async({page})=>{
   test.setTimeout(240000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-04T06:00'),lang,PROFILE);
   await toBakeTime(page,fr);
   await generate(page,fr,'2026-12-04T18:00');
   await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:120000}).toBe(true);
   await expect(page.locator('[data-simple-decision]:visible')).toHaveCount(0);
   const s=await stored(page);
   expect(s.eatTime).toBe(SGT('2026-12-04T18:00'));
   expect(s.starterTimingValid).not.toBe(false);
   // Mixed the same day, after the starter's morning feed, on the quarter hour; nothing before the night's end.
   expect(s.startTime).toBeGreaterThanOrEqual(SGT('2026-12-04T11:00'));
   expect(s.startTime).toBeLessThanOrEqual(SGT('2026-12-04T14:00'));
   expect(s.startTime%900000).toBe(0);
   for(const e of s.starterEvents||[]){const k=e.kind??e.type,t=+new Date(e.time);if(['refresh','intermediate_refresh','pre_mix','fridge_out'].includes(k))expect(t).toBeGreaterThanOrEqual(SGT('2026-12-04T06:00'));}
   await expect(page.locator('[data-same-day]:visible')).toHaveText(L('Same day, no fridge: your warm kitchen does the work.','Le jour même, sans frigo : votre cuisine chaude fait le travail.'));
   // No fridge row for the dough in the plan.
   const all=page.locator('[data-plan-all-steps]:visible');
   if(await all.count())await all.first().tap();
   await expect(page.locator('[data-recipe-plan]').getByText(L(/into the fridge/i,/au (?:frigo|réfrigérateur)/i)).filter({visible:true})).toHaveCount(0);
   await expect(page.locator('[data-recipe-plan] [data-plan-busy]:visible')).toHaveCount(0);
   await page.screenshot({path:test.info().outputPath(`r53-arjun-${lang}.png`),fullPage:true});
   expect(errors).toEqual([]);
  });

  test('A bake too early for the same day is offered the same-day bake that fits',async({page})=>{
   test.setTimeout(240000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-04T06:00'),lang,PROFILE);
   await toBakeTime(page,fr);
   await generate(page,fr,'2026-12-04T14:00');
   // On the bake-time screen (or its sheet): the same-day bake, saying so.
   const option=page.locator('[data-suggest-bake]:visible').filter({has:page.locator('[data-suggest-levers]',{hasText:L('Same day, no fridge','Le jour même, sans frigo')})}).first();
   await expect(option).toBeVisible({timeout:120000});
   await expect(option).toContainText(L(/^Fri [^·]+ · \d+:\d+pm/,/^Ven\. [^·]+ · \d+h\d+/)); // round 68 (03): the option leads with its day and time; round 69 (03): the full date
   await option.tap();
   const create=page.getByRole('button',{name:fr?/^Créer ma recette/:/^Create my recipe/}).filter({visible:true});
   await page.waitForTimeout(800);
   if(!(await stored(page))?.recipeGenerated&&await create.count()&&await create.first().isEnabled())await create.first().tap();
   await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:120000}).toBe(true);
   const s=await stored(page);
   expect(new Date(s.eatTime).toDateString()).toBe(new Date(SGT('2026-12-04T18:00')).toDateString());
   await expect(page.locator('[data-same-day]:visible')).toHaveCount(1);
   expect(errors).toEqual([]);
  });
 });
}

// Round 52 leftover: a pre-mix feed done 37 minutes late (Singapore's saved levain, feed planned 2:45pm, mix 7:00pm).
// "Done just now · 3:20pm" records 3:20pm; the done step says that time (not 3:15pm), keeps the grams it showed, and says
// once that the mix stays.
const fixture=name=>require('./fixtures/'+name);
async function openFixture(page,name,at,lang){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(store=>{if(location.protocol==='about:'||localStorage.getItem('bh_session_v1'))return;for(const [k,v] of Object.entries(store))localStorage.setItem(k,v);},fixture(name));
 await page.goto(lang==='fr'?'/fr':'/');
 const resume=page.locator(HOME_RESUME).first();
 await expect(resume.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:15000});
 if(await resume.isVisible().catch(()=>false))await resume.tap();
 await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:15000});
 // Batch B (WebKit CI): give the guide's step a moment to show before going on through the bar; the instant check let
 // the phone's speed decide whether a second entry (the bar's sheet, the due page) followed Home's card.
 await page.locator('section[data-direct-step]:visible').first().waitFor({state:'visible',timeout:4000}).catch(()=>{});
 if(!(await page.locator('section[data-direct-step]:visible').count())){
  await page.locator('.bh-bake-navigator-trigger').first().tap();
  await page.getByRole('dialog').getByRole('button',{name:lang==='fr'?/^Préparation/:/^Preparation/}).first().tap();
 }
 await page.waitForTimeout(600);
}
for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 53 late feed (${lang})`,()=>{
  test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB'});
  test('a late feed done just now: its 5-minute time, its grams as done, "Mix stays at 7:00pm"',async({page})=>{
   test.setTimeout(200000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await openFixture(page,'r52-singapore-levain.json',SGT('2026-12-11T15:22'),lang);
   const now=page.locator('[data-late-question] [data-late-now]:visible, [data-guide-step]:visible [data-late-done] [data-late-now], .bh-start-status [data-late-now]').first();
   await expect(now).toBeVisible({timeout:20000});
   await expect(now).toHaveText(L('Done just now · 3:20pm','Fait à l’instant · 15h20'));
   const step=page.locator('[data-guide-step]:visible').filter({has:page.locator('[data-late-done]')}).first();
   const grams=async()=>(await page.locator('[data-guide-step]').filter({hasText:L(/starter, /,/de levain dans/)}).first().innerText()).match(L(/Mix (\d+) g starter/,/Délayez (\d+) g de levain/))?.[1];
   const before=await grams();
   await now.tap();
   await expect.poll(async()=>((await stored(page))?.starterFeedRecords??[]).length,{timeout:20000}).toBe(1);
   const rec=(await stored(page)).starterFeedRecords[0];
   expect(rec.actualAt).toBe(SGT('2026-12-11T15:20'));
   expect(rec.stated).toBe(true);
   await expect(page.locator('[data-mix-stays]').first()).toHaveText(L('Mix stays at 7:00pm','Pétrissage toujours à 19h00'));
   expect((await stored(page)).startTime).toBe(SGT('2026-12-11T19:00'));
   await expect(page.getByText(L(/Done 3:20pm|Done · 3:20pm/,/Terminé 15h20|Terminé · 15h20/)).first()).toBeAttached();
   if(before)expect(await grams()).toBe(before);
   void step;
   expect(errors).toEqual([]);
  });
 });
}
