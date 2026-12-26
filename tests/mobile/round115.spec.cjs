// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {HOME_RESUME}=require('./home-entry.cjs');
const fs=require('node:fs'),path=require('node:path');

// Round 115 part 1 (words; CLAUDE.md, round 115): after a flour-and-water rest dry yeast is stirred into some of the water
// kept aside; a poolish goes in before the rest; "Fridges vary…" is on "Why this recipe?" only. EN/FR, 320 and 390.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const fixture=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
const withSession=(store,patch)=>{const s=JSON.parse(store.bh_session_v1);return {...store,bh_session_v1:JSON.stringify({...s,...patch})};};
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
async function toSection(page,re){await page.locator('.bh-bake-navigator-trigger').first().tap();await expect(page.getByRole('dialog')).toBeVisible();await page.getByRole('dialog').getByRole('button',{name:re}).first().tap();await page.waitForTimeout(600);}
async function openStep(page,fr,re){await page.locator('section[data-direct-step]:visible [data-all-steps]').tap();await page.getByRole('dialog').locator('[data-sheet-row]').filter({hasText:re}).first().tap();await page.waitForTimeout(500);return page.locator('[data-guide-step]:visible').first();}
const noOverflow=async page=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
const shotDir=process.env.R115_SHOTS||'';
const shot=async(page,loc,name)=>{if(!shotDir)return;await loc.evaluate(e=>e.scrollIntoView({block:'center'}));await page.waitForTimeout(200);await page.screenshot({path:path.join(shotDir,`${name}-${page.viewportSize().width}.png`)});};

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test(`${lang}: by hand, dry yeast goes in dissolved; the fridge line is on the Recipe only`,async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await boot(page,{at:SGT('2026-12-17T10:30'),store:fixture('r73-neapolitan.json'),lang});
  await toSection(page,L(/^Recipe/,/^Recette/));
  await page.locator('[data-why-recipe] summary').tap();
  const line=page.locator('[data-why-check="fridge"]');
  await expect(line).toHaveText(L('Fridges vary: the finger test decides, not the clock.','Chaque frigo est différent : fiez-vous au test du doigt.'));
  await shot(page,line,`why-${lang}`);
  await toSection(page,L(/^Preparation/,/^Préparation/));
  const mix=await openStep(page,fr,L(/Start Dough/,/Pétri/));
  const stir=mix.getByText(L(/^Stir the yeast into a (spoonful|little) of the water kept aside, then add it with the salt\.$/,/^Délayez la levure dans (une cuillerée|un peu) de l’eau gardée de côté, puis ajoutez-la avec le sel\.$/));
  await expect(stir).toHaveCount(1);
  await expect(mix.getByText(L('Add the yeast and salt.','Ajoutez la levure et le sel.'))).toHaveCount(0);
  await noOverflow(page);await shot(page,stir,`mix-${lang}`);
  const out=await openStep(page,fr,L(/out of the fridge/,/Sortir les pâtons/));
  await expect(out.locator('[data-step-check="fridge"]')).toHaveCount(0);
  await expect(out).toContainText(L('press a floured fingertip','enfoncez un doigt fariné'));
  await shot(page,out,`out-${lang}`);
  expect(errors).toEqual([]);
 });
 test(`${lang}: a poolish goes in with the flour and water, before the rest`,async({page})=>{
  await boot(page,{at:SGT('2026-12-17T10:30'),store:withSession(fixture('r72-contemporary-poolish.json'),{mixerType:'hand',numItems:4}),lang});
  await toSection(page,L(/^Preparation/,/^Préparation/));
  const mix=await openStep(page,fr,L(/Start Dough/,/Pétri/));
  const first=mix.getByText(L(/^Mix the flour, water and prepared poolish\./,/^Mélangez la farine, l’eau et le poolish préparé\./));
  await expect(first).toHaveCount(1);
  await expect(mix.getByText(L(/Add the prepared poolish/,/Ajoutez le poolish préparé/))).toHaveCount(0);
  await noOverflow(page);await shot(page,first,`poolish-${lang}`);
 });
}
