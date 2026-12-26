// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →
const {answerMixFromHome,answerMixInGuide}=require('./answer-mix.cjs'); // round 111: the mix question is answered once, as a baker would (on Home; in the guide where a bake saved before Home knew its mix)

// 7 Dec 2026 round 50 (CLAUDE.md, round 50): the third fresh retest (Toulouse, Chicago, Melbourne). EN/FR, en-US for
// the Chicago case. Run at 320 and 390.
// Round 114: the step's one "Step done" is in the bottom bar (or at the step's end while it is ahead), so it is looked for on the page.
test.use({serviceWorkers:'block'});
const SGT=s=>Date.parse(s+'+08:00');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
async function start(page,at,lang,prof,last){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([p,l])=>{if(location.protocol==='about:')return;if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);if(l&&!localStorage.getItem('bh_last_equipment_v1'))localStorage.setItem('bh_last_equipment_v1',l);},
  [JSON.stringify(prof),JSON.stringify(last??null)]);
 await page.goto(lang==='fr'?'/fr':'/');
}
const fwdB=page=>page.locator('.bh-batch-actions:visible [data-bh-forward]:visible');
async function bakeTime(page,fr,bake){
 const t=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
 for(let i=0;i<4;i++){await page.waitForTimeout(300);await t.fill(bake);await t.blur();await page.waitForTimeout(300);if((await t.inputValue())===bake)break;}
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
 if(await resume.isVisible().catch(()=>false)){await answerMixFromHome(page);await resume.tap();await answerMixInGuide(page);}
 await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:15000});
 // Batch B (WebKit CI): give the guide's step a moment to show before going on through the bar; the instant check let
 // the phone's speed decide whether a second entry (the bar's sheet, the due page) followed Home's card.
 await page.locator('section[data-direct-step]:visible').first().waitFor({state:'visible',timeout:4000}).catch(()=>{});
 if(!(await page.locator('section[data-direct-step]:visible').count()))await toSection(page,fr?/^Préparation/:/^Preparation/);
}
// Round 82: a page can hold several steps (one kitchen visit); the page is the section that carries its head.
const openStep=page=>page.locator('section[data-guide-phase="preparation"][data-direct-step]:visible:has([id^="bake-step-"])');
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);}
const workBlocks=async page=>((await stored(page))?.blocks??[]).filter(b=>b.label.startsWith('Work · ')).length;

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 50 (${lang})`,()=>{
  test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB'});
  test('1: the weekday chip, tapped like a baker, reaches My choices and the plan (fresh and returning profile)',async({page})=>{
   test.setTimeout(240000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-01T11:00'),lang,{version:1});
   await page.getByRole('button',{name:'Pizza',exact:true}).tap();
   await page.getByRole('button',{name:L('Classic Neapolitan','Napolitaine classique'),exact:true}).tap();
   await page.getByRole('button',{name:L(/^Quantity →$/,/^Quantité →$/)}).tap();
   await fwdB(page).first().tap();await fwdB(page).tap();
   await bakeTime(page,fr,'2026-12-03T13:00');
   // The pencil first (Chicago edited the sleep hours), then the chip.
   await page.locator('[data-busy-edit="sleep"]').tap();
   await page.getByLabel(L('Asleep from','Je me couche à')).fill('22:00');
   await page.getByLabel(L('Awake at','Je me lève à')).fill('06:00');
   const chip=page.locator('[data-busy-chip="weekday"]');
   await chip.tap();
   await expect(chip).toHaveAttribute('aria-pressed','true');
   await expect.poll(()=>workBlocks(page)).toBeGreaterThan(0);
   await page.getByRole('button',{name:L('Generate my recipe','Générer ma recette'),exact:true}).tap();
   await keep(page);
   expect(await workBlocks(page)).toBeGreaterThan(0);
   // My choices lists both busy times.
   await page.locator('.bh-bake-navigator-trigger').first().tap();
   await page.getByRole('dialog').getByRole('button',{name:L(/^My choices/,/^Mes choix/)}).first().tap(); // round 76
   await expect(page.locator('body')).toContainText(L('Weekday daytimes','Journées en semaine'));
   // The plan never says "no steps in your busy times" while a row sits in one.
   const busyRows=await page.locator('[data-plan-busy]').count();
   if(busyRows)await expect(page.locator('[data-recipe-plan]').first()).not.toContainText(L('No steps in your busy times','Aucune étape pendant vos indisponibilités'));
   // A returning baker whose profile already has the weekday daytimes: the chip is ticked and the bake has them.
   await page.evaluate(()=>{localStorage.removeItem('bh_session_v1');});
   await page.goto(fr?'/fr':'/');
   await page.getByRole('button',{name:'Pizza',exact:true}).tap();
   await page.getByRole('button',{name:L('Classic Neapolitan','Napolitaine classique'),exact:true}).tap();
   await page.getByRole('button',{name:L(/^Quantity →$/,/^Quantité →$/)}).tap();
   await fwdB(page).first().tap();await fwdB(page).tap();
   await bakeTime(page,fr,'2026-12-03T13:00');
   await expect(page.locator('[data-busy-chip="weekday"]')).toHaveAttribute('aria-pressed','true');
   await expect.poll(()=>workBlocks(page)).toBeGreaterThan(0);
   await noOverflow(page);
   expect(errors).toEqual([]);
  });

  test('3, 4, 5: the button follows the clock ("Then" on the due card), an early tick asks once, Now carries its day',async({page})=>{
   test.setTimeout(240000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-09T19:00'),lang,{version:1,weekdayAsked:true},{ovenBread:'standard_bread',mixer:'hand',kitchenTemp:18});
   await page.getByRole('button',{name:L('Bread & meals','Pain & repas'),exact:true}).tap();
   await page.getByRole('button',{name:/^Focaccia/}).first().tap();
   await page.getByRole('button',{name:L(/^Quantity →$/,/^Quantité →$/)}).tap();
   await fwdB(page).first().tap();await fwdB(page).tap();
   await bakeTime(page,fr,'2026-12-12T12:00');
   await page.getByRole('button',{name:L('Generate my recipe','Générer ma recette'),exact:true}).tap();
   await keep(page);
   // 6: the shopping line in words, the first step in brackets.
   await expect(page.locator('[data-plan-cue-shop]')).toHaveAccessibleName(L(/^Shopping list · [^·]+ · Shop by Thu evening$/,/^Liste de courses · [^·]+ · d’ici jeudi soir$/)); // round 83: the errand row, coverage then cue // round 76 // round 64: no "(first step: …)"
   const s=await stored(page);
   // At the mix's time its card is open and due: the button says what comes after it.
   await reopenAt(page,s.startTime+5*60000,fr);
   await expect(openStep(page)).toHaveCount(1);
   // Round 78: the due step is the page, Now, with its own Step done; the bar's "Next step ›" reads the step after it.
   const next=page.locator('.bh-direct-bar [data-step-next]');
   await expect(openStep(page).locator('[data-prep-status]')).toHaveText(L('Now','Maintenant'));
   await expect(page.locator('[data-step-done]:visible')).toBeVisible();
   await expect(next).toBeHidden(); // round 114: a due step has its one "Step done" there; the next one is in "All steps"
   // A wait with nothing due for hours: no card open, the rail's Now in view, with its day when the next step is tomorrow.
   // (the fridge step at 10:45pm stays Now for 2 h, then Spread, Sat 9:15am, is next and nothing is due)
   await reopenAt(page,s.startTime+5*3600000,fr);
   // Round 78: the page is the next step to do (no word: not yet due); its green line names the one after, with its day.
   await expect(openStep(page)).toHaveCount(1);
   await expect(openStep(page).locator('[data-prep-status]')).toHaveText('');
   // Round 82: the spread page shows the proof after it (a wait, no page of its own): the green line sits under the
   // page's last part, and the page is Preparation's last (its brown button is "Baking & serving →", round 81).
   await expect(page.locator('[data-direct-oven] .bh-step-cta-line')).toBeVisible(); // round 114: named on the bar's button, no green line
   await expect(page.locator('[data-direct-oven]:visible')).toHaveCount(1);
   // 4: a later step ticked more than 30 minutes early asks first; Cancel leaves it unticked, Tick ticks.
   // (the bar's step during the wait is still ahead: open the last action early)
   // Round 78: the last action opened from "All steps".
   // Round 82: a wait shown on a page (the proof) has no control: the last action that is not a wait.
   const lastTitle=await page.locator('section[data-guide-phase="preparation"][data-guide-action="true"]:not([data-guide-wait="true"])').last().getAttribute('data-guide-title');
   const last=page.locator(`section[data-guide-title="${lastTitle}"]`);
   // Round 114: an action is ticked early within three hours of its time (never a step far ahead).
   const lastAt=await page.evaluate(t=>{for(const k of Object.keys(localStorage))if(k.endsWith(':plan')){const s=JSON.parse(localStorage.getItem(k)).steps.find(x=>x.title===t);if(s)return s.at;}return null;},lastTitle);
   if(lastAt)await reopenAt(page,lastAt-2*3600000,fr);
   if(!(await last.isVisible())){await page.locator('section[data-direct-step]:visible [data-all-steps]').tap();await page.getByRole('dialog').locator('[data-sheet-row]').filter({hasText:lastTitle}).first().tap();}
   const done=page.locator('[data-step-done]:visible input');
   await done.tap();
   const ask=last.locator('[data-early-tick]');
   await expect(ask).toContainText(L(/^Not yet \(.+\)\. Tick anyway\?/,/^Pas encore \(.+\)\. Cocher quand même \?/));
   await ask.locator('[data-early-tick-no]').tap();
   await expect(ask).toHaveCount(0);
   await expect(last).not.toHaveAttribute('data-guide-done','true');
   await page.locator('[data-step-done]:visible input').tap();
   await last.locator('[data-early-tick-yes]').tap();
   await expect(last).toHaveAttribute('data-guide-done','true');
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r50-then-${lang}.png`)});
   expect(errors).toEqual([]);
  });
 });
}

