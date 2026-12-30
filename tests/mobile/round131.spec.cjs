// Round 131, 29 Dec 2026. CLAUDE.md, "Round 131". On screen: a brioche whose bake leaves a short rise is told the better
// time and one tap takes it; a fridge starter's assumed week is said under the answer.
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
for(const lang of ['en','fr']){
 const fr=lang==='fr',go=async(browser,info,now='2027-01-16T09:00:00Z')=>{const ctx=await browser.newContext({viewport:{width:info.project.use.viewport?.width??390,height:844},locale:fr?'fr-FR':'en-GB',timezoneId:'Europe/Paris',hasTouch:true,isMobile:true,serviceWorkers:'block'});
  const page=await ctx.newPage();await page.clock.install({time:new Date(now)});await page.goto(fr?'/fr':'/');
  const tap=async re=>{const l=page.locator('button:visible,a:visible').filter({hasText:re}).first();await expect(l).toBeVisible({timeout:20000});await l.tap();};
  return {ctx,page,tap};};
 const next=page=>page.locator('[data-bh-forward]').filter({visible:true}).first();
 test(`${lang}: a short brioche rise offers the bake that gives the full one`,async({browser},info)=>{
  test.setTimeout(150000);// Round 133: opened in the evening, too late to shape before bed (opened in the morning, that plan has the whole rise).
  const {ctx,page,tap}=await go(browser,info,'2027-01-16T18:00:00Z');
  await tap(fr?/^\s*Pain/i:/^\s*Bread/i);
  const card=page.locator('button:has(.bh-bread-photo)').filter({visible:true,hasText:/^\s*Brioche/}).first();await expect(card).toBeVisible({timeout:20000});await card.tap();
  const when=page.locator('input[type=datetime-local]').filter({visible:true}).first();
  for(let i=0;i<5&&!await when.count();i++){await expect(next(page)).toBeEnabled({timeout:20000});await next(page).tap();await page.waitForTimeout(1200);}
  await when.fill('2027-01-17T09:00');await when.blur();
  const move=page.locator('[data-short-rise-move]').filter({visible:true});await expect(move).toBeVisible({timeout:40000});await move.tap();
  await expect(move).toHaveCount(0,{timeout:40000});await expect(when).not.toHaveValue('2027-01-17T09:00');
  await ctx.close();
 });
 test(`${lang}: the week assumed since the starter's last feed is said`,async({browser},info)=>{
  test.setTimeout(120000);const {ctx,page,tap}=await go(browser,info);
  await tap(fr?/^\s*Pain/i:/^\s*Bread/i);await tap(fr?/^\s*Pain au levain/i:/^\s*Sourdough/i);
  const box=page.locator('[data-simple-starter]').filter({visible:true});
  for(let i=0;i<5&&!await box.count();i++){await expect(next(page)).toBeEnabled({timeout:20000});await next(page).tap();await page.waitForTimeout(1200);}
  await expect(page.locator('[data-starter-assumed]')).toHaveCount(0);
  await box.getByRole('button',{name:fr?'Au réfrigérateur':'In the fridge'}).tap();
  await expect(page.locator('[data-starter-assumed]')).toContainText(fr?'environ une semaine':'about a week');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0);
  await ctx.close();
 });
}
