// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path');

// 17 Dec 2026 round 72 (CLAUDE.md, round 72): the outside reviewer's live walkthrough "recovery and reliability".
// (1) "I'm starting now" 14 days before a Contemporary poolish bake (10 pizzas, 18 °C, stand mixer, bake Thu 31 Dec 7:30pm,
// poolish Wed 30 Dec 7:00am): nothing recorded until a choice, "Too early for this bake"; a start the plan can take is
// recorded and Undo brings the preview and the plan back. (2) A shared final feed in Preparation reads the Recipe's list
// (no "204 g for the loaves"). (4) Two mixer batches show their own minutes. (5) One ball, Margherita then Marinara under
// Dairy-free: "Remove 1 pizza" asks which one. EN/FR, 320 and 390.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const fixture=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
const contemporary=fixture('r72-contemporary-poolish.json');
async function boot(page,{at,store,lang,tz}){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([st])=>{if(location.protocol==='about:'||localStorage.getItem('bh_session_v1'))return;localStorage.setItem('bh_pointers_v1','all');for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},[store]);
 await page.goto(lang==='fr'?'/fr':'/');
 const res=page.getByRole('button',{name:lang==='fr'?/^Reprendre/:/^Resume/}).first();
 await expect(res.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:20000});
 if(await res.isVisible().catch(()=>false))await res.tap();
 await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:20000});
}
async function toSection(page,re){await page.locator('.bh-bake-navigator-trigger').first().tap();await page.getByRole('dialog').getByRole('button',{name:re}).first().tap();await page.waitForTimeout(600);}
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);}
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
async function openStart(page){
 const start=page.locator('[data-preview-start]');
 if(!(await start.count()))await page.locator('[data-guide-step][data-guide-phase="preparation"]').first().locator('button').first().tap();
 await expect(start).toHaveCount(1);return start;
}

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test(`${lang}: 1, the reviewer's start 14 days early records nothing and offers the plan or a bake starting now`,async({page})=>{
  await boot(page,{at:SGT('2026-12-17T10:30'),store:contemporary,lang});
  await toSection(page,L(/^Preparation/,/^Préparation/));
  await expect(page.locator('[data-prep-state]')).toHaveAttribute('data-prep-state','preview',{timeout:20000});
  const start=await openStart(page);
  await expect(start).toHaveText(L('I’m starting now','Je commence maintenant'));
  expect((await start.boundingBox()).height).toBeGreaterThanOrEqual(44);
  const before=await stored(page);
  await start.tap();
  const sheet=page.locator('[data-start-now-sheet]');
  await expect(sheet.getByRole('heading')).toHaveText(L('Too early for this bake','Trop tôt pour cette fournée'));
  await expect(sheet.locator('[data-start-now-line]')).toHaveText(L('Your poolish is planned for Wed 30 Dec.','Votre poolish est prévu le mer. 30 déc.'));
  await expect(sheet.locator('[data-start-now-keep]')).toHaveText(L('Keep my plan','Garder mon planning'));
  await expect(sheet.locator('[data-start-now-find]')).toHaveText(L('Find a bake time starting now','Trouver une cuisson dès maintenant'));
  for(const b of await sheet.getByRole('button').all())expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await noOverflow(page);
  // Nothing recorded while the sheet is open, and Keep changes nothing.
  let s=await stored(page);expect(s.execution).toBeFalsy();expect(s.startTime).toBe(before.startTime);
  await sheet.locator('[data-start-now-keep]').tap();
  await expect(sheet).toHaveCount(0);
  s=await stored(page);expect(s.execution).toBeFalsy();expect(s.startTime).toBe(before.startTime);expect(s.eatTime).toBe(before.eatTime);
  await expect(page.locator('[data-prep-state]')).toHaveAttribute('data-prep-state','preview');
  await expect(page.locator('body')).not.toContainText(/326 h|318 h/);
  // Find a bake time starting now: the poolish starts now, the plan holds; Undo restores everything (plan, preview).
  await (await openStart(page)).tap();
  await sheet.locator('[data-start-now-find]').tap();
  await expect(page.locator('[data-prep-state]')).toHaveAttribute('data-prep-state','live',{timeout:20000});
  s=await stored(page);expect(s.execution?.actualAt).toBeGreaterThanOrEqual(SGT('2026-12-17T10:30'));expect(s.executionClash).toBe(false);
  // The requested 7:30pm plans on no day without shaping in the night: the earliest bake without a wake-up (coordinator).
  expect(s.eatTime).toBe(SGT('2026-12-18T10:30'));expect(s.prefOffsetH).toBeGreaterThan(9);expect(s.prefOffsetH).toBeLessThan(14);
  await expect(page.locator('[data-plan-clash]')).toHaveCount(0);
  const step=page.locator('[data-guide-step]').filter({hasText:L(/Make Poolish/,/poolish/i)}).first();
  if(!(await step.locator('[data-step-done] input').count()))await step.locator('button').first().tap();
  await step.locator('[data-step-done] input').first().tap();
  await expect(page.locator('[data-prep-state]')).toHaveAttribute('data-prep-state','preview',{timeout:20000});
  s=await stored(page);expect(s.execution).toBeFalsy();expect(s.startTime).toBe(before.startTime);expect(s.eatTime).toBe(before.eatTime);expect(s.prefOffsetH).toBe(before.prefOffsetH);expect(s.executionClash).toBe(false);
  // Reopened: still the preview, no warning.
  await page.reload();
  const res=page.getByRole('button',{name:L(/^Resume/,/^Reprendre/)}).first();
  await expect(res.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:20000});
  if(await res.isVisible().catch(()=>false))await res.tap();
  await toSection(page,L(/^Preparation/,/^Préparation/));
  await expect(page.locator('[data-prep-state]')).toHaveAttribute('data-prep-state','preview',{timeout:20000});
  await expect(page.locator('[data-plan-clash]')).toHaveCount(0);
 });
 test(`${lang}: 1, a start the plan can take is recorded at once and said in the plan line; a start that needs a new mix is shown first`,async({page})=>{
  await boot(page,{at:SGT('2026-12-30T04:00'),store:contemporary,lang});
  await toSection(page,L(/^Preparation/,/^Préparation/));
  await (await openStart(page)).tap();
  await expect(page.locator('[data-start-now-sheet]')).toHaveCount(0);
  await expect(page.locator('[data-prep-state]')).toHaveAttribute('data-prep-state','live',{timeout:20000});
  const s=await stored(page);expect(s.execution).toBeTruthy();expect(s.startTime).toBe(SGT('2026-12-30T16:30'));expect(s.executionClash).toBe(false);
  await expect(page.locator('[data-plan-moved]')).toContainText(L(/Make Poolish Wed 4:00am/,/poolish mer\. 4h00/i));
 });
 test(`${lang}: 1, a start that needs another mix shows the revised plan before anything is recorded`,async({page})=>{
  await boot(page,{at:SGT('2026-12-29T22:00'),store:contemporary,lang});
  await toSection(page,L(/^Preparation/,/^Préparation/));
  await (await openStart(page)).tap();
  const sheet=page.locator('[data-start-now-sheet]');
  await expect(sheet.getByRole('heading')).toHaveText(L('Starting now changes the plan','Commencer maintenant change le planning'));
  await expect(sheet.locator('[data-start-now-line]')).toContainText(L(/^Make Poolish now · Start Dough Wed 30 Dec/,/^Poolish maintenant · Pétrir mer\. 30 déc\./));
  expect((await stored(page)).execution).toBeFalsy();
  await sheet.locator('[data-start-now-revised]').tap();
  await expect(page.locator('[data-prep-state]')).toHaveAttribute('data-prep-state','live',{timeout:20000});
  const s=await stored(page);expect(s.execution).toBeTruthy();expect(s.executionClash).toBe(false);expect(s.eatTime).toBe(SGT('2026-12-31T19:30'));
  await noOverflow(page);
 });
 test(`${lang}: 4, two mixer batches show their own minutes: 21 min, the second at 4:43pm, the rise 4:51pm, each lot's fold`,async({page})=>{
  await boot(page,{at:SGT('2026-12-17T10:30'),store:contemporary,lang});
  await toSection(page,L(/^Preparation/,/^Préparation/));
  const mix=page.locator('[data-guide-step]').filter({hasText:L(/^Start Dough/,/^Pétrir/)}).first();
  await expect(mix).toContainText(L('4:30pm · duration 21 min','16h30 · durée 21 min'));
  await expect(mix).toContainText(L('2 batches · 4:30pm, 4:43pm','2 pétrissées · 16h30, 16h43'));
  const rise=page.locator('[data-guide-step]').filter({hasText:L(/^Let the dough rise/,/^Pointage/)}).first();
  await expect(rise).toContainText(L('4:51pm','16h51'));
  await expect(rise).toContainText(L('4:53pm','16h53'));await expect(rise).toContainText(L('5:06pm','17h06'));
  // 8: the Recipe keeps the batches in one row that opens in place.
  await toSection(page,L(/^Recipe/,/^Recette/));
  const row=page.locator('[data-mix-batches] > summary');
  await expect(row).toHaveText(L('Mix in 2 batches','Pétrir en 2 fois'));
  expect((await row.boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect((await row.boundingBox()).height).toBeLessThan(60);
  await expect(page.locator('[data-batch-picker]')).toBeHidden();
  await row.tap();
  await expect(page.locator('[data-batch-picker]')).toBeVisible();
  await noOverflow(page);
 });
}

// 2: one jar for two loaves (round 9's twin fixture, as round 69): Preparation's final feed gives the Recipe's list.
const Z=s=>Date.parse(s+'Z');
const pf=fixture('priya-levain-tue.json');const base=JSON.parse(pf.bh_session_v1);const baseEntry=JSON.parse(pf.bh_journal_v1)[0];
const MINE=baseEntry.id,CAMP='camp-1';
const jar=(s,fridgeIn,feedAt,peakAt,mixAt)=>({...s,startTime:mixAt,acceptedStartTime:mixAt,feed2Time:feedAt,
 starterEvents:[{kind:'fridge_in',time:fridgeIn,isPast:true,isActive:false,historicalStorage:true,label:'Starter into the fridge',cardTimeFormat:'absolute',cardNote:'x',bellStyle:'none',bellSigmaScale:1},
  {kind:'fridge_out',time:Z('2026-11-19T19:00'),isPast:false,isActive:false,label:'Starter out of the fridge',cardTimeFormat:'absolute',cardNote:'~90 min',bellStyle:'none',bellSigmaScale:1},
  ...s.starterEvents.filter(e=>e.kind!=='last_fed').map(e=>e.kind==='pre_mix'?{...e,time:feedAt,bellPeakTime:peakAt}:e)]});
const camp=jar({...base,bakeName:'',levainNeed:{mid:120,max:130},eatTime:Z('2026-11-21T09:00')},Z('2026-11-12T16:00'),Z('2026-11-20T08:15'),Z('2026-11-20T17:27'),Z('2026-11-20T17:15'));
const mine=jar({...base,bakeName:'',savedAt:base.savedAt+3600000,levainNeed:{mid:142,max:150}},Z('2026-11-13T07:33'),Z('2026-11-20T08:30'),Z('2026-11-20T17:42'),Z('2026-11-20T17:30'));
const entryOf=(id,s)=>({...baseEntry,id,bakeType:s.bakeType,styleKey:s.styleKey,bakeName:'',numItems:s.numItems,eatTime:s.eatTime,session:s});
const jarStore={...pf,bh_session_v1:JSON.stringify(mine),bh_journal_v1:JSON.stringify([entryOf(CAMP,camp),{...baseEntry,bakeName:'',session:mine}])};
for(const lang of ['en','fr'])test.describe(`2, shared final feed in Preparation (${lang})`,()=>{
 const fr=lang==='fr';
 test.use({timezoneId:'Europe/London',locale:fr?'fr-FR':'en-GB'});
 test('the feed step gives each dough’s levain and the jar’s rest, as the Recipe',async({page})=>{
  await page.clock.install({time:new Date(Z('2026-11-19T12:00'))});
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.addInitScript(([s])=>{if(sessionStorage.getItem('seeded'))return;sessionStorage.setItem('seeded','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');for(const k in s)localStorage.setItem(k,s[k]);},[jarStore]);
  await page.goto(fr?'/fr':'/');
  await page.locator(`[data-live-bake="${MINE}"]`).or(page.getByRole('button',{name:fr?/^Reprendre/:/^Resume/})).first().tap({timeout:20000});
  await page.waitForTimeout(1200);
  await toSection(page,fr?/^Recette/:/^Recipe/);
  const sum=page.getByText(fr?'Préparer le levain':'Prepare the starter',{exact:true});await sum.scrollIntoViewIfNeeded();await sum.tap();
  const recipeList=(await page.locator('[data-starter-amount]').first().innerText()).replace(/\s+/g,' ').trim();
  await toSection(page,fr?/^Préparation/:/^Preparation/);
  const feed=page.locator('[data-guide-step]').filter({hasText:fr?/Rafraîchi final/:/Final feed/}).first();
  await feed.locator('button').first().tap();
  const list=feed.locator('[data-starter-amount]');
  await expect(list).toBeVisible();
  expect((await list.innerText()).replace(/\s+/g,' ').trim()).toBe(recipeList);
  await expect(feed).not.toContainText(fr?/pour les deux fournées ·|\d+\s?g pour /:/for both bakes ·|\d+ g for /);
  const parts=(await feed.innerText()).match(fr?/Délayez (\d+)\s?g de levain dans (\d+)\s?g/:/Mix (\d+) g starter, (\d+) g flour/);
  const made=+parts[1]+2*+parts[2];
  const g=[...recipeList.matchAll(/(\d+)\s?g/g)].map(m=>+m[1]);
  expect(g.reduce((x,y)=>x+y,0)).toBe(made); // made = each dough + the jar
  await noOverflow(page);
 });
});

// 5: one ball, Margherita picked, then Dairy-free and Marinara: the fix asks which pizza to remove; the filter keeps the pick.
const one=(()=>{const s=JSON.parse(contemporary.bh_session_v1);s.numItems=1;s.pizzaParty=null;return {...contemporary,bh_session_v1:JSON.stringify(s)};})();
for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test(`${lang}: 5, different pizzas over the count: choose which to remove; a dietary filter keeps the pick and says so`,async({page})=>{
  await boot(page,{at:SGT('2026-12-17T10:30'),store:one,lang});
  await toSection(page,L(/^Recipe/,/^Recette/));
  await page.locator('[data-add-fillings]:visible').tap();
  const card=name=>page.getByRole('group',{name:new RegExp(`^${name}(?: · \\d+)?$`)});
  await card('Margherita').getByRole('button',{name:/^\+/}).tap();
  await page.locator('[data-filters-open]').tap();
  const filters=page.locator('[data-filter-sheet]');
  await filters.getByRole('button',{name:L('Dairy-free','Sans lactose')}).tap();
  await filters.getByRole('button',{name:L('Close','Fermer')}).first().tap();
  await expect(page.locator('[data-pizza-count]')).toContainText(L('1 selected pizza doesn’t match this filter','1 pizza choisie ne correspond pas à ce filtre'));
  await card('Marinara').getByRole('button',{name:/^\+/}).tap();
  const fix=page.locator('[data-fix-over-pick]');
  await expect(fix).toHaveText(L(/^Remove 1 pizza/,/^Retirer 1 pizza/));
  await fix.tap();
  const sheet=page.getByRole('dialog',{name:L('Choose which pizza to remove','Choisissez la pizza à retirer')});
  await expect(sheet).toBeVisible();
  await expect(sheet).toContainText('Margherita');await expect(sheet).toContainText('Marinara');
  // Both are still picked: nothing was removed for the baker.
  const picks=s=>Object.values(s?.pizzaParty?.qtys??{}).reduce((a,b)=>a+b,0);
  await expect.poll(async()=>picks(await stored(page))).toBe(2);
  await sheet.getByRole('button',{name:/^− Margherita/}).tap();
  await expect.poll(async()=>Object.keys((await stored(page))?.pizzaParty?.qtys??{})).toEqual(['marinara']);
  await expect(page.locator('[data-pick-announce]')).not.toContainText(/2 of 1|2 sur 1/);
  await noOverflow(page);
 });
}

