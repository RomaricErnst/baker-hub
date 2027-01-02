// Round 26 (owner B1.2): a prompt more than 15 minutes late offers "Done at … (as planned)" and "Done just now".
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {openPreparation}=require('./direct-bar.cjs'); // round 114
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →
test.use({timezoneId:'UTC'});
const NOW=Date.parse('2026-11-04T22:00Z'),H=3600000;
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')));
async function seed(page,{locale='en',method='biga',lead=36,bread=false,mode='custom',extra={},expectStatus=true}={}){
 await page.clock.setFixedTime(NOW);
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 const data={version:1,savedAt:NOW-48*H,tab:mode,bakeType:bread?'bread':'pizza',bakeName:'Friday bake',styleKey:bread?'baguette':'neapolitan',numItems:4,itemWeight:260,ovenType:bread?'standard_bread':'pizza_oven',mixerType:'hand',yeastType:'instant',kitchenTemp:22,humidity:'medium',fridgeTemp:5,flourBlend:{flour1:'bread',flour2:null,ratio1:100},prefermentType:method,prefermentFlourPct:20,prefOffsetH:method==='biga'?48:method==='poolish'?18:0,prefGoesInFridge:true,flourInFridge:false,startTime:method==='none'?NOW-H:NOW+10*H,eatTime:NOW+lead*H,blocks:[],recipeGenerated:true,modeChosen:true,qtyChosen:true,flourChosen:true,prefermentChosen:true,activeStep:99,advancedStep:99,highestStep:99,advancedHighestStep:99,setupOverview:false,activeTab:'plan',...extra};
 await page.addInitScript(data=>{if(sessionStorage.getItem('execution-seeded'))return;sessionStorage.setItem('execution-seeded','1');localStorage.setItem('bh_session_v1',JSON.stringify(data));sessionStorage.setItem('bh_locale_resume',JSON.stringify({activeStep:99,advancedStep:99,setupOverview:false,activeTab:'plan',reviewMode:true}));},data);
 await page.goto(locale==='fr'?'/fr':'/');
 // Round 114: the Recipe's "Bake preparation" card is gone; the step itself asks, in Preparation (the feed's card stays).
 if(expectStatus&&extra.yeastType==='sourdough')await expect(page.getByRole('region',{name:locale==='fr'?'Rafraîchi du levain':'Starter feeding'})).toBeVisible();
 else if(expectStatus){await openPreparation(page,locale==='fr');await expect(page.locator('[data-late-question]:visible')).toBeVisible();}
 return data;
}
// Round 104 (batch B): "Not yet" (it read "Not yet · Update plan") no longer opens the bake-time page with an updated-plan
// card offering other methods: it shows one card in place (one sentence, one button, Back). Back keeps everything; the
// button records the start with the baker's own method. The assertions on a method switch went with that card.
for(const locale of ['en','fr'])for(const bread of [false,true])test(`${locale} ${bread?'bread':'pizza'}: missed start, Not yet is one card in place; Back keeps the plan; Start now records the start and survives a reload`,async({page})=>{
 const fr=locale==='fr',original=await seed(page,{locale,bread});
 const status=page.locator('section[data-direct-step]:visible');
 await expect(status.getByRole('button',{name:fr?/^Fait (à|le) .* \(comme prévu\)$/:/^Done at .* \(as planned\)$/})).toBeVisible();
 await expect.poll(async()=>(await stored(page)).execution).toBeUndefined();
 const notYet=status.getByRole('button',{name:fr?'Pas encore':'Not yet',exact:true});
 await notYet.tap();
 const card=page.locator('[data-rescue]').filter({visible:true});
 await expect(card).toHaveCount(1);
 await expect(page.locator('[data-late-question]:visible')).toHaveCount(0);
 await expect(page.locator('[data-replan-method]').filter({visible:true})).toHaveCount(0);
 await expect(card.locator('p')).toHaveCount(1);
 await expect.poll(async()=>(await stored(page)).prefermentType).toBe(original.prefermentType);
 await card.getByRole('button',{name:fr?'Retour':'Back',exact:true}).tap();
 await expect(page.locator('[data-late-question]:visible')).toBeVisible();
 expect((await stored(page)).execution).toBeUndefined();
 expect((await stored(page)).eatTime).toBe(original.eatTime);
 await notYet.tap();
 const kind=await card.getAttribute('data-rescue');
 expect(['same','moved']).toContain(kind);
 await card.locator('[data-rescue-start]').tap();
 await expect.poll(async()=>(await stored(page)).execution?.method).toBe(original.prefermentType);
 const after=await stored(page);
 expect(after.prefermentType).toBe(original.prefermentType);
 expect(Math.abs(after.execution.actualAt-NOW)).toBeLessThan(120000);
 if(kind==='same')expect(after.eatTime).toBe(original.eatTime);else expect(after.eatTime).toBeGreaterThan(original.eatTime);
 await page.reload();
 const resume=page.locator(HOME_RESUME).first();if(await resume.isVisible())await resume.tap();
 await expect.poll(async()=>(await stored(page)).execution?.actualAt).toBe(after.execution.actualAt);
 expect((await stored(page)).eatTime).toBe(after.eatTime);
});
test('made record persists actual time, recipe and dose; correction preserves ingredients',async({page})=>{
 const original=await seed(page,{method:'poolish'});
 const status=page.locator('section[data-direct-step]:visible');
 await status.getByRole('button',{name:/^Done at .* \(as planned\)$/}).tap();
 await expect.poll(async()=>!!(await stored(page)).execution).toBe(true);
 const first=(await stored(page)).execution;
 expect(first.actualAt).toBe(original.startTime-original.prefOffsetH*H);
 // A tap states no time (18 Nov 2026 retention round 4): "Made", and "Different time?" to give one.
 await expect(page.locator('[data-done-place="undo"]:visible')).toContainText('Done');
 await status.getByRole('button',{name:'Different time?',exact:true}).tap();
 await status.getByLabel('Actual time',{exact:true}).fill('2026-11-04T13:30');
 await status.getByRole('button',{name:'Set time',exact:true}).tap();
 await expect.poll(async()=>(await stored(page)).execution.actualAt).toBe(Date.parse('2026-11-04T13:30Z'));
 expect((await stored(page)).execution.recipe).toEqual(first.recipe);
 await expect(status.getByText('Have you made the poolish?',{exact:true})).toHaveCount(0);
 await page.locator('.bh-direct-bar [data-step-prev]').tap(); // round 114: the record is on its own step, now behind
 await page.locator('[data-done-place="undo"]:visible').tap(); // "Done · Undo" above the bar
 await expect.poll(async()=>(await stored(page)).execution).toBeUndefined();
});

