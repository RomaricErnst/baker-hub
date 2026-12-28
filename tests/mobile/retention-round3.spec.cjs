// Round 61h: storage cleared → the one-time pointers seeded as seen again (bh_pointers_v1), as the config does.
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {nextStep}=require('./direct-bar.cjs'); // round 114: past a due step (the bar then holds only "Step done") through All steps
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →

// 18 Nov 2026 retention round 3 (flow). Owner: "need to make sure the bake can proceed if baker don't care to tick
// some box. It should be helpful without blocking", and multi-bake must cost nothing for a baker with one bake.
// Maya: Singapore, 6 pizzas Sat 21 Nov 2026 7:30pm, kitchen 30 °C, dough Fri 6:00pm. She ticks NOTHING.
const H=3600000,M=60000;
const SHOTS='/tmp/claude-0/-home-claude/95a4be40-6056-5c1e-aeaf-75fb16280be2/scratchpad/r3-flow/';
const shot=async(page,name)=>{if(process.env.R3_SHOTS)await page.screenshot({path:SHOTS+(process.env.R3_SHOTS)+'-'+name+'.png'});};
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')));
const bar=page=>page.locator('.bh-bake-navigator').first();
// Round 114: the step's one "Step done" is in the bottom bar (or at the step's end while it is ahead), so it is looked for on the page.
// Round 114: the bar's forward button names the step it opens, with its time under it (it read "Next step ›"); the green line that said the same is gone.
// Round 114: on home the time and the step are two lines, "9:15pm" / "Next: Fold 1" ("Now: …" when due); My bakes is always one tap away under the card.
test.use({actionTimeout:20000});
function session(extra={}){
 const start=Date.parse('2026-11-20T10:00:00Z'),eat=Date.parse('2026-11-21T11:30:00Z');
 return {version:1,savedAt:start-48*H,tab:'simple',bakeType:'pizza',bakeName:'',styleKey:'neapolitan',numItems:6,itemWeight:250,pizzaDiameter:30,ovenType:'home_oven_standard',mixerType:'hand',yeastType:'instant',kitchenTemp:30,humidity:'humid',fridgeTemp:6,flourBlend:{flour1:'bread',flour2:null,ratio1:100},prefermentType:'none',prefermentFlourPct:20,prefOffsetH:0,prefGoesInFridge:false,flourInFridge:false,startTime:start,eatTime:eat,blocks:[],recipeGenerated:true,modeChosen:true,qtyChosen:true,flourChosen:true,prefermentChosen:true,customKitchenConfirmed:true,activeStep:99,advancedStep:99,highestStep:99,advancedHighestStep:99,setupOverview:false,activeTab:'plan',...extra};
}
// A loaf in London: 2 baguettes, Start Dough Sat 7:00am, bake Sat 12:00pm (shape 9:15, final rise 9:30, preheat 11:15).
const loaf=()=>session({bakeType:'bread',styleKey:'baguette',numItems:2,itemWeight:320,ovenType:'home_oven_stone_bread',kitchenTemp:22,humidity:'normal',startTime:Date.parse('2026-11-21T07:00:00Z'),eatTime:Date.parse('2026-11-21T12:00:00Z')});
const entryFor=(id,s,more={})=>({v:1,id,createdAt:s.savedAt,updatedAt:s.savedAt,bakeType:s.bakeType,styleKey:s.styleKey,bakeName:s.bakeName??'',numItems:s.numItems,itemWeight:s.itemWeight,kitchenTemp:s.kitchenTemp,eatTime:s.eatTime,session:s,rating:null,note:'',photoIds:[],accountEventId:null,...more});
const storageFor=(id,s,others=[])=>({bh_session_v1:JSON.stringify(s),bh_journal_v1:JSON.stringify([entryFor(id,s),...others]),bh_journal_current_v1:id});

