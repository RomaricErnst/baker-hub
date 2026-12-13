const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

// Round 61e (14 Dec 2026, engine; CLAUDE.md Round 61e). Dana: pain au levain, 21 °C, counter starter fed the day before
// (Simple's "On the counter"), work 8:30–18:30 on weekdays and nights 23:00–7:00. EN/FR, 320 and 390.
// (4) Planned Thursday for Saturday 6:45pm: the plan has no one-hour fridge spell ("Fridge 1 h 15, then out 5 h"): the dough
//     is shaped at the end of its bulk and proofs at room temperature.
// (2) Planned Monday for Saturday 10:00: no plan is clear of her busy times; the sheet lists the steps that fall in them,
//     every time on the quarter hour (the mix read "7:14am", the starter's fridge step was judged at 6:59 and shown 7:00).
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
// Every clock time in a text sits on the quarter hour (EN "7:15am", FR "19h15").
function offGrid(text,fr){
 const re=fr?/\b(\d{1,2})h(\d{2})\b/g:/\b(\d{1,2}):(\d{2})\s?(?:am|pm)\b/gi;
 return [...text.matchAll(re)].filter(m=>!['00','15','30','45'].includes(m[2])).map(m=>m[0]);
}
const shot=(page,name)=>page.screenshot({path:test.info().outputPath(`${name}.png`),fullPage:false});

for(const fr of [false,true]){
 const L=(en,f)=>fr?f:en, lang=fr?'fr':'en';
 test.describe(`round 61e (${lang})`,()=>{
  test.use({locale:fr?'fr-FR':'en-GB'});

  test('4: Saturday 6:45pm planned Thursday: no short fridge spell, the loaf proofs at room temperature',async({page})=>{
   test.setTimeout(240000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await open(page,fr,SGT('2026-12-17T19:30'));
   await dana(page,fr,'2026-12-19T18:45');
   await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:120000}).toBe(true);
   const s=await stored(page);
   expect(s.styleKey).toBe('pain_levain');
   expect((s.blocks??[]).length).toBeGreaterThan(0);
   const all=page.locator('[data-plan-all-steps]:visible').first();
   if(await all.count()&&await all.getAttribute('aria-expanded')==='false')await all.tap();
   const plan=page.locator('[data-recipe-plan]:visible').first();
   await expect(plan).toBeVisible();
   const text=await plan.innerText();
   // No dough step into or out of the fridge (the starter's own fridge steps may stay).
   expect(text).not.toMatch(L(/Dough into the fridge|Take the dough out of the fridge|loaf out of the fridge/i,/Pâte au réfrigérateur|Sortir la pâte du réfrigérateur|pâton du réfrigérateur/i));
   expect(offGrid(text,fr)).toEqual([]);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
   await plan.scrollIntoViewIfNeeded();
   await shot(page,`r61e-sat-645-${lang}`);
   expect(errors).toEqual([]);
  });

  test('2: Saturday 10:00 planned Monday: the sheet names the steps in her busy times on the quarter hour',async({page})=>{
   test.setTimeout(300000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await open(page,fr,SGT('2026-12-14T19:30'));
   await dana(page,fr,'2026-12-19T10:00');
   const list=page.locator('[data-decision-sheet] details li:visible, [data-simple-decision] details li:visible');
   const sheet=page.locator('[data-decision-sheet]:visible, [data-simple-decision]:visible').first();
   await expect(sheet).toBeVisible({timeout:180000});
   const see=sheet.locator('summary').filter({hasText:L('See which','Voir lesquelles')});
   if(await see.count())await see.first().tap();
   await expect(list.first()).toBeVisible({timeout:30000});
   const items=await list.allInnerTexts();
   expect(items.length).toBeGreaterThan(0);
   expect(offGrid(items.join('\n'),fr)).toEqual([]);
   await shot(page,`r61e-monday-sheet-${lang}`);
   // Keep: the plan saved has its mix and every starter step on the quarter hour (the shown times are the plan's).
   await sheet.locator('[data-simple-keep-all], [data-simple-keep]').first().tap();
   const create=page.getByRole('button',{name:fr?/^Créer ma recette/:/^Create my recipe/}).filter({visible:true});
   await page.waitForTimeout(800);
   if(!(await stored(page))?.recipeGenerated&&await create.count()&&await create.first().isEnabled())await create.first().tap();
   await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
   const saved=await stored(page);
   expect(saved.startTime%900000).toBe(0);
   const steps=(saved.starterEvents??[]).filter(e=>e.kind!=='last_fed'&&!e.historicalStorage).map(e=>+(e.time??e.t));
   expect(steps.length).toBeGreaterThan(0);
   expect(steps.filter(t=>t%900000!==0)).toEqual([]);
   expect(errors).toEqual([]);
  });
 });
}
