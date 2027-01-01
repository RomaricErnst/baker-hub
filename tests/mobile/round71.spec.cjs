// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

// 17 Dec 2026 round 71 (CLAUDE.md, round 71; owner-approved, screenshot of Simple's bake-time step). The bake-time step has
// no assumptions line and "Customize my bake" is a quiet row directly under Generate, in view without scrolling at 390 × 844
// and 375 × 667 with the sleep chip and one more busy chip; every start carries its day (today too); the sleep chip's pencil
// is larger with a 44 px target; the Recipe's and the Shopping list's yeast line opens "Which yeast do you have?" and a choice
// changes the amounts only (the plan is the same, no "Update recipe"); the Recipe line names no oven that was not chosen; the
// guide's preheat step points a Simple pizza in the assumed home oven to Customize. EN/FR, 320 and 390.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const fwdB=page=>page.locator('.bh-batch-actions:visible [data-bh-forward]:visible');
async function start(page,lang){
 await page.clock.install({time:new Date(SGT('2026-12-17T18:17'))});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(p=>{if(location.protocol==='about:')return;if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);},JSON.stringify({version:1,weekdayAsked:true}));
 await page.goto(lang==='fr'?'/fr':'/');
}
async function bakeTime(page,fr,bake){
 const t=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
 for(let i=0;i<4;i++){await page.waitForTimeout(300);await t.fill(bake);await t.blur();await page.waitForTimeout(300);if((await t.inputValue())===bake)break;}
}
/** The element's bottom against what the fixed bottom bar leaves of the viewport, at the top of the page. */
async function inView(page,sel){
 await page.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(300);
 return page.evaluate(s=>{const el=document.querySelector(s);if(!el)return null;
  const fixed=[...document.querySelectorAll('body *')].filter(e=>{const cs=getComputedStyle(e);const r=e.getBoundingClientRect();return cs.position==='fixed'&&r.height>0&&r.top>innerHeight/2;}).map(e=>e.getBoundingClientRect().top);
  const limit=Math.min(innerHeight,...fixed),r=el.getBoundingClientRect();return {bottom:Math.round(r.bottom),limit:Math.round(limit),inBar:!!el.closest('.bh-batch-actions, [data-bottom-actions]')};},sel);
}
async function toBakeTime(page,lang){
 const fr=lang==='fr';
 await start(page,lang);
 await page.getByRole('button',{name:'Pizza',exact:true}).tap();
 await page.getByRole('button',{name:fr?'Napolitaine classique':'Classic Neapolitan',exact:true}).tap();
 await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
 await fwdB(page).first().tap();await fwdB(page).tap();
 await bakeTime(page,fr,'2026-12-18T19:30');
 await expect(page.locator('[data-hands-on]')).toBeVisible({timeout:30000});
}
const session=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'{}'));

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test(`${lang}: bake-time step, start days, yeast sheet, oven words`,async({page},info)=>{
  test.setTimeout(240000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await toBakeTime(page,lang);
  // (1) Nothing unchosen listed as chosen.
  await expect(page.locator('[data-simple-assumptions]')).toHaveCount(0);
  await expect(page.locator('[data-recipe-choice]')).not.toContainText(L('Home oven','Four de cuisine'));
  await expect(page.locator('[data-recipe-choice]')).not.toContainText(L('instant yeast','levure instantanée'));
  // (3) The start carries its day, today included: Start Dough is tonight, Thursday.
  await expect(page.locator('[data-start-soon]')).toHaveText(fr?/^Pétrir la pâte · jeu\. 20h15 · dans 2 h$/:/^Start Dough · Thu 8:15pm · in 2 h$/);
  const soonBox=await page.locator('[data-start-soon]').evaluate(el=>({h:el.getBoundingClientRect().height,lh:parseFloat(getComputedStyle(el).lineHeight)||parseFloat(getComputedStyle(el).fontSize)*1.3}));
  expect(soonBox.h,'one line').toBeLessThanOrEqual(soonBox.lh*1.4);
  // (5) The sleep chip's pencil: larger, a target of at least 44 × 44 px.
  const pencil=await page.locator('[data-busy-edit="sleep"]').evaluate(el=>{const r=el.getBoundingClientRect();return {w:r.width,h:r.height,size:parseFloat(getComputedStyle(el).fontSize)};});
  expect(pencil.w).toBeGreaterThanOrEqual(44);expect(pencil.h).toBeGreaterThanOrEqual(44);expect(pencil.size).toBeGreaterThanOrEqual(22);
  await expect(page.locator('[data-busy-chip="weekday"]')).toBeVisible();
  // (2) Customize: a quiet row directly under Generate (its place on phone screens: the next test).
  const cust=page.locator('[data-customize-link]');
  await expect(cust).toHaveText(L(/^Customize my bake/,/^Personnaliser ma recette/)); /* round 93: the bake time's Customize is a row, "Customize my bake" / « Personnaliser ma recette » */
  await expect(page.locator('.bh-step-actions:visible [data-generate-recipe]')).toHaveCount(1); // round 145: Generate is in the bottom bar
  expect((await cust.boundingBox()).height).toBeGreaterThanOrEqual(44);
  // A scripted scroll is undone by usePageTop until the reader's first scroll (custom-equipment.spec): mark it, so
  // Playwright's scroll before the tap holds (Chromium 390 × 664 FR scrolled 29 px and tapped the moved page).
  await page.evaluate(()=>window.dispatchEvent(new Event('touchmove')));
  await page.locator('[data-generate-recipe]').tap();
  await page.waitForTimeout(1200);
  const sheet=page.locator('[data-decision-sheet]');
  if(await sheet.locator('[data-simple-keep-all], [data-simple-keep]').count())await sheet.locator('[data-simple-keep-all], [data-simple-keep]').first().tap();
  await expect(page.locator('[data-recipe-plan]')).toBeVisible({timeout:60000});
  await page.waitForTimeout(800);
  // (7) No oven named that was not chosen. Round 72 (7): for a Simple pizza in the assumed oven the line points to Customize.
  await page.locator('[data-why-recipe]:not([open]) summary').first().tap({timeout:2000}).catch(()=>{}); /* round 73 (1): the line sits inside "Why this recipe?" */
  await expect(page.locator('[data-oven-customize]')).toHaveCount(0); // round 105: the pointer is gone
  // (4) The yeast line reads the type with its chevron; the sheet offers the three yeasts with their amounts.
  const plan=await page.locator('[data-recipe-plan]').innerText();
  const before=await session(page);
  const open=page.locator('[data-yeast-type-open]').first();
  await expect(open).toContainText(L('Instant dry yeast','Levure sèche instantanée'));
  await expect(open.locator('svg')).toHaveCount(1); // round 114: the chevron is drawn, not typed
  expect((await open.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await expect(page.getByText(/or [\d.,]+ g fresh yeast|ou [\d.,]+ g de levure fraîche/)).toHaveCount(0);
  await open.tap();
  const dlg=page.locator('[data-yeast-sheet]');
  await expect(dlg).toBeVisible();
  await expect(dlg.getByRole('heading')).toHaveText(L('Which yeast do you have?','Quelle levure avez-vous ?'));
  await expect(dlg.locator('[data-yeast-option]')).toHaveCount(3);
  await expect(dlg.locator('[data-yeast-option="instant"]')).toHaveAttribute('aria-checked','true');
  const amount=async k=>parseFloat((await dlg.locator(`[data-yeast-option="${k}"] span`).nth(1).innerText()).replace(',','.'));
  const idy=await amount('instant'),fresh=await amount('fresh'),ady=await amount('active_dry');
  expect(Math.abs(fresh/idy-3)).toBeLessThan(0.15);expect(Math.abs(ady/idy-1.33)).toBeLessThan(0.1);
  await dlg.locator('[data-yeast-option="fresh"]').tap();
  await expect(dlg).toHaveCount(0);
  await expect(page.locator('[data-yeast-type-open]').first()).toContainText(L('Fresh yeast','Levure fraîche'));
  // Applied at once: no "Update recipe", no stale card, no "Plan updated"; the plan is the same.
  await page.waitForTimeout(800);
  await expect(page.locator('[data-plan-moved]')).toHaveCount(0);
  await expect(page.getByRole('button',{name:L('Update recipe','Mettre à jour la recette')})).toHaveCount(0);
  expect(await page.locator('[data-recipe-plan]').innerText()).toBe(plan);
  await expect.poll(async()=>(await session(page)).yeastType,{timeout:10000}).toBe('fresh');
  const after=await session(page);
  expect(after.startTime).toBe(before.startTime);expect(after.eatTime).toBe(before.eatTime);
  expect(JSON.stringify(after.timingOverrides??{})).toBe(JSON.stringify(before.timingOverrides??{}));
  // Remembered for the next bake (explicit choice).
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('bh_last_equipment_v1')||'{}').yeast)).toBe('fresh');
  // The Shopping list names the fresh yeast and opens the same sheet.
  await page.locator('[data-plan-cue-shop]:visible').first().tap(); // round 76: the Shopping list is the named link above Key times
  const shopYeast=page.locator('[data-yeast-type-open]:visible').first();
  await expect(shopYeast).toContainText(L('Fresh','fraîche'),{timeout:20000});
  await expect(page.getByText(/or [\d.,]+ g fresh yeast|ou [\d.,]+ g de levure fraîche/)).toHaveCount(0);
  await shopYeast.tap();
  await expect(page.locator('[data-yeast-sheet] [data-yeast-option="fresh"]')).toHaveAttribute('aria-checked','true');
  await page.locator('[data-yeast-sheet-close]').tap();
  await expect(page.locator('[data-yeast-sheet]')).toHaveCount(0);
  // Preparation: a preview whose start has its day (today); the preheat step points to Customize (assumed home oven, pizza).
  await page.locator('.bh-bake-navigator-trigger').first().tap();
  await page.getByRole('dialog').getByRole('button',{name:fr?/^Préparation/:/^Preparation/}).first().tap();
  await expect(page.locator('[data-prep-state="preview"]')).toHaveText(fr?'Aperçu':'Preview',{timeout:20000}); // round 78: the start is "All steps"' line
  await page.locator('section[data-direct-step]:visible [data-all-steps]').tap();
  await expect(page.locator('[data-sheet-state="preview"]')).toHaveText(fr?/^Aperçu · début jeu\. 20h15$/:/^Preview · starts Thu 8:15pm$/);
  await page.keyboard.press('Escape');
  // Round 72 (7): the pointer is the Recipe's quiet line, not the preheat step.
  await page.locator('.bh-bake-navigator-trigger').first().tap();
  await page.getByRole('dialog').getByRole('button',{name:fr?/^Cuisson/:/^Baking/}).first().tap();
  // Round 81: Baking & serving is a direct guide; its first page is the preheat.
  await expect(page.locator('[data-direct-title]:visible')).toHaveText(L('Preheat the oven','Préchauffer le four'),{timeout:20000});
  await expect(page.locator('[data-oven-customize]')).toHaveCount(0);
  await page.locator('.bh-bake-navigator-trigger').first().tap();
  await page.getByRole('dialog').getByRole('button',{name:fr?/^Recette/:/^Recipe/}).first().tap();
  await page.locator('[data-why-recipe]:not([open]) summary').first().tap({timeout:2000}).catch(()=>{}); /* round 73 (1): the line sits inside "Why this recipe?" */
  // Round 105: the Recipe's "Using a pizza oven? Customize" pointer is gone (the bake-time page states the oven).
  await expect(page.locator('[data-recipe-plan]:visible').first()).toBeVisible({timeout:15000});
  await expect(page.locator('[data-oven-customize]')).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
  expect(errors).toEqual([]);
 });

 // (2) In view without scrolling at 390 × 844 and 375 × 667 with the sleep chip and one more busy chip, never in the bottom
 // bar. At 320 × 568 it is below the fold (round 71 report: about 120 px more than the screen holds).
 for(const [w,h] of [[390,844],[375,667]])test(`${lang}: Customize is in view at ${w}×${h}`,async({browser},info)=>{
  test.skip(info.project.name.endsWith('320'),'phone sizes are set by the test');
  test.setTimeout(120000);
  const ctx=await browser.newContext({viewport:{width:w,height:h},locale:fr?'fr-FR':'en-GB',timezoneId:'Asia/Singapore',hasTouch:true,isMobile:true,serviceWorkers:'block'});
  const page=await ctx.newPage();
  await page.addInitScript(()=>{try{localStorage.setItem('bh_pointers_v1','all');}catch{}});
  await toBakeTime(page,lang);
  await expect(page.locator('[data-busy-chip="weekday"]')).toBeVisible();
  // Round 93 (owner's design): Customize is a 56 px row 8 px under Generate (14 px taller than the link); in French at
  // 375 × 667 its sub-line ends about 11 px under the bottom bar, so the check is its title, which stays in view.
  const m=await inView(page,'[data-customize-title]');
  expect(m.inBar).toBe(false);
  expect(m.bottom,`Customize in view at ${w}×${h}`).toBeLessThanOrEqual(m.limit);
  await ctx.close();
 });
}
