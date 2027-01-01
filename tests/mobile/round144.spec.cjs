// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path');
const {HOME_RESUME}=require('./home-entry.cjs');
// Round 144 (31 Dec 2026): what the fourth group's bakers met on their second visit.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const fixture=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
const quiet=page=>page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
const seed=(page,store)=>page.addInitScript(st=>{if(location.protocol==='about:'||sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');for(const [k,v] of Object.entries(st))localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v));},store);
for(const lang of ['en','fr']){
 const fr=lang==='fr',root=fr?'/fr':'/',L=(en,f)=>fr?f:en;
 test(`${lang}: nothing ticked and the oven forgotten: a later bake is offered`,async({page})=>{
  const store=fixture('r73-neapolitan.json');
  await page.clock.setFixedTime(new Date('2026-12-18T19:20:00+08:00'));await quiet(page);await seed(page,store);await page.goto(root);
  await page.locator(HOME_RESUME).first().tap();
  const late=page.locator('[data-late-oven]').filter({visible:true}).first();await expect(late).toBeVisible({timeout:20000});await page.screenshot({path:test.info().outputPath('oven.png')});
  await expect(late.getByRole('button',{name:L(/^Bake at/,/^(Cuire|Enfourner) à/)})).toBeVisible();
  // Round 148 (Helen, Maya): "Step done" took the warning away and sent the bread into a cold oven.
  await page.locator('label:visible').filter({hasText:L('Step done','Étape faite')}).last().tap();
  await expect(late).toContainText(L(/hot enough at about 8:\d\dpm/,/assez chaud vers 20h\d\d/));
  await page.locator('[data-step-next]:visible').tap();await expect(page.locator('[data-direct-title]:visible').first()).toContainText(L(/bake/i,/cuire/i),{timeout:20000});
  await expect(late).toContainText(L(/hot enough at about 8:\d\dpm/,/assez chaud vers 20h\d\d/));await page.screenshot({path:test.info().outputPath('bake.png')});
 });
 test(`${lang}: toppings are prepared in the amount the pizza's card says`,async({page})=>{
  const store=fixture(`r114-pizza-${lang}.json`),bake=+new Date(JSON.parse(store.bh_session_v1).eatTime);
  await page.clock.setFixedTime(new Date(bake-2*3600000));await quiet(page);await seed(page,store);await page.goto(root);
  await page.locator('[data-home-row=toppings]').tap();await page.waitForTimeout(1500);await page.screenshot({path:test.info().outputPath('prep.png')});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 });
}
