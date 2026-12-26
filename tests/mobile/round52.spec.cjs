// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →
const {answerMixFromHome,answerMixInGuide}=require('./answer-mix.cjs'); // round 111: the mix question is answered once, as a baker would (on Home; in the guide where a bake saved before Home knew its mix)

// 7 Dec 2026 round 52 (CLAUDE.md, round 52): the fourth fresh retest (Edinburgh, Nantes, Singapore). The bake-day button
// and bar follow the clock at every step, folds included (a direct pizza, a biga, a levain), EN/FR, at 320 and 390.
// Round 114: the step's one "Step done" is in the bottom bar (or at the step's end while it is ahead), so it is looked for on the page.
test.use({serviceWorkers:'block'});
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
async function start(page,at,lang,prof,last){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([p,l])=>{if(location.protocol==='about:')return;if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);if(l&&!localStorage.getItem('bh_last_equipment_v1'))localStorage.setItem('bh_last_equipment_v1',l);},
  [JSON.stringify(prof),JSON.stringify(last??null)]);
 await page.goto(lang==='fr'?'/fr':'/');
}
const fwdB=page=>page.locator('.bh-batch-actions:visible [data-bh-forward]:visible');
async function bakeTime(page,fr,bake){
 const t=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
 for(let i=0;i<4;i++){await page.waitForTimeout(300);await t.fill(bake);await t.blur();await page.waitForTimeout(300);if((await t.inputValue())===bake)break;}
}
async function keep(page){
 const sheet=page.locator('[data-decision-sheet]');await page.waitForTimeout(1200);
 if(await sheet.locator('[data-simple-keep-all], [data-simple-keep]').count())await sheet.locator('[data-simple-keep-all], [data-simple-keep]').first().tap();
 await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:90000}).toBe(true);
}
async function toSection(page,re){
 await page.locator('.bh-bake-navigator-trigger').first().tap();
 await page.getByRole('dialog').getByRole('button',{name:re}).first().tap();
}
async function reopenAt(page,at,fr){
 const path=new URL(page.url()).pathname;
 await page.goto('about:blank');await page.clock.setSystemTime(new Date(at));await page.goto(path);
 const resume=page.locator(HOME_RESUME).first();
 await expect(resume.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:15000});
 if(await resume.isVisible().catch(()=>false)){await answerMixFromHome(page);await resume.tap();await answerMixInGuide(page);}
 await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:15000});
 // Batch B (WebKit CI): give the guide's step a moment to show before going on through the bar; the instant check let
 // the phone's speed decide whether a second entry (the bar's sheet, the due page) followed Home's card.
 await page.locator('section[data-direct-step]:visible').first().waitFor({state:'visible',timeout:4000}).catch(()=>{});
 if(!(await page.locator('section[data-direct-step]:visible').count()))await toSection(page,fr?/^Préparation/:/^Preparation/);
 await page.waitForTimeout(600);
}
// Round 60 (a): within the hour of a step the button reads "Go to: …" / « Aller à : … » (was "Next step").
// Round 76 (A): the footer is one line; where the lead does not fit (FR) it reads the step and time and its name gives the whole label in brackets.
// Round 78: the due fold is named by the step's green line (the bar's brown button only moves between steps).
const nextBtn=page=>page.locator('.bh-direct-bar [data-step-next]');
const bar=page=>page.locator('.bh-bake-navigator-trigger').first();
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);}
const at=(s,ms)=>new Date(new Date(s).getTime()+ms);

