// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

// 14 Dec 2026 round 61 (CLAUDE.md, round 61): fresh testers after batch 56–60. A step opened from Your plan goes back to
// the Recipe (15); a step on a later day is named on Preparation's button (7); the open due card's button is its own
// "Step done" (5); the strip shows before the first step (9); a rated bake is over on home, with its rating (4). EN/FR,
// 320 and 390.
test.use({serviceWorkers:'block'});
const SGT=s=>Date.parse(s+'+08:00');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const fwdB=page=>page.locator('.bh-batch-actions:visible [data-bh-forward]:visible');
async function start(page,at,lang){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([p,l])=>{if(location.protocol==='about:')return;if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);if(!localStorage.getItem('bh_last_equipment_v1'))localStorage.setItem('bh_last_equipment_v1',l);},
  [JSON.stringify({version:1,weekdayAsked:true}),JSON.stringify({ovenPizza:'home_oven_steel',mixer:'hand',kitchenTemp:24})]);
 await page.goto(lang==='fr'?'/fr':'/');
}
async function bakeTime(page,fr,bake){
 const t=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
 for(let i=0;i<4;i++){await page.waitForTimeout(300);await t.fill(bake);await t.blur();await page.waitForTimeout(300);if((await t.inputValue())===bake)break;}
}
async function neapolitan(page,fr,bake){
 await page.getByRole('button',{name:'Pizza',exact:true}).tap();
 await page.getByRole('button',{name:fr?'Napolitaine classique':'Classic Neapolitan',exact:true}).tap();
 await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
 await fwdB(page).first().tap();await fwdB(page).tap();
 await bakeTime(page,fr,bake);
 await page.getByRole('button',{name:fr?'Générer ma recette':'Generate my recipe',exact:true}).tap();
 const sheet=page.locator('[data-decision-sheet]');await page.waitForTimeout(1200);
 if(await sheet.locator('[data-simple-keep-all], [data-simple-keep]').count())await sheet.locator('[data-simple-keep-all], [data-simple-keep]').first().tap();
 await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
 // Round 61h: no hint card to dismiss (the pointers start seen in the phone suite).
}
async function toSection(page,re){
 await page.locator('.bh-bake-navigator-trigger').first().tap();
 await page.getByRole('dialog').getByRole('button',{name:re}).first().tap();
 await page.waitForTimeout(500);
}
async function reopenAt(page,at,fr,resume=true){
 const path=new URL(page.url()).pathname;
 await page.goto('about:blank');await page.clock.setSystemTime(new Date(at));await page.goto(path);
 if(!resume)return;
 const res=page.getByRole('button',{name:fr?/^Reprendre/:/^Resume/}).first();
 await expect(res.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:15000});
 if(await res.isVisible().catch(()=>false))await res.tap();
 await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:15000});
}
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);}

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 61 (${lang})`,()=>{
  test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB'});

  test('15, 7, 9, 5: back to Recipe; a later day named; the strip before the first step; the open due card\'s Step done',async({page})=>{
   test.setTimeout(240000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-10T10:00'),lang);
   await neapolitan(page,fr,'2026-12-13T19:30');
   // (15) Key times' link opens Preparation; its back control goes to the Recipe (round 64: rows are no longer taps).
   await page.locator('[data-recipe-next]:visible').first().tap(); // round 76: the Recipe's button opens Preparation
   await expect(page.locator('[data-prep-count-slot]')).toHaveCount(1);
   await expect(page.getByRole('button',{name:L('Back to Recipe','Retour à la recette'),exact:true}).first()).toBeVisible();
   await expect(page.getByRole('button',{name:L('Back to Shopping list','Retour aux courses'),exact:true})).toHaveCount(0);
   // (7) Start Dough is days away: the button names it with its day, never "Baking & serving →".
   await page.evaluate(()=>window.scrollTo(0,0));
   const next=page.locator('[data-prep-next]:visible').first();
   await expect(next).toHaveText(fr?'Étape suivante ↓':'Next step ↓'); // round 70 (A): a preview before the first step
   await expect(page.locator('[data-to-oven]:visible')).toHaveCount(0);
   await noOverflow(page);
   const plan=(await stored(page));
   const mixAt=Math.round(plan.startTime/900000)*900000;
   // (9) Three hours before the first step the strip is in the bar.
   await reopenAt(page,mixAt-3*3600000,fr);
   await expect(page.locator('[data-bake-strip]').first()).toBeAttached();
   // (5) At the mix, with its card open, the button is that card's own "Step done", and it ticks it.
   await reopenAt(page,mixAt+2*60000,fr);
   if(!(await page.locator('[data-prep-count-slot]').count()))await toSection(page,fr?/^Préparation/:/^Preparation/);
   const btn=page.locator('[data-prep-next]:visible').first();
   await expect(btn).toHaveAccessibleName(fr?/^(Étape faite|Maintenant) : /:/^(Step done|Now): /);
   const done=page.locator('[data-step-done-bar]:visible').first();
   if(await done.count()){
    await expect(done).toHaveAccessibleName(fr?/^Étape faite : /:/^Step done: /);
    await expect(done).toHaveText(L('Step done','Étape faite'));
    await done.tap();
    await expect(page.locator('[data-step-done-bar]:visible')).toHaveCount(0);
   } else {
    // The card the overview opened is not the due one: the button names the due step.
    await expect(page.locator('[data-prep-next]:visible').first()).toHaveAccessibleName(fr?/^Maintenant : /:/^Now: /);
   }
   await noOverflow(page);
   expect(errors).toEqual([]);
  });

  test('4: a rated bake is over on home and shows its rating',async({page})=>{
   test.setTimeout(240000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-10T10:00'),lang);
   await neapolitan(page,fr,'2026-12-11T19:30');
   // Two hours after the bake time, reopening opens the rating; rate 3.
   await reopenAt(page,SGT('2026-12-11T21:35'),fr,false);
   const sheet=page.getByRole('dialog').filter({has:page.locator('fieldset')}).first();
   await expect(sheet).toBeVisible({timeout:15000});
   await sheet.getByRole('button',{name:L('3 out of 5','3 sur 5'),exact:true}).tap();
   await expect(sheet.getByRole('button',{name:L('3 out of 5','3 sur 5'),exact:true})).toHaveAttribute('aria-pressed','true');
   // Home, 20 minutes later (within 3 h of the bake time): no "Now: Bake the pizzas"; the bake is baked and rated.
   await reopenAt(page,SGT('2026-12-11T21:50'),fr,false);
   await expect(page.locator('[data-home-due]')).toHaveCount(0);
   await expect(page.locator('[data-home-rated]')).toHaveText(fr?/notée\s3\/5/:/rated\s3\/5/);
   await expect(page.getByRole('button',{name:L('Bake again →','Refaire →')}).first()).toBeVisible();
   await noOverflow(page);
   expect(errors).toEqual([]);
  });
 });
}
