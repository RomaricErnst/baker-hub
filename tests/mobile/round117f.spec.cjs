// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path');

// 27 Dec 2026, round 117 (F) (CLAUDE.md): after something is forgotten. Six Neapolitan pizzas on a poolish at 21 °C, bake Sat
// 8:00pm: "Not yet" always finds a plan; an old poolish, night folds and balls past their time are said; a take-out never
// ticked is asked once; "Add starter and salt" is one state on the bar and the step. EN/FR; the suite's widths.
test.use({serviceWorkers:'block',actionTimeout:20000});
const read=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
const P=read('r117-forgotten-poolish.json'),LOAF=read('r117-weekday-loaf.json');
// Round 128: a take-out ticked half an hour late or more is the time the dough really came out. These balls came out at 5:50pm.
for(const k of Object.keys(P.ballsout))if(k.endsWith(':at')){const m=JSON.parse(P.ballsout[k]);for(const at of Object.keys(m))if(m[at]-Number(at)>30*60000)m[at]=Number(at)+5*60000;P.ballsout[k]=JSON.stringify(m);}
const SHOTS=process.env.R117F_SHOTS;
const shot=async(page,name)=>{if(SHOTS)await page.screenshot({path:path.join(SHOTS,`${name}-${page.viewportSize().width}.png`)});};
const noOverflow=async page=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
const session=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const title=page=>page.locator('section[data-direct-step]:visible [data-direct-title]').first();
async function open(page,store,at,fr,prep=true){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([s])=>{if(location.protocol==='about:'||sessionStorage.getItem('r117f'))return;sessionStorage.setItem('r117f','1');localStorage.clear();for(const [k,v] of Object.entries(s))localStorage.setItem(k,v);},[store]);
 await page.goto(fr?'/fr':'/');await enter(page);
 if(prep){await page.locator('.bh-bake-navigator-trigger:visible').first().tap();await page.getByRole('dialog').getByRole('button',{name:fr?/^Préparation/:/^Preparation/}).first().tap();await expect(page.getByRole('dialog')).toHaveCount(0);}
}
async function enter(page){
 const card=page.locator('button:visible').filter({hasText:/Sourdough loaf|Pain au levain|Neapolitan|Napolitaine/}).first(),trigger=page.locator('.bh-bake-navigator-trigger:visible').first();
 await expect(card.or(trigger).first()).toBeVisible();if(!await trigger.isVisible())await card.tap();await expect(trigger).toBeVisible();
}

