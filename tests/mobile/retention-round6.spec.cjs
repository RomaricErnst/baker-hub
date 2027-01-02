// Round 61h: storage cleared → the one-time pointers seeded as seen again (bh_pointers_v1), as the config does.
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {nextStep}=require('./direct-bar.cjs'); // round 114: past a due step (the bar then holds only "Step done") through All steps
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →
const {answerMixFromHome,answerMixInGuide}=require('./answer-mix.cjs'); // round 111: the mix question is answered once, as a baker would (on Home; in the guide where a bake saved before Home knew its mix)

// 20 Nov 2026 retention round 6 (flow). Maya: Singapore, 6 Neapolitan pizzas Sat 21 Nov 7:30pm, kitchen 30 °C,
// dough Fri 6:00pm, standard home oven. The home card says what is due (D1), a tick marks only its step (D2,
// retention-round3.spec), steps named by their action (A5), one name per bake (A6), a row to rate (A7), the fold's
// clock time (A2), one readiness cue (A3), baking paper (A1), the alarm line (A10), Bake again of a Customized bake (A13).
const H=3600000;
const bar=page=>page.locator('.bh-bake-navigator').first();
// R6_SHOTS=<dir> saves the moments as screenshots for review.
const shot=async(page,name)=>{if(process.env.R6_SHOTS)await page.screenshot({path:`${process.env.R6_SHOTS}/${name}.png`,fullPage:true});};
/** Round 78: Preparation is a direct guide: a step is opened through "All steps" (or is already the page). Round 82: a
 *  page is one kitchen visit and can show several steps (the rise on the page of the action that ends it, the fridge on
 *  the shaping's page), so the row is the page that shows the step: each row is tried until the step is on screen. */
async function openStepTitled(page,title){
 const shown=page.locator(`section[data-guide-title="${title}"]`);
 if(await shown.isVisible())return;
 const sheet=page.getByRole('dialog');
 await page.locator('section[data-direct-step]:visible [data-all-steps]').tap();
 const rows=await sheet.locator('[data-sheet-row]').count();
 const named=sheet.locator('[data-sheet-row]').filter({hasText:title});
 if(await named.count()){await named.first().tap();if(await shown.isVisible())return;await page.locator('section[data-direct-step]:visible [data-all-steps]').tap();}
 for(let i=0;i<rows;i++){await sheet.locator('[data-sheet-row]').nth(i).tap();if(await shown.isVisible())return;await page.locator('section[data-direct-step]:visible [data-all-steps]').tap();}
 await page.keyboard.press('Escape');
}

// Round 114: on home the time and the step are two lines, "9:15pm" / "Next: Fold 1" ("Now: …" when due); My bakes is always one tap away under the card.
test.use({actionTimeout:20000,timezoneId:'Asia/Singapore',locale:'en-SG'});
function session(extra={}){
 const start=Date.parse('2026-11-20T10:00:00Z'),eat=Date.parse('2026-11-21T11:30:00Z');
 return {version:1,savedAt:start-48*H,tab:'simple',bakeType:'pizza',bakeName:'',styleKey:'neapolitan',numItems:6,itemWeight:250,pizzaDiameter:30,ovenType:'home_oven_standard',mixerType:'hand',yeastType:'instant',kitchenTemp:30,humidity:'humid',fridgeTemp:6,flourBlend:{flour1:'bread',flour2:null,ratio1:100},prefermentType:'none',prefermentFlourPct:20,prefOffsetH:0,prefGoesInFridge:false,flourInFridge:false,startTime:start,eatTime:eat,blocks:[],recipeGenerated:true,modeChosen:true,qtyChosen:true,flourChosen:true,prefermentChosen:true,customKitchenConfirmed:true,activeStep:99,advancedStep:99,highestStep:99,advancedHighestStep:99,setupOverview:false,activeTab:'plan',...extra};
}
const entryFor=(id,s,more={})=>({v:1,id,createdAt:s.savedAt,updatedAt:s.savedAt,bakeType:s.bakeType,styleKey:s.styleKey,bakeName:s.bakeName??'',numItems:s.numItems,itemWeight:s.itemWeight,kitchenTemp:s.kitchenTemp,eatTime:s.eatTime,session:s,rating:null,note:'',photoIds:[],accountEventId:null,...more});
const storageFor=(id,s,others=[])=>({bh_session_v1:JSON.stringify(s),bh_journal_v1:JSON.stringify([entryFor(id,s),...others]),bh_journal_current_v1:id});
async function install(page,storage,at){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([storage])=>{if(sessionStorage.getItem('r6-seeded'))return;sessionStorage.setItem('r6-seeded','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');for(const k in storage)localStorage.setItem(k,storage[k]);},[storage]);
}
async function reopen(page,at){await page.goto('about:blank');await page.clock.setFixedTime(new Date(at));await page.goto('/');}
const resume=async page=>{await answerMixFromHome(page);await page.locator(HOME_RESUME).tap();await answerMixInGuide(page);};