// Round 114: the bar's forward button names the step it opens, with its time under it (it read "Next step ›"); the green line that said the same is gone.
for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 52 (${lang})`,()=>{
  test.use({timezoneId:'Europe/London',locale:fr?'fr-FR':'en-GB'});

  test('1, 2: a direct pizza: the button and bar name the due step, each fold at its time and tickable; an early take-out moves the dough out',async({page})=>{
   test.setTimeout(300000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,Date.parse('2026-12-09T20:00Z'),lang,{version:1,weekdayAsked:true,blockers:{sleep:{enabled:true,from:'23:00',to:'07:00'},work:{enabled:true,from:'09:00',to:'18:00'}}},{ovenPizza:'home_oven',mixer:'hand',kitchenTemp:19});
   await page.getByRole('button',{name:'Pizza',exact:true}).tap();
   await page.getByRole('button',{name:L('Classic Neapolitan','Napolitaine classique'),exact:true}).tap();
   await page.getByRole('button',{name:L(/^Quantity →$/,/^Quantité →$/)}).tap();
   await fwdB(page).first().tap();await fwdB(page).tap();
   await bakeTime(page,fr,'2026-12-12T18:30');
   await page.getByRole('button',{name:L('Generate my recipe','Générer ma recette'),exact:true}).tap();
   await keep(page);
   // 4: no question about a busy time the baker did not switch on.
   await expect(page.locator('[data-weekday-line]')).toHaveCount(0);
   const s=await stored(page);
   const mix=s.startTime;
   // Round 61 (5): before the mix (30 min) its card is open here, not yet due: the button is the way on (no "Go to" the
   // open card); at the mix, the card's own "Step done: Start Dough".
   // Round 65 (T1): the button still names it ("Go to: Start Dough", the tap scrolls to the open card).
   await reopenAt(page,mix-30*60000,fr);
   // Round 70 (A): 30 min before the first step Preparation is a preview: the button pages through the steps.
   await expect(page.locator('.bh-direct-bar [data-step-next]')).toHaveAccessibleName(L(/^Next step: \S/,/^Étape suivante\u00a0: \S/));
   await expect(page.locator('[data-direct-oven]:visible')).toHaveCount(0);
   await reopenAt(page,mix+5*60000,fr);
   await expect(page.locator('[data-direct-title]:visible')).toHaveText(L('Start Dough','Pétrir la pâte'));
   await expect(page.locator('[data-step-done]:visible')).toBeVisible();
   await expect(page.locator('[data-strip-start]')).toHaveText(L(/^Mix /,/^Pétrir /));
   // Each fold at its time: the bar and the button name it; ticking it moves both on.
   const folds=await page.evaluate(()=>[...document.querySelectorAll('[data-fold-tick]')].map(e=>e.getAttribute('data-fold-tick')));
   void folds;
   const fold1=s.startTime+75*60000; // the plan's fold 1 (7:15pm for a 6:00pm mix)
   await reopenAt(page,fold1+60000,fr);
   // Round 78 (owner, review-2 p. 3): the bar names the fold at hand; the green line names what follows it.
   await expect(nextBtn(page)).toContainText(L('Fold 2','Rabat 2'));
   await expect(bar(page)).toContainText(L(/Now: Fold 1/,/Maintenant\s: Rabat 1/));
   await expect(bar(page)).not.toContainText(L(/in 0 min|0 min until/,/dans 0 min/));
   const tick1=page.locator('[data-fold-tick="fold-1"]');
   await expect(tick1).toBeVisible();
   await tick1.locator('input').tap();
   await expect(tick1).toHaveAttribute('data-fold-done','true');
   // Round 76: at 320 px the label may drop its lead (« Rabat 2 · 19h45 ↓ »); the full wording stays in the name.
   await expect(nextBtn(page)).toContainText(L('Fold 2','Rabat 2'));
   // Fold 2, five minutes late: Now, never skipped.
   await reopenAt(page,fold1+35*60000,fr);
   await expect(bar(page)).toContainText(L(/Now: Fold 2/,/Maintenant\s: Rabat 2/));
   await expect(nextBtn(page)).not.toContainText(L('Fold','Rabat'));
   // Round 82: each fold is a page of its own: fold 2's page is on screen, fold 1's tick is kept with the bake.
   await expect(page.locator('[data-fold-tick="fold-2"]')).toBeVisible();
   await expect(page.locator('[data-fold-tick="fold-1"]')).toHaveCount(0);
   expect(await page.evaluate(()=>Object.entries(localStorage).find(([k])=>k.endsWith(':folds'))?.[1]??'')).toContain('fold-1');
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r52-fold-${lang}.png`)});
   // 2: the take-out ticked an hour early: the dough is out of the fridge, and one line says when to check.
   const takeOut=Date.parse('2026-12-12T16:00Z'); // round 59: the balls' time out at 19 °C (was 13:30, 5 h before the bake)
   await reopenAt(page,takeOut-60*60000,fr);
   const step=page.locator('section[data-direct-step]:visible');
   // Round 78: the take-out is the page, else it is opened from "All steps".
   if(!/out of the fridge|Sortir/i.test(await step.getAttribute('data-guide-title')??'')){await page.locator('section[data-direct-step]:visible [data-all-steps]').tap();await page.getByRole('dialog').locator('[data-sheet-row]').filter({hasText:L(/out of the fridge/i,/Sortir/)}).first().tap();}
   await page.locator('[data-step-done]:visible input').tap();
   if(await step.locator('[data-early-tick-yes]').count())await step.locator('[data-early-tick-yes]').tap();
   await expect(step).toHaveAttribute('data-guide-done','true');
   await expect(step.locator('[data-out-early]')).toHaveText(L(/^Out 1 h early: start checking from 4:30pm\.$/,/^Sortie 1 h plus tôt : vérifiez dès 16h30\.$/));
   await expect(bar(page)).toContainText(L(/Out of the fridge/,/Hors du frigo/));
   expect(errors).toEqual([]);
  });
 });
}

