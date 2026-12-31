// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path');

// Round 113, part 1 (CLAUDE.md, "Late steps and moved bakes"): one rule, whatever the button. The same facts give the same
// plan; the past is fixed; a bake moved and moved back gives the plan back; dinner first; the advice never contradicts the
// change just made; a mix ticked before its planned end is on time. The bakes are the personas' own, made in the app.
// Round 114: the step's one "Step done" is in the bottom bar (or at the step's end while it is ahead), so it is looked for on the page.
test.use({serviceWorkers:'block'});
const fixture=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
const H=3600000,MIN=60000;
const poolish=fixture('r113-poolish.json'),simple=fixture('r113-simple.json'),typed=fixture('r113-typed-yeast.json');
const CET=s=>Date.parse(s+'+01:00'),SGT=s=>Date.parse(s+'+08:00');
async function install(page,store,at,zone){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([st])=>{if(location.protocol==='about:'||sessionStorage.getItem('r113-seeded'))return;sessionStorage.setItem('r113-seeded','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},[store]);
 void zone;
}
const card=page=>page.locator('[data-home-primary]').first();
const root=lang=>lang==='fr'?'/fr':'/';
/** The app opened (again) at a time, on Home; a tab that was inside the bake reloads into it, and goes Home by the name. */
async function openAt(page,lang,at){
 if(at!==undefined)await page.clock.setSystemTime(new Date(at));
 await page.goto(root(lang));
 await expect(card(page).or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:20000});
 if(!await card(page).isVisible()){await page.waitForTimeout(800);await page.locator('[data-logo-home]').first().tap();}
 await expect(card(page)).toBeVisible({timeout:20000});
}
async function enter(page){await card(page).tap();await expect(page.locator('section[data-direct-step]:visible [data-direct-title]').first()).toBeVisible({timeout:20000});}
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const step=page=>page.locator('section[data-direct-step]:visible').first();
const title=page=>step(page).locator('[data-direct-title]').first();
/** Every row of "All steps": its time and title, as read. */
async function rows(page){
 if(!await page.locator('[data-all-steps-sheet]').count())await page.locator('[data-all-steps]').filter({visible:true}).first().tap();
 const sheet=page.locator('[data-all-steps-sheet]');await expect(sheet).toBeVisible({timeout:20000});
 return sheet.evaluate(el=>el.innerText.replace(/\n{2,}/g,'\n'));
}
async function closeRows(page){await page.keyboard.press('Escape');await expect(page.locator('[data-all-steps-sheet]')).toHaveCount(0);}
async function moveBake(page,L,iso){
 await rows(page);
 const adjust=page.getByRole('button',{name:L('Adjust timing','Ajuster les horaires')}).filter({visible:true}).last();
 if(!await page.locator('[data-remaining-timing]').filter({visible:true}).count())await adjust.tap();
 const box=page.locator('[data-remaining-timing] input').filter({visible:true}).first();await box.fill(iso);await box.blur();
 const line=await page.locator('[data-remaining-line]').filter({visible:true}).first().innerText();
 await page.locator('[data-remaining-apply]').filter({visible:true}).first().tap();
 await expect(page.locator('[data-remaining-timing]').filter({visible:true})).toHaveCount(0);
 return line;
}
const steps=s=>s.computedRecipe.handsOn.map(a=>[a.id,a.at]);
const tick=page=>page.locator('[data-step-done]:visible input').first();
const noOverflow=async page=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
const settled=page=>page.waitForTimeout(1800); // the session is saved after 1.2 s
const SHOTS=process.env.R113_SHOTS,shot=async(page,name)=>{if(SHOTS)await page.screenshot({path:path.join(SHOTS,`${name}-${page.viewportSize().width}.png`)});};

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`${lang} Brussels`,()=>{
  test.use({timezoneId:'Europe/Brussels',locale:fr?'fr-FR':'en-GB'});
  // Lucas: poolish Fri 7:00am, mix 6:00pm, bake Sat 8:00pm; opened Fri 10:00am.
  test(`${lang}: a late poolish, "Done just now", "Not yet" and "Different time?" give one plan, dinner unchanged`,async({page})=>{
   const plans={};
   for(const way of ['done','notyet','typed']){
    if(way==='done')await install(page,poolish,CET('2027-01-15T10:00'));
    else{await page.evaluate(()=>{sessionStorage.removeItem('r113-seeded');});await page.clock.setSystemTime(new Date(CET('2027-01-15T10:00')));}
    await openAt(page,lang);await enter(page);
    const late=page.locator('[data-late-question]').filter({visible:true});await expect(late).toBeVisible({timeout:20000});
    if(way==='done')await late.locator('[data-late-now]').tap();
    else if(way==='typed'){await late.getByRole('button',{name:L('Different time?','À une autre heure ?')}).tap();await late.locator('input').fill('2027-01-15T10:00');await late.getByRole('button',{name:L('Set time','Enregistrer')}).tap();}
    else{await late.locator('[data-late-not-yet]').tap();const rescue=page.locator('[data-rescue]').filter({visible:true});await expect(rescue).toHaveAttribute('data-rescue','same');await rescue.locator('[data-rescue-start]').tap();}
    await expect.poll(async()=>(await stored(page)).execution?.method).toBe('poolish');
    await settled(page);
    const s=await stored(page);plans[way]={mix:s.startTime,bake:s.eatTime,pref:s.prefOffsetH,steps:steps(s)};
    expect(s.executionClash).toBeFalsy();
    await rows(page);await expect(page.locator('[data-plan-clash]').filter({visible:true})).toHaveCount(0);await noOverflow(page);
    await shot(page,`late-poolish-${way}-${lang}`);
   }
   expect(plans.done).toEqual(plans.notyet);expect(plans.typed).toEqual(plans.done);
   expect(plans.done.bake).toBe(CET('2027-01-16T20:00'));expect(plans.done.mix).toBe(CET('2027-01-15T19:30')); // the nearest mix its 9 h 30 – 13 h window allows
  });
  test(`${lang}: after a late poolish, "Reset remaining times" gives the record's own plan`,async({page})=>{
   await install(page,poolish,CET('2027-01-15T10:00'));await openAt(page,lang);await enter(page);
   await page.locator('[data-late-question] [data-late-now]').filter({visible:true}).tap();await settled(page);
   const before=await stored(page);expect(before.startTime).toBe(CET('2027-01-15T19:30'));
   await rows(page);await page.getByRole('button',{name:L('Adjust timing','Ajuster les horaires')}).filter({visible:true}).last().tap();
   // The editor opens on a plan that works; the mix moved by hand, then reset: the record's own plan again.
   await page.locator('.bh-key-time').filter({visible:true}).first().tap();
   await page.getByRole('button',{name:/30 min/}).filter({visible:true}).last().tap();
   const reset=page.locator('.bh-key-reset').filter({visible:true}).first();await expect(reset).toHaveText(L('Reset remaining times','Recalculer les étapes restantes'));
   await reset.tap();await settled(page);
   const after=await stored(page);expect(after.startTime).toBe(before.startTime);expect(after.eatTime).toBe(before.eatTime);expect(after.prefOffsetH).toBe(before.prefOffsetH);
  });
  test(`${lang}: started late, then the clock: Home and the step agree until the tick`,async({page})=>{
   await install(page,poolish,CET('2027-01-15T07:05'));await openAt(page,lang);await enter(page);await tick(page).tap();await settled(page);
   // Mix planned 6:00pm, started from the card at 6:35pm.
   await openAt(page,lang,CET('2027-01-15T18:35'));await enter(page);
   await page.locator('[data-late-question] [data-late-not-yet]').filter({visible:true}).tap();
   await page.locator('[data-rescue-start]').filter({visible:true}).tap();await settled(page);
   const s=await stored(page);expect(s.mixExecution.started).toBe(true);expect(new Date(s.startTime).getMinutes()%15).toBe(0);
   // Ten minutes on, reopened: the clock ticks nothing.
   await openAt(page,lang,CET('2027-01-15T18:45'));
   await expect(card(page)).toContainText(L('Start Dough','Pétrir la pâte'));await shot(page,`started-home-${lang}`);
   await enter(page);await expect(title(page)).toContainText(L('Start Dough','Pétrir la pâte'));
   await expect(tick(page)).not.toBeChecked();await expect(step(page).locator('[data-prep-status]').first()).toHaveText(L('Started','Commencé'));
   await shot(page,`started-step-${lang}`);
   // Round 143: the kneading's own time over, Home goes on to the first fold without a second tap; nothing is recorded.
   await openAt(page,lang,CET('2027-01-15T19:20'));await expect(card(page)).toContainText(L('Fold','Rabat'));expect((await stored(page)).mixExecution.started).toBe(true);
   await openAt(page,lang,CET('2027-01-15T18:46'));await enter(page);
   await tick(page).tap();await expect(tick(page)).toBeChecked();await settled(page);
   expect((await stored(page)).startTime).toBe(s.startTime);
  });
  test(`${lang}: dinner an hour later: no "bake earlier", and nothing appears in the past`,async({page})=>{
   await install(page,poolish,CET('2027-01-15T10:00'));await openAt(page,lang);await enter(page);
   await page.locator('[data-late-not-yet]').filter({visible:true}).tap();await page.locator('[data-rescue-start]').filter({visible:true}).tap();await expect(tick(page)).toBeVisible();await tick(page).tap();await settled(page);
   const mixAt=(await stored(page)).startTime;
   await openAt(page,lang,mixAt+50*MIN);await enter(page);await page.locator('[data-late-not-yet]').filter({visible:true}).tap();await page.locator('[data-rescue-start]').filter({visible:true}).tap();await tick(page).tap();await settled(page);
   // Saturday 2:00pm: the guests come at 9:00pm.
   await openAt(page,lang,CET('2027-01-16T14:00'));await enter(page);await moveBake(page,L,'2027-01-16T21:00');await settled(page);
   await rows(page);await expect(page.locator('[data-plan-clash]').filter({visible:true})).toHaveCount(0);await shot(page,`moved-later-${lang}`);
   const s=await stored(page),out=s.computedRecipe.handsOn.filter(a=>a.id.startsWith('cold-out')).pop().at;
   // All the balls out and ticked at the take-out; the bake moved again after it.
   await openAt(page,lang,out+5*MIN);await enter(page);await tick(page).tap();await settled(page);
   const before=steps(await stored(page)).filter(([,at])=>at<=out);
   await openAt(page,lang,CET('2027-01-16T21:05'));await enter(page);
   const REST=L(/rest of the balls/,/reste des pâtons/),listed=await rows(page);
   await moveBake(page,L,'2027-01-16T21:45');await settled(page);
   const moved=await rows(page);expect(REST.test(moved)).toBe(REST.test(listed)); // round 124: the split is what the baker did (a stone's pace may need it)
   expect(steps(await stored(page)).filter(([,at])=>at<=out)).toEqual(before);
   await shot(page,`moved-after-takeout-${lang}`);
  });
  // Thomas's case on Camille's bake: Start Dough Fri 6:00pm (45 min), ticked at its end.
  test(`${lang}: a mix ticked at its planned end is one tap; late, "Not yet" then "Start now" adds up; no fold just before shaping`,async({page})=>{
   await install(page,simple,CET('2027-01-15T18:44'));await openAt(page,lang);await enter(page);
   await expect(title(page)).toContainText(L('Start Dough','Pétrir la pâte'));
   const late=page.locator('[data-late-question]').filter({visible:true});await expect(late).toBeVisible();
   await expect(late.locator('[data-late-now]')).toHaveCount(0);await expect(late.locator('[data-late-planned]')).toHaveText(L('Yes','Oui'));
   await expect(late.locator('[data-late-not-yet]')).toBeVisible();await noOverflow(page);await shot(page,`on-time-${lang}`);
   await late.locator('[data-late-planned]').tap();await settled(page);
   const s=await stored(page);expect(s.startTime).toBe(CET('2027-01-15T18:00'));expect(s.execution.stated).toBe(false);expect(s.execution.answer).toBeFalsy();
   // The last quarter hour before the shaping (8:30pm): Home names the shaping, not the fold.
   await openAt(page,lang,CET('2027-01-15T20:20'));
   await expect(card(page)).toContainText(L('8:15pm','20h15'));await expect(card(page)).not.toContainText(L('Fold','Rabat'));
  });
  test(`${lang}: started at 7:10pm the knead step lasts what it says`,async({page})=>{
   await install(page,simple,CET('2027-01-15T19:10'));await openAt(page,lang);await enter(page);
   await require('./answer-mix.cjs').toMixQuestion(page);await page.locator('[data-late-not-yet]').filter({visible:true}).tap();await page.locator('[data-rescue-start]').filter({visible:true}).tap();
   await expect(step(page).locator('[data-direct-when]').first()).toContainText(L('7:15pm · 45 min','19h15 · 45 min'),{timeout:20000});
   await expect(step(page)).toContainText(L('until 7:45pm','jusqu’à 19h45'));await noOverflow(page);await shot(page,`honest-knead-${lang}`);
   expect(await rows(page)).toMatch(L(/8:30pm[\s\S]*Fold|Fold/,/Rabat/));await closeRows(page);
  });
 });
 test.describe(`${lang} Singapore`,()=>{
  test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB'});
  // Kenji: his own yeast (0.17 %), everything ticked, the bake moved an hour and back.
  test(`${lang}: typed yeast, the bake moved after the mix and moved back: the past stays, the plan comes back`,async({page})=>{
   await install(page,typed,SGT('2027-01-14T18:01'));await openAt(page,lang);await enter(page);await tick(page).tap();await settled(page);
   const plan=await stored(page),at=id=>plan.computedRecipe.handsOn.find(a=>a.id===id).at;
   await openAt(page,lang,plan.startTime+10*MIN);await enter(page);await tick(page).tap();await settled(page);
   await openAt(page,lang,at('divide')+2*MIN);await enter(page);
   for(const box of await page.locator('[data-step-done]:visible input').all())if(!await box.isChecked())await box.tap();
   await settled(page);
   const before=steps(await stored(page)),fridge=before.find(([id])=>id.startsWith('cold-in'))[1];
   await openAt(page,lang,SGT('2027-01-15T20:00'));await enter(page);
   const line=await moveBake(page,L,'2027-01-16T20:00');await settled(page);
   const later=steps(await stored(page));
   expect(later.filter(([,t])=>t<=fridge)).toEqual(before.filter(([,t])=>t<=fridge));
   // What the editor said is what the plan does: an hour more in the fridge, the same time out of it.
   expect(line).toMatch(L(/1 h more in the fridge/,/1 h de plus au frigo/));
   const exit=list=>list.filter(([id])=>id.startsWith('cold-out')).pop()[1];expect(exit(later)-exit(before)).toBe(H);
   await shot(page,`typed-moved-${lang}`);
   await moveBake(page,L,'2027-01-16T19:00');await settled(page);
   expect(steps(await stored(page))).toEqual(before);
   await rows(page);await expect(page.locator('[data-plan-clash]').filter({visible:true})).toHaveCount(0);
   await shot(page,`typed-restored-${lang}`);
  });
 });
}