async function install(page,storage,at){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([storage])=>{if(sessionStorage.getItem('r3-seeded'))return;sessionStorage.setItem('r3-seeded','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');for(const k in storage)localStorage.setItem(k,storage[k]);},[storage]);
}
// Coming back to the app at a given moment, from home, as a baker does.
async function reopen(page,at,path='/'){
 await page.goto('about:blank');
 await page.clock.setFixedTime(new Date(at));
 await page.goto(path);
}
async function resumeFromHome(page){
 // One bake under way: its card and nothing else (owner's rule B; round 94: the card replaced the single Resume card).
 await expect(page.locator('[data-live-bake]')).toHaveCount(1);
 await expect(page.locator('[data-home-row]:not([data-home-more])')).toHaveCount(0);
 await page.locator(HOME_RESUME).tap();
}
async function sectionsReachable(page,fr=false){
 await page.locator('.bh-bake-navigator-trigger').tap();
 const nav=page.getByRole('navigation',{name:fr?'Votre fournée':'Your bake',exact:true});
 for(const name of fr?['Recette','Liste de courses','Préparation','Cuisson & service']:['Recipe','Shopping list','Preparation','Baking & serving'])
  await expect(nav.getByRole('button').filter({has:page.getByText(name,{exact:true})}).first()).toBeEnabled();
 await page.locator('.bh-journey-done').tap();
}
// Round 104 (owner decision): Home asks about a mix never recorded until the next action is due, so during the first rise
// the card opens Start Dough, whose page asks once ("Have you mixed the dough?"); `mixAsked` marks that moment. It is a
// question, never a gate: the sections stay reachable and nothing is ticked for her.
// Round 110 (2.2): while Home asks about the mix the bar stays on it and never says "Rising" for a dough not mixed
// (`mixAsked`: bar "Now: Start Dough", the mix page asks once, every section reachable). `answerMix` gives the one
// answer ("Done at … (as planned)"); from there the clock drives the bar as before, with no other tick (`answered`: the
// mix alone reads as done).
async function noPrompts(page,mixAsked=false,answered=false){
 // Nothing asks before letting her continue: no unanswered question, no held line, nothing ticked for her.
 await expect(page.getByText(/^(Have you (?:mixed|started) the dough\?|Have you made the|Avez-vous)/)).toHaveCount(mixAsked?1:0);
 // After her answer (a tick), an unticked action step holds Now with its quiet "Done?" line (the tick rule).
 if(!answered){await expect(page.locator('[data-held-step]')).toHaveCount(0);await expect(page.locator('section[data-guide-done="true"]')).toHaveCount(0);}
}
async function answerMix(page,text){
 await expect(bar(page)).toContainText('Now: Start Dough',{timeout:20000});
 await expect(bar(page)).not.toContainText('Rising');
 await noPrompts(page,true);
 await sectionsReachable(page);
 await page.locator('[data-late-planned]').filter({visible:true}).first().tap();
 // Round 122: inside the mix's own time the answer is a start ("Started 6:00pm"), never a finished mix; the clock drives the rest.
 await expect(bar(page)).toContainText(new RegExp(`Started \\d|${text}`),{timeout:20000});
}

