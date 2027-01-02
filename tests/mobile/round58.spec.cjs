// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

// 13 Dec 2026 round 58 (CLAUDE.md, round 58): the flour model. The forum beginner in Custom names Caputo Nuvola (hand,
// standard home oven): "Why this value?" says his flour publishes no absorption, so its type sets the water and W the
// rise; Molino Pasini Verde (56 % on its sheet) takes 3 points less water; Caputo Manitoba Oro is much stronger than a
// Neapolitan's usual 00 and offers 48 h in the fridge; Details no longer prints an estimated water range; French
// names of kinds of flour find them. EN/FR, at 320 and 390.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const NOW=Date.parse('2026-12-14T09:00:00+08:00');
const BAKE=Date.parse('2026-12-16T19:15:00+08:00');
const seed={version:1,savedAt:NOW,tab:'custom',bakeType:'pizza',styleKey:'neapolitan',numItems:4,itemWeight:260,pizzaDiameter:30,ovenType:'home_oven_standard',mixerType:'hand',yeastType:'instant',kitchenTemp:22,humidity:'normal',fridgeTemp:6,
 flourBlend:null,prefermentType:'none',prefOffsetH:0,prefGoesInFridge:false,flourInFridge:false,eatTime:BAKE,blocks:[],recipeGenerated:false,modeChosen:true,qtyChosen:true,flourChosen:false,prefermentChosen:true,customKitchenConfirmed:true,
 confirmedSettings:['yeast=instant','method=none','climate=22','oven=home_oven_standard','mixer=hand'],activeStep:6,advancedStep:6,highestStep:7,advancedHighestStep:10,setupOverview:false,activeTab:'setup'};
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const overflow=page=>page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
async function open(page,fr){
 await page.clock.setFixedTime(NOW);
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(data=>{if(sessionStorage.getItem('r58-seeded'))return;sessionStorage.setItem('r58-seeded','1');localStorage.setItem('bh_profile_v1',JSON.stringify({version:1,weekdayAsked:true}));localStorage.setItem('bh_session_v1',JSON.stringify(data));
  sessionStorage.setItem('bh_locale_resume',JSON.stringify({activeStep:6,advancedStep:6,setupOverview:false,activeTab:'setup'}));},seed);
 await page.goto(fr?'/fr':'/');
}
async function pick(page,query,name){
 const search=page.locator('input[type="search"]:visible').first();
 const card=page.locator('button[aria-pressed]:visible').filter({hasText:name}).first();
 // Typed the instant the page opens, the text can be lost while the saved bake is being read: type it again then.
 await expect(async()=>{if(await search.inputValue()!==query)await search.fill(query);await expect(card).toBeVisible({timeout:3000});}).toPass({timeout:30000});
 await card.tap();
 await expect(page.locator('[data-flour-card][data-selected="true"]').filter({hasText:name}).first()).toBeVisible({timeout:20000});
}
async function toWhy(page,fr){
 for(let i=0;i<3;i++){await page.locator('[data-bh-forward]:visible').last().tap();await page.waitForTimeout(400);}
 const why=page.locator('#step-10:visible summary').filter({hasText:fr?'Pourquoi cette valeur':'Why this value'}).first();
 await why.tap();
 const note=page.locator('#step-10:visible [data-hydration-w-note]');
 await expect(note).toBeVisible({timeout:20000});
 await note.evaluate(e=>e.scrollIntoView({block:'center'}));
 return note;
}

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 58 (${lang})`,()=>{
  test.use({locale:fr?'fr-FR':'en-GB'});

  test('1: Caputo Nuvola: no estimated range in Details; its type sets the water, W the rise',async({page},info)=>{
   test.setTimeout(180000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await open(page,fr);
   await page.locator('input[type="search"]:visible').first().fill('Nuvola');
   await page.getByRole('button',{name:new RegExp(L('Photo and details','Photo et détails')+' · Caputo Nuvola$')}).tap();
   const dialog=page.getByRole('dialog',{name:'Caputo Nuvola'});
   await expect(dialog).toBeVisible();
   await expect(dialog).not.toContainText(L('Indicative hydration','Hydratation indicative'));
   await expect(dialog.locator('[data-flour-water-detail]')).toHaveCount(0);
   await dialog.getByRole('button',{name:L('Close','Fermer')}).tap();
   await pick(page,'Nuvola','Caputo Nuvola');
   await expect(page.locator('[data-flour-strength]')).toHaveCount(0);
   const note=await toWhy(page,fr);
   await expect(note).toHaveAttribute('data-flour-water','type');
   await expect(note).toHaveText(L('Caputo Nuvola: no absorption published, so its type sets the water; W sets the rise.','Caputo Nuvola : pas d’absorption publiée, son type fixe l’eau ; le W fixe la pousse.'));
   await page.screenshot({path:info.outputPath(`nuvola-why-${lang}.png`)});
   expect(await overflow(page)).toBeLessThanOrEqual(1);
   expect(errors).toEqual([]);
  });

  // Round 59 (owner): absorptions are compared only on the same moisture basis; Pasini's sheet and the reference flour's
  // are not, so Verde's 56 % is said and its type sets the water (it took 3 points less in round 58).
  test('2: Molino Pasini Verde (absorption 56 % on its sheet, another moisture basis) keeps its type\'s water',async({page},info)=>{
   test.setTimeout(180000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await open(page,fr);
   await pick(page,'Pasini Verde','Pasini Verde');
   const note=await toWhy(page,fr);
   await expect(note).toHaveAttribute('data-flour-water','type');
   await expect(note).toHaveText(L('Molino Pasini Verde tests at 56% absorption (Molino Pasini), on a moisture basis not comparable with the reference, so its type sets the water.','Molino Pasini Verde, absorption au test 56\u202f% (Molino Pasini), sur une base d’humidité non comparable à la référence\u00a0: son type fixe l’eau.')); // round 90 (6)
   await expect(page.locator('#step-10:visible details[open]').first()).not.toContainText(L('flour −3','farine −3'));
   await expect(page.locator('#step-10:visible').getByRole('textbox',{name:L(/^Hydration/,/^Hydratation/)})).toHaveValue('66');
   await page.screenshot({path:info.outputPath(`verde-why-${lang}.png`)});
   expect(await overflow(page)).toBeLessThanOrEqual(1);
   expect(errors).toEqual([]);
  });

  test('3: Caputo Manitoba Oro is much stronger than a Neapolitan\'s usual 00: one line, 48 h in the fridge one tap away',async({page},info)=>{
   test.setTimeout(180000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await open(page,fr);
   await pick(page,'Manitoba Oro','Manitoba Oro');
   const line=page.locator('[data-flour-strength="strong"]');
   await expect(line).toContainText(L('Caputo Manitoba Oro (W 360–380) is much stronger than this style’s usual flour: it is made for a long rise, 48 h or more in the fridge.','Caputo Manitoba Oro (W 360–380) est bien plus forte que la farine habituelle de ce style : elle est faite pour une longue pousse, 48 h ou plus au frigo.'));
   // Said once: the same flour's card in the results below carries no second tag.
   await expect(page.locator('button[aria-pressed]:visible').filter({hasText:'Manitoba Oro'}).locator('[data-flour-fit]')).toHaveCount(0);
   await line.evaluate(e=>e.scrollIntoView({block:'center'}));
   await page.screenshot({path:info.outputPath(`manitoba-line-${lang}.png`)});
   expect(await overflow(page)).toBeLessThanOrEqual(1);
   await line.getByRole('button',{name:L('Use 48 h in the fridge','Mettre 48 h au frigo')}).tap();
   await expect.poll(async()=>(await stored(page))?.fridgeTimeH,{timeout:15000}).toBe(48);
   await expect(line.getByRole('button')).toHaveCount(0);
   expect(errors).toEqual([]);
  });

  test('4: a kind of flour in the baker\'s words finds flours',async({page},info)=>{
   test.setTimeout(120000);
   await open(page,fr);
   const search=page.locator('input[type="search"]:visible').first();
   for(const q of fr?['farine à pain','farine de force','farine de seigle']:['bread flour','strong flour']){
    await search.fill(q);
    await expect(page.locator('[data-flour-none]')).toHaveCount(0);
    await expect(page.locator('button[aria-pressed]:visible').first()).toBeVisible();
   }
   await page.screenshot({path:info.outputPath(`search-${lang}.png`)});
   expect(await overflow(page)).toBeLessThanOrEqual(1);
  });
 });
}
