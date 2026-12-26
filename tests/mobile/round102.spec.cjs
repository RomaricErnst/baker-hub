// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {nextStep}=require('./direct-bar.cjs'); // round 114: past a due step (the bar then holds only "Step done") through All steps
const {answerMixFromHome}=require('./answer-mix.cjs');
const fs=require('node:fs'),path=require('node:path');
const {SGT}=require('./clock.cjs');

// 23 Dec 2026 round 102 (CLAUDE.md, round 102; owner: "always arrive at the right step"). Every way into the guide is one
// explicit arrival (`app/utils/guideArrival.ts`): the step the control named, else the due step; it always wins over the
// card last read. The label and the landing are one step. Cases of the round 100 persona review (verification, claims 1
// and 2) and of the WebKit CI failures of round 81/96:
//   1 Home's card within 30 minutes of the last look (folds 30 minutes apart): it opened "Fold 1 · Done";
//   2 through the logo;  3 with the Fillings tab last open;  4 a reload on a ticked card;
//   5 a return to the foreground after 10 minutes and after 2 hours (and B1.1: a step being read is not switched);
//   6 Baking & serving opens on Preheat (a tabletop oven; with pizzas chosen), 6× CPU throttle, the section opened at once;
//   7 the starter's take-out row;  8 two bakes under way.
// The classic Neapolitan of r73: Thu 17 Dec 8:00pm mix, folds 9:15pm and 9:45pm, shape 10:30pm, fridge 10:45pm,
// Fri 5:15pm take-out, 6:45pm preheat, 7:30pm bake. EN/FR, 320 and 390. Nothing here is recorded by a tap (rule A).
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const DAY=86400000,MIN=60000;
const fixture=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
const r73=fixture('r73-neapolitan.json');
const R73_ID='6a2cb125-bbda-41fa-b534-26049520eeae';
const SHOTS=process.env.R102_SHOTS;
const shot=async(page,name,lang)=>{if(SHOTS)await page.screenshot({path:path.join(SHOTS,`${name}-${lang}-${page.viewportSize().width}.png`)}).catch(()=>{});};
/** The fixture with another oven (the plan's preheat follows the oven). */
function withOven(ovenType,ovenConstruction){const st={...r73};const s=JSON.parse(st.bh_session_v1);s.ovenType=ovenType;s.ovenConstruction=ovenConstruction;st.bh_session_v1=JSON.stringify(s);return st;}
/** Seeds the storage once (a later visit keeps what the app saved) and opens the app at `at`. */
async function boot(page,{at,lang,state=r73}){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([st])=>{if(location.protocol==='about:'||localStorage.getItem('r102-seeded'))return;localStorage.setItem('r102-seeded','1');localStorage.setItem('bh_pointers_v1','all');for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},[state]);
 await page.goto(lang==='fr'?'/fr':'/');
}
/** A new visit at `at`: the page is left (its unload stamps "last seen"), the clock moves, home opens. */
async function visit(page,at,lang){await page.goto('about:blank');await page.clock.setSystemTime(new Date(at));await page.goto(lang==='fr'?'/fr':'/');}
const card=page=>page.locator('[data-home-primary]');
const title=page=>page.locator('[data-direct-title]:visible');
const trigger=page=>page.locator('.bh-bake-navigator-trigger').first();
/** The step home's card names ("Now · Fold 2" → "Fold 2"). */
async function cardStep(page){await expect(card(page)).toBeVisible({timeout:20000});return (await card(page).locator('[data-home-step]').innerText()).replace(/^(Next|Now|Ensuite|Maintenant)\s?:\s/,'');}
/** Taps home's card: the page it opens carries the step the card named. */
async function tapCard(page,want){const label=await cardStep(page);if(want)expect(label).toBe(want);await card(page).tap();await expect(title(page)).toHaveText(label,{timeout:20000});return label;}
async function toSection(page,re){await trigger(page).tap();await page.getByRole('dialog').getByRole('button',{name:re}).first().tap();}
/** What the baker has recorded: the session's facts and every guide tick. */
const recorded=page=>page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('bh_session_v1')||'{}');
 return JSON.stringify({ex:s.execution??null,mix:s.mixExecution??null,feeds:s.starterFeedRecords??null,ticks:Object.keys(localStorage).filter(k=>k.startsWith('bh_guide_done_v2')&&!/:(plan|open|view|steps|cook)/.test(k)).sort().map(k=>[k,localStorage.getItem(k)])});});