test.describe('Maya, zero ticks',()=>{
 test.use({timezoneId:'Asia/Singapore',locale:'en-SG'});
 test('the clock drives the bar from Thursday to the oven; every section stays reachable; nothing asks',async({page})=>{
  test.setTimeout(240000);
  await install(page,storageFor('maya-1',session()),'2026-11-19T02:00:00Z');
  const moments=[
   // [UTC instant, section the bake opens on, bar text]
   ['2026-11-20T10:10:00Z','Preparation','Now: Start Dough'],
   ['2026-11-20T10:50:00Z','Preparation','Now: at room temperature'], // round 46 (D3): a wait is never "now"; where the dough is
   // Round 8 (hot kitchen, one fridge spell): shaped at 7:15pm after the warm rise, into the fridge at 7:34pm.
   ['2026-11-20T11:20:00Z','Preparation','Now: Divide and shape into balls'],
   ['2026-11-20T11:40:00Z','Preparation','Now: Shaped dough into the fridge'],
   // Round 59: the balls' time out of the fridge at 30 °C puts the take-out at 5:45pm (09:45Z; was 5:15pm).
   ['2026-11-21T09:50:00Z','Preparation','Now: Take the dough out of the fridge'],// named by its action since round 6 (A5)
   ['2026-11-21T11:05:00Z','Baking & serving','Now: Preheat the oven'],
   ['2026-11-21T11:35:00Z','Baking & serving','Now: Bake the pizzas'],
  ];
  // Thursday: a day and a half early "Start preparation →" is not the screen's brown push.
  await reopen(page,'2026-11-19T02:00:00Z');
  await resumeFromHome(page);
  await page.locator('.bh-bake-navigator-trigger').tap();
  await page.getByRole('navigation',{name:'Your bake',exact:true}).getByRole('button').filter({has:page.getByText('Preparation',{exact:true})}).tap();
  // Round 78 (one meaning per time): on Preparation the green line names what follows the step read, so the bar names
  // the bake rather than a second "Next" with another time.
  await expect(bar(page)).toContainText('Starts Fri 6:00pm'); // round 114: one line under the section, when the plan starts
  // Round 60 (a): more than an hour before the next step, Preparation's one button is the way on (Baking & serving);
  // the bar names the step (it was a plain "Next step: … ↓" while nothing was due for half a day).
  // Round 61 (7): Start Dough is on a later day (Friday), so the button names it with its day instead of the way on.
  // Round 70 (A): before its first step Preparation is a preview: the button pages through the steps.
  // Round 78: the direct guide: the bar's "Next step ›" reads the steps; the start is the "All steps" sheet's line.
  await expect(page.locator('.bh-direct-bar [data-step-next]')).toHaveAccessibleName(/^Next step: \S/);
  await expect(page.locator('[data-prep-state="preview"]')).toHaveText('Preview');
  await page.locator('section[data-direct-step]:visible [data-all-steps]').tap();
  await expect(page.locator('[data-sheet-state="preview"]')).toHaveText('Preview · starts Fri 6:00pm');
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-direct-oven]:visible')).toHaveCount(0);
  // Round 76: opened from the Recipe (here through the menu), Preparation goes back to the Recipe; else to the Shopping list.
  await expect(page.getByRole('button',{name:/^Back to (Recipe|Shopping list)$/}).first()).toBeVisible();
  await shot(page,'maya-thu-preparation');
  let mixAnswered=false;
  for(const [at,section,text] of moments){
   await reopen(page,at);
   await resumeFromHome(page);
   await expect(page.locator('.bh-navigator-current')).toContainText(section);
   if(at==='2026-11-20T10:50:00Z'){await answerMix(page,text);mixAnswered=true;continue;}
   await expect(bar(page)).toContainText(text,{timeout:20000});
   await noPrompts(page,false,mixAnswered);
   await sectionsReachable(page);
   await shot(page,'maya-'+at.slice(5,16).replace(/[:T]/g,''));
  }
  // At the bake: Baking & serving is open on the bake (not on the unticked preheat), with no after-bake block.
  // Round 60 (a): Baking & serving is a list; the bake's row is the one open in place.
  await expect(page.locator('section[data-guide-title="Bake the pizzas"] [id^="bake-step-"]')).toBeVisible();
  await expect(page.locator('[data-bake-closing]')).toHaveCount(0);
  await expect(page.getByText('How did it turn out?')).toHaveCount(0);
  // Preparation's forward action leads to the oven without a single tick.
  await page.locator('.bh-bake-navigator-trigger').tap();
  await page.getByRole('navigation',{name:'Your bake',exact:true}).getByRole('button').filter({has:page.getByText('Preparation',{exact:true})}).tap();
  // Round 113 (A4): Preparation reopens on the page last read (the first take-out); the rest of the balls is the step after
  // it, the last of Preparation.
  // Round 114: the first take-out, unticked, still has "Step done" in the bar: the next page is in "All steps".
  await nextStep(page);
  await expect(page.locator('[data-direct-title]:visible')).toHaveText('Take the rest of the balls out');
  expect((await stored(page)).mixExecution).toBeUndefined();
  // Round 110 (2.2): her one answer about the mix ("as planned") is the only record; the clock recorded nothing.
  {const ex=(await stored(page)).execution;expect(ex?.method).toBe('none');expect(ex?.stated).toBeFalsy();}
  // Hours after the bake, reopening asks how it went (the sheet), not a gate on the guide.
  await reopen(page,'2026-11-21T14:00:00Z');
  await expect(page.getByRole('dialog',{name:'Bake journal entry'}).getByText('How did it turn out?')).toBeVisible();
 });

 test('preheat says its duration once; 6 pizzas one at a time read 7:30–9:00pm on the plan',async({page})=>{
  await install(page,storageFor('maya-1',session()),'2026-11-21T11:05:00Z');
  await reopen(page,'2026-11-21T11:05:00Z');
  await resumeFromHome(page);
  const preheat=page.locator('section[data-guide-title="Preheat the oven"]');
  // 20 Nov 2026 round 5: a standard home oven preheats 45 min; the step's own time says it, so "Allow 45 min"
  // is not repeated (it was "Allow 30 min minimum" beside a planned 30 min before).
  await expect(preheat).toContainText('45 min');
  await expect(preheat.getByText('Allow 45 min')).toHaveCount(0);
  await expect(preheat.getByText(/Ready when: 30 min at full heat/)).toHaveCount(0);
  await page.locator('.bh-bake-navigator-trigger').tap();
  await page.getByRole('navigation',{name:'Your bake',exact:true}).getByRole('button').filter({has:page.getByText('Recipe',{exact:true})}).tap();
  await expect(page.locator('[data-plan-bake]')).toContainText('7:30–9:00pm');
 });

 test('partial ticks: a later tick marks only its step; the earlier ones stay plain and the bar moves on',async({page})=>{
  // Round 17 (O3): saved before round 8 and opened under way, the bake is planned with today's rules (one trip:
  // shaped at the end of the warm rise, the balls into the fridge).
  await install(page,storageFor('maya-1',session()),'2026-11-20T13:20:00Z');
  await reopen(page,'2026-11-20T13:20:00Z');
  await resumeFromHome(page);
  // Round 111 (owner decision, 24 Dec 2026): Home asks "Did you mix the dough?" until she answers, and until then the
  // bar names the mix, never a later step (it read "Now: Shaped dough into the fridge"). Never a gate: she pages on to
  // the shaping and the fridge with the step buttons and ticks the fridge, a later step, which is an answer.
  // Round 126 (owner, 28 Dec 2026): the step that is due leads again, the question a small line on its page.
  await expect(bar(page)).toContainText('Into the fridge');
  // A bake saved without its steps: Home could only open the mix, whose page asks, with one way to the step due now.
  await expect(page.locator('[data-late-question]:visible')).toHaveCount(1);
  const fridge=page.locator('section[data-guide-title="Shaped dough into the fridge"]');
  for(let i=0;i<8&&!await fridge.isVisible().catch(()=>false);i++){await nextStep(page);await page.waitForTimeout(250);}
  // Round 82: the shaping and the fridge are one page (one kitchen visit); the fridge's own named control.
  await page.getByRole('checkbox',{name:'Balls in the fridge',exact:true}).click();
  // 20 Nov 2026 round 6 (owner's decision D2): ticking a later step no longer ticks the mix, the rise and the
  // shaping ("says I folded when I didn't"); nothing is recorded for them.
  await expect(fridge).toHaveAttribute('data-guide-done','true');
  for(const title of ['Start Dough','Let the dough rise','Divide and shape into balls'])
   await expect(page.locator(`section[data-guide-title="${title}"]`)).not.toHaveAttribute('data-guide-done','true');
  // round 43: where the dough is, then the take-out. Round 82 (a): once the ticked fridge step's time has passed, the bar adds "since <time>".
  await expect(bar(page)).toContainText(/Now: in the fridge( since [^·]+)? · out at/);
  expect((await stored(page)).execution).toBeFalsy();
 });
});