// 7: a Simple pizza in the assumed home oven: the Recipe's line under the title points to Customize (round 71 put it on the
// guide's preheat step, after the dough is made); one line at 320 px in French. Fixture r67-roman.json (Simple, home oven).
const roman=fixture('r67-roman.json');
for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test(`${lang}: 7, the pizza-oven pointer is the Recipe's quiet line, before any dough`,async({page})=>{
  await boot(page,{at:SGT('2026-12-15T22:38'),store:roman,lang});
  if(!(await page.locator('[data-recipe-plan]:visible').count()))await toSection(page,L(/^Recipe/,/^Recette/));
  await page.locator('[data-why-recipe]:not([open]) summary').first().tap().catch(()=>{}); /* round 73 (1): the line sits inside "Why this recipe?" */
  const line=page.locator('[data-recipe-guard]');
  await expect(line).toHaveText(L('Using a pizza oven? Customize','Un four à pizza\u00a0? Personnaliser'));
  const box=await line.boundingBox();expect(box.height).toBeLessThan(30); // one line
  const link=line.locator('[data-oven-customize]');
  expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await noOverflow(page);
  await toSection(page,L(/^Baking/,/^Cuisson/));
  await expect(page.locator('[data-oven-customize]')).toHaveCount(0);
 });
}

