// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {nextStep}=require('./direct-bar.cjs'); // round 114: past a due step (the bar then holds only "Step done") through All steps
const fs=require('fs');
const path=require('path');

// 9 Dec 2026 round 56 (CLAUDE.md, round 56): the sourdough search in slices (the page keeps answering), the water in
// grams only, the rise's readiness cue while it rises, Canadian names. EN/FR at 320 and 390. (Fillings by type of bread:
// journey-route.spec.cjs.)
test.use({serviceWorkers:'block'});
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
async function start(page,at,lang,prof){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(p=>{if(location.protocol==='about:')return;if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);},JSON.stringify(prof));
 await page.goto(lang==='fr'?'/fr':'/');
}
const fwdB=page=>page.locator('.bh-batch-actions:visible [data-bh-forward]:visible, .bh-step-actions:visible [data-bh-forward]:visible').first();
async function toBakeTime(page){
 for(let i=0;i<6&&!(await page.locator('input[type=datetime-local]:visible').count());i++){await fwdB(page).tap();await page.waitForTimeout(400);}
}
async function bakeTime(page,fr,bake){
 const t=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
 for(let i=0;i<4;i++){await page.waitForTimeout(300);await t.fill(bake);await t.blur();await page.waitForTimeout(300);if((await t.inputValue())===bake)break;}
}
async function keep(page){
 const sheet=page.locator('[data-decision-sheet]');await page.waitForTimeout(1200);
 if(await sheet.locator('[data-simple-keep-all], [data-simple-keep]').count())await sheet.locator('[data-simple-keep-all], [data-simple-keep]').first().tap();
 await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:120000}).toBe(true);
}
async function toSection(page,re){
 await page.locator('.bh-bake-navigator-trigger').first().tap();
 await page.getByRole('dialog').getByRole('button',{name:re}).first().tap();
 await page.waitForTimeout(500);
}

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 56 (${lang})`,()=>{
  test.use({timezoneId:'Asia/Bangkok',locale:fr?'fr-FR':'en-GB'});

  test('1: Bangkok (sourdough pizza, the jar fed for the morning loaf, sleep, then weekday daytimes): the page keeps answering while the plan is searched; Generate lands',async({page})=>{
   test.setTimeout(300000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   // The tester's own device after her first bake (round 55, Bangkok): her loaf in the journal, its feed recorded.
   const store=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','r56-bangkok.json'),'utf8'));
   await page.clock.install({time:new Date('2026-12-12T20:08:00+07:00')});
   await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
   await page.addInitScript(store=>{if(location.protocol==='about:'||sessionStorage.getItem('r56-seeded'))return;sessionStorage.setItem('r56-seeded','1');for(const [k,v] of Object.entries(store))localStorage.setItem(k,v);},store);
   await page.goto(fr?'/fr':'/');
   await page.getByRole('button',{name:'Pizza',exact:true}).tap();
   await page.getByRole('button',{name:L('Sourdough pizza','Pizza au levain'),exact:true}).tap();
   await page.getByRole('button',{name:L(/^Quantity →$/,/^Quantité →$/)}).tap();
   for(let i=0;i<6&&!(await page.locator('input[type=datetime-local]:visible').count());i++){
    const counter=page.getByRole('button',{name:L('On the counter','Sur le plan de travail'),exact:true});
    if(await counter.isVisible().catch(()=>false)){await counter.tap();await page.waitForTimeout(400);}
    if(!(await page.locator('input[type=datetime-local]:visible').count()))await fwdB(page).tap();
    await page.waitForTimeout(400);
   }
   const t=page.getByLabel(L('Bake date and time','Date et heure de cuisson'),{exact:true});
   await t.fill('2026-12-18T19:00');await t.blur();
   await page.waitForTimeout(3000);
   // Then the weekday daytimes: the whole search runs again with them (round 55 blocked the page for seconds).
   const weekday=page.locator('[data-busy-chip=weekday]');
   if(await weekday.getAttribute('aria-pressed')!=='true')await weekday.evaluate(b=>b.click());
   let worst=0,searching=false;
   for(let i=0;i<120;i++){
    const s=Date.now();const busy=await page.evaluate(()=>!!document.querySelector('[data-searching-plan]'));worst=Math.max(worst,Date.now()-s);
    searching=searching||busy;
    if(!busy&&i>4)break;
    await page.waitForTimeout(250);
   }
   test.info().annotations.push({type:'worst answer (ms)',description:String(worst)});
   expect(worst).toBeLessThan(1000);
   await expect(page.locator('[data-searching-plan]')).toHaveCount(0,{timeout:120000});
   await page.getByRole('button',{name:L('Generate my recipe','Générer ma recette'),exact:true}).tap();
   await expect(page.locator('[data-decision-sheet]:visible')).toBeVisible({timeout:120000});
   expect(errors).toEqual([]);
  });

  test('3a, 3c: water in grams only; the rise\'s readiness cue on its row while it rises',async({page})=>{
   test.setTimeout(240000);
   await start(page,Date.parse('2026-12-11T08:00+07:00'),lang,{version:1,weekdayAsked:true,blockers:{sleep:{enabled:false,from:'23:00',to:'07:00'},work:{enabled:false,from:'09:00',to:'18:00'}}});
   await page.getByRole('button',{name:'Pizza',exact:true}).tap();
   await page.getByRole('button',{name:L('Classic Neapolitan','Napolitaine classique'),exact:true}).tap();
   await page.getByRole('button',{name:L(/^Quantity →$/,/^Quantité →$/)}).tap();
   await toBakeTime(page);
   await bakeTime(page,fr,'2026-12-11T19:30');
   await page.getByRole('button',{name:L('Generate my recipe','Générer ma recette'),exact:true}).tap();
   await keep(page);
   // 3a: no "404 ml" under "404 g" on the Recipe (metric, with a scale).
   const recipeText=await page.locator('.bh-recipe-output:visible').first().innerText();
   expect(recipeText).toMatch(L(/Water/,/Eau/));
   expect(recipeText).not.toMatch(/\d\s?ml\b/);
   // 3c: inside the rise, the closed rise row says when it is ready.
   const s=await stored(page);
   const mix=+new Date(s.startTime);
   await toSection(page,L(/^Preparation/,/^Préparation/));
   await expect(page.locator('[data-rise-ready]')).toHaveCount(0);
   await page.clock.setSystemTime(mix+40*60000);
   await page.reload();
   await toSection(page,L(/^Preparation/,/^Préparation/));
   // Open (the rise is the step the clock is on) its card says it; closed, its row says it.
   // Round 82: the rise is no page; its folds are pages and its readiness sign is on the page of the action that ends
   // it ("Before shaping: …" / « Avant de façonner : … »), which the guide reaches by Next.
   // Without folds the rise's whole card (its "Ready when") is shown on that page as one of its parts.
   const ready=page.locator('section[data-guide-step]:visible').getByText(L(/Ready when|Before (shaping|the fridge): /,/Prête? quand|Avant (de façonner|le frigo)\u00a0: /)).filter({visible:true}).first();
   for(let i=0;i<4&&!(await ready.count());i++)await nextStep(page);
   await expect(ready).toBeVisible();
   // Round 78: Preparation is a direct guide (no closed rows): the rise is the page and its card says it.
  });
 });
}

for(const lang of ['en','fr'])test.describe(`round 56 Canada (${lang})`,()=>{
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.use({timezoneId:'America/Toronto',locale:fr?'fr-CA':'en-CA'});
 test('3d: Canadian names: the menu reads Canada; a pain de mie\'s flour is all-purpose (Five Roses)',async({page})=>{
  test.setTimeout(240000);
  await start(page,Date.parse('2026-12-10T09:00-05:00'),lang,{version:1,weekdayAsked:true});
  await page.getByRole('button',{name:L('Bread & meals','Pain & repas'),exact:true}).tap();
  await page.getByRole('button',{name:'Pain de mie',exact:true}).tap();
  await page.getByRole('button',{name:L(/^Quantity →$/,/^Quantité →$/)}).tap();
  await toBakeTime(page);
  await bakeTime(page,fr,'2026-12-12T12:00');
  await page.getByRole('button',{name:L('Generate my recipe','Générer ma recette'),exact:true}).tap();
  await keep(page);
  await toSection(page,L(/^Shopping/,/^Liste de courses/));
  await expect(page.getByText(L('All-purpose flour (e.g. Five Roses), not self-rising','Farine tout usage (p. ex. Five Roses), sans levure incorporée')).filter({visible:true}).first()).toBeVisible();
 });
});