/** The app goes to the background, or comes back (the tab stays alive). */
const visibility=(page,state)=>page.evaluate(v=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>v});Object.defineProperty(document,'hidden',{configurable:true,get:()=>v==='hidden'});document.dispatchEvent(new Event('visibilitychange'));},state);
// CPU throttling is Chromium's (CDP); on WebKit the case runs unthrottled (the CI phone is slow enough).
async function throttle(page,rate){if(page.context().browser()?.browserType().name()!=='chromium')return;const cdp=await page.context().newCDPSession(page);await cdp.send('Emulation.setCPUThrottlingRate',{rate});}

// Round 114: on home the time and the step are two lines, "9:15pm" / "Next: Fold 1" ("Now: …" when due); My bakes is always one tap away under the card.
for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 const MIX=L('Start Dough','Pétrir la pâte'),FOLD1=L('Fold 1','Rabat 1'),FOLD2=L('Fold 2','Rabat 2'),PREHEAT=L('Preheat the oven','Préchauffer le four'),TAKEOUT=L('Take the dough out of the fridge','Sortir les pâtons');
 /** Thu 8:02pm: the card opens Start Dough, ticked; 9:16pm: Fold 1 read and ticked. The card last read is "Fold 1 · Done". */
 async function throughFold1(page){
  await boot(page,{at:SGT('2026-12-17T20:02'),lang});
  await tapCard(page,MIX);
  await page.locator('[data-step-done]:visible').first().tap();
  await page.clock.fastForward('01:14:00');
  await nextStep(page);
  await expect(title(page)).toHaveText(FOLD1);
  await page.locator('[data-fold-tick]:visible').first().tap();
  await expect(page.locator('[data-fold-tick][data-fold-done]:visible')).toHaveCount(1);
  await page.waitForTimeout(300);
 }

 test(`${lang} 1: home's card within 30 minutes of the last look opens the step it names, not the card last read`,async({page})=>{
  await throughFold1(page);
  const before=await recorded(page);
  // 9:45pm, 29 minutes after the last look: the second fold is due.
  await visit(page,SGT('2026-12-17T21:45'),lang);
  await tapCard(page,FOLD2);
  await expect(page.locator('[data-fold-tick][data-fold-done]:visible')).toHaveCount(0);
  expect(await recorded(page)).toBe(before);
  await shot(page,'1-fold2',lang);
  // Fold 2 ticked; 10:00pm: the card names a step ahead ("10:30pm · Divide and shape into balls") and opens it.
  await page.locator('[data-fold-tick]:visible').first().tap();
  await page.waitForTimeout(300);
  await visit(page,SGT('2026-12-17T22:00'),lang);
  expect(await tapCard(page)).not.toBe(FOLD2);
 });

 test(`${lang} 2: through the logo, the card opens the step it names`,async({page})=>{
  await throughFold1(page);
  // While the baker reads, the clock moves the bar, never the page (round 26, B1.1).
  await page.clock.fastForward('00:29:00');
  await expect(title(page)).toHaveText(FOLD1);
  await page.locator('[data-logo-home]').tap();
  await tapCard(page,FOLD2);
  // Again, the logo straight after the landing.
  await page.locator('[data-logo-home]').tap();
  await tapCard(page,FOLD2);
  await shot(page,'2-logo',lang);
 });

 test(`${lang} 3: with the Fillings tab last open, home's card opens the dough step it names`,async({page})=>{
  await boot(page,{at:SGT('2026-12-17T18:30'),lang});
  await tapCard(page,MIX);
  await toSection(page,fr?/^Recette/:/^Recipe/);
  await page.locator('[data-add-fillings]:visible').tap();
  const pizza=page.getByRole('group',{name:/^Margherita(?: · \d+)?$/});
  for(let i=0;i<2;i++)await pizza.getByRole('button',{name:/^\+/}).tap();
  await toSection(page,fr?/^Préparation/:/^Preparation/);
  const fillings=page.getByRole('button',{name:L('Fillings','Garnitures'),exact:true});
  await fillings.tap();
  await expect(fillings).toHaveAttribute('aria-pressed','true');
  await expect(title(page)).toHaveCount(0);
  await page.waitForTimeout(400);
  // Fri 5:16pm, a new visit: "Now · Take the dough out of the fridge".
  await visit(page,SGT('2026-12-18T17:16'),lang);
  // Round 111 (owner, 24 Dec 2026): the mix was never recorded, so Home asks about it first; she answers ("as planned")
  // and the card names the step the clock is on.
  await answerMixFromHome(page);
  await tapCard(page,TAKEOUT);
  await expect(page.getByRole('button',{name:L('Dough','Pâte'),exact:true})).toHaveAttribute('aria-pressed','true');
  await shot(page,'3-fillings',lang);
 });

 test(`${lang} 4: a reload on a ticked card opens the due step`,async({page})=>{
  await throughFold1(page);
  await page.clock.fastForward('00:29:00');
  await expect(title(page)).toHaveText(FOLD1);
  const before=await recorded(page);
  await page.reload();
  await expect(title(page)).toHaveText(FOLD2,{timeout:20000});
  expect(await recorded(page)).toBe(before);
  // A reload on the due step, or on a step read ahead, keeps it.
  await page.reload();
  await expect(title(page)).toHaveText(FOLD2,{timeout:20000});
  await nextStep(page);
  const ahead=(await title(page).innerText()).trim();
  expect(ahead).not.toBe(FOLD2);
  await page.waitForTimeout(300);
  await page.reload();
  await expect(title(page)).toHaveText(ahead,{timeout:20000});
 });

 test(`${lang} 5: back in the app after 10 minutes and after 2 hours: a ticked card is not kept; a step being read is`,async({page})=>{
  await throughFold1(page);
  // 9:35pm away, 9:45pm back (10 minutes): Fold 1 is ticked and Fold 2 is due.
  await page.clock.fastForward('00:19:00');
  await visibility(page,'hidden');
  await page.clock.fastForward('00:10:00');
  await visibility(page,'visible');
  await expect(title(page)).toHaveText(FOLD2,{timeout:20000});
  // Reading ahead (the next page), a 10-minute look away keeps the page (B1.1).
  await nextStep(page);
  const ahead=(await title(page).innerText()).trim();
  expect(ahead).not.toBe(FOLD2);
  await visibility(page,'hidden');
  await page.clock.fastForward('00:10:00');
  await visibility(page,'visible');
  await page.waitForTimeout(500);
  await expect(title(page)).toHaveText(ahead);
  // Back on Fold 2, ticked; 2 hours away: the due step (the dough went into the fridge at 10:45pm).
  await page.locator('[data-step-prev]:visible').tap();
  await expect(title(page)).toHaveText(FOLD2);
  await page.locator('[data-fold-tick]:visible').first().tap();
  await visibility(page,'hidden');
  await page.clock.fastForward('02:00:00');
  await visibility(page,'visible');
  await expect(title(page)).not.toHaveText(FOLD2,{timeout:20000});
  // The page is the one home's card names for this moment.
  const now=(await title(page).innerText()).trim();
  await page.locator('[data-logo-home]').tap();
  expect(await cardStep(page)).toBe(now);
  await shot(page,'5-return',lang);
 });

 test(`${lang} 6: Baking & serving opens on Preheat (a tabletop oven; with pizzas chosen), the section opened at once on a slow phone`,async({page})=>{
  test.setTimeout(180000);
  // The shape of round81.spec:140: home's card names Start Dough in Preparation; Baking & serving is opened at once.
  await throttle(page,6);
  await boot(page,{at:SGT('2026-12-17T18:30'),lang,state:withOven('pizza_oven','tabletop')});
  await expect(card(page)).toBeVisible({timeout:60000});
  await card(page).tap();
  await trigger(page).waitFor({timeout:60000});
  await toSection(page,fr?/^Cuisson/:/^Baking/);
  await expect(title(page)).toHaveText(PREHEAT,{timeout:60000});
  await page.waitForTimeout(1500);
  await expect(title(page)).toHaveText(PREHEAT);
  // The shape of round81.spec:155: pizzas chosen from the Recipe, then Baking & serving.
  await toSection(page,fr?/^Recette/:/^Recipe/);
  await page.locator('[data-add-fillings]:visible').tap({timeout:60000});
  const pizza=page.getByRole('group',{name:/^Margherita(?: · \d+)?$/});
  for(let i=0;i<2;i++)await pizza.getByRole('button',{name:/^\+/}).tap();
  await toSection(page,fr?/^Cuisson/:/^Baking/);
  await expect(title(page)).toHaveText(PREHEAT,{timeout:60000});
  await page.waitForTimeout(1500);
  await expect(title(page)).toHaveText(PREHEAT);
  // Preparation again: the step home named for it earlier is not served late; before the bake it opens the step last read.
  await toSection(page,fr?/^Préparation/:/^Preparation/);
  await expect(title(page)).toHaveText(MIX,{timeout:60000});
 });

 test(`${lang} 8: two bakes under way: each row opens its own bake on the step it names`,async({page})=>{
  // The fixture's bake (B: Start Dough Thu 8:00pm) and the same bake a day earlier (A: take-out Thu 5:15pm), A left in
  // Preparation five minutes ago on its fridge step.
  const shift=(value,delta)=>typeof value==='number'?(value>1.7e12&&value<1.9e12?value+delta:value)
   :typeof value==='string'?(/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(value)&&!Number.isNaN(Date.parse(value))?new Date(Date.parse(value)+delta).toISOString():value)
   :Array.isArray(value)?value.map(v=>shift(v,delta)):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).map(([k,v])=>[k,shift(v,delta)])):value;
  const NOW=SGT('2026-12-17T17:20'),A='r102-bake-a';
  const planKey=id=>`bh_guide_done_v2:{"bake":"${id}"}`;
  const entryB=JSON.parse(r73.bh_journal_v1)[0];
  const sessionA={...shift(JSON.parse(r73.bh_session_v1),-DAY),styleKey:'contemporary',activeTab:'guide'};
  const entryA={...shift(entryB,-DAY),id:A,styleKey:'contemporary',session:sessionA};
  const planA=shift(JSON.parse(r73[planKey(R73_ID)+':plan']),-DAY);
  const state={...r73,bh_journal_v1:JSON.stringify([entryB,entryA]),[planKey(A)+':plan']:JSON.stringify(planA),[planKey(A)+':plan:en']:JSON.stringify(planA),
   [planKey(A)+':open:view']:'4',[`bh_guide_seen_v1:{"bake":"${A}"}`]:String(NOW-5*MIN)};
  await boot(page,{at:NOW,lang,state});
  // A's take-out is due: the card. B's mix is ahead: a row.
  expect(await cardStep(page)).toBe(TAKEOUT);
  const row=page.locator(`[data-home-row][data-live-bake="${R73_ID}"]`);
  await expect(row).toBeVisible();
  await row.tap();
  await expect(title(page)).toHaveText(MIX,{timeout:20000});
  // Home again: A's card opens A on its take-out, not the fridge step it was left on.
  await page.locator('[data-logo-home]').tap();
  await tapCard(page,TAKEOUT);
  expect(await page.evaluate(()=>localStorage.getItem('bh_journal_current_v1'))).toBe(A);
  // And back to B from A's page: its row opens Start Dough.
  await page.locator('[data-logo-home]').tap();
  await expect(card(page)).toBeVisible({timeout:20000});
  await page.locator(`[data-live-bake="${R73_ID}"]`).first().tap();
  await expect(title(page)).toHaveText(MIX,{timeout:20000});
  await shot(page,'8-two-bakes',lang);
 });
}

