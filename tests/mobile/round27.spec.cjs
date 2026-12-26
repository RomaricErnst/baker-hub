// Round 61h: a context of its own takes the config's storage (the one-time pointers seen).
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

// 30 Nov 2026 round 27, EN and FR.
// T1 a weekday Roman tray dinner around work and nights is mixed the evening before and kept in the fridge.
// H2 Custom's fridge time: a time the bake window cannot hold says so and offers the longest that fits; an entered
//    amount puts it back to Auto, in one line.
// H3 "Ask about this step" under the open step; the box sends the step's own words.
// H5 en-US starts in imperial, salt in grams.
// H7 a repeating busy time with its own name.
// S1 is swept through the real picker (round 27 report, tests/roundtrip).
// R27_SHOTS=<dir> saves screenshots for review.
const shot=async(page,name)=>{if(process.env.R27_SHOTS)await page.screenshot({path:`${process.env.R27_SHOTS}/${name}-${page.viewportSize().width}.png`,fullPage:true});};
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const forward=page=>page.locator('.bh-step-actions:visible [data-bh-forward]:visible');
async function visit(context,at,lang){
 const page=await context.newPage();
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.goto(lang==='fr'?'/fr':'/');
 return page;
}
async function generate(page,fr,bake){
 const date=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
 await date.fill(bake);await date.blur();
 const go=page.getByRole('button',{name:fr?'Générer ma recette':'Generate my recipe',exact:true});
 await expect(go).toBeEnabled({timeout:20000});await go.tap();
 await page.waitForTimeout(800);
}
async function section(page,fr,name){
 const t=page.locator('.bh-bake-navigator-trigger');
 if(await t.getAttribute('aria-expanded')!=='true')await t.tap();
 await page.getByRole('navigation',{name:fr?'Votre fournée':'Your bake',exact:true}).getByRole('button').filter({has:page.getByText(name,{exact:true})}).first().tap();
}
async function neapolitan(page,fr,temp){
 await page.getByRole('button',{name:/^Pizza/}).first().tap();
 await page.getByRole('button',{name:fr?/^Napolitaine/:/^Classic Neapolitan/}).first().tap();
 await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
 await forward(page).tap();
 await page.getByRole('slider').first().fill(String(temp));
 await forward(page).tap();
}

