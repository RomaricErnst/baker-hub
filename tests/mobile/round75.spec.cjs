// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →
const fs=require('node:fs'),path=require('node:path');

// 18 Dec 2026 round 75 (CLAUDE.md, round 75): last fixes before an external beta. (1) Key times of the reviewer's
// two-batch bake read the engine's fold minutes. (4) "Why this recipe?" and the take-out step give the long-fridge advice.
// (5) "Too early" at 11:30pm (no bake time passes the night rule) still offers "Find a bake time starting now", which
// opens the bake-time question on a proposed date, nothing recorded. (2, 6) How Baker Hub calculates: the bake-time
// promise, the short version, five folds in the HTML. EN/FR, 320 and 390.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const fixture=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
const contemporary=fixture('r72-contemporary-poolish.json');
// The same bake seven days earlier: poolish Wed 23 Dec 7:00am, bake Thu 24 Dec 7:30pm (the reviewer's sheet).
const earlier=(()=>{const s=JSON.parse(contemporary.bh_session_v1),d=7*86400000;for(const k of ['startTime','eatTime','acceptedStartTime','acceptedPreparationAt','acceptedEatTime'])if(typeof s[k]==='number')s[k]-=d;return {...contemporary,bh_session_v1:JSON.stringify(s)};})();
async function boot(page,{at,store,lang}){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([st])=>{if(location.protocol==='about:'||localStorage.getItem('bh_session_v1'))return;localStorage.setItem('bh_pointers_v1','all');for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},[store]);
 await page.goto(lang==='fr'?'/fr':'/');
 const res=page.locator(HOME_RESUME).first();
 await expect(res.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:20000});
 if(await res.isVisible().catch(()=>false))await res.tap();
 await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:20000});
}
async function toSection(page,re){await page.locator('.bh-bake-navigator-trigger').first().tap();await page.getByRole('dialog').getByRole('button',{name:re}).first().tap();await page.waitForTimeout(600);}
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);}
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test(`${lang}: 1 and 4, Key times read each batch's fold minute; the long fridge reads as advice`,async({page})=>{
  await boot(page,{at:SGT('2026-12-17T10:30'),store:contemporary,lang});
  await toSection(page,L(/^Recipe/,/^Recette/));
  const row=page.locator('[data-key-time="folds"]');
  await expect(row.locator('[data-plan-time]')).toHaveText(L('4:53–5:06pm','16h53–17h06'));
  const name=row.locator('[data-key-folds]');
  await expect(name).toHaveText(L('Fold both batches','Rabat par pétrissée'));
  const b=await name.boundingBox(),r=await row.boundingBox();
  expect(b.x+b.width).toBeLessThanOrEqual(r.x+r.width+0.5);
  await expect(page.locator('[data-key-times]')).not.toContainText(L('5:00pm','17h00'));
  await name.tap();
  await expect(row.locator('[data-key-workload-list]')).toHaveText(L(/4:53pm\s*Batch 1 · Fold 1\s*5:06pm\s*Batch 2 · Fold 1/,/16h53\s*Pétrissée 1 · Rabat 1\s*17h06\s*Pétrissée 2 · Rabat 1/));
  await page.locator('[data-why-recipe] summary').tap();
  await expect(page.locator('[data-why-check]')).toHaveCount(1);
  await expect(page.locator('[data-why-check="fridge"]')).toHaveText(L('Fridge temperature matters: check how far the dough has risen.','La température du frigo compte : vérifiez de combien la pâte a levé.'));
  await noOverflow(page);
 });

 test(`${lang}: 5, too early at night still offers a bake starting now: the bake-time question on a proposed date`,async({page})=>{
  await boot(page,{at:SGT('2026-12-17T23:30'),store:earlier,lang});
  await toSection(page,L(/^Preparation/,/^Préparation/));
  await expect(page.locator('[data-prep-state]')).toHaveAttribute('data-prep-state','preview',{timeout:20000});
  const start=page.locator('[data-preview-start]');
  if(!(await start.count())){await page.locator('section[data-direct-step]:visible [data-all-steps]').tap();await page.getByRole('dialog').locator('[data-sheet-row]').first().tap();} // round 78: the first step, from "All steps"
  const before=await stored(page);
  await start.tap();
  const sheet=page.locator('[data-start-now-sheet]');
  await expect(sheet.locator('[data-start-now-line]')).toHaveText(L('Your poolish is planned for Wed 23 Dec.','Votre poolish est prévu le mer. 23 déc.'));
  await expect(sheet.locator('[data-start-now-find]')).toHaveText(L('Find a bake time starting now','Trouver une cuisson dès maintenant'));
  for(const btn of await sheet.getByRole('button').all())expect((await btn.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await sheet.locator('[data-start-now-find]').tap();
  await expect(sheet).toHaveCount(0);
  await expect(page.getByText(L(/When will the first pizza go into the oven\?/,/Quand enfourner la première pizza/))).toBeVisible({timeout:20000});
  await expect(page.locator('body')).toContainText(L('Sat 19 Dec · 7:30pm','sam. 19 déc. · 19h30'));
  const s=await stored(page);expect(s.execution).toBeFalsy();expect(s.mixExecution).toBeFalsy();
  expect(s.eatTime).toBe(SGT('2026-12-19T19:30'));expect(before.eatTime).toBe(SGT('2026-12-24T19:30'));
  await noOverflow(page);
 });

 test(`${lang}: 2 and 6, How Baker Hub calculates: the bake-time promise, the short version, five folds in the HTML`,async({page,request})=>{
  const res=await request.get(fr?'/fr/how-it-works':'/how-it-works',{headers:{'user-agent':'Mozilla/5.0 (compatible; Googlebot/2.1)'}});
  const html=(await res.text()).replace(/<!-- -->/g,'').replace(/&#x27;|&#39;/g,'’').replace(/&amp;/g,'&');
  expect(html).toContain(L('Tell Baker Hub when you want to bake. It works backwards through your day and tells you when everything will be ready.','Dites à Baker Hub quand vous voulez enfourner. Il remonte le fil de votre journée et vous dit quand tout sera prêt.'));
  expect(html).not.toMatch(/when you want to eat|quand vous voulez manger/);
  // Folded text is in the HTML: a DOI from the sources and an equation from the science.
  expect(html).toContain('https://doi.org/10.1128/AEM.01861-10');expect(html).toContain(L('Heq','Héq'));
  await page.goto(fr?'/fr/how-it-works':'/how-it-works');
  await expect(page.locator('h2').first()).toHaveText(L('The short version','En bref'));
  const tops=page.locator('details[data-site-fold="top"]');
  await expect(tops).toHaveCount(5);
  await expect(tops.locator('> summary h2')).toHaveText(L(['What is calculated','What is estimated','How we check our models','The science and equations','Sources and references'],['Ce qui est calculé','Ce qui est estimé','Comment nous vérifions nos modèles','La science et les équations','Sources et références']));
  for(const t of await tops.all()){expect(await t.evaluate(e=>e.open)).toBe(false);expect((await t.locator('> summary').boundingBox()).height).toBeGreaterThanOrEqual(44);}
  await page.locator('#sources > summary').tap();
  const salvado=page.locator('[data-site-references] li').filter({hasText:'Salvadó'});
  await expect(salvado.getByRole('link')).toHaveAttribute('href','https://doi.org/10.1128/AEM.01861-10');
  await expect(page.locator('[data-own-choices] li')).toHaveCount(6);
  await noOverflow(page);
  // The home promise matches the question the app asks.
  await page.goto(fr?'/fr':'/');
  await expect(page.locator('[data-home-promise]')).toHaveText(L('We plan back from when you want to bake.','On planifie à rebours de l’heure où vous enfournez.'));
 });
}