for(const fr of [false,true]){const L=(en,f)=>fr?f:en,lang=L('en','fr');test.describe(lang,()=>{
 test.describe('pizza',()=>{
  test.use({locale:L('en-GB','fr-FR'),timezoneId:'Europe/Brussels'});
  const notYet=async page=>{await require('./answer-mix.cjs').toMixQuestion(page);await page.getByRole('button',{name:L('Not yet','Pas encore'),exact:true}).first().tap();const card=page.locator('[data-rescue]:visible');await expect(card).toBeVisible();return card;};

  test('F1: late again after a rescued poolish: a plan from now, dinner kept, applied',async({page})=>{
   await open(page,P.pref18,'2027-01-16T08:35:00+01:00',fr);
   const card=await notYet(page);
   await expect(card).toHaveAttribute('data-rescue','same');
   await expect(card.locator('[data-rescue-line]')).toHaveText(L('Start the dough now with 1.1 g of yeast (was 2.6 g): the bake stays at 8:00pm.','Pétrissez maintenant avec 1,1 g de levure (au lieu de 2,6 g) : la cuisson reste à 20h00.'));
   await noOverflow(page);await shot(page,`f1-not-yet-${lang}`);
   await card.locator('[data-rescue-start]').tap();
   await expect.poll(async()=>(await session(page)).startTime).toBe(Date.parse('2027-01-16T08:30:00+01:00'));
   const s=await session(page);
   expect([s.eatTime,s.executionClash??false]).toEqual([Date.parse('2027-01-16T20:00:00+01:00'),false]);
   expect(s.mixExecution.recipe.yeast.convertedGrams).toBeLessThan(1.3);
   // The poolish keeps the yeast it was made with.
   expect(s.mixExecution.recipe.preferment.prefYeastGrams).toBeCloseTo(s.execution.recipe.preferment.prefYeastGrams,6);
  });

  test('F2: a poolish past its use is said, with a new one offered beside dinner',async({page})=>{
   await open(page,P.pref10,'2027-01-16T07:50:00+01:00',fr);
   const card=await notYet(page);
   await expect(card.locator('[data-rescue-line]')).toContainText(L('Your poolish is past its best: it was good until Fri 10:30pm.','Votre poolish est passé\u00a0: il était bon jusqu’à ven. 22h30.'));
   await expect(card.locator('[data-rescue-start]')).toHaveText(L('Start now · dinner unchanged','Commencer · dîner inchangé'));
   await expect(card.locator('[data-rescue-other="remake"]')).toHaveText(L('Make a new one · bake Sun 8:00pm','Refaire le poolish · cuisson dim. 20h00'));
   await noOverflow(page);await shot(page,`f2-old-poolish-${lang}`);
   await card.locator('[data-rescue-other]').tap();
   await expect.poll(async()=>(await session(page)).eatTime).toBe(Date.parse('2027-01-17T20:00:00+01:00'));
   expect((await session(page)).execution.actualAt).toBe(Date.parse('2027-01-16T07:50:00+01:00'));
  });

  test('F6: the night steps are named before the tap',async({page})=>{
   await open(page,P.pref10,'2027-01-15T22:30:00+01:00',fr);
   const card=await notYet(page);
   await expect(card.locator('[data-rescue-line]')).toContainText(L('At night, this plan has folds at 11:45pm and 12:15am, the dough into the fridge at 12:45am.','La nuit, ce planning a des rabats à 23h45 et 0h15, la pâte au frigo à 0h45.'));
   await expect(card.locator('[data-rescue-line]')).not.toContainText(L('past its best','est passé'));
   await noOverflow(page);await shot(page,`f6-night-${lang}`);
  });

  test('F4: balls never taken out: asked once above the oven step, never a gate',async({page})=>{
   await open(page,P.late1940,'2027-01-16T19:40:00+01:00',fr,false);
   const ask=page.locator('[data-late-balls]:visible');
   await expect(title(page)).toHaveText(L(/Preheat/,/Préchauffer/));
   await expect(ask).toContainText(L('Balls out of the fridge?','Pâtons sortis\u00a0?'));
   const [q,no]=[await ask.locator('span').first().boundingBox(),await ask.locator('[data-balls-not-out]').boundingBox()];
   expect(Math.abs((q?.y??0)+(q?.height??0)/2-(no?.y??99)-(no?.height??0)/2)).toBeLessThan(4);expect(no?.height??0).toBeGreaterThanOrEqual(44);
   await expect(page.locator('.bh-step-done:visible')).toHaveCount(1);
   await noOverflow(page);await shot(page,`f4-balls-${lang}`);
   await ask.locator('[data-balls-not-out]').tap();
   await expect(ask).toContainText(L(/Take the balls out now: they will stretch well from 9:00pm(, after your [\d:]+pm bake)?\./,/Sortez les pâtons maintenant\u00a0: ils s’étaleront bien à partir de 21h00(, après votre cuisson de \d+h\d\d)?\./)); // round 118: past the planned bake, the bake that fits is offered
   await page.reload();await enter(page);
   await page.locator('[data-balls-out]:visible').tap();
   await expect(ask).toHaveCount(0);await page.reload();await enter(page);
   await expect(title(page)).toHaveText(L(/Preheat/,/Préchauffer/));await expect(ask).toHaveCount(0);
  });

  test('F3: a moved bake reads the balls\' limit at the last pizza',async({page})=>{
   await open(page,P.ballsout,'2027-01-16T19:42:00+01:00',fr,false);
   await page.getByRole('button',{name:L(/All steps/,/Toutes les étapes/)}).last().tap();
   await page.getByRole('button',{name:L(/Adjust timing/,/Ajuster les horaires/)}).last().tap();
   const time=page.locator('input[type="datetime-local"]:visible').first();
   await time.fill('2027-01-16T20:30');await time.blur();
   await expect(page.getByText(L(/good to stretch until 9:00pm, last pizza around 9:40pm(?:; put the last ones back in the fridge meanwhile)?\.$/,/bons à étaler jusqu’à 21h00, dernière pizza vers 21h40(?: ; remettez les derniers au frigo en attendant)?\.$/)).first()).toBeVisible();
   await expect(page.getByText(L(/the dough is fine/,/la pâte va bien/))).toHaveCount(0);
   await noOverflow(page);await shot(page,`f3-moved-${lang}`);
  });

  // Round 122: later still than the balls can stay out: they go back in the fridge now, and out again before the new bake.
  test('122: balls out and dinner later still: back in the fridge, out again, applied',async({page})=>{
   await open(page,P.ballsout,'2027-01-16T19:12:00+01:00',fr,false);
   await page.getByRole('button',{name:L(/All steps/,/Toutes les étapes/)}).last().tap();
   await page.getByRole('button',{name:L(/Adjust timing/,/Ajuster les horaires/)}).last().tap();
   const time=page.locator('input[type="datetime-local"]:visible').first();
   await time.fill('2027-01-16T21:30');await time.blur();
   await expect(page.locator('[data-remaining-line]:visible')).toHaveText(L(/^Bake at (?:today )?9:30pm: put the balls back in the fridge now, and take them out again at 8:15pm\.$/,/^Cuisson à 21h30.: remettez les pâtons au frigo maintenant, et ressortez-les à 20h15\.$/));
   await noOverflow(page);await shot(page,`122-back-${lang}`);
   await page.locator('[data-remaining-apply]:visible').tap();
   await expect.poll(async()=>(await session(page)).eatTime).toBe(Date.parse('2027-01-16T21:30:00+01:00'));
   await expect(page.locator('.bh-bake-navigator-trigger:visible').first()).toContainText(L('8:15pm','20h15'));
   await page.reload();await enter(page);
   await expect(page.locator('.bh-bake-navigator-trigger:visible').first()).toContainText(L('8:15pm','20h15'));
   await noOverflow(page);await shot(page,`122-after-${lang}`);
  });

  // Round 123 (p7): dinner later once more: the same answer as asked in one go, never an earlier take-out.
  test('123: dinner moved twice with the balls back in the fridge keeps their time out',async({page})=>{
   await open(page,P.ballsout,'2027-01-16T19:12:00+01:00',fr,false);
   const bar=page.locator('.bh-bake-navigator-trigger:visible').first();
   for(const [to,out] of [['21:15',L('8:00pm','20h00')],['21:30',L('8:15pm','20h15')]]){
    await page.getByRole('button',{name:L(/All steps/,/Toutes les étapes/)}).last().tap();
    await page.getByRole('button',{name:L(/Adjust timing/,/Ajuster les horaires/)}).last().tap();
    const time=page.locator('input[type="datetime-local"]:visible').first();
    await time.fill(`2027-01-16T${to}`);await time.blur();
    await page.locator('[data-remaining-apply]:visible').tap();
    await expect.poll(async()=>(await session(page)).eatTime).toBe(Date.parse(`2027-01-16T${to}:00+01:00`));
    await expect(bar).toContainText(out);
    await page.waitForTimeout(1500);await page.reload();await enter(page);
   }
   await noOverflow(page);await shot(page,`123-twice-${lang}`);
  });
 });

 test.describe('loaf',()=>{
  test.use({locale:L('en-GB','fr-FR'),timezoneId:'Europe/London'});
  test('F7: the starter-and-salt moment is Now on the bar and on the step; its tick keeps the mix',async({page})=>{
   await open(page,LOAF.fed,'2027-01-12T18:50:00Z',fr);
   await page.locator('.bh-step-done:visible').last().tap();
   await page.goto('about:blank');await page.clock.setSystemTime(new Date('2027-01-12T19:16:00Z'));await page.goto(fr?'/fr':'/');await enter(page);
   const step=page.locator('section[data-direct-step]:visible').first();
   await expect(page.locator('.bh-bake-navigator-trigger:visible').first()).toContainText(L('Add starter and salt','Levain et sel'));
   await expect(title(page)).toHaveText(L('Add starter and salt','Levain et sel'));
   await expect(step.getByText(L('Done','Terminé'),{exact:true})).toHaveCount(0);
   const add=page.locator('[data-mix-add]:visible');
   await expect(add).toHaveText(L('Starter and salt in','Levain et sel ajoutés'));
   await noOverflow(page);await shot(page,`f7-starter-salt-${lang}`);
   const mix=(await session(page)).mixExecution.actualAt;
   await add.tap();await expect(add).toHaveCount(0);
   expect((await session(page)).mixExecution.actualAt).toBe(mix);
   // Round 121: the kneading after the rest comes first, then the fold.
   await expect(page.locator('.bh-bake-navigator-trigger:visible').first()).toContainText(L('Knead','Pétrir'));
   await page.locator('[data-step-mix-add]:visible').tap();await add.tap();
   await expect(page.locator('.bh-bake-navigator-trigger:visible').first()).toContainText(L('Fold 1','Rabat 1'));
  });
 });
});}
