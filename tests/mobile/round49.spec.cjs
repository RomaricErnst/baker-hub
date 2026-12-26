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
   await page.locator('[data-plan-cue-shop]:visible').first().tap(); // round 76: the Shopping list is the named link above Key times
   const oil=page.locator('[data-shop-row]:visible',{hasText:L('Olive oil','Huile d’olive')});
   await expect(oil).toHaveCount(1);
   await expect(oil.locator('[data-shop-note]')).toHaveText(L(/^\d+\s?g for the dough \+ about \d tbsp for the tray$/,/^\d+\s?g pour la pâte \+ environ \d c\. à soupe pour la plaque$/));
   await noOverflow(page);
   await oil.scrollIntoViewIfNeeded();await page.screenshot({path:test.info().outputPath(`r49-tray-oil-${lang}.png`)});
  });

 });
}
