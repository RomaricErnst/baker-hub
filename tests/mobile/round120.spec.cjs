// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path');

// 27 Dec 2026, round 120 (CLAUDE.md): the starter pages. (A1) Undo of a late feed; (A2) a starter fallen back and fed again
// moves the plan; (A3) one "Update recipe". The weekday loaf at 19 °C of round 117. EN/FR; the suite's widths.
test.use({serviceWorkers:'block',timezoneId:'Europe/London',actionTimeout:20000});
const F=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','r117-weekday-loaf.json'),'utf8'));
const SHOTS=process.env.R120_SHOTS;
const shot=async(page,name)=>{if(SHOTS)await page.screenshot({path:path.join(SHOTS,`${name}-${page.viewportSize().width}.png`)});};
const noOverflow=async page=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
const session=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const nav=async(page,name)=>{await page.locator('.bh-bake-navigator-trigger:visible').first().tap();await page.getByRole('dialog').getByRole('button',{name}).first().tap();await expect(page.getByRole('dialog')).toHaveCount(0);};
async function enter(page){
 const card=page.locator('button:visible').filter({hasText:/Sourdough loaf|Pain au levain/}).first(),trigger=page.locator('.bh-bake-navigator-trigger:visible').first();
 await expect(card.or(trigger).first()).toBeVisible();if(!await trigger.isVisible())await card.tap();await expect(trigger).toBeVisible();
}
async function open(page,store,at,fr){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([s])=>{if(location.protocol==='about:'||sessionStorage.getItem('r120'))return;sessionStorage.setItem('r120','1');localStorage.clear();for(const [k,v] of Object.entries(s))localStorage.setItem(k,v);},[F[store]]);
 await page.goto(fr?'/fr':'/');await enter(page);
}
const plan=s=>[s.startTime,s.eatTime,s.lastFedTime,s.lastFedAge,s.simpleStarterAnswer,s.starterLocation,s.starterEvents];

