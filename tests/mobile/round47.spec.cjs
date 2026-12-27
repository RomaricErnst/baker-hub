// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →

// 6 Dec 2026 round 47 (CLAUDE.md, round 47): guidance after the recipe and on bake day. Display only. EN/FR, and
// en-US for the no-scale walk (item 4). Run at 320 and 390.
// Round 114: the step's one "Step done" is in the bottom bar (or at the step's end while it is ahead), so it is looked for on the page.
test.use({serviceWorkers:'block'});
const SGT=s=>Date.parse(s+'+08:00');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
async function start(page,at,lang,last){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([p,l])=>{if(location.protocol==='about:')return;if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);if(l&&!localStorage.getItem('bh_last_equipment_v1'))localStorage.setItem('bh_last_equipment_v1',l);},
  [JSON.stringify({version:1,weekdayAsked:true}),JSON.stringify(last)]);
 await page.goto(lang==='fr'?'/fr':'/');
}
const fwdB=page=>page.locator('.bh-batch-actions:visible [data-bh-forward]:visible');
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
 await keep(page);
}
async function keep(page){
 const sheet=page.locator('[data-decision-sheet]');await page.waitForTimeout(1200);
 if(await sheet.locator('[data-simple-keep-all], [data-simple-keep]').count())await sheet.locator('[data-simple-keep-all], [data-simple-keep]').first().tap();
 await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
}
async function toSection(page,re){
 await page.locator('.bh-bake-navigator-trigger').first().tap();
 await page.getByRole('dialog').getByRole('button',{name:re}).first().tap();
}
async function reopenAt(page,at,fr){
 const path=new URL(page.url()).pathname;
 await page.goto('about:blank');await page.clock.setSystemTime(new Date(at));await page.goto(path);
 const resume=page.locator(HOME_RESUME).first();
 await expect(resume.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:15000});
 if(await resume.isVisible().catch(()=>false))await resume.tap();
 await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:15000});
 // Batch B (WebKit CI): the guide's step is given a moment to show before this instant check decides the route.
 await page.locator('section[data-direct-step]:visible').first().waitFor({state:'visible',timeout:4000}).catch(()=>{});
 if(!(await page.locator('section[data-direct-step]:visible').count()))await toSection(page,fr?/^Préparation/:/^Preparation/);
 await page.evaluate(()=>window.scrollTo(0,0));
}
const openStep=page=>page.locator('section[data-guide-phase="preparation"]:visible:has([id^="bake-step-"])');
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);}

/** Round 78: Preparation is a direct guide: a step is opened through "All steps" (or is already the page). */
async function openGuideStep(page,section,rowText){
 if(await section.isVisible())return;
 await page.locator('section[data-direct-step]:visible [data-all-steps]').tap();
 await page.getByRole('dialog').locator('[data-sheet-row]').filter({hasText:rowText}).first().tap();
}

