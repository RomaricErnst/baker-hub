// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {HOME_RESUME}=require('./home-entry.cjs');
const fs=require('node:fs'),path=require('node:path');

// 24 Dec 2026, round 110 (CLAUDE.md): what the second persona run found.
// 1.1 a ticked fold is a tick: ticking the last fold never names an earlier one "Now" (bar and Home).
// 1.2 / 1.4 / 2.3 a poolish never recorded: the mix step asks once; "Not yet" opens the rescue card with no coach mark
//   over it; "Start now" opens the poolish step, started and not done.
// 1.6 two bakes on Home: each row names its bake on its own line, never cut.
// 2.1 a late mix shows one time on its step.
// EN/FR; the suite's widths (320 and 390).
// Round 114: the step's one "Step done" is in the bottom bar (or at the step's end while it is ahead), so it is looked for on the page.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const fixture=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
const contemporary=fixture('r72-contemporary-poolish.json');
const MIX=SGT('2026-12-21T07:00'),BAKE=SGT('2026-12-22T19:30'),POOLISH=MIX-9.5*3600000;
const poolish=(more={})=>({...JSON.parse(contemporary.bh_session_v1),startTime:MIX,acceptedStartTime:MIX,acceptedPreparationAt:POOLISH,eatTime:BAKE,acceptedEatTime:BAKE,...more});
const entryFor=(id,s,createdAt)=>({v:1,id,createdAt,updatedAt:createdAt,bakeType:s.bakeType,styleKey:s.styleKey,bakeName:s.bakeName??'',numItems:s.numItems,itemWeight:s.itemWeight,kitchenTemp:s.kitchenTemp,eatTime:s.eatTime,session:s,rating:null,note:'',photoIds:[],accountEventId:null});
const journal=(s,pointers='all')=>({bh_session_v1:JSON.stringify(s),bh_profile_v1:contemporary.bh_profile_v1,bh_journal_v1:JSON.stringify([entryFor('r110-bake',s,SGT('2026-12-19T10:00'))]),bh_journal_current_v1:'r110-bake',bh_pointers_v1:pointers});
async function install(page,store,at){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([st])=>{if(location.protocol==='about:'||sessionStorage.getItem('r110-seeded'))return;sessionStorage.setItem('r110-seeded','1');localStorage.clear();if(!('bh_pointers_v1' in st))localStorage.setItem('bh_pointers_v1','all');for(const [k,v] of Object.entries(st))localStorage.setItem(k,String(v));},[store]);
}
const home=(page,lang)=>page.goto(lang==='fr'?'/fr':'/');
async function resume(page){
 const res=page.locator(HOME_RESUME).first();
 await expect(res.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:20000});
 if(await res.isVisible().catch(()=>false))await res.tap();
 await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:20000});
}
const title=page=>page.locator('section[data-direct-step]:visible [data-direct-title]').first();
const bar=page=>page.locator('.bh-bake-navigator-trigger').first();
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);}
const SHOTS=process.env.R110_SHOTS;
const shot=async(page,name)=>{if(SHOTS)await page.screenshot({path:path.join(SHOTS,`${name}-${page.viewportSize().width}.png`)});};
/** Reopens the app at `at` (the same tab, a fresh load), on Home. */
async function reopenAt(page,at,lang){
 await page.clock.setSystemTime(new Date(at));await home(page,lang);
 const card=page.locator(HOME_RESUME).first();
 await expect(card.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:20000});
 // A reload inside the bake opens the guide: Home is one tap on the wordmark.
 if(!await card.isVisible().catch(()=>false))await page.locator('[data-logo-home]').first().tap();
 await expect(card).toBeVisible({timeout:20000});
}

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;

 test(`${lang}: 1.1 ticking the last fold never sends Now back to an earlier fold`,async({page})=>{
  // A Simple Neapolitan: Start Dough Thu 17 Dec 8:00pm, folds 9:10pm and 9:40pm, shaping 10:30pm.
  await install(page,fixture('r73-neapolitan.json'),SGT('2026-12-17T20:02'));
  await home(page,lang);await resume(page);
  await expect(title(page)).toBeVisible({timeout:20000});
  // The mix is ticked (the plan's time); Fold 1 is then skipped.
  const mixDone=page.locator('[data-step-done]:visible input').first();
  await mixDone.check();
  await reopenAt(page,SGT('2026-12-17T21:50'),lang);
  const card=page.locator('[data-home-primary]');
  await expect(card).toContainText(L('Fold 2','Rabat 2'));
  await card.tap();
  await expect(title(page)).toHaveText(L('Fold 2','Rabat 2'),{timeout:20000});
  // 2.8: a fold page after the first says how to fold, then its cue, as sentences.
  await expect(page.locator('[data-fold-cue]').filter({visible:true})).toContainText(L(/^Wet hand, .*\. Dough should feel more cohesive and resist tearing\.$/,/^Main mouillée, .*\. La pâte doit sembler plus cohésive et résister à la déchirure\.$/));
  await page.locator('[data-fold-tick] input').filter({visible:true}).first().check();
  // The bar goes on to the shaping; it read "Rising · fold 1 now".
  await expect(bar(page)).not.toContainText(L(/fold 1/i,/rabat 1/i));
  await expect(bar(page)).toContainText(L(/shap/i,/façonn/i));
  await expect(page.locator('[data-direct-back-to-due]').filter({visible:true})).toHaveCount(0);
  await noOverflow(page);
  await shot(page,`1-1-fold-ticked-${lang}`);
  // Home too: the shaping, never "Now · Fold 1".
  await page.locator('[data-logo-home]').first().tap();
  await expect(card).toBeVisible({timeout:20000});
  await expect(card).not.toContainText(L('Fold 1','Rabat 1'));
  await expect(card).toContainText(L(/10:15pm/,/22h15/));
  await shot(page,`1-1-home-${lang}`);
 });

 test(`${lang}: 1.4, 2.3 a poolish never recorded is asked about on the mix; no coach mark over the rescue card`,async({page})=>{
  // Poolish planned Sun 9:30pm, mix Mon 7:00am, bake Tue 7:30pm; opened Mon 7:05am, nothing recorded. Coach marks unseen.
  await install(page,journal(poolish(),''),MIX+5*60000);
  await home(page,lang);await resume(page);
  await expect(title(page)).toBeVisible({timeout:20000});
  const ask=page.locator('[data-pref-ask]').filter({visible:true});
  // The card names the poolish (asked first); one step on is the mix, which asks about it once.
  if(!await ask.count())await page.getByRole('button',{name:L(/Next step/,/Étape suivante|Suivante/)}).filter({visible:true}).last().tap();
  await expect(ask).toHaveCount(1,{timeout:20000});
  await expect(ask).toContainText(L('Did you make the poolish?','Avez-vous préparé le poolish'));
  await expect(page.locator('[data-late-question]').filter({visible:true})).toHaveCount(0);
  for(const b of ['[data-pref-ask-yes]','[data-pref-ask-no]'])expect((await ask.locator(b).boundingBox()).height).toBeGreaterThanOrEqual(44);
  await noOverflow(page);
  await shot(page,`2-3-poolish-asked-${lang}`);
  const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
  await ask.locator('[data-pref-ask-no]').tap();
  const rescue=page.locator('[data-rescue]').filter({visible:true});
  await expect(rescue).toHaveCount(1,{timeout:20000});
  // Nothing recorded by "Not yet"; no coach mark while the card is on screen (it lay over the card's first sentence).
  expect((await page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'))).execution).toBe(before.execution);
  await page.clock.runFor(2500);
  await expect(page.locator('[data-pointer]')).toHaveCount(0);
  await shot(page,`1-4-rescue-no-coach-mark-${lang}`);
  await noOverflow(page);
 });

 test(`${lang}: 1.2 "Start now" on a late poolish opens the poolish step, started and not done`,async({page})=>{
  // The poolish was due Sun 9:30pm; opened Sun 10:15pm, nothing recorded.
  await install(page,journal(poolish()),POOLISH+45*60000);
  await home(page,lang);await resume(page);
  await expect(title(page)).toHaveText(L('Make Poolish','Préparer le poolish'),{timeout:20000});
  const late=page.locator('[data-late-question]').filter({visible:true});
  await expect(late).toHaveCount(1,{timeout:20000});
  await late.locator('[data-late-not-yet]').tap();
  const rescue=page.locator('[data-rescue]').filter({visible:true});
  await expect(rescue).toHaveCount(1,{timeout:20000});
  await expect(rescue).not.toHaveAttribute('data-rescue','none');
  await rescue.locator('[data-rescue-start]').tap();
  // The step it starts: the poolish's own (it opened the mix, hours away, and the poolish read "Done").
  await expect(title(page)).toHaveText(L('Make Poolish','Préparer le poolish'),{timeout:20000});
  await expect(page.locator('section[data-direct-step]:visible [data-prep-started]')).toHaveText(L('Started','Commencé'));
  await expect(page.locator('[data-step-done]:visible input').first()).not.toBeChecked();
  await expect(page.locator('[data-plan-clash]').filter({visible:true})).toHaveCount(0);
  expect((await page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'))).execution.started).toBe(true);
  // Its tick finishes it; the record keeps its time.
  const at=(await page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'))).execution.actualAt;
  await page.locator('[data-step-done]:visible input').first().check();
  const done=(await page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'))).execution;
  expect(done.started).toBeUndefined();expect(done.actualAt).toBe(at);
  await noOverflow(page);
  await shot(page,`1-2-start-opens-poolish-${lang}`);
 });

 test(`${lang}: 1.6 two bakes on Home are told apart; 2.1 a late mix shows one time`,async({page})=>{
  const a=JSON.parse(fixture('r73-neapolitan.json').bh_session_v1);
  // A second bake of a long name, a day later: its row sits under the card.
  const b={...a,styleKey:'contemporary',bakeName:'',startTime:a.startTime+86400000,eatTime:a.eatTime+86400000,acceptedStartTime:a.startTime+86400000,acceptedEatTime:a.eatTime+86400000};
  const store={bh_session_v1:JSON.stringify(a),bh_profile_v1:contemporary.bh_profile_v1,bh_journal_current_v1:'r110-a',
   bh_journal_v1:JSON.stringify([entryFor('r110-a',a,SGT('2026-12-16T10:00')),entryFor('r110-b',b,SGT('2026-12-16T11:00'))])};
  // Thu 17 Dec 9:00pm: the first bake's mix is an hour late; the second starts tomorrow at 8:00pm. (Round 113: at 8:50pm
  // the 40-minute mix of 8:00pm was within its planned end plus 15 minutes, on time: one "Yes", no "just now".)
  await install(page,store,SGT('2026-12-17T21:00'));
  await home(page,lang);
  const row=page.locator('[data-home-row="soon"]').first();
  await expect(page.locator('[data-home-primary]')).toBeVisible({timeout:20000});
  if(await row.count()){
   const name=row.locator('[data-row-name]');
   await expect(name).toBeVisible();
   // Round 114: the name on its own line, then the facts, then the step.
   expect(await name.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
   const lead=await row.locator('[data-row-lead]').boundingBox(),nm=await name.boundingBox();
   expect(lead.y).toBeGreaterThanOrEqual(nm.y+nm.height-2);
   expect((await row.boundingBox()).height).toBeGreaterThanOrEqual(44);
  }
  await noOverflow(page);
  await shot(page,`1-6-home-two-bakes-${lang}`);
  // The late mix, answered "Finished mixing just now": one time on the step, the one given.
  await page.locator('[data-home-primary]').tap();
  const late=page.locator('[data-late-question]').filter({visible:true});
  await expect(title(page)).toBeVisible({timeout:20000});
  if(!await late.count())await page.getByRole('button',{name:L(/Previous step/,/Étape précédente|Précédente/)}).filter({visible:true}).last().tap();
  await expect(late).toHaveCount(1,{timeout:20000});
  await late.locator('[data-late-now]').tap();
  const when=page.locator('section[data-direct-step]:visible [data-direct-when]').first();
  await expect(when.locator('[data-done-one-time]')).toHaveText(L(/Done at 9:00pm$/,/Terminé à 21h00$/),{timeout:20000});
  await expect(when).not.toContainText(/–| min\b|\d h\b/);
  await noOverflow(page);
  await shot(page,`2-1-late-mix-one-time-${lang}`);
 });
}
