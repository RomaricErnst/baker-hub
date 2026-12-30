// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path');

// 28 Dec 2026, round 120 part C (CLAUDE.md), from the bakers of round 119. (C1) A recipe just made is never "changed";
// (C2) the starter and salt follow the flour and water; (C3) a flour's card says when it would shorten the plan.
test.use({serviceWorkers:'block',actionTimeout:20000});
const fixture=f=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',f),'utf8'));
const SHOTS=process.env.R120_SHOTS;
const shot=async(page,name)=>{if(SHOTS)await page.screenshot({path:path.join(SHOTS,`${name}-${page.viewportSize().width}.png`)});};
const noOverflow=async page=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
const session=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const nav=async(page,name)=>{await page.locator('.bh-bake-navigator-trigger:visible').first().tap();await page.getByRole('dialog').getByRole('button',{name}).first().tap();await expect(page.getByRole('dialog')).toHaveCount(0);};
async function open(page,store,at,fr,name){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([s])=>{if(location.protocol==='about:'||sessionStorage.getItem('r120c'))return;sessionStorage.setItem('r120c','1');localStorage.clear();for(const [k,v] of Object.entries(s))localStorage.setItem(k,v);},[store]);
 await page.goto(fr?'/fr':'/');
 if(!name)return;
 const card=page.locator('button:visible').filter({hasText:name}).first(),trigger=page.locator('.bh-bake-navigator-trigger:visible').first();
 await expect(card.or(trigger).first()).toBeVisible();if(!await trigger.isVisible())await card.tap();await expect(trigger).toBeVisible();
}

test.describe('C1',()=>{
 test.use({locale:'en-SG',timezoneId:'Asia/Singapore'});
 test('a new Customized sourdough pizza opens as made, never "You changed your choices"',async({page})=>{
  test.setTimeout(180000);
  await open(page,{bh_pointers_v1:'all'},'2027-01-07T12:00:00Z',false);
  const btn=async n=>{await page.getByRole('button',{name:n}).filter({visible:true}).first().tap();await page.waitForTimeout(700);};
  await page.getByRole('button',{name:/pizza/i}).first().tap();await btn('Sourdough pizza');await btn(/→/);await btn(/→/);
  await page.locator('input[type=range]:visible').first().fill('28');await btn(/→/);await btn('In the fridge');await btn(/Bake time →/);
  const at=page.locator('input[type=datetime-local]:visible').first();await at.fill('2027-01-09T19:30');await at.blur();await page.waitForTimeout(5000);
  await btn(/Customize my bake/);
  const stone=page.getByText('Home oven + stone or steel').filter({visible:true});
  for(let i=0;i<7&&!await stone.count();i++){const c=page.getByRole('button',{name:/Customize my bake/}).filter({visible:true});if(await c.count())await c.first().tap();else await btn(/→/);await page.waitForTimeout(1500);}
  await stone.first().tap();await btn(/Kneading →/);await page.getByText(/by hand/i).filter({visible:true}).first().tap();await btn(/→/);
  await btn(/^Caputo Saccorosso/);await page.waitForTimeout(1500);await btn(/Starter →/);await page.waitForTimeout(1500);await btn('4–5 days ago');await btn('Active & healthy');await btn(/Fine-tune →/);await page.waitForTimeout(2000);await btn(/Create my recipe/);
  await expect.poll(async()=>(await session(page))?.recipeGenerated,{timeout:60000}).toBe(true);
  await page.waitForTimeout(4000);
  await expect(page.getByText('You changed your choices').filter({visible:true})).toHaveCount(0);
  await expect(page.locator('[data-stale-card]')).toHaveCount(0);
  expect((await session(page)).protocolStale??false).toBe(false);
  // The baker's own change still says so: the rule ends with the first touch.
  await nav(page,/^My choices/);await page.getByRole('button',{name:'Edit: Quantity'}).tap();
  const qty=page.locator('input[type=number]:visible, input[inputmode=numeric]:visible').first();await qty.fill('5');await qty.blur();
  await expect(page.getByRole('button',{name:/^Update recipe/}).filter({visible:true}).first()).toBeVisible();
 });
});

