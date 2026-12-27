// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path');
// 28 Dec 2026, round 122 (CLAUDE.md): a sourdough loaf just made. "Change times" shows its plan; a bake moved and not applied
// still asks for the update after a reload, and "Keep" brings the whole old plan back, its starter steps too. EN/FR.
test.use({serviceWorkers:'block',actionTimeout:20000,timezoneId:'Asia/Singapore'});
const SHOTS=process.env.R122_SHOTS;
const shot=async(page,name)=>{if(SHOTS)await page.screenshot({path:path.join(SHOTS,`${name}-${page.viewportSize().width}.png`)});};
void fs;
const session=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const noOverflow=async page=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
for(const fr of [false,true]){const L=(en,f)=>fr?f:en,lang=L('en','fr');test.describe(lang,()=>{
 test.use({locale:L('en-SG','fr-FR')});
 test('a loaf just made: Change times has its plan; an unapplied bake time survives a reload as a change, and Keep restores the plan',async({page})=>{
  test.setTimeout(240000);
  await page.clock.install({time:new Date('2027-01-07T12:00:00Z')});
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.addInitScript(()=>{if(location.protocol!=='about:'&&!localStorage.getItem('bh_pointers_v1'))localStorage.setItem('bh_pointers_v1','all');});
  await page.goto(fr?'/fr':'/');
  const btn=async(n,w=900)=>{await page.getByRole('button',{name:n}).filter({visible:true}).first().tap();await page.waitForTimeout(w);};
  await btn(L(/bread/i,/pain/i));await btn(L(/Sourdough loaf/,/Pain au levain/));
  const range=page.locator('input[type=range]:visible').first();
  for(let i=0;i<4&&!await range.count();i++)await btn(/→/);
  await range.fill('28');await btn(/→/);await btn(L('In the fridge',/Au (?:frigo|réfrigérateur)/));await btn(/→/);
  const at=page.locator('input[type=datetime-local]:visible').first();await at.fill('2027-01-10T11:00');await at.blur();await page.waitForTimeout(4000);
  await page.locator('[data-generate-recipe]').tap();
  await expect.poll(async()=>(await session(page))?.recipeGenerated,{timeout:60000}).toBe(true);
  await expect(page.locator('[data-change-times]:visible').first()).toBeVisible({timeout:30000});
  const made=await session(page),feeds=s=>(s.starterEvents??[]).filter(e=>e.kind==='pre_mix').map(e=>+new Date(e.time));
  await page.locator('[data-change-times]:visible').first().tap();
  await expect(page.getByText(L('Final feed','Rafraîchi final'),{exact:true}).filter({visible:true}).first()).toBeVisible({timeout:30000});
  await expect(page.getByText(L('Start Dough','Pétrir la pâte'),{exact:true}).filter({visible:true}).first()).toBeVisible();
  await noOverflow(page);await shot(page,`change-times-${lang}`);
  expect((await session(page)).startTime).toBe(made.startTime);
  // A day later, not applied, the app closed.
  await at.fill('2027-01-11T11:00');await at.blur();
  await expect.poll(async()=>(await session(page)).protocolStale,{timeout:60000}).toBe(true);
  await page.waitForTimeout(3000);await page.reload();
  await expect(page.getByRole('button',{name:L(/^Update recipe/,/^Mettre à jour la recette/)}).filter({visible:true}).first()).toBeVisible({timeout:30000});
  await page.waitForTimeout(2000);expect((await session(page)).protocolStale).toBe(true);
  // Kept: the plan as it was made, the final feed before its mix.
  await page.locator('.bh-bake-navigator-trigger:visible').first().tap();await page.getByRole('dialog').getByRole('button',{name:L(/^Recipe/,/^Recette/)}).first().tap();
  const keep=page.locator('[data-stale-keep]:visible');
  if(await keep.count())await keep.tap();
  else{await page.locator('.bh-bake-navigator-trigger:visible').first().tap();await page.getByRole('dialog').getByRole('button',{name:L(/^Preparation/,/^Préparation/)}).first().tap();}
  await expect.poll(async()=>(await session(page)).eatTime,{timeout:30000}).toBe(made.eatTime);
  const back=await session(page);
  expect(back.startTime).toBe(made.startTime);expect(feeds(back)).toEqual(feeds(made));expect(feeds(back).at(-1)).toBeLessThan(back.startTime);
  expect(back.protocolStale??false).toBe(false);
  await noOverflow(page);await shot(page,`kept-${lang}`);
 });
});}
