// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path');
// Round 127 (Omar, Linh, Dan): the bake time asked for with the mix never confirmed asks about the mix first, then moves only what is left.
test.use({serviceWorkers:'block',timezoneId:'Europe/Paris',locale:'en-GB'});
const store=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','r113-simple.json'),'utf8'));
const s0=JSON.parse(store.bh_session_v1),bake=+new Date(s0.eatTime);
for(const lang of ['en','fr'])test(`${lang}: dinner an hour later, nothing ticked: Yes, then the new time`,async({page})=>{
  await page.clock.install({time:new Date(bake-90*60000)});
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.addInitScript(st=>{if(location.protocol==='about:'||sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');localStorage.clear();for(const [k,v] of Object.entries(st))localStorage.setItem(k,String(v));},{...store});
  await page.goto(lang==='fr'?'/fr':'/');
  const card=page.locator('[data-home-primary]').first();await expect(card).toBeVisible({timeout:20000});await card.tap();await page.waitForTimeout(1200); // the page settles on its step before the menu is opened
  await page.locator('.bh-bake-navigator-trigger').filter({visible:true}).first().tap();
  await page.getByRole('button',{name:lang==='fr'?/^Recette/:/^Recipe/}).filter({visible:true}).first().tap();
  await page.locator('[data-summary-time]').filter({visible:true}).tap();
  const ask=page.locator('[data-mix-first]').filter({visible:true});await expect(ask).toBeVisible();
  await ask.locator('[data-mix-first-yes]').tap();
  const editor=page.locator('[data-remaining-timing]').filter({visible:true});await expect(editor).toBeVisible();
  const at=new Date(bake+50*60000),iso=new Date(+at-at.getTimezoneOffset()*60000);void iso;
  const local=await page.evaluate(ms=>{const d=new Date(ms);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,16);},+at);
  await editor.locator('input').fill(local);await editor.locator('input').blur();
  await editor.locator('[data-remaining-apply]').tap();
  await expect(editor).toHaveCount(0);
  await expect.poll(()=>page.evaluate(()=>+new Date(JSON.parse(localStorage.getItem('bh_session_v1')||'{}').eatTime))).toBe(bake+60*60000);
  const mix=await page.evaluate(()=>+new Date(JSON.parse(localStorage.getItem('bh_session_v1')||'{}').startTime));expect(mix).toBe(+new Date(s0.startTime));
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
});
