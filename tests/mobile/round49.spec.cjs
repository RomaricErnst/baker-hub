// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

// 6 Dec 2026 round 49 (CLAUDE.md, round 49): the owner's answers to round 48's questions. EN/FR, run at 320 and 390.
test.use({serviceWorkers:'block'});
const SGT=s=>Date.parse(s+'+08:00');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const profile=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_profile_v1')||'{}'));
async function start(page,at,lang,prof={version:1}){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(p=>{if(location.protocol==='about:')return;if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);},JSON.stringify(prof));
 await page.goto(lang==='fr'?'/fr':'/');
}
const fwd=page=>page.locator('.bh-batch-actions:visible [data-bh-forward]:visible');
async function setTime(page,fr,at){
 const t=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
 for(let i=0;i<4;i++){await page.waitForTimeout(300);await t.fill(at);await t.blur();await page.waitForTimeout(300);if((await t.inputValue())===at)break;}
}
async function generate(page,fr,style,at){
 await page.getByRole('button',{name:style.family,exact:true}).tap();
 await page.getByRole('button',{name:style.name,exact:true}).tap();
 await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
 await fwd(page).first().tap();await fwd(page).tap();
 await setTime(page,fr,at);
 await page.getByRole('button',{name:fr?'Générer ma recette':'Generate my recipe',exact:true}).tap();
 const sheet=page.locator('[data-decision-sheet]');await page.waitForTimeout(800);
 if(await sheet.locator('[data-simple-keep-all], [data-simple-keep]').count())await sheet.locator('[data-simple-keep-all], [data-simple-keep]').first().tap();
 await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
}
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);}
const onRecipe=page=>expect(page.locator('[data-navigation-page]')).toHaveAttribute('data-navigation-page',/recipe|plan/);