// Round 114: no typed ▾: the chevron is drawn.
// Round 114: the bar's forward button names the step it opens, with its time under it (it read "Next step ›").
for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 47 (${lang})`,()=>{
  test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB'});

  test('1, 2, 5: shop first; Next step follows the clock with the step\'s name and time; old cards fold',async({page})=>{
   test.setTimeout(200000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-10T10:00'),lang,{ovenPizza:'home_oven_steel',mixer:'hand',kitchenTemp:20});
   await neapolitan(page,fr,'2026-12-12T19:30');
   // 2: one line under Your plan's title, the Shopping list one tap away; no second "Starts soon" line.
   const cue=page.locator('[data-recipe-plan] [data-plan-cue-shop]');
   // Round 48 (5): a day to shop by (the evening before the first step's day). Round 76: one named link, the destination first.
   await expect(cue).toHaveAccessibleName(L('Shopping list · Dough ingredients only · Shop today','Liste de courses · Pâte seulement · aujourd’hui')) // round 83: the errand row, coverage then cue; // round 64: no "(first step: …)", the first key time says it;
   await expect(page.locator('[data-starts-soon]')).toHaveCount(0);
   await noOverflow(page);
   await toSection(page,L(/^Preparation/,/^Préparation/));
   // 1: before the first step: the step's name and time. Round 60 (a): more than an hour ahead the bar names them and the
   // one brown button goes on to Baking & serving; within the hour the button names them ("Go to: …").
   // Round 78: the direct guide: the bar's "Next step ›" reads the steps in order; the start is the sheet's line.
   const next=page.locator('.bh-direct-bar [data-step-next]');
   // Round 61 (7): Start Dough is on a later day (Friday), so the button names it with its day, not the way on.
   // Round 70 (A): before the first step Preparation is a preview; the button pages through the steps.
   await expect(next).toHaveAccessibleName(L(/^Next step: \S/,/^Étape suivante\u00a0: \S/));
   await page.locator('section[data-direct-step]:visible [data-all-steps]').tap();
   await expect(page.locator('[data-sheet-state="preview"]')).toHaveText(L('Preview · starts Fri 5:30pm','Aperçu · début ven. 17h30'));
   await page.keyboard.press('Escape');
   await expect(page.locator('[data-direct-oven]:visible')).toHaveCount(0);
   await expect(page.locator('[data-direct-title]:visible')).toHaveText(L('Start Dough','Pétrir la pâte'));
   const s=await stored(page);
   await reopenAt(page,s.startTime-30*60000,fr);
   // Round 65 (T1): Start Dough's card open here, within the hour: the button still names it ("Go to: …", it scrolls to the
   // card); "Baking & serving" only once every Preparation step is behind or the oven's time has come.
   await expect(openStep(page)).toHaveCount(1);
   await expect(next).toHaveAccessibleName(L(/^Next step: \S/,/^Étape suivante\u00a0: \S/)); // round 78
   await expect(page.locator('[data-direct-oven]:visible')).toHaveCount(0);
   // At the mix, tick it; it folds once the clock is past it.
   await reopenAt(page,s.startTime+5*60000,fr);
   await expect(openStep(page)).toHaveCount(1);
   await page.locator('[data-step-done]:visible').first().tap();
   // Back the next day (> 6 h): no old card is open; the button goes to the take-out, never back to a past step.
   // Round 59: the balls' time out of the fridge at 20 °C (2 h 15) puts the take-out at 5:15pm; round 60 (a): the button
   // names it within the hour.
   await reopenAt(page,SGT('2026-12-12T16:45'),fr);
   // The only card open is the take-out itself, due within 30 minutes (no old card).
   await expect(openStep(page)).toHaveAttribute('data-guide-title',L('Take the dough out of the fridge','Sortir les pâtons'));
   // Round 81 (owner): the take-out is Preparation's last page (the oven's steps are Baking & serving's): its way on is
   // "Baking & serving →", which starts nothing; its green line names the preheat.
   await expect(next).toHaveCount(0);
   await expect(page.locator('[data-direct-oven]:visible')).toHaveCount(1);
   // 5 (round 78): the steps behind are rows of "All steps", the ticked one with its tick.
   await page.locator('section[data-direct-step]:visible [data-all-steps]').tap();
   expect(await page.locator('[data-sheet-row]').count()).toBeGreaterThan(2);
   await expect(page.locator('[data-sheet-row][data-sheet-done]').first()).toBeVisible();
   await page.keyboard.press('Escape');
   await expect(openStep(page)).toHaveAttribute('data-guide-title',L('Take the dough out of the fridge','Sortir les pâtons'));
   await noOverflow(page);
   expect(errors).toEqual([]);
  });

  test('3, 6a: an update names every change before → after; a late mix asks on its own step',async({page})=>{
   test.setTimeout(200000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-10T10:00'),lang,{ovenPizza:'home_oven_steel',mixer:'hand',kitchenTemp:20});
   await neapolitan(page,fr,'2026-12-12T12:30');
   const title=page.locator('[data-bake-title]').first();
   await expect(title).toHaveText(L('Classic Neapolitan','Napolitaine classique')); // round 68 (owner, item 08): the style names the bake
   const edit=page.locator('[data-plan-edit]').first();await edit.scrollIntoViewIfNeeded();await edit.tap();
   const editor=page.locator('[data-plan-editor]');
   for(let i=0;i<4;i++)await editor.getByRole('button',{name:'- 30 min'}).tap();
   await editor.getByRole('button',{name:L('Update recipe','Mettre à jour la recette'),exact:true}).tap();
   const note=page.locator('[data-plan-note]');
   await expect(note).toContainText(L('Start Dough Fri 8:30am (was 10:30am)','Pétrir la pâte ven. 8h30 (au lieu de 10h30)'));
   await expect(note.locator('[data-plan-change="fridge"]')).toContainText(L('fridge','frigo'));
   const more=note.locator('[data-plan-changes-more]');
   await expect(more).toHaveText(L(/^and \d more$/,/^et \d de plus$/));
   await more.tap();
   expect(await note.locator('[data-plan-change]').count()).toBeGreaterThan(3);
   await expect(title).toHaveText(L('Classic Neapolitan','Napolitaine classique')); // round 68 (owner, item 08)
   await noOverflow(page);
   // 6a: 25 minutes after the mix, nothing recorded: the question is on the Start Dough step, no card above the list.
   const s=await stored(page);
   await toSection(page,L(/^Preparation/,/^Préparation/));
   await reopenAt(page,s.startTime+25*60000,fr);
   const q=page.locator('[data-late-question]');
   await expect(q).toContainText(L('Have you started the dough?',/Avez-vous commencé la pâte.\?/));
   await expect(q.locator('[data-late-planned]')).toBeVisible();
   await expect(page.locator('.bh-start-status')).toHaveCount(0);
   await expect(page.locator('[data-step-done]:visible')).toHaveCount(0);
   await noOverflow(page);
   expect(errors).toEqual([]);
  });
 });
}

test.describe('round 47 (en-US, no scale)',()=>{
 test.use({timezoneId:'America/Chicago',locale:'en-US'});
 test('4: with Cups on, feeds, Use now and the shopping list carry cups beside the weight; no "Weigh"',async({page})=>{
  test.setTimeout(200000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{if(location.protocol!=='about:'&&!localStorage.getItem('bh_recipe_view_v1'))localStorage.setItem('bh_recipe_view_v1',JSON.stringify({pct:false,cups:true}));});
  await start(page,Date.parse('2026-12-09T18:30-06:00'),'en',{ovenBread:'dutch_oven',mixer:'hand',kitchenTemp:24});
  await page.getByRole('button',{name:'Bread & meals',exact:true}).tap();
  await page.getByRole('button',{name:/^Sourdough loaf/}).first().tap();
  await page.getByRole('button',{name:/^Quantity →$/}).tap();
  for(let i=0;i<6;i++){
   if(await page.getByLabel('Bake date and time',{exact:true}).count())break;
   const fridge=page.getByRole('button',{name:'In the fridge'});if(await fridge.count()&&await fridge.first().isVisible())await fridge.first().tap();
   const f=page.locator('[data-bh-forward]:visible').first();if(await f.count()&&!(await f.isDisabled()))await f.tap();await page.waitForTimeout(400);
  }
  await bakeTime(page,false,'2026-12-13T09:30');
  await page.getByRole('button',{name:'Generate my recipe',exact:true}).tap();await keep(page);
  await toSection(page,/^Shopping/);
  // Round 72 (6): Simple now plans in last time's Dutch oven, so the feeds' flour can read "¾ cup + 3 tbsp".
  {const row=page.locator('[data-shop-row]').filter({hasText:'Flour for the starter feeds'});await expect(row).toHaveCount(1);await expect(row).toContainText(/[\d.]+ (g|oz)/);await expect(row).toContainText(/about\s[\d¼½¾⅛⅜⅝⅞\s]+cups?/);} // round 114: a row: name, detail, amount
  await expect(page.locator('[data-shop-row]').filter({hasText:/^Salt/})).toContainText(/[\d¼½¾⅛⅜⅝⅞\s]+tsp\stable\ssalt/);
  await toSection(page,/^Preparation/);
  const feed=page.locator('section[data-guide-phase="preparation"][data-guide-title="Feed the starter"]').first();
  await openGuideStep(page,feed,/Feed the starter/);
  await expect(feed).toContainText(/1:2:2 · ≈ .+ starter, .+ flour, .+ water/);
  const mix=page.locator('section[data-guide-phase="preparation"][data-guide-title^="Mix flour and water"]').first();
  await openGuideStep(page,mix,/Mix flour and water/);
  // Round 115 (A2): the starter is the % the bulk is planned for (17.5 % at 24 °C, 3.2 oz here), small enough for spoons:
  // "About 6 tbsp + 1 tsp, stirred down".
  await expect(mix).toContainText(/[\d.]+\s?oz\s*Starter\s*About [^,]+\s(?:cups?|tbsp|tsp), stirred down/) /* round 114: the amount stands over the name */;
  await expect(mix).toContainText('Measure the ingredients above.');
  await expect(mix).not.toContainText('Weigh');
  // A countdown beyond 48 h reads in days.
  await expect(mix.locator('[data-not-yet]')).toContainText(/in\s\d\sdays(\s\d+\s?h)?$/); // Round 108: no-break spaces in the countdown.
  await noOverflow(page);
  expect(errors).toEqual([]);
 });
});
