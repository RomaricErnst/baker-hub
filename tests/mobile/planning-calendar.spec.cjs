const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const local=d=>new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16);
const {pinClock,localAt,Z}=require('./clock.cjs');
// Round 98: one pinned clock (Monday 21 Dec 2026, 12:00 in Singapore, 04:00 UTC). Every date here was read from the
// wall clock (bake = now + 5 days at 18:00), so each CI run planned a different week, hour and weekday. The clock sweep
// (tests/mobile/clock-sweep.cjs: 24 hours × UTC and Singapore, every weekday, minute steps around the CI failures) found
// no time at which these tests fail; pinning removes the variable anyway. Dates are read in the runner's zone, which is
// the page's (no timezoneId here), so `local()` below stays right in any zone.
const NOW=Z('2026-12-21T04:00');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
async function openPlan(page,mode='simple',blocks=[],preferment=false,night=false,extra={}){
 await pinClock(page,NOW);
 const bake=localAt(NOW,5,18);
 const start=new Date(+bake-26*3600000);
 if(night){start.setTime(+bake-11*3600000);blocks=[{from:+start-8*3600000,to:+start,label:'Night'}];}
 const data={version:1,savedAt:NOW,tab:mode,bakeType:'pizza',styleKey:'neapolitan',numItems:2,itemWeight:250,pizzaDiameter:30,ovenType:'pizza_oven',mixerType:'hand',yeastType:'instant',kitchenTemp:22,humidity:'normal',fridgeTemp:5,flourBlend:null,prefermentType:preferment?'poolish':'none',prefOffsetH:preferment?12:0,prefGoesInFridge:true,flourInFridge:false,startTime:+start,eatTime:+bake,blocks,recipeGenerated:!preferment,modeChosen:true,qtyChosen:true,flourChosen:true,prefermentChosen:true,activeStep:7,advancedStep:9,highestStep:7,advancedHighestStep:9,setupOverview:false,activeTab:'setup',...extra};
 await page.addInitScript(data=>{if(!sessionStorage.getItem('calendar-seeded')){localStorage.setItem('bh_session_v1',JSON.stringify(data));sessionStorage.setItem('calendar-seeded','1');}sessionStorage.setItem('bh_locale_resume',JSON.stringify({activeStep:7,advancedStep:9,setupOverview:false,activeTab:'setup',reviewMode:true}));},data);
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.goto('/fr');const plan=page.getByRole('region',{name:'Vos moments clés',exact:true});await expect(plan).toBeVisible();return {plan,start,bake};
}
const confirm=plan=>plan.getByRole('button',{name:'Appliquer',exact:true});
const reset=page=>page.getByRole('button',{name:'Revenir aux horaires recommandés',exact:true});
const row=(plan,id)=>plan.locator(`[data-key-timing="${id}"]`);
async function expand(plan,id){const r=row(plan,id);if(!await r.locator('input[type="datetime-local"]').count())await r.locator('.bh-key-time').tap();await expect(r.locator('input[type="datetime-local"]')).toBeVisible();await expect(plan.locator('input[type="datetime-local"]')).toHaveCount(1);await expect(plan.locator('input[type="range"]')).toHaveCount(0);await expect(plan.locator('.bh-key-modify')).toHaveCount(1);await expect(r.locator('.bh-key-modify')).toHaveText('Fermer');}
async function enter(plan,id,date){await expand(plan,id);await row(plan,id).locator('input[type="datetime-local"]').fill(local(date));}
const expectAt=(plan,id,at)=>expect(row(plan,id)).toHaveAttribute('data-at',String(+at));
test('compact editor exposes one set of windows and accessible half-hour adjustments',async({page})=>{
 const {plan,start,bake}=await openPlan(page,'simple',[],true);
 await expect(plan.locator('input[type="datetime-local"]')).toHaveCount(0);
 await expect(plan.locator('.bh-key-window:visible')).toHaveCount(0);
 await expand(plan,'mix');await expect(plan.locator('.bh-key-window:visible')).toHaveCount(1);
 const done=plan.getByRole('button',{name:'Terminé',exact:true});
 await done.tap();await expect(plan.locator('[data-selected]')).toHaveCount(0);
 await expand(plan,'mix');
 await row(plan,'mix').getByRole('button',{name:'+ 30 min',exact:true}).click();await expectAt(plan,'mix',+start+1800000);
 await expect(confirm(plan)).toBeEnabled();expect((await stored(page)).startTime).toBe(+start);
 await row(plan,'mix').getByRole('button',{name:'- 30 min',exact:true}).click();await expectAt(plan,'mix',+start);
 await expand(plan,'pref');await expect(plan.locator('.bh-key-window:visible')).toHaveCount(1);
 await expect(row(plan,'mix').locator('.bh-key-time')).toBeVisible();
 expect((await stored(page)).eatTime).toBe(+bake);
});
for(const mode of ['simple','custom'])test(`${mode}: inline draft, cancel, invalid edit and atomic commit`,async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));const {plan,start,bake}=await openPlan(page,mode);
 await expect(reset(page)).toHaveCount(0);
 await expect(confirm(plan)).toHaveCount(0);await expect(plan.getByRole('button',{name:'Annuler',exact:true})).toHaveCount(0);
 await expand(plan,'mix');await expect(confirm(plan)).toHaveCount(0);await expect(row(plan,'mix').getByRole('button',{name:'- 30 min',exact:true})).toBeVisible();await expect(row(plan,'mix').getByRole('button',{name:'+ 30 min',exact:true})).toBeVisible();
 // Simple: a closed list of hands-on steps. Custom: one list of times, the plan's rows (20 Nov 2026 chart
 // review: « À propos de ce planning », its curve and the Interventions list repeated them).
 await expect(plan.getByText('Préchauffage',{exact:true})).toBeHidden();
 if(mode==='custom'){await expect(plan.locator('[data-about-plan], [data-hands-on], [data-drag-hint]')).toHaveCount(0);}
 else {
  const interventions=plan.locator('details').filter({has:page.locator('summary').filter({hasText:'Voir toutes les interventions'})});
  await expect(interventions).not.toHaveAttribute('open','');await interventions.locator('summary').tap();
  await expect(interventions.getByText('Préchauffage',{exact:true})).toBeVisible();
  const preheat=interventions.locator('li').filter({has:page.getByText('Préchauffage',{exact:true})});
  const preheatAt=Date.parse(await preheat.locator('time').getAttribute('datetime'));
  expect(preheatAt).toBeGreaterThan(+start);expect(preheatAt).toBeLessThan(+bake);
  await interventions.locator('summary').tap();
 }
 const proposed=new Date(+start+900000);await enter(plan,'mix',proposed);await expect(confirm(plan)).toBeEnabled();
 expect((await stored(page)).startTime).toBe(+start);await plan.getByRole('button',{name:'Annuler',exact:true}).click();await expect(reset(page)).toHaveCount(0);
 await enter(plan,'mix',new Date(+bake-3600000));await expect(confirm(plan)).toBeDisabled();
 await enter(plan,'mix',proposed);await expect(confirm(plan)).toBeEnabled();await confirm(plan).click();
 await expect.poll(async()=>(await stored(page)).startTime).toBe(+proposed);expect((await stored(page)).eatTime).toBe(+bake);await expect(reset(page)).toBeVisible();
 await page.reload();await expect(plan).toBeVisible();expect((await stored(page)).startTime).toBe(+proposed);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);expect(errors).toEqual([]);
});
for(const mode of ['simple','custom'])test(`${mode}: preferment independent, mixing coupled, fixed bake`,async({page})=>{
 const {plan,start,bake}=await openPlan(page,mode,[],true);
 await expand(plan,'mix');await expand(plan,'pref');
 await expect(row(plan,'mix').locator('.bh-key-time')).toBeVisible();await expect(row(plan,'mix').locator('input[type="datetime-local"]')).toHaveCount(0);
 await enter(plan,'mix',new Date(+start+900000));await expectAt(plan,'mix',+start+900000);await expectAt(plan,'pref',+start-15*3600000+900000);
 await enter(plan,'pref',new Date(+start-15*3600000+1800000));await expectAt(plan,'mix',+start+900000);await expect(confirm(plan)).toBeEnabled();await confirm(plan).click();
 await expect.poll(async()=>(await stored(page)).prefOffsetH).toBe(14.75);expect((await stored(page)).startTime).toBe(+start+900000);expect((await stored(page)).eatTime).toBe(+bake);
 await page.reload();await expect(plan).toBeVisible();await expand(plan,'mix');await expectAt(plan,'mix',+start+900000);
 await enter(plan,'pref',new Date(+start-2*3600000));await expect(confirm(plan)).toBeDisabled();await expect(row(plan,'pref')).toContainText('Maturation du préferment');
});
test('blocked night permits passive preferment maturation, keeps morning mixing',async({page})=>{
 const {plan,start,bake}=await openPlan(page,'simple',[],true,true);await enter(plan,'pref',new Date(+start-16*3600000));await expect(confirm(plan)).toBeEnabled();await confirm(plan).click();
 await expect.poll(async()=>(await stored(page)).prefOffsetH).toBe(16);expect((await stored(page)).startTime).toBe(+start);expect((await stored(page)).eatTime).toBe(+bake);
});
test('levain known peak uses maturity window; observation never becomes a draggable feed',async({page})=>{
 const bake=localAt(NOW,5,18);const start=new Date(+bake-26*3600000);
 const {plan}=await openPlan(page,'custom',[],false,false,{yeastType:'sourdough',planningMode:'know_peak',knownPeakTime:+start,starterLocation:'rt',lastFeedRatio:1,ratioMode:'keep',starterTimingValid:true});
 await expand(plan,'mix');await expect(plan.locator('[data-key-timing^="starter:"] .bh-key-time')).toHaveCount(0);
 // Round 98: the draft is applied only once the row shows it and calls it valid, and the editor must close on Apply
 // before the stored plan is read. On WebKit CI (three runs on 22 Dec 2026, the same commits passing in the runs
 // around them) the stored start stayed at the saved one for 10 s after Apply, with no trace left of why; these two
 // waits make a lost or early Apply fail on its own line instead of in the storage poll.
 await enter(plan,'mix',new Date(+start+900000));await expectAt(plan,'mix',+start+900000);await expect(row(plan,'mix')).toHaveAttribute('data-candidate-valid','true');
 await expect(confirm(plan)).toBeEnabled();await confirm(plan).click();await expect(confirm(plan)).toHaveCount(0);
 await expect.poll(async()=>(await stored(page)).startTime).toBe(+start+900000);expect((await stored(page)).eatTime).toBe(+bake);
 const requested=+bake-3600000;
 await enter(plan,'mix',new Date(requested));
 await expect(row(plan,'mix')).toContainText('est l’heure la plus tardive possible')/* round 65: the bound in one sentence */;
 const bounded=Number(await row(plan,'mix').getAttribute('data-at'));
 expect(bounded).toBeGreaterThan(+start+900000);
 expect(bounded).toBeLessThan(requested);
 await expect(row(plan,'mix')).toHaveAttribute('data-candidate-valid','true');
 await expect(confirm(plan)).toBeEnabled();
 await plan.getByRole('button',{name:'Annuler',exact:true}).click();
 expect((await stored(page)).startTime).toBe(+start+900000);
 expect((await stored(page)).knownPeakTime).toBe(+start);
 await page.reload();await expect(plan).toBeVisible();await expand(plan,'mix');await expectAt(plan,'mix',+start+900000);
});
for(const storage of ['rt','fridge'])test(`levain ${storage} future feeds use starter solver and cancel leaves saved plan intact`,async({page})=>{
 const {plan,bake}=await openPlan(page,'custom',[],false,false,{yeastType:'sourdough',planningMode:'last_fed',lastFedTime:NOW-(storage==='rt'?3*3600000:8*86400000),lastFedAge:storage==='rt'?'today':'week',starterLocation:storage,lastFeedRatio:1,nextFeedRatio:1,ratioMode:'keep',starterTimingValid:true});
 await expand(plan,'mix');const original=(await stored(page)).startTime;
 await enter(plan,'mix',new Date(original+900000));await expect(plan.locator('[data-key-timing^="starter:"]')).not.toHaveCount(0);
 await expect(confirm(plan)).toBeEnabled();await plan.getByRole('button',{name:'Annuler',exact:true}).click();expect((await stored(page)).startTime).toBe(original);
 await enter(plan,'mix',new Date(original+900000));await expect(confirm(plan)).toBeEnabled();await confirm(plan).click();
 await expect.poll(async()=>(await stored(page)).startTime).toBe(original+900000);expect((await stored(page)).eatTime).toBe(+bake);expect((await stored(page)).starterEvents.length).toBeGreaterThan(0);
 const events=(await stored(page)).starterEvents;await page.reload();await expect(plan).toBeVisible();expect((await stored(page)).starterEvents).toEqual(events);
 await expand(plan,'mix');await expand(plan,'starter:pre_mix');const feedAt=Number(await row(plan,'starter:pre_mix').getAttribute('data-at'));await enter(plan,'starter:pre_mix',new Date(feedAt+900000));await expectAt(plan,'starter:pre_mix',+new Date(local(new Date(feedAt+900000))));await expectAt(plan,'mix',original+900000);await plan.getByRole('button',{name:'Annuler',exact:true}).click();
});

