const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
// Round 136 (30 Dec 2026): a brioche out of the fridge late is offered one later bake, never a second; a held weight says its range.
test.use({timezoneId:'Asia/Singapore'});
for(const lang of ['en','fr'])test(`${lang}: a late brioche, one later bake`,async({page})=>{
 const fr=lang==='fr',L=(e,f)=>fr?f:e,at=t=>new Date(`2027-01-${t}:00+08:00`),home=fr?'/fr':'/';
 await page.clock.setFixedTime(at('16T10:00'));await page.goto(home);
 await page.locator('button:visible').filter({hasText:L(/^\s*Bread/,/^\s*Pain/)}).first().tap();
 await page.locator('button:visible').filter({hasText:/^\s*Brioche(?!s)/}).first().tap();
 const when=page.locator('input[type=datetime-local]:visible').first();
 for(let i=0;i<6&&!await when.count();i++){await page.locator('[data-bh-forward]:visible').first().tap();await page.waitForTimeout(900);}
 await when.fill('2027-01-17T09:00');await when.blur();
 await expect(page.getByText(L(/^Start Sat 4:45pm$/,/^Début sam\. 16h45$/)).first()).toBeVisible({timeout:20000});
 await page.locator('button:visible').filter({hasText:L(/^Generate my recipe/,/^Générer ma recette/)}).first().tap();
 const yeast=page.locator('[role=dialog]:visible button').filter({hasText:/Instant/i}).first();
 await page.waitForTimeout(2500);if(await yeast.count())await yeast.tap();
 await expect(page.locator('body')).toContainText(L('8:00am','8h00'),{timeout:20000});
 const eat=()=>page.evaluate(()=>+new Date(JSON.parse(localStorage.getItem('bh_session_v1')||'{}').eatTime));
 const card=page.locator('[data-home-primary]').first(),line=page.locator('[data-late-out]').filter({visible:true});
 await page.goto('about:blank');await page.clock.setFixedTime(at('17T08:47'));await page.goto(home);
 await expect(card).toBeVisible({timeout:20000});await card.tap();
 await page.locator('[data-all-steps]').filter({visible:true}).first().tap();
 await page.locator('[data-sheet-row]').filter({hasText:L(/ut of the fridge/,/Sort/)}).first().tap();
 await page.locator('[data-step-done]').filter({visible:true}).first().tap();
 if(!await line.waitFor({timeout:6000}).then(()=>true,()=>false)){await page.locator('[data-all-steps]').filter({visible:true}).first().tap();await page.locator('[data-sheet-row]').filter({hasText:L(/Preheat/,/Préchauffer/)}).first().tap();}
 await expect(line).toHaveCount(1);
 await page.screenshot({path:test.info().outputPath('late.png')});
 await line.locator('[data-late-out-move]').tap();
 await expect.poll(eat).toBeGreaterThan(+at('17T09:00'));
 const moved=await eat();await expect(line).toHaveCount(0);
 // Reopened: the accepted bake stands.
 await page.goto('about:blank');await page.clock.setFixedTime(at('17T09:10'));await page.goto(home);
 await expect(card).toBeVisible({timeout:20000});await card.tap();await page.waitForTimeout(2500);
 await expect(line).toHaveCount(0);expect(await eat()).toBe(moved);
});
