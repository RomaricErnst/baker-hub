// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path');
// 27 Dec 2026, round 118 (Priya, round 116): after the rating, Home; "Just this bake" stays with its bake.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SG=s=>Date.parse(s+'+08:00');
async function open(page,lang,at,edit,extra={}){
 const s=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',`r114-pizza-${lang}.json`),'utf8'));s.bh_pointers_v1='all';Object.assign(s,extra);
 const j=JSON.parse(s.bh_journal_v1);edit(j[0].session,j[0]);s.bh_journal_v1=JSON.stringify(j);if(s.bh_session_v1){const d=JSON.parse(s.bh_session_v1);edit(d,{});s.bh_session_v1=JSON.stringify(d);}
 await page.clock.install({time:new Date(SG(at))});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([s])=>{if(location.protocol==='about:'||sessionStorage.getItem('r118'))return;sessionStorage.setItem('r118','1');localStorage.clear();for(const [k,v] of Object.entries(s))localStorage.setItem(k,v);},[s]);
 await page.goto(lang==='fr'?'/fr':'/');
}
for(const lang of ['en','fr']){const fr=lang==='fr';
 test(`${lang}: rated from its last step, the bake is over: Home`,async({page})=>{
  await open(page,lang,'2026-12-25T20:40',()=>{});
  await page.locator('[data-home-primary], [data-home-row="rate"]').first().tap();
  if(await page.getByRole('button',{name:/^(Yes|Oui)$/}).first().isVisible().catch(()=>false))await page.getByRole('button',{name:/^(Yes|Oui)$/}).first().tap();
  await page.clock.setSystemTime(new Date(SG('2026-12-25T21:45')));await page.reload();
  const rate=page.locator('[data-guide-rate]:visible').first();
  if(!await rate.isVisible().catch(()=>false)&&await page.locator('[data-rating-page]').count()===0)await rate.waitFor();
  if(await page.locator('[data-rating-page]').count()===0)await rate.tap();
  await page.locator('.bh-rating button').nth(3).tap();await page.locator('[data-journal-done]').tap();
  await expect(page.locator('.bh-opening-choice:visible').first()).toBeVisible();await expect(page.locator('[data-guide-rate]:visible')).toHaveCount(0);
 });
}
test('Bake again leaves "Just this bake" with the bake it was for',async({page})=>{
 const from=SG('2026-12-25T10:00'),to=SG('2026-12-25T11:30');
 await open(page,'en','2026-12-26T10:00',(s,e)=>{s.bakedDone=true;e.rating=4;s.blocks=[...(s.blocks??[]),{label:'Yoga',from,to},{label:'Work',from:SG('2026-12-25T09:00'),to:SG('2026-12-25T09:30')}];},
  {bh_profile_v1:JSON.stringify({version:1,weekdayAsked:true,customBusy:[{id:'y',label:'Yoga',repeat:'once',from:new Date(from).toISOString(),to:new Date(to).toISOString()}]})});
 await page.locator('[data-live-again]').first().tap();await page.waitForTimeout(2500);
 const labels=await page.evaluate(()=>(JSON.parse(localStorage.getItem('bh_session_v1')||'{}').blocks??[]).map(b=>b.label));
 expect(labels).toContain('Work');expect(labels).not.toContain('Yoga');
});
