// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →
const fs=require('node:fs'),path=require('node:path');

// 15 Dec 2026 round 65 (CLAUDE.md, round 65): Dana's sourdough loaf (the tester's own saved bake, Denver): Key times keep
// the mix after its time (R01), the last step before her night is a key time (review 05), the answer box says when the
// loaf can be sliced (style pilot); before bake day Preparation's brown button names the next step (T1), never
// "Baking & serving →". EN/FR; 320 and 390 (projects).
test.use({serviceWorkers:'block',timezoneId:'America/Denver'});
const plan=page=>page.locator('[data-recipe-plan]:visible');
const fixture=name=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',name),'utf8'));
async function openStore(page,store,at,lang){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(st=>{if(location.protocol==='about:'||localStorage.getItem('bh_session_v1'))return;for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},store);
 await page.goto(lang==='fr'?'/fr':'/');
 const res=page.locator(HOME_RESUME).first();
 await expect(res.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:20000});
 if(await res.isVisible().catch(()=>false))await res.tap();
 await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:20000});
}
async function toSection(page,re){
 await page.locator('.bh-bake-navigator-trigger').first().tap();
 await page.getByRole('dialog').getByRole('button',{name:re}).first().tap();
 await page.waitForTimeout(500);
}
// Round 114: the bar's forward button names the step it opens, with its time under it (it read "Next step ›").
for(const lang of ['en','fr']){
 const fr=lang==='fr';
 test(`${lang}: Key times keep the mix after its time; bedtime row; answer box`,async({page})=>{
  await openStore(page,fixture('r65-dana-loaf.json'),'2026-12-25T23:30:00-07:00',lang);
  if(!(await plan(page).count()))await toSection(page,fr?/^Recette/:/^Recipe/);
  await expect(plan(page)).toBeVisible({timeout:30000});
  const keys=await plan(page).locator('[data-key-time]').evaluateAll(els=>els.map(e=>e.getAttribute('data-key-time')));
  expect(keys).toContain('mix');
  // Round 70 (5): a levain's autolyse row says when the starter goes in.
  await expect(plan(page).locator('[data-key-time="mix"]')).toContainText(fr?/Farine \+ eau · levain à \d+h\d\d/:/Flour \+ water · \d+:\d\d(am|pm) starter/);
  await expect(plan(page).locator('[data-plan-answer] [data-fit-level]')).toHaveText(fr?/^Tranches (tièdes )?vers/:/^(Warm slices from|Slice) ~/); // round 76: the Bake row's sub-line; round 112 (A2): warm slices from 1 h

  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
 });
 test(`${lang}: Key times, one row per hands-on step on one line; folds open in place; water total`,async({page})=>{
  await openStore(page,fixture('r65-dana-loaf.json'),'2026-12-23T20:00:00-07:00',lang);
  if(!(await plan(page).count()))await toSection(page,fr?/^Recette/:/^Recipe/);
  await expect(plan(page)).toBeVisible({timeout:30000});
  // Owner (15 Dec): one row per hands-on thing, each on one line; the folds are one row with their span that opens in place.
  for(const name of await plan(page).locator('li[data-key-time] [data-key-name], li[data-key-time] [data-key-folds]').all()){
   const h=await name.evaluate(e=>{const r=document.createRange();r.selectNodeContents(e.querySelector('[data-fit-level]')??e);return new Set([...r.getClientRects()].filter(x=>x.width>0).map(x=>Math.round(x.top/8))).size;});
   expect(h,await name.innerText()).toBeLessThanOrEqual(1);
  }
  const folds=plan(page).locator('[data-key-folds]');
  await expect(folds).toHaveText(fr?/^4 rabats/:/^4 folds/);
  await expect(plan(page).locator('li[data-key-time="folds"] [data-plan-time]')).toHaveText(/–/);
  await folds.tap();
  await expect(plan(page).locator('[data-key-workload-list] li')).toHaveCount(4);
  await expect(folds).toHaveAttribute('aria-expanded','true');
  // The day only where it changes: the bedtime fridge row reads its clock alone under the Friday rows.
  await expect(plan(page).locator('li[data-key-time="cold-in"] [data-plan-time], li[data-key-time="cold-in-2"] [data-plan-time]').first()).toHaveText(fr?/^23h00$/:/^11:00pm$/);
  // Water: one total, then its steps; no fold-out repeating the amounts.
  await expect(page.locator('[data-water-total]:visible').first()).toHaveText(fr?/^(\d+\s?g à|À) \d+\s?°C$/:/^(\d+ g at|At) \d+°C$/) /* Custom's Water 1 row gives the temperature alone */;
  await expect(page.locator('[data-water-help]:visible')).toHaveCount(0);
 });
 test(`${lang}: before bake day, Preparation's button names the next step`,async({page})=>{
  await openStore(page,fixture('r65-dana-loaf.json'),'2026-12-23T20:00:00-07:00',lang);
  // Batch B (WebKit CI): give the guide's step a moment to show before going on through the bar; the instant check let
  // the phone's speed decide whether a second entry (the bar's sheet, the due page) followed Home's card.
  await page.locator('section[data-direct-step]:visible').first().waitFor({state:'visible',timeout:4000}).catch(()=>{});
  if(!(await page.locator('section[data-direct-step]:visible').count()))await toSection(page,fr?/^Préparation/:/^Preparation/);
  // Round 78: a preview pages through the steps with the bar's "Next step ›"; the start is the "All steps" sheet's line.
  const btn=page.locator('.bh-direct-bar [data-step-next]');
  await expect(btn).toBeVisible({timeout:20000});
  await expect(btn).toHaveAccessibleName(fr?/^Étape suivante\u00a0: \S/:/^Next step: \S/);
  await expect(page.locator('[data-prep-state="preview"]')).toHaveText(fr?'Aperçu':'Preview');
  await page.locator('section[data-direct-step]:visible [data-all-steps]').tap();
  await expect(page.locator('[data-sheet-state="preview"]')).toHaveText(fr?/^Aperçu · début /:/^Preview · starts /);
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-direct-oven]:visible')).toHaveCount(0);
 });
}
