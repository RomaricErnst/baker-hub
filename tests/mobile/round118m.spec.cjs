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
  // The step is on screen, and saved, before the reload: reloaded in the same instant as the tap, the page opens Home.
  await expect(page.locator('section[data-direct-step]:visible').first()).toBeVisible({timeout:20000});await page.waitForTimeout(1500);
  if(await page.getByRole('button',{name:/^(Yes|Oui)$/}).first().isVisible().catch(()=>false))await page.getByRole('button',{name:/^(Yes|Oui)$/}).first().tap();
  await page.clock.setSystemTime(new Date(SG('2026-12-25T21:45')));await page.reload();
  const rate=page.locator('[data-guide-rate]:visible').first();
  // The rating opens by itself moments after the load: either one is the way in (round 145: waiting for the button alone raced it in Safari).
  await expect.poll(async()=>await rate.isVisible().catch(()=>false)||await page.locator('[data-rating-page]').count()>0,{timeout:20000}).toBe(true);await page.waitForTimeout(600);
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
for(const lang of ['en','fr']){const fr=lang==='fr',step=()=>'section[data-direct-step]:visible';
 test(`${lang}: the mix forgotten: nothing is asked about balls that do not exist`,async({page})=>{
  await open(page,lang,'2026-12-25T09:00',()=>{});await page.evaluate(()=>{});
  await page.locator('[data-home-primary]').first().tap();await expect(page.locator(step()).first()).toBeVisible();await page.waitForTimeout(1500);
  await expect(page.locator('[data-missed-fridge], [data-late-balls]')).toHaveCount(0);
 });
 test(`${lang}: shaped, the bar's button is the fridge minutes later; the take-out forgotten: the bake that fits is offered and taken`,async({page})=>{
  test.setTimeout(150000);
  // Mixed on time.
  await open(page,lang,'2026-12-24T18:16',()=>{});
  await page.locator('[data-home-primary]').first().tap();
  await require('./answer-mix.cjs').answerMixOnStep(page,8000);
  await page.waitForTimeout(1200);
  // Shaping, on time: its "done", then the fridge's in the same place.
  await page.clock.setSystemTime(new Date(SG('2026-12-24T20:01')));await page.reload();
  await page.locator('section[data-direct-step]:visible [data-all-steps]').first().tap();
  await page.locator('[data-all-steps-sheet] [data-sheet-row]').filter({hasText:fr?/Façonner|Diviser/:/Shape|Divide/}).first().tap();await page.waitForTimeout(900);
  const done=page.locator('[data-done-place="done"]:visible').first();
  await done.tap();await expect(done).toContainText(fr?/frigo/i:/fridge/i);await done.tap();await page.waitForTimeout(800);
  // Friday 7:20pm: the take-out (5:15pm) was missed.
  await page.clock.setSystemTime(new Date(SG('2026-12-25T19:20')));await page.reload();
  await page.locator('[data-balls-not-out]:visible').tap();
  const later=page.locator('[data-balls-bake-later]:visible');await expect(later).toHaveText(fr?/^Cuire à 20h\d\d$/:/^Bake at 8:\d\dpm$/);
  const t=(await later.innerText()).match(/\d+[:h]\d\d/)[0];await later.tap();
  await expect(page.locator('[data-late-balls]')).toHaveCount(0);
  await expect.poll(()=>page.evaluate(()=>new Date(JSON.parse(localStorage.getItem('bh_session_v1')).eatTime).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Singapore'}))).toBe('20:'+t.slice(-2));
 });
}
for(const lang of ['en','fr'])test(`${lang}: the dough mixed, "Edit choices" opens the bake time and the quantity its division, in place, never a plan from the start`,async({page})=>{
 await open(page,lang,'2026-12-24T19:30',(s,e)=>{});
 await page.locator('[data-home-primary]').first().tap();await require('./answer-mix.cjs').answerMixOnStep(page,8000);await page.waitForTimeout(800);
 for(const button of ['[data-edit-choices]:visible','[data-summary-edit]:visible']){
  await page.locator('.bh-bake-navigator-trigger').first().tap();
  await page.getByRole('navigation',{name:/^(Your bake|Votre fournée)$/}).locator('button').filter({hasText:/^(Recipe|Recette)/}).first().tap();await page.waitForTimeout(700);
  await page.locator(button).first().tap();
  await expect(page.locator(button.includes('summary')?'[data-redivide]':'[data-remaining-timing], [data-remaining-editor]').first())/* round 125: a mixed dough is divided differently */.toBeVisible();
  await expect(page.getByRole('heading',{level:1}).filter({hasText:/When will|Quand enfourner/})).toHaveCount(0);
 }
});