test.describe('Maya, not mixed after all',()=>{
 test.use({timezoneId:'Asia/Singapore',locale:'en-SG'});
 test('nothing recorded past the start: Adjust timing offers the updated plan (Not yet), never setup questions',async({page})=>{
  await install(page,storageFor('maya-1',session()),'2026-11-20T11:20:00Z');
  await reopen(page,'2026-11-20T11:20:00Z');
  await resumeFromHome(page);
  await page.locator('section[data-direct-step]:visible [data-all-steps]').tap(); // round 78: the summary is in "All steps"
  await page.getByRole('button',{name:'Adjust timing',exact:true}).filter({visible:true}).first().tap();
  await page.locator('[data-mix-first-no]:visible').tap(); // round 127: the mix is asked about first; she has not mixed
  await expect(page.getByRole('region',{name:'Updated plan'}).filter({visible:true}).locator('[data-replan-method]').first()).toBeVisible({timeout:20000});
 });
});

test.describe('a loaf, zero ticks and one tick',()=>{
 test.use({timezoneId:'Europe/London',locale:'en-GB'});
 test('zero ticks: the bar follows the clock to the oven',async({page})=>{
  test.setTimeout(180000);
  await install(page,storageFor('loaf-1',loaf()),'2026-11-21T06:00:00Z');
  let mixAnswered=false;
  for(const [at,section,text] of [
   ['2026-11-21T07:10:00Z','Preparation','Now: Start Dough'],
   ['2026-11-21T08:00:00Z','Preparation','Now: at room temperature'], // round 46 (D3)
   // Round 7 (D4, 20 Nov 2026): a baguette's apprêt is at most 1 h 45 to the bake at 22 °C (was 2 h 45), so the
   // first rise runs longer and the shaping moves 9:15 → 10:15.
   ['2026-11-21T10:20:00Z','Preparation','Now: Divide and shape'],
   // Round 94 (owner review of #234): during the final rise the card names the next action, the preheat at 11:15, and
   // opens that step in Baking & serving (a wait is never a destination; the bar still says where the dough is).
   // Round 112 (C4): the mix answered at 8:00, late, is an answer, not a tick: the shaping holds nothing and the bar reads
   // as for a baker who never ticks (round 110 had it hold "Now: Divide and shape" here).
   ['2026-11-21T11:05:00Z','Baking & serving','Now: at room temperature'],
   ['2026-11-21T11:20:00Z','Baking & serving','Now: Preheat the oven'],
   ['2026-11-21T12:05:00Z','Baking & serving','Now: Bake'],
  ]){
   await reopen(page,at);
   await resumeFromHome(page);
   await expect(page.locator('.bh-navigator-current')).toContainText(section);
   if(at==='2026-11-21T08:00:00Z'){await answerMix(page,text);mixAnswered=true;continue;}
   await expect(bar(page)).toContainText(text,{timeout:20000});
   await noPrompts(page,false,mixAnswered);
   await sectionsReachable(page);
   await shot(page,'loaf-'+at.slice(11,16).replace(':',''));
  }
 });
 test('after one tick, an unticked action step holds Now through the wait that follows it, with one quiet line',async({page})=>{
  await install(page,storageFor('loaf-1',loaf()),'2026-11-21T07:10:00Z');
  await reopen(page,'2026-11-21T07:10:00Z');
  await resumeFromHome(page);
  await page.getByRole('checkbox',{name:'Step done',exact:true}).click();
  await expect.poll(async()=>(await stored(page)).execution?.actualAt??null).not.toBeNull();
  // 10:50: the shaping (10:15 since round 7's baguette apprêt bound) is unticked and the final rise (a wait) is
  // the clock's step: Now stays on the shaping.
  await reopen(page,'2026-11-21T10:50:00Z');
  await resumeFromHome(page);
  await expect(bar(page)).toContainText('Now: Divide and shape');
  const held=page.locator('[data-step-done]:visible input'); // round 114: its one "Step done" is in the bar
  await expect(held).toHaveCount(1);
  await shot(page,'loaf-held');
  // Nothing waits for it: Baking & serving is one tap away.
  await sectionsReachable(page);
  await held.tap();
  await expect(bar(page)).toContainText('Now: at room temperature'); // round 46 (D3): the shaped dough rises, the bar names the next step
  // 11:20, after the preheat time: the grace is over without any answer; the clock's step is Now.
  await reopen(page,'2026-11-21T11:20:00Z');
  await resumeFromHome(page);
  await expect(bar(page)).toContainText('Now: Preheat the oven');
 });
});