// 6: a returning baker who chose a tabletop pizza oven and a stand mixer: a new Simple bake plans with them, and the Recipe's
// line names the oven ("Tabletop pizza oven · …"); a fresh profile still plans in the home oven by hand.
for(const [name,last] of [['returning',{ovenPizza:'pizza_oven',mixer:'stand',yeast:'active_dry',kitchenTemp:24,fridgeTemp:6}],['fresh',null]]){
 test(`en: 6, Simple plans with the baker's chosen equipment (${name})`,async({page})=>{
  await page.clock.install({time:new Date(SGT('2026-12-17T09:00'))});
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.addInitScript(([last])=>{if(sessionStorage.getItem('seeded'))return;sessionStorage.setItem('seeded','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');localStorage.setItem('bh_profile_v1',JSON.stringify({version:1,weekdayAsked:true}));if(last)localStorage.setItem('bh_last_equipment_v1',JSON.stringify(last));},[last]);
  await page.goto('/');
  await page.getByRole('button',{name:/^Pizza/}).first().tap();
  await page.getByRole('button',{name:/^Classic Neapolitan/}).first().tap();
  await page.locator('.bh-style-confirm [data-bh-forward]').tap();
  const generate=page.getByRole('button',{name:/^Generate my recipe/});
  const time=page.getByLabel('Bake date and time',{exact:true});
  for(let i=0;i<6&&!(await time.isVisible());i++){await page.locator('[data-bh-forward]:visible').first().tap();await page.waitForTimeout(300);}
  await time.fill('2026-12-18T19:30');await time.blur();
  await page.evaluate(()=>window.dispatchEvent(new Event('touchmove'))); // the reader's first scroll (custom-equipment.spec)
  await generate.tap();
  const sheet=page.locator('[data-decision-sheet]');
  if(await sheet.locator('[data-simple-keep-all], [data-simple-keep]').count())await sheet.locator('[data-simple-keep-all], [data-simple-keep]').first().tap();
  await expect.poll(async()=>(await stored(page))?.recipeGenerated??false,{timeout:20000}).toBe(true);
  const s=await stored(page);
  await page.locator('[data-why-recipe]:not([open]) summary').first().tap().catch(()=>{}); /* round 73 (1): the line sits inside "Why this recipe?" */
  if(last){expect(s.ovenType).toBe('pizza_oven');expect(s.mixerType).toBe('stand');expect(s.yeastType).toBe('active_dry');
   await expect(page.locator('[data-recipe-guard]')).toContainText(/^Tabletop pizza oven|^Pizza oven/);}
  else{expect(s.ovenType).toBe('home_oven_standard');expect(s.mixerType).toBe('hand');expect(s.yeastType).toBe('instant');
   await expect(page.locator('[data-recipe-guard]')).toHaveText('Using a pizza oven? Customize');}
 });
}
