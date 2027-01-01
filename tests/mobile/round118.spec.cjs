// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path');

// 27 Dec 2026, round 118 (CLAUDE.md): (1) balls shaped 1 h 45 late: every screen has the recorded time and the true fridge, and
// the take-out moves towards the readiness band; "It was on time" gives the plan back. (4) Home asks about the mix after its
// own length and 15 minutes; its step answers from 15 minutes in. Six Neapolitan pizzas at 21 °C. EN/FR; the suite's widths.
test.use({serviceWorkers:'block',actionTimeout:20000,timezoneId:'Europe/Brussels'});
const P=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','r117-forgotten-poolish.json'),'utf8'));
const SHOTS=process.env.R118_SHOTS;
const shot=async(page,name)=>{if(SHOTS)await page.screenshot({path:path.join(SHOTS,`${name}-${page.viewportSize().width}.png`)});};
const noOverflow=async page=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
const T=t=>new Date(`2027-01-15T${t}:00+01:00`);
async function open(page,store,at,fr){
 await page.clock.install({time:T(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([s])=>{if(location.protocol==='about:'||sessionStorage.getItem('r118'))return;sessionStorage.setItem('r118','1');localStorage.clear();for(const [k,v] of Object.entries(s))localStorage.setItem(k,v);},[store]);
 await page.goto(fr?'/fr':'/');
}
const again=async(page,at,fr)=>{await page.goto('about:blank');await page.clock.setSystemTime(T(at));await page.goto(fr?'/fr':'/');};
async function enter(page){
 const card=page.locator('button:visible').filter({hasText:/Neapolitan|Napolitaine/}).first(),trigger=page.locator('.bh-bake-navigator-trigger:visible').first();
 await expect(card.or(trigger).first()).toBeVisible();if(!await trigger.isVisible())await card.tap();await expect(trigger).toBeVisible();
}

for(const fr of [false,true]){const L=(en,f)=>fr?f:en,lang=L('en','fr');test.describe(lang,()=>{
 test.use({locale:L('en-GB','fr-FR')});

 test('1: balls shaped late: the recorded times everywhere, a later take-out, and a way back',async({page})=>{
  await open(page,P.mixed18,'22:15',fr);await enter(page);
  await page.locator('.bh-step-done:visible').last().tap();
  const note=page.locator('[data-shaping-note]:visible');
  await expect(note.locator('p')).toHaveText(L('Shaped late: take the balls out at 6:45pm instead of 5:45pm; they will have risen more than planned.','Façonnage tardif\u00a0: sortez les pâtons à 18h45 au lieu de 17h45\u00a0; ils auront plus levé que prévu.'));
  await again(page,'22:30',fr);await enter(page);
  await page.locator('.bh-step-done:visible').last().tap();
  await noOverflow(page);await shot(page,`1-late-shaping-${lang}`);
  const rows=async()=>{await page.getByRole('button',{name:L(/All steps/,/Toutes les étapes/)}).last().tap();const sheet=page.getByRole('dialog');await expect(sheet).toBeVisible();return sheet;};
  let sheet=await rows();
  await expect(sheet).toContainText(L(/10:15pm\s*Shape the balls and refrigerate/,/22h15\s*Façonner et mettre au frigo/));
  await expect(sheet).toContainText(L(/Fridge · \d+[¼½¾]? h/,/Frigo · \d+[¼½¾]? h/));
  await expect(sheet).toContainText(L(/6:45pm\s*Take /,/18h45\s*Sortir les pâtons/));
  await shot(page,`1-all-steps-${lang}`);
  await page.locator('[data-sheet-close]').tap();
  // Home, and the next day's step, follow.
  await again(page,'22:40',fr);await enter(page);
  await expect(page.locator('section[data-direct-step]:visible').first()).toContainText(L('6:45pm','18h45'));
  await page.locator('[data-shaping-on-time]:visible').tap();
  await expect(note).toHaveCount(0);
  await expect(page.locator('section[data-direct-step]:visible').first()).toContainText(L('5:45pm','17h45'));
  sheet=await rows();
  await expect(sheet).toContainText(L(/8:15pm\s*Shape the balls and refrigerate/,/20h15\s*Façonner et mettre au frigo/));
 });

 test('4: Home asks about a 45-minute mix after an hour; the step answers from 15 minutes in',async({page})=>{
  // The poolish made at 7:00am, Start Dough 6:00pm.
  const store={...P.mixed18};for(const k of Object.keys(store))if(/^bh_guide_(done|seen)/.test(k))delete store[k];
  for(const k of ['bh_session_v1','bh_journal_v1']){const v=JSON.parse(store[k]),s=k==='bh_session_v1'?v:v[0].session;delete s.mixExecution;delete s.remaining;s.executionClash=false;store[k]=JSON.stringify(v);}
  await open(page,store,'18:20',fr);await enter(page);
  await expect(page.locator('section[data-direct-step]:visible [data-late-question], section[data-direct-step]:visible [data-late-done]').first()).toBeVisible();
  const home=async at=>{await again(page,at,fr);const logo=page.locator('[data-logo-home]:visible').first(),card=page.locator('[data-home-primary]').first();await expect(logo.or(card).first()).toBeVisible();if(!await card.isVisible())await logo.tap();await expect(card).toBeVisible();return card;};
  const asks=L('Did you mix the dough?','Avez-vous pétri la pâte\u00a0?');
  let card=await home('18:20');await expect(card).toContainText(L('Start Dough','Pétrir la pâte'));await expect(card).not.toContainText(asks);await shot(page,`4-home-mixing-${lang}`);
  // The mix's end and up to 15 minutes more: still the mix, never "Rising" or the next step.
  card=await home('18:55');await expect(card).toContainText(L('Start Dough','Pétrir la pâte'));await expect(card).not.toContainText(asks);
  card=await home('19:02');await expect(card).toContainText(asks);await noOverflow(page);
 });

 test('3: a first-time baker takes the suggested bake: Asleep is on in the plan, as after a reopened draft',async({page})=>{
  await open(page,{bh_pointers_v1:'all'},'18:30',fr);
  const b=async n=>page.getByRole('button',{name:n}).filter({visible:true}).first().tap();
  await b(L(/^Pizza/,/^Pizza/));await b(L('Classic Neapolitan','Napolitaine classique'));await b(L('Quantity →','Quantité →'));await b(L('Kitchen →','Cuisine →'));await b(L('Bake time →','Heure de cuisson →'));
  await b(L(/16 Jan · \d/,/16 janv\. · \d/));
  await expect(page.locator('[data-busy-chip="sleep"]:visible')).toHaveAttribute('aria-pressed','true');
  await expect.poll(()=>page.evaluate(()=>(JSON.parse(localStorage.getItem('bh_session_v1')||'null')?.blocks??[]).map(x=>x.label).join())).toMatch(/ night$/);
  await shot(page,`3-suggested-${lang}`);
 });

 // Round 123 (p1, p5): "Yes, started" and the folds ticked, nothing after: the same question, not "in the fridge".
 test('123: started, folds ticked, shaping forgotten: the morning asks about the balls',async({page})=>{
  const store={...P.mixed18},key=Object.keys(store).find(k=>/^bh_guide_done_v2:.*\}$/.test(k));
  for(const k of ['bh_session_v1','bh_journal_v1'])store[k]=store[k].replace(/"mixExecution":\{/g,'"mixExecution":{"started":true,');
  store[key]='[]';delete store[key+':at'];store[key+':folds']='["fold-1","fold-2"]';
  await open(page,store,'20:40',fr);
  await page.goto('about:blank');await page.clock.setSystemTime(new Date('2027-01-16T07:50:00+01:00'));await page.goto(fr?'/fr':'/');await enter(page);
  await expect(page.locator('[data-missed-fridge]:visible')).toContainText(L(/In the fridge at \d+:\d\d[ap]m\?/,/Au frigo à \d+h\d\d\s\?/));
  await noOverflow(page);await shot(page,`123-fridge-${lang}`);
 });

 test('2: balls never ticked into the fridge: asked once in the morning, one line on what to do',async({page})=>{
  await open(page,P.mixed18,'20:40',fr);
  await page.goto('about:blank');await page.clock.setSystemTime(new Date('2027-01-16T07:50:00+01:00'));await page.goto(fr?'/fr':'/');await enter(page);
  const ask=page.locator('[data-missed-fridge]:visible');
  await expect(ask).toContainText(L(/In the fridge at \d+:\d\d[ap]m\?/,/Au frigo à \d+h\d\d\s\?/));
  const [q,no]=[await ask.locator('span').first().boundingBox(),await ask.locator('[data-fridge-no]').boundingBox()];
  expect(Math.abs((q?.y??0)+(q?.height??0)/2-(no?.y??99)-(no?.height??0)/2)).toBeLessThan(4);
  await ask.locator('[data-fridge-no]').tap();
  // Round 146: the shaping was never ticked either, so dividing and shaping comes first; the answer is kept, with Undo.
  await expect(ask).toContainText(L('It has risen too far: press the air out, divide and shape now, then chill until 5:45pm.','Elle a trop levé\u00a0: chassez l’air, divisez et façonnez maintenant, puis au frigo jusqu’à 17h45.'));
  await noOverflow(page);await shot(page,`2-left-out-${lang}`);
  await page.reload();await enter(page);
  await page.locator('[data-fridge-undo]:visible').tap();await page.locator('[data-fridge-yes]:visible').tap();await expect(ask).toHaveCount(0);
  await page.reload();await enter(page);await expect(page.locator('section[data-direct-step]:visible').first()).toBeVisible();await expect(ask).toHaveCount(0);
 });
});}
