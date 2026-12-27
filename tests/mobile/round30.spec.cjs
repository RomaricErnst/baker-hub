// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {nextStep}=require('./direct-bar.cjs'); // round 114: past a due step (the bar then holds only "Step done") through All steps
const {answerMixInGuide}=require('./answer-mix.cjs');

// 1 Dec 2026 round 30, EN and FR (times read in Asia/Singapore).
// 1. Pain au levain, starter on the counter, 20 °C, work 8:30–18:30 + Nights, planned Tue 1 Dec 10:00 for Wed 9 Dec
//    8:30pm. The plan (last feed Tue 8 Dec 7:00am, mix 7:00pm, fridge 11:00pm, shape Wed 6:30pm) also listed "Feed the
//    starter" Tue 1 Dec 8:45pm and an intermediate feed Wed 2 Dec 7:15am, a week early: feeds placed forward from now
//    that leave the last feed after the same rest the ladder reads without them change nothing, and are gone.
// 2. At 320 px no bar label is cut: the "Your bake" bar's next step keeps its time ("Ensuite : Pétrir · 17h00"),
//    Preparation's forward button fits (« Commencer → »), the Shopping list's is one line ("Preparation →").
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const forward=page=>page.locator('.bh-step-actions:visible [data-bh-forward]:visible');
const bar=page=>page.locator('.bh-step-actions:visible, [data-companion-action]:visible').last();
// Every visible bar label: the "Your bake" bar and the bottom bar's buttons. A label is cut when its text is wider than
// its box (an ellipsis), or a bottom-bar button wraps to a second line.
const cutLabels=page=>page.evaluate(()=>{
 const out=[];
 for(const el of document.querySelectorAll('.bh-bake-navigator-trigger, .bh-step-actions button, [data-companion-action] button, .bh-back-action, .bh-cta-one-line')){
  const r=el.getBoundingClientRect();if(!r.width||getComputedStyle(el).visibility==='hidden')continue;
  for(const e of [el,...el.querySelectorAll('*')]){
   if(e.closest('.bh-visually-hidden'))continue;const cs=getComputedStyle(e);if(cs.position==='absolute'&&cs.clip!=='auto')continue;
   if(e.clientWidth>0&&e.scrollWidth>e.clientWidth+1){out.push(`${(el.textContent||'').trim()} (${e.scrollWidth}/${e.clientWidth})`);break;}
  }
  // Round 47 (1): Preparation's "Next step: <step> · <time> ↓" may take two lines by design.
  if(el.tagName==='BUTTON'&&!el.classList.contains('bh-bake-navigator-trigger')&&!el.hasAttribute('data-prep-next')&&r.height>60)out.push('wraps: '+(el.textContent||'').trim());
 }
 return [...new Set(out)];
});
async function noCut(page,where){expect(await cutLabels(page),where).toEqual([]);}
async function start(page,at,lang,profile){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 if(profile)await page.addInitScript(p=>{if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);},JSON.stringify(profile));
 await page.goto(lang==='fr'?'/fr':'/');
}
async function generate(page,fr,bake,timeout=60000){
 const date=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
 await date.fill(bake);await date.blur();
 const go=page.getByRole('button',{name:fr?'Générer ma recette':'Generate my recipe',exact:true});
 await expect(go).toBeEnabled({timeout:30000});await go.tap();
 await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout}).toBe(true);
}
// Round 111 (owner, 24 Dec 2026): once the mix is late and unrecorded the bar stays on it until she answers; she answers
// once ("as planned"), and the next arrival follows the clock as these moments expect.
async function reopenAt(page,at){await page.clock.setSystemTime(new Date(at));await page.reload();await expect(page.locator('.bh-bake-navigator-trigger:visible')).toBeVisible();await page.waitForTimeout(800);
 if(await answerMixInGuide(page,{reload:true}))await expect(page.locator('.bh-bake-navigator-trigger:visible')).toBeVisible();}

