// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {openPreparation}=require('./direct-bar.cjs'); // round 114
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →
const fs=require('node:fs'),path=require('node:path');

// 15 Dec 2026 round 64 (CLAUDE.md, round 64; owner): the Recipe's plan is "Key times" — the key times by method, one
// workload line between two of them, one link to Preparation, no Bake Line, no row taps. "Shopping list →" forward.
// Back from Preparation returns to the same Recipe scroll. Preparation says "Make Poolish". Direct same-day, poolish
// over two days, sourdough bread; EN/FR; 320 and 390 (projects).
test.use({serviceWorkers:'block'});
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const fwdB=page=>page.locator('.bh-batch-actions:visible [data-bh-forward]:visible');
const plan=page=>page.locator('[data-recipe-plan]:visible');
const fixture=name=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',name),'utf8'));
/** The number of rendered lines of an element's text. */
const lines=loc=>loc.evaluate(el=>{el=el.querySelector('[data-fit-level]')??el;const r=document.createRange();r.selectNodeContents(el);const tops=new Set([...r.getClientRects()].filter(x=>x.width>0).map(x=>Math.round(x.top)));return tops.size;});
async function route(page){await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));}
async function openStore(page,store,at,lang){
 await page.clock.install({time:new Date(at)});await route(page);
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
async function toRecipe(page,fr){if(!(await plan(page).count()))await toSection(page,fr?/^Recette/:/^Recipe/);await expect(plan(page)).toBeVisible({timeout:30000});}
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);}
async function keyTimesShape(page,fr){
 const p=plan(page);
 await expect(p.getByRole('heading',{name:fr?'Horaires clés':'Key times'})).toBeVisible();
 // No Bake Line, no day headers, no row taps, no busy shading on the Recipe.
 await expect(p.locator('[data-bake-line], [data-line-rail], [data-line-gap], [data-line-busy-part], [data-plan-open]')).toHaveCount(0);
 for(const w of await p.locator('[data-key-workload]').all())expect(await lines(w),await w.innerText()).toBe(1);
 // Round 76: no link to Preparation in Key times; the Recipe's own button goes there.
 await expect(p.locator('[data-plan-all-prep]')).toHaveCount(0);
 const next=page.locator('[data-recipe-next]:visible');
 await expect(next).toHaveAccessibleName(fr?/^(Carte des pizzas|Liste de courses|Préparation)/:/^(Pizza menu|Shopping list|Preparation)/) /* round 114: the way on before the plan starts */;
 expect(await lines(next.locator('.bh-step-cta-name'))).toBe(1);
 return p.locator('[data-key-time]').evaluateAll(els=>els.map(e=>e.getAttribute('data-key-time')));
}
/** Back from Preparation lands on the same Recipe scroll. */
async function backKeepsScroll(page,fr){
 const p=plan(page);
 await p.evaluate(e=>window.scrollTo({top:e.getBoundingClientRect().top+window.scrollY-120,behavior:'instant'}));
 await page.waitForTimeout(300);
 const y=await page.evaluate(()=>window.scrollY);
 expect(y).toBeGreaterThan(100);
 // Round 65: with a row per step the link sits under the fixed bottom bar at this scroll; a tap there would first scroll
 // the page (Playwright), so the link is pressed where it is.
 await page.locator('[data-recipe-next]:visible').first().evaluate(e=>e.click()); // round 76: the Recipe's button
 await expect(page.locator('[data-recipe-plan]:visible')).toHaveCount(0);
 await page.getByRole('button',{name:fr?'Retour à la recette':'Back to Recipe'}).filter({visible:true}).first().tap();
 await expect(plan(page)).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBeGreaterThan(y-4);
 expect(Math.abs(await page.evaluate(()=>window.scrollY)-y)).toBeLessThanOrEqual(4);
}

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 64 (${lang})`,()=>{
  test.describe('direct, same day',()=>{
   test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB'});
   test('Key times: Start Dough … Bake, one workload line, one link; Shopping list →; Back keeps the scroll',async({page})=>{
    test.setTimeout(240000);
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.clock.install({time:new Date(Date.parse('2026-12-10T08:00:00+08:00'))});await route(page);
    await page.addInitScript(([p,l])=>{if(location.protocol==='about:')return;if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);if(!localStorage.getItem('bh_last_equipment_v1'))localStorage.setItem('bh_last_equipment_v1',l);},
     [JSON.stringify({version:1,weekdayAsked:true}),JSON.stringify({ovenPizza:'home_oven_steel',mixer:'hand',kitchenTemp:24})]);
    await page.goto(fr?'/fr':'/');
    await page.getByRole('button',{name:'Pizza',exact:true}).tap();
    await page.getByRole('button',{name:L('Classic Neapolitan','Napolitaine classique'),exact:true}).tap();
    await page.getByRole('button',{name:L(/^Quantity →$/,/^Quantité →$/)}).tap();
    await fwdB(page).first().tap();await fwdB(page).tap();
    const t=page.getByLabel(L('Bake date and time','Date et heure de cuisson'),{exact:true});
    for(let i=0;i<4;i++){await page.waitForTimeout(300);await t.fill('2026-12-10T21:30');await t.blur();await page.waitForTimeout(300);if((await t.inputValue())==='2026-12-10T21:30')break;}
    await page.getByRole('button',{name:L('Generate my recipe','Générer ma recette'),exact:true}).tap();
    await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
    await toRecipe(page,fr);
    const keys=await keyTimesShape(page,fr);
    expect(keys[0]).toMatch(/^(mix|start)$/);expect(keys.at(-1)).toBe('bake');
    // Same day: no weekday inside the times.
    for(const tx of await plan(page).locator('[data-plan-time]').allInnerTexts())expect(tx).not.toMatch(L(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) /,/^(lun|mar|mer|jeu|ven|sam|dim)\. /));
    // The tappable Start Dough time still opens its editor inline.
    const edit=plan(page).locator('[data-plan-edit]').first();
    await edit.tap();await expect(plan(page).locator('[data-plan-editor]')).toHaveCount(1);
    await edit.tap();await expect(plan(page).locator('[data-plan-editor]')).toHaveCount(0);
    // The shopping line has no "(first step: …)" (the "Starts soon" line within 3 h keeps its countdown).
    await expect(plan(page)).not.toContainText(L('(first step:','(première étape'));
    await backKeepsScroll(page,fr);
    await noOverflow(page);
    expect(errors).toEqual([]);
   });
  });

  test.describe('poolish over two days',()=>{
   test.use({timezoneId:'Europe/Paris',locale:fr?'fr-FR':'en-GB'});
   test('Make Poolish, Start Dough, take-out, Bake, each with its day; Preparation says "Make Poolish"',async({page})=>{
    test.setTimeout(200000);
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    const store=fixture('r52-nantes-biga.json');
    const s=JSON.parse(store.bh_session_v1);
    s.prefermentType='poolish';s.prefOffsetH=11;s.prefermentFlourPct=30;
    s.confirmedSettings=s.confirmedSettings.map(x=>x.startsWith('method=')?'method=poolish':x);
    delete s.computedRecipe;delete s.acceptedPreparationAt;s.activeTab='recipe';
    store.bh_session_v1=JSON.stringify(s);
    const j=JSON.parse(store.bh_journal_v1);j[0].session=s;store.bh_journal_v1=JSON.stringify(j);
    await openStore(page,store,Date.parse('2026-12-09T09:30:00+01:00'),lang);
    await toRecipe(page,fr);
    const keys=await keyTimesShape(page,fr);
    expect(keys[0]).toBe('preferment');expect(keys).toContain('mix');expect(keys.at(-1)).toBe('bake');
    expect(keys.some(k=>/^cold-out/.test(k))).toBe(true);
    // Round 65 (owner): the day shows where it changes from the row above (always on the first row).
    const times=await plan(page).locator('[data-plan-time]').allInnerTexts();
    expect(times[0]).toMatch(L(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) /,/^(lun|mar|mer|jeu|ven|sam|dim)\. /));
    await expect(plan(page).locator('[data-key-folds]').first()).toContainText(L(/fold/,/rabat/)) /* round 65: the folds are one row */;
    await openPreparation(page,fr); // round 114: from "Your bake" (before the plan starts the Recipe's button is the Pizza menu)
    await expect(page.locator('body')).not.toContainText('Make your');
    if(!fr)await expect(page.getByText('Make Poolish').filter({visible:true}).first()).toBeVisible();
    await noOverflow(page);
    expect(errors).toEqual([]);
   });
  });

  test.describe('sourdough bread',()=>{
   test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB'});
   test('the starter\'s first step, the last feed, Start Dough, Bake, ready to slice',async({page})=>{
    test.setTimeout(200000);
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await openStore(page,fixture('r52-singapore-levain.json'),Date.parse('2026-12-10T12:00:00+08:00'),lang);
    await toRecipe(page,fr);
    const keys=await keyTimesShape(page,fr);
    expect(keys).toContain('mix');expect(keys.at(-1)).toBe('bake');
    expect(keys.some(k=>/^starter-pre_mix/.test(k))||keys[0]!=='mix').toBe(true);
    await expect(plan(page).locator('[data-plan-start]')).toContainText(L(/starter|feed/i,/levain|rafra/i));
    const ready=plan(page).locator('[data-bread-ready]');
    await expect(ready.locator('[data-fit-level]')).toHaveText(L(/^(Warm slices from|Slice) ~/,/^Tranches (tièdes )?vers /)); // round 76: the Bake row's sub-line; round 112 (A2): a loaf up to 1 kg gives warm slices from 1 h
    expect(await lines(ready)).toBe(1);
    // Owner, 15 Dec: the starter's ready window under Start Dough (the old strip's band, whole hours).
    const starter=plan(page).locator('[data-key-time="mix"] [data-starter-ready], li:has([data-starter-ready]) [data-starter-ready]').first();
    await expect(starter).toHaveText(L(/^Starter ready ~\d{1,2}(am|pm)?–\d{1,2}(am|pm)$/,/^Levain prêt ~\d{1,2}h–\d{1,2}h$/) /* round 73 (4) */);
    expect(await lines(starter)).toBe(1);
    await noOverflow(page);
    expect(errors).toEqual([]);
   });
  });
 });
}
