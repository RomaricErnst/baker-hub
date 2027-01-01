// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
// Round 149 (1 Jan 2027): a dinner moved later takes its take-out along (Claire's focaccia); a brioche with no plan at its
// hour is offered the nearest earlier one beside the later one (Julien).
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const wait=(page,ms)=>page.waitForTimeout(ms),at=t=>new Date(`2027-01-${t}:00+08:00`);
const vis=(page,sel,re)=>page.locator(`${sel}:visible`).filter({hasText:re}).first();
async function start(page,t,fr,bread,bake,work){
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.addInitScript(w=>{try{if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',JSON.stringify({version:1,weekdayAsked:true,blockers:{sleep:{enabled:true,from:'23:00',to:'07:00'},work:{enabled:w,from:'09:00',to:'18:00'}}}));}catch{}},work);
  await page.clock.install({time:at(t)});await page.goto(fr?'/fr':'/');
  await vis(page,'button',fr?/^\s*Pain/:/^\s*Bread/).tap();await vis(page,'button',bread).tap();
  const when=page.locator('input[type=datetime-local]:visible').first();
  for(let i=0;i<6&&!await when.count();i++){const k=page.locator('input[type=range]:visible').first();if(await k.count())await k.fill('20');await page.locator('[data-bh-forward]:visible').first().tap();await wait(page,900);}
  await when.fill(`2027-01-${bake}`);await when.blur();await wait(page,2500);
  await vis(page,'button',fr?/^Créer ma recette|^Générer/:/^Generate my recipe/).tap();await wait(page,2000);
}
for(const lang of ['en','fr']){const fr=lang==='fr';test.describe(lang,()=>{
  test.use({locale:fr?'fr-FR':'en-GB'});
  test('an hour that does not fit: the later bake, then the nearest earlier one',async({page})=>{
    test.setTimeout(120000);
    await start(page,'14T16:00',fr,/^\s*Brioche/,'15T14:00',false);
    const offers=page.locator('[role=dialog] [data-suggest-bake]:visible');
    await expect(offers).toHaveCount(2,{timeout:60000});
    const bakes=await offers.evaluateAll(els=>els.map(e=>+e.dataset.suggestBake)),asked=+at('15T14:00');
    expect(bakes[0]).toBeGreaterThan(asked);expect(bakes[1]).toBeLessThan(asked);expect(asked-bakes[1]).toBeLessThanOrEqual(bakes[0]-asked);
    await expect(offers.nth(1)).toContainText(fr?/Avancer de .* · Pétrir jeu\. /:/earlier · Knead Thu /);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await page.screenshot({path:test.info().outputPath('sheet.png')});
    await offers.nth(1).tap();
    await expect(page.getByText(fr?'Horaires clés':'Key times').locator('visible=true').first()).toBeVisible({timeout:30000});
    expect(await page.evaluate(()=>+new Date(JSON.parse(localStorage.getItem('bh_session_v1')||'{}').eatTime))).toBe(bakes[1]);
  });
});}
test('dinner an hour and a quarter later: the dough comes out that much later too',async({page})=>{
  test.setTimeout(150000);
  await start(page,'13T19:30',false,/^\s*Focaccia/,'14T20:00',true);
  await expect(page.getByText('Key times').locator('visible=true').first()).toBeVisible({timeout:30000});
  const card=page.locator('[data-home-primary]').first(),exit=()=>page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('bh_session_v1')||'{}');return [s.eatTime,s.computedRecipe.handsOn.filter(a=>a.id.startsWith('cold-out')).pop().at].map(x=>+new Date(x));});
  const [bake,out]=await exit();expect(bake).toBe(+at('14T20:00'));expect(out).toBe(+at('14T18:00'));
  const later=async t=>{await wait(page,1200);await page.goto('about:blank');await page.clock.setFixedTime(at(t));await page.goto('/');await expect(card).toBeVisible({timeout:20000});};
  await later('13T21:45');await require('./answer-mix.cjs').answerMixFromHome(page);
  await later('14T12:40');await card.tap();await page.locator('[data-all-steps]:visible').first().tap();await page.getByRole('button',{name:/Adjust timing/}).last().tap();
  const box=page.locator('[data-remaining-timing]:visible input').first();await box.fill('2027-01-14T21:15');await box.blur();
  await expect(page.locator('[data-remaining-line]:visible')).toContainText('1 h 15 more in the fridge; the dough is fine.');
  await page.screenshot({path:test.info().outputPath('move.png')});
  await page.locator('[data-remaining-apply]:visible').tap();
  await expect.poll(async()=>(await exit())[1],{timeout:15000}).toBe(+at('14T19:15'));
  await later('14T19:05');await expect(card).toContainText('7:15pm');await page.screenshot({path:test.info().outputPath('home.png')});
});