// Round 114: an ingredient's amount is a figure over its name.
for(const lang of ['en','fr']){
 const fr=lang==='fr';
 test.describe(`round 27 (${lang})`,()=>{
  test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB'});

  test('T1: a weekday Roman tray dinner is mixed the evening before and kept in the fridge',async({context})=>{
   test.setTimeout(120000);
   await context.addInitScript(()=>{if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',JSON.stringify({version:1,blockers:{sleep:{enabled:true,from:'23:00',to:'07:00'},work:{enabled:true,from:'09:00',to:'18:00'}}}));});
   const page=await visit(context,'2026-12-07T12:00:00+08:00',lang);
   await page.getByRole('button',{name:/^Pizza/}).first().tap();
   await page.getByRole('button',{name:fr?/^Romaine sur plaque/:/^Roman tray pizza/}).first().tap();
   await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
   await forward(page).tap();
   await page.getByRole('slider').first().fill('22');
   await forward(page).tap();
   await generate(page,fr,'2026-12-09T20:30');
   await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:20000}).toBe(true);
   await expect(page.locator('[data-simple-decision]:visible')).toHaveCount(0);
   const s=await stored(page);
   const at=await page.evaluate(([a,b])=>[new Date(a).getDay(),new Date(a).getHours(),new Date(b).getDay(),new Date(b).getHours()],[s.startTime,s.eatTime]);
   expect(at[0]).toBe(2);expect(at[1]).toBeGreaterThanOrEqual(18);
   expect(at.slice(2)).toEqual([3,20]);
   await shot(page,'t1-plan');
   await expect(page.getByText(fr?/pendant un moment occupé/:/during a busy time/).filter({visible:true})).toHaveCount(0);
  });

  test('H2: a fridge time the bake cannot hold says so and offers the longest; an amount puts it back to Auto',async({page})=>{
   test.setTimeout(120000);
   const NOW=Date.parse('2026-10-03T09:00:00+08:00'),BAKE=Date.parse('2026-10-04T19:00:00+08:00');
   await page.clock.setFixedTime(NOW);
   const data={version:1,savedAt:NOW,tab:'custom',bakeType:'pizza',styleKey:'neapolitan',numItems:4,itemWeight:260,pizzaDiameter:30,ovenType:'pizza_oven',mixerType:'hand',yeastType:'instant',kitchenTemp:22,humidity:'normal',fridgeTemp:6,flourBlend:null,prefermentType:'none',prefOffsetH:0,prefGoesInFridge:false,flourInFridge:false,startTime:BAKE-24*3600000,eatTime:BAKE,blocks:[],recipeGenerated:false,modeChosen:true,qtyChosen:true,flourChosen:true,prefermentChosen:true,customKitchenConfirmed:true,activeStep:7,advancedStep:9,highestStep:7,advancedHighestStep:10,setupOverview:false,activeTab:'setup'};
   await page.addInitScript(data=>{
    if(!sessionStorage.getItem('r27-seeded')){localStorage.setItem('bh_session_v1',JSON.stringify(data));sessionStorage.setItem('r27-seeded','1');}
    sessionStorage.setItem('bh_locale_resume',JSON.stringify({activeStep:7,advancedStep:9,setupOverview:false,activeTab:'setup'}));
   },data);
   await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
   await page.goto(fr?'/fr':'/');
   await page.locator('#step-9 .bh-step-actions').getByRole('button',{name:fr?'Étape précédente':'Previous step',exact:true}).tap();
   // Round 42 (7): the fridge time sits under "+ Fridge & temperatures".
   await page.locator('#step-10:visible [data-finetune-chip="temps"]').tap();
   const row=page.locator('#step-10:visible [data-fridge-time]');
   await expect(row).toBeVisible();
   const select=row.getByRole('combobox',{name:fr?'Temps au frigo':'Fridge time',exact:true});
   await expect(select).toHaveValue('auto');
   // 34 h before the bake: 48 h in the fridge cannot fit; the longest that fits is 24 h.
   await select.selectOption('48');
   await expect(row.locator('[data-fridge-time-nofit]')).toContainText(fr?'48 h au frigo ne tiennent pas avant votre cuisson.':'48 h in the fridge doesn’t fit before your bake.');
   await shot(page,'h2-nofit');
   await row.locator('[data-fridge-time-longest]').tap();
   await expect(select).toHaveValue('24');
   await expect.poll(async()=>(await stored(page))?.fridgeTimeH,{timeout:10000}).toBe(24);
   // An entered amount and a fridge time exclude each other: the amount wins, one line says so.
   const yeast=page.locator('#step-10:visible').getByRole('textbox',{name:fr?/^Levure/:/^Yeast/}).first();
   await yeast.fill(fr?'0,1':'0.1');await yeast.blur();
   await expect(select).toHaveValue('auto');
   await expect(row.locator('[data-fridge-time-note]')).toContainText(fr?'Temps au frigo revenu à Auto':'Fridge time is back to Auto');
   await expect.poll(async()=>(await stored(page))?.fridgeTimeH,{timeout:10000}).toBe(undefined);
  });

  test('H3: each step asks about itself, with the step\'s own words',async({browser})=>{
   test.setTimeout(150000);
   const context=await browser.newContext({storageState:test.info().project.use.storageState,serviceWorkers:'block',locale:fr?'fr-FR':'en-GB',timezoneId:'Asia/Singapore',viewport:{width:390,height:664},hasTouch:true,isMobile:true});
   const bodies=[];
   await context.route('**/api/bake-coach',async r=>{if(r.request().method()==='GET')return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({token:'t'})});
    bodies.push(JSON.parse(r.request().postData()||'{}'));return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({feedback:fr?'Gardez la position indiquée.':'Keep the rack shown.'})});});
   const page=await visit(context,'2026-11-28T12:00:00+08:00',lang);
   await neapolitan(page,fr,22);
   await generate(page,fr,'2026-11-29T19:30');
   await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:20000}).toBe(true);
   await section(page,fr,fr?'Préparation':'Preparation');
   const step=page.getByRole('button',{name:fr?/^Pétrir la pâte/:/^Start Dough/}).filter({visible:true}).first();
   if(await step.count())await step.tap();
   const open=page.locator('[data-guide-step]:visible:has([id^="bake-step-"])').first(); // round 70 (A): a preview has no Step done
   const line=open.getByRole('button',{name:fr?'Poser une question sur cette étape':'Ask about this step',exact:true});
   await expect(line).toBeVisible();
   // The tips stay folded.
   expect(await open.locator('details[open]').count()).toBe(0);
   await line.tap();
   const box=open.getByRole('textbox',{name:fr?'Une question sur cette étape ?':'A question about this step?',exact:true});
   await expect(box).toBeVisible();
   await shot(page,'h3-ask');
   await box.fill(fr?'Elle colle ?':'Is it sticky?');
   await open.getByRole('button',{name:fr?'Demander':'Ask',exact:true}).tap();
   await expect(open.locator('[data-maestro-answer]')).toBeVisible({timeout:20000});
   const title=await open.getAttribute('data-guide-title');
   expect(bodies.length).toBe(1);
   expect(bodies[0].stepFacts).toContain(title);
   await context.close();
  });

  test('H7: a repeating busy time keeps its own name and carries to the profile',async({context})=>{
   test.setTimeout(120000);
   const page=await visit(context,'2026-11-28T12:00:00+08:00',lang);
   await neapolitan(page,fr,22);
   const date=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
   await date.fill('2026-12-01T19:30');await date.blur();
   await page.getByRole('button',{name:fr?/Ajouter un moment/:/Add a busy time/}).filter({visible:true}).first().tap();
   await page.getByRole('textbox',{name:fr?'Nom de cette indisponibilité':'Name of this busy time',exact:true}).fill(fr?'Sommeil':'Sleep');
   await page.locator('[data-busy-repeat]').selectOption('daily');
   await page.getByLabel(fr?'Occupé à partir de':'Busy from',{exact:true}).fill('09:00');
   await page.getByLabel(fr?'Occupé jusqu’à':'Busy until',{exact:true}).fill('16:00');
   await page.getByRole('button',{name:fr?/^Ajouter$/:/^Add$/}).filter({visible:true}).first().tap();
   await expect(page.getByText(fr?/tous les jours · 9h00 → 16h00/:/every day · 9:00am → 4:00pm/).filter({visible:true}).first()).toBeVisible();
   await shot(page,'h7-chip');
   const profile=await page.evaluate(()=>JSON.parse(localStorage.getItem('bh_profile_v1')||'{}'));
   expect(profile.customBusy?.map(c=>[c.label,c.repeat,c.from,c.to])).toEqual([[fr?'Sommeil':'Sleep','daily','09:00','16:00']]);
   const s=await stored(page);
   expect((s.blocks??[]).filter(b=>b.label===(fr?'Sommeil':'Sleep')).length).toBeGreaterThanOrEqual(2);
  });
 });
}

test.describe('round 27 (en-US)',()=>{
 test.use({timezoneId:'America/New_York',locale:'en-US'});
 test('H5: en-US starts in imperial, with salt in table-salt teaspoons and grams',async({context})=>{
  test.setTimeout(120000);
  const page=await visit(context,'2026-11-28T12:00:00-05:00','en');
  // The kitchen slider (kept in °C) reads in °F before any choice: aria-valuetext "72°F · Mild".
  await neapolitan(page,false,22);
  await generate(page,false,'2026-11-29T19:30');
  await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:20000}).toBe(true);
  await shot(page,'h5-recipe');
  const text=(await page.locator('body').innerText());
  expect(text).toMatch(/\d+(\.\d)? oz/);
  // Round 29 (owner): salt in table-salt teaspoons with grams beside them, never ounces.
  expect(text).toMatch(/[\d ⅛¼⅜½⅝¾⅞]+ tsp\s+table salt\s+\d+ g\s+Salt/);
  expect(await page.evaluate(()=>localStorage.getItem('bh_units'))).toBe(null);
 });
});
