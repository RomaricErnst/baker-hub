// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →
const fs=require('node:fs'),path=require('node:path');

// 9 Dec 2026 round 57 (CLAUDE.md, round 57): a protocol adapted to the flour. (1) a water reserve (bassinage) for a
// 65 %+ dough kneaded by hand or in a hot kitchen; (3) a biga with a light flour says so once, the poolish as the way.
// EN/FR, at 320 and 390.
test.use({serviceWorkers:'block'});
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const overflow=page=>page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
const fwdB=page=>page.locator('.bh-batch-actions:visible [data-bh-forward]:visible');
async function start(page,at,lang,last){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([p,l])=>{if(location.protocol==='about:')return;if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);if(l&&!localStorage.getItem('bh_last_equipment_v1'))localStorage.setItem('bh_last_equipment_v1',l);},
  [JSON.stringify({version:1,weekdayAsked:true}),JSON.stringify(last??null)]);
 await page.goto(lang==='fr'?'/fr':'/');
}
async function bakeTime(page,fr,bake){
 const t=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
 for(let i=0;i<4;i++){await page.waitForTimeout(300);await t.fill(bake);await t.blur();await page.waitForTimeout(300);if((await t.inputValue())===bake)break;}
}
async function keep(page){
 const sheet=page.locator('[data-decision-sheet]');await page.waitForTimeout(1200);
 if(await sheet.locator('[data-simple-keep-all], [data-simple-keep]').count())await sheet.locator('[data-simple-keep-all], [data-simple-keep]').first().tap();
 await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:90000}).toBe(true);
}
async function toSection(page,re){
 await page.locator('.bh-bake-navigator-trigger').first().tap();
 await page.getByRole('dialog').getByRole('button',{name:re}).first().tap();
 await page.waitForTimeout(500);
}
const fixture=name=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',name),'utf8'));

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 57 (${lang})`,()=>{
  test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB'});

  test('1: a 66 % Neapolitan kneaded by hand in a 30 °C kitchen: Water 1, then Water 2 only if the dough holds',async({page})=>{
   test.setTimeout(240000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,Date.parse('2026-12-09T18:00+08:00'),lang,{kitchenTemp:30});
   await page.getByRole('button',{name:'Pizza',exact:true}).tap();
   await page.getByRole('button',{name:L('Classic Neapolitan','Napolitaine classique'),exact:true}).tap();
   await page.getByRole('button',{name:L(/^Quantity →$/,/^Quantité →$/)}).tap();
   await fwdB(page).first().tap();await fwdB(page).tap();
   await bakeTime(page,fr,'2026-12-11T19:30');
   await page.getByRole('button',{name:L('Generate my recipe','Générer ma recette'),exact:true}).tap();
   await keep(page);
   const s=await stored(page);
   expect(s.kitchenTemp).toBe(30);
   // Round 88 (owner: the Recipe says what, Preparation says how): the Recipe names no reserve; Preparation's mixing step
   // says "Hold back 35 g; add it only if the dough holds." where the water goes in.
   const reserve=page.locator('[data-water-total]:visible').first();
   await expect(reserve).toBeVisible({timeout:20000});
   await expect(page.locator('[data-water-reserve]')).toHaveCount(0);
   await reserve.evaluate(e=>e.scrollIntoView({block:'center'}));await page.waitForTimeout(200);
   await page.screenshot({path:test.info().outputPath(`water-reserve-${lang}.png`)});
   expect(await overflow(page)).toBeLessThanOrEqual(1);
   // Preparation's Start Dough: Water 1 with the flour, Water 2 once the dough holds, and when to leave it out.
   await toSection(page,L(/^Preparation/,/^Préparation/));
   const card=page.locator('[data-guide-step]:visible').filter({hasText:L('Water held back','Eau gardée de côté')}).first();
   if(!(await card.count())){await page.getByRole('button',{name:L(/^Start Dough/,/^Pétrir la pâte/)}).first().tap();await page.waitForTimeout(500);}
   // Round 68 (05): the reserve step leads with its decision.
   // Round 85 (owner A): the Recipe's labels, "Water held back · 35 g".
   await expect(page.getByText(L(/^Water held back · the rest$/,/^Eau gardée de côté · le reste$/)).first()).toBeVisible({timeout:20000});
   // Round 113 (B6): beside ice the reserve is named as water. Round 115 (A1): a spoonful of it dissolves the dry yeast.
   await expect(page.getByText(L(/Keep \d+ g of the water aside, not the ice: a little for the yeast, the rest only if the dough holds\./,/Gardez \d+\s?g d’eau de côté, pas la glace\s: un peu pour la levure, le reste seulement si la pâte tient\./)).first()).toBeVisible();
   await expect(page.getByText(L(/Leave the reserve out\./,/N’ajoutez pas la réserve\./)).first()).toBeVisible();
   expect(await overflow(page)).toBeLessThanOrEqual(1);
   expect(errors).toEqual([]);
  });

  test.describe('Nantes biga fixture',()=>{
  test.use({timezoneId:'Europe/Paris'});
  test('3: a biga with Nuvola (W 270–290): one quiet line on the Recipe, the poolish one tap away; ',async({page})=>{
   test.setTimeout(240000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const at=Date.parse('2026-12-08T17:30:00+01:00');
   const store=fixture('r52-nantes-biga.json');
   const session=typeof store.bh_session_v1==='string'?JSON.parse(store.bh_session_v1):store.bh_session_v1;
   session.flourBlend={flour1:'pizza00',flour2:null,ratio1:100,w1:280,wOverride:280,w1Source:'typical',brandProduct:'Caputo Nuvola'};
   session.activeTab='recipe';
   store.bh_session_v1=JSON.stringify(session);
   for(const k of Object.keys(store))if(typeof store[k]!=='string')store[k]=JSON.stringify(store[k]);
   await page.clock.install({time:new Date(at)});
   await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
   await page.addInitScript(s=>{if(location.protocol==='about:'||localStorage.getItem('bh_session_v1'))return;for(const [k,v] of Object.entries(s))localStorage.setItem(k,v);},store);
   await page.goto(fr?'/fr':'/');
   const resume=page.locator(HOME_RESUME).first();
   await expect(resume.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:20000});
   if(await resume.isVisible().catch(()=>false))await resume.tap();
   await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:20000});
   if(!(await page.locator('[data-recipe-stages]:visible').count()))await toSection(page,L(/^Recipe/,/^Recette/));
   const note=page.locator('[data-biga-flour-note]:visible');
   await expect(note).toBeVisible({timeout:30000});
   await expect(note).toContainText(L('Nuvola (W 270–290) is light for a long biga: a poolish suits it better.','Nuvola (W 270–290) est un peu faible pour une biga longue : un poolish lui convient mieux.'));
   await note.evaluate(e=>e.scrollIntoView({block:'center'}));await page.waitForTimeout(200);
   await page.screenshot({path:test.info().outputPath(`biga-note-recipe-${lang}.png`)});
   expect(await overflow(page)).toBeLessThanOrEqual(1);
   // Read as a stated W on reopening (the saved 'typical' source is re-read with today's rules).
   await expect.poll(async()=>(await stored(page)).flourBlend.w1Source).toBe('exact');
   // The way to the poolish: the Preferment step, with the same line and a quiet "Use a poolish".
   await note.getByRole('button',{name:L('See the poolish','Voir le poolish')}).tap();
   const stepNote=page.locator('[data-biga-flour-note]:visible');
   await expect(stepNote).toBeVisible({timeout:20000});
   await expect(stepNote.getByRole('button',{name:L('Use a poolish','Choisir le poolish')})).toBeVisible();
   await stepNote.evaluate(e=>e.scrollIntoView({block:'center'}));await page.waitForTimeout(200);
   await page.screenshot({path:test.info().outputPath(`biga-note-step-${lang}.png`)});
   expect(await overflow(page)).toBeLessThanOrEqual(1);
   expect(errors).toEqual([]);
  });
  });
 });
}