test('levain final-feed lock is a persistent edit, constrains mixing, releases and resets',async({page})=>{
 const {plan,bake}=await openPlan(page,'custom',[],false,false,{yeastType:'sourdough',planningMode:'last_fed',lastFedTime:NOW-3*3600000,lastFedAge:'today',starterLocation:'rt',lastFeedRatio:1,nextFeedRatio:1,ratioMode:'keep',starterTimingValid:true});
 const feed=row(plan,'starter:pre_mix');await expect(feed).toBeVisible();
 const feedAt=Number(await feed.getAttribute('data-at'));
 const mixAt=Number(await row(plan,'mix').getAttribute('data-at'));
 const history=plan.locator('[data-key-timing^="starter:last_fed"]');
 await expect(history).not.toHaveCount(0);await expect(history.locator('.bh-key-time, input, .bh-key-modify')).toHaveCount(0);
 await expect(history).toContainText('Déjà effectué');
 await expand(plan,'mix');
 const keep=row(plan,'mix').getByRole('checkbox',{name:'Conserver l’heure du rafraîchi pour la pâte',exact:true});
 await expect(keep).not.toBeChecked();await expect(confirm(plan)).toHaveCount(0);
 await keep.check();await expectAt(plan,'mix',mixAt);await expectAt(plan,'starter:pre_mix',feedAt);
 // A policy-only edit must be applicable even before any event time changes.
 await expect(confirm(plan)).toBeEnabled();await confirm(plan).click();
 await expect.poll(async()=>(await stored(page)).timingOverrides?.feedLocked).toBe(true);
 expect((await stored(page)).timingOverrides.feed).toBe(feedAt);
 await page.reload();await expect(plan).toBeVisible();await expand(plan,'mix');await expect(keep).toBeChecked();await expectAt(plan,'starter:pre_mix',feedAt);
 await enter(plan,'mix',new Date(mixAt+900000));await expectAt(plan,'mix',mixAt+900000);await expectAt(plan,'starter:pre_mix',feedAt);
 await expect(confirm(plan)).toBeEnabled();await confirm(plan).click();
 await expect.poll(async()=>(await stored(page)).startTime).toBe(mixAt+900000);expect((await stored(page)).eatTime).toBe(+bake);
 await expand(plan,'mix');await keep.uncheck();await expect(confirm(plan)).toBeEnabled();await confirm(plan).click();
 await expect.poll(async()=>Boolean((await stored(page)).timingOverrides?.feedLocked)).toBe(false);
 await enter(plan,'mix',new Date(mixAt+1800000));await expectAt(plan,'mix',mixAt+1800000);
 await expect(feed).not.toHaveAttribute('data-at',String(feedAt));await expect(confirm(plan)).toBeEnabled();await confirm(plan).click();
 await expand(plan,'mix');await expect(keep).not.toBeChecked();await keep.check();await expect(confirm(plan)).toBeEnabled();await confirm(plan).click();
 await expect.poll(async()=>(await stored(page)).timingOverrides?.feedLocked).toBe(true);
 await reset(page).click();await expect.poll(async()=>Boolean((await stored(page)).timingOverrides?.feedLocked)).toBe(false);
 expect((await stored(page)).timingOverrides?.feed).toBeUndefined();expect((await stored(page)).eatTime).toBe(+bake);
 await page.reload();await expect(plan).toBeVisible();await expand(plan,'mix');await expect(keep).not.toBeChecked();expect((await stored(page)).eatTime).toBe(+bake);
});

// Retired 20 Nov 2026 (chart review, owner): the curve and its draggable markers are gone; the Edit ±30 min
// rows, tested above, are the one way to move a step.
test('Custom has no curve to drag; the plan rows stay editable',async({page})=>{
 const {plan,start}=await openPlan(page,'custom',[],true);
 await expect(plan.getByRole('slider',{name:'Heure du pétrissage',exact:true})).toHaveCount(0);
 await expect(plan.locator('[data-about-plan]')).toHaveCount(0);
 await expand(plan,'mix');
 await row(plan,'mix').getByRole('button',{name:'+ 30 min',exact:true}).click();await expectAt(plan,'mix',+start+1800000);
});
