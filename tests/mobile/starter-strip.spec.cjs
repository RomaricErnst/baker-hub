// Round 61h: storage cleared → the one-time pointers seeded as seen again (bh_pointers_v1), as the config does.
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path');

// Round 64 (owner): the Recipe shows Key times; the Bake Line, its starter lane and the "Starter ready 4–7pm" line under
// Start Dough are gone from it (the peak's consistency is checked by tests/roundtrip/peak-consistency.mjs). This spec now
// checks Priya's Key times: the starter's first step, the last feed before mixing, Start Dough and Bake, no strip or lane.
// Before: round 43 (Bake Line): the starter strip of 20 Nov 2026 is the line's starter lane. Priya's bake (London 19 °C,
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
 const plan=page.locator('[data-recipe-plan]:visible');
 await expect(plan.locator('li[data-key-time]').first()).toBeVisible();
 return plan;
}

async function checkKeyTimes(page,plan,fr){
 const keys=await plan.locator('li[data-key-time]').evaluateAll(els=>els.map(e=>e.getAttribute('data-key-time')));
 expect(keys).toContain('mix');expect(keys.at(-1)).toBe('bake');
 expect(keys.some(k=>/^starter-pre_mix/.test(k))).toBe(true);
 await expect(plan.locator('li[data-key-time="mix"]')).toContainText(fr?/Pétrir la pâte|pétrissage/:/Start Dough/);
 // No lane, strip, curve or slider on the Recipe.
 await expect(plan.locator('[data-bake-line], [data-line-ready], [data-line-starter], [data-starter-strip], svg:not([data-key-folds] svg) path')).toHaveCount(0); // round 67 (09): the folds' chevron is an icon, not a lane
 await expect(plan.getByRole('slider')).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
}

test('EN 390 px: Key times for a levain, no lane',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await checkKeyTimes(page,await openRecipe(page,false),false);
 expect(errors).toEqual([]);
});

test.describe('FR 320 px',()=>{
 test.use({viewport:{width:320,height:700}});
 test('Key times fit in French at 320 px, 24 h clock',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await checkKeyTimes(page,await openRecipe(page,true),true);
  expect(errors).toEqual([]);
 });
});
