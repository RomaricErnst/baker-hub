// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

// 8 Dec 2026 round 55 (CLAUDE.md, round 55): the fifth fresh retest (Bangkok, Montréal, Sydney) and the owner's decisions
// on the flour page and the Custom navigation. EN/FR, at 320 and 390.
test.use({serviceWorkers:'block'});
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
async function start(page,at,lang,prof,last,scale){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([p,l,s])=>{if(location.protocol==='about:')return;if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);if(l&&!localStorage.getItem('bh_last_equipment_v1'))localStorage.setItem('bh_last_equipment_v1',l);
  if(s){const add=()=>{const st=document.createElement('style');st.textContent=`html{-webkit-text-size-adjust:${s}% !important;text-size-adjust:${s}% !important}`;document.documentElement.appendChild(st);};if(document.documentElement)add();else document.addEventListener('DOMContentLoaded',add);}},
  [JSON.stringify(prof),JSON.stringify(last??null),scale??0]);
 await page.goto(lang==='fr'?'/fr':'/');
}
const fwdB=page=>page.locator('.bh-batch-actions:visible [data-bh-forward]:visible');
const fwd=page=>page.locator('.bh-step-actions:visible [data-bh-forward], [data-bh-forward]:visible').first();
async function bakeTime(page,fr,bake){
 const t=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
 for(let i=0;i<4;i++){await page.waitForTimeout(300);await t.fill(bake);await t.blur();await page.waitForTimeout(300);if((await t.inputValue())===bake)break;}
}
async function keep(page){
 const sheet=page.locator('[data-decision-sheet]');await page.waitForTimeout(1200);
 if(await sheet.locator('[data-simple-keep-all], [data-simple-keep]').count())await sheet.locator('[data-simple-keep-all], [data-simple-keep]').first().tap();
 await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:90000}).toBe(true);
}
async function toSection(page,re){
 await page.locator('.bh-bake-navigator-trigger').first().tap();
 await page.getByRole('dialog').getByRole('button',{name:re}).first().tap();
 await page.waitForTimeout(500);
}
const overflow=page=>page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
const PROF={version:1,weekdayAsked:true,blockers:{sleep:{enabled:true,from:'23:00',to:'07:30'},work:{enabled:true,from:'08:30',to:'17:30'}}};

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 55 (${lang})`,()=>{
  test.use({timezoneId:'Australia/Sydney',locale:fr?'fr-FR':'en-AU'});

  test('4: larger text (150 %): no screen is wider than the phone; the edited busy chip wraps',async({page})=>{
   test.setTimeout(240000);
   await start(page,Date.parse('2026-12-08T18:00+11:00'),lang,PROF,{ovenPizza:'home_oven',mixer:'hand',kitchenTemp:24},150);
   await page.getByRole('button',{name:'Pizza',exact:true}).waitFor();
   const large=await expect.poll(()=>page.evaluate(()=>document.documentElement.classList.contains('bh-large-text')),{timeout:5000}).toBe(true).then(()=>true,()=>false);
   test.skip(!large,'this engine does not apply text-size-adjust');
   const seen=[];const check=async name=>{await page.waitForTimeout(400);seen.push([name,await overflow(page)]);};
   await check('home');
   await page.getByRole('button',{name:'Pizza',exact:true}).tap();await check('styles');
   await page.getByRole('button',{name:L('Classic Neapolitan','Napolitaine classique'),exact:true}).tap();await check('quantity');
   await page.getByRole('button',{name:L(/^Quantity →$/,/^Quantité →$/)}).tap();await check('kitchen');
   await fwdB(page).first().tap();await fwdB(page).tap();
   await bakeTime(page,fr,'2026-12-11T19:30');await check('bake time');
   await expect(page.locator('[data-busy-chip=weekday]')).toHaveAttribute('aria-pressed','true');
   const chip=await page.locator('[data-busy-row=weekday]').boundingBox();
   expect(chip.x+chip.width).toBeLessThanOrEqual(await page.evaluate(()=>window.innerWidth)+1);
   await page.getByRole('button',{name:L('Generate my recipe','Générer ma recette'),exact:true}).tap();
   await keep(page);await check('recipe');
   for(const re of [L(/^Shopping/,/^Liste de courses/),L(/^Preparation/,/^Préparation/),L(/^Baking & serving/,/^Cuisson & service/)]){await toSection(page,re);await check(String(re));}
   expect(seen.length).toBeGreaterThan(7);
   expect(seen.filter(([,o])=>o>1)).toEqual([]);
  });

  test('P0: Custom forward is the next page in order from Equipment on, and back lands on the page left',async({page})=>{
   test.setTimeout(180000);
   await start(page,Date.parse('2026-12-07T09:20+11:00'),lang,{version:1,weekdayAsked:true},null);
   await page.getByRole('button',{name:'Pizza',exact:true}).tap();
   await page.getByRole('button',{name:L('Classic Neapolitan','Napolitaine classique'),exact:true}).tap();
   await page.getByRole('button',{name:L(/^Quantity →$/,/^Quantité →$/)}).tap();
   await fwdB(page).first().tap();await fwdB(page).tap();
   await bakeTime(page,fr,'2026-12-09T19:00');await page.waitForTimeout(500);
   await page.locator('[data-customize-link]').evaluate(b=>b.click());
   await expect(page.locator('#step-3:visible')).toBeVisible({timeout:15000});
   await page.locator('#step-3 [role="button"][aria-pressed="false"]').first().tap();
   await fwd(page).tap();
   if(await page.locator('#step-3 [role="button"][aria-pressed="true"]').count()===0)await page.locator('#step-3 [role="button"][aria-pressed="false"]').first().tap();
   await expect(page.locator('#step-3:visible').getByRole('heading',{name:L('Kneading','Pétrissage'),exact:true})).toBeVisible();
   const order=[6,8,7];
   for(const id of order){
    // Round 55 (owner rule): nothing is preselected on Preferment for a first Custom bake: the baker taps one.
    if(await page.locator('#step-8:visible').count()&&await fwd(page).isDisabled())await page.locator('#step-8:visible').getByRole('button',{name:/^(Poolish)/}).first().tap();
    await fwd(page).tap();await expect(page.locator(`#step-${id}:visible`)).toBeVisible({timeout:15000});}
   // Back again, one page at a time, to Kneading.
   for(const id of [8,6]){await page.locator('.bh-back-action:visible').first().tap();await expect(page.locator(`#step-${id}:visible`)).toBeVisible();}
   await page.locator('.bh-back-action:visible').first().tap();
   await expect(page.locator('#step-3:visible').getByRole('heading',{name:L('Kneading','Pétrissage'),exact:true})).toBeVisible();
   // Forward again: Flour, never a skip past it.
   await fwd(page).tap();await expect(page.locator('#step-6:visible')).toBeVisible();
   // The flour page (owner, round 55): no Rye shortcut, the rise inside Filters, no rise chosen, plain tags before a recipe.
   const flour=page.locator('#step-6');
   await expect(flour.getByRole('button',{name:L('Rye','Seigle'),exact:true})).toHaveCount(0);
   await expect(flour.locator('[data-rise-chip]').first()).toBeHidden();
   await flour.locator('summary').filter({hasText:L('Filters','Filtres')}).first().tap();
   await expect(flour.locator('[data-rise-chip][aria-pressed="true"]')).toHaveCount(0);
   await flour.locator('[data-rise-chip=days]').tap();
   await expect(flour.locator('summary').filter({hasText:L('Filters','Filtres')}).first()).toContainText(L('Filters · 2–3 days','Filtres · 2–3 jours'));
   await expect(flour.getByText(/millers|meuniers/)).toHaveCount(0);
   await expect(flour.locator('[data-flour-fit]').first()).toHaveText(fr?/^Publié · frigo /:/^Published · fridge /); // round 87 (owner C): a chip lists the products published for its window first, green
   await expect(flour.locator('[data-flour-fit]').first()).toHaveAttribute('data-fit-kind','published');
   await expect(flour.locator('[data-filters-clear]')).toBeVisible();
   expect(await overflow(page)).toBeLessThanOrEqual(1);
  });
 });
}
