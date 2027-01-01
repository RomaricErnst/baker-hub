// Round 115 (owner, 26 Dec 2026): a cool kitchen's sourdough takes the longer rise when the baker's time allows it; a plan
// that kept the shorter one says so once, on the Recipe. The bulk is the plan's own on every page and after a reload.
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path');
const {HOME_RESUME}=require('./home-entry.cjs');
const fixture=name=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',name),'utf8'));
const Z=s=>Date.parse(s+'Z');
const SHOTS=process.env.R115B_SHOTS;
const shot=async(page,name,lang)=>{if(SHOTS){fs.mkdirSync(SHOTS,{recursive:true});await page.screenshot({path:`${SHOTS}/${name}-${lang}-${page.viewportSize().width}.png`});}};
async function boot(page,at,lang,state,section){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([st])=>{if(location.protocol==='about:'||sessionStorage.getItem('r115b'))return;sessionStorage.setItem('r115b','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');for(const k in st)localStorage.setItem(k,st[k]);},[state]);
 await page.goto(lang==='fr'?'/fr':'/');
 const res=page.locator(HOME_RESUME).first();
 await expect(res.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:20000});
 if(await res.isVisible().catch(()=>false))await res.tap();
 await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:20000});
 await page.evaluate(()=>window.scrollTo(0,0));
 const t=page.locator('.bh-bake-navigator-trigger').first();
 if(await t.getAttribute('aria-expanded')!=='true')await t.tap();
 await page.getByRole('dialog').getByRole('button',{name:section??(lang==='fr'?/^Préparation/:/^Preparation/)}).first().tap();await page.waitForTimeout(600);
}
const step=page=>page.locator('section[data-guide-step]:visible').first();
async function openStep(page,re){
 await page.locator('[data-all-steps]:visible').first().tap();
 const sheet=page.locator('[data-all-steps-sheet]');await expect(sheet).toBeVisible();
 await sheet.locator('[data-sheet-row]').filter({hasText:re}).first().tap();await expect(sheet).toBeHidden();
}
const noOverflow=async page=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);

const NOTE={en:'Your kitchen is cool: a longer rise gives a lighter loaf.',fr:'Cuisine fraîche\u00a0: une pousse plus longue donne un pain plus léger.'};
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
// Priya's loaf at 19 °C, mixed Friday 8:00 for Saturday 10:00, no busy times.
const state=long=>{const f=fixture('priya-levain-tue.json'),s={...JSON.parse(f.bh_session_v1),startTime:Z('2026-11-20T07:00'),eatTime:Z('2026-11-21T09:00'),blocks:[],...(long?{longBulk:true}:{})};return {bh_session_v1:JSON.stringify(s)};};
for(const [lang,locale] of [['en','en-GB'],['fr','fr-FR']]) test.describe(`round 115, cool kitchen (${lang})`,()=>{
 test.use({actionTimeout:20000,timezoneId:'Europe/Paris',locale});
 const L=(en,fr)=>lang==='fr'?fr:en,RECIPE=lang==='fr'?/^Recette/:/^Recipe/;
 test('the shorter rise says so once, on the Recipe',async({page})=>{
  await boot(page,'2026-11-19T12:00:00Z',lang,state(false),RECIPE);
  const note=page.locator('[data-cool-kitchen-note]:visible');
  await expect(note).toHaveCount(1);await expect(note).toContainText(NOTE[lang]);
  await note.scrollIntoViewIfNeeded();await noOverflow(page);await shot(page,'cool-note',lang);
 });
 test('the longer rise has no such line, and stays the plan\u2019s after a reload',async({page})=>{
  await boot(page,'2026-11-19T12:00:00Z',lang,state(true),RECIPE);
  await expect(page.locator('[data-cool-kitchen-note]')).toHaveCount(0);
  await page.reload();await page.waitForTimeout(1500);
  expect((await stored(page)).longBulk).toBe(true);
  await expect(page.locator('[data-cool-kitchen-note]')).toHaveCount(0);
 });
 test('the dough goes into the fridge later with the longer rise',async({page,browser})=>{
  const times=[];
  for(const long of [false,true]){
   const ctx=await browser.newContext({viewport:page.viewportSize(),hasTouch:true,isMobile:true,locale,timezoneId:'Europe/Paris',baseURL:test.info().project.use.baseURL});
   const p=await ctx.newPage();await boot(p,'2026-11-19T12:00:00Z',lang,state(long));
   await p.locator('[data-all-steps]:visible').first().tap();
   const row=p.locator('[data-all-steps-sheet] [data-sheet-row]').filter({hasText:L(/into the fridge|refrigerate/i,/au (?:réfrigérateur|frigo)/i)}).first();
   times.push((await row.innerText()).match(/\d{1,2}[:h]\d\d\s*(?:[ap]m)?/)[0]);await ctx.close();
  }
  const min=x=>{const k=x.match(/(\d{1,2})[:h](\d\d)\s*([ap]m)?/);return (Number(k[1])%(k[3]?12:24)+(k[3]==='pm'?12:0))*60+Number(k[2]);};
  expect((min(times[1])-min(times[0])+1440)%1440,times.join(' → ')).toBeGreaterThanOrEqual(45); // round 122: one fridge trip; round 145: 30 min to shape where it costs nothing, 12:30am → 1:15am
 });
});
