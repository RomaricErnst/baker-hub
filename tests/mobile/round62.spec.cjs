const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

// Round 62 (14 Dec 2026, sourdough engine; CLAUDE.md Round 62). Dana: pain au levain, 21 °C, counter starter fed the day
// before (Simple's "On the counter"), work 8:30–18:30 on weekdays and nights 23:00–7:00, planned MONDAY evening for
// Saturday 10:00. The starter's depletion is judged at its first planned feed, not on Monday: nothing is fed "now", two
// refreshes sit in her free time on Thursday, the levain build before work on Friday, Start Dough after work, the bulk
// into the fridge at bedtime. No "Before your recipe" sheet; every time on the quarter hour. EN in full, FR as a smoke.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const forward=page=>page.locator('.bh-step-actions:visible [data-bh-forward]:visible');
const PROFILE={version:1,weekdayAsked:true,blockers:{sleep:{enabled:true,from:'23:00',to:'07:00'},work:{enabled:true,from:'08:30',to:'18:30'}}};
async function open(page,fr,at){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(p=>{if(location.protocol==='about:')return;if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);},JSON.stringify(PROFILE));
 await page.goto(fr?'/fr':'/');
}
async function dana(page,fr,bake){
 await page.getByRole('button',{name:fr?/^Pain/:/^Bread/}).first().tap();
 await page.getByRole('button',{name:/^(?:Pain au levain|Sourdough loaf)/}).first().tap();
 const qty=page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/});
 if(await qty.count())await qty.tap();
 await forward(page).tap();
 await page.getByRole('slider').first().fill('21');
 await forward(page).tap();
 await page.getByRole('button',{name:fr?'Sur le plan de travail':'On the counter',exact:true}).tap();
 await forward(page).tap();
 const date=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
 await date.fill(bake);await date.blur();
 const go=page.getByRole('button',{name:fr?'Générer ma recette':'Generate my recipe',exact:true});
 await expect(go).toBeEnabled({timeout:30000});await go.tap();
}
function offGrid(text,fr){
 // Round 121: "~8:35pm", when a bread can be cut, is an estimate on the 5-minute grid, as the pizzas' out time.
 const re=fr?/(?<!vers )\b(\d{1,2})h(\d{2})\b/g:/(?<!~)\b(\d{1,2}):(\d{2})\s?(?:am|pm)\b/gi;
 return [...text.matchAll(re)].filter(m=>!['00','15','30','45'].includes(m[2])).map(m=>m[0]);
}
const shot=(page,name)=>page.screenshot({path:test.info().outputPath(`${name}.png`),fullPage:false});
const NOW=SGT('2026-12-14T19:30'),H=3600000;

for(const fr of [false,true]){
 const lang=fr?'fr':'en';
 test.describe(`round 62 (${lang})`,()=>{
  test.use({locale:fr?'fr-FR':'en-GB'});
  test('Dana planned Monday for Saturday 10:00: a plan clear of her busy times, the starter fed when needed',async({page})=>{
   test.setTimeout(240000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await open(page,fr,NOW);
   await dana(page,fr,'2026-12-19T10:00');
   // The recipe is made at once: no sheet asks her to move the bake or to handle steps while asleep or at work.
   await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:120000}).toBe(true);
   await expect(page.locator('[data-decision-sheet]:visible, [data-simple-decision]:visible')).toHaveCount(0);
   const s=await stored(page);
   expect(s.styleKey).toBe('pain_levain');
   expect(+new Date(s.eatTime??s.bakeTime??SGT('2026-12-19T10:00'))).toBe(SGT('2026-12-19T10:00'));
   // Start Dough Friday after work, on the quarter hour.
   const mix=+new Date(s.startTime);
   expect(mix%900000).toBe(0);
   expect(mix).toBeGreaterThanOrEqual(SGT('2026-12-18T18:30'));
   expect(mix).toBeLessThan(SGT('2026-12-18T23:00'));
   // The starter: nothing to do on Monday or Tuesday, no refresh "now", no fridge hold; one or two refreshes then the build.
   const steps=(s.starterEvents??[]).filter(e=>e.kind!=='last_fed'&&!e.historicalStorage).map(e=>({kind:e.kind,at:+new Date(e.time)}));
   expect(steps.map(e=>e.kind).filter(k=>['refresh','fridge_in','fridge_out'].includes(k))).toEqual([]);
   const refreshes=steps.filter(e=>e.kind==='intermediate_refresh'),build=steps.filter(e=>e.kind==='pre_mix');
   expect(build.length).toBe(1);
   expect(refreshes.length).toBeGreaterThanOrEqual(1);
   expect(refreshes.length).toBeLessThanOrEqual(2);
   expect(Math.min(...steps.map(e=>e.at))).toBeGreaterThan(NOW+48*H);
   expect(steps.filter(e=>e.at%900000!==0)).toEqual([]);
   // Each feed in her free time: before work (7:00–8:30) or after it (18:30–23:00), never at night.
   for(const e of steps){
    const d=new Date(e.at+8*H),m=d.getUTCHours()*60+d.getUTCMinutes();
    expect(m>=7*60&&m<8*60+30||m>=18*60+30&&m<23*60,`${e.kind} ${d.toISOString()}`).toBe(true);
   }
   expect(build[0].at).toBeLessThan(SGT('2026-12-18T08:30'));
   expect(build[0].at).toBeGreaterThanOrEqual(SGT('2026-12-18T07:00'));
   if(!fr){
    // The plan on the Recipe: every step listed, none tagged busy, every time on the quarter hour.
    const all=page.locator('[data-plan-all-steps]:visible').first();
    if(await all.count()&&await all.getAttribute('aria-expanded')==='false')await all.tap();
    const plan=page.locator('[data-recipe-plan]:visible').first();
    await expect(plan).toBeVisible();
    const text=await plan.innerText();
    expect(text).not.toMatch(/during a busy time/i);
    expect(text).toMatch(/Feed the starter/i);
    expect(text).toMatch(/Final feed/i); // round 66: the feed before mixing is "Final feed"
    expect(offGrid(text,fr)).toEqual([]);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
    await plan.scrollIntoViewIfNeeded();
    await shot(page,`r62-monday-plan-${lang}`);
   }else{
    const plan=page.locator('[data-recipe-plan]:visible').first();
    await expect(plan).toBeVisible();
    expect(offGrid(await plan.innerText(),fr)).toEqual([]);
    await shot(page,`r62-monday-plan-${lang}`);
   }
   expect(errors).toEqual([]);
  });
 });
}
