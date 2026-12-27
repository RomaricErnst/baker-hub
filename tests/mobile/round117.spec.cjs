// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path');
// 27 Dec 2026, round 117: what the eight bakers of round 116 read wrong on the redesigned app.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SG=s=>Date.parse(s+'+08:00');
async function open(page,lang,at,edit){
 const s=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',`r114-pizza-${lang}.json`),'utf8'));s.bh_pointers_v1='all';
 if(edit){const j=JSON.parse(s.bh_journal_v1);edit(j[0].session);s.bh_journal_v1=JSON.stringify(j);if(s.bh_session_v1){const d=JSON.parse(s.bh_session_v1);edit(d);s.bh_session_v1=JSON.stringify(d);}}
 await page.clock.install({time:new Date(SG(at))});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([s])=>{if(location.protocol==='about:'||sessionStorage.getItem('r117'))return;sessionStorage.setItem('r117','1');localStorage.clear();for(const [k,v] of Object.entries(s))localStorage.setItem(k,v);},[s]);
 await page.goto(lang==='fr'?'/fr':'/');
}
for(const lang of ['en','fr']){const fr=lang==='fr';
 test(`${lang}: a dough started late: the next day the bar names the step due, never Friday's start`,async({page})=>{
  await open(page,lang,'2026-12-24T18:20');
  await page.locator('[data-home-primary]').first().tap();
  await page.getByRole('button',{name:fr?/^Pas encore/:/^Not yet/}).first().tap();
  await page.getByRole('button',{name:fr?/^Commencer/:/^Start now/}).first().tap();
  const bar=page.locator('.bh-bake-navigator-trigger').first();
  await expect(bar).toContainText(fr?/Début 18h\d\d/:/Started 6:\d\dpm/);
  await page.waitForTimeout(1200);
  await page.clock.setSystemTime(new Date(SG('2026-12-25T18:50')));await page.reload();
  await expect(bar).toContainText(fr?/Maintenant/:/Now/);await expect(bar).not.toContainText(fr?/Début/:/Started/);
 });
 test(`${lang}: a ball weight typed in grams can be changed again`,async({page})=>{
  await page.clock.install({time:new Date(SG('2026-12-24T10:00'))});
  await page.goto(lang==='fr'?'/fr':'/');
  await page.locator('[data-early-family="pizza"]').tap();
  await page.getByRole('button',{name:fr?/^Napolitaine classique/:/^Classic Neapolitan/}).first().tap();
  const next=page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').first();
  await next.tap();
  await page.locator('[data-adjust-weight]:visible').tap();await page.locator('[data-adjust-grams]:visible').tap();
  const box=page.locator('[data-adjust-weight-field] input:visible').first();await box.fill('280');await box.blur();
  await next.tap();await page.getByRole('button',{name:fr?/Précédent|Étape précédente/:/Previous/}).filter({visible:true}).first().tap();
  await expect(page.locator('[data-each-pizza]:visible')).toContainText('280');
  await page.locator('[data-adjust-weight]:visible').tap();await expect(page.locator('[data-adjust-weight-field] input:visible').first()).toHaveValue('280');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
 });
 test(`${lang}: choices changed since the recipe: the page opens on the card that says so, and it promises nothing untrue`,async({page})=>{
  await open(page,lang,'2026-12-24T17:32',s=>{s.protocolStale=true;});
  await page.locator('[data-home-primary]').first().tap();
  const card=page.locator('[data-stale-card]');await expect(card).toBeInViewport({ratio:.95});
  await page.waitForTimeout(900);await expect(card).toBeInViewport({ratio:.95});
  await expect(card).not.toContainText(fr?/suivront/:/will follow/);
 });
}

test('Bake again of a Customized bake, left half-way: its draft goes on as the same Customized bake',async({page})=>{
 test.setTimeout(120000);
 const s=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','r113-typed-yeast.json'),'utf8')),j=JSON.parse(s.bh_journal_v1);
 j[0].session.bakedDone=true;j[0].rating=4;s.bh_journal_v1=JSON.stringify(j);delete s.bh_session_v1;delete s.bh_journal_current_v1;s.bh_pointers_v1='all';
 await page.clock.install({time:new Date(j[0].session.eatTime+36*3600e3)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([s])=>{if(location.protocol==='about:'||sessionStorage.getItem('r117'))return;sessionStorage.setItem('r117','1');localStorage.clear();for(const [k,v] of Object.entries(s))localStorage.setItem(k,v);},[s]);
 await page.goto('/');
 await page.locator('[data-live-again]').first().tap();
 await expect(page.locator('.bh-kitchen-slider:visible, input[type=range]:visible').first()).toBeVisible();
 await page.waitForTimeout(1500);
 await page.locator('[data-logo-home]').first().tap();
 await page.locator('[data-home-more]').first().tap();
 await page.getByRole('button',{name:/Draft/}).first().tap();
 await page.locator('[data-bh-forward]:visible').first().tap();
 await page.waitForTimeout(1500);
 expect(await page.evaluate(()=>{const d=JSON.parse(localStorage.getItem('bh_session_v1')||'{}');return [d.tab,d.quickRebake];})).toEqual(['custom',true]);
});
