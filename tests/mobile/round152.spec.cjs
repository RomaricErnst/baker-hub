// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
// Round 152 (2 Jan 2027, second visits of the sixth group): a bread changed for one that cannot use the stone still has its way on (Lina).
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore',locale:'en-GB'});
const wait=(page,ms)=>page.waitForTimeout(ms);
const vis=(page,sel,re)=>page.locator(`${sel}:visible`).filter({hasText:re}).first();
test('a rye on a stone changed to a tin loaf: the recipe is made, no grey page',async({page})=>{
  test.setTimeout(150000);
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.addInitScript(()=>{try{if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',JSON.stringify({version:1,weekdayAsked:true,blockers:{sleep:{enabled:true,from:'23:00',to:'07:00'},work:{enabled:false,from:'09:00',to:'18:00'}}}));}catch{}});
  await page.clock.install({time:+new Date('2027-01-15T20:00:00+08:00')});await page.goto('/');
  await vis(page,'button',/^\s*Bread/).tap();await vis(page,'button',/Light rye/).tap();
  const when=page.locator('input[type=datetime-local]:visible').first();
  for(let i=0;i<6&&!await when.count();i++){const k=page.locator('input[type=range]:visible').first();if(await k.count())await k.fill('28');await page.locator('[data-bh-forward]:visible').first().tap();await when.waitFor({timeout:2500}).catch(()=>{});}
  await when.fill('2027-01-16T19:00');await when.blur();await wait(page,2500);
  await page.locator('[data-usual-oven-change]:visible').evaluate(e=>/** @type {HTMLElement} */(e).click());await wait(page,500);await page.locator('[data-usual-oven-option=home_oven_stone_bread]:visible').evaluate(e=>/** @type {HTMLElement} */(e).click());await wait(page,2500);
  await vis(page,'button',/^Generate my recipe/).tap();await expect(page.getByText('Key times').locator('visible=true').first()).toBeVisible({timeout:40000});
  await vis(page,'button',/^Edit choices$/).tap();await wait(page,900);await page.getByRole('button',{name:'Edit: Style',exact:true}).tap();await wait(page,900);
  await vis(page,'button',/White sandwich|Pain de mie/).tap();await wait(page,700);
  const replace=vis(page,'button',/^Replace/);if(await replace.count())await replace.tap();await wait(page,900);
  for(let i=0;i<5;i++){if(await page.getByText('Key times').locator('visible=true').count())break;const f=page.locator('[data-bh-forward]:visible').first();await page.screenshot({path:test.info().outputPath(`s${i}.png`)});if(!await f.count())break;await expect(f).toBeEnabled();await f.tap();await wait(page,3000);}
  await page.screenshot({path:test.info().outputPath('end.png')});
  await expect(page.getByText('Key times').locator('visible=true').first()).toBeVisible({timeout:20000});
});

/** A quick bread planned from an empty phone, its recipe on screen. */
async function start(page,t,bread,bake,temp){
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.addInitScript(()=>{try{if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',JSON.stringify({version:1,weekdayAsked:true,blockers:{sleep:{enabled:true,from:'22:30',to:'07:00'},work:{enabled:false,from:'09:00',to:'18:00'}}}));}catch{}});
  await page.clock.install({time:at(t)});await page.goto('/');
  await vis(page,'button',/^\s*Bread/).tap();await vis(page,'button',bread).tap();
  const when=page.locator('input[type=datetime-local]:visible').first();
  for(let i=0;i<6&&!await when.count();i++){const k=page.locator('input[type=range]:visible').first();if(await k.count())await k.fill(temp);await page.locator('[data-bh-forward]:visible').first().tap();await when.waitFor({timeout:2500}).catch(()=>{});}
  await when.fill(`2027-01-${bake}`);await when.blur();await wait(page,2500);
  await vis(page,'button',/^Generate my recipe/).tap();await expect(page.getByText('Key times').locator('visible=true').first()).toBeVisible({timeout:40000});await wait(page,1500);
}
const at=t=>new Date(`2027-01-${t}:00+08:00`);
const go=async(page,t)=>{await page.goto('about:blank');await page.clock.setFixedTime(at(t));await page.goto('/');await page.locator('[data-home-primary]').first().tap();await wait(page,1200);};
const done=async(page,t)=>{await go(page,t);await vis(page,'button, label',/^Step done|Done at .*planned/).tap();await wait(page,1000);};
const change=async(page,t)=>{await go(page,t);await page.locator('.bh-bake-navigator-trigger').first().tap();await vis(page,'button',/Change bake time/).tap();const yes=vis(page,'button',/^Yes$/);await wait(page,800);if(await yes.count())await yes.tap();await expect(page.locator('[data-remaining-timing]:visible')).toBeVisible();};
const ask=async(page,t)=>{const box=page.locator('[data-remaining-timing]:visible input').first();await box.fill(`2027-01-${t}`);await box.blur();await wait(page,900);return page.locator('[data-remaining-line]:visible').first();};
test('dinner moved twice: the second answer reads the dough as it stands (Ken)',async({page})=>{
  test.setTimeout(200000);
  await start(page,'22T17:30',/^\s*Focaccia/,'23T19:30','21');
  await done(page,'23T07:02');await done(page,'23T09:16');
  await change(page,'23T12:02');await expect(await ask(page,'23T20:15')).toContainText('45 min more in the fridge; the dough is fine.');
  await page.locator('[data-remaining-apply]:visible').tap();await wait(page,1200);
  await done(page,'23T15:47');await change(page,'23T18:00');
  await expect(await ask(page,'23T20:30')).toContainText('15 min more out of the fridge; the dough is fine.');
  await expect(await ask(page,'23T21:15')).toContainText('1 h more out of the fridge; watch it');
  // Round 154: past 15 % more fermentation than planned, the counter gives way to the fridge.
  await expect(await ask(page,'23T21:45')).toContainText('put the dough back in the fridge now, and take it out at');
});
test('dinner an hour earlier, accepted: no line refuses it, and the dough stays in the fridge (Amélie)',async({page})=>{
  test.setTimeout(150000);
  await start(page,'12T18:00',/White sandwich|Pain de mie/,'13T16:15','20');
  await change(page,'13T11:04');await expect(await ask(page,'13T15:15')).toContainText('1 h less in the fridge');
  await page.locator('[data-remaining-apply]:visible').tap();await wait(page,1500);
  await expect(page.getByText(/no longer fit/).locator('visible=true')).toHaveCount(0);
  await expect(page.locator('.bh-bar-line:visible').first()).toContainText('Next: Shape the loaf');
});
