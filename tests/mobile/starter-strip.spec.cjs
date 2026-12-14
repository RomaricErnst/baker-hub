// Round 61h: storage cleared → the one-time pointers seeded as seen again (bh_pointers_v1), as the config does.
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path');

// Round 43 (Bake Line): the starter strip of 20 Nov 2026 is the line's starter lane. Priya's bake (London 19 °C,
// fridge-kept starter, mix Fri 5:30pm, bake Sat 10:00am; fixture of the generated bake) opened on Thursday, before its
// feeds. Under Start Dough one line says when the starter is ready ("Starter ready 4–7pm": the solver's green band
// rounded inward to whole hours); the lane is a plain band, never a curve, and the line is aria-hidden beside the rows.
const storage=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/priya-levain-tue.json'),'utf8'));
test.use({timezoneId:'Europe/London'});

async function openRecipe(page,fr){
 await page.clock.install({time:new Date('2026-11-19T12:00:00Z')});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([s])=>{if(sessionStorage.getItem('strip-seeded'))return;sessionStorage.setItem('strip-seeded','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');for(const k in s)localStorage.setItem(k,s[k]);},[storage]);
 await page.goto(fr?'/fr':'/');
 await page.getByRole('button',{name:fr?'Reprendre →':'Resume →',exact:true}).tap();
 await page.locator('.bh-bake-navigator-trigger').tap();
 await page.getByRole('navigation',{name:fr?'Votre fournée':'Your bake',exact:true}).getByRole('button').filter({has:page.getByText(fr?'Recette':'Recipe',{exact:true})}).tap();
 const ready=page.locator('[data-recipe-plan] [data-line-ready]:visible');
 await expect(ready).toHaveCount(1);
 return ready;
}

async function checkLane(page,ready,fr){
 // Under Start Dough, in its own row (clear of any busy shading), and the mix inside the ready window.
 const row=ready.locator('xpath=ancestor::li[1]');
 await expect(row).toContainText(fr?/Pétrir la pâte/:/Start Dough/);
 await expect(ready).toHaveText(fr?/^Levain prêt \d+h–\d+h$/:/^Starter ready \d+(am|pm)?–\d+(am|pm)$/);
 const [from,to,mix]=await Promise.all(['bandFrom','bandTo','mixMs'].map(k=>ready.evaluate((el,k)=>Number(el.dataset[k]),k)));
 expect(mix).toBeGreaterThanOrEqual(from);expect(mix).toBeLessThanOrEqual(to);
 // The hours named are the band rounded inward to whole hours, in the page's time zone.
 const hours=await ready.evaluate(el=>{const f=new Date(Number(el.dataset.bandFrom)),t=new Date(Number(el.dataset.bandTo));return [f.getHours()+(f.getMinutes()?1:0),t.getHours()];});
 if(fr)expect((await ready.innerText()).match(/prêt (\d+)h–(\d+)h/).slice(1).map(Number)).toEqual(hours);
 // The lane: a line and a ready band, aria-hidden; no curve, no slider, no chart.
 const line=page.locator('[data-recipe-plan] [data-bake-line]');
 await expect(line.locator('[data-line-starter="ready"]').first()).toBeAttached();
 await expect(line.locator('[data-line-starter="line"]').first()).toBeAttached();
 await expect(line.locator('svg path')).toHaveCount(0);
 await expect(line.getByRole('slider')).toHaveCount(0);
 await expect(page.locator('[data-starter-strip]')).toHaveCount(0);
 // The window is named under Start Dough (round 56: no summary sentence before the rows).
 await expect(line.locator('[data-line-ready]')).toContainText(fr?/Levain prêt \d+h–\d+h/:/Starter ready \d+(am|pm)?–\d+(am|pm)/);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
}

test('EN 390 px: the starter lane and its ready line under Start Dough',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const ready=await openRecipe(page,false);
 await checkLane(page,ready,false);
 expect(errors).toEqual([]);
});

test.describe('FR 320 px',()=>{
 test.use({viewport:{width:320,height:700}});
 test('the lane fits in French at 320 px, 24 h clock',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const ready=await openRecipe(page,true);
  await checkLane(page,ready,true);
  expect(errors).toEqual([]);
 });
});