// Round 104: with a short lead "Not yet" no longer offers direct dough in place of the biga (one answer, the baker's
// own method): the card gives the bake time a biga started now reaches, and nothing changes until its button.
test('short lead: Not yet keeps the biga and names the new bake time; nothing changes before the button',async({page})=>{
 const original=await seed(page,{lead:12});
 await page.getByRole('button',{name:'Not yet',exact:true}).tap();
 const card=page.locator('[data-rescue]').filter({visible:true});
 await expect(card).toHaveCount(1);
 await expect(page.locator('[data-replan-method]').filter({visible:true})).toHaveCount(0);
 const kind=await card.getAttribute('data-rescue');
 expect(['moved','none']).toContain(kind);
 const before=await stored(page);
 expect(before.prefermentType).toBe('biga');expect(before.eatTime).toBe(original.eatTime);expect(before.execution).toBeUndefined();
 if(kind==='moved'){
  await expect(card.locator('[data-rescue-start]')).toHaveText(/^Start now · bake /);
  await card.locator('[data-rescue-start]').tap();
  await expect.poll(async()=>(await stored(page)).execution?.method).toBe('biga');
  expect((await stored(page)).eatTime).toBeGreaterThan(original.eatTime);
 }else{
  // No plan from now: the card leads to the bake time, where the updated plan is offered as before.
  await card.locator('[data-rescue-start]').tap();
  await expect(page.getByRole('region',{name:'Updated plan'}).filter({visible:true}).or(page.getByText(/When will the first pizza go into the oven\?/)).first()).toBeVisible();
 }
});