// Round 94 (owner design "A clear way back into the bake"): the brown card leads with the next step and its time
// ("6:00pm · Start Dough", "Now · Start Dough"), then the bake and its quantity; the dated "bake Sat 21 Nov" line is gone.
test('D1: under way, the home card says what is due, as the bar does; before the first step it names that step',async({page})=>{
 await install(page,storageFor('maya-6',session()),'2026-11-20T04:00:00Z');
 // Friday noon: before the first step, that step with its time, and the bake's name.
 await reopen(page,'2026-11-20T04:00:00Z');
 await expect(page.locator('[data-home-name]')).toContainText('Classic Neapolitan'); // round 68 (owner, item 08): the style names the bake
 await expect(page.locator('[data-home-time]')).toHaveText('6:00pm');
 await resume(page);
 // Round 78: Preparation opens on its first step (a preview); the bar names the bake there (one meaning per time).
 await expect(page.locator('[data-direct-title]:visible')).toHaveText('Start Dough');
 // The card reads the guide's own snapshot, as the home rows do: wait until the guide has saved it.
 await expect.poll(()=>page.evaluate(()=>Object.keys(localStorage).some(k=>k.endsWith(':plan')))).toBe(true);
 // 7:05pm: the mix's 45 minutes and 15 more have passed (round 118; Home asked after 15 minutes, mid-rest).
 await reopen(page,'2026-11-20T11:05:00Z');
 // Round 94: late and nothing recorded, the card asks (as Preparation's late question does).
 await expect(page.locator('[data-home-step], [data-home-aside]').filter({hasText:'Did you mix the dough?'})).toHaveCount(1); // round 126: beside a fold that is due
 await shot(page,'d1-home-now');
 // Round 111 (owner, 24 Dec 2026): Home asks until she answers, so Saturday's card would still ask; she answers here
 // ("as planned", `resume`), and the clock leads again: the bar says where the dough is (it read "Now: Start Dough").
 await resume(page);
 await expect(bar(page)).toContainText('Now: Fold 1') /* round 114: the line shows the next step; where the dough is stays in its spoken text */;
 // Saturday 10:00am, the balls in the fridge: the take-out is next, named by its action, on the card and the bar.
 // Round 59: the balls' time out of the fridge at 30 °C (1 h 45) puts the take-out at 5:45pm (was 5:15pm).
 await reopen(page,'2026-11-21T02:00:00Z');
 await expect(page.locator('[data-home-step]')).toHaveText(/^(Next|Now): Take the dough out of the fridge$/);await expect(page.locator('[data-home-time]')).toHaveText('5:45pm'); // round 94: the title of the page the tap opens
 await shot(page,'d1-home-next');
 await resume(page);
 // Round 43: the bar says where the dough is and when it comes out; the home card keeps naming the step.
 await expect(bar(page)).toContainText('Now: in the fridge · out at 5:45pm');
 // The fridge step's alarm says when and what for.
 const balls=page.locator('section[data-guide-title="Shaped dough into the fridge"]');
 // Round 50 (3): Friday is behind the baker and folds under its header; open it to read the fridge step.
 await openStepTitled(page,'Shaped dough into the fridge');
 await expect(balls).toContainText(/Set an alarm: .*5:45pm — take the dough out of the fridge/);
 await shot(page,'a10-alarm');
});

