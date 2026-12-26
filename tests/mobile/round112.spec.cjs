// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const path=require('node:path');

// 24 Dec 2026, round 112 (CLAUDE.md). A: under a bread's bake time, one line says what the time means (in the oven, out,
// when it can be cut), and every slice time starts from the low end of the cooling. EN/FR; the suite's widths.
// R112_SHOTS=<dir> writes screenshots.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const SHOTS=process.env.R112_SHOTS;
const shot=async(page,name)=>{if(SHOTS)await page.screenshot({path:path.join(SHOTS,`${name}-${page.viewportSize().width}.png`)});};
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);}
const fwdB=page=>page.locator('.bh-batch-actions:visible [data-bh-forward]:visible');
/** Home → Bread → a style → its bake time, in Simple, with nothing else asked. */
async function breadAt(page,fr,name,bake){
 await page.clock.install({time:new Date(SGT('2026-12-24T10:00'))});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(p=>{if(location.protocol==='about:')return;localStorage.setItem('bh_pointers_v1','all');if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);},JSON.stringify({version:1,weekdayAsked:true}));
 await page.goto(fr?'/fr':'/');
 await page.getByRole('button',{name:fr?/^Pain/:/^Bread/}).first().tap();
 await page.getByRole('button',{name}).first().tap();
 await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
 await fwdB(page).first().tap();await fwdB(page).tap();
 // A levain bread asks where the starter is first.
 const counter=page.getByRole('button',{name:fr?/^Sur le plan de travail/:/^On the counter/});
 const field=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
 await expect(counter.or(field).first()).toBeVisible({timeout:20000});
 if(await counter.count()){await counter.tap();await fwdB(page).tap();await expect(field).toBeVisible({timeout:20000});}
 await expect(page.locator('[data-bread-ready]')).toHaveCount(0); // nothing before a time is chosen
 for(let i=0;i<4;i++){await page.waitForTimeout(300);await field.fill(bake);await field.blur();await page.waitForTimeout(300);if((await field.inputValue())===bake)break;}
}

// Round 114: Home's card and the bar name the step due, and the step asks: the Recipe has no question of its own.
for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test(`${lang}: A: a loaf's bake time says in the oven, out and warm slices; the Recipe says the same`,async({page})=>{
  test.setTimeout(150000);
  await breadAt(page,fr,L(/^Country bread/,/^Pain de campagne/),'2026-12-26T19:00');
  const line=page.locator('[data-bread-ready]');
  await expect(line).toBeVisible({timeout:30000});
  await expect(line.locator('[data-fit-level]')).toHaveText(L(/^(In the oven|Oven) 7:00pm · out 7:45pm · (warm slices from|warm slices|slice) 8:45pm$/,/^(Au four à|Four) 19h00 · sortie (à )?19h45 · tranches (tièdes dès |tièdes )?20h45$/));
  // Whole: it may break at 320 px, only between its phrases (one line in Chromium).
  expect(await line.evaluate(el=>el.scrollWidth>el.clientWidth+1)).toBe(false);
  expect(await line.locator('[data-fit-level] span').evaluateAll(els=>els.map(el=>new Set([...el.getClientRects()].map(r=>Math.round(r.top))).size))).toEqual([1,1,1]);
  await noOverflow(page);
  await line.evaluate(el=>el.scrollIntoView({block:'center'}));await shot(page,`A1-after-bake-time-${lang}`);
  await page.locator('[data-generate-recipe]').tap();
  await page.waitForTimeout(1200);
  const keep=page.locator('[data-decision-sheet] [data-simple-keep-all], [data-decision-sheet] [data-simple-keep]');
  if(await keep.count())await keep.first().tap();
  const answer=page.locator('[data-plan-bake] [data-plan-answer] [data-fit-level]');
  await expect(answer).toHaveText(L(/^(Warm slices from|Slice) ~8:45pm$/,/^Tranches (tièdes )?vers 20h45$/),{timeout:60000});
  await answer.scrollIntoViewIfNeeded();await noOverflow(page);await shot(page,`A2-after-recipe-${lang}`);
 });
 test(`${lang}: A: rye waits for the next day`,async({page})=>{
  test.setTimeout(150000);
  await breadAt(page,fr,L(/^Rye bread/,/^Pain de seigle/),'2026-12-26T19:00');
  await expect(page.locator('[data-bread-ready] [data-fit-level]')).toHaveText(L(/· slice the next day$/,/· à trancher le lendemain$/),{timeout:30000});
  await noOverflow(page);await page.locator('[data-bread-ready]').evaluate(el=>el.scrollIntoView({block:'center'}));await shot(page,`A1-after-rye-${lang}`);
 });
}

