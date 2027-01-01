// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path');
// Round 148 (1 Jan 2027): a tray pizza kept in the fridge has its own "out of the fridge" step (Paolo, Julien).
test.use({serviceWorkers:'block',timezoneId:'Europe/Rome'});
const MIN=60000,store=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','r148-tray.json'),'utf8'));
const t=Object.fromEntries(JSON.parse(store.bh_session_v1).computedRecipe.handsOn.map(a=>[a.id,a.at]));
const card=page=>page.locator('[data-home-primary]').first(),shot=(page,n)=>page.screenshot({path:test.info().outputPath(n+'.png')});
async function home(page,at,fr){
 await page.goto('about:blank');await page.clock.setSystemTime(new Date(at));await page.goto(fr?'/fr':'/');
 await expect(card(page).or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:20000});
 if(!await card(page).isVisible()){await page.waitForTimeout(800);await page.locator('[data-logo-home]').first().tap();}
 await expect(card(page)).toBeVisible({timeout:20000});
}
for(const lang of ['en','fr']){const fr=lang==='fr',L=(en,f)=>fr?f:en;test.describe(lang,()=>{
 test.use({locale:L('en-GB','fr-FR')});
 test('the trays come out of the fridge in a step of their own',async({page})=>{
  await page.clock.install({time:new Date(t.mix+50*MIN)});
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.addInitScript(([st])=>{if(location.protocol==='about:'||sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');localStorage.clear();for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);localStorage.setItem('bh_pointers_v1','all');},[store]);
  await home(page,t.mix+50*MIN,fr);await card(page).tap();await page.locator('[data-late-question]:visible [data-late-planned]').tap();await page.waitForTimeout(1500);
  const out=t['cold-out-2'];
  await home(page,out+2*MIN,fr);await expect(card(page)).toContainText(L('out of the fridge',/Sortir/));await shot(page,'home');await card(page).tap();
  const sec=page.locator('section[data-direct-step]:visible').first();await expect(sec).toContainText(L('Take the trays out of the fridge.','Sortez les plaques du réfrigérateur.'),{timeout:20000});
  await expect(page.locator('[data-direct-title]:visible').first()).toContainText(L('out of the fridge','Sortir'));await shot(page,'out');
  // An hour and a quarter late, nothing ticked since the mix: asked about the trays, not about the night before.
  await page.waitForTimeout(1200);await home(page,t.preheat-15*MIN,fr);await expect(card(page)).toContainText(L('out of the fridge',/Sortir/));await card(page).tap();
  await expect(page.locator('[data-missed-fridge]:visible')).toHaveCount(0);await page.waitForTimeout(1500);await expect(page.locator('[data-direct-title]:visible').first()).toContainText(L('Take the trays','Sortir les plaques'));await shot(page,'late');
  await page.waitForTimeout(1200);await home(page,t.preheat+5*MIN,fr);await expect(page.locator('[data-home-aside]').first()).toContainText(L('out of the fridge: done?',/Sortir.*fait/));await shot(page,'oven');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 });
});}
