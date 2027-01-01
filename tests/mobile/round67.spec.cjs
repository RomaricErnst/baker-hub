// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →
const fs=require('node:fs'),path=require('node:path');

// 16 Dec 2026 round 67 (CLAUDE.md, round 67): the outside mobile review. Home's two family cards within 480 px (05) and
// its rows with the quantity (13); "Set weight" inside the margin (11); Key times' chevron and "Divide & pan" (02, 09);
// the Pizzas filters as one row (10); Preparation's one next action, its mix card ending where the rise starts (03, 08).
// Fixture r67-roman.json: a Roman tray bake (2 trays, Wed 16 Dec 7:30pm), saved Tue 15 Dec 10:38pm SGT. EN/FR, 320 and 390.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const roman=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','r67-roman.json'),'utf8'));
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
// Both family cards in the first view. At 320 × 568 (no spare height) both names within 480 px, as round 67 set. Round 80
// (owner): where the screen has spare height the photo strips grow into it, which moves the second name down (with two bake
// rows above at 390 × 664 it sat 0.2 px under 480); the rule was about fitting the first view, so there the whole second
// card must end inside the viewport instead.
async function firstView(page){
 const vh=page.viewportSize().height;
 // Round 145: two full photos with their names on them when there is no bake yet: both names in the first view.
 if(vh<=568){for(const b of await page.locator('[id^="opening-title-"]').evaluateAll(els=>els.map(e=>e.getBoundingClientRect().bottom+scrollY)))expect(b).toBeLessThanOrEqual(vh);return;}
 for(const b of await page.locator('.bh-opening-choice').evaluateAll(els=>els.map(e=>e.getBoundingClientRect().bottom+scrollY)))expect(b).toBeLessThanOrEqual(vh);
}
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);}