// 7: the saved loaf of round 65, its starter in the fridge (America/Denver): the take-out Wed 9:45pm, the feed 10:45pm.
for(const [lang,locale] of [['en','en-GB'],['fr','fr-FR']]) test.describe(`${lang} starter`,()=>{
 test.use({locale,timezoneId:'America/Denver'});
 const fr=lang==='fr';
 test(`${lang} 7: the starter's take-out row opens the take-out, a display-only step`,async({page})=>{
  const st=fixture('r65-dana-loaf.json');
  const s=JSON.parse(st.bh_session_v1);s.starterLocation='fridge';st.bh_session_v1=JSON.stringify(s);
  const jj=JSON.parse(st.bh_journal_v1);for(const e of jj)if(e.session)e.session.starterLocation='fridge';st.bh_journal_v1=JSON.stringify(jj);
  for(const key of Object.keys(st))if(key.startsWith('bh_guide_done_v2:'))delete st[key];
  const feed=Date.parse('2026-12-23T22:45:00-07:00');
  const takeOut=fr?/Sortir le levain/:/Take (the )?starter out/;
  // 10:20pm: the take-out (9:45pm) is due, the feed is 25 minutes ahead. A first visit saves the guide's own pages.
  await boot(page,{at:feed-25*MIN,lang,state:st});
  for(let pass=0;pass<2;pass++){
   const label=await cardStep(page);
   expect(label).toMatch(takeOut);
   await card(page).tap();
   await expect(title(page)).toHaveText(label,{timeout:20000});
   await expect(page.locator('section[data-guide-step][data-guide-done="true"]')).toHaveCount(0);
   await visit(page,feed-(24-pass)*MIN,lang);
  }
  await shot(page,'7-take-out',lang);
 });
});
