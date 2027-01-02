// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →
const fs=require('node:fs'),path=require('node:path');

// 16 Dec 2026 round 68 (CLAUDE.md, round 68): BakerHub-Mobile-Clarity. The Recipe named by its style (owner, item 08);
// the saved bake's start is its first step, the starter's take-out included (01); a home row opens its step and the ⋯
// sheet keeps the toppings (02); clash options lead with day and time (03); the navigator's six rows fit 480 px (04);
// the reserve step leads with its decision (05); Pizzas: the task in the heading, style and Filters fixed (06); My bakes
// rows lead with the oven time (07). Fixtures: r67-roman.json (Roman tray, Wed 16 Dec 7:30pm, SGT), r65-dana-loaf.json
// with its starter in the fridge. EN/FR, 320 and 390.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const fixture=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
const roman=fixture('r67-roman.json');
async function boot(page,{at,store,lang}){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([st])=>{if(location.protocol==='about:'||localStorage.getItem('bh_session_v1'))return;for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},[store||{bh_profile_v1:JSON.stringify({version:1,weekdayAsked:true}),bh_pointers_v1:'all'}]);
 await page.goto(lang==='fr'?'/fr':'/');
}
async function resume(page,fr){
 const res=page.locator(HOME_RESUME).first();
 await expect(res.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:20000});
 if(await res.isVisible().catch(()=>false))await res.tap();
 await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:20000});
}
async function toSection(page,re){await page.locator('.bh-bake-navigator-trigger').first().tap();await page.getByRole('dialog').getByRole('button',{name:re}).first().tap();await page.waitForTimeout(600);}
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);}
const inView=async loc=>{const b=await loc.boundingBox();return !!b&&b.y>=0&&b.y+b.height<=480;};

