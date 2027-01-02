// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path');
const {HOME_RESUME}=require('./home-entry.cjs');
// Round 143 (31 Dec 2026): what several of the fourth group's bakers met twice.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const fixture=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
const quiet=page=>page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
const seed=(page,store)=>page.addInitScript(st=>{if(location.protocol==='about:'||sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');for(const [k,v] of Object.entries(st))localStorage.setItem(k,String(v));},store);
for(const lang of ['en','fr']){
 const fr=lang==='fr',root=fr?'/fr':'/',L=(en,f)=>fr?f:en;
 test(`${lang}: a brioche too early says what clashes, and offers the full rise first`,async({page})=>{
  test.setTimeout(150000);
  await page.clock.setFixedTime(new Date('2027-01-16T10:00:00+08:00'));await quiet(page);await page.goto(root);
  await page.locator('button:visible').filter({hasText:L(/^\s*Bread/,/^\s*Pain/)}).first().tap();await page.locator('button:visible').filter({hasText:/^\s*Brioche(?!s)/}).first().tap();
  const when=page.locator('input[type=datetime-local]:visible').first(),temp=page.locator('input[type=range]:visible').first();
  for(let i=0;i<6&&!await when.count();i++){if(await temp.count())await temp.evaluate(e=>{const el=/** @type {HTMLInputElement} */(e);Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,'31');el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));});await page.locator('[data-bh-forward]:visible').first().tap();await when.waitFor({timeout:2500}).catch(()=>{});}
  await when.fill('2027-01-17T07:15');await when.blur();
  const clash=page.locator('[data-preview-clashes]').filter({visible:true});await expect(clash).toBeVisible({timeout:40000});
  await expect(clash).not.toContainText(L('clash','conflit'));await expect(clash).toContainText(L(/while you sleep|asleep/,/la nuit/));
  await page.screenshot({path:test.info().outputPath('clash.png')});
  await page.locator('button:visible').filter({hasText:L(/^Generate my recipe/,/^Générer ma recette/)}).first().tap();
  const options=page.locator('[data-suggest-bake]').filter({visible:true});await expect(options).toHaveCount(2,{timeout:20000});
  await page.screenshot({path:test.info().outputPath('sheet.png')});
  const at=await options.evaluateAll(all=>all.map(e=>+(/** @type {HTMLElement} */(e).dataset.suggestBake||0)));
  expect(at[0]).toBeGreaterThan(at[1]);
  await expect(options.first().locator('[data-option-short-rise]')).toHaveCount(0);await expect(options.nth(1).locator('[data-option-short-rise]')).toHaveCount(1);
 });
 test(`${lang}: one tap starts the dough: then Home names the first fold`,async({page})=>{
  await page.clock.setFixedTime(new Date('2026-12-17T20:17:00+08:00'));await quiet(page);await seed(page,fixture('r73-neapolitan.json'));await page.goto(root);
  await page.locator(HOME_RESUME).first().tap();
  await page.locator('[data-late-planned]').filter({visible:true}).first().tap();await page.waitForTimeout(1500);
  await page.goto('about:blank');await page.clock.setFixedTime(new Date('2026-12-17T20:55:00+08:00'));await page.goto(root);
  const card=page.locator('[data-home-primary]');await expect(card).toBeVisible({timeout:20000});await page.screenshot({path:test.info().outputPath('home.png')});
  await expect(card).toContainText(L(/Fold/,/Rabat/));
 });
 test(`${lang}: before the bake, Home leads to the toppings until one is ready`,async({page})=>{
  const store=fixture(`r114-pizza-${lang}.json`),bake=+new Date(JSON.parse(store.bh_session_v1).eatTime);
  await page.clock.setFixedTime(new Date(bake-2*3600000));await quiet(page);await seed(page,store);await page.goto(root);
  const link=page.locator('[data-home-row=toppings]');await expect(link).toBeVisible({timeout:20000});await page.screenshot({path:test.info().outputPath('home.png')});
  await link.tap();await page.waitForTimeout(1500);await page.screenshot({path:test.info().outputPath('prep.png')});
  await expect(page.locator('[data-direct-title]').filter({visible:true})).toHaveCount(0);await expect(page.locator('body')).toContainText(L(/basil/i,/basilic/i));
 });
 test(`${lang}: Bake again, half planned, is continued by the next Bake again`,async({page})=>{
  const store=fixture(`r114-pizza-${lang}.json`),bake=+new Date(JSON.parse(store.bh_session_v1).eatTime);
  await page.clock.setFixedTime(new Date(bake+26*3600000));await quiet(page);await seed(page,store);await page.goto(root);
  const skip=page.locator('[data-journal-done]'),again=page.locator('[data-live-again]');
  await skip.or(again).first().waitFor({timeout:20000});if(await skip.count())await skip.tap();
  await again.tap();const more=page.getByRole('button',{name:L('One more','Un de plus')}).filter({visible:true}).first();
  const count=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'{}').numItems);
  await more.tap();await more.tap();await expect.poll(count,{timeout:10000}).toBe(6);
  await page.goto('about:blank');await page.goto(root);
  await again.waitFor({timeout:20000});await page.screenshot({path:test.info().outputPath('home.png')});
  await again.tap();await page.waitForTimeout(2500);await page.screenshot({path:test.info().outputPath('open.png')});expect(await count()).toBe(6);
 });
}
