// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path');
// Round 128 (Mei, Dan): the oven turned on late: its page says when it is hot and offers that bake time.
test.use({serviceWorkers:'block',timezoneId:'Europe/Paris',locale:'en-GB'});
const store=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','r113-simple.json'),'utf8'));
const s0=JSON.parse(store.bh_session_v1),bake=+new Date(s0.eatTime),start=+new Date(s0.startTime);
for(const lang of ['en','fr'])test(`${lang}: the oven 20 minutes late, the bake follows in one tap`,async({page})=>{
  const root=lang==='fr'?'/fr':'/',card=page.locator('[data-home-primary]').first();
  await page.clock.install({time:new Date(start+77*60000)});
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.addInitScript(st=>{if(location.protocol==='about:'||sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');localStorage.clear();for(const [k,v] of Object.entries(st))localStorage.setItem(k,String(v));},{...store});
  await page.goto(root);await expect(card).toBeVisible({timeout:20000});
  await require('./answer-mix.cjs').answerMixFromHome(page);
  await expect.poll(()=>page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('bh_session_v1')||'{}');return !!(s.mixExecution||s.execution);})).toBe(true);
  const preheat=await page.evaluate(()=>{for(const k of Object.keys(localStorage))if(k.endsWith(':plan')){const p=JSON.parse(localStorage.getItem(k)).steps.filter(x=>x.phase==='cooking').sort((a,b)=>a.at-b.at)[0];if(p)return p.at;}return 0;});
  expect(preheat).toBeGreaterThan(0);
  await page.goto('about:blank');await page.clock.setSystemTime(new Date(preheat+20*60000));await page.goto(root);
  await expect(card).toBeVisible({timeout:20000});await card.tap();
  const line=page.locator('[data-late-oven]').filter({visible:true});
  if(!await line.waitFor({timeout:8000}).then(()=>true,()=>false)){await page.locator('[data-all-steps]').filter({visible:true}).first().tap();await page.locator('[data-sheet-row]').filter({hasText:lang==='fr'?/Préchauffer/:/Preheat/}).first().tap();}
  await expect(line).toBeVisible();
  await page.screenshot({path:test.info().outputPath('late-oven.png')});
  await line.locator('[data-late-oven-move]').tap();
  const want=Math.ceil((preheat+15*60000+(bake-preheat))/900000)*900000; // round 156: 5 minutes over the quarter are the quarter
  await expect.poll(()=>page.evaluate(()=>+new Date(JSON.parse(localStorage.getItem('bh_session_v1')||'{}').eatTime))).toBe(want);
  await expect(line).toHaveCount(0);
  // Round 156 (Marco): the oven is on, he said so: its step is done.
  await expect.poll(()=>page.evaluate(()=>{for(const k of Object.keys(localStorage))if(k.endsWith(':plan')){const p=JSON.parse(localStorage.getItem(k)||'{}').steps?.filter(x=>x.phase==='cooking').sort((a,b)=>a.at-b.at)[0];if(p)return !!p.done;}return null;})).toBe(true);
});
for(const lang of ['en','fr'])test(`${lang}: the dough out of the fridge 75 minutes late, a later bake in one tap`,async({page})=>{
  const pizza=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',`r114-pizza-${lang}.json`),'utf8')),root=lang==='fr'?'/fr':'/',card=page.locator('[data-home-primary]').first();
  const steps=JSON.parse(pizza[Object.keys(pizza).find(k=>k.endsWith(':plan'))]).steps,out=steps.find(x=>/out of the fridge|Sortir/.test(x.title)&&x.phase==='preparation').at,end=steps.at(-1).at,mix=steps[0].at;
  await page.clock.install({time:new Date(mix+70*60000)});
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.addInitScript(st=>{if(location.protocol==='about:'||sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');localStorage.clear();for(const [k,v] of Object.entries(st))localStorage.setItem(k,String(v));},{...pizza});
  await page.goto(root);await expect(card).toBeVisible({timeout:20000});
  await require('./answer-mix.cjs').answerMixFromHome(page);
  await page.goto('about:blank');await page.clock.setSystemTime(new Date(out+75*60000));await page.goto(root);
  await expect(card).toBeVisible({timeout:20000});await card.tap();
  await page.locator('[data-all-steps]').filter({visible:true}).first().tap();await page.locator('[data-sheet-row]').filter({hasText:lang==='fr'?/Sort/:/ut of the fridge/}).first().tap();
  await page.locator('[data-step-done]').filter({visible:true}).first().tap();
  await page.screenshot({path:test.info().outputPath('late-out-0.png')});
  const line=page.locator('[data-late-out]').filter({visible:true});
  if(!await line.waitFor({timeout:6000}).then(()=>true,()=>false)){await page.locator('[data-all-steps]').filter({visible:true}).first().tap();await page.locator('[data-sheet-row]').filter({hasText:lang==='fr'?/Préchauffer/:/Preheat/}).first().tap();}
  await expect(line).toBeVisible();
  await page.screenshot({path:test.info().outputPath('late-out.png')});
  await line.locator('[data-late-out-move]').tap();
  await expect.poll(()=>page.evaluate(()=>+new Date(JSON.parse(localStorage.getItem('bh_session_v1')||'{}').eatTime))).toBe(end+75*60000);
  await expect(line).toHaveCount(0);
  // The dough stays out: never asked again, never "back in the fridge".
  await expect(page.locator('body')).not.toContainText(lang==='fr'?/Pâtons au réfrigérateur|remettez les pâtons/:/Balls in the fridge|put the balls back/);
  await expect(page.locator('[data-navigator-bake]').filter({visible:true}).first()).not.toContainText(lang==='fr'?/[Ss]ortir/:/Dough out/);
  await page.screenshot({path:test.info().outputPath('late-out-2.png')});
});
