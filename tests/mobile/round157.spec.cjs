// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path');
const {resumeToRecipe}=require('./home-entry.cjs');
// Round 157 (2 Jan 2027, owner): a later bedtime offered for a brioche; a first feed that makes only what the next one takes.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const fixture=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
const quiet=page=>page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
const seed=(page,store)=>page.addInitScript(st=>{if(location.protocol==='about:'||sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');for(const [k,v] of Object.entries(st))localStorage.setItem(k,String(v));},store);
for(const lang of ['en','fr']){
 const fr=lang==='fr',root=fr?'/fr':'/',L=(en,f)=>fr?f:en;
 test(`${lang}: a brioche her bedtime refuses by half an hour: go to bed at 11:15pm, same bake`,async({page})=>{
  test.setTimeout(150000);
  await page.clock.setFixedTime(new Date('2027-01-16T16:30:00+08:00'));await quiet(page);await page.goto(root);
  await page.locator('button:visible').filter({hasText:L(/^\s*Bread/,/^\s*Pain/)}).first().tap();await page.locator('button:visible').filter({hasText:/^\s*Brioche(?!s)/}).first().tap();
  const when=page.locator('input[type=datetime-local]:visible').first(),temp=page.locator('input[type=range]:visible').first();
  for(let i=0;i<6&&!await when.count();i++){if(await temp.count())await temp.evaluate(e=>{const el=/** @type {HTMLInputElement} */(e);Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,'18');el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));});await page.locator('[data-bh-forward]:visible').first().tap();await when.waitFor({timeout:2500}).catch(()=>{});}
  await when.fill('2027-01-17T08:30');await when.blur();
  await page.locator('button:visible').filter({hasText:L(/^Generate my recipe/,/^Générer ma recette/)}).first().tap();
  const bed=page.locator('[data-simple-bed]').filter({visible:true});await expect(bed).toBeVisible({timeout:40000});
  await expect(bed).toContainText(L('Go to bed at 11:15pm','Vous coucher à 23h15'));await expect(bed).toContainText(L('Shape Sat 10:45pm','Façonner sam. 22h45'));
  await page.screenshot({path:test.info().outputPath('sheet.png')});
  await bed.tap();
  await expect(page.locator('[data-recipe-next]').filter({visible:true}).first()).toBeVisible({timeout:40000});
  const key=page.locator('body');await expect(key).toContainText(L('8:30am','8h30'));await expect(key).toContainText(L(/10:45pm/,/22h45/));await expect(page.locator('[data-plan-busy]')).toHaveCount(0);
  await page.waitForTimeout(1500);await page.screenshot({path:test.info().outputPath('recipe.png'),fullPage:true});
  await page.waitForTimeout(1500);await page.reload();await page.waitForTimeout(3000);
  const saved=await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('bh_session_v1')||'{}');return (s.blocks||[]).map(b=>new Date(b.from).toTimeString().slice(0,5));});
  expect(saved).toContain('23:15');
 });
 test(`${lang}: two feeds: the first one makes what the last one takes`,async({page})=>{
  const store=fixture('priya-levain-tue.json');
  await page.clock.setFixedTime(new Date(JSON.parse(store.bh_session_v1).savedAt));await quiet(page);await seed(page,store);await page.goto(root);await resumeToRecipe(page);
  await page.getByText(L('Prepare the starter','Préparer le levain')).filter({visible:true}).first().tap();const card=page.locator('[data-starter-amount]').filter({visible:true}).first();await card.scrollIntoViewIfNeeded();await page.screenshot({path:test.info().outputPath('starter.png')});
  const text=(await page.locator('body').innerText()).replace(/\s+/g,' ');console.log(text.match(L(/First feed.{0,420}/,/Premier rafraîchi.{0,420}/))?.[0]);
  const n=[...text.matchAll(L(/(?:First|Final) feed · (\d+) g/g,/(?:Premier r|R)afraîchi(?: final)? · (\d+) g/g))].map(m=>+m[1]);expect(n.length).toBeGreaterThan(1);
  expect(n[0]).toBeLessThan(n[1]/1.8);
 });
}
