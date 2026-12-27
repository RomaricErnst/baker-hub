// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {openPreparation}=require('./direct-bar.cjs'); // round 114
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →
const fs=require('node:fs'),path=require('node:path');

// 21 Dec 2026 round 88 (CLAUDE.md, round 88; owner-approved "Recipe water row, ingredient card, flour page trim").
// (1) The Recipe's Water row gives its grams and ONE grey line: the ice split ("187 g water + 57 g ice"), else the
// temperature; no numbered list, no "Let it melt", no reserve sentence (Simple and Custom). Preparation's mixing step
// says how: with a mixer "Add the ice with the water; it melts as it mixes.", by hand "Stir the ice into the water until it is gone.", and
// "Hold back 30 g; add it only if the dough holds." where the water goes in. (2) The ingredients sit in one light card;
// the errand rows stay outside it; 320 px has no horizontal overflow and the Custom % column aligns. (3) The flour page:
// no "to check" line, no style heading, one label on the selected bag, one storage row under it that opens both settings
// and says their values, Filters closed. EN/FR, 320 and 390 in the config.
// Fixtures: r72-contemporary-poolish.json (Custom, stand mixer, poolish; patched to 4 pizzas at 28 or 18 °C, clock Thu
// 17 Dec 10:30 SGT) and r73-neapolitan.json (Simple, by hand; patched to 28 °C).
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const fixture=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
const withSession=(store,patch)=>{const s=JSON.parse(store.bh_session_v1);return {...store,bh_session_v1:JSON.stringify({...s,...patch})};};
const poolish=fixture('r72-contemporary-poolish.json'),neapolitan=fixture('r73-neapolitan.json');
const nuvola={flour1:'pizza00',flour2:null,ratio1:100,w1:280,wOverride:280,w1Source:'exact',brandProduct:'Caputo Nuvola'};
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
const norm=s=>s.replace(/[\u00a0\u202f]/g,' ');
/** One line: the element's height is about one line-height (plus its own vertical padding), never two. */
async function oneLine(loc){const r=await loc.evaluate(e=>{const cs=getComputedStyle(e);const lh=parseFloat(cs.lineHeight)||parseFloat(cs.fontSize)*1.4;const pad=parseFloat(cs.paddingTop)+parseFloat(cs.paddingBottom);return {h:e.getBoundingClientRect().height-pad,lh};});expect(r.h,`${r.h} for a ${r.lh} px line`).toBeLessThan(r.lh*1.5);}
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);}
const shotDir='/home/claude/bh-r88-scratch/shots';
async function shot(page,name){if(!fs.existsSync(shotDir))return;await page.screenshot({path:path.join(shotDir,`${name}-${page.viewportSize().width}.png`)});}
/** Preparation's Start Dough card (the mixing step). */
async function mixCard(page,fr){
 await openPreparation(page,fr); // round 114: from "Your bake" (before the plan starts the Recipe's button is the Pizza menu)
 await expect(page.locator('[data-guide-step]:visible').first()).toBeVisible({timeout:20000});
 const said=fr?/Mélangez la farine/:/Mix the flour/;
 if(!(await page.locator('[data-guide-step]:visible').filter({hasText:said}).count())){
  await page.getByRole('button',{name:fr?/^Toutes les étapes/:/^All steps/}).first().tap();
  await page.getByRole('dialog').getByRole('button',{name:fr?/Pétri/:/Start Dough/}).first().tap();await page.waitForTimeout(600);
 }
 return page.locator('[data-guide-step]:visible').filter({hasText:said}).first();
}

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;

 test(`${lang}: Custom Recipe with ice: the split line, no list; the ingredient card; Preparation with a mixer`,async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await boot(page,{at:SGT('2026-12-17T10:30'),store:withSession(poolish,{numItems:4,kitchenTemp:28,customKitchenConfirmed:true}),lang});
  await toRecipe(page,fr);
  const card=page.locator('[data-ingredient-card]:visible');
  await expect(card).toHaveCount(1);
  // The final dough's Water row: its grams, then the split, the same 187 + 57 as before.
  const stage=card.locator('[data-stage]').filter({hasText:/^(Final dough|Pâte finale)/}).first();
  await expect(stage.locator('[data-water-split]')).toHaveText(L('187 g water + 57 g ice','187 g d’eau + 57 g de glace'),{useInnerText:true});
  await expect(page.locator('[data-water-steps], [data-water-reserve]')).toHaveCount(0);
  await expect(card.getByText(L(/Let it melt|Hold back|Start with/,/Laissez fondre|Gardez \d|Commencez avec/))).toHaveCount(0); // Preparation stays mounted, hidden
  // The card: white, 1 px border, 18 px radius, 16 px inside; the whole dough to Total dough and the stages inside it.
  const box=await card.evaluate(e=>{const cs=getComputedStyle(e);return {bg:cs.backgroundColor,bw:cs.borderTopWidth,r:cs.borderTopLeftRadius,p:cs.paddingTop,shadow:cs.boxShadow};});
  expect(box.shadow).toBe('none'); // round 114: the list sits on the page, ruled lines between its rows, no card around it
  await expect(card.locator('[data-whole-dough]')).toHaveCount(1);await expect(card.locator('[data-recipe-stages]')).toHaveCount(1);
  await expect(card).toContainText(L('Total dough','Pâte totale').split(' ')[0]);
  // The errand rows and Key times stay outside it.
  await expect(card.locator('[data-errand], [data-recipe-errands], [data-recipe-plan]')).toHaveCount(0);
  await expect(page.locator('[data-errand="shopping"]:visible')).toHaveCount(1);
  // The first ingredient moves down at most about 16 px: 8 px under the heading before, the card's border and padding now.
  // (The heading row's bottom to the card's first child: 7 px before the card, 7 + 1 + 16 = 24 px with it.)
  const gap=await page.evaluate(()=>{const row=document.getElementById('bh-whole-dough-title').parentElement.parentElement;const c=document.querySelector('[data-ingredient-card]');return c.firstElementChild.getBoundingClientRect().top-row.getBoundingClientRect().bottom;});
  expect(gap).toBeLessThanOrEqual(7+16+1);
  // 320 px: no overflow; the % column one right edge in the whole dough and in each stage.
  await noOverflow(page);
  const edges=await card.evaluate(c=>[...c.querySelectorAll('[data-pct]')].filter(e=>e.textContent.trim()).map(e=>Math.round(e.getBoundingClientRect().right)));
  expect(edges.length).toBeGreaterThan(3);expect(new Set(edges).size).toBe(1);
  await page.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(200);
  await shot(page,`recipe-custom-top-${lang}`);
  await stage.locator('[data-water-split]').evaluate(e=>e.scrollIntoView({block:'center'}));await page.waitForTimeout(200);
  await shot(page,`recipe-custom-ice-${lang}`);
  // Preparation: the stand mixer takes the ice with the water; the reserve on the mixing step.
  const mix=await mixCard(page,fr);
  await expect(mix).toContainText(L('Add the ice with the water; it melts as it mixes.','Ajoutez la glace avec l’eau\u00a0; elle fond pendant le pétrissage.'));
  // Round 113 (B6): beside ice the reserve is named as water.
  await expect(mix).toContainText(L(/Keep \d+ g of the water aside, not the ice; add it only if the dough holds\./,/Gardez \d+\s?g d’eau de côté, pas la glace\s; ajoutez-les seulement si la pâte tient\./));
  await expect(mix).not.toContainText(L('Stir the ice into the water until it is gone','Remuez jusqu’à ce que la glace'));
  await expect(mix).not.toContainText(L('Let it melt','Laissez fondre'));
  await mix.getByText(L(/Add the ice with the water/,/Ajoutez la glace avec/)).first().evaluate(e=>e.scrollIntoView({block:'center'}));await page.waitForTimeout(200);
  await shot(page,`prep-mixer-${lang}`);
  await noOverflow(page);
  expect(errors).toEqual([]);
 });

 test(`${lang}: Simple Recipe with ice and Preparation by hand`,async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await boot(page,{at:SGT('2026-12-16T12:00'),store:withSession(neapolitan,{kitchenTemp:28}),lang});
  await toRecipe(page,fr);
  const card=page.locator('[data-ingredient-card]:visible');
  await expect(card).toHaveCount(1);
  const split=card.locator('[data-water-split]').first();
  await expect(split).toBeVisible();
  expect(norm(await split.innerText())).toMatch(L(/^\d+ g water \+ \d+ g ice$/,/^\d+ g d’eau \+ \d+ g de glace$/));
  await expect(page.locator('[data-water-steps], [data-water-reserve]')).toHaveCount(0);
  await expect(card.getByText(L(/Let it melt|Hold back|Start with/,/Laissez fondre|Gardez \d|Commencez avec/))).toHaveCount(0); // Preparation stays mounted, hidden
  await expect(card.locator('[data-errand]')).toHaveCount(0);
  await noOverflow(page);
  await page.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(200);
  await split.evaluate(e=>{const r=e.getBoundingClientRect();if(r.bottom>window.innerHeight-120)window.scrollBy(0,r.bottom-window.innerHeight+160);});await page.waitForTimeout(200);
  await shot(page,`recipe-simple-ice-${lang}`);
  const mix=await mixCard(page,fr);
  await expect(mix).toContainText(L('Stir the ice into the water until it is gone.','Remuez la glace dans l’eau jusqu’à ce qu’elle ait fondu.'));
  await expect(mix).not.toContainText(L('Add the ice with the water','Ajoutez la glace avec'));
  await expect(mix).not.toContainText(L('Let it melt','Laissez fondre'));
  await mix.getByText(L(/Stir until the ice/,/Remuez jusqu’à/)).first().evaluate(e=>e.scrollIntoView({block:'center'}));await page.waitForTimeout(200);
  await shot(page,`prep-hand-${lang}`);
  await noOverflow(page);
  expect(errors).toEqual([]);
 });

 test(`${lang}: a bake without ice: the temperature alone, nothing about ice in Preparation`,async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await boot(page,{at:SGT('2026-12-17T10:30'),store:withSession(poolish,{numItems:4,kitchenTemp:18,customKitchenConfirmed:true}),lang});
  await toRecipe(page,fr);
  await expect(page.locator('[data-water-split]')).toHaveCount(0);
  const t=page.locator('[data-ingredient-card] [data-water-total]:visible').first();
  expect(norm(await t.innerText())).toMatch(/^(At|À) \d+ ?°C$/);
  const mix=await mixCard(page,fr);
  await expect(mix).not.toContainText(L(/the ice|ice with/,/la glace/));
  expect(errors).toEqual([]);
 });

 test(`${lang}: the flour page: no check line, no style heading, one label, the storage row, filters closed`,async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const s=JSON.parse(poolish.bh_session_v1);
  const cur={...s,flourChosen:true,flourBlend:nuvola};
  const entry=(id,sess,createdAt,eat)=>({v:1,id,createdAt,updatedAt:createdAt,bakeType:'pizza',styleKey:'contemporary',bakeName:'Pizza night',numItems:10,itemWeight:260,kitchenTemp:18,eatTime:eat,session:{...sess,eatTime:eat},rating:null,note:'',photoIds:[],accountEventId:null});
  const store={...poolish,bh_session_v1:JSON.stringify(cur),bh_journal_current_v1:'r88-cur',
   bh_journal_v1:JSON.stringify([entry('r88-old',{...s,flourChosen:true,flourBlend:nuvola,tab:'custom'},SGT('2026-12-10T09:00'),SGT('2026-12-12T19:30')),entry('r88-cur',cur,SGT('2026-12-17T09:00'),cur.eatTime)])};
  await page.clock.install({time:new Date(SGT('2026-12-17T10:30'))});
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.addInitScript(([st])=>{if(location.protocol==='about:'||sessionStorage.getItem('r88-seeded'))return;sessionStorage.setItem('r88-seeded','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},[store]);
  await page.goto(fr?'/fr':'/');
  const res=page.locator(HOME_RESUME).first();
  await expect(res.or(page.locator('.bh-bake-navigator-trigger')).or(page.locator('[data-live-bake]')).first()).toBeVisible({timeout:20000});
  if(await res.isVisible().catch(()=>false))await res.tap();
  else if(!(await page.locator('.bh-bake-navigator-trigger').first().isVisible().catch(()=>false)))await page.locator('[data-live-bake]').first().tap();
  await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:20000});
  if(!(await page.locator('[data-edit-choices]:visible').count())){await page.locator('.bh-bake-navigator-trigger').first().tap();await page.getByRole('dialog').getByRole('button',{name:fr?/^Recette/:/^Recipe/}).first().tap();}
  await page.locator('[data-edit-choices]:visible').first().tap();
  await page.getByRole('button',{name:fr?/: Farine/:/Edit: Flour/}).first().tap();
  await expect(page.locator('[data-flour-view]')).toBeVisible();
  await expect(page.locator('[data-walk-tag]')).toHaveCount(0);
  await expect(page.getByText(L('From your recipe — to check','De votre recette — à vérifier'))).toHaveCount(0);
  await expect(page.locator('[data-recent-title]')).toHaveCount(0);
  await expect(page.getByText(L(/^Your contemporary Neapolitan flours$/,/^Vos farines pour la napolitaine contemporaine$/))).toHaveCount(0);
  // The selected bag: one label, from the bake that happened (Sat 12 Dec).
  const selected=page.locator('[data-flour-card][data-selected="true"]');
  await expect(selected).toHaveCount(1);
  await expect(selected.locator('[data-flour-tag]')).toHaveCount(1);
  await expect(selected.locator('[data-flour-tag]')).toHaveText(L('Last time · Sat 12 Dec','Dernière fois · sam. 12 déc.'));
  // One line (coordinator): beside the photo when it fits, else across the card above the name; never inside the card's edge.
  await oneLine(selected.locator('[data-flour-tag]'));
  const tagBox=await selected.locator('[data-flour-tag]').boundingBox(),cardBox=await selected.boundingBox();
  expect(tagBox.x+tagBox.width).toBeLessThanOrEqual(cardBox.x+cardBox.width);
  // The storage row, directly under the bag, closed; its summary says the values.
  const storage=page.locator('[data-flour-storage]:visible');
  await expect(storage).toHaveCount(1);
  const follows=await page.evaluate(()=>{const c=document.querySelector('[data-flour-card][data-selected="true"]');const st=document.querySelector('[data-flour-storage]');const a=c.getBoundingClientRect(),b=st.getBoundingClientRect();return {gap:b.top-a.bottom,inside:c.parentElement.contains(st)};});
  expect(follows.inside).toBe(true);expect(follows.gap).toBeGreaterThanOrEqual(0);expect(follows.gap).toBeLessThan(12);
  const row=storage.locator('summary');
  expect(norm((await row.innerText()).trim())).toMatch(L(/^Storage · Normal, room temp/,/^Stockage · normale, (température )?ambiante/));
  expect((await row.boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect(await row.evaluate(e=>{const t=e.querySelector('[data-fit-level]')||e;const lh=parseFloat(getComputedStyle(t).lineHeight)||20;return t.getBoundingClientRect().height<=lh*1.6;})).toBe(true);
  await expect(page.locator('[data-flour-filters]')).not.toHaveAttribute('open','');
  await expect(page.getByText(L('Storage humidity','Humidité de stockage'),{exact:true})).toHaveCount(0);
  await noOverflow(page);
  await page.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(200);
  await shot(page,`flour-storage-closed-${lang}`);
  // It opens both settings in place; a change shows in the summary and in the session, as before.
  await row.tap();
  await expect(storage.getByRole('button',{name:L(/^Humid, /,/^Humide, /)})).toBeVisible();
  const cold=storage.getByRole('checkbox',{name:L(/Flour will be cold at mixing/,/Farine froide au pétrissage/)});
  await expect(cold).toBeVisible();
  await storage.getByRole('button',{name:L(/^Humid, /,/^Humide, /)}).tap();
  await cold.check();
  expect(norm((await row.innerText()).trim())).toMatch(L(/^(Storage · )?Humid, (cold )?from the fridge/,/^(Stockage · )?[Hh]umide, (sortie )?du frigo/));
  await oneLine(row.locator('[data-fit-level]'));
  await expect.poll(()=>page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('bh_session_v1')||'{}');return [s.humidity,s.flourInFridge];})).toEqual(['humid',true]);
  await noOverflow(page);
  await row.evaluate(e=>{e.scrollIntoView({block:'start'});window.scrollBy(0,-200);});await page.waitForTimeout(200);
  await shot(page,`flour-storage-open-${lang}`);
  expect(errors).toEqual([]);
 });

 test(`${lang}: the other labels stay one line: no label for a bake to come, Selected`,async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const s=JSON.parse(poolish.bh_session_v1);
  const cur={...s,flourChosen:true,flourBlend:nuvola};
  const entry=(id,sess,createdAt,eat)=>({v:1,id,createdAt,updatedAt:createdAt,bakeType:'pizza',styleKey:'contemporary',bakeName:'Pizza night',numItems:10,itemWeight:260,kitchenTemp:18,eatTime:eat,session:{...sess,eatTime:eat},rating:null,note:'',photoIds:[],accountEventId:null});
  // The other bake is still to come: no label (round 89).
  const store={...poolish,bh_session_v1:JSON.stringify(cur),bh_journal_current_v1:'r88-cur',
   bh_journal_v1:JSON.stringify([entry('r88-next',{...s,flourChosen:true,flourBlend:nuvola,tab:'custom'},SGT('2026-12-10T09:00'),SGT('2027-01-02T19:30')),entry('r88-cur',cur,SGT('2026-12-17T09:00'),cur.eatTime)])};
  await page.clock.install({time:new Date(SGT('2026-12-17T10:30'))});
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.addInitScript(([st])=>{if(location.protocol==='about:'||sessionStorage.getItem('r88-seeded'))return;sessionStorage.setItem('r88-seeded','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},[store]);
  await page.goto(fr?'/fr':'/');
  const res=page.locator(HOME_RESUME).first();
  await expect(res.or(page.locator('.bh-bake-navigator-trigger')).or(page.locator('[data-live-bake]')).first()).toBeVisible({timeout:20000});
  if(await res.isVisible().catch(()=>false))await res.tap();
  else if(!(await page.locator('.bh-bake-navigator-trigger').first().isVisible().catch(()=>false)))await page.locator('[data-live-bake]').first().tap();
  await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:20000});
  if(!(await page.locator('[data-edit-choices]:visible').count())){await page.locator('.bh-bake-navigator-trigger').first().tap();await page.getByRole('dialog').getByRole('button',{name:fr?/^Recette/:/^Recipe/}).first().tap();}
  await page.locator('[data-edit-choices]:visible').first().tap();
  await page.getByRole('button',{name:fr?/: Farine/:/Edit: Flour/}).first().tap();
  await expect(page.locator('[data-flour-view]')).toBeVisible();
  const selected=page.locator('[data-flour-card][data-selected="true"]');
  // Round 89 (owner): a bake still to come gives no label; the pill is not rendered.
  await expect(selected.locator('[data-flour-tag]')).toHaveCount(0);
  // A catalogue pick: "Selected".
  await page.locator('[data-flour-results] [data-flour-row] button[aria-pressed]').first().tap();
  await expect(selected.locator('[data-flour-tag]')).toHaveText(L('Selected','Sélectionnée'),{timeout:10000});
  await oneLine(selected.locator('[data-flour-tag]'));
  // The longest storage summary stays one line too.
  const storage=page.locator('[data-flour-storage]:visible');
  await storage.locator('summary').tap();
  await storage.getByRole('button',{name:L(/^Very humid, /,/^Très humide, /)}).tap();
  await storage.getByRole('checkbox').check();
  await oneLine(storage.locator('summary [data-fit-level]'));
  await noOverflow(page);
  expect(errors).toEqual([]);
 });
}