test.describe('two bakes on one device',()=>{
 test.use({timezoneId:'Europe/Paris',locale:'fr-FR'});
 // A campagne already planned for Fri 20 Nov 19:00 in the home oven (preheat 18:15, out 19:45).
 const campagne={...session({bakeType:'bread',styleKey:'pain_campagne',numItems:1,itemWeight:800,ovenType:'dutch_oven',kitchenTemp:20,humidity:'normal',startTime:Date.parse('2026-11-20T08:00:00Z'),eatTime:Date.parse('2026-11-20T18:00:00Z')}),ovenFrom:Date.parse('2026-11-20T17:15:00Z'),ovenTo:Date.parse('2026-11-20T18:45:00Z')};
 async function generatePizzas(page){
  await page.getByRole('button',{name:'Pizza',exact:true}).tap();
  await page.getByRole('button',{name:'Napolitaine classique',exact:true}).tap();
  await page.locator('.bh-style-confirm').getByRole('button',{name:/^Quantité →$/}).tap();
  const quantity=page.getByLabel('Nombre de pizzas',{exact:true});
  await quantity.fill('4');await quantity.blur();
  await page.locator('.bh-step-actions:visible').locator('[data-bh-forward]:visible').tap();
  const k=page.locator('[data-kitchen-slider]:visible');if(await k.count())await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').tap();
  const bakeDate=page.getByLabel('Date et heure de cuisson',{exact:true});
  await bakeDate.fill('2026-11-20T19:00');await bakeDate.blur();
  await page.getByRole('button',{name:'Générer ma recette',exact:true}).tap();
 }
 test('their oven times overlap: the next free slot is offered once, in Before your recipe',async({page})=>{
  await install(page,{bh_journal_v1:JSON.stringify([entryFor('campagne',campagne)])},'2026-11-18T09:00:00Z');
  await reopen(page,'2026-11-18T09:00:00Z','/fr');
  await generatePizzas(page);
  const sheet=page.getByRole('dialog',{name:'Avant votre recette'});
  await expect(sheet).toContainText('Pain de campagne occupe le four de 18h15 à 19h45.');
  await shot(page,'oven-sheet');
  // The oven's 45 min preheat (round 5, 20 Nov 2026) starts after the campagne leaves the oven at 19h45.
  await sheet.getByRole('button',{name:/^\S+ \d+ \S+ · 20h30/}).tap(); // round 68 (03): an option leads with its day and time; round 69 (03): the full date
  await expect.poll(async()=>(await stored(page))?.recipeGenerated??false,{timeout:20000}).toBe(true);
  expect((await stored(page)).eatTime).toBe(Date.parse('2026-11-20T19:30:00Z'));
  await expect(page.locator('[data-oven-sheet]')).toHaveCount(0);
 });
 test('one bake: generating never shows anything of multi-bake',async({page})=>{
  await install(page,{},'2026-11-18T09:00:00Z');
  await reopen(page,'2026-11-18T09:00:00Z','/fr');
  await generatePizzas(page);
  await expect.poll(async()=>(await stored(page))?.recipeGenerated??false,{timeout:20000}).toBe(true);
  await expect(page.locator('[data-oven-sheet]')).toHaveCount(0);
  expect((await stored(page)).eatTime).toBe(Date.parse('2026-11-20T18:00:00Z'));
  // Home with this one bake: its card, no rows (round 94: the card replaced the single Resume card).
  await reopen(page,'2026-11-19T09:00:00Z','/fr');
  await expect(page.locator(HOME_RESUME)).toBeVisible();
  await expect(page.locator('[data-home-row]:not([data-home-more])')).toHaveCount(0);
  await shot(page,'one-bake-home');
 });
});
