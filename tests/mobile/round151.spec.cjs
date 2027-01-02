// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
// Round 151 (2 Jan 2027): a dough mixed a little late keeps its bake by going in the fridge at bedtime (Amélie's brioche
// 30 minutes late had "No plan starts now for this bake").
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore',locale:'en-GB'});
const wait=(page,ms)=>page.waitForTimeout(ms),at=t=>+new Date(`2027-01-${t}:00+08:00`),MIN=60000;
const vis=(page,sel,re)=>page.locator(`${sel}:visible`).filter({hasText:re}).first();
const card=page=>page.locator('[data-home-primary]').first();
const session=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'{}'));
const step=async(page,id)=>{const s=await session(page),x=s.computedRecipe.handsOn.filter(h=>h.id===id).pop();return x?+new Date(x.at):null;};
async function start(page){
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.addInitScript(()=>{try{if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',JSON.stringify({version:1,weekdayAsked:true,blockers:{sleep:{enabled:true,from:'23:00',to:'07:00'},work:{enabled:false,from:'09:00',to:'18:00'}}}));}catch{}});
  await page.clock.install({time:at('16T18:00')});await page.goto('/');
  await vis(page,'button',/^\s*Bread/).tap();await vis(page,'button',/^\s*Brioche/).tap();
  const when=page.locator('input[type=datetime-local]:visible').first();
  for(let i=0;i<6&&!await when.count();i++){const k=page.locator('input[type=range]:visible').first();if(await k.count())await k.fill('20');await page.locator('[data-bh-forward]:visible').first().tap();await when.waitFor({timeout:2500}).catch(()=>{});}
  await when.fill('2027-01-17T12:45');await when.blur();await wait(page,2500);
  await vis(page,'button',/^Generate my recipe/).tap();
  await expect(page.getByText('Key times').locator('visible=true').first()).toBeVisible({timeout:40000});
}
test('a brioche 30 minutes late: start now, lunch unchanged, in the fridge at bedtime',async({page})=>{
  test.setTimeout(150000);
  await start(page);
  const mix=await step(page,'mix'),cold=await step(page,'cold-in'),bake=+new Date((await session(page)).eatTime);
  const late=Math.max(mix+30*MIN,at('16T21:15'));
  await wait(page,1200);await page.goto('about:blank');await page.clock.setFixedTime(late);await page.goto('/');await expect(card(page)).toBeVisible({timeout:20000});
  await card(page).tap();await wait(page,900);
  await page.locator('[data-late-not-yet]:visible').first().tap();await wait(page,1200);
  await page.screenshot({path:test.info().outputPath('rescue.png')});
  const rescue=page.locator('[data-rescue]:visible').first();
  await expect(rescue).toContainText(/lunch unchanged|bake unchanged/);
  await rescue.getByRole('button',{name:/Start now/}).tap();await wait(page,1500);
  expect(+new Date((await session(page)).eatTime)).toBe(bake);
  expect(await step(page,'cold-in')).toBeLessThanOrEqual(at('16T23:00'));
  await page.screenshot({path:test.info().outputPath('started.png')});
  // The same plan after a reload.
  const before=(await session(page)).computedRecipe.handsOn.map(h=>[h.id,+new Date(h.at)]);
  await page.reload();await wait(page,2500);
  expect((await session(page)).computedRecipe.handsOn.map(h=>[h.id,+new Date(h.at)])).toEqual(before);
});
test('a brioche mixed 30 minutes late and ticked after: in the fridge at bedtime, lunch unchanged',async({page})=>{
  test.setTimeout(150000);
  await start(page);
  const mix=await step(page,'mix'),bake=+new Date((await session(page)).eatTime);
  await wait(page,1200);await page.goto('about:blank');await page.clock.setFixedTime(mix+60*MIN);await page.goto('/');await expect(card(page)).toBeVisible({timeout:20000});
  await card(page).tap();await wait(page,900);
  await page.locator('[data-late-now]:visible, button:visible').filter({hasText:/just now/}).first().tap();await wait(page,1500);
  await page.screenshot({path:test.info().outputPath('recorded.png')});
  expect(+new Date((await session(page)).eatTime)).toBe(bake);
  expect(await step(page,'cold-in')).toBeLessThanOrEqual(at('16T23:00'));
});
