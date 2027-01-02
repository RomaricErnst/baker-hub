// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {HOME_RESUME}=require('./home-entry.cjs');
const {answerMixOnStep}=require('./answer-mix.cjs'); // round 111
const fs=require('node:fs'),path=require('node:path');

// 24 Dec 2026, batch B (CLAUDE.md, rounds 103 and 104).
// 103: an accepted plan stays put. A Custom direct dough with an entered yeast amount shows the same plan when the
// app is reopened later (it was re-derived from the clock: other folds, shaping and fridge times for one recipe).
// 104: late and missed steps get one calm answer, in place. "Not yet" shows one card where the question was (one
// sentence, one button: "Start now · dinner unchanged", or the new bake time), never the bake-time page; "Start now"
// records a start, not a finished mix; moving the bake after the mix keeps the steps already done and says what
// changes; a forgotten fold gets one line; Home asks "Did you mix the dough?" until the next action is due.
// EN/FR, 320 and 390.
// Round 114: the step's one "Step done" is in the bottom bar (or at the step's end while it is ahead), so it is looked for on the page.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const fixture=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
const contemporary=fixture('r72-contemporary-poolish.json');
const MIX=SGT('2026-12-21T07:00'),BAKE=SGT('2026-12-22T19:30'),POOLISH=MIX-9.5*3600000;
const reviewer=(more={})=>({...JSON.parse(contemporary.bh_session_v1),startTime:MIX,acceptedStartTime:MIX,acceptedPreparationAt:POOLISH,eatTime:BAKE,acceptedEatTime:BAKE,...more});
const direct=(more={})=>reviewer({prefermentType:'none',prefOffsetH:0,acceptedPreparationAt:MIX,...more});
const entryFor=(id,s,createdAt)=>({v:1,id,createdAt,updatedAt:createdAt,bakeType:s.bakeType,styleKey:s.styleKey,bakeName:s.bakeName??'',numItems:s.numItems,itemWeight:s.itemWeight,kitchenTemp:s.kitchenTemp,eatTime:s.eatTime,session:s,rating:null,note:'',photoIds:[],accountEventId:null});
const journal=(s,more={})=>({bh_session_v1:JSON.stringify(s),bh_profile_v1:contemporary.bh_profile_v1,bh_journal_v1:JSON.stringify([entryFor('bB-bake',s,SGT('2026-12-19T10:00'))]),bh_journal_current_v1:'bB-bake',...more});
async function install(page,store,at){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 // The 103 control: a session read back without its saved plan shape.
 await page.addInitScript(()=>{if(location.protocol==='about:'||!sessionStorage.getItem('bB-strip'))return;sessionStorage.removeItem('bB-strip');try{const v=JSON.parse(localStorage.getItem('bh_session_v1')||'null');if(v){delete v.acceptedEntry;localStorage.setItem('bh_session_v1',JSON.stringify(v));}}catch{}});
 await page.addInitScript(([st])=>{if(location.protocol==='about:'||sessionStorage.getItem('bB-seeded'))return;sessionStorage.setItem('bB-seeded','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},[store]);
}
const home=(page,lang)=>page.goto(lang==='fr'?'/fr':'/');
async function resume(page){
 const res=page.locator(HOME_RESUME).first();
 await expect(res.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:20000});
 if(await res.isVisible().catch(()=>false))await res.tap();
 await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:20000});
}
async function toSection(page,re){await page.locator('.bh-bake-navigator-trigger').first().tap();await page.getByRole('dialog').getByRole('button',{name:re}).first().tap();await page.waitForTimeout(600);}
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);}
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const SHOTS=process.env.BB_SHOTS;
const shot=async(page,name,full=false)=>{if(SHOTS)await page.screenshot({path:path.join(SHOTS,`${name}-${page.viewportSize().width}.png`),fullPage:full});};
// Round 114: a step's line starts with the bake's name; its main button has the page's width.
for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 const rescue=page=>page.locator('[data-rescue]').filter({visible:true});
 const bakeTimePage=page=>page.getByText(L(/When will the first pizza go into the oven\?/,/Quand enfourner la première pizza/)).filter({visible:true});

 test(`${lang}: 104 "Not yet" on a late Start Dough is one card in place; Start now records a start, not a finish`,async({page})=>{
  // A Simple Neapolitan: Start Dough Thu 17 Dec 8:00pm, bake Fri 18 Dec 7:30pm; reopened at 8:40pm, nothing recorded.
  await install(page,fixture('r73-neapolitan.json'),SGT('2026-12-17T20:40'));
  await home(page,lang);await resume(page);
  const late=page.locator('[data-late-question]').filter({visible:true});
  // The saved fixture predates the guide's own snapshot of the mix: the card opens the next action; one step back.
  await expect(page.locator('section[data-direct-step]:visible [data-direct-title]').first()).toBeVisible({timeout:20000});
  if(!await late.count())await page.getByRole('button',{name:L(/Previous step/,/Étape précédente|Précédente/)}).filter({visible:true}).last().tap();
  await expect(late).toContainText(L('Have you mixed the dough?','Avez-vous pétri la pâte'),{timeout:20000}); // round 146: past the mix's planned end
  const before=await stored(page);
  await shot(page,`104-question-${lang}`);
  await late.locator('[data-late-not-yet]').tap();
  // One card where the question was: one sentence, one button, a way back. No bake-time page, no other method.
  await expect(rescue(page)).toHaveCount(1,{timeout:20000});
  await expect(rescue(page)).toHaveAttribute('data-rescue','same');
  await expect(bakeTimePage(page)).toHaveCount(0);
  await expect(page.locator('[data-replan-method]').filter({visible:true})).toHaveCount(0);
  await expect(rescue(page).locator('p')).toHaveCount(1);
  await expect(late).toHaveCount(0);
  await expect(rescue(page).locator('[data-rescue-line]')).toContainText(L(/^Start the dough now.*: the bake stays on Fri 18 Dec · 7:30pm\. Shaping moves to Fri 18 Dec · 7:00am\.$/,/^Pétrissez maintenant.* : la cuisson reste le ven\. 18 déc\. · 19h30\. Façonnage ven\. 18 déc\. · 7h00\.$/)); // round 117 (F6): the night steps (round 151: only those after the baker’s bedtime), before the tap
  const start=rescue(page).locator('[data-rescue-start]');
  await expect(start).toHaveText(L('Start now · dinner unchanged','Commencer · dîner inchangé'));
  const box=await start.boundingBox(),room=await rescue(page).evaluate(el=>el.getBoundingClientRect().width);
  expect(box.height).toBeGreaterThanOrEqual(44);expect(box.width).toBeLessThanOrEqual(room);expect(await start.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  expect(await start.evaluate(el=>getComputedStyle(el).backgroundColor)).toBe('rgb(107, 68, 35)'); // round 114: starting now is the thing to do now; no "Step done" beside it
  await expect(page.locator('[data-step-done]:visible')).toHaveCount(0);
  await expect(rescue(page)).toBeInViewport();
  await noOverflow(page);
  await shot(page,`104-rescue-${lang}`);
  // Nothing recorded yet.
  const mid=await stored(page);expect(mid.execution).toBeFalsy();expect(mid.startTime).toBe(before.startTime);expect(mid.eatTime).toBe(before.eatTime);
  await start.tap();
  await expect(rescue(page)).toHaveCount(0,{timeout:20000});
  // A start: the mix step is open, "Started", not done; the bake time is the same.
  const status=page.locator('section[data-direct-step]:visible [data-prep-status]').first();
  await expect(status).toHaveText(L('Started','Commencé'),{timeout:20000});
  await expect(page.locator('section[data-direct-step]:visible [data-direct-title]').first()).toContainText(L('Start Dough','Pétrir la pâte'));
  await expect(page.locator('section[data-direct-step]:visible').getByText(L(/^Done ·/,/^Terminé ·/))).toHaveCount(0);
  const done=page.locator('[data-step-done]:visible input').first();
  await expect(done).not.toBeChecked();
  const st=await stored(page);
  expect(st.execution.started).toBe(true);expect(st.execution.method).toBe('none');
  expect(st.eatTime).toBe(before.eatTime);// Round 113: a mix starts on the quarter hour its step is shown on, so its length adds up.
  expect(st.startTime).toBe(SGT('2026-12-17T20:45'));
  await shot(page,`104-started-${lang}`);
  // The tick finishes it.
  await done.tap();
  await expect.poll(async()=>(await stored(page)).execution?.started).toBeFalsy();
  expect((await stored(page)).execution.actualAt).toBe(st.execution.actualAt);
 });

 test(`${lang}: 104 "Not yet" on a missed poolish: one card, the poolish now, the bake unchanged; Back keeps the plan`,async({page})=>{
  await install(page,journal(reviewer()),SGT('2026-12-21T01:00'));
  await home(page,lang);await resume(page);
  const late=page.locator('[data-late-question]').filter({visible:true});
  await expect(late).toBeVisible({timeout:20000});
  const before=await stored(page);
  await late.locator('[data-late-not-yet]').tap();
  await expect(rescue(page)).toHaveCount(1,{timeout:20000});
  await expect(bakeTimePage(page)).toHaveCount(0);
  await expect(rescue(page).locator('[data-rescue-line]')).toContainText(L(/^Make the poolish now.*bake stays on Tue 22 Dec · 7:30pm\.$/,/^Préparez le poolish maintenant.*cuisson reste le mar\. 22 déc\. · 19h30\.$/));
  await noOverflow(page);
  await shot(page,`104-rescue-poolish-${lang}`);
  await rescue(page).locator('[data-rescue-back]').tap();
  await expect(rescue(page)).toHaveCount(0);
  await expect(late).toBeVisible();
  const kept=await stored(page);expect(kept.startTime).toBe(before.startTime);expect(kept.execution).toBeFalsy();
  await late.locator('[data-late-not-yet]').tap();
  await rescue(page).locator('[data-rescue-start]').tap();
  await expect(rescue(page)).toHaveCount(0,{timeout:20000});
  const st=await stored(page);
  // Round 110 (1.2): the poolish started from the card is a start too (its step opens, started and not done).
  expect(st.execution.method).toBe('poolish');expect(st.execution.started).toBe(true);expect(st.eatTime).toBe(BAKE);
 });
 test(`${lang}: 104 twenty minutes late on a 36 h 30 plan: "Not yet" keeps the bake (Start now · dinner unchanged)`,async({page})=>{
  // The direct dough of the round-92 reviewer: Start Dough Mon 7:00am, bake Tue 7:30pm, reopened Mon 7:20am. The plan
  // sits outside the style's readiness window (12–35 h), so the start-now check refused it at any minute and the card
  // read "No plan starts now for this bake." (before that, the same evening with more yeast). Twenty minutes late the
  // baker's yeast is in band on the plan from now and nothing new clashes: the bake holds.
  await install(page,journal(direct()),SGT('2026-12-21T07:20'));
  await home(page,lang);await resume(page);
  const late=page.locator('[data-late-question]').filter({visible:true});
  await expect(late).toBeVisible({timeout:20000});
  const before=await stored(page);
  await late.locator('[data-late-not-yet]').tap();
  await expect(rescue(page)).toHaveAttribute('data-rescue','same',{timeout:20000});
  await expect(bakeTimePage(page)).toHaveCount(0);
  await expect(rescue(page).locator('[data-rescue-line]')).toHaveText(L('Start the dough now: the bake stays on Tue 22 Dec · 7:30pm.','Pétrissez maintenant : la cuisson reste le mar. 22 déc. · 19h30.'));
  const start=rescue(page).locator('[data-rescue-start]');
  await expect(start).toHaveText(L('Start now · dinner unchanged','Commencer · dîner inchangé'));
  await noOverflow(page);
  await shot(page,`104-rescue-late-20min-${lang}`);
  await start.tap();
  await expect(rescue(page)).toHaveCount(0,{timeout:20000});
  const st=await stored(page);
  expect(st.execution.started).toBe(true);expect(st.eatTime).toBe(before.eatTime);expect(st.executionClash).toBeFalsy();
  expect(st.startTime).toBe(SGT('2026-12-21T07:15')); // round 113: the quarter hour of the tap
  await expect(page.locator('section[data-direct-step]:visible [data-prep-status]').first()).toHaveText(L('Started','Commencé'),{timeout:20000});
  await expect(page.locator('[data-plan-clash]').filter({visible:true})).toHaveCount(0);
 });

 test(`${lang}: 104 a day late, the bake cannot hold: "Not yet" gives the nearest later bake, never an earlier one`,async({page})=>{
  // The same dough reopened Tue 10:15am, 9 h 15 before its bake, nothing mixed: no dough of this style is ready that fast, so the card
  // moves the bake later and says so; nothing changes before its button. (Round 122: from 9:00am the bake holds.)
  await install(page,journal(direct()),SGT('2026-12-22T10:15'));
  await home(page,lang);await resume(page);
  await expect(page.locator('section[data-direct-step]:visible [data-direct-title]').first()).toBeVisible({timeout:20000});
  const late=page.locator('[data-late-question]').filter({visible:true});
  if(!await late.count()){
   await page.locator('section[data-direct-step]:visible [data-all-steps]').tap();
   await page.getByRole('dialog').locator('[data-sheet-row]').filter({hasText:L('Start Dough','Pétrir la pâte')}).first().tap();
  }
  await expect(late).toContainText(L('Have you mixed the dough?','Avez-vous pétri la pâte'),{timeout:20000});
  const before=await stored(page);
  await late.locator('[data-late-not-yet]').tap();
  await expect(rescue(page)).toHaveAttribute('data-rescue','moved',{timeout:20000});
  await expect(bakeTimePage(page)).toHaveCount(0);
  await expect(rescue(page).locator('[data-rescue-line]')).toHaveText(L(/^Start the dough now.*: the bake will be at \d+:\d\dpm \(was 7:30pm\)\.$/,/^Pétrissez maintenant.* : la cuisson sera à \d+h\d\d \(au lieu de 19h30\)\.$/));
  const start=rescue(page).locator('[data-rescue-start]');
  await expect(start).toHaveText(L(/^Start now · bake at \d+:\d\dpm$/,/^Commencer · cuisson à \d+h\d\d$/));
  const box=await start.boundingBox(),room=await rescue(page).evaluate(el=>el.getBoundingClientRect().width);
  expect(box.width).toBeLessThanOrEqual(room);expect(await start.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  await noOverflow(page);
  await shot(page,`104-rescue-moved-${lang}`);
  expect((await stored(page)).eatTime).toBe(before.eatTime);expect((await stored(page)).execution).toBeFalsy();
  await start.tap();
  await expect(rescue(page)).toHaveCount(0,{timeout:20000});
  const st=await stored(page);
  expect(st.execution.started).toBe(true);
  // Later than planned, the same evening (the first bake a start at 9:00am reaches), never earlier.
  expect(st.eatTime).toBeGreaterThan(before.eatTime);expect(st.eatTime).toBeLessThanOrEqual(SGT('2026-12-22T23:00'));
 });

 test(`${lang}: 104 a forgotten fold gets one line; Home asks about the mix until it is answered`,async({page})=>{
  const f=fixture('r73-neapolitan.json');
  // 9:02pm (8:50pm until round 118: the question waits for the mix's 45 minutes and 15 more): the rise has begun, nothing recorded. The guide saves its own plan, then Home is read.
  await install(page,f,SGT('2026-12-17T21:02'));
  await home(page,lang);await resume(page);
  await expect(page.locator('section[data-direct-step]:visible [data-direct-title]').first()).toBeVisible({timeout:20000});
  await page.waitForTimeout(800);
  await page.goto('about:blank');await page.goto(lang==='fr'?'/fr':'/');
  const card=page.locator('[data-home-primary]').first();
  await expect(card.locator('[data-home-step]')).toHaveText(L('Did you mix the dough?','Avez-vous pétri la pâte\u00a0?'),{timeout:20000});
  await shot(page,`104-home-ask-${lang}`);
  // Round 111 (owner decision, 24 Dec 2026; it read "the next action ends the question"): at 9:16pm the first fold is due
  // and Home STILL asks: a dough nobody mixed has no fold to do. The bar names the mix, never "Rising"; nothing is
  // recorded by the clock.
  await page.goto('about:blank');await page.clock.setSystemTime(new Date(SGT('2026-12-17T21:16')));await page.goto(lang==='fr'?'/fr':'/');
  // Round 126 (owner, 28 Dec 2026): the fold leads, the question a small line beside it.
  await expect(card.locator('[data-home-aside]')).toHaveText(L('Did you mix the dough?','Avez-vous pétri la pâte\u00a0?'),{timeout:20000});
  await expect(card).toContainText(L('Fold 1','Rabat 1'));
  expect((await stored(page)).execution).toBeFalsy();
  // She answers ("Done at 8:00pm (as planned)"): the clock leads again.
  await card.tap();
  await expect(page.locator('.bh-bake-navigator-trigger').first()).not.toContainText(L('Rising','En pousse'));
  await answerMixOnStep(page);
  // 9:35pm, fold 1 not done, the rise under way: one line on its page.
  await page.goto('about:blank');await page.clock.setSystemTime(new Date(SGT('2026-12-17T21:35')));await page.goto(lang==='fr'?'/fr':'/');
  await expect(card).toContainText(L('Fold 1','Rabat 1'),{timeout:20000});
  await card.tap();
  const lateFold=page.locator('[data-fold-late]').filter({visible:true});
  await expect(lateFold).toHaveText(L('Skip it, or do it now.','Sautez-le, ou faites-le maintenant.'),{timeout:20000});
  await expect(lateFold).toHaveCount(1);
  await noOverflow(page);
  await shot(page,`104-fold-late-${lang}`);
  await page.locator('[data-fold-tick] input').filter({visible:true}).first().tap();
  await expect(lateFold).toHaveCount(0);
 });

 test(`${lang}: 104 moving the bake after the mix keeps the steps done and says what changes`,async({page})=>{
  const f=fixture('r73-neapolitan.json');
  // Mixed on plan (Thu 8:00pm), balls out of the fridge Fri 5:15pm and ticked; then the bake moves 7:30pm → 8:15pm.
  await install(page,f,SGT('2026-12-17T20:00'));
  await home(page,lang);await resume(page);
  const step=page.locator('section[data-direct-step]:visible');
  await expect(step.locator('[data-direct-title]').first()).toContainText(L('Start Dough','Pétrir la pâte'),{timeout:20000});
  await page.locator('[data-step-done]:visible input').first().tap();
  await expect.poll(async()=>!!(await stored(page)).execution).toBe(true);
  await page.waitForTimeout(1500);
  await page.goto('about:blank');await page.clock.setSystemTime(new Date(SGT('2026-12-18T17:16')));await page.goto(lang==='fr'?'/fr':'/');
  await page.locator('[data-home-primary]').first().tap();
  await expect(step.locator('[data-direct-title]').first()).toContainText(L(/out of the fridge/,/Sortir/),{timeout:20000});
  await page.locator('[data-step-done]:visible input').first().tap();
  await expect(page.locator('[data-step-done]:visible input').first()).toBeChecked();
  const outAt=await step.locator('[data-direct-when]').first().innerText();
  await page.waitForTimeout(800);
  const before=await stored(page);
  await step.locator('[data-all-steps]').tap();
  await page.getByRole('dialog').getByRole('button',{name:L(/Adjust timing/,/Ajuster/)}).first().tap();
  const editor=page.locator('[data-remaining-timing]').filter({visible:true});
  await expect(editor).toBeVisible({timeout:20000});
  const line=editor.locator('[data-remaining-line]');
  await expect(line).toHaveAttribute('data-remaining-line','plain');
  await shot(page,`104-move-before-${lang}`);
  await editor.locator('input[type="datetime-local"]').fill('2026-12-18T20:15');
  await expect(line).toHaveAttribute('data-remaining-line','change');
  await expect(line).toHaveText(L('Bake at 8:15pm: 45 min more out of the fridge, good to stretch until 8:30pm, last pizza around 9:15pm; put the last ones back in the fridge meanwhile.','Cuisson à 20h15 : 45 min de plus hors du frigo, bons à étaler jusqu’à 20h30, dernière pizza vers 21h15 ; remettez les derniers au frigo en attendant.')); // round 117 (F3): the balls' limit, read at the last pizza
  await noOverflow(page);
  await shot(page,`104-move-line-${lang}`);
  await editor.locator('[data-remaining-apply]').tap();
  await expect.poll(async()=>(await stored(page)).eatTime).toBe(SGT('2026-12-18T20:15'));
  const st=await stored(page);
  expect(st.startTime).toBe(before.startTime);expect(st.remaining.shape).toBe(180); // round 113: kept with the moved plan, so moving back gives the first one
  // The ticked take-out kept its time and its tick; the fridge is as long as it was.
  await page.keyboard.press('Escape').catch(()=>{});
  await page.goto('about:blank');await page.goto(lang==='fr'?'/fr':'/');
  // Round 113 (R2): every ball came out at the ticked take-out, so the moved bake adds no "rest of the balls" (it did, for
  // balls already on the counter): Home names the preheat.
  await expect(page.locator('[data-home-primary]').first()).toContainText(L(/Preheat/,/Préchauffer/),{timeout:20000});
  await page.locator('[data-home-primary]').first().tap();
  // Round 113 (R2 with A4): no rest of the balls here; the take-out is a row of All steps.
  await expect(step.locator('[data-direct-title]').first()).toContainText(L(/Preheat/,/Préchauffer/),{timeout:20000});
  // Round 156 (Giulia): what to do with the last balls is said on the bake's page too, with four pizzas as with a party.
  await step.locator('[data-all-steps]').tap();
  await page.locator('[data-all-steps-sheet] [data-sheet-row]').last().tap();
  await expect(page.locator('[data-balls-hold]:visible')).toHaveText(L('Put the last balls back in the fridge until their turn.','Remettez les derniers pâtons au frigo en attendant leur tour.'),{timeout:20000});
  await step.locator('[data-all-steps]').tap();
  await page.locator('[data-all-steps-sheet] [data-sheet-row]').filter({hasText:L(/dough out of the fridge/,/Sortir les pâtons/)}).first().tap();
  await expect(step.locator('[data-direct-title]').first()).toContainText(L(/out of the fridge/,/Sortir/),{timeout:20000});
  // The same time; its length is now the truth (3 h out of the fridge, it read 2 h 15).
  expect(outAt).toMatch(L(/Fri 5:15pm · 2 h 15/,/ven\. 17h15 · 2 h 15/));
  expect(await step.locator('[data-direct-when]').first().innerText()).toMatch(L(/Fri 5:15pm · 3 h/,/ven\. 17h15 · 3 h/));
  await expect(page.locator('[data-step-done]:visible input').first()).toBeChecked();
  await shot(page,`104-move-after-${lang}`);
  // Round 113: nor does "All steps" (the staggered take-out's own row: round111.test.cjs, and round 110's Home row).
  await page.keyboard.press('Escape');
  await expect(page.locator('.bh-journey-scrim')).toHaveCount(0,{timeout:20000});
  await step.locator('[data-all-steps]').tap();
  await expect(page.locator('[data-all-steps-sheet] [data-sheet-row]').first()).toBeVisible({timeout:20000});
  await expect(page.locator('[data-all-steps-sheet] [data-sheet-row]').filter({hasText:L(/rest of the balls/,/reste des pâtons/)})).toHaveCount(0);
  await noOverflow(page);
  await shot(page,`111-all-steps-rest-${lang}`);
 });
 test(`${lang}: 103 an accepted plan with an entered yeast amount stays put when the app is reopened later`,async({page})=>{
  // Custom Neapolitan, 6 × 260 g, 22 °C, spiral, 0.15 % instant typed; bake Sat 16 Jan 7:00pm, Start Dough Fri 4:45pm.
  const KNEAD=SGT('2027-01-15T16:45'),EAT=SGT('2027-01-16T19:00');
  const s=direct({styleKey:'neapolitan',kitchenTemp:22,mixerType:'spiral',numItems:6,itemWeight:260,yeastPctOverride:0.15,startTime:KNEAD,acceptedStartTime:KNEAD,acceptedPreparationAt:KNEAD,eatTime:EAT,acceptedEatTime:EAT,blocks:[]});
  await install(page,journal(s),SGT('2027-01-13T21:00'));
  const plan=()=>page.evaluate(()=>{const raw=localStorage.getItem('bh_guide_done_v2:'+JSON.stringify({bake:'bB-bake'})+':plan');return raw?JSON.parse(raw).steps.map(x=>[x.title,x.at]):null;});
  const open=async at=>{await page.goto('about:blank');if(at)await page.clock.setSystemTime(new Date(at));await home(page,lang);await resume(page);
   await expect(page.locator('section[data-direct-step]:visible [data-direct-title]').first()).toBeVisible({timeout:20000});await page.waitForTimeout(1500);};
  await open(0);
  await expect.poll(async()=>(await stored(page)).acceptedEntry?.mix,{timeout:20000}).toBe(KNEAD);
  const accepted=await plan(),saved=(await stored(page)).acceptedEntry;
  expect(accepted.length).toBeGreaterThan(3);
  await page.locator('section[data-direct-step]:visible [data-all-steps]').tap();
  await shot(page,`103-plan-created-${lang}`,true);
  // Reopened Fri morning, Fri after the knead's time, Sat morning: the same steps at the same times, nothing said.
  for(const at of ['2027-01-15T07:01','2027-01-15T17:10','2027-01-16T10:00']){
   await open(SGT(at));
   expect(await plan(),at).toEqual(accepted);
   expect((await stored(page)).acceptedEntry,at).toEqual(saved);
   await expect(page.locator('[data-plan-moved]').filter({visible:true})).toHaveCount(0);
  }
  await page.locator('section[data-direct-step]:visible [data-all-steps]').tap();
  await shot(page,`103-plan-reopened-${lang}`,true);
  // Control: the same reload without the saved shape derives another plan from the clock (what happened before).
  await page.evaluate(()=>sessionStorage.setItem('bB-strip','1'));
  await open(SGT('2027-01-16T10:00'));
  expect(await plan()).not.toEqual(accepted);
 });
}