for(const fr of [false,true]){const L=(en,f)=>fr?f:en,lang=L('en','fr');test.describe(lang,()=>{
 test.use({locale:L('en-GB','fr-FR')});

 test('A1: a late feed done just now, then Undo: the plan is as it was, after a reload too',async({page})=>{
  await open(page,'plan','2027-01-11T20:40:00Z',fr);
  await nav(page,L(/^Preparation/,/^Préparation/));
  const before=plan(await session(page));
  const now=page.locator('[data-late-now]:visible');
  await now.tap();
  await expect.poll(async()=>(await session(page)).starterFeedRecords?.length??0).toBe(1);
  await page.locator('.bh-step-done:visible').last().tap();
  await expect(now).toBeVisible();
  await expect.poll(async()=>(await session(page)).starterFeedRecords?.length??0).toBe(0);
  expect(plan(await session(page))).toEqual(before);
  await page.waitForTimeout(2500);await page.reload();await enter(page);
  await expect(now).toBeVisible();expect(plan(await session(page))).toEqual(before);
  await noOverflow(page);await shot(page,`a1-undone-${lang}`);
 });

 test('A2: already falling, fed again: the bakes that fit from this feed, never the old plan',async({page})=>{
  test.setTimeout(120000);
  await open(page,'fed','2027-01-12T18:47:00Z',fr);
  await page.getByRole('button',{name:L(/^Previous step/,/^Étape précédente/)}).first().tap();
  await page.getByRole('button',{name:L('Flat or falling','Plat ou retombé')}).tap();
  const again=page.locator('[data-starter-fed-again]:visible');
  await expect(again).toHaveText(L('I’ve just fed it again','C’est fait, rafraîchi à l’instant'));
  await noOverflow(page);await shot(page,`a2-ask-${lang}`);
  await again.tap();
  await expect(page.locator('[data-simple-decision]:visible').first()).toContainText(L(/Thu 14 Jan/,/jeu\. 14 janv\./i),{timeout:60000});
  await expect(page.locator('[data-plan-still-fits]')).toHaveCount(0);
  const s=await session(page);expect(s.starterFeedRecords).toHaveLength(2);expect(s.lastFedAge).toBe('today');
  await noOverflow(page);await shot(page,`a2-after-${lang}`);
  // Round 123 (p2): the new day tapped and not applied: Preparation waits for the update, never the old day's mix.
  await page.locator('[data-simple-decision]:visible button').filter({hasText:L(/14 Jan/,/14 janv/i)}).first().tap();
  await expect.poll(async()=>(await session(page)).eatTime,{timeout:60000}).toBeGreaterThan(Date.parse('2027-01-14T00:00:00Z'));
  await page.waitForTimeout(2500);
  const stays=async()=>{
   await nav(page,L(/^Preparation/,/^Préparation/));
   await expect(page.locator('[data-stale-card]:visible')).toBeVisible();
   await expect(page.locator('[data-stale-keep]:visible')).toHaveCount(0);
   await expect(page.locator('section[data-direct-step]:visible')).toHaveCount(0);
   expect((await session(page)).eatTime).toBeGreaterThan(Date.parse('2027-01-14T00:00:00Z'));
  };
  await stays();await page.waitForTimeout(2500);await page.reload();await enter(page);await stays();
  await noOverflow(page);await shot(page,`a2-waits-${lang}`);
 });

 test('A3: another starter answer, Update recipe once: the recipe is updated',async({page})=>{
  await open(page,'plan','2027-01-11T12:50:00Z',fr);
  await nav(page,L(/^My choices/,/^Mes choix/));
  await page.getByRole('button',{name:L(/^Customize/,/^Personnaliser/)}).first().tap();
  await page.locator('.bh-step-actions:visible').getByRole('button',{name:L('Previous step','Étape précédente'),exact:true}).tap();
  await page.getByRole('button',{name:L(/^Edit: .*starter/i,/^Modifier.*levain/i)}).first().tap();
  await page.getByRole('button',{name:L('4–5 days ago','Il y a 4–5 jours')}).tap();
  await page.getByRole('button',{name:L('Update recipe','Mettre à jour la recette')}).last().tap();
  await expect.poll(async()=>(await session(page)).activeTab,{timeout:30000}).not.toBe('setup');
  await page.waitForTimeout(1500);
  await expect(page.locator('[data-stale-card]')).toHaveCount(0);
  // The save follows the page (a busy machine writes it later than 1.5 s).
  await expect.poll(async()=>(await session(page)).protocolStale??false,{timeout:15000}).toBe(false);
  expect((await session(page)).lastFedAge).toBe('days45');
  await noOverflow(page);await shot(page,`a3-updated-${lang}`);
 });

 test('B: at 19 °C, dinner between two working days: the loaf rises overnight with less starter, shaped before work',async({page})=>{
  test.setTimeout(120000);
  await open(page,'plan','2027-01-11T12:50:00Z',fr);
  await nav(page,L(/^Recipe/,/^Recette/));
  await expect(page.locator('[data-overnight-rise]')).toHaveCount(0);
  await page.locator('[data-summary-time]:visible').first().tap();
  await page.locator('input[type=datetime-local]:visible').first().fill('2027-01-13T20:30');
  await expect.poll(async()=>(await session(page)).autoStarterPct,{timeout:60000}).toBe(15);
  await page.getByRole('button',{name:L(/^Update recipe/,/^Mettre à jour la recette/)}).last().tap();
  const line=page.locator('[data-overnight-rise]:visible');
  await expect(line).toHaveText(L('Rises overnight on the counter, with less starter.','Pousse toute la nuit hors du frigo, avec moins de levain.'),{timeout:30000});
  await expect(page.locator('[data-cool-kitchen-note]')).toHaveCount(0);
  await expect(page.getByText(L('6:30am','6h30')).filter({visible:true}).first()).toBeVisible();
  await line.scrollIntoViewIfNeeded();await noOverflow(page);await shot(page,`b-recipe-${lang}`);
  const made=plan(await session(page));
  // The same plan after a reload and with the bake time opened again.
  await page.waitForTimeout(2500);await page.reload();await enter(page);await nav(page,L(/^Recipe/,/^Recette/));
  await expect(line).toBeVisible();
  await page.locator('[data-summary-time]:visible').first().tap();await page.waitForTimeout(3000);
  await expect(page.locator('[data-simple-decision]')).toHaveCount(0);
  const s=await session(page);expect(plan(s)).toEqual(made);expect(s.autoStarterPct).toBe(15);expect(s.protocolStale??false).toBe(false);
  await noOverflow(page);
 });
});}
