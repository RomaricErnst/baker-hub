// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →
const {answerMixFromHome,answerMixInGuide}=require('./answer-mix.cjs'); // round 111: the mix question is answered once, as a baker would (on Home; in the guide where a bake saved before Home knew its mix)

// 6 Dec 2026 round 48 (CLAUDE.md, round 48): the fresh retest after round 47. Display and guidance only. EN/FR, en-US and
// en-GB where an item is about them. Run at 320 and 390.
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
 if(await resume.isVisible().catch(()=>false)){await answerMixFromHome(page);await resume.tap();await answerMixInGuide(page);}
 await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:15000});
 // Batch B (WebKit CI): give the guide's step a moment to show before going on through the bar; the instant check let
 // the phone's speed decide whether a second entry (the bar's sheet, the due page) followed Home's card.
 await page.locator('section[data-direct-step]:visible').first().waitFor({state:'visible',timeout:4000}).catch(()=>{});
 if(!(await page.locator('section[data-direct-step]:visible').count()))await toSection(page,fr?/^Préparation/:/^Preparation/);
 await page.evaluate(()=>window.scrollTo(0,0));
}
// Round 82: a page can hold several steps (one kitchen visit); the page is the section that carries its head.
const openStep=page=>page.locator('section[data-guide-phase="preparation"][data-direct-step]:visible:has([id^="bake-step-"])');
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);}


