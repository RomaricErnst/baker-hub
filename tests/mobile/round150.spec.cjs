// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
// Round 150 (2 Jan 2027, the sixth group of fresh bakers): the yeast and salt after a rest keep their own moment (Ken); balls
// taken out late have one new time (Lina); dough left out can be said to be in the fridge, and Home asks (Oliver); a late
// tick may be only a late tick (Oliver); a busy time taken back gives the plan back (Camille).
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore',locale:'en-GB'});
const wait=(page,ms)=>page.waitForTimeout(ms),at=t=>+new Date(`2027-01-${t}:00+08:00`),MIN=60000;
const vis=(page,sel,re)=>page.locator(`${sel}:visible`).filter({hasText:re}).first();
const card=page=>page.locator('[data-home-primary]').first();
async function start(page,t,bread,style,temp,bake){
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.addInitScript(()=>{try{if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',JSON.stringify({version:1,weekdayAsked:true,blockers:{sleep:{enabled:true,from:'23:00',to:'07:00'},work:{enabled:false,from:'09:00',to:'18:00'}}}));}catch{}});
  await page.clock.install({time:at(t)});await page.goto('/');
  await vis(page,'button',bread?/^\s*Bread/:/^\s*Pizza/).tap();await vis(page,'button',style).tap();
  const when=page.locator('input[type=datetime-local]:visible').first();
  for(let i=0;i<6&&!await when.count();i++){const k=page.locator('input[type=range]:visible').first();if(await k.count())await k.fill(String(temp));const jar=vis(page,'button',/^\s*In the fridge/);if(!await k.count()&&await jar.count())await jar.tap();await page.locator("[data-bh-forward]:visible").first().tap();await when.waitFor({timeout:2500}).catch(()=>{});}
  await when.fill(`2027-01-${bake}`);await when.blur();await wait(page,2500);
  await vis(page,'button',/^Generate my recipe/).tap();
  await expect(page.getByText('Key times').locator('visible=true').first()).toBeVisible({timeout:40000});
}
const plan=(page,id)=>page.evaluate(id=>{const a=JSON.parse(localStorage.getItem('bh_session_v1')||'{}').computedRecipe.handsOn.filter(x=>x.id===id).pop();return a?+new Date(a.at):null;},id);
const bakeOf=page=>page.evaluate(()=>+new Date(JSON.parse(localStorage.getItem('bh_session_v1')||'{}').eatTime));
const later=async(page,ms)=>{await wait(page,1200);await page.goto('about:blank');await page.clock.setFixedTime(ms);await page.goto('/');await expect(card(page)).toBeVisible({timeout:20000});await wait(page,600);};
const done=async(page,re)=>{const b=page.locator('.bh-direct-bar:visible input, .bh-direct-bar:visible label').filter({hasText:re}).first();if(await b.count())await b.tap();else await page.getByText(re).locator('visible=true').last().tap();await wait(page,900);};
const shot=(page,n)=>page.screenshot({path:test.info().outputPath(n+'.png')});

test('a country loaf: flour and water done, the yeast and salt keep their own moment',async({page})=>{
  test.setTimeout(150000);
  await start(page,'17T18:00',true,/^\s*Country/,21,'18T19:30');
  const mix=await plan(page,'mix'),add=await plan(page,'mix-finish');expect(add-mix).toBeGreaterThanOrEqual(25*MIN);
  await later(page,mix+4*MIN);await card(page).tap();await wait(page,900);
  await done(page,/^Step done$/);await shot(page,'after');
  await expect(page.locator('[data-step-mix-add]:visible')).toContainText('Add yeast and salt');
  await later(page,add+2*MIN);await expect(card(page)).toContainText('Add yeast and salt');
  await card(page).tap();await wait(page,900);await shot(page,'yeast');
  await expect(page.locator('[data-mix-add]:visible').first()).toBeVisible();
  await done(page,/^Kneading done$/);
  await later(page,add+14*MIN);await expect(card(page)).toContainText(/Fold 1/);
});
test('balls out late: the bake accepted is the last one offered',async({page})=>{
  test.setTimeout(150000);
  await start(page,'14T20:00',false,/^\s*Classic Neapolitan/,28,'15T19:00');
  const out=await plan(page,'cold-out-2')??await plan(page,'cold-out');
  await later(page,at('14T22:55'));await require('./answer-mix.cjs').answerMixFromHome(page);
  await later(page,out+65*MIN);await card(page).tap();await wait(page,900);
  await page.locator('[data-balls-not-out]:visible').first().tap();
  const offer=page.locator('[data-balls-bake-later]:visible').first();await expect(offer).toBeVisible();await shot(page,'offer');
  await offer.tap();await wait(page,1500);const bake=await bakeOf(page);expect(bake).toBeGreaterThan(at('15T19:00'));
  await expect(page.locator('[data-late-out]:visible')).toHaveCount(0);await shot(page,'moved');
  await later(page,bake-5*MIN);await card(page).tap();await wait(page,900);
  await expect(page.locator('[data-late-out]:visible')).toHaveCount(0);
});
test('a brioche forgotten on the counter: Home asks, the page can say it is in the fridge, the morning goes on',async({page})=>{
  test.setTimeout(180000);
  await start(page,'14T14:00',true,/^\s*Brioche/,24,'15T09:00');
  const cold=await plan(page,'cold-in')??await plan(page,'cold-in-2');
  await later(page,cold-20*MIN);await require('./answer-mix.cjs').answerMixFromHome(page);
  await later(page,cold+140*MIN);await shot(page,'home');
  await expect(card(page)).toContainText(/In the fridge at .*\?/);
  await card(page).tap();await wait(page,900);await page.locator('[data-fridge-no]:visible').first().tap();await shot(page,'no');
  await page.locator('[data-fridge-now]:visible').first().tap();
  await expect(page.locator('[data-missed-fridge]:visible')).toHaveCount(0);
  await page.locator('[data-all-steps]:visible').first().tap();await wait(page,500);await shot(page,'steps');
  await later(page,at('15T07:05'));await expect(card(page)).not.toContainText(/into the fridge/i);
});
test('a step ticked late may only be a late tick: both answers, and the plan comes back',async({page})=>{
  test.setTimeout(150000);
  await start(page,'14T18:00',true,/^\s*Country/,21,'15T12:00');
  const out=await plan(page,'cold-out-2')??await plan(page,'cold-out');
  await later(page,at('14T22:58'));await require('./answer-mix.cjs').answerMixFromHome(page);
  await later(page,out+70*MIN);await page.locator('[data-home-primary]').first().tap();await wait(page,900);
  // The take-out's own page, by the list, ticked 70 minutes after its time.
  await page.locator('[data-all-steps]:visible').first().tap();await wait(page,500);
  await page.getByRole('dialog').getByText(/^Shape the loaf|^Take the/).first().tap();await wait(page,900);
  await page.getByText(/^(Step done|Shaping done)$/).locator("visible=true").last().tap();await wait(page,900);
  const note=page.locator('[data-late-out]:visible').first();await expect(note).toContainText(/only at .*\?/);await shot(page,'late');
  await note.locator('[data-late-out-on-time]').tap();
  await expect(page.locator('[data-late-out]:visible')).toHaveCount(0);expect(await bakeOf(page)).toBe(at('15T12:00'));
});
test('a rye loaf: its tin is on the shopping list, with a size',async({page})=>{
  test.setTimeout(150000);
  await start(page,'14T18:00',true,/^\s*Rye bread/,20,'16T18:00');
  await page.locator('[data-plan-cue-shop]:visible').first().tap();await wait(page,900);
  await expect(page.getByText(/about 2[02] × 1[01] cm/).locator('visible=true').first()).toBeVisible();await shot(page,'list');
});