for(const lang of ['en','fr']){
 const fr=lang==='fr';
 test(`${lang}: home shows both family cards within 480 px; rows name the bake and its quantity`,async({page})=>{
  await boot(page,{at:SGT('2026-12-15T22:38'),lang});
  const titles=page.locator('[id^="opening-title-"]');
  await expect(titles).toHaveCount(2);
  await firstView(page);
  // Round 114: a card is its photo and its name.
  await noOverflow(page);
  // Two saved bakes: one row each, "Pizza night · 2 trays" then the next step and its time.
  // Round 68 (owner, item 08): the generated name is the style; the second bake carries the baker's own name.
  const st={...roman};const j=JSON.parse(st.bh_journal_v1);j.push({...j[0],id:'r67-twin',createdAt:j[0].createdAt+1000,updatedAt:j[0].updatedAt+1000,bakeName:fr?'Ma teglia du mercredi':'My Wednesday tray'});st.bh_journal_v1=JSON.stringify(j);
  const p2=await page.context().newPage();/* round 94: before the mix is 15 min late (then the card asks) */await boot(p2,{at:SGT('2026-12-16T13:40'),lang,store:st});
  const rows=p2.locator('[data-live-bake]');await expect(rows).toHaveCount(2,{timeout:20000});
  const texts=await rows.allInnerTexts();
  // Round 94 (owner design): the brown card names the bake and its quantity under its step; the second bake's plain row
  // names it on the right ("1:30pm · Start Dough ··· My Wednesday tray").
  // Same step and time: either may lead; the card carries the quantity.
  expect(texts.join('\n')).toContain(fr?'Romaine sur plaque':'Roman tray pizza');
  expect(texts.join('\n')).toContain(fr?'Ma teglia du mercredi':'My Wednesday tray'); // the baker's own name, as typed
  expect(await p2.locator('[data-home-primary] [data-home-name]').innerText()).toMatch(fr?/ · 2\splaques$/:/ · 2\strays$/);
  for(const t of texts)expect(t).toMatch(fr?/\d+h\d\d|Maintenant/:/\d+:\d\d[ap]m|Now/);
  if(fr)for(const t of texts)expect(t).not.toMatch(/Mix and knead|Start Dough/);
  // Round 114: the card carries its step's photo, so with two bakes under way "Start a new bake" is a short scroll down.
  await noOverflow(p2);
 });
 test(`${lang}: Quantity in inches: "Set weight" inside the margin, a 44 px target`,async({page})=>{
  await boot(page,{at:SGT('2026-12-15T22:38'),lang,store:{bh_profile_v1:JSON.stringify({version:1,weekdayAsked:true}),bh_pointers_v1:'all',bh_units:'imperial'}});
  await page.getByRole('button',{name:'Pizza',exact:true}).tap();
  await page.getByRole('button',{name:fr?/romaine.*plaque|Teglia/i:/Roman.*(tray|teglia)/i}).first().tap();
  await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
  const link=page.locator('[data-tray-own-weight]:visible');
  await expect(link).toHaveText(fr?'Ajuster':'Set weight');
  const box=await link.boundingBox();expect(box.height).toBeGreaterThanOrEqual(44);expect(box.width).toBeGreaterThanOrEqual(44);
  const inner=await page.evaluate(()=>document.documentElement.clientWidth-16);
  expect(box.x+box.width).toBeLessThanOrEqual(inner+0.5);
  await noOverflow(page);
  await link.tap();await page.locator('[data-tray-weight]').fill('30');await page.locator('[data-tray-weight]').blur();
  await noOverflow(page);
 });
 test(`${lang}: Recipe and Pizzas: weights first, a chevron for the folds, verbs that keep every action, one filters row`,async({page})=>{
  await boot(page,{at:SGT('2026-12-15T22:38'),lang,store:roman});await resume(page,fr);
  if(!(await page.locator('[data-recipe-plan]:visible').count()))await toSection(page,fr?/^Recette/:/^Recipe/);
  const plan=page.locator('[data-recipe-plan]:visible');await expect(plan).toBeVisible({timeout:20000});
  expect(await page.locator('[data-grams]:visible').first().evaluate(e=>parseFloat(getComputedStyle(e).fontSize)>=18&&getComputedStyle(e).fontVariantNumeric.includes('tabular-nums'))).toBe(true); // round 114: the amount over its name, larger
  expect(await plan.locator('[data-key-folds]').evaluate(e=>getComputedStyle(e,'::after').backgroundImage)).toMatch(/^url\(/); // the chevron, drawn by CSS
  await expect(plan.locator('[data-key-folds]')).not.toContainText('▾');
  await expect(plan.locator('li[data-key-time="divide"] [data-key-name]')).toContainText(fr?/Diviser et (presser|étaler)/:/Divide (and press|& pan)/);
  await noOverflow(page);
  await toSection(page,/^(Pizzas|Pizza menu|Carte des pizzas)/) /* round 73 (3) */;
  await page.locator('[data-filters-open]').tap(); // round 68 (06): one Filters control
  await page.getByRole('button',{name:fr?/^Végétarien$/:/^Vegetarian$/}).first().tap();
  await page.keyboard.press('Escape');await page.waitForTimeout(300);
  if(await page.getByRole('dialog').count())await page.mouse.click(160,40);
  const row=page.locator('[data-results-count]');
  await expect(row.locator('[data-active-filter]')).toHaveText(fr?/^Végétarien×$/:/^Vegetarian×$/);
  await expect(row).toContainText(/\d+ pizzas?/);
  await expect(row.getByRole('button',{name:fr?'Effacer':'Clear',exact:true})).toBeVisible();
  const y=await row.evaluate(e=>[...e.firstElementChild.children].map(c=>{const r=c.getBoundingClientRect();return r.top+r.height/2;}));
  expect(Math.max(...y)-Math.min(...y)).toBeLessThanOrEqual(4); // one row: every part on the same line
  await expect(page.locator('[data-create-pizza]')).toBeVisible();
  await noOverflow(page);
 });
 test(`${lang}: Preparation: one next action on a tint; the mix card ends where the rise starts`,async({page})=>{
  await boot(page,{at:SGT('2026-12-15T22:38'),lang,store:roman});await resume(page,fr);
  await toSection(page,fr?/^Préparation/:/^Preparation/);
  // Round 70 (A): the day before, Preparation is a preview: no next action marked (the line says when it starts).
  await expect(page.locator('[data-next-action]')).toHaveCount(0);
  // Round 78: a direct guide: the first step is the page (its time and length), the start and the next row in "All steps".
  await expect(page.locator('[data-prep-state="preview"]')).toHaveText(fr?'Aperçu':'Preview');
  const mix=page.locator('section[data-direct-step]:visible');
  await expect(mix.locator('[data-direct-when]')).toContainText(fr?/13h30 · 45 min/:/1:30pm · 45 min/);
  await page.locator('section[data-direct-step]:visible [data-all-steps]').tap();
  await expect(page.locator('[data-sheet-state="preview"]')).toHaveText(fr?/^Aperçu · début mer\. 13h30$/:/^Preview · starts Wed 1:30pm$/);
  // Round 82: the rise (2:15pm, where the mix card ends) is no row of its own: its first fold is the next row; the
  // mix's 45 min still end at 2:15pm on its own time line.
  await expect(page.locator('[data-sheet-row]').nth(1)).toContainText(fr?/14h45 ?Rabat 1/:/2:45pm ?Fold 1/);
  await noOverflow(page);
 });
}