test('A2/A3/A1: the fold at its clock time with how to do it, one readiness cue, baking paper on a tray',async({page})=>{
 await install(page,storageFor('maya-6',session()),'2026-11-20T10:50:00Z');
 await reopen(page,'2026-11-20T10:50:00Z');
 await resume(page);
 const rise=page.locator('section[data-guide-title="Let the dough rise"]');
 // Round 46 (B): a wait never opens by itself (the next thing to do does); the baker opens it in place.
 // Round 46 (B): a wait never opens by itself; the baker opens it in place (round 50: once the landing has settled).
 await page.waitForTimeout(1500);
 await openStepTitled(page,'Let the dough rise');
 await expect(rise).toContainText(/\d{1,2}:\d{2}[ap]m — one set of stretch & folds/);
 await expect(rise).toContainText(/with a wet hand/i);
 await expect(rise).not.toContainText('After 15 min');
 await expect(rise).not.toContainText('half to three quarters');
 await expect(rise).not.toContainText('Do I really need the stretch');
 await shot(page,'a2-fold');
 const bake=page.locator('section[data-guide-title="Bake the pizzas"]');
 await page.locator('.bh-bake-navigator-trigger').tap();
 await page.getByRole('navigation',{name:'Your bake',exact:true}).getByRole('button').filter({has:page.getByText('Baking & serving',{exact:true})}).tap();
  // Round 81: Baking & serving is a direct guide; Next step › to the bake.
 for(let i=0;i<3&&!(await bake.isVisible());i++)await nextStep(page);
 await expect(bake).toContainText('baking paper');
 await shot(page,'a1-bake');
});

// Round 94 (owner design): ratings live in My bakes; home has no "<name> · Rate" rows (A7 superseded), and with upcoming
// work it offers no "Rate your last bake" either.
test('A6/A7: a baked, unrated bake is rated from My bakes, named as its Recipe; home shows no Rate row',async({page})=>{
 // Maya's bake is over (Sat), unrated; her next bake (Tue) is the one on screen.
 const next=session({startTime:Date.parse('2026-11-24T10:00:00Z'),eatTime:Date.parse('2026-11-25T11:30:00Z'),numItems:4});
 const done=session();
 await install(page,storageFor('maya-next',next,[entryFor('maya-sat',done)]),'2026-11-22T05:00:00Z');
 await reopen(page,'2026-11-22T05:00:00Z');
 await expect(page.locator('[data-home-primary]')).toBeVisible();
 await expect(page.locator('[data-live-rate]')).toHaveCount(0);
 // Round 110 (3.1, spec: "a finished, unrated bake stays on Home for 72 h"): with another bake under way, Saturday's
 // unrated bake keeps one way to its rating on Home, "My bakes · Rate your last bake" (it had none); still no
 // "<name> · Rate" row (round 94's design).
 await expect(page.locator('[data-home-row="rate"]')).toHaveCount(1);
 await expect(page.locator('[data-home-row="rate"]')).toHaveAccessibleName('Rate your last bake · Classic Neapolitan');
 await shot(page,'a7-rate-row');
 await page.getByRole('button',{name:'Menu',exact:true}).tap();await page.locator('#bakerhub-menu').getByRole('button',{name:'My bakes',exact:true}).tap();
 await page.locator('#bakerhub-menu [data-journal-entry="maya-sat"]').tap();
 const sheet=page.getByRole('dialog').first();
 await expect(sheet.locator('[data-rating-facts]')).toContainText('Classic Neapolitan');
 await expect(sheet).toContainText('Neapolitan');
 await shot(page,'a6-sheet');
 await sheet.locator('fieldset button[aria-pressed]').nth(3).tap();
 await reopen(page,'2026-11-22T05:10:00Z');
 await expect(page.locator('[data-live-rate]')).toHaveCount(0);
});

test('A13: Bake again of a Customized bake opens on its bake time, then the recipe',async({page})=>{
 const custom=session({tab:'custom'});
 await install(page,storageFor('maya-custom',custom),'2026-11-25T04:00:00Z');
 await reopen(page,'2026-11-25T04:00:00Z');
 await page.locator('[data-home-row="again"]').tap(); // round 94: "Bake again · Classic Neapolitan"
 await expect(page.getByText('How much dough?',{exact:true})).toHaveCount(0);
 // Round 34 (owner): the kitchen temperature is asked again first, last week's 30 °C preset; then the bake time.
 await expect(page.locator('[data-last-kitchen]')).toHaveText('Last time: 30°C');
 await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').tap();
 const create=page.locator('[data-rebake-generate]');
 await expect(create).toBeVisible();
 await shot(page,'a13-bake-time');
 await create.tap();
 await expect(page.locator('[data-bake-title]')).toBeVisible({timeout:20000});
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')).tab)).toBe('custom');
});