for(const locale of ['en','fr'])test(`${locale}: mixing is one completed action; reload preserves it; an unanswered question stays until it is answered`,async({page})=>{
 const fr=locale==='fr',original=await seed(page,{locale,method:'none',extra:{startTime:NOW-30*60000}});
 const status=page.locator('section[data-direct-step]:visible');
 const question=fr?'Avez-vous commencé la pâte\u00a0?':'Have you started the dough?'; // round 121: 30 min in, the mix's own time still runs
 await expect(status.getByText(question,{exact:true})).toBeVisible();
 await status.locator('[data-late-planned]').tap();
 await expect.poll(async()=>(await stored(page)).execution?.actualAt).toBe(original.startTime);
 // Round 122: "Yes, started" is a start: the step is under way; its own tick finishes it.
 expect((await stored(page)).execution.started).toBe(true);
 await page.locator('.bh-step-done:visible').first().tap();
 await expect.poll(async()=>(await stored(page)).execution?.started??false).toBe(false);
 const mixed=(await stored(page)).execution;
 expect(mixed.method).toBe('none');
 await expect(status.getByText(question,{exact:true})).toHaveCount(0);
 await expect(page.getByRole('dialog')).toHaveCount(0);
 await page.reload();
 const resume=page.locator(HOME_RESUME).first();if(await resume.isVisible())await resume.tap();
 await page.locator('.bh-direct-bar [data-step-prev]').tap(); // round 114: the record is on its own step, now behind
 await expect(status.getByRole('button',{name:fr?'À une autre heure ?':'Different time?',exact:true})).toBeVisible();
 expect((await stored(page)).execution).toEqual(mixed);
 await page.locator('[data-done-place="undo"]:visible').tap();
 await expect.poll(async()=>(await stored(page)).execution).toBeUndefined();
 // Nothing recorded and the clock on a later step (the rise). Owner's rule of 24 Dec 2026 (rounds 110 and 111), replacing
 // 18 Nov 2026's "the question goes with the clock": the mix is asked about until the baker answers; the clock never
 // answers for them, and records nothing.
 await page.clock.setFixedTime(NOW+60*60000);
 await page.reload();
 const again=page.locator(HOME_RESUME).first();if(await again.isVisible())await again.tap();
 // Round 112 (C2): the reload lands on the Recipe, whose card now asks as Home does; Preparation's own copy is in its
 // hidden, still mounted section. The baker sees one question: visible ones are counted.
 await expect(page.getByText(fr?/^(Avez-vous pétri|C’est l’heure de pétrir)/:/^(Have you mixed|Time to mix)/).filter({visible:true}).or(page.locator('[data-mix-aside]:visible'))).toHaveCount(1); // round 126: small, beside a later step
 expect((await stored(page)).execution).toBeUndefined();
});


test('post-preferment overdue mixing is confirmed once without changing the made preferment',async({page})=>{
 await seed(page,{method:'poolish'});
 const status=page.locator('section[data-direct-step]:visible');
 await status.getByRole('button',{name:/^Done at .* \(as planned\)$/}).tap();
 await expect.poll(async()=>!!(await stored(page)).execution).toBe(true);
 const prepared=(await stored(page)).execution;
 // Reopen the same bake after its mixing time, leaving the made preferment intact.
 const before=await stored(page),later=before.startTime+20*60000;
 await page.clock.setFixedTime(later);
 await page.reload();
 const resume=page.locator(HOME_RESUME).first();if(await resume.isVisible())await resume.tap();
 // While the mix is still the clock's step (18 Nov 2026 retention round 3: once a later step is, the question goes).
 await expect(status.getByText('Have you started the dough?',{exact:true})).toBeVisible();
 await status.locator('[data-late-planned]').tap();
 await expect.poll(async()=>(await stored(page)).mixExecution?.actualAt).toBe(before.startTime);
 const mixed=(await stored(page)).mixExecution;
 expect((await stored(page)).execution).toEqual(prepared);
 expect((await stored(page)).eatTime).toBe(before.eatTime);
 await expect(status.getByText('Have you mixed the dough?',{exact:true})).toHaveCount(0);
 await expect(page.getByRole('dialog')).toHaveCount(0);
 await page.reload();
 const resumed=page.locator(HOME_RESUME).first();if(await resumed.isVisible())await resumed.tap();
 await page.locator('.bh-direct-bar [data-step-prev]').tap(); // round 114: the record is on its own step, now behind
 await expect(status.getByRole('button',{name:'Different time?',exact:true})).toBeVisible();
 expect((await stored(page)).mixExecution).toEqual(mixed);
 expect((await stored(page)).execution).toEqual(prepared);
 await expect(status.getByText('Have you mixed the dough?',{exact:true})).toHaveCount(0);
});