test.describe('round 50 (en-US, Chicago)',()=>{
 test.use({timezoneId:'America/Chicago',locale:'en-US'});
 test('2: a fridge starter, 19 °C, sleep 10pm–6am and work 9–6: the 5:00pm bake is offered 7:30pm the same day',async({page})=>{
  test.setTimeout(300000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await start(page,Date.parse('2026-12-07T19:00-06:00'),'en',{version:1,weekdayAsked:true,blockers:{sleep:{enabled:true,from:'22:00',to:'06:00'},work:{enabled:true,from:'09:00',to:'18:00'}}},{kitchenTemp:19});
  await page.getByRole('button',{name:'Bread & meals',exact:true}).tap();
  await page.getByRole('button',{name:/^Sourdough loaf/}).first().tap();
  await page.getByRole('button',{name:/^Quantity →$/}).tap();
  for(let i=0;i<8;i++){
   if(await page.getByLabel('Bake date and time',{exact:true}).count())break;
   const fridge=page.getByRole('button',{name:'In the fridge'});if(await fridge.count()&&await fridge.first().isVisible())await fridge.first().tap();
   const f=page.locator('[data-bh-forward]:visible').first();if(await f.count()&&!(await f.isDisabled()))await f.tap();await page.waitForTimeout(400);
  }
  await bakeTime(page,false,'2026-12-16T17:00');
  await page.getByRole('button',{name:'Generate my recipe',exact:true}).tap();
  const sheet=page.locator('[data-decision-sheet]');
  await expect(sheet).toBeVisible({timeout:60000});
  await expect(page.locator('[data-searching-bakes]')).toHaveCount(0,{timeout:90000});
  const offer=sheet.locator('[data-simple-accept]');
  await expect(offer).toContainText(/^Wed [^·]+ · 7:(15|30)pm/); // round 68 (03): the day and time lead; round 69 (03): the full date
  await expect(offer.locator('[data-option-busy]')).toHaveText(/clear of work and sleep$/); // round 69 (03)
  await expect(sheet.locator('[data-simple-keep-all], [data-simple-keep]').first()).toContainText('Wed Dec 16 · 5:00pm'); // round 68 (03)
  await page.screenshot({path:test.info().outputPath('r50-chicago-sheet.png')});
  await offer.tap();
  await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
  await expect(page.locator('[data-plan-busy]')).toHaveCount(0);
  expect(errors).toEqual([]);
 });
});
