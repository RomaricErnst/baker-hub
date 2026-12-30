const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
// Round 133 (30 Dec 2026), EN and FR: a brioche for 9:00 with sleep to 7am is shaped before bed; its bar says "Cool" once it is out.
test.use({timezoneId:'Asia/Singapore'});
for(const lang of ['en','fr'])test(`${lang}: Sunday 9:00 brioche, shaped before bed, then cooling`,async({page})=>{
 const fr=lang==='fr',L=(e,f)=>fr?f:e,at=t=>new Date(`2027-01-${t}:00+08:00`),home=fr?'/fr':'/';
 await page.clock.setFixedTime(at('16T10:00'));await page.goto(home);
 await page.locator('button:visible').filter({hasText:L(/^\s*Bread/,/^\s*Pain/)}).first().tap();
 await page.locator('button:visible').filter({hasText:/^\s*Brioche(?!s)/}).first().tap();
 const when=page.locator('input[type=datetime-local]:visible').first();
 for(let i=0;i<6&&!await when.count();i++){await page.locator('[data-bh-forward]:visible').first().tap();await page.waitForTimeout(900);}
 await when.fill('2027-01-17T09:00');await when.blur();
 await expect(page.getByText(L(/^Start Sat 4:45pm$/,/^Début sam\. 16h45$/)).first()).toBeVisible({timeout:20000});
 await expect(page.locator('[data-short-rise]')).toHaveCount(0);
 await page.locator('button:visible').filter({hasText:L(/^Generate my recipe/,/^Générer ma recette/)}).first().tap();
 const yeast=page.locator('[role=dialog]:visible button').filter({hasText:/Instant/i}).first();
 await page.waitForTimeout(2500);if(await yeast.count())await yeast.tap();
 const times=page.locator('body');
 for(const t of fr?['16h45','18h45','22h45','23h00','8h00']:['4:45pm','6:45pm','10:45pm','11:00pm','8:00am'])await expect(times).toContainText(t);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.clock.setFixedTime(at('17T09:50'));await page.goto(home);
 await expect(page.locator('.bh-bake-navigator-trigger').or(page.locator('body')).filter({hasText:L(/Now: Cool the brioche/,/Maintenant\s: Laisser refroidir la brioche/)}).first()).toBeAttached({timeout:15000});
});
