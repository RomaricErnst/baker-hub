// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →
const fs=require('node:fs'),path=require('node:path');

// 17 Dec 2026 round 73 (CLAUDE.md, round 73): credibility inside the app. (1) "Why this recipe? ▾" under the Recipe's
// summary, in the quiet line's place, opens the bake's own decisions and the way to About; (2) Customize says what it
// opens, one line, in view at 375 × 667; (3) the pizza row and the navigator by quantity; (5) a flour's figures with their
// provenance; (6) Classic Neapolitan's reference and adaptations; (7) the question box's suggested questions. EN/FR, 320
// and 390. Fixtures: r73-neapolitan.json (Simple Classic Neapolitan, 4 × 260 g, 22 °C, bake Fri 18 Dec 7:30pm, made Thu 17
// Dec 6:17pm SGT on a round 72 build) and r72-contemporary-poolish.json.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const fixture=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
const neapolitan=fixture('r73-neapolitan.json'),contemporary=fixture('r72-contemporary-poolish.json');
const withCount=(store,n)=>{const s=JSON.parse(store.bh_session_v1);s.numItems=n;return {...store,bh_session_v1:JSON.stringify(s)};};
async function boot(page,{at,store,lang}){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([st])=>{if(location.protocol==='about:'||localStorage.getItem('bh_session_v1'))return;localStorage.setItem('bh_pointers_v1','all');for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},[store]);
 await page.goto(lang==='fr'?'/fr':'/');
 const res=page.locator(HOME_RESUME).first();
 await expect(res.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:20000});
 if(await res.isVisible().catch(()=>false))await res.tap();
 await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:20000});
}
async function toSection(page,re){await page.locator('.bh-bake-navigator-trigger').first().tap();await page.getByRole('dialog').getByRole('button',{name:re}).first().tap();await page.waitForTimeout(600);}
async function toRecipe(page,fr){if(!(await page.locator('[data-recipe-plan]:visible').count()))await toSection(page,fr?/^Recette/:/^Recipe/);await expect(page.locator('[data-recipe-plan]:visible').first()).toBeVisible({timeout:20000});}
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);}
const oneLine=loc=>loc.evaluate(el=>{const r=el.getBoundingClientRect(),cs=getComputedStyle(el);return {h:r.height,lh:parseFloat(cs.lineHeight)||parseFloat(cs.fontSize)*1.3,over:el.scrollWidth>el.clientWidth+1,rects:Array.from(el.getClientRects()).length};});

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test(`${lang}: 1, the pizza-oven pointer stays on its line; "Why this recipe?" under it explains this bake`,async({page})=>{
  await boot(page,{at:SGT('2026-12-17T18:30'),store:neapolitan,lang});
  await toRecipe(page,fr);
  const why=page.locator('[data-why-recipe]');
  await expect(why).toHaveCount(1);
  await expect(why).not.toHaveAttribute('open','');
  const summary=why.locator('summary');
  await expect(summary).toHaveText(L('Why this recipe?','Pourquoi cette recette\u00a0?'));
  // The line under the summary: same place, one line, a 44 px target; nothing of the panel shows closed.
  // The round 72 pointer stays visible under the summary (a Simple pizza in the assumed oven), then the panel's row.
  const pointer=page.locator('[data-recipe-guard]');
  await expect(pointer).toBeVisible();
  await expect(pointer).toHaveText(L('Using a pizza oven? Customize','Un four à pizza\u00a0? Personnaliser'));
  expect(await page.evaluate(()=>{const p=document.querySelector('[data-recipe-guard]');return p.previousElementSibling?.hasAttribute('data-bake-summary')&&p.nextElementSibling?.hasAttribute('data-why-recipe');})).toBe(true);
  expect((await pointer.boundingBox()).height).toBeLessThan(30);
  expect((await summary.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await expect(page.locator('[data-why-rows]')).toBeHidden();
  await noOverflow(page);
  await summary.tap();
  const rows=page.locator('[data-why-row]');
  await expect(rows).toHaveCount(3);
  // Hydration: the sum the recipe used, with Naples beside a home oven; yeast from the recipe's grams and the plan's hours.
  await expect(page.locator('[data-why-row="hydration"]')).toContainText(L('66% water','66\u202f% d’eau'));
  await expect(page.locator('[data-why-row="hydration"]')).toContainText(L('Naples: about 55–62.5%','Naples\u00a0: environ 55–62,5\u202f%'));
  const yeastRow=(await page.locator('[data-recipe-plan]:visible, [data-whole-dough], body').first().innerText());
  const grams=(await page.locator('[data-why-row="yeast"] dt').innerText()).replace(/^(Yeast|Levure) /,'');
  expect(yeastRow).toContain(grams);
  await expect(page.locator('[data-why-row="yeast"] dd')).toHaveText(L(/^For 22°C and 23 h 30 from mixing to baking, 18 h 30 of it in the fridge\.$/,/^Pour 22\u00a0°C et 23 h 30 du pétrissage à la cuisson, dont 18 h 30 au réfrigérateur\.$/));
  await expect(page.locator('[data-why-row="kitchen"] dd')).toContainText(L('23°C after mixing','23\u00a0°C après le pétrissage'));
  // The quiet line's pointer is inside, and the way to About.
  await expect(why.locator('[data-oven-customize]')).toHaveCount(0); // said once, above
  const how=why.locator('[data-why-how]');
  await expect(how).toHaveText(L('How Baker Hub calculates →','Comment Baker Hub calcule →'));
  await expect(how).toHaveAttribute('href',fr?'/fr/how-it-works':'/how-it-works'); // round 74: the science page
  await noOverflow(page);
 });

 test(`${lang}: 1, a poolish bake names its preferment; collapsed it is one line`,async({page})=>{
  await boot(page,{at:SGT('2026-12-17T10:30'),store:contemporary,lang});
  await toRecipe(page,fr);
  const summary=page.locator('[data-why-recipe] summary');
  const box=await oneLine(summary);expect(box.over).toBe(false);
  await summary.tap();
  await expect(page.locator('[data-why-row="preferment"] dt')).toHaveText(L('30% poolish','Poolish 30\u202f%'));
  await expect(page.locator('[data-why-row="yeast"] dt')).toHaveText(L('Final dough yeast','Levure de la pâte finale'));
  await noOverflow(page);
 });

 test(`${lang}: 3, the pizza row and the navigator by quantity`,async({browser},info)=>{
  test.setTimeout(180000);
  // Round 83 (supersedes round 76's toppings row): the Pizza menu errand row, the same name and status at every quantity.
  for(const [n,label,detail] of [[2,L('Pizza menu','Carte des pizzas'),L('Optional · Choose your pizzas','Facultatif · Choisir les pizzas')],[4,L('Pizza menu','Carte des pizzas'),L('Optional · Choose your pizzas','Facultatif · Choisir les pizzas')],[8,L('Pizza menu','Carte des pizzas'),L('Optional · Choose your pizzas','Facultatif · Choisir les pizzas')]]){
   const context=await browser.newContext({storageState:info.project.use.storageState,serviceWorkers:'block',locale:fr?'fr-FR':'en-GB',timezoneId:'Asia/Singapore',viewport:info.project.use.viewport,hasTouch:true,isMobile:true});
   const page=await context.newPage();
   await boot(page,{at:SGT('2026-12-17T18:30'),store:withCount(neapolitan,n),lang});
   await toRecipe(page,fr);
   const row=page.locator('[data-add-fillings]:visible').first();
   await row.scrollIntoViewIfNeeded();
   await expect(row.locator('[data-errand-name]')).toHaveText(label);await expect(row.locator('[data-errand-status] [data-fit-level]')).toHaveText(detail);
   // The row keeps its height (two short lines in the room of one).
   expect((await row.boundingBox()).height).toBeLessThanOrEqual(56);
   for(const part of [row.locator('[data-errand-name]'),row.locator('[data-errand-status]')])expect((await oneLine(part)).over).toBe(false);
   await page.locator('.bh-bake-navigator-trigger').first().tap();
   await expect(page.getByRole('dialog').getByText(L('Pizza menu','Carte des pizzas'),{exact:true})).toBeVisible();
   await context.close();
  }
 });

 test(`${lang}: 5, 6, a flour's figures say where they come from; Classic Neapolitan shows its adaptations`,async({page})=>{
  await boot(page,{at:SGT('2026-12-17T10:30'),store:contemporary,lang});
  await toSection(page,L(/^My choices/,/^Mes choix/)); // round 76
  await page.getByRole('button',{name:L(/Edit: Flour/,/Modifier : Farine/)}).first().tap();
  const det=page.getByRole('button',{name:L(/^Photo and details · Caputo Nuvola/,/^Photo et détails · Caputo Nuvola/)}).first();
  await det.scrollIntoViewIfNeeded();await det.tap();
  const dialog=page.locator('dialog[open]');
  await expect(dialog.locator('[data-figure-source="mill"]').first()).toHaveText(L(/^Manufacturer specification · mulinocaputo\.it, checked Sep 2026$/,/^Spécification du fabricant · mulinocaputo\.it, vérifié sept\. 2026$/));
  await dialog.getByRole('button',{name:L('Close','Fermer')}).tap();
 });

 test(`${lang}: 6, 7, Neapolitan reference and the question box's suggestions`,async({page})=>{
  await boot(page,{at:SGT('2026-12-17T18:30'),store:neapolitan,lang});
  await toSection(page,L(/^My choices/,/^Mes choix/)); // round 76
  await page.getByRole('button',{name:L(/Edit: Style/,/Modifier : Style/)}).first().tap();
  const adapt=page.locator('[data-style-adaptations]');
  await expect(adapt.locator('summary')).toHaveText(L('Traditional reference & adaptations','Référence traditionnelle et adaptations'));
  await adapt.locator('summary').tap();
  await expect(adapt.locator('[data-adaptation]')).toHaveCount(4);
  await expect(adapt.locator('[data-adaptation="hydration"]')).toContainText(L('About 55–62.5%, depending on the flour','Environ 55–62,5\u202f% selon la farine'));
  await expect(adapt).not.toContainText(/AVPN|certifi|conforme|complian/i);
  await noOverflow(page);
  // (7) Preparation › Start Dough › Ask: tappable questions, no example in the box.
  await page.context().route('**/api/bake-coach',async r=>{if(r.request().method()==='GET')return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({token:'t'})});
   return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({feedback:L('Wet your hands.','Mouillez vos mains.')})});});
  await toSection(page,L(/^Preparation/,/^Préparation/));
  await page.waitForTimeout(800);
  if(!(await page.locator('[data-guide-step]:visible:has([id^="bake-step-"])').count()))await page.getByRole('button',{name:fr?/^Pétrir la pâte/:/^Start Dough/}).filter({visible:true}).first().tap();
  const line=page.getByRole('button',{name:L('Ask about this step','Poser une question sur cette étape'),exact:true}).filter({visible:true}).first();
  await line.scrollIntoViewIfNeeded();await line.tap();
  const box=page.getByLabel(L('A question about this step?','Une question sur cette étape ?')).filter({visible:true}).first();
  await expect(box).toBeVisible();
  expect(await box.getAttribute('placeholder')).toBe(null);
  const chips=page.locator('[data-ask-suggestion]:visible');
  await expect(chips).toHaveText([L('Dough too sticky?','Pâte trop collante\u00a0?'),L('Dough keeps tearing?','La pâte se déchire\u00a0?')]);
  for(const c of await chips.all())expect((await c.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await chips.first().tap();
  await expect(page.locator('[data-maestro-answer]:visible')).toContainText(L('Wet your hands.','Mouillez vos mains.'));
 });

 test(`${lang}: 2, Customize says what it opens, one line, in view at 375 × 667`,async({browser},info)=>{
  test.skip(info.project.name.endsWith('320'),'phone-size contexts run once, in the 390 project');
  for(const [w,h] of [[375,667],[320,568]]){
   const context=await browser.newContext({storageState:info.project.use.storageState,serviceWorkers:'block',locale:fr?'fr-FR':'en-GB',timezoneId:'Asia/Singapore',viewport:{width:w,height:h},hasTouch:true,isMobile:true});
   const page=await context.newPage();
   await page.clock.install({time:new Date(SGT('2026-12-17T18:17'))});
   await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
   await page.addInitScript(p=>{if(location.protocol==='about:')return;if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);},JSON.stringify({version:1,weekdayAsked:true}));
   await page.goto(fr?'/fr':'/');
   const fwdB=()=>page.locator('.bh-batch-actions:visible [data-bh-forward]:visible');
   await page.getByRole('button',{name:'Pizza',exact:true}).tap();
   await page.getByRole('button',{name:L('Classic Neapolitan','Napolitaine classique'),exact:true}).tap();
   await page.getByRole('button',{name:L(/^Quantity →$/,/^Quantité →$/)}).tap();
   await fwdB().first().tap();await fwdB().tap();
   const t=page.getByLabel(L('Bake date and time','Date et heure de cuisson'),{exact:true});
   for(let i=0;i<4;i++){await page.waitForTimeout(300);await t.fill('2026-12-18T19:30');await t.blur();await page.waitForTimeout(300);if((await t.inputValue())==='2026-12-18T19:30')break;}
   await expect(page.locator('[data-hands-on]')).toBeVisible({timeout:30000});
   const cust=page.locator('[data-customize-link]');
   // Round 93 (owner's design): the bake time's Customize is a row, its title on one line over "Oven, flour, fermentation & more".
   await expect(cust.locator('[data-customize-title]')).toHaveText(L('Customize my bake','Personnaliser ma recette'));
   await expect(cust.locator('[data-customize-sub]')).toHaveText(L('Oven, flour, fermentation & more','Four, farine, fermentation et plus'));
   const box=await oneLine(cust.locator('[data-customize-title]'));expect(box.over).toBe(false);expect((await cust.boundingBox()).height).toBeGreaterThanOrEqual(44);
   if(w===375){
    await page.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(300);
    // Round 93: the row is 14 px taller; its title stays above the bar (in French its sub-line ends about 11 px under it).
    const pos=await page.evaluate(()=>{const el=document.querySelector('[data-customize-title]');const fixed=[...document.querySelectorAll('body *')].filter(e=>{const cs=getComputedStyle(e);const r=e.getBoundingClientRect();return cs.position==='fixed'&&r.height>0&&r.top>innerHeight/2;}).map(e=>e.getBoundingClientRect().top);return {bottom:el.getBoundingClientRect().bottom,limit:Math.min(innerHeight,...fixed)};});
    expect(pos.bottom,'Customize fully visible above the bottom bar').toBeLessThanOrEqual(pos.limit);
   }
   await context.close();
  }
 });
}
