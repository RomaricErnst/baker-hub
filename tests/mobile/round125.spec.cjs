// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path');
// Round 125 (Tom, Mei): guests join or cancel once the dough is mixed: the dough made is divided differently, never planned again.
test.use({serviceWorkers:'block',timezoneId:'Europe/Paris',locale:'en-GB'});
const store=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','r113-simple.json'),'utf8'));
const session=JSON.parse(store.bh_session_v1);
for(const lang of ['en','fr'])test(`${lang}: four balls become five from the same dough`,async({page})=>{
  const at=+new Date(session.startTime)+40*60000;
  await page.clock.install({time:new Date(at)});
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.addInitScript(st=>{if(location.protocol==='about:'||sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');localStorage.clear();for(const [k,v] of Object.entries(st))localStorage.setItem(k,String(v));},{...store});
  await page.goto(lang==='fr'?'/fr':'/');
  const card=page.locator('[data-home-primary]').first();await expect(card).toBeVisible({timeout:20000});await card.tap();
  const step=page.locator('section[data-direct-step]:visible').first();await expect(step).toBeVisible({timeout:20000});
  await page.getByRole('button',{name:/^(Yes|Oui)$/}).filter({visible:true}).first().tap();
  await expect.poll(()=>page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('bh_session_v1')||'{}');return !!(s.mixExecution||s.execution);})).toBe(true);
  const read=()=>page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('bh_session_v1')||'{}');return {n:s.numItems,g:s.numItems*s.itemWeight,mix:s.startTime,bake:s.eatTime};});
  const before=await read();
  await page.locator('.bh-bake-navigator-trigger').filter({visible:true}).first().tap();
  await page.getByRole('button',{name:lang==='fr'?/^Recette/:/^Recipe/}).filter({visible:true}).first().tap();
  await page.locator('[data-summary-edit]').filter({visible:true}).tap();
  const editor=page.locator('[data-redivide]').filter({visible:true});await expect(editor).toBeVisible();
  await editor.getByRole('button',{name:lang==='fr'?'Une de plus':'One more'}).tap();
  await editor.locator('[data-redivide-apply]').tap();
  await expect(editor).toHaveCount(0);
  await expect.poll(async()=>(await read()).n).toBe(before.n+1);
  const after=await read();
  expect(Math.abs(after.g-before.g)).toBeLessThan(1);expect(after.mix).toBe(before.mix);expect(after.bake).toBe(before.bake);
  await expect(page.locator('[data-summary-edit]').filter({visible:true})).toContainText(`${before.n+1} ×`);
  await expect(page.getByText(/You changed your choices|Vous avez modifié vos choix/).filter({visible:true})).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
});
