// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
// Round 145 (1 Jan 2027, CLAUDE.md): dinner moves later once a focaccia fills its tray: back in the fridge while its rise
// allows, else the words say to bake it as planned. And the photo runs under the title, with air between them and the text.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const wait=(page,ms)=>page.waitForTimeout(ms),at=t=>new Date(`2027-01-${t}:00+08:00`);
const vis=(page,sel,re)=>page.locator(`${sel}:visible`).filter({hasText:re}).first();
test('a focaccia in its tray: dinner three hours later goes through the fridge; eight hours later says what to do',async({page})=>{
  test.setTimeout(150000);
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.clock.install({time:at('16T08:00')});await page.goto('/');
  await vis(page,'button',/^\s*Bread/).tap();await vis(page,'button',/^\s*Focaccia/).tap();
  const when=page.locator('input[type=datetime-local]:visible').first();
  for(let i=0;i<6&&!await when.count();i++){await page.locator('[data-bh-forward]:visible').first().tap();await wait(page,900);}
  await when.fill('2027-01-16T17:00');await when.blur();await wait(page,2500);
  await vis(page,'button',/^Generate my recipe/).tap();await wait(page,2500);
  const yeast=page.locator('[role=dialog]:visible button').filter({hasText:/Instant/i}).first();if(await yeast.count())await yeast.tap();
  await expect(page.getByText('Key times').locator('visible=true').first()).toBeVisible({timeout:30000});
  const card=page.locator('[data-home-primary]').first(),eat=()=>page.evaluate(()=>+new Date(JSON.parse(localStorage.getItem('bh_session_v1')||'{}').eatTime));
  const later=async t=>{await page.goto('about:blank');await page.clock.setFixedTime(at(t));await page.goto('/');await expect(card).toBeVisible({timeout:20000});};
  await later('16T11:20');await require('./answer-mix.cjs').answerMixFromHome(page);
  await later('16T13:40');await card.tap();
  await page.locator('[data-all-steps]:visible').first().tap();await page.locator('[data-sheet-row]').filter({hasText:/Spread the dough/}).first().tap();
  await page.locator('[data-step-done]:visible').first().tap();await wait(page,800);
  await page.locator('[data-all-steps]:visible').first().tap();await page.getByRole('button',{name:/Adjust timing/}).last().tap();
  const box=page.locator('[data-remaining-timing]:visible input').first(),line=page.locator('[data-remaining-line]:visible');
  await box.fill('2027-01-17T09:00');await box.blur();
  await expect(line).toContainText('Too late for this dough, even in the fridge. Bake as planned and warm it for the meal.');
  await box.fill('2027-01-16T21:00');await box.blur();
  await expect(line).toHaveText(/^Bake at (?:today )?9:00pm: put the dough back in the fridge now, and (?:take it out at \d+:\d\dpm|bake it straight from there)\.$/);
  await page.screenshot({path:test.info().outputPath('move.png')});
  await page.locator('[data-remaining-apply]:visible').tap();await expect.poll(eat).toBe(+at('16T21:00'));
  const note=page.locator('[data-dough-back]:visible').first();await expect(note).toContainText('Put the dough in the fridge now, covered, until');
  await page.screenshot({path:test.info().outputPath('back.png')});
  // Round 156 (Priyanka): on the oven's pages too, where a baker stands next, and no finger test before the dough is out again.
  if(!await page.locator('[data-sheet-row]:visible').count())await page.locator('[data-all-steps]:visible').first().tap();
  await page.locator('[data-sheet-row]:visible').filter({hasText:/Preheat/}).first().tap();
  await expect(page.locator('[data-dough-back]:visible').first()).toContainText('Put the dough in the fridge now, covered, until');
  await page.screenshot({path:test.info().outputPath('oven.png')});
  await later('16T16:00');await expect(card).toContainText(/6:30pm/);await expect(card).toContainText(/ut of the fridge/);await card.tap();
  await expect(page.locator('[data-chill-out]:visible')).toHaveCount(1,{timeout:20000});await expect(page.locator('.bh-bake-navigator-trigger:visible').first()).toContainText('6:30pm');
  await page.screenshot({path:test.info().outputPath('after.png')});
});