// Round 114: on home the time and the step are two lines, "9:15pm" / "Next: Fold 1" ("Now: …" when due); My bakes is always one tap away under the card.
// Round 114: the day and time, then what it makes, are two lines of one control.
for(const lang of ['en','fr']){
 const fr=lang==='fr';
 test(`${lang}: Recipe named by its style; quantity beside the date; Ingredients; navigator rows fit; reserve step`,async({page})=>{
  await boot(page,{at:SGT('2026-12-15T22:38'),lang,store:roman});await resume(page,fr);
  if(!(await page.locator('[data-recipe-plan]:visible').count()))await toSection(page,fr?/^Recette/:/^Recipe/);
  await expect(page.locator('[data-bake-title]')).toHaveText(fr?'Romaine sur plaque':'Roman tray pizza');
  await expect(page.locator('[data-bake-summary]')).toHaveText(fr?/^mer\. 16 déc\. · 19h302 × 700\s?g$/:/^Wed 16 Dec · 7:30pm2 × 700 g$/);
  await expect(page.locator('#bh-whole-dough-title')).toHaveText(fr?'Ingrédients':'Ingredients');
  for(const c of await page.locator('[data-view-chip]').all())expect((await c.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await noOverflow(page);
  await page.setViewportSize({width:page.viewportSize().width,height:480});
  await page.locator('.bh-bake-navigator-trigger').first().tap();
  const sheet=page.getByRole('dialog');
  await expect(sheet.locator('.bh-journey-part')).toHaveCount(6);
  // Round 114: the bake's name, its strip and larger rows: on a 480 px screen the sheet scrolls; its rows stay 44 px and Close in view.
  for(const row of await sheet.locator('.bh-journey-part').all())expect((await row.boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect(await inView(sheet.getByRole('button',{name:fr?'Fermer':'Close',exact:true}))).toBe(true);
  await expect(sheet.locator('.bh-journey-go')).toHaveCount(5); // every row but the current one changes page
  await sheet.getByRole('button',{name:fr?/^Préparation/:/^Preparation/}).first().tap();
  // Round 78: Preparation opens on a step; the first one is opened from "All steps" when it is not the page.
  if(!(await page.locator('section[data-guide-title]').first().isVisible())){await page.locator('section[data-direct-step]:visible [data-all-steps]').tap();await page.getByRole('dialog').locator('[data-sheet-row]').first().tap();}
  const reserve=page.locator('[data-step-ask-line]');
  await expect(reserve).toHaveCount(2);
  await expect(reserve.first()).toContainText(fr?/Elle se tient quand vous la soulevez/:'Holds together when you lift it?'/* round 155: a wet dough's own words */);
  await expect(reserve.nth(1)).toHaveText(fr?/^Elle s’étale\s\?\s*N’ajoutez pas la réserve\.$/:/^Runs flat\? Leave the reserve out\.$/);
  // Round 85 (owner A): the Recipe's labels in Preparation.
  // Round 115 (A1): a little of the 50 g dissolves the dry yeast; the reserve step is what is left.
  // Round 114: the two answers stand in the same step, under the words.
  await expect(page.getByText(fr?/^Eau gardée de côté · le reste/:/^Water held back · the rest/).filter({visible:true}).first()).toBeVisible();
 });
 test(`${lang}: a home row opens its step in Preparation; ⋯ resumes the toppings; time first`,async({page})=>{
  const st={...roman};const j=JSON.parse(st.bh_journal_v1);j.push({...j[0],id:'r68-twin',createdAt:j[0].createdAt+1000,updatedAt:j[0].updatedAt+1000});st.bh_journal_v1=JSON.stringify(j);
  const s=JSON.parse(st.bh_session_v1);s.destination='batch';st.bh_session_v1=JSON.stringify(s);
  await boot(page,{at:SGT('2026-12-16T12:30'),lang,store:st});
  const row=page.locator('[data-live-bake]').first();await expect(row).toBeVisible({timeout:20000});
  // Round 94 (owner design): the card's first line is the time, then the step (today's clock alone).
  await expect(row.locator('[data-home-step]')).toHaveText(fr?/^(Ensuite|Maintenant)\s: /:/^(Next|Now): /);await expect(row.locator('[data-home-time]')).toHaveText(fr?/13h30$/:/1:30pm$/);
  await noOverflow(page);
  await row.tap();
  await expect(page.locator('.bh-navigator-current')).toContainText(fr?/Préparation|Ensuite|Maintenant/:/Preparation|Next|Now/,{timeout:20000});
  await expect(page.getByRole('heading',{name:fr?/^Choisissez|^Quelles pizzas/:/^Choose|^Which pizzas/})).toHaveCount(0);
  await expect(page.locator('[data-guide-done="true"]')).toHaveCount(0); // nothing ticked
  // The ⋯ sheet keeps the way to the toppings.
  await page.getByRole('button',{name:'Menu',exact:true}).tap();await page.locator('#bakerhub-menu').getByRole('button',{name:fr?'Mes fournées':'My bakes',exact:true}).tap();
  await page.locator('[data-journal-entry]').first().tap();
  await page.locator('[data-resume-toppings]').tap();
  await expect(page.getByRole('heading',{name:fr?/^Choisissez 2 pizzas$/:/^Choose 2 pizzas$/})).toBeVisible({timeout:20000});
 });
 test(`${lang}: Pizzas: the task in the heading, style and Filters fixed, one active row, the name above the photo`,async({page})=>{
  await boot(page,{at:SGT('2026-12-15T22:38'),lang,store:roman});await resume(page,fr);
  await toSection(page,/^(Pizzas|Pizza menu|Carte des pizzas)/) /* round 73 (3) */;
  await expect(page.getByRole('heading',{name:fr?'Choisissez 2 pizzas':'Choose 2 pizzas',exact:true})).toBeVisible();
  await expect(page.locator('[data-create-pizza]')).toHaveText(fr?'+ Créer':'+ Create');
  const ctl=page.locator('[data-filter-controls] button');await expect(ctl).toHaveCount(2);
  const vw=page.viewportSize().width;for(const b of await ctl.all()){const r=await b.boundingBox();expect(r.x).toBeGreaterThanOrEqual(0);expect(r.x+r.width).toBeLessThanOrEqual(vw);expect(r.height).toBeGreaterThanOrEqual(44);}
  await page.locator('[data-filters-open]').tap();
  const sheet=page.getByRole('dialog',{name:fr?'Filtres':'Filters'});
  for(const g of ['ingredient','base','diet','occasion','more'])await expect(sheet.locator(`[data-filter-group="${g}"]`)).toHaveCount(1);
  await sheet.getByRole('button',{name:fr?/^Végétarien$/:/^Vegetarian$/}).tap();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-filters-open]')).toHaveText(fr?/^Filtres · 1/:/^Filters · 1/);
  await expect(page.locator('[data-active-filter]')).toHaveText(fr?/^Végétarien×$/:/^Vegetarian×$/);
  const card=page.locator('[data-pizza-card]').first();
  const nameY=(await card.locator('[data-pizza-open]').boundingBox()).y,imgY=(await card.locator('img').first().boundingBox()).y;
  expect(nameY).toBeGreaterThanOrEqual(imgY-1); // round 114: the photo leads, the name and − / + under it
  await noOverflow(page);
 });
 test(`${lang}: the saved loaf starts at the starter's take-out; My bakes leads with the oven time`,async({page})=>{
  const st=fixture('r65-dana-loaf.json');const s=JSON.parse(st.bh_session_v1);s.starterLocation='fridge';st.bh_session_v1=JSON.stringify(s);
  const jj=JSON.parse(st.bh_journal_v1);for(const e of jj)if(e.session)e.session.starterLocation='fridge';st.bh_journal_v1=JSON.stringify(jj);
  await page.emulateMedia({});
  await boot(page,{at:'2026-12-23T20:00:00-07:00',lang,store:st});
  await page.getByRole('button',{name:'Menu',exact:true}).tap();await page.locator('#bakerhub-menu').getByRole('button',{name:fr?'Mes fournées':'My bakes',exact:true}).tap();
  // Round 114: a planned row opens the bake (name, then its facts); "···" opens its page.
  const entry=page.locator('[data-journal-entry]').first();
  await expect(page.locator('#bakerhub-menu [data-journal-when]').first()).toBeVisible();
  await entry.tap();
  const start=page.locator('[data-journal-start]');await expect(start).toBeVisible();
  await expect(start).toContainText(fr?'Sortir le levain':'Take the starter out');
  await expect(page.locator('[data-journal-bake]')).toContainText(fr?'Enfourner':'Bake');
 });
}
test('en: the clash options lead with day and time; Keep says it in words',async({page})=>{
 await boot(page,{at:SGT('2026-12-15T22:38'),lang:'en'});
 await page.getByRole('button',{name:'Pizza',exact:true}).tap();
 await page.getByRole('button',{name:'Classic Neapolitan',exact:true}).tap();
 await page.getByRole('button',{name:/^Quantity →$/}).tap();
 const fwdB=page.locator('.bh-batch-actions:visible [data-bh-forward]:visible');await fwdB.first().tap();await fwdB.tap();
 const t=page.getByLabel('Bake date and time',{exact:true});
 for(let i=0;i<4;i++){await page.waitForTimeout(300);await t.fill('2026-12-16T13:00');await t.blur();await page.waitForTimeout(300);if((await t.inputValue())==='2026-12-16T13:00')break;}
 await page.getByRole('button',{name:/^Weekday daytimes/}).tap();await page.waitForTimeout(1200);
 await page.locator('[data-generate-recipe]').tap();
 const sheet=page.locator('[data-decision-sheet]');await expect(sheet).toBeVisible({timeout:30000});
 const keep=sheet.locator('[data-simple-keep-all]');
 if(await keep.count()){await expect(keep.locator('strong')).toHaveText(/^Wed 16 Dec · 1:00pm$/);await expect(keep.locator('small').first()).toHaveText(/^I keep this time and handle (this step|the \d+\ssteps)\.$/);}
 for(const s of await sheet.locator('[data-suggest-when]').all())await expect(s).toHaveText(/^[A-Z][a-z]{2} /);
 await expect(page.locator('[data-simple-keep-all][aria-pressed="true"]')).toHaveCount(0); // nothing accepted by default
});
