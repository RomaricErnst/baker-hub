// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
// Round 155 (2 Jan 2027, first visits of the seventh group): a late brioche says what the morning shaping costs; a dough left out as
// told is believed; the kneading and the oven change in one opening; an unticked shaping is asked about.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore',locale:'en-GB'});
const at=t=>new Date(`2027-01-${t}:00+08:00`),vis=(page,sel,re)=>page.locator(`${sel}:visible`).filter({hasText:re}).first();
async function make(page,t,family,bread,bake,temp,o={}){
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.addInitScript(s=>{try{if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',JSON.stringify({version:1,weekdayAsked:true,blockers:{sleep:{enabled:true,from:s[0],to:s[1]},work:{enabled:!!s[2],from:s[2]??'09:00',to:s[3]??'18:00'}}}));}catch{}},o.sleep??['22:30','06:45']);
  await page.clock.install({time:at(t)});await page.goto('/');
  await vis(page,'button',family).tap();await vis(page,'button',bread).tap();
  const when=page.locator('input[type=datetime-local]:visible').first();
  for(let i=0;i<7&&!await when.count();i++){const k=page.locator('input[type=range]:visible').first();if(await k.count())await k.fill(temp);if(o.starter){const s=vis(page,'button,label',o.starter);if(await s.count())await s.tap();}await page.locator('[data-bh-forward]:visible').first().tap();await when.waitFor({timeout:2500}).catch(()=>{});}
  await when.fill(`2027-01-${bake}`);await when.blur();await page.waitForTimeout(2500);
  if(o.before)await o.before();
  await vis(page,'button',/^Generate my recipe/).tap();await expect(page.getByText('Key times').locator('visible=true').first()).toBeVisible({timeout:60000});await page.waitForTimeout(1500);
}
const go=async(page,t)=>{await page.goto('about:blank');await page.clock.setFixedTime(at(t));await page.goto('/');await expect(page.locator('[data-home-primary]').first()).toBeVisible({timeout:20000});};
test('a brioche 40 minutes late: the card says the rise it leaves',async({page})=>{test.setTimeout(150000);
  await make(page,'15T21:00',/^\s*Bread/,/^\s*Brioche(?!s)/,'17T08:00','19',{before:async()=>{
    await page.locator('[data-usual-oven-change]:visible').evaluate(e=>/** @type {HTMLElement} */(e).click());await page.locator('[data-usual-mixer-option=stand]:visible').evaluate(e=>/** @type {HTMLElement} */(e).click());
    await expect(page.locator('[data-usual-oven-choice]:visible')).toHaveCount(1);await page.waitForTimeout(2500);}});
  await go(page,'16T17:11');await page.locator('[data-home-primary]').first().tap();
  await vis(page,'button',/^Not yet$/).tap();const line=page.locator('[data-rescue-line]:visible');await expect(line).toBeVisible({timeout:10000});
  const text=await line.innerText();console.log(text);await page.screenshot({path:test.info().outputPath('late.png')});
  expect(text).toMatch(/to rise after the fridge; .* is ideal, so a bake at about/);expect(text.match(/6:45am/g)?.length??0).toBeLessThan(2);
});
test('nothing ticked, 45 minutes late to shape: Home asks about it',async({page})=>{test.setTimeout(150000);
  await make(page,'16T10:08',/^\s*Pizza/,/^\s*Classic Neapolitan/,'16T19:00','24');
  await go(page,'16T12:00');const acts=await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('bh_session_v1')||'{}');return s.computedRecipe.handsOn.filter(a=>/^divide/.test(a.id)).map(a=>a.at);});
  const t=new Date(acts[0]+62*60000+8*3600000).toISOString().slice(8,16).replace(' ','T');
  await go(page,t);await expect(page.locator('[data-home-primary]').first()).toContainText(/Divide and shape.*: done\?/);await page.screenshot({path:test.info().outputPath('home.png')});
});
test('dough not risen by half, left out as told: the page, Home and the line believe it',async({page})=>{test.setTimeout(200000);
  await make(page,'13T20:00',/^\s*Bread/,/^\s*Sourdough loaf/,'16T11:15','20',{sleep:['22:30','06:30','08:30','16:30'],starter:/^\s*In the fridge/});
  const acts=await page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'{}').computedRecipe.handsOn),shape=acts.find(a=>/^divide/.test(a.id)).at;
  const stamp=ms=>new Date(ms+8*3600000).toISOString().slice(8,16);console.log(acts.map(a=>a.id+' '+stamp(a.at)).join(', '));
  await go(page,stamp(shape+3*60000));await page.locator('[data-home-primary]').first().tap();await page.waitForTimeout(1500);
  const wait=page.locator('[data-rise-wait]:visible');await expect(wait).toHaveCount(1);const until=(await wait.innerText()).match(/\d+:\d\d[ap]m/)?.[0]??'-';
  await page.screenshot({path:test.info().outputPath('leave.png')});await wait.tap();await expect(wait).toHaveCount(0);await expect(page.getByText(`and shape at ${until}`).first()).toBeVisible();
  await go(page,stamp(shape+40*60000));await expect(page.locator('[data-home-primary]').first()).toContainText(until);await expect(page.locator('[data-home-primary]').first()).not.toContainText('Now');
  await page.screenshot({path:test.info().outputPath('home-wait.png')});
  await go(page,stamp(shape+110*60000));await page.locator('[data-home-primary]').first().tap();await page.waitForTimeout(1200);
  await page.locator('[data-action-done]:visible, [data-step-done]:visible').first().tap();await page.waitForTimeout(1500);
  const text=await page.locator('body').innerText();console.log(text.slice(0,700));expect(text).not.toMatch(/Fridge 1\d(?:¼|½|¾)? h/);await page.screenshot({path:test.info().outputPath('shaped.png')});
});
