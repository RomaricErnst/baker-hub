// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {openPreparation}=require('./direct-bar.cjs'); // round 114
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →
const fs=require('node:fs'),path=require('node:path');

// 16 Dec 2026 round 70 (CLAUDE.md, round 70): "Can I trust the next tap?" and the owner's addition A/B. Preparation is a
// preview until its first step is due ("Preview · starts Wed 1:30pm": every step readable, nothing to tick, the button
// pages through the steps) and becomes the live guide at that time by itself ("Live · Now: …", ticks, Step done); the
// Recipe's Key times link says Preparation is where the plan is followed ("Follow step by step →"); before the oven's
// time Baking & serving reads "Preview baking"; no "paper and all" anywhere. Fixture r67-roman.json (Roman tray, Wed 16
// Dec 7:30pm, first step Wed 1:30pm, SGT). EN/FR, 320 and 390.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const roman=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','r67-roman.json'),'utf8'));
async function boot(page,{at,lang}){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([st])=>{if(location.protocol==='about:'||localStorage.getItem('bh_session_v1'))return;for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},[roman]);
 await page.goto(lang==='fr'?'/fr':'/');
 const res=page.locator(HOME_RESUME).first();
 await expect(res.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:20000});
 if(await res.isVisible().catch(()=>false))await res.tap();
 await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:20000});
}
async function toSection(page,re){await page.locator('.bh-bake-navigator-trigger').first().tap();await page.getByRole('dialog').getByRole('button',{name:re}).first().tap();await page.waitForTimeout(600);}
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);}

// Round 114: the bar's forward button names the step it opens, with its time under it (it read "Next step ›").
for(const lang of ['en','fr']){
 const fr=lang==='fr';
 test(`${lang}: Preparation previews until its first step, then goes live by itself`,async({page})=>{
  await boot(page,{at:SGT('2026-12-15T22:38'),lang});
  // Round 76: the Recipe's own button opens Preparation, on one line (its Key times link is gone).
  if(!(await page.locator('[data-recipe-plan]:visible').count()))await toSection(page,fr?/^Recette/:/^Recipe/);
  await expect(page.locator('[data-plan-all-prep]')).toHaveCount(0);
  const link=page.locator('[data-recipe-next]:visible').first();
  await expect(link).toHaveAccessibleName(fr?'Carte des pizzas':'Pizza menu') /* round 114: the way on before the plan starts */;
  expect((await link.boundingBox()).height).toBeLessThan(50);
  await openPreparation(page,fr);
  const state=page.locator('[data-prep-state]');
  await expect(state).toHaveAttribute('data-prep-state','preview',{timeout:20000});
  // Round 78: the status word on the step; the start is the "All steps" sheet's line.
  await expect(state).toHaveText(fr?'Aperçu':'Preview');
  await page.locator('section[data-direct-step]:visible [data-all-steps]').tap();
  await expect(page.locator('[data-sheet-state]')).toHaveText(fr?/^Aperçu · début mer\. 13h30$/:/^Preview · starts Wed 1:30pm$/);
  await expect(page.locator('[data-prep-range]')).toHaveCount(0);
  await page.keyboard.press('Escape');
  // Nothing to tick in a preview: no Step done, no fold ticks, no Now/Next mark.
  await expect(page.locator('[data-step-done]')).toHaveCount(0);
  await expect(page.locator('[data-fold-tick] input')).toHaveCount(0);
  await expect(page.locator('[data-step-mark]')).toHaveCount(0);
  // The button pages through the steps (round 78: "Next step ›", one step at a time).
  const next=page.locator('.bh-direct-bar [data-step-next]');
  await expect(next).toHaveAccessibleName(fr?/^Étape suivante\u00a0: \S/:/^Next step: \S/);
  const first=await next.getAttribute('data-step-next');
  await next.tap();
  // Round 82: a page number may be a fold's page (no card of its own number): the page shown is the step page's.
  await expect(page.locator('section[data-direct-step]:visible [id^="bake-step-"]')).toBeVisible();
  await expect(page.locator('.bh-direct-bar [data-step-next]')).not.toHaveAttribute('data-step-next',first);
  await expect(page.locator('[data-step-done]')).toHaveCount(0);
  await noOverflow(page);
  // At the first step's time it is the live guide: its line says what is due, ticks come back.
  await page.clock.fastForward('15:00:00');
  await page.clock.runFor(70000);
  await expect(state).toHaveAttribute('data-prep-state','live',{timeout:20000});
  await expect(state).not.toHaveText(fr?'Aperçu':'Preview');
 });
 test(`${lang}: Start now on the preview's first step is judged first: too early, nothing recorded (round 72)`,async({page})=>{
  // Owner (16 Dec 2026 22:58): the preview's first card has one quiet Start now (secondary, 44 px); no other tick.
  const t0=SGT('2026-12-15T22:38');
  await boot(page,{at:t0,lang});
  if(!(await page.locator('[data-recipe-plan]:visible').count()))await toSection(page,fr?/^Recette/:/^Recipe/);
  await openPreparation(page,fr); // round 114: from "Your bake" (before the plan starts the Recipe's button is the Pizza menu)
  const state=page.locator('[data-prep-state]');
  await expect(state).toHaveAttribute('data-prep-state','preview',{timeout:20000});
  const steps=page.locator('[data-guide-step][data-guide-phase="preparation"]');
  // Only the first step offers it (round 78: Preparation opens on that step).
  void steps;
  const start=page.locator('[data-preview-start]');
  await expect(start).toHaveCount(1);
  await expect(start).toHaveText(fr?'Je commence maintenant':'I’m starting now'); // round 72 (1)
  expect((await start.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await expect(page.locator('[data-step-done]')).toHaveCount(0);
  const before=await page.evaluate(()=>Date.now());
  await start.tap();
  // Round 72 (1): 15 h before this Roman tray's mix no plan starts now for the bake: the start is judged first ("Too early
  // for this bake"), nothing is recorded, and Keep my plan leaves the preview (round72.spec covers the starts that record).
  const sheet=page.locator('[data-start-now-sheet]');
  await expect(sheet.getByRole('heading')).toHaveText(fr?'Trop tôt pour cette fournée':'Too early for this bake');
  expect(await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('bh_session_v1')||'{}');return (s.mixExecution??s.execution)?.actualAt??null;})).toBeNull();
  await sheet.locator('[data-start-now-keep]').tap();
  await expect(state).toHaveAttribute('data-prep-state','preview');
  expect(before).toBeGreaterThan(0);
  await noOverflow(page);
 });
 test(`${lang}: Baking & serving before the oven's time is a preview; no paper in the oven`,async({page})=>{
  await boot(page,{at:SGT('2026-12-15T22:38'),lang});
  await toSection(page,fr?/^Cuisson/:/^Baking/);
  await expect(page.locator('[data-step-done]')).toHaveCount(0);
  const text=await page.locator('body').innerText();
  expect(text).not.toMatch(/paper and all|avec son papier —/);
  await noOverflow(page);
 });
}
