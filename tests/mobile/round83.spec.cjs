// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →
const fs=require('node:fs'),path=require('node:path');

// 20 Dec 2026 round 83 (CLAUDE.md, round 83): the Recipe's errands in the navigator's order. Two compact rows between the
// ingredients and Key times, "Pizza menu" then "Shopping list", each a name, one status line and ›; "Your bake" reads the
// same statuses; no toppings button after Bake and no shopping link under Key times; Key times starts at most one row
// lower than round 82's layout; a ticked shopping line whose amount goes up (a pizza added) reads unticked with "+…".
// EN/FR, 320 and 390 in the config. Fixture r73-neapolitan.json (Simple Classic Neapolitan, 4 × 260 g, Start Dough Thu 17 Dec
// 8:00pm, bake Fri 7:30pm SGT); the clock Wed 16 Dec noon, so the cue reads "Shop today" / « aujourd’hui ».
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const fixture=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
const neapolitan=fixture('r73-neapolitan.json');
const withSession=(store,patch)=>{const s=JSON.parse(store.bh_session_v1);return {...store,bh_session_v1:JSON.stringify({...s,...patch})};};
const NB='\u00a0';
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
async function openNavigator(page){await page.locator('.bh-bake-navigator-trigger').first().tap();await expect(page.getByRole('dialog')).toBeVisible();}
async function toSection(page,re){await openNavigator(page);await page.getByRole('dialog').getByRole('button',{name:re}).first().tap();await page.waitForTimeout(600);}
async function toRecipe(page,fr){if(!(await page.locator('[data-recipe-plan]:visible').count()))await toSection(page,fr?/^Recette/:/^Recipe/);await expect(page.locator('[data-recipe-plan]:visible').first()).toBeVisible({timeout:20000});}
// Round 85 (owner E): the Shopping list's deadline moved to the name line (its own FitLine), so the status is read inside
// [data-errand-status]; the coverage is the status line.
const shown=loc=>loc.locator('[data-errand-status] [data-fit-level]').first();
/** The status line shows one line (or wraps its shortest wording), never cut. */
const notCut=loc=>loc.evaluate(el=>el.scrollWidth<=el.clientWidth+1);

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test(`${lang}: 1, 3, 6: two rows before Key times in the navigator's order; no toppings button; Key times within one row`,async({page})=>{
  await boot(page,{at:SGT('2026-12-16T12:00'),store:neapolitan,lang});
  await toRecipe(page,fr);
  const rows=page.locator('[data-recipe-errands]:visible [data-errand]');
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toHaveAttribute('data-errand','menu');
  await expect(rows.nth(1)).toHaveAttribute('data-errand','shopping');
  await expect(rows.nth(0).locator('[data-errand-name]')).toHaveText(L('Pizza menu','Carte des pizzas'));
  await expect(rows.nth(1).locator('[data-errand-name]')).toHaveText(L('Shopping list','Liste de courses'));
  await expect(shown(rows.nth(0))).toHaveText(L('Optional · Choose your pizzas','Facultatif · Choisir les pizzas'));
  await expect(shown(rows.nth(1))).toHaveText(L('Dough ingredients only','Pâte seulement'));
  await expect(rows.nth(1)).toHaveAttribute('aria-label',L('Shopping list · Dough ingredients only · Shop today','Liste de courses · Pâte seulement · aujourd’hui'));
  await expect(rows.nth(1).locator('[data-errand-cue]')).toHaveText(L('Shop today','Aujourd’hui'));
  for(let i=0;i<2;i++){
   const r=rows.nth(i);
   expect((await r.boundingBox()).height).toBeGreaterThanOrEqual(44);
   const name=r.locator('[data-errand-name]');
   expect(await name.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().height<26)).toBe(true);
   expect(await notCut(r.locator('[data-errand-status]'))).toBe(true);
   await expect(r.locator('.bh-errand-go svg')).toHaveCount(1); // round 114: drawn, not typed
  }
  // The rows come before the Key times heading; the heading has no link under it any more.
  const order=await page.evaluate(()=>{const e=document.querySelector('[data-recipe-errands]');const h=document.querySelector('[data-plan-header]');return !!(e.compareDocumentPosition(h)&Node.DOCUMENT_POSITION_FOLLOWING);});
  expect(order).toBe(true);
  await expect(page.locator('[data-plan-header] ~ [data-plan-cue]')).toHaveCount(0);
  await expect(page.locator('[data-recipe-plan]:visible [data-plan-cue-shop]')).toHaveCount(1); // the row, not a link under the heading
  // No toppings button after Bake (round 76's "Choose toppings (optional)").
  await expect(page.getByRole('button',{name:L(/^Choose toppings/,/^Choisir les garnitures/)})).toHaveCount(0);
  const afterBake=await page.evaluate(()=>{const bake=document.querySelector('[data-key-times] > li:last-child');return [...document.querySelectorAll('[data-add-fillings]')].filter(b=>bake.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING).length;});
  expect(afterBake).toBe(0);
  // 6: superseded by round 85 (owner E): two 48 px rows and 22 px under them (round85.spec checks the spacing and the
  // page height against main).
  const g=await page.evaluate(()=>{const e=document.querySelector('[data-recipe-errands]').getBoundingClientRect();const h=document.querySelector('[data-plan-header]').getBoundingClientRect();return h.top-e.top;});
  expect(g).toBeLessThanOrEqual(2*48+1+22+1);
  // 4: the footer is unchanged.
  await expect(page.locator('.bh-recipe-next:visible').getByRole('button')).toHaveText([L('Edit choices','Modifier'),L('Pizza menu','Carte des pizzas')]); // round 114: the way on before the plan starts
  // A tap opens the section.
  await rows.nth(1).tap();
  await expect(page.locator('.bh-shopping-check:visible').first()).toBeVisible({timeout:10000});
 });

 test(`${lang}: 1, 2: 2 and 4 picks: the statuses, and Your bake reads the same`,async({page})=>{
  await boot(page,{at:SGT('2026-12-16T12:00'),store:withSession(neapolitan,{pizzaParty:{qtys:{margherita:2}}}),lang});
  await toRecipe(page,fr);
  const rows=page.locator('[data-recipe-errands]:visible [data-errand]');
  await expect(shown(rows.nth(0))).toHaveText(L('2 of 4 pizzas chosen','2 sur 4 pizzas choisies'));
  await expect(rows.nth(1)).toContainText(L('Dough for 4 pizzas · Toppings for 2','Pâte pour 4 pizzas · Garnitures pour 2'));
  // WebKit's innerText can end with a newline: compare trimmed text.
  const recipeMenu=(await shown(rows.nth(0)).innerText()).trim(),recipeShop=(await shown(rows.nth(1)).innerText()).trim();
  await openNavigator(page);
  const dialog=page.getByRole('dialog');
  const sub=key=>dialog.locator(`#bh-journey-sub-${key}`);
  await expect(sub('meal')).toHaveText(recipeMenu);
  await expect(sub('shopping')).toContainText(L('Dough for 4 pizzas · Toppings for 2','Pâte pour 4 pizzas · Garnitures pour 2'));
  // The same words: the navigator shows one of the Recipe's wordings (the fullest that fits its own width).
  const navShop=(await sub('shopping').innerText()).trim();
  expect([recipeShop,L('Dough for 4 pizzas · Toppings for 2 · Shop today','Pâte pour 4 pizzas · Garnitures pour 2 · aujourd’hui'),L('Dough for 4 pizzas · Toppings for 2','Pâte pour 4 pizzas · Garnitures pour 2')]).toContain(navShop);
  await page.keyboard.press('Escape');
 });

 test(`${lang}: 1: all picked: the short menu where it fits, else the count`,async({page})=>{
  await boot(page,{at:SGT('2026-12-16T12:00'),store:withSession(neapolitan,{pizzaParty:{qtys:{margherita:2,marinara:2}}}),lang});
  await toRecipe(page,fr);
  const rows=page.locator('[data-recipe-errands]:visible [data-errand]');
  await expect(shown(rows.nth(0))).toHaveText(new RegExp(`^(2${NB}×${NB}Margherita · 2${NB}×${NB}Marinara|${L('4 of 4 pizzas chosen','4 sur 4 pizzas choisies')})$`));
  await expect(rows.nth(1)).toContainText(L('Dough and toppings for all 4 pizzas','Pâte et garnitures pour les 4 pizzas'));
  expect(await notCut(rows.nth(0).locator('[data-errand-status]'))).toBe(true);
  expect(await notCut(rows.nth(1).locator('[data-errand-status]'))).toBe(true);
 });

 test(`${lang}: 5: ticked lines keep their tick unless their amount went up`,async({page})=>{
  await boot(page,{at:SGT('2026-12-16T12:00'),store:withSession(neapolitan,{pizzaParty:{qtys:{margherita:1}}}),lang});
  await toRecipe(page,fr);
  await page.locator('[data-recipe-errands]:visible [data-errand="shopping"]').tap();
  const checks=page.locator('.bh-shopping-check:visible');
  await expect(checks.first()).toBeVisible({timeout:10000});
  const n=await checks.count();
  for(let i=0;i<n;i++)await checks.nth(i).tap();
  for(let i=0;i<n;i++)await expect(checks.nth(i)).toHaveAttribute('aria-checked','true');
  const names=await checks.evaluateAll(els=>els.map(e=>e.getAttribute('aria-label')));
  // Add a pizza from the Pizza menu, then come back.
  await toSection(page,L(/^Pizza menu/,/^Carte des pizzas/));
  await page.getByRole('button',{name:'+ Margherita',exact:true}).first().tap();
  await toSection(page,L(/^Shopping list/,/^Liste de courses/));
  await expect(checks.first()).toBeVisible({timeout:10000});
  const after=await checks.evaluateAll(els=>els.map(e=>({name:e.getAttribute('aria-label'),on:e.getAttribute('aria-checked'),grew:e.parentElement.querySelector('[data-shop-grew]')?.textContent??null})));
  expect(after.map(r=>r.name)).toEqual(names);
  // A line is ticked, or unticked with its "+…" mark: never a grown line silently ticked, never an unchanged one unticked.
  for(const r of after)expect(r.on==='true'?r.grew===null:r.grew!==null,JSON.stringify(r)).toBe(true);
  const grown=after.filter(r=>r.on==='false');
  expect(grown.length).toBeGreaterThan(0);
  expect(after.filter(r=>r.on==='true').length).toBeGreaterThan(0); // the dough's lines did not change
  for(const r of grown)expect(r.grew).toMatch(/^\+[\d½]/);
  // Ticked again, at the new amount: the mark goes.
  const first=checks.nth(after.findIndex(r=>r.on==='false'));
  await first.tap();
  await expect(first).toHaveAttribute('aria-checked','true');
  expect(await first.evaluate(e=>!!e.parentElement.querySelector('[data-shop-grew]'))).toBe(false);
 });
}