// Round 114: the header's one button (page and bake) replaced the band under it; the next step and its time are on the bar's forward button, not in a green line.
for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 30 (${lang})`,()=>{
  test.use({locale:fr?'fr-FR':'en-GB'});

  test('1 + 2: the Wednesday loaf plans only the feeds it needs, and no bar label is cut',async({page})=>{
   test.setTimeout(300000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-01T10:00'),lang,{version:1,blockers:{sleep:{enabled:true,from:'23:00',to:'07:00'},work:{enabled:true,from:'08:30',to:'18:30'}}});
   await page.getByRole('button',{name:L('Bread & meals','Pain & repas'),exact:true}).tap();
   await page.getByRole('button',{name:/^(?:Pain au levain|Sourdough loaf)/}).first().tap();
   for(let i=0;i<8&&!(await page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true}).count());i++){
    const h=(await page.locator('h1').first().innerText()).trim();
    if(/warm|température/i.test(h))await page.getByRole('slider').first().fill('20');
    const counter=page.getByRole('button',{name:L('On the counter','Sur le plan de travail'),exact:true});
    if(/starter|levain/i.test(h)&&await counter.count())await counter.tap();
    await noCut(page,'setup: '+h);
    await page.locator('[data-bh-forward]:visible').first().tap();await page.waitForTimeout(300);
   }
   await generate(page,fr,'2026-12-09T20:30',180000);
   const s=await stored(page);
   expect(s.starterTimingValid).not.toBe(false);
   // Round 120 (B): at 20 °C, between two working days, the loaf now rises overnight on the counter with less starter (it
   // went into the fridge at bedtime, 27.5 %): the last feed at 8:15am before work, the mix in the evening.
   expect(s.startTime).toBe(SGT('2026-12-08T20:15'));expect(s.autoStarterPct).toBe(12.5);
   // Round 62 (refresh by rest): the starter, last fed 8 days before the last feed, gets two refreshes in free time the
   // two days before it (Sun 10:45pm, under the baker's own 23:00 night; Mon 6:30pm after work), then the last feed
   // before mixing Tue 8 Dec 8:15am; none a week early.
   const feeds=(s.starterEvents||[]).filter(e=>['refresh','intermediate_refresh','pre_mix'].includes(e.kind??e.type)).map(e=>+new Date(e.time));
   expect(feeds).toEqual([SGT('2026-12-06T22:45'),SGT('2026-12-07T18:30'),SGT('2026-12-08T08:15')]);
   const all=page.locator('[data-plan-all-steps]:visible');
   if(await all.count())await all.first().tap();
   const plan=await page.locator('[data-recipe-plan]').first().innerText();
   expect(plan).not.toMatch(L(/Wednesday 2 Dec|Tuesday 1 Dec/,/mercredi 2 déc|mardi 1 déc/));
   await noCut(page,'recipe');
   await page.screenshot({path:test.info().outputPath(`r30-loaf-plan-${lang}.png`),fullPage:true});
   // On to Preparation; the bar names the next step with its time, whatever the clock.
   await bar(page).getByRole('button').last().tap();await noCut(page,'shopping');
   await bar(page).getByRole('button').last().tap();
   await expect(page.locator('.bh-navigator-current')).toContainText(L('Preparation','Préparation'));
   // Round 78 (one meaning per time): on Preparation the green line names what follows the step read; the bar names the
   // bake, not a second "Next" with another time.
   await expect(page.locator('.bh-direct-bar [data-step-next] .bh-step-cta-line')).toBeVisible();
   await noCut(page,'preparation');
   for(const at of ['2026-12-08T06:30','2026-12-08T18:00','2026-12-09T18:00']){await reopenAt(page,SGT(at));await noCut(page,'preparation @'+at);}
   // Round 43: under way, the bar's Now line carries the time (it may wrap; the time is never cut).
   await expect(page.locator('.bh-navigator-current')).toContainText(L('8:00pm','20h00'));
   await page.screenshot({path:test.info().outputPath(`r30-loaf-prep-${lang}.png`)});
   expect(errors).toEqual([]);
  });

  test('2: pizza night, every bar from the Recipe to Baking & serving fits one line',async({page})=>{
   test.setTimeout(240000);
   await start(page,SGT('2026-12-01T10:00'),lang);
   await page.getByRole('button',{name:/^Pizza/}).first().tap();
   await page.getByRole('button',{name:fr?/napolitaine/i:/^Classic Neapolitan/}).first().tap();
   await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
   await noCut(page,'quantity');
   await forward(page).tap();await forward(page).tap();
   await generate(page,fr,'2026-12-02T19:00');
   await noCut(page,'recipe');
   await page.locator('[data-add-fillings]:visible').first().tap();await noCut(page,'pizzas');
   // Round 76: nothing picked, the Pizza menu goes on to Preparation; the Shopping list is the Recipe's named link.
   await bar(page).getByRole('button').first().tap();
   await expect(page.locator('.bh-navigator-current')).toContainText(L('Recipe','Recette'));
   await page.locator('[data-plan-cue-shop]:visible').tap();
   await expect(page.locator('.bh-navigator-current')).toContainText(L('Shopping list','Liste de courses'));
   await expect(page.locator('[data-shopping-next]:visible')).toHaveAccessibleName(L('Preparation','Préparation'));
   await noCut(page,'shopping');
   await bar(page).getByRole('button').last().tap();
   await expect(page.locator('.bh-navigator-current')).toContainText(L('Preparation','Préparation'));
   // Round 78 (one meaning per time): on Preparation the step's green line says what comes next; the bar names the bake
   // instead of a second "Next" with another time (noCut below still checks every bar label).
   await expect(page.locator('[data-navigator-when]:visible')).toHaveCount(0);
   await expect(page.locator('.bh-direct-bar [data-step-next] .bh-step-cta-line')).toBeVisible();
   // Round 60 (a): seven hours before Start Dough, Preparation's one button goes on to Baking & serving (the bar names
   // the step); within the hour it names it ("Go to: … ↓").
   // Round 65 (T1): the button names Start Dough ("Next: … ↓"), never Baking & serving before the oven.
   await expect(page.locator('.bh-direct-bar [data-step-next]:visible')).toHaveCount(1); // round 78: the direct guide's Next
   await expect(page.locator('[data-direct-oven]:visible')).toHaveCount(0);
   await noCut(page,'preparation');
   await page.screenshot({path:test.info().outputPath(`r30-pizza-prep-${lang}.png`)});
   for(const at of ['2026-12-01T17:20','2026-12-02T06:00','2026-12-02T16:00']){await reopenAt(page,SGT(at));await noCut(page,'preparation @'+at);}
   // Round 78: the bar's forward reads the next step; the last step (or the menu) leads to Baking & serving.
   for(let i=0;i<12&&!(await page.locator('[data-direct-oven]:visible').count());i++)await nextStep(page);
   await page.locator('[data-direct-oven]').tap();
   await expect(page.locator('.bh-navigator-current')).toContainText(L('Baking & serving','Cuisson & service'));
   await noCut(page,'baking & serving');
   // Round 102: a reload at the preheat's time with a dough page behind it on screen opens the due step, in Baking &
   // serving (the page last read was kept; this reload came before the walk to the oven).
   await page.locator('.bh-bake-navigator-trigger').first().tap();await page.getByRole('dialog').getByRole('button',{name:fr?/^Préparation/:/^Preparation/}).first().tap();
   await expect(page.locator('.bh-navigator-current')).toContainText(L('Preparation','Préparation'));
   await reopenAt(page,SGT('2026-12-02T18:20'));
   await expect(page.locator('.bh-navigator-current')).toContainText(L('Baking & serving','Cuisson & service'));
   await noCut(page,'baking & serving @2026-12-02T18:20');
  });
 });
}