for(const fr of [false,true]){const L=(en,f)=>fr?f:en,lang=L('en','fr');test.describe(lang,()=>{
 test.describe('C2',()=>{
  test.use({locale:L('en-GB','fr-FR'),timezoneId:'Europe/London'});
  test('flour and water ticked: the button is the starter and salt, and its page opens on that moment',async({page})=>{
   await open(page,JSON.parse(JSON.stringify(fixture('r117-weekday-loaf.json').fed)),'2027-01-12T18:47:00Z',fr,/Sourdough loaf|Pain au levain/);
   await nav(page,L(/^Preparation/,/^Préparation/));
   await page.locator('.bh-done-host button:visible, .bh-done-host input:visible').first().tap();
   const next=page.locator('[data-step-mix-add]:visible');
   await expect(next).toContainText(L('Add starter and salt','Levain et sel'));await expect(next).toContainText(L('7:15pm','19h15'));
   await expect(page.locator('[data-step-next]:visible')).toHaveCount(0);
   await noOverflow(page);await shot(page,`c2-ticked-${lang}`);
   await next.tap();
   const weigh=page.getByText(L(/^Mix the flour and water\./,/^Mélangez la farine et l’eau\./)).filter({visible:true}); // round 135: the page's first step ("Weigh the ingredients above." is gone for one batch)
   await expect(page.locator('[data-mix-add]:visible')).toBeVisible();await expect(weigh).toHaveCount(0);
   await expect(page.getByText(L(/^At 7:15pm, add the ripe starter and salt/,/^À 19h15, ajoutez le levain mûr et le sel/)).filter({visible:true}).first()).toBeVisible();
   await noOverflow(page);await shot(page,`c2-add-${lang}`);
   // Back to the flour and water, whole again.
   await page.locator('[data-step-prev]:visible').tap();await expect(weigh.first()).toBeVisible();await expect(next).toBeVisible();
   // At its time the page is that moment by itself; its tap leads to the first fold.
   await page.clock.setSystemTime(new Date('2027-01-12T19:16:00Z'));await page.reload();
   const card=page.locator('button:visible').filter({hasText:/Sourdough loaf|Pain au levain/}).first(),add=page.locator('[data-mix-add]:visible');
   await expect(card.or(add).first()).toBeVisible();if(!await add.count())await card.tap();
   await expect(add).toBeVisible();await expect(weigh).toHaveCount(0);
   await add.tap();
   // Round 121: the kneading after the rest is the next moment, never the first fold.
   await expect(next).toContainText(L('Knead','Pétrir'));await noOverflow(page);await shot(page,`knead-next-${lang}`);
   await next.tap();await expect(add).toContainText(L('Kneading done','Pétrissage terminé'));
   await expect(page.getByText(L(/^Knead by hand until smooth/,/^Pétrissez à la main jusqu/)).filter({visible:true}).first()).toBeVisible();
   await expect(page.getByText(L(/^At 7:15pm, add the ripe/,/^À 19h15, ajoutez le levain/)).filter({visible:true})).toHaveCount(0);
   await noOverflow(page);await shot(page,`knead-${lang}`);
   await add.tap();await expect(page.locator('[data-step-next]:visible')).toContainText(L('Fold 1','Rabat 1'));
  });
 });
 test.describe('C3',()=>{
  test.use({locale:L('en-US','fr-CA'),timezoneId:'America/New_York'});
  test('a weaker flour that shortens the plan says so, with the hours the updated plan has',async({page})=>{
   test.setTimeout(120000);
   await open(page,fixture('r120-ny-custom.json'),'2027-01-08T23:20:00Z',fr,/New York|new-yorkaise/i);
   await nav(page,L(/^My choices/,/^Mes choix/));
   await page.getByRole('button',{name:L('Edit: Flour','Modifier : Farine')}).or(page.getByRole('button',{name:/^Modifier.*Farine/})).first().tap();
   const bag=page.getByRole('button',{name:/^King Arthur.*All-Purpose Flour/}).filter({visible:true}).first();
   await page.locator('input[type=search]:visible').first().fill('King Arthur All-Purpose');
   await expect(bag).toBeVisible();
   await expect(page.getByText(L(/^Would shorten your plan · fridge 19\u00a0h, not 21\u00a0h\u00a015$/,/^Raccourcirait votre planning · frigo 19\u00a0h au lieu de 21\u00a0h\u00a015$/)).filter({visible:true}).first()).toBeVisible();
   await noOverflow(page);await shot(page,`c3-cards-${lang}`);
   await bag.tap();
   await page.getByRole('button',{name:L(/^Update recipe/,/^Mettre à jour la recette/)}).filter({visible:true}).last().tap();
   await expect(page.getByText(L(/to suit your flour · fridge 19 h/,/pour convenir à votre farine · frigo 19 h/)).first()).toBeVisible({timeout:30000});
  });
 });
});}
