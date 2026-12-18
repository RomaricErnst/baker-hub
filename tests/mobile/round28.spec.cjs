const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

// 30 Nov 2026 round 28, EN and FR (times read in Asia/Singapore).
// B1 switching the family of a bake with a recipe asks once: Replace retires the old bake; Plan both keeps it, and
//    the new bake's busy times show it as one dated line.
// H6 en-US starts with US ingredient names (and imperial units, round 27).
// Polish: the bread chips read as the headings they jump to.
// B2, H1–H3 and the engine parts are covered by tests/round28.test.cjs and the round-28 sweeps.
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const journal=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_journal_v1')||'[]').map(e=>e.styleKey));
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
async function newYork(page,fr){
 await page.getByRole('button',{name:/^Pizza/}).first().tap();
 await page.getByRole('button',{name:fr?/^Pizza new-yorkaise/:/^New York pizza/}).first().tap();
 await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
 await forward(page).tap();
 await forward(page).tap();
}
async function toFamilyChooser(page,fr){
 const t=page.locator('.bh-bake-navigator-trigger');
 if(await t.getAttribute('aria-expanded')!=='true')await t.tap();
 await page.getByRole('navigation',{name:fr?'Votre fournée':'Your bake',exact:true}).getByRole('button').filter({has:page.getByText(fr?'Mes choix':'My choices',{exact:true})}).first().tap();
 await page.getByRole('button',{name:fr?'Modifier : Style':'Edit: Style',exact:true}).tap();
 await page.locator('.bh-style-confirm .bh-back-action').tap();
 await page.getByRole('button',{name:fr?'Pain & repas':'Bread & meals',exact:true}).tap();
}

for(const lang of ['en','fr']){
 const fr=lang==='fr';
 test.describe(`round 28 (${lang})`,()=>{
  test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB',serviceWorkers:'block'});

  test('B1: switching to bread asks once; Replace retires the pizza',async({context})=>{
   test.setTimeout(120000);
   const page=await visit(context,'2026-11-30T15:00:00+08:00',lang);
   await newYork(page,fr);
   await generate(page,fr,'2026-12-05T13:00');
   await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:20000}).toBe(true);
   expect(await journal(page)).toEqual(['newyork']);
   await toFamilyChooser(page,fr);
   const dialog=page.locator('dialog[data-switch-bake]');
   await expect(dialog).toBeVisible();
   await expect(dialog.getByRole('heading')).toHaveText(fr?'Remplacer votre pizza new-yorkaise, ou prévoir les deux ?':'Replace your New York pizza, or plan both?');
   await dialog.getByRole('button',{name:fr?'Remplacer':'Replace',exact:true}).tap();
   await expect(dialog).toHaveCount(0);
   await expect(page.getByRole('heading',{name:fr?'Choisissez votre pain':'Choose your bread'})).toBeVisible();
   expect(await journal(page)).toEqual([]);
  });

  test('B1: Plan both keeps the pizza; the new bake shows it as one dated busy line',async({context})=>{
   test.setTimeout(150000);
   const page=await visit(context,'2026-11-30T15:00:00+08:00',lang);
   await newYork(page,fr);
   await generate(page,fr,'2026-12-05T13:00');
   await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:20000}).toBe(true);
   await toFamilyChooser(page,fr);
   await page.locator('dialog[data-switch-bake]').getByRole('button',{name:fr?'Prévoir les deux':'Plan both',exact:true}).tap();
   await page.getByRole('button',{name:/^Focaccia/}).first().tap();
   await page.locator('.bh-style-confirm [data-bh-forward]').tap();
   for(let i=0;i<3&&!(await page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true}).count());i++)await forward(page).tap();
   const date=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
   await date.fill('2026-12-05T13:00');await date.blur();
   const line=page.locator('[data-other-bake-busy]');
   await expect(line).toHaveCount(1);
   await expect(line).toContainText(fr?'(autre fournée)':'(other bake)');
   await expect(line).toContainText(fr?/sam\. /:/Sat /);
   expect(await journal(page)).toEqual(['newyork']);
  });

  test('Polish: the bread chips read as their section headings',async({context})=>{
   const page=await visit(context,'2026-11-30T15:00:00+08:00',lang);
   await page.getByRole('button',{name:fr?'Pain & repas':'Bread & meals',exact:true}).tap();
   const chips=await page.locator('.bh-bread-jumps a').allTextContents();
   const heads=await page.locator('h3.bh-bread-group').allTextContents();
   expect(chips).toEqual(heads);
   if(!fr)await expect(page.getByRole('button',{name:/^Wholemeal bread/})).toBeVisible();
  });
 });
}

test.describe('round 28 (en-US)',()=>{
 test.use({timezoneId:'America/New_York',locale:'en-US',serviceWorkers:'block'});
 test('H6: a fresh en-US profile starts with US ingredient names and imperial units',async({context})=>{
  const page=await visit(context,'2026-11-30T10:00:00-05:00','en');
  await page.getByRole('button',{name:'Menu',exact:true}).tap();
  await page.getByRole('button',{name:'Language & units',exact:true}).tap();
  await expect(page.getByLabel(/Ingredient names for/)).toHaveValue('us');
  await expect(page.getByLabel(/^Units/)).toHaveValue('imperial');
 });
});