for(const confirm of [true,false])test(`sourdough missed feed ${confirm?'confirmed':'not yet'} persists through reload without repeated questions`,async({page})=>{
 const plannedAt=NOW-H;
 const original=await seed(page,{method:'none',extra:{yeastType:'sourdough',prefermentType:'levain',startTime:NOW+10*H,planningMode:'last_fed',lastFedTime:NOW-48*H,lastFedAge:'days23',starterLocation:'rt',starterState:'rt_fed',lastFeedRatio:2,nextFeedRatio:2,ratioMode:'keep',starterTimingValid:true,starterEvents:[{kind:'last_fed',time:NOW-48*H},{kind:'refresh',time:plannedAt,feedingRatio:2}]}});
 const feed=page.getByRole('region',{name:'Starter feeding'});
 await expect(feed.getByText('Have you fed the starter?',{exact:true})).toBeVisible();
 await feed.getByRole('button',{name:confirm?/^Done at .* \(as planned\)$/:'Not yet · Update plan'}).tap();
 await expect(feed).toHaveCount(0);
 const saved=await stored(page);
 expect(saved.eatTime).toBe(original.eatTime);
 // Confirming keeps the generated plan (17 Nov 2026 retention review): the fact is recorded, the times stay.
 if(confirm){expect(saved.starterFeedRecords).toHaveLength(1);expect(saved.starterFeedRecords[0].actualAt).toBe(plannedAt);expect(saved.startTime).toBe(original.startTime);expect(saved.starterRecoveryPending??false).toBe(false);await expect(page.locator('.bh-navigator-current')).not.toContainText('My choices');} // round 76: My bake is My choices
 else {expect(saved.starterFeedRecords??[]).toHaveLength(0);expect(saved.lastFedTime).toBe(original.lastFedTime);}
 await expect(page.getByRole('dialog')).toHaveCount(0);
 await page.reload();
 const resume=page.locator(HOME_RESUME).first();if(await resume.isVisible())await resume.tap();
 await expect(feed).toHaveCount(0);
 expect((await stored(page)).starterFeedRecords??[]).toEqual(saved.starterFeedRecords??[]);
 expect((await stored(page)).eatTime).toBe(original.eatTime);
 if(confirm){
  expect((await stored(page)).startTime).toBe(original.startTime);
  expect((await stored(page)).starterEvents.map(e=>e.time)).toEqual(original.starterEvents.map(e=>e.time));
 }
});


