// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path');
// 28 Dec 2026, round 122 (CLAUDE.md): a sourdough loaf just made. "Change times" shows its plan; a bake moved and not applied
// still asks for the update after a reload, and "Keep" brings the whole old plan back, its starter steps too. EN/FR.
test.use({serviceWorkers:'block',actionTimeout:20000,timezoneId:'Asia/Singapore'});
const {resumeToRecipe}=require('./home-entry.cjs');
const SHOTS=process.env.R122_SHOTS;
const shot=async(page,name)=>{if(SHOTS)await page.screenshot({path:path.join(SHOTS,`${name}-${page.viewportSize().width}.png`)});};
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

// Round 122 (persona 3): a poolish bake reopened. The first new quantity opens the recipe (it opened the bake time); once the
// poolish is made, the quantity's button says why only the time can change.
const Z=s=>Date.parse(s+'Z');
const poolish={version:1,savedAt:Z('2026-11-20T17:00'),tab:'custom',bakeType:'bread',bakeName:'',mixerType:'hand',yeastType:'fresh',humidity:'normal',fridgeTemp:6,
 flourBlend:{flour1:'bread',flour2:null,ratio1:100},flourChosen:true,prefermentType:'poolish',prefermentFlourPct:20,prefOffsetH:11.25,prefGoesInFridge:false,poolishStorage:'room',
 flourInFridge:false,modeChosen:true,qtyChosen:true,prefermentChosen:true,customKitchenConfirmed:true,styleKey:'baguette',numItems:2,itemWeight:250,
 ovenType:'home_oven_stone_bread',kitchenTemp:20,startTime:Z('2026-11-21T17:15'),eatTime:Z('2026-11-22T09:00'),blocks:[],
 confirmedSettings:['oven=home_oven_stone_bread','mixer=hand','yeast=fresh','climate=20'],
 recipeGenerated:true,activeStep:99,advancedStep:99,highestStep:99,advancedHighestStep:99,setupOverview:false,activeTab:'plan'};
for(const fr of [false,true]){const L=(en,f)=>fr?f:en;test.describe('poolish '+L('en','fr'),()=>{
 test.use({locale:L('en-SG','fr-FR'),timezoneId:'Europe/Paris'});
 const open=async(page,s,at)=>{
  await page.clock.install({time:new Date(at)});
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.addInitScript(x=>{if(location.protocol==='about:'||sessionStorage.getItem('pp'))return;sessionStorage.setItem('pp','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');localStorage.setItem('bh_session_v1',JSON.stringify(x));},s);
  await page.goto(fr?'/fr':'/');await resumeToRecipe(page);
  await expect(page.locator('[data-whole-dough]')).toBeVisible({timeout:30000});
 };
 const qtyButton=page=>page.getByRole('button',{name:L(/^Edit choices: /,/^Modifier mes choix\s*:/)}).filter({visible:true}).first();
 test('the first new quantity after reopening goes to the recipe',async({page})=>{
  // The bake persona 3 made from scratch (contemporary Neapolitan, 6 balls, poolish in the fridge), as saved.
  await open(page,JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/r122-poolish.json'),'utf8')),Z('2027-01-13T12:05'));
  await qtyButton(page).tap();
  const q=page.locator('input[type=number]:visible').first();await q.fill('8');await q.blur();
  await page.getByRole('button',{name:L(/^Update recipe/,/^Mettre à jour la recette/)}).filter({visible:true}).first().tap();
  await expect(page.locator('[data-whole-dough]')).toBeVisible({timeout:30000});
  await expect.poll(async()=>(await session(page)).numItems).toBe(8);
  await expect(page.locator('[data-bake-question]:visible')).toHaveCount(0);
 });
 test('a made poolish says why the quantity stays',async({page})=>{
  const at=Z('2026-11-21T06:00');
  await open(page,poolish,Z('2026-11-21T06:05'));
  // The poolish step ticked in Preparation, then back on the Recipe.
  const nav=async name=>{await page.locator('.bh-bake-navigator-trigger').tap();await page.getByRole('navigation',{name:L('Your bake','Votre fournée'),exact:true}).getByRole('button').filter({hasText:name}).first().tap();await page.waitForTimeout(1200);};
  await nav(L('Preparation','Préparation'));await page.locator('[data-step-done]:visible').first().tap();
  await expect.poll(async()=>(await session(page)).execution?.method,{timeout:20000}).toBe('poolish');
  await nav(L('Recipe','Recette'));
  await qtyButton(page).tap();
  await expect(page.locator('[data-made-for]:visible')).toHaveText(L('The poolish is made for 2 baguettes, so only the bake time can still change.','Le poolish est fait pour 2 baguettes : seule l’heure de cuisson peut encore changer.'));
  await shot(page,'made-for-'+L('en','fr'));await noOverflow(page);
 });
});}

