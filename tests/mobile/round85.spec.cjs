// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {openPreparation}=require('./direct-bar.cjs'); // round 114
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →
const fs=require('node:fs'),path=require('node:path');

// 20 Dec 2026 round 85 (CLAUDE.md, round 85; owner decisions A and E). (A) Custom's final dough has one Water row with the
// total, then (1) the ice mix and (2) "Start with 537 g. Hold back 75 g. Add only if the dough holds."; the batch card
// reads "306 g each · 268 g now + 38 g held" with the follow line; Preparation uses the same labels. (E) the Recipe's
// errand rows: about 16 px above, 48 px rows, 22 px below, the Shopping list's deadline on the name line at every width,
// « 1 pizza sur 4 choisie »; the Recipe no taller than main. EN/FR, 320 and 390 in the config.
// Fixtures: r72-contemporary-poolish.json (Custom, stand mixer, poolish; patched to 10 or 4 pizzas, 28 or 18 °C, clock Thu
// 17 Dec 10:30 SGT) and r73-neapolitan.json (Simple, 4 × 260 g, clock Wed 16 Dec noon: "Shop today").
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const fixture=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
const withSession=(store,patch)=>{const s=JSON.parse(store.bh_session_v1);return {...store,bh_session_v1:JSON.stringify({...s,...patch})};};
const poolish=fixture('r72-contemporary-poolish.json'),neapolitan=fixture('r73-neapolitan.json');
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
async function toSection(page,re){await page.locator('.bh-bake-navigator-trigger').first().tap();await expect(page.getByRole('dialog')).toBeVisible();await page.getByRole('dialog').getByRole('button',{name:re}).first().tap();await page.waitForTimeout(600);}
async function toRecipe(page,fr){if(!(await page.locator('[data-recipe-plan]:visible').count()))await toSection(page,fr?/^Recette/:/^Recipe/);await expect(page.locator('[data-recipe-plan]:visible').first()).toBeVisible({timeout:20000});}
const norm=s=>s.replace(/[\u00a0\u202f]/g,' ').replace(/\s+\n/g,'\n').trim();
/** The final dough's Water row: its own text, line by line. */
async function finalWater(page){
 const stage=page.locator('[data-stage]:visible').filter({hasText:/^(Final dough|Pâte finale)/}).first();
 const row=stage.locator('[data-water-total]').first().locator('xpath=ancestor::div[contains(@style,"grid-template-columns")][1]');
 return {stage,row,lines:norm(await row.innerText()).split('\n').map(s=>s.trim()).filter(Boolean)};
}
// Main's Recipe heights (Chromium, build of main 9fb9241d, this fixture and clock; `heights.cjs` in the round's scratch).
// Round 93 (owner's design "Make the ingredients easier to read"): the header inside the card, the two flour lines and the
// yield line under Total dough make this Recipe taller than round 85's bounds (EN 320 1,450, 390 1,431 on the branch); the
// bound is the round 93 height (round 93's report gives the change against a build of main).
const MAIN_H={en:{320:1450,390:1431},fr:{320:1498,390:1431}};

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test(`${lang}: A: 10 pizzas at 28 °C: one Water row 612 g, the split 474 + 138 (round 88); batches`,async({page})=>{
  await boot(page,{at:SGT('2026-12-17T10:30'),store:withSession(poolish,{numItems:10,kitchenTemp:28,customKitchenConfirmed:true}),lang});
  await toRecipe(page,fr);
  const {stage,lines}=await finalWater(page);
  await expect(stage).not.toContainText(L('Water 1','Eau 1'));await expect(stage).not.toContainText(L('Water 2','Eau 2'));
  expect(lines[0]).toBe(L('Water','Eau'));
  expect(lines).toContain('612 g');
  // Round 88 (owner: the Recipe says what, Preparation says how; supersedes the two numbered actions): one grey line,
  // the ice split, the same grams as before (474 + 138 = 612); no actions, no numbers.
  expect(lines).toContain(L('474 g water + 138 g ice','474 g d’eau + 138 g de glace'));
  expect(lines.some(l=>/Let it melt|Laissez fondre|Start with|Commencez avec|Hold back|Gardez/.test(l)),lines.join('|')).toBe(false);
  expect(lines.filter(l=>/^[12]$/.test(l))).toEqual([]);
  // The target temperature is the row's small grey detail, smaller than the row's label (not a heading).
  const tStyle=await page.evaluate(()=>{const t=[...document.querySelectorAll('[data-stage]')].find(s=>/^(Final dough|Pâte finale)/.test(s.innerText.trim()));const w=t.querySelector('[data-water-total]');const row=w.closest('div[style*="grid-template-columns"]');const label=row.firstElementChild;const cs=getComputedStyle(w);return {fs:parseFloat(cs.fontSize),fw:+cs.fontWeight,color:cs.color,label:parseFloat(getComputedStyle(label).fontSize)};});
  expect(tStyle.fs).toBeLessThan(tStyle.label);expect(tStyle.fw).toBeLessThan(600);expect(tStyle.color).toBe('rgb(107, 99, 93)');
  // The % and the grams sit on the row's first line, above its grey line.
  const top=await page.evaluate(()=>{const t=[...document.querySelectorAll('[data-stage]')].find(s=>/^(Final dough|Pâte finale)/.test(s.innerText.trim()));const w=t.querySelector('[data-water-total]');const row=w.closest('div[style*="grid-template-columns"]');const g=[...row.querySelectorAll('[data-grams]')][0]??[...row.children].at(-1);return {grams:g.getBoundingClientRect().top,total:w.getBoundingClientRect().top};});
  expect(top.grams).toBeLessThan(top.total);
  // The whole dough keeps the water total of both stages (the poolish's water is its own row).
  await expect(page.locator('[data-whole-dough]:visible')).toContainText(L('Water','Eau'));
  // Batches: per batch, then all batches.
  const batches=page.locator('[data-mix-batches]:visible');
  await expect(batches).toHaveCount(1);
  await batches.locator('summary').tap();
  await expect(batches).toContainText(L('306 g each · 268 g now + 38 g held','306 g chacune · 268 g maintenant + 38 g en réserve'));
  await expect(batches.locator('[data-batch-follow]')).toHaveText(L('If mixing separately, follow the batch amounts throughout. They are rounded.','Si vous pétrissez séparément, suivez les quantités par pétrissée. Elles sont arrondies.'));
  // Preparation: the same labels, no Water 1 / Water 2, the batch's split.
  await openPreparation(page,fr); // round 114: from "Your bake" (before the plan starts the Recipe's button is the Pizza menu)
  await expect(page.locator('[data-guide-step]:visible').first()).toBeVisible({timeout:20000});
  const all=page.getByRole('button',{name:L(/^All steps/,/^Toutes les étapes/)}).first();
  const mixRow=async()=>{await all.tap();const sheet=page.getByRole('dialog');await sheet.getByRole('button',{name:L(/Start Dough/,/Pétri/)}).first().tap();await page.waitForTimeout(600);};
  // Round 88 (owner): the reserve is said where the water goes in, "Keep 38 g of the water aside, not the ice; …" beside ice (round 113), and
  // the ice is an instruction before it.
  const said=L('add it only if the dough holds','ajoutez-les seulement si la pâte tient');
  if(!(await page.locator('[data-guide-step]:visible').filter({hasText:said}).count()))await mixRow();
  const card=page.locator('[data-guide-step]:visible').filter({hasText:said}).first();
  await expect(card).toContainText(L('Keep 38 g of the water aside, not the ice; add it only if the dough holds.','Gardez 38 g d’eau de côté, pas la glace\u00a0; ajoutez-les seulement si la pâte tient.'),{timeout:20000});
  await expect(card).toContainText(L(/Add the ice with the water; it melts as it mixes\.|Stir until the ice is gone\./,/Ajoutez la glace avec l’eau\u00a0; elle fond pendant le pétrissage\.|Remuez jusqu’à ce que la glace ait fondu\./));
  await expect(card).not.toContainText(L('Let it melt','Laissez fondre'));
  await expect(card).toContainText(L('Water held back · 38 g','Eau gardée de côté · 38 g'));
  await expect(card).not.toContainText(L('Water 1','eau 1'));
 });

 test(`${lang}: A: 4 pizzas: 244 g, 187 + 57 (round 88); no batches, no follow line`,async({page})=>{
  await boot(page,{at:SGT('2026-12-17T10:30'),store:withSession(poolish,{numItems:4,kitchenTemp:28,customKitchenConfirmed:true}),lang});
  await toRecipe(page,fr);
  const {lines}=await finalWater(page);
  expect(lines).toContain('244 g');
  expect(lines).toContain(L('187 g water + 57 g ice','187 g d’eau + 57 g de glace')); // round 88: the split alone
  expect(lines.some(l=>/Start with|Commencez avec|Hold back|Gardez/.test(l))).toBe(false);
  await expect(page.locator('[data-batch-follow]')).toHaveCount(0);
 });

 test(`${lang}: A: 18 °C: the temperature alone, no reserve sentence (round 88)`,async({page})=>{
  await boot(page,{at:SGT('2026-12-17T10:30'),store:withSession(poolish,{numItems:4,kitchenTemp:18,customKitchenConfirmed:true}),lang});
  await toRecipe(page,fr);
  const {lines}=await finalWater(page);
  // Round 88 (owner): the Recipe never states the reserve; with no ice the line is the temperature.
  expect(lines.some(l=>/Hold back|Gardez|Start with|Commencez avec/.test(l))).toBe(false);
  expect(lines.some(l=>/^(At|À) \d+ ?°C$/.test(l)),lines.join('|')).toBe(true);
 });

 for(const [picks,n] of [[{},0],[{margherita:1},1],[{margherita:4},4]]){
  test(`${lang}: E: ${n} picks: the deadline on the name line, 48 px rows, 16 / 22 px around, the page no taller than main`,async({page})=>{
   await boot(page,{at:SGT('2026-12-16T12:00'),store:withSession(neapolitan,{pizzaParty:{qtys:picks}}),lang});
   await toRecipe(page,fr);
   await page.waitForTimeout(500);
   const rows=page.locator('[data-recipe-errands]:visible [data-errand]');
   await expect(rows).toHaveCount(2);
   const shop=rows.nth(1);
   const cue=shop.locator('[data-errand-cue]');
   await expect(cue).toBeVisible();
   await expect(cue).toHaveText(L('Shop today','Aujourd’hui'));
   const g=await page.evaluate(()=>{
    const er=document.querySelector('[data-recipe-errands]'),box=e=>e.getBoundingClientRect();
    const rows=[...er.querySelectorAll('[data-errand]')].map(r=>({h:box(r).height,inner:box(r).height-parseFloat(getComputedStyle(r).borderTopWidth)}));
    const name=box(er.querySelector('[data-errand="shopping"] [data-errand-name]')),cue=box(er.querySelector('[data-errand="shopping"] [data-errand-cue]'));
    const ro=document.querySelector('.bh-recipe-output');
    return {rows,above:Math.round(box(er).top-box(ro).bottom),below:Math.round(box(document.querySelector('[data-plan-header]')).top-box(er).bottom),
     sameLine:Math.abs((name.top+name.bottom)/2-(cue.top+cue.bottom)/2)<8,cueRight:cue.right>name.right,
     cueWhole:(()=>{const c=er.querySelector('[data-errand="shopping"] [data-errand-cue]');return c.scrollWidth<=c.clientWidth+1;})(),
     docH:document.documentElement.scrollHeight,width:innerWidth};
   });
   for(const r of g.rows){expect(r.h).toBeGreaterThanOrEqual(48);expect(r.inner).toBeGreaterThanOrEqual(44);}
   expect(g.above).toBe(16);expect(g.below).toBe(22);
   expect(g.sameLine).toBe(true);expect(g.cueRight).toBe(true);expect(g.cueWhole).toBe(true);
   // The coverage stays the status line; the accessible name keeps both.
   const cov=n===0?L('Dough ingredients only','Pâte seulement'):n===1?L('Dough for 4 pizzas · Toppings for 1','Pâte pour 4 pizzas · Garnitures pour 1'):L('Dough and toppings for all 4 pizzas','Pâte et garnitures pour les 4 pizzas');
   await expect(shop.locator('[data-errand-status]')).toContainText(cov);
   await expect(shop).toHaveAttribute('aria-label',`${L('Shopping list','Liste de courses')} · ${cov} · ${L('Shop today','aujourd’hui')}`);
   if(n===1)await expect(rows.nth(0).locator('[data-errand-status]')).toContainText(L('1 of 4 pizzas chosen','1 pizza sur 4 choisie'));
   // Simple's water row: the total and temperature are the small grey detail too.
   if(n===0){const t=await page.locator('[data-water-total]:visible').first().evaluate(e=>{const cs=getComputedStyle(e);return {fs:parseFloat(cs.fontSize),fw:+cs.fontWeight,color:cs.color};});expect(t.fs).toBeLessThanOrEqual(13);expect(t.fw).toBeLessThan(600);expect(t.color).toBe('rgb(107, 99, 93)');}
   // Same footer, same order.
   await expect(page.locator('.bh-recipe-next:visible').getByRole('button')).toHaveText([L('Edit choices','Modifier'),L('Pizza menu','Carte des pizzas')]); // round 114: the way on before the plan starts
   const main=MAIN_H[lang][g.width];
   // WebKit sets text wider than Chromium (the bounds are Chromium heights): EN 320 measured 1,468 on WebKit for 1,450; allow 3 %.
   if(main)expect(g.docH).toBeLessThanOrEqual(Math.round(main*1.03));
  });
 }

 test(`${lang}: E: large text: the deadline still shows at 320 with a pick`,async({page})=>{
  await boot(page,{at:SGT('2026-12-16T12:00'),store:withSession(neapolitan,{pizzaParty:{qtys:{margherita:1}}}),lang});
  await toRecipe(page,fr);
  // Larger text (about 130 %): the row's px sizes 15/13 → 20/17.
  await page.addStyleTag({content:'.bh-errand-row [data-errand-name]{font-size:20px!important} .bh-errand-row [data-errand-cue], .bh-errand-row [data-errand-status]{font-size:17px!important}'});
  await page.waitForTimeout(400);
  const shop=page.locator('[data-recipe-errands]:visible [data-errand="shopping"]');
  const cue=shop.locator('[data-errand-cue]');
  await expect(cue).toBeVisible();
  const r=await shop.evaluate(row=>{const c=row.querySelector('[data-errand-cue]'),n=row.querySelector('[data-errand-name]');return {cueW:c.getBoundingClientRect().width,cut:c.scrollWidth>c.clientWidth+1,nameCut:n.scrollWidth>n.clientWidth+1,h:row.getBoundingClientRect().height,text:c.innerText};});
  expect(r.cueW).toBeGreaterThan(10);expect(r.cut).toBe(false);expect(r.nameCut).toBe(false);expect(r.h).toBeGreaterThanOrEqual(48);
  expect(r.text.trim().length).toBeGreaterThan(0);
 });
}
