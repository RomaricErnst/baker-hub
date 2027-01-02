// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {HOME_RESUME}=require('./home-entry.cjs');
const fs=require('node:fs'),path=require('node:path');
// 31 Dec 2026 round 142 (CLAUDE.md, round 142): Luca's own yeast with a biga gets the plan Fine-tune accepted; Inès's shopping
// list button stays one line at 320 px.
test.use({serviceWorkers:'block'});
const wait=(page,ms)=>page.waitForTimeout(ms);
const btn=(page,name)=>page.getByRole('button',{name}).locator('visible=true').first();
test.describe('Rome',()=>{
 test.use({timezoneId:'Europe/Rome'});
 test('a biga with 0.4 % fresh yeast in all (0.3 % is less than the biga holds, round 151): Update recipe gives the plan, dinner unchanged',async({page})=>{
  test.setTimeout(150000);
  await page.clock.install({time:new Date('2027-01-21T20:00:00+01:00')});
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.goto('/');
  await btn(page,/^pizza/i).tap();await btn(page,/classic neapolitan/i).tap();await btn(page,/quantity →/i).tap();await btn(page,/kitchen →/i).tap();await btn(page,/bake time →/i).tap();
  const bake=page.locator('input[type=datetime-local]').first();await expect(bake).toBeVisible({timeout:20000});await bake.fill('2027-01-23T20:00');await bake.blur();await wait(page,2000);
  await btn(page,/weekday daytimes/i).tap();await wait(page,1200);
  await btn(page,/customize my bake/i).tap();await btn(page,/tabletop pizza oven/i).tap();await btn(page,/kneading →/i).tap();await btn(page,/spiral/i).tap();await btn(page,/flour →/i).tap();
  await btn(page,/preferment →/i).tap();await btn(page,/^biga/i).tap();await wait(page,1200);await btn(page,/yeast →/i).tap();await btn(page,/^fresh yeast/i).tap();await btn(page,/fine-tune →/i).tap();await wait(page,2500);
  await btn(page,/create my recipe/i).tap();await expect(page.getByText('Key times').locator('visible=true').first()).toBeVisible({timeout:30000});
  await btn(page,/^edit choices$/i).tap();await wait(page,1200);await btn(page,/fine-tune/i).tap();await wait(page,2000);
  const f=page.getByLabel(/^Yeast in all/);await f.fill('0.3');await f.blur();await expect(page.getByText(/The biga alone holds more than 0\.3%/)).toBeVisible();await f.fill('0.4');await f.blur();await wait(page,3500);
  await btn(page,/update recipe/i).tap();
  await expect(page.getByText('Key times').locator('visible=true').first()).toBeVisible({timeout:30000});
  await expect(page.getByText(/is too long: part of the flour/)).toHaveCount(0);
  const s=await page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')));
  expect(new Date(s.eatTime).toISOString()).toBe('2027-01-23T19:00:00.000Z');
  expect(s.yeastPctOverride).toBeCloseTo(.1333,3);
 });
});
test.describe('Singapore',()=>{
 test.use({timezoneId:'Asia/Singapore',viewport:{width:320,height:693}});
 test('fr, 320 px: the shopping list’s way on is one whole line',async({page})=>{
  const store=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','r72-contemporary-poolish.json'),'utf8'));
  await page.clock.install({time:new Date('2026-12-29T10:30:00+08:00')});
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.addInitScript(st=>{if(location.protocol==='about:'||localStorage.getItem('bh_session_v1'))return;localStorage.setItem('bh_pointers_v1','all');for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},store);
  await page.goto('/fr');const res=page.locator(HOME_RESUME).first();
  await expect(res.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:20000});if(await res.isVisible().catch(()=>false))await res.tap();
  await page.locator('.bh-bake-navigator-trigger').first().tap();await page.getByRole('dialog').getByRole('button',{name:/^Carte des pizzas/}).first().tap();
  await page.getByRole('button',{name:/^\+ Margherita$/}).first().tap();await wait(page,500);
  await page.locator('.bh-bake-navigator-trigger').first().tap();await page.getByRole('dialog').getByRole('button',{name:/^Liste de courses/}).first().tap();
  const next=page.locator('[data-shopping-next]:visible');await expect(next).toBeVisible({timeout:20000});
  const words=next.locator('.bh-step-cta-name');await expect(words).toHaveText('Préparation');
  const m=await words.evaluate(e=>({h:e.getBoundingClientRect().height,cut:e.scrollWidth-e.clientWidth}));
  expect(m.h).toBeLessThan(30);expect(m.cut).toBeLessThanOrEqual(1);
 });
 test('a brioche still in the fridge at the preheat: one later bake, never a second once it is out',async({page})=>{
  test.setTimeout(120000);
  const at=t=>new Date(`2027-01-${t}:00+08:00`),eat=()=>page.evaluate(()=>+new Date(JSON.parse(localStorage.getItem('bh_session_v1')||'{}').eatTime));
  await page.clock.setFixedTime(at('16T10:00'));await page.goto('/');
  await page.locator('button:visible').filter({hasText:/^\s*Bread/}).first().tap();await page.locator('button:visible').filter({hasText:/^\s*Brioche(?!s)/}).first().tap();
  const when=page.locator('input[type=datetime-local]:visible').first();
  for(let i=0;i<6&&!await when.count();i++){await page.locator('[data-bh-forward]:visible').first().tap();await wait(page,900);}
  await when.fill('2027-01-17T09:00');await when.blur();await expect(page.getByText(/^Start Sat 4:45pm$/).first()).toBeVisible({timeout:20000});
  await page.locator('button:visible').filter({hasText:/^Generate my recipe/}).first().tap();
  const yeast=page.locator('[role=dialog]:visible button').filter({hasText:/Instant/i}).first();await wait(page,2500);if(await yeast.count())await yeast.tap();
  await expect(page.locator('body')).toContainText('7:30am',{timeout:20000});
  const card=page.locator('[data-home-primary]').first(),open=async(t,row)=>{await page.goto('about:blank');await page.clock.setFixedTime(at(t));await page.goto('/');await expect(card).toBeVisible({timeout:20000});await card.tap();
    await page.locator('[data-all-steps]').filter({visible:true}).first().tap();await page.locator('[data-sheet-row]').filter({hasText:row}).first().tap();};
  await page.goto('about:blank');await page.clock.setFixedTime(at('16T17:55'));await page.goto('/');await expect(card).toBeVisible({timeout:20000});await require('./answer-mix.cjs').answerMixFromHome(page);
  await open('17T08:47',/Preheat/);
  const oven=page.locator('[data-late-oven-move]').filter({visible:true});await expect(oven).toHaveCount(1,{timeout:15000});await oven.tap();
  await expect.poll(eat).toBe(+at('17T10:15')); // out now, then its own hour and a half, not only the oven's half hour
  await open('17T08:49',/ut of the fridge/);await page.locator('[data-step-done]').filter({visible:true}).first().tap();await wait(page,1500);
  await expect(page.locator('[data-late-out]').filter({visible:true})).toHaveCount(0);
  await page.locator('[data-all-steps]').filter({visible:true}).first().tap();await page.locator('[data-sheet-row]').filter({hasText:/Preheat/}).first().tap();await wait(page,800);
  await expect(page.locator('[data-late-out]').filter({visible:true})).toHaveCount(0);expect(await eat()).toBe(+at('17T10:15'));
 });
});
