// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path');

// 27 Dec 2026, round 117 (S) (CLAUDE.md): a weekday sourdough loaf at 19 °C (fridge starter, mix Tue 6:45pm, bake Wed 8:15pm).
// Key times never follow the clock; a look at Customize leaves the plan alone; "Adjust the plan" never calls the plan too
// late; a late fold states no time; one sentence for a dough that has not risen at bedtime. EN/FR; the suite's widths.
test.use({serviceWorkers:'block',timezoneId:'Europe/London',actionTimeout:20000});
const F=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','r117-weekday-loaf.json'),'utf8'));
const SHOTS=process.env.R117S_SHOTS;
const shot=async(page,name)=>{if(SHOTS)await page.screenshot({path:path.join(SHOTS,`${name}-${page.viewportSize().width}.png`)});};
const noOverflow=async page=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
const session=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const nav=async(page,name)=>{await page.locator('.bh-bake-navigator-trigger:visible').first().tap();await page.getByRole('dialog').getByRole('button',{name}).first().tap();await expect(page.getByRole('dialog')).toHaveCount(0);};
async function open(page,store,at,fr){
 await page.goto('about:blank');await page.clock.setSystemTime(new Date(at));await page.goto(fr?'/fr':'/');
 const card=page.locator('button:visible').filter({hasText:/Sourdough loaf|Pain au levain/}).first();
 const trigger=page.locator('.bh-bake-navigator-trigger:visible').first();
 await expect(card.or(trigger).first()).toBeVisible();
 if(!await trigger.isVisible())await card.tap();
 await expect(trigger).toBeVisible();
}
async function install(page,store,at,fr=false){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([s])=>{if(location.protocol==='about:'||sessionStorage.getItem('r117'))return;sessionStorage.setItem('r117','1');localStorage.clear();for(const [k,v] of Object.entries(s))localStorage.setItem(k,v);},[fr?JSON.parse(JSON.stringify(F[store]).replaceAll('Peak around 8:00pm','Pic vers 20h00')):F[store]]);
}

