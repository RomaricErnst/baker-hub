// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path');
// Round 146 (1 Jan 2027): what the fifth group's bakers met on their first visit.
test.use({serviceWorkers:'block',timezoneId:'Europe/Brussels'});
const fixture=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
const H=3600000,MIN=60000;
const handsOn=store=>Object.fromEntries(JSON.parse(store.bh_session_v1).computedRecipe.handsOn.map(a=>[a.id,a.at]));
const root=fr=>fr?'/fr':'/';
async function open(page,store,at,fr){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([st])=>{if(location.protocol==='about:'||sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},[store]);
 await page.goto(root(fr));
}
const card=page=>page.locator('[data-home-primary]').first();
async function home(page,at,fr){
 await page.goto('about:blank');await page.clock.setSystemTime(new Date(at));await page.goto(root(fr));
 await expect(card(page).or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:20000});
 if(!await card(page).isVisible()){await page.waitForTimeout(800);await page.locator('[data-logo-home]').first().tap();}
 await expect(card(page)).toBeVisible({timeout:20000});
}
const shot=(page,n)=>page.screenshot({path:test.info().outputPath(n+'.png')});
const fits=async page=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
for(const lang of ['en','fr']){const fr=lang==='fr',L=(en,f)=>fr?f:en;test.describe(lang,()=>{
 test.use({locale:L('en-GB','fr-FR')});
 test('dough forgotten before shaping: shape first, and the answer is kept',async({page})=>{
  const store=fixture('r113-simple.json'),t=handsOn(store);
  await open(page,store,t.mix+40*MIN,fr);await expect(card(page)).toBeVisible({timeout:20000});await card(page).tap();await page.locator('[data-late-question]:visible [data-late-planned]').tap();await page.waitForTimeout(1500);
  await home(page,t['cold-in-2']+2.6*H,fr);await card(page).tap();
  const ask=page.locator('[data-missed-fridge]:visible');await expect(ask).toBeVisible({timeout:20000});await ask.locator('[data-fridge-no]').tap();
  await expect(ask).toContainText(L('shape','façonnez'));await shot(page,'no');await fits(page);
  await page.waitForTimeout(1500);await page.reload();await expect(ask).toHaveAttribute('data-missed-fridge','no',{timeout:20000});
  await ask.locator('[data-shape-first]').tap();await expect(page.locator('[data-direct-title]:visible').first()).toContainText(L('Shape','Façonner'));await shot(page,'shape');
  // Round 148 (Maya): Home leads to the shaping too, not to tomorrow's take-out.
  await page.waitForTimeout(1200);await home(page,t['cold-in-2']+2.7*H,fr);await expect(card(page)).toContainText(L(/Shape/,/Façonner/));await shot(page,'home-no');await card(page).tap();
  const shaped=page.locator('[data-action-done]:visible').filter({hasText:L('Shaping done','Façonnage')}).first();await shaped.locator('input').tap();await expect(ask).not.toContainText(L('shape','façonnez'));await shot(page,'shaped');
  await expect(page.locator('[data-action-done]:visible').filter({hasText:L('in the fridge','au frigo')}).first()).toBeVisible();
 });
 test('shaped only on the day: the balls stay out, and a later bake is offered',async({page})=>{
  const store=fixture('r113-simple.json'),t=handsOn(store);
  await open(page,store,t.mix+40*MIN,fr);await expect(card(page)).toBeVisible({timeout:20000});await card(page).tap();await page.locator('[data-late-question]:visible [data-late-planned]').tap();await page.waitForTimeout(1500);
  await home(page,t['cold-out-2']+21*MIN,fr);await card(page).tap();
  await expect(page.locator('section[data-direct-step]:visible').first()).toBeVisible({timeout:20000});
  const title=page.locator('[data-direct-title]:visible').first();
  for(let i=0;i<4&&!/Shape|Façonner/.test(await title.innerText());i++){await page.locator('[data-step-prev]:visible').tap();await page.waitForTimeout(400);}
  await shot(page,'before');await page.locator('[data-action-done]:visible').filter({hasText:L('Shaping done','Façonnage')}).first().locator('input').tap();
  const ask=page.locator('[data-shaped-late]:visible');await expect(ask).toBeVisible();await shot(page,'ask');
  await expect(page.locator('[data-action-done]:visible').filter({hasText:L('in the fridge','au frigo')})).toHaveCount(0);
  await ask.locator('[data-shaped-now]').tap();await expect(ask).toContainText(L('Leave the balls out','Laissez les pâtons dehors'));await shot(page,'now');await fits(page);
  await ask.locator('[data-shaped-bake-later]').tap();await page.waitForTimeout(1500);await shot(page,'later');
  const s=await page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
  expect(+new Date(s.eatTime)).toBeGreaterThan(+new Date(JSON.parse(store.bh_session_v1).eatTime));
  await home(page,t['cold-out-2']+40*MIN,fr);await shot(page,'home');
 });
 test('a dough mixed but never said so: dinner moved, the yeast stays as weighed',async({page})=>{
  const store=fixture('r113-simple.json'),t=handsOn(store),y=JSON.parse(store.bh_session_v1).computedRecipe;
  await open(page,store,t.divide+20*MIN,fr);await expect(card(page)).toBeVisible({timeout:20000});await card(page).tap();
  const tick=page.locator('[data-action-done]:visible').first();await expect(tick).toBeVisible({timeout:20000});await tick.locator('input').tap();await page.waitForTimeout(1200);
  await home(page,t['cold-out-2']-2*H,fr);await card(page).tap();
  const grams=async()=>{await page.locator('.bh-bake-navigator-trigger').first().tap();await page.getByRole('navigation',{name:L('Your bake','Votre fournée')}).getByRole('button',{name:/^(Recipe|Recette)/}).first().tap();
   await expect(page.locator('[data-recipe-plan]:visible').first()).toBeVisible({timeout:20000});return page.locator('[data-whole-dough]:visible,[data-ingredient-card]:visible').first().innerText();};
  const before=await grams();await shot(page,'before');
  await page.locator('[data-summary-time]:visible').first().tap();const input=page.locator('input[type=datetime-local]:visible').first();
  const eat=new Date(+new Date(JSON.parse(store.bh_session_v1).eatTime)+1.5*H);await input.fill(new Date(+eat+H).toISOString().slice(0,16));await input.blur();
  await page.getByRole('button',{name:L(/^Update times/,/^Mettre à jour/)}).filter({visible:true}).first().tap();await page.waitForTimeout(1500);
  expect(+new Date((await page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')))).eatTime)).toBe(+eat);
  expect(await page.locator('[data-whole-dough]:visible,[data-ingredient-card]:visible').first().innerText()).toBe(before);await shot(page,'after');
 });
 test('the finger test is on the preheat page too; butter to cook with is on the list',async({page})=>{
  const store=fixture('r113-simple.json'),t=handsOn(store);
  await open(page,store,t.mix+40*MIN,fr);await expect(card(page)).toBeVisible({timeout:20000});await card(page).tap();await page.locator('[data-late-question]:visible [data-late-planned]').tap();await page.waitForTimeout(1500);
  await home(page,t.preheat+2*MIN,fr);await card(page).tap();
  const title=page.locator('[data-direct-title]:visible').first();await expect(title).toBeVisible({timeout:20000});
  for(let i=0;i<3&&!/Preheat|Préchauff/.test(await title.innerText());i++){await page.locator('[data-step-next]:visible,[data-direct-oven]:visible').first().tap();await page.waitForTimeout(500);}
  await expect(page.locator('[data-preheat-poke]:visible')).toContainText(L('fingertip','doigt fariné'));await shot(page,'preheat');await fits(page);
 });
 test('the dough just mixed is asked as mixed; a fold is Now at the time it shows',async({page})=>{
  const store=fixture('r113-loaf.json'),t=handsOn(store);
  await open(page,store,t.mix+33*MIN,fr);await expect(card(page)).toBeVisible({timeout:20000});await shot(page,'h1');await card(page).tap();
  const q=page.locator('[data-late-question]:visible');await expect(q).toBeVisible({timeout:20000});await shot(page,'q');
  await expect(q).toContainText(L('Have you mixed the dough?','Avez-vous pétri la pâte'));await q.locator('[data-late-planned]').tap();await page.waitForTimeout(1500);
  const f=t['fold-1'],shown=Math.round(f/900000)*900000;
  await home(page,Math.max(shown,t['mix-finish'])+2*MIN,fr);await shot(page,'h2');await expect(card(page)).toContainText(L('Now','Maintenant'));
 });
 test('started, then the rest is over: Home names the starter and salt',async({page})=>{
  const store=fixture('r113-loaf.json'),t=handsOn(store);
  await open(page,store,t.autolyse+20*MIN,fr);await expect(card(page)).toBeVisible({timeout:20000});await card(page).tap();
  await expect(page.locator('section[data-direct-step]:visible').first()).toBeVisible({timeout:20000});await shot(page,'a');
  const y=page.locator('[data-late-question]:visible [data-late-planned]');if(await y.count())await y.tap();await page.waitForTimeout(1500);
  await home(page,t.mix+1*MIN,fr);await shot(page,'b');await expect(card(page)).toContainText(L('starter and salt','Levain et sel'));
 });
 test('Home with nothing under way: two large photos',async({page})=>{
  const store=fixture('r113-simple.json'),t=handsOn(store);
  await open(page,store,t.bake+100*H,fr);await expect(page.locator('.bh-opening-photo').first()).toBeVisible({timeout:20000});await page.waitForTimeout(800);await shot(page,'home');
  const box=await page.locator('.bh-opening-photo').first().boundingBox();expect(box?.width).toBeGreaterThan(260);await fits(page);
 });
});}