// ── B: baguettes in a hot kitchen (Thomas, 31 °C: mix Fri 8:00pm, shaped 9:15pm, out Sat 10:00am, bake noon) ──
const {HOME_RESUME}=require('./home-entry.cjs');
const {answerMixFromHome}=require('./answer-mix.cjs');
const S=t=>SGT(t);
const NIGHT={label:'Fri night',from:S('2026-12-25T23:00'),to:S('2026-12-26T07:00')};
const baguettes={version:1,tab:'simple',savedAt:S('2026-12-25T10:00'),bakeType:'bread',styleKey:'baguette',bakeName:'',numItems:3,itemWeight:320,ovenType:'standard_bread',mixerType:'hand',yeastType:'instant',kitchenTemp:31,humidity:'normal',fridgeTemp:6,flourBlend:{flour1:'bread',flour2:null,ratio1:100},flourChosen:false,prefermentType:'none',prefOffsetH:0,prefGoesInFridge:false,flourInFridge:false,startTime:S('2026-12-25T20:00'),eatTime:S('2026-12-26T12:00'),blocks:[NIGHT],recipeGenerated:true,modeChosen:true,qtyChosen:true,customKitchenConfirmed:true,activeStep:99,advancedStep:99,highestStep:99,advancedHighestStep:99,setupOverview:false,activeTab:'plan'};
async function install(page,session,at){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([s])=>{if(location.protocol==='about:'||sessionStorage.getItem('r112-seeded'))return;sessionStorage.setItem('r112-seeded','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');localStorage.setItem('bh_session_v1',s);},[JSON.stringify(session)]);
}
for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test(`${lang}: B: at 31 °C the oven and the poke test start together at 11:00, with what to do when it is ready early`,async({page})=>{
  test.setTimeout(120000);
  await install(page,baguettes,S('2026-12-26T10:03'));
  await page.goto(fr?'/fr':'/');
  await answerMixFromHome(page);
  await page.locator(HOME_RESUME).first().tap();
  const step=page.locator('section[data-direct-step]:visible').first();
  await expect(step).toContainText(L('From 11:00am, press a floured fingertip','À partir de 11h00, enfoncez un doigt fariné'),{timeout:20000});
  const early=step.getByText(L('Ready early? Back in the fridge until the oven is hot.','Prête plus tôt\u00a0? Remettez-la au frigo jusqu’à ce que le four soit chaud.'));
  await expect(early).toBeVisible();
  await noOverflow(page);await page.evaluate(()=>window.dispatchEvent(new Event('pointerdown')));await page.waitForTimeout(300);await early.evaluate(el=>el.scrollIntoView({block:'center'}));await page.waitForTimeout(300);await shot(page,`B1-after-take-out-${lang}`);
  // The Recipe: the preheat an hour before the bake; the take-out and the bake where they were.
  await page.locator('.bh-bake-navigator-trigger').first().tap();
  await page.getByRole('dialog').getByRole('button',{name:L(/^Recipe/,/^Recette/)}).first().tap();
  const row=k=>page.locator(`[data-recipe-plan]:visible li[data-key-time="${k}"]`);
  await expect(row('preheat')).toContainText(L('11:00am','11h00'),{timeout:20000});
  await expect(page.locator('[data-recipe-plan]:visible [data-plan-bake]')).toContainText(L('12:00pm','12h00'));
  await noOverflow(page);await row('preheat').evaluate(el=>el.scrollIntoView({block:'center'}));await shot(page,`B2-after-recipe-${lang}`);
 });
}