for(const fr of [false,true]){const L=(en,f)=>fr?f:en;test.describe(L('en','fr'),()=>{
 test.use({locale:L('en-GB','fr-FR')});

 test('W1: Key times keep the mix time and the feed while the baker mixes',async({page})=>{
  test.setTimeout(120000);
  await install(page,'fed','2027-01-12T18:50:00Z');
  for(const t of ['18:50','19:20','19:50','20:05']){
   await open(page,'fed',`2027-01-12T${t}:00Z`,fr);
   await nav(page,L(/^Recipe/,/^Recette/));
   const plan=page.locator('[data-recipe-plan]:visible').first();
   // The row's own time and words; the feed's row before it (7:30pm is Wednesday's preheat).
   await expect(plan).toContainText(L(/8:45pm\s*Final feed.*Tue 6:45pm\s*Flour \+ water/,/20h45\s*Rafraîchi final.*mar\. 18h45\s*Farine \+ eau/));
   if(t==='19:20')await shot(page,`w1-key-times-${L('en','fr')}`);
  }
  await noOverflow(page);
 });

 test('W2: Customize, then every step of its walk, changing nothing: the plan is as it was',async({page})=>{
  test.setTimeout(120000);
  await install(page,'plan','2027-01-11T12:50:00Z');
  await open(page,'plan','2027-01-11T12:50:00Z',fr);
  const before=await session(page);
  await nav(page,L(/^My choices/,/^Mes choix/));
  await page.getByRole('button',{name:L(/^Customize/,/^Personnaliser/)}).first().tap();
  for(const next of [L(/^Kneading/,/^Pétrissage/),L(/^Flour/,/^Farine/),L(/^Starter/,/^Levain/),L(/^Fine-tune/,/^Peaufiner/)]){
   const fwd=page.locator('[data-bh-forward]:visible').last();
   await expect(fwd).toHaveText(next);await expect(fwd).toBeEnabled();await fwd.tap();
  }
  await nav(page,L(/^Preparation/,/^Préparation/));
  await expect(page.locator('[data-stale-card]')).toHaveCount(0);
  await expect(page.locator('section[data-direct-step]:visible [data-direct-title]').first()).toHaveText(L(/starter out/i,/levain/i));
  await shot(page,`w2-preparation-${L('en','fr')}`);
  const after=await session(page);
  expect(after.protocolStale??false).toBe(false);
  expect(after.starterEvents).toEqual(before.starterEvents);
  expect([after.startTime,after.eatTime,after.lastFedTime]).toEqual([before.startTime,before.eatTime,before.lastFedTime]);
 });

 test('W3: the bake time opened while the flour and water rest: his own plan still fits, never "too late"',async({page})=>{
  test.setTimeout(90000);
  // The fixture was planned in English: its saved peak note in the page's language, as a bake planned in French has it.
  await install(page,'fed','2027-01-12T18:47:00Z',fr);
  await open(page,'fed','2027-01-12T18:47:00Z',fr);
  // Round 120 (A2): "Already falling" records a new feed now; the bake time is changed from the Recipe.
  await nav(page,L(/^Recipe/,/^Recette/));
  await page.locator('[data-summary-time]:visible').first().tap();
  // Round 128: the starter is ready, so the bake alone moves; the planner is one tap further.
  await page.locator('[data-remaining-more]:visible').tap();
  await expect(page.locator('[data-plan-still-fits]')).toHaveText(L('Your plan still fits: starter in at 7:15pm.','Votre planning tient toujours\u00a0: levain à 19h15.'),{timeout:20000});
  await expect(page.getByText(L(/too late for/,/trop tard pour/))).toHaveCount(0);
  await expect(page.locator('[data-simple-decision]')).toHaveCount(0);
  await expect(page.getByText(L(/Peak around Tue 8:00pm/,/Pic vers mar\. 20h00/)).first()).toBeVisible();
  await noOverflow(page);await shot(page,`w3-adjust-${L('en','fr')}`);
 });

 test('W4: a fold ticked half an hour late names no time; ticked on time it names the plan\'s',async({page})=>{
  test.setTimeout(90000);
  await install(page,'mixed','2027-01-12T21:46:00Z');
  await open(page,'mixed','2027-01-12T21:46:00Z',fr);
  await expect(page.locator('section[data-direct-step]:visible [data-direct-title]').first()).toHaveText(L('Fold 3','Rabat 3'));
  await page.locator('[data-fold-tick="fold-3"]:visible').tap();
  await expect(page.locator('[data-fold-tick="fold-3"]:visible')).toHaveText(L('FoldedUndo','Rabat faitAnnuler'));
  await shot(page,`w4-fold-${L('en','fr')}`);
  // Fold 4, on time: the plan's time, as before; a reload keeps both.
  await open(page,'mixed','2027-01-12T21:50:00Z',fr);
  await expect(page.locator('section[data-direct-step]:visible [data-direct-title]').first()).toHaveText(L('Fold 4','Rabat 4'));
  await page.locator('[data-fold-tick="fold-4"]:visible').tap();
  await expect(page.locator('[data-fold-tick="fold-4"]:visible')).toHaveText(L('Folded at 9:45pmUndo','Rabat fait à 21h45Annuler'));
 });

 test('S2: at the bedtime fridge step, what to do when the dough has not risen',async({page})=>{
  await install(page,'mixed','2027-01-12T22:31:00Z');
  await open(page,'mixed','2027-01-12T22:31:00Z',fr);
  await expect(page.locator('[data-slow-rise]:visible')).toHaveText(L('No visible rise yet? Chill it anyway, then leave it out for 2 hours before shaping and bake later.','Rien n’a gonflé\u00a0? Au frigo quand même, puis laissez-la 2\u00a0h dehors avant de façonner et enfournez plus tard.'));
  await noOverflow(page);await shot(page,`s2-fridge-${L('en','fr')}`);
 });
});}
