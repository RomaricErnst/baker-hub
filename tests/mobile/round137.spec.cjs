const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path');
// Round 137 (owner, 30 Dec 2026): a finished bake is dismissed without a rating: Home stops asking, the bake stays in My bakes.
test.use({serviceWorkers:'block',timezoneId:'Europe/Paris',locale:'en-GB'});
for(const lang of ['en','fr'])for(const [when,h] of [['the same evening',3],['the next day',26]])test(`${lang}: skip the rating, ${when}`,async({page})=>{
 const fr=lang==='fr',pizza=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',`r114-pizza-${lang}.json`),'utf8')),root=fr?'/fr':'/';
 const bake=+new Date(JSON.parse(pizza.bh_session_v1).eatTime);
 await page.clock.install({time:new Date(bake+h*3600000)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(st=>{if(location.protocol==='about:'||sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');localStorage.clear();for(const [k,v] of Object.entries(st))localStorage.setItem(k,String(v));},{...pizza});
 await page.goto(root);
 const sheet=page.locator('[data-rating-page]'),done=sheet.locator('[data-journal-done]');
 if(!await sheet.waitFor({timeout:6000}).then(()=>true,()=>false))await page.locator('[data-home-row=rate]').first().tap();
 await expect(done).toHaveText(fr?'Ne pas noter':'Skip rating',{timeout:20000});
 const box=await done.boundingBox();expect(box.height).toBeGreaterThanOrEqual(44);expect(box.height).toBeLessThan(60);
 await page.screenshot({path:test.info().outputPath('skip.png')});
 await done.tap();await expect(sheet).toHaveCount(0);
 for(let i=0;i<2;i++){
  await expect(page.locator('button:visible').filter({hasText:/^\s*Pizza/}).first()).toBeVisible({timeout:20000});
  await expect(page.getByText(fr?/Notez|Qu’est-ce que ça a donné|Comment était/:/Rate your|How did it turn out/)).toHaveCount(0);
  await page.screenshot({path:test.info().outputPath(`home-${i}.png`)});
  if(!i)await page.goto(root);
 }
 const kept=await page.evaluate(()=>{for(const k of Object.keys(localStorage))try{const v=JSON.parse(localStorage.getItem(k)),l=Array.isArray(v)?v:v?.entries;if(Array.isArray(l)&&l[0]?.session)return l[0];}catch{}return null;});
 expect(kept?.ratingSkipped).toBe(true);expect(kept?.rating).toBe(null);
});
