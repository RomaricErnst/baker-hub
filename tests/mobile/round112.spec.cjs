// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const path=require('node:path');

// 24 Dec 2026, round 112 (CLAUDE.md). A: under a bread's bake time, one line says what the time means (in the oven, out,
// when it can be cut), and every slice time starts from the low end of the cooling. EN/FR; the suite's widths.
// R112_SHOTS=<dir> writes screenshots.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const SHOTS=process.env.R112_SHOTS;
const shot=async(page,name)=>{if(SHOTS)await page.screenshot({path:path.join(SHOTS,`${name}-${page.viewportSize().width}.png`)});};
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);}
const fwdB=page=>page.locator('.bh-batch-actions:visible [data-bh-forward]:visible');
/** Home → Bread → a style → its bake time, in Simple, with nothing else asked. */
async function breadAt(page,fr,name,bake){
 await page.clock.install({time:new Date(SGT('2026-12-24T10:00'))});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(p=>{if(location.protocol==='about:')return;localStorage.setItem('bh_pointers_v1','all');if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);},JSON.stringify({version:1,weekdayAsked:true}));
 await page.goto(fr?'/fr':'/');
 await page.getByRole('button',{name:fr?/^Pain/:/^Bread/}).first().tap();
 await page.getByRole('button',{name}).first().tap();
 await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
 await fwdB(page).first().tap();await fwdB(page).tap();
 // A levain bread asks where the starter is first.
 const counter=page.getByRole('button',{name:fr?/^Sur le plan de travail/:/^On the counter/});
 const field=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
 await expect(counter.or(field).first()).toBeVisible({timeout:20000});
 if(await counter.count()){await counter.tap();await fwdB(page).tap();await expect(field).toBeVisible({timeout:20000});}
 await expect(page.locator('[data-bread-ready]')).toHaveCount(0); // nothing before a time is chosen
 for(let i=0;i<4;i++){await page.waitForTimeout(300);await field.fill(bake);await field.blur();await page.waitForTimeout(300);if((await field.inputValue())===bake)break;}
}

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test(`${lang}: A: a loaf's bake time says in the oven, out and warm slices; the Recipe says the same`,async({page})=>{
  test.setTimeout(150000);
  await breadAt(page,fr,L(/^Country bread/,/^Pain de campagne/),'2026-12-26T19:00');
  const line=page.locator('[data-bread-ready]');
  await expect(line).toBeVisible({timeout:30000});
  await expect(line.locator('[data-fit-level]')).toHaveText(L(/^(In the oven|Oven) 7:00pm · out 7:45pm · (warm slices from|warm slices|slice) 8:45pm$/,/^(Au four à|Four) 19h00 · sortie (à )?19h45 · tranches (tièdes dès |tièdes )?20h45$/));
  // Whole: it may break at 320 px, only between its phrases (one line in Chromium).
  expect(await line.evaluate(el=>el.scrollWidth>el.clientWidth+1)).toBe(false);
  expect(await line.locator('[data-fit-level] span').evaluateAll(els=>els.map(el=>new Set([...el.getClientRects()].map(r=>Math.round(r.top))).size))).toEqual([1,1,1]);
  await noOverflow(page);
  await line.evaluate(el=>el.scrollIntoView({block:'center'}));await shot(page,`A1-after-bake-time-${lang}`);
  await page.locator('[data-generate-recipe]').tap();
  await page.waitForTimeout(1200);
  const keep=page.locator('[data-decision-sheet] [data-simple-keep-all], [data-decision-sheet] [data-simple-keep]');
  if(await keep.count())await keep.first().tap();
  const answer=page.locator('[data-plan-bake] [data-plan-answer] [data-fit-level]');
  await expect(answer).toHaveText(L(/^(Warm slices from|Slice) ~8:45pm$/,/^Tranches (tièdes )?vers 20h45$/),{timeout:60000});
  await answer.scrollIntoViewIfNeeded();await noOverflow(page);await shot(page,`A2-after-recipe-${lang}`);
 });
 test(`${lang}: A: rye waits for the next day`,async({page})=>{
  test.setTimeout(150000);
  await breadAt(page,fr,L(/^Rye bread/,/^Pain de seigle/),'2026-12-26T19:00');
  await expect(page.locator('[data-bread-ready] [data-fit-level]')).toHaveText(L(/· slice the next day$/,/· à trancher le lendemain$/),{timeout:30000});
  await noOverflow(page);await page.locator('[data-bread-ready]').evaluate(el=>el.scrollIntoView({block:'center'}));await shot(page,`A1-after-rye-${lang}`);
 });
}