async function focaccia(page,fr,bake){
 await page.getByRole('button',{name:fr?'Pain & repas':'Bread & meals',exact:true}).tap();
 await page.getByRole('button',{name:/^Focaccia/}).first().tap();
 await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
 await fwdB(page).first().tap();await fwdB(page).tap();
 await bakeTime(page,fr,bake);
 await page.getByRole('button',{name:fr?'Générer ma recette':'Generate my recipe',exact:true}).tap();
 await keep(page);
}
for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 48 (${lang})`,()=>{
  test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB'});
  test('2, 4, 5, 9, 11: the list opens on the bar\'s step; Next names the one after; shop by a day; the tray',async({page})=>{
   test.setTimeout(240000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-09T19:00'),lang,{ovenBread:'standard_bread',mixer:'hand',kitchenTemp:18});
   await focaccia(page,fr,'2026-12-12T12:00');
   // 5: a day and a reason, never "Today: shopping" on a Wednesday.
   await expect(page.locator('[data-plan-cue-shop]')).toHaveAccessibleName(L(/^Shopping list · [^·]+ · Shop by Thu evening$/,/^Liste de courses · [^·]+ · d’ici jeudi soir$/)) // round 83: the errand row, coverage then cue; // round 76: the destination first // round 64: no "(first step: …)"; round 50 (6);
   await noOverflow(page);
   await toSection(page,L(/^Preparation/,/^Préparation/));
   const s=await stored(page);
   // Open the last step early, then come back the next morning: the old card is not restored; the bar's next step opens.
   await reopenAt(page,s.startTime+10*60000,fr);
   await expect(page.locator('.bh-bake-navigator-trigger').first()).toContainText(L('Now: ','Maintenant : '));
   // Round 78: the last step is opened from "All steps".
   await page.locator('section[data-direct-step]:visible [data-all-steps]').tap();
   await page.getByRole('dialog').locator('[data-sheet-row]').last().tap();
   await reopenAt(page,SGT('2026-12-12T08:00'),fr);
   await expect(openStep(page)).toHaveCount(1);
   const opened=await openStep(page).getAttribute('data-guide-title');
   expect(opened).toBe(L('Spread the dough in the tray','Étaler la pâte dans la plaque'));
   // Round 82: the proof after spreading is a wait, shown on the spread page (no page of its own), so the spread page is
   // Preparation's last page: its brown button is "Baking & serving →" (round 81), which starts nothing.
   const next=page.locator('.bh-direct-bar [data-step-next]');
   await expect(next).toHaveCount(0);
   await expect(page.locator('[data-direct-oven]:visible')).toHaveCount(1);
   // 11: the tray and its oil on the spread step. 4: "Not yet" on the quarter grid.
   await expect(openStep(page).locator('[data-tray-size]')).toContainText(L(/^Tray about \d+ × \d+ cm \(\d+ × \d+ in\) · oil it with about \d tbsp olive oil/,/^Plaque d’environ \d+ × \d+ cm/));
   // Round 81: the countdown sits on the step's time line, which carries the quarter-grid time.
   await expect(openStep(page).locator('[data-direct-when]:has([data-not-yet])')).toContainText(/:(00|15|30|45)|h(00|15|30|45)/);
   // Round 61 (5): the open card is the next step: within the hour, not yet due, the button stays the way on (a "Go to"
   // the open card did nothing); once due it is that card's own "Step done".
   await reopenAt(page,SGT('2026-12-12T08:45'),fr);
   await expect(openStep(page)).toHaveAttribute('data-guide-title',opened);
   // Round 82: still Preparation's last page (the proof is shown on it).
   await expect(next).toHaveCount(0);
   await expect(page.locator('[data-direct-oven]:visible')).toHaveCount(1);
   await reopenAt(page,SGT('2026-12-12T09:16'),fr);
   await expect(openStep(page)).toHaveAttribute('data-guide-title',opened);
   // Round 78: due, the step says Now; its own Step done ticks it (the bar only moves between steps).
   await expect(openStep(page).locator('[data-prep-status]')).toHaveText(L('Now','Maintenant'));
   await expect(page.locator('[data-step-done]:visible')).toBeVisible();
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r48-prep-${lang}.png`)});
   expect(errors).toEqual([]);
  });
  test('8: the sheet names sleep and work; each clashing step has its day and reason',async({page})=>{
   test.setTimeout(200000);
   await page.clock.install({time:new Date(SGT('2026-12-07T08:00'))});
   await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
   await page.addInitScript(p=>{if(location.protocol==='about:')return;if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);},
    JSON.stringify({version:1,weekdayAsked:true,blockers:{sleep:{enabled:true,from:'23:00',to:'07:00'},work:{enabled:true,from:'09:00',to:'18:00'}}}));
   await page.goto(fr?'/fr':'/');
   await page.getByRole('button',{name:'Pizza',exact:true}).tap();
   await page.getByRole('button',{name:fr?'Napolitaine classique':'Classic Neapolitan',exact:true}).tap();
   await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
   await fwdB(page).first().tap();await fwdB(page).tap();
   await bakeTime(page,fr,'2026-12-09T12:30');
   await page.getByRole('button',{name:fr?'Générer ma recette':'Generate my recipe',exact:true}).tap();
   const sheet=page.locator('[data-simple-decision]').first();
   await expect(sheet).toBeVisible({timeout:30000});
   await expect(sheet.locator('[data-option-busy]').first()).toHaveText(L(/clear of work and sleep$/,/hors travail et nuit$/)); // round 69 (03): what the option clears, after its move
   await sheet.locator('[data-clash-steps] summary').tap();
   await expect(sheet.locator('[data-clash-steps] li').first()).toContainText(L(/Wed .*\(at work\)$/,/mer\. .*\(au travail\)$/));
   await expect(sheet.locator('[data-suggest-diff]').first()).toContainText(L(/^Move .* later/,/^Décaler de /)); // round 69 (03)
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r48-sheet-${lang}.png`)});
  });
 });
}
for(const [region,tz] of [['en-US','America/Los_Angeles'],['en-GB','Europe/London']]){
 test.describe(`round 48 (${region})`,()=>{
  test.use({timezoneId:tz,locale:region});
  test('4: the reader\'s dates and oven temperatures',async({page})=>{
   test.setTimeout(200000);
   await start(page,Date.parse('2026-12-06T10:00:00-08:00'),'en',{ovenPizza:'home_oven_standard',mixer:'hand',kitchenTemp:22});
   await neapolitan(page,false,'2026-12-13T18:30');
   await expect(page.locator('body')).toContainText(region==='en-US'?'Sun Dec 13':'Sun 13 Dec');
   await toSection(page,/^Baking/);
   const go=page.locator('[data-guide-next]:visible');if(await go.count())await go.first().tap();
   const body=page.locator('body');
   if(region==='en-US')await expect(body).toContainText('480–525 °F / 250–275 °C');
   else await expect(body).toContainText('250–275 °C / 480–525 °F');
   await noOverflow(page);
  });
 });
}