// A biga (Nantes, Paris) and a levain (Singapore): the testers' own saved bakes, opened at their due steps.
const fixture=name=>require('./fixtures/'+name);
async function openFixture(page,name,at,lang){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(store=>{if(location.protocol==='about:'||localStorage.getItem('bh_session_v1'))return;for(const [k,v] of Object.entries(store))localStorage.setItem(k,v);},fixture(name));
 await page.goto(lang==='fr'?'/fr':'/');
}
for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 52 fixtures (${lang})`,()=>{
  test.describe('biga',()=>{
   test.use({timezoneId:'Europe/Paris',locale:fr?'fr-FR':'en-GB'});
   test('1: a biga: the due step is named even with its card open, and each fold at its time',async({page})=>{
    test.setTimeout(200000);
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await openFixture(page,'r52-nantes-biga.json',Date.parse('2026-12-08T17:30:00+01:00'),lang);
    // Round 61 (5): within the hour, the step's card open and not yet due: the button is the way on (no "Go to" the open card).
    await reopenAt(page,Date.parse('2026-12-08T17:30:00+01:00'),fr);
    // Round 65 (T1): a Preparation step ahead is named by the button, never the section's way on.
    await expect(page.locator('.bh-direct-bar [data-step-next]')).toHaveCount(1);
    await expect(page.locator('[data-direct-oven]:visible')).toHaveCount(0);
    await reopenAt(page,Date.parse('2026-12-10T17:10:00+01:00'),fr);
    // Round 65 (T1): a Preparation step ahead is named by the button, never the section's way on.
    await expect(page.locator('.bh-direct-bar [data-step-next]')).toHaveCount(1);
    await expect(page.locator('[data-direct-oven]:visible')).toHaveCount(0);
    // Fold 1 a few minutes late, then fold 2: each Now in turn, never skipped.
    // Round 78 (owner, review-2 p. 3): the bar names the fold at hand; the green line names what follows it.
    await reopenAt(page,Date.parse('2026-12-10T19:20:00+01:00'),fr);
    await expect(bar(page)).toContainText(L(/Now: Fold 1/,/Maintenant\s: Rabat 1/));
    await expect(nextBtn(page)).toContainText(L('Fold 2','Rabat 2'));
    await reopenAt(page,Date.parse('2026-12-10T19:50:00+01:00'),fr);
    // Round 82: each fold is its own page. Back within half an hour the page read is kept (round 26 B1.1: nothing
    // switches under the baker); the way back reaches fold 2, the due page, whose green line names what follows it.
    const backToDue=page.locator('[data-direct-back-to-due]:visible');
    if(!/Fold 2|Rabat 2/.test(await page.locator('[data-direct-title]:visible').textContent()??''))await expect(backToDue).toContainText(L('Back to Fold 2 · 7:45pm','Revenir\u00a0: Rabat 2 · 19h45')); // round 102: the way back reads the step, then its time (it read "Back to · 7:45pm · Fold 2")
    if(await backToDue.count())await backToDue.tap();
    await expect(page.locator('[data-direct-title]:visible')).toHaveText(L('Fold 2','Rabat 2'));
    await expect(nextBtn(page)).not.toContainText(L('Fold 2','Rabat 2'));
    await expect(bar(page)).toContainText(L(/Now: Fold 2/,/Maintenant\s: Rabat 2/));
    await noOverflow(page);
    expect(errors).toEqual([]);
   });
  });
  test.describe('levain',()=>{
   test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB'});
   test('1: a levain: the strip starts at the mix (Now outside it before), a fold five minutes late is "now"',async({page})=>{
    test.setTimeout(200000);
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await openFixture(page,'r52-singapore-levain.json',Date.parse('2026-12-11T14:20:00+08:00'),lang);
    await reopenAt(page,Date.parse('2026-12-11T14:20:00+08:00'),fr);
    await expect(page.locator('[data-strip-start]')).toHaveText(L(/^Mix /,/^Pétrir /));
    await expect(page.locator('[data-strip-now-before]')).toHaveCount(1);
    await reopenAt(page,Date.parse('2026-12-11T20:05:00+08:00'),fr);
    // Round 82: the fold five minutes late is its own page, Now; its green line names what follows it (fold 2).
    await expect(page.locator('[data-direct-title]:visible')).toHaveText(L('Fold 1','Rabat 1'));
    await expect(page.locator('section[data-direct-step]:visible [data-prep-status]')).toHaveText(L('Now','Maintenant'));
    await expect(nextBtn(page)).toContainText(L('Fold 2','Rabat 2'));
    await expect(bar(page)).not.toContainText(L(/in 0 min|0 min until/,/dans 0 min/));
    await noOverflow(page);
    expect(errors).toEqual([]);
   });
  });
 });
}
