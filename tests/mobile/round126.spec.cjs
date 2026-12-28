// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path');
// Round 126 (owner, 28 Dec 2026): a mix never confirmed no longer hides the step that is due: the question is a small line.
test.use({serviceWorkers:'block',timezoneId:'Europe/Paris',locale:'en-GB'});
const store=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','r113-simple.json'),'utf8'));
const start=+new Date(JSON.parse(store.bh_session_v1).startTime);
for(const lang of ['en','fr'])test(`${lang}: the fold leads, the mix question beside it, one tap from its answer`,async({page})=>{
  const ask=lang==='fr'?'Avez-vous pétri la pâte\u00a0?':'Did you mix the dough?';
  await page.clock.install({time:new Date(start+77*60000)});
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.addInitScript(st=>{if(location.protocol==='about:'||sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');localStorage.clear();for(const [k,v] of Object.entries(st))localStorage.setItem(k,String(v));},{...store});
  await page.goto(lang==='fr'?'/fr':'/');
  const card=page.locator('[data-home-primary]').first();await expect(card).toBeVisible({timeout:20000});
  await expect(card).not.toHaveAttribute('data-live-ask','mix');
  await expect(card.locator('[data-home-step]')).toContainText(lang==='fr'?'Rabat':'Fold');
  await expect(card.locator('[data-home-aside]')).toHaveText(ask);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
  await page.screenshot({path:test.info().outputPath('home.png')});
  await card.tap();
  const title=page.locator('section[data-direct-step]:visible [data-direct-title]').first();
  await expect(title).toContainText(lang==='fr'?/Rabat|Pointage/:/Fold|rise/,{timeout:20000});
  const line=page.locator('[data-mix-aside]').filter({visible:true});await expect(line).toContainText(ask);
  await page.screenshot({path:test.info().outputPath('step.png')});
  await line.tap();
  await expect(title).toContainText(lang==='fr'?'Pétrir':'Start Dough');
  await expect(page.locator('[data-late-done]').filter({visible:true}).first()).toBeVisible();
});
