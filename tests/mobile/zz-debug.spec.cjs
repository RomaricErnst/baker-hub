// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

// 6 Dec 2026 round 47 (CLAUDE.md, round 47): guidance after the recipe and on bake day. Display only. EN/FR, and
// en-US for the no-scale walk (item 4). Run at 320 and 390.
test.use({serviceWorkers:'block'});
const SGT=s=>Date.parse(s+'+08:00');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
async function start(page,at,lang,last){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([p,l])=>{if(location.protocol==='about:')return;if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);if(l&&!localStorage.getItem('bh_last_equipment_v1'))localStorage.setItem('bh_last_equipment_v1',l);},
  [JSON.stringify({version:1,weekdayAsked:true}),JSON.stringify(last)]);
 await page.goto(lang==='fr'?'/fr':'/');
}
const fwdB=page=>page.locator('.bh-batch-actions:visible [data-bh-forward]:visible');
async function bakeTime(page,fr,bake){
 const t=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
 for(let i=0;i<4;i++){await page.waitForTimeout(300);await t.fill(bake);await t.blur();await page.waitForTimeout(300);if((await t.inputValue())===bake)break;}
}
async function neapolitan(page,fr,bake){
 await page.getByRole('button',{name:'Pizza',exact:true}).tap();
 await page.getByRole('button',{name:fr?'Napolitaine classique':'Classic Neapolitan',exact:true}).tap();
 await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
 await fwdB(page).first().tap();await fwdB(page).tap();
 await bakeTime(page,fr,bake);
 await page.getByRole('button',{name:fr?'Générer ma recette':'Generate my recipe',exact:true}).tap();
 await keep(page);
}
async function keep(page){
 const sheet=page.locator('[data-decision-sheet]');await page.waitForTimeout(1200);
 if(await sheet.locator('[data-simple-keep-all], [data-simple-keep]').count())await sheet.locator('[data-simple-keep-all], [data-simple-keep]').first().tap();
 await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
}
async function toSection(page,re){
 await page.locator('.bh-bake-navigator-trigger').first().tap();
 await page.getByRole('dialog').getByRole('button',{name:re}).first().tap();
}
async function reopenAt(page,at,fr){
 const path=new URL(page.url()).pathname;
 await page.goto('about:blank');await page.clock.setSystemTime(new Date(at));await page.goto(path);
 const resume=page.getByRole('button',{name:fr?/^Reprendre/:/^Resume/}).first();
 await expect(resume.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:15000});
 if(await resume.isVisible().catch(()=>false))await resume.tap();
 await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:15000});
 if(!(await page.locator('[data-prep-count-slot]').count()))await toSection(page,fr?/^Préparation/:/^Preparation/);
 await page.evaluate(()=>window.scrollTo(0,0));
}
const openStep=page=>page.locator('section[data-guide-phase="preparation"]:visible:has([id^="bake-step-"])');
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);}


test.use({timezoneId:'Asia/Singapore',locale:'en-GB'});
test('dbg',async({page})=>{
 test.setTimeout(200000);
 await start(page,SGT('2026-12-10T10:00'),'en',{ovenPizza:'home_oven_steel',mixer:'hand',kitchenTemp:20});
 await neapolitan(page,false,'2026-12-12T19:30');
 const t=await page.locator('[data-recipe-plan-steps]:visible').first().innerText();console.log('PLAN',t.replace(/\n/g,' | '));
 await toSection(page,/^Preparation/);
 console.log('BAR',await page.locator('.bh-bake-navigator').first().innerText());
 console.log('BTN',await page.locator('.bh-step-actions:visible').first().innerText());
});