test('reopening during starter recovery preserves history and never revives the missed feed',async({page})=>{
 const lastFed=NOW-48*H;
 const original=await seed(page,{method:'none',expectStatus:false,extra:{yeastType:'sourdough',prefermentType:'levain',startTime:NOW+10*H,planningMode:'last_fed',lastFedTime:lastFed,lastFedAge:'days23',starterLocation:'rt',starterState:'rt_fed',lastFeedRatio:2,nextFeedRatio:2,ratioMode:'keep',starterTimingValid:false,starterRecoveryPending:true,protocolStale:true,starterEvents:[{kind:'last_fed',time:lastFed}]}});
 const feed=page.getByRole('region',{name:'Starter feeding'});
 await expect(page.getByRole('button',{name:/^(Review|Adjust) timing$/}).filter({visible:true}).first().or(page.locator('[data-change-times]').filter({visible:true}).first()).first()).toBeVisible();
 await expect(feed).toHaveCount(0);
 const validRecovery=async()=>{
  const s=await stored(page);
  const futureFeeds=(s.starterEvents??[]).filter(e=>['refresh','intermediate_refresh','pre_mix'].includes(e.kind));
  return s.starterRecoveryPending===true||(s.starterTimingValid===true&&s.startTime>NOW&&futureFeeds.every(e=>e.time>NOW));
 };
 await expect.poll(validRecovery).toBe(true);
 await page.reload();
 const resume=page.locator(HOME_RESUME).filter({visible:true}).first();
 const review=page.getByRole('button',{name:/^(Review|Adjust) timing$/}).filter({visible:true}).first();
 const heading=page.getByRole('heading',{name:'Your baking plan',exact:true}).filter({visible:true});
 // A reload mid-bake reopens the recipe directly (its plan card); older builds offered Resume first.
 const planCard=page.getByRole('region',{name:'Key times',exact:true}).filter({visible:true});
 await expect(resume.or(review).or(heading).or(planCard).first()).toBeVisible();
 if(await resume.isVisible())await resume.tap();
 await expect(feed).toHaveCount(0);
 await expect.poll(validRecovery).toBe(true);
 expect((await stored(page)).lastFedTime).toBe(lastFed);
 expect((await stored(page)).eatTime).toBe(original.eatTime);
 expect((await stored(page)).starterFeedRecords??[]).toHaveLength(0);
 // Times change from the plan on the Recipe (Change times) or Preparation's summary.
 const change=page.locator('[data-change-times]').filter({visible:true}).first();
 // Home's card opens the feed in Preparation instead when the reload came back on Home (seen twice, 25 Dec 2026): the way
 // on there is "Update my recipe", and the missed feed is not revived either.
 const update=page.getByRole('button',{name:'Update my recipe',exact:true}).filter({visible:true}).first();
 await expect(review.or(heading).or(change).or(update).first()).toBeVisible();
 // Round 122: a waiting update survives the reload, so the Recipe shows it over the old plan.
 if(await update.isVisible()||!(await review.or(heading).or(change).first().isVisible())){
  await expect(update).toBeEnabled();
  await expect(feed).toHaveCount(0);
  await expect.poll(validRecovery).toBe(true);
  return;
 }
 if(!(await heading.isVisible())){if(await review.isVisible())await review.tap();else await change.tap();}
 await expect(heading).toBeVisible();
 await expect(feed).toHaveCount(0);
 await expect.poll(validRecovery).toBe(true);
});

test('Guide Done records planned mixing immediately with optional time correction',async({page})=>{
 const original=await seed(page,{method:'none',lead:23,expectStatus:false});
 await page.locator('.bh-bake-navigator-trigger').tap();
 await page.getByRole('navigation',{name:'Your bake',exact:true}).getByRole('button').filter({has:page.getByText('Preparation',{exact:true})}).tap();
 // An hour after the planned mix with nothing ticked, the clock's step is Now (18 Nov 2026 retention round 3);
 // the mix is still there to tick.
 const step=page.locator('section[data-guide-title="Start Dough"]');
 // Round 78: one step on the page; the mix is opened from "All steps" when it is not the page.
 if(!(await step.isVisible())){await page.locator('section[data-direct-step]:visible [data-all-steps]').tap();await page.getByRole('dialog').locator('[data-sheet-row]').filter({hasText:'Start Dough'}).first().tap();}
 await expect(step).toBeVisible();
 // Round 26 (owner B1.2): late, the step asks which it was; "as planned" keeps the plan's time. Round 47 (6a): the
 // question is on the open step at once ("Have you mixed the dough?"), in place of Step done.
 await expect(step.locator('[data-late-question]')).toContainText('Have you mixed the dough?');
 await step.locator('[data-late-question] [data-late-planned]').tap();
 await expect.poll(async()=>(await stored(page)).execution?.actualAt).toBe(original.startTime);
 await expect(page.locator('.bh-navigator-current')).toContainText('Preparation');
 await expect(page.locator('[data-done-place="undo"]:visible input')).toBeChecked(); // round 114: "Done · Undo" above the bar
 // Said once, on the step: no strip above Preparation; Change time is in the step.
 await expect(page.getByRole('region',{name:'Bake preparation'})).toHaveCount(0);
 // A tick states no time it was not given (18 Nov 2026 retention round 4): "Done", and "Different time?" to give one.
 await expect(page.locator('[data-done-place="undo"]:visible')).toContainText('Done');
 await expect(page.getByRole('dialog')).toHaveCount(0);
 await step.getByRole('button',{name:'Different time?',exact:true}).tap();
 await expect(step.getByLabel('Kneading finished at',{exact:true})).toBeVisible();
});