// ── C: the mix question's side effects ──
const toSection=async(page,re)=>{await page.locator('.bh-bake-navigator-trigger').first().tap();await page.getByRole('dialog').getByRole('button',{name:re}).first().tap();await page.waitForTimeout(700);};
const at=async(page,t,fr)=>{await page.goto('about:blank');await page.clock.setSystemTime(new Date(S(t)));await page.goto(fr?'/fr':'/');};
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
// Poolish Fri 7:00am, mix Fri 7:00pm, pizzas Sat 7:30pm (as round 110's poolish).
const poolish={...baguettes,tab:'custom',bakeType:'pizza',styleKey:'neapolitan',numItems:4,itemWeight:260,ovenType:'home_oven_steel',kitchenTemp:22,prefermentType:'poolish',prefermentFlourPct:30,prefermentChosen:true,prefOffsetH:12,startTime:S('2026-12-25T19:00'),eatTime:S('2026-12-26T19:30'),blocks:[]};
for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 const MIX=L('Did you mix the dough?','Avez-vous pétri la pâte\u00a0?'),POOLISH=L('Did you make the poolish?','Avez-vous préparé le poolish\u00a0?');
 test(`${lang}: C1, C2: the question holds through the shaping and the fridge-in, on Home and on the Recipe alike, and closes at the take-out`,async({page})=>{
  test.setTimeout(150000);
  await install(page,baguettes,S('2026-12-25T20:30'));
  await page.goto(fr?'/fr':'/');
  const step=page.locator('[data-home-primary] [data-home-step]').first(),card=page.locator('.bh-start-status');
  await expect(step).toHaveText(MIX,{timeout:20000});
  await page.locator(HOME_RESUME).first().tap();
  await expect(page.locator('[data-direct-title]:visible')).toHaveText(L('Start Dough','Pétrir la pâte'),{timeout:20000});
  await page.waitForTimeout(800);
  // 10:50pm: the fold, the shaping and the fridge-in are past; Home and the Recipe still ask the same question.
  await at(page,'2026-12-25T22:50',fr);
  await expect(step).toHaveText(MIX,{timeout:20000});
  await page.locator(HOME_RESUME).first().tap();
  await expect(page.locator('[data-direct-title]:visible')).toHaveText(L('Start Dough','Pétrir la pâte'),{timeout:20000});
  await toSection(page,L(/^Recipe/,/^Recette/));
  await expect(page.locator('[data-recipe-next]:visible')).toHaveAccessibleName(L(/^Start Dough · Now/,/^Pétrir.* · Maintenant/),{timeout:20000}); // round 114: the Recipe's button opens the step, which asks; no second card
  // The baker sees one question on every section (the guide's own copy is in the hidden, still mounted Preparation).
  const seen=page.getByText(L(/^Have you mixed the dough\?$/,/^Avez-vous pétri la pâte.\?$/)).filter({visible:true});
  await expect(seen).toHaveCount(0);
  await noOverflow(page);await shot(page,`C2-after-recipe-asks-${lang}`);
  for(const re of [L(/^Preparation/,/^Préparation/)]){await toSection(page,re);await expect(seen).toHaveCount(1,{timeout:20000});}
  // Sat 10:03am: out of the fridge. The question has closed on its own; nothing is recorded; every way in opens the take-out.
  await at(page,'2026-12-26T10:03',fr);
  await expect(step).toHaveText(L(/^((Now|Next): )?Take the (shaped )?dough out/,/^((Maintenant|Ensuite)\s:\s)?Sorti/),{timeout:20000});
  await shot(page,`C1-after-home-take-out-${lang}`);
  await page.locator(HOME_RESUME).first().tap();
  await expect(page.locator('[data-direct-title]:visible')).toHaveText(L(/^Take the shaped dough out/,/^Sortir les pâtons/),{timeout:20000});
  await expect(page.locator('.bh-bake-navigator-trigger').first()).toContainText(L('Now: Dough out',/Maintenant\s: Sortir/));
  await expect(page.locator('[data-mix-unanswered]')).toHaveCount(0);
  await toSection(page,L(/^Recipe/,/^Recette/));
  await expect(page.locator('[data-recipe-plan]:visible')).toBeVisible();await expect(card).toHaveCount(0);
  const s=await stored(page);expect(s.execution).toBeFalsy();expect(s.mixExecution).toBeFalsy();
  await noOverflow(page);
 });
 test(`${lang}: C3, C4: a poolish never recorded is asked about first, one question a tap; the answers are not ticks`,async({page})=>{
  test.setTimeout(150000);
  // Round 113: 8:05pm (it was 7:25pm): the mix of 7:00pm is late once its 40 minutes, plus 15, are over; ticked before that
  // it is on time, a tick like any other, never an answer to a late question.
  await install(page,poolish,S('2026-12-25T20:05'));
  await page.goto(fr?'/fr':'/');
  const card=page.locator('[data-home-primary]').first(),step=card.locator('[data-home-step]'),late=page.locator('[data-late-question]').filter({visible:true});
  await expect(step).toHaveText(POOLISH,{timeout:20000});
  await noOverflow(page);await shot(page,`C3-after-home-${lang}`);
  await card.tap();
  await expect(late).toHaveCount(1,{timeout:20000});
  await expect(late).toContainText(L('Have you made the poolish?',/Avez-vous préparé le poolish/));
  await expect(page.locator('[data-pref-ask]').filter({visible:true})).toHaveCount(0);
  await expect(page.locator('.bh-bake-navigator-trigger').first()).toContainText(L(/Now: .*[Pp]oolish/,/Maintenant\s: .*poolish/));
  await noOverflow(page);await shot(page,`C3-after-tap-${lang}`);
  await late.locator('[data-late-planned]').tap();
  await expect.poll(async()=>(await stored(page))?.execution?.method,{timeout:20000}).toBe('poolish');
  // Then the mix, and only the mix.
  await page.locator('[data-logo-home]').first().tap();
  await expect(step).toHaveText(MIX,{timeout:20000});
  await card.tap();
  await expect(page.locator('[data-direct-title]:visible')).toHaveText(L('Start Dough','Pétrir la pâte'),{timeout:20000});
  await expect(late).toHaveCount(1);await expect(late).toContainText(L('Have you mixed the dough?',/Avez-vous pétri la pâte/));
  await shot(page,`C3-after-then-mix-${lang}`);
  await late.locator('[data-late-planned]').tap();
  await expect.poll(async()=>(await stored(page))?.mixExecution?.answer,{timeout:20000}).toBe(true);
  expect((await stored(page)).execution.answer).toBe(true);
  await page.locator('[data-logo-home]').first().tap();
  await expect(card).toBeVisible({timeout:20000});
  await expect(step).not.toHaveText(MIX);await expect(step).not.toHaveText(POOLISH);
 });
}