for(const lang of ['en','fr']){
 const fr=lang==='fr';
 const L=(en,f)=>fr?f:en;
 const NEAPOLITAN={family:'Pizza',name:L('Classic Neapolitan','Napolitaine classique')};
 test.describe(`round 49 ${lang}`,()=>{
  test('2: "No" to the weekday daytimes replans on the Recipe; a clash opens Before your recipe over it',async({page})=>{
   test.setTimeout(240000);
   // Tue 1 Dec 11:00, a Thursday 1:00pm lunch: the bake itself falls in the weekday daytime once it is declared.
   await start(page,SGT('2026-12-01T11:00'),lang);
   await generate(page,fr,NEAPOLITAN,'2026-12-03T13:00');
   const line=page.locator('[data-weekday-line]');
   await expect(line).toBeVisible();
   const before=await page.locator('[data-navigation-page]').getAttribute('data-navigation-page');
   await line.scrollIntoViewIfNeeded();
   await line.locator('[data-weekday-busy]').tap();
   await expect.poll(async()=>(await profile(page)).weekdayAsked).toBe(true);
   expect((await profile(page)).blockers.work.enabled).toBe(true);
   // The sheet opens over the Recipe: the page never left it.
   const sheet=page.locator('[data-weekday-host] [data-decision-sheet]');
   await expect(sheet).toBeVisible({timeout:60000});
   expect(await page.locator('[data-navigation-page]').getAttribute('data-navigation-page')).toBe(before);
   await expect(page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true})).toBeHidden();
   await expect(sheet.locator('#bh-decision-sheet-title')).toHaveText(L('Before your recipe','Avant votre recette'));
   // One brown button at most, inside the sheet; the Recipe's forward button is outlined behind it.
   const brown=await page.evaluate(()=>[...document.querySelectorAll('button')].filter(b=>b.offsetParent!==null&&getComputedStyle(b).backgroundColor==='rgb(107, 68, 35)').length);
   expect(brown).toBeLessThanOrEqual(1);
   await expect(sheet.locator('[data-decision-sheet-close]')).toHaveText(L('Back to the bake time','Retour à l’heure de cuisson'));
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r49-weekday-sheet-${lang}.png`)});
   // Keep: the recipe is made again where the baker is, with the weekday daytimes as busy times.
   await sheet.locator('[data-simple-keep-all], [data-simple-keep]').first().tap();
   await expect(page.locator('[data-decision-sheet]')).toHaveCount(0);
   await expect.poll(async()=>((await stored(page))?.blocks??[]).some(b=>/^Work · /.test(b.label))).toBe(true);
   expect(await page.locator('[data-navigation-page]').getAttribute('data-navigation-page')).toBe(before);
   await expect(page.locator('[data-weekday-line]')).toHaveCount(0);
   await expect(page.locator('[data-weekday-host]')).toHaveCount(0);
  });

  test('2: "No" with a plan that still fits: the recipe updates in place, no sheet',async({page})=>{
   test.setTimeout(240000);
   // Tue 1 Dec 11:00, a Saturday 7:00pm dinner: the plan kneads on Friday's daytime and fits once kneaded after work.
   await start(page,SGT('2026-12-01T11:00'),lang);
   await generate(page,fr,NEAPOLITAN,'2026-12-05T19:00');
   const line=page.locator('[data-weekday-line]');
   await expect(line).toBeVisible();
   const before=await page.locator('[data-navigation-page]').getAttribute('data-navigation-page');
   await line.scrollIntoViewIfNeeded();
   await line.locator('[data-weekday-busy]').tap();
   await expect.poll(async()=>((await stored(page))?.blocks??[]).some(b=>/^Work · /.test(b.label)),{timeout:60000}).toBe(true);
   await expect(page.locator('[data-weekday-host]')).toHaveCount(0,{timeout:60000});
   expect(await page.locator('[data-navigation-page]').getAttribute('data-navigation-page')).toBe(before);
   await expect(page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true})).toBeHidden();
   await expect.poll(async()=>(await stored(page))?.recipeGenerated).toBe(true);
   // The change is named where the baker is: Start Dough moves after work.
   await expect(page.locator('[data-plan-moved]:visible')).toContainText(L(/Plan updated: Start Dough Fri 6:00pm \(was 5:00pm\)/,/Plan mis à jour : Pétrir la pâte ven\. 18h00 \(au lieu de 17h00\)/));
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r49-weekday-fits-${lang}.png`)});
  });

  test('3: the focaccia\'s tray oil joins the olive-oil line, as an estimate',async({page})=>{
   test.setTimeout(240000);
   await start(page,SGT('2026-12-09T19:00'),lang,{version:1,weekdayAsked:true});
   await page.getByRole('button',{name:fr?'Pain & repas':'Bread & meals',exact:true}).tap();
   await page.getByRole('button',{name:/^Focaccia/}).first().tap();
   await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
   await fwd(page).first().tap();await fwd(page).tap();
   await setTime(page,fr,'2026-12-12T12:00');
   await page.getByRole('button',{name:fr?'Générer ma recette':'Generate my recipe',exact:true}).tap();
   const sheet=page.locator('[data-decision-sheet]');await page.waitForTimeout(800);
   if(await sheet.locator('[data-simple-keep-all], [data-simple-keep]').count())await sheet.locator('[data-simple-keep-all], [data-simple-keep]').first().tap();
   await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
   await page.locator('[data-recipe-next]:visible').tap();
   const oil=page.locator('label:visible',{hasText:L('Olive oil','Huile d’olive')});
   await expect(oil).toHaveCount(1);
   await expect(oil.locator('[data-shop-note]')).toHaveText(L(/^\d+\s?g for the dough \+ about \d tbsp for the tray$/,/^\d+\s?g pour la pâte \+ environ \d c\. à soupe pour la plaque$/));
   await noOverflow(page);
   await oil.scrollIntoViewIfNeeded();await page.screenshot({path:test.info().outputPath(`r49-tray-oil-${lang}.png`)});
  });

  test('2: Back to the bake time from the sheet over the Recipe',async({page})=>{
   test.setTimeout(240000);
   await start(page,SGT('2026-12-01T11:00'),lang);
   await generate(page,fr,NEAPOLITAN,'2026-12-03T13:00');
   await page.locator('[data-weekday-line]').scrollIntoViewIfNeeded();
   await page.locator('[data-weekday-line] [data-weekday-busy]').tap();
   const sheet=page.locator('[data-weekday-host] [data-decision-sheet]');
   await expect(sheet).toBeVisible({timeout:60000});
   await sheet.locator('[data-decision-sheet-close]').tap();
   await expect(page.locator('[data-decision-sheet]')).toHaveCount(0);
   await expect(page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true})).toBeVisible();
  });
 });
}
