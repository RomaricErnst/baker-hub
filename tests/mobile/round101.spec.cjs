// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {nextStep}=require('./direct-bar.cjs'); // round 114: past a due step (the bar then holds only "Step done") through All steps
const fs=require('node:fs'),path=require('node:path');
const {HOME_RESUME}=require('./home-entry.cjs');
const {pinClock,SGT}=require('./clock.cjs');

// 23 Dec 2026 round 101 (CLAUDE.md, round 101): trust blockers from the round 100 persona review, owner "Go".
// One case per fix, each failing on main: (1) baked-pizza counts survive a reload, Home and back, and a reopened tab;
// (2) closing the sign-in sheet (Close, Escape, the backdrop) ends the sign-in intent, so the wordmark reaches Home;
// (3) a tick on "Take starter out of the fridge" never becomes a tick on the feed; (4) a half-finished Customize writes
// no plan to the journal, and Home asks nothing about it; (5) Asleep stays applied when a too-close bake time moves;
// (6) Bake again bakes in the usual oven saved since; (7) the pizza path ends with "Rate this bake →"; (8) one notes
// field, in the rating sheet. EN/FR at 320 and 390. Shots: SHOTS=<dir>.
// Round 114: the step's one "Step done" is in the bottom bar (or at the step's end while it is ahead), so it is looked for on the page.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const journal=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_journal_v1')||'[]'));
const LANGS=[['en','en-GB'],['fr','fr-FR']];
const NOW=SGT('2026-12-24T10:00');      // Thursday morning
const BAKE='2026-12-25T19:30';          // Friday evening
const AT_BAKE=SGT('2026-12-25T19:35');  // five minutes into the bake
async function shot(page,name,lang){
  if(!process.env.SHOTS)return;
  fs.mkdirSync(process.env.SHOTS,{recursive:true});
  await page.screenshot({path:path.join(process.env.SHOTS,`${name}-${lang}-${page.viewportSize().width}.png`)});
}
async function open(page,at,lang,seed){
  await pinClock(page,at);
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  if(seed)await page.addInitScript(([st])=>{if(sessionStorage.getItem('seeded'))return;sessionStorage.setItem('seeded','1');localStorage.clear();for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},[seed]);
  await page.goto(lang==='fr'?'/fr':'/');
}
const fresh=(page,at,lang,profile={version:1,weekdayAsked:true})=>open(page,at,lang,{bh_pointers_v1:'all',bh_profile_v1:JSON.stringify(profile)});
/** A second visit: a new tab of the same browser at `at` (the phone reopened later). */
async function reopen(page,at,lang){
  const next=await page.context().newPage();
  await page.close();
  await open(next,at,lang);
  return next;
}
/** Simple's steps up to the bake-time question of a Classic Neapolitan. */
async function toBakeTime(page,fr){
  await page.getByRole('button',{name:'Pizza',exact:true}).tap();
  await page.getByRole('button',{name:fr?'Napolitaine classique':'Classic Neapolitan',exact:true}).tap();
  await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
  await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').first().tap();
  await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').tap();
  return page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
}
async function generate(page,fr){
  await page.getByRole('button',{name:fr?'Générer ma recette':'Generate my recipe',exact:true}).tap();
  await page.waitForTimeout(800);
  const keep=page.locator('[data-decision-sheet] [data-simple-keep-all], [data-decision-sheet] [data-simple-keep]');
  if(await keep.count())await keep.first().tap();
  await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
}
/** Classic Neapolitan through Simple to its recipe: 4 balls, bake Fri 25 Dec 7:30pm. */
async function neapolitan(page,fr){
  const time=await toBakeTime(page,fr);
  await time.fill(BAKE);await time.blur();
  await generate(page,fr);
}
async function pick(page,n){
  await page.locator('[data-add-fillings]:visible').tap();
  const plus=page.getByRole('group').getByRole('button',{name:/^\+/});
  await plus.first().waitFor();
  for(let i=0;i<n;i++){const b=plus.nth(i);await b.scrollIntoViewIfNeeded();await b.tap();await page.waitForTimeout(120);}
  await page.evaluate(()=>window.scrollTo(0,0));
  await expect.poll(async()=>Object.keys((await stored(page))?.pizzaParty?.qtys??{}).length,{timeout:15000}).toBe(n);
}
async function section(page,re){
  await page.locator('.bh-bake-navigator-trigger').first().tap();
  await page.getByRole('navigation',{name:/^(Your bake|Votre fournée)$/}).locator('button').filter({hasText:re}).first().tap();
  await page.waitForTimeout(600);
}
/** Into the bake from Home (the brown card), when Home shows. */
async function enter(page){
  const card=page.locator(HOME_RESUME).first(),bar=page.locator('.bh-bake-navigator-trigger').first();
  await expect(card.or(bar).first()).toBeVisible({timeout:20000});
  if(await card.isVisible().catch(()=>false))await card.tap();
  await expect(bar).toBeVisible({timeout:20000});
  await page.waitForTimeout(500);
}
/** Baking & serving › My pizzas (the cards page). */
async function cards(page){
  if(!(await page.locator('[data-cards-grid]:visible').count())){
    await section(page,/Cuisson|Baking/);
    for(let i=0;i<8&&!(await page.locator('[data-cook-pizzas]:visible').count())&&!(await page.locator('[data-cards-grid]:visible').count());i++){if(!await page.locator('.bh-direct-bar [data-step-next]').count())break;await nextStep(page);await page.waitForTimeout(250);}
    if(!(await page.locator('[data-cards-grid]:visible').count()))await page.locator('[data-cook-pizzas]:visible').tap();
  }
  await page.locator('[data-cards-grid]:visible').waitFor();
  await page.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(400);
}
/** Marks one more pizza baked on the card at `index`. */
async function bakeOne(page,fr,index=0){
  await page.locator('[data-pizza-card]:visible').nth(index).tap();
  await page.getByRole('button',{name:fr?'Une pizza cuite de plus':'One more baked',exact:true}).tap();
  await page.getByRole('button',{name:fr?'Fermer':'Close',exact:true}).first().tap();
  await page.waitForTimeout(300);
}
const bakedSum=async page=>Object.values((await stored(page))?.pizzaParty?.bakedQtys??{}).reduce((a,b)=>a+b,0);
const counter=(page,fr,n,of)=>expect(page.locator('[data-baked-count]:visible')).toHaveText(fr?`${n} sur ${of} cuite${of>1?'s':''}`:`${n} of ${of} baked`);

for(const [lang,locale] of LANGS) test.describe(lang,()=>{
  test.use({locale});
  const fr=lang==='fr';
  test.setTimeout(150000);

  test('1: baked-pizza counts survive a reload, Home and back, and a reopened tab',async({page})=>{
    await fresh(page,NOW,lang);
    await neapolitan(page,fr);await pick(page,2);
    await cards(page);await bakeOne(page,fr);
    await counter(page,fr,1,2);
    await expect.poll(()=>bakedSum(page)).toBe(1);
    // A reload: the count is on the page and stays in the bake once the page has saved again.
    await page.reload();await enter(page);await cards(page);
    await counter(page,fr,1,2);
    await page.waitForTimeout(2500);
    expect(await bakedSum(page)).toBe(1);
    await shot(page,'1-counter-after-reload',lang);
    // Home (the wordmark) and back.
    await page.locator('[data-logo-home]').tap();
    await expect(page.locator('[data-home-primary]')).toBeVisible({timeout:20000});
    await enter(page);await cards(page);
    await counter(page,fr,1,2);
    await bakeOne(page,fr,1);
    await counter(page,fr,2,2);
    // The reopened page is built from what is stored: wait for the second count to be saved, as after the first (WebKit 320 reopened before the save).
    await expect.poll(()=>bakedSum(page)).toBe(2);
    // The phone reopened later: both counts, the picks and the bake itself.
    const later=await reopen(page,NOW+3600000,lang);
    await enter(later);await cards(later);
    await counter(later,fr,2,2);
    await later.waitForTimeout(2500);
    const s=await stored(later);
    expect(Object.values(s.pizzaParty.bakedQtys).reduce((a,b)=>a+b,0)).toBe(2);
    expect(Object.keys(s.pizzaParty.qtys)).toHaveLength(2);
    expect(s.recipeGenerated).toBe(true);
  });

  // Round 123 (p4, three runs): "1 of 2 baked" on Home opens the pizzas, not the guide.
  test('123: Home in the middle of the service opens the pizzas',async({page})=>{
    await fresh(page,NOW,lang);
    await neapolitan(page,fr);await pick(page,2);
    const party=await reopen(page,AT_BAKE,lang);
    await enter(party);await cards(party);await bakeOne(party,fr);
    await expect.poll(()=>bakedSum(party)).toBe(1);await party.waitForTimeout(2500);
    await party.locator('[data-logo-home]').tap();
    const card=party.locator('[data-home-primary]');
    await expect(card).toContainText(fr?'1 sur 2 cuites':'1 of 2 baked',{timeout:20000});
    await card.tap();
    await expect(party.locator('[data-cards-grid]:visible')).toBeVisible({timeout:20000});
    await counter(party,fr,1,2);
    // The same after the phone was put away.
    const later=await reopen(party,AT_BAKE+20*60000,lang);
    const logo=later.locator('[data-logo-home]:visible').first(),home=later.locator('[data-home-primary]').first();
    await expect(logo.or(home).first()).toBeVisible({timeout:20000});if(!await home.isVisible())await logo.tap();
    await home.tap();
    await expect(later.locator('[data-cards-grid]:visible')).toBeVisible({timeout:20000});
  });

  test('2: closing the sign-in sheet ends the sign-in intent; the wordmark reaches Home',async({page})=>{
    await fresh(page,NOW,lang);
    await neapolitan(page,fr);await pick(page,1);
    await cards(page);await bakeOne(page,fr);
    const intent=()=>page.evaluate(()=>sessionStorage.getItem('bh_auth_intent'));
    // Round 108: Save is the header's alone on the Mes pizzas end screen (the end block's own Save is gone).
    await expect(page.getByRole('region',{name:fr?'Fin du service des pizzas sélectionnées':'Finish serving selected pizzas',exact:true}).getByRole('button',{name:fr?'Enregistrer':'Save',exact:true})).toHaveCount(0);
    // Round 114: "Keep in my account" is Menu's first row (it was the header's Save).
    const menu=page.locator('#bakerhub-menu');
    const ask=async()=>{await page.locator('.bh-header-menu').tap();await menu.locator('[data-keep-account]').getByRole('button').tap();await expect(menu).toBeVisible();await expect.poll(intent).toBe('save');expect(await intent()).toBe('save');};
    // Close.
    await ask();
    await menu.getByRole('button',{name:fr?'Fermer':'Close',exact:true}).first().tap();
    await expect(menu).toHaveCount(0);
    expect(await intent()).toBeNull();
    // Escape.
    await ask();
    await page.keyboard.press('Escape');
    await expect(menu).toHaveCount(0);
    expect(await intent()).toBeNull();
    // A tap beside the sheet.
    await ask();
    const box=await menu.boundingBox();
    await page.touchscreen.tap(Math.max(4,box.x-12),200);
    await expect(menu).toHaveCount(0);
    expect(await intent()).toBeNull();
    // Home is in reach again, and the bake waits behind its card.
    await page.locator('[data-logo-home]').tap();
    await expect(page.locator('[data-home-primary]')).toBeVisible({timeout:20000});
    await expect(page.locator('.bh-bake-navigator-trigger:visible')).toHaveCount(0);
  });

  test('4: a half-finished Customize writes no plan to the journal; Home asks nothing about it',async({page})=>{
    const sunday=SGT('2026-12-20T19:00');
    await fresh(page,sunday,lang);
    await page.getByRole('button',{name:fr?'Pain & repas':'Bread & meals',exact:true}).tap();
    await page.getByRole('button',{name:/^(?:Pain au levain|Sourdough loaf)$/}).tap();
    await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
    const forward=page.locator('.bh-step-actions:visible [data-bh-forward]:visible, .bh-batch-actions:visible [data-bh-forward]:visible').first();
    await forward.tap();await forward.tap();
    await page.getByRole('button',{name:fr?'Au réfrigérateur':'In the fridge',exact:true}).tap();
    await forward.tap();
    const time=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
    await time.fill('2026-12-23T20:00');await time.blur();
    const gen=page.getByRole('button',{name:fr?'Générer ma recette':'Generate my recipe',exact:true});
    await expect(gen).toBeEnabled({timeout:30000});
    await generate(page,fr);
    await page.waitForTimeout(2500);
    const accepted=(await journal(page))[0].session;
    expect(accepted.protocolStale).not.toBe(true);
    // Edit choices › Customize, one change, not finished.
    await page.getByRole('button',{name:fr?'Modifier mes choix':'Edit choices',exact:true}).first().tap();
    await page.getByRole('button',{name:fr?/^Personnaliser( · | ma recette)/:/^Customize( · | my bake)/}).first().tap();
    await expect.poll(async()=>(await stored(page))?.tab,{timeout:15000}).toBe('custom');
    // Round 117 (W2): opening Customize alone changes nothing; another way of kneading does.
    await page.locator('.bh-step-actions:visible [data-bh-forward]:visible').first().tap();
    await page.getByRole('button',{name:fr?/^Robot pâtissier/:/^Stand mixer/}).first().tap();
    // Preparation, from the "Your bake" bar: the stale card, no guide.
    await section(page,fr?/^Préparation/:/^Preparation/);
    await expect.poll(async()=>(await stored(page))?.protocolStale,{timeout:15000}).toBe(true);
    await shot(page,'4-stale-preparation',lang);
    await page.waitForTimeout(2500);
    const entry=(await journal(page))[0];
    expect(entry.session.protocolStale).not.toBe(true);
    expect(entry.session.startTime).toBe(accepted.startTime);
    // Round 117: Customize alone keeps the plan valid, so the entry may say Custom (as a yeast dough's does); the plan is the accepted one.
    expect(entry.session.mixerType).toBe(accepted.mixerType);expect(entry.session.starterEvents).toEqual(accepted.starterEvents);
    // The phone reopened a little later: Home names the accepted plan's step and asks nothing.
    const later=await reopen(page,sunday+20*60000,lang);
    const card=later.locator('[data-home-primary]');
    await expect(card).toBeVisible({timeout:20000});
    await expect(card).not.toHaveAttribute('data-live-ask','mix');
    await expect(later.getByText(fr?/Avez-vous pétri la pâte/:/Did you mix the dough/)).toHaveCount(0);
    await shot(later,'4-home',lang);
  });

  test('5: Asleep stays applied when a too-close bake time moves',async({page})=>{
    const sunday=SGT('2026-12-20T09:00');
    await fresh(page,sunday,lang);
    const time=await toBakeTime(page,fr);
    await time.fill('2026-12-20T11:00');await time.blur();
    const asleep=page.locator('[data-busy-chip="sleep"]:visible').first();
    await expect(asleep).toHaveAttribute('aria-pressed','true');
    expect((await stored(page))?.blocks??[]).toHaveLength(0);
    // Moved to Tuesday evening: two nights lie before it, and they are busy.
    await time.fill('2026-12-22T19:00');await time.blur();
    await expect(asleep).toHaveAttribute('aria-pressed','true');
    await expect.poll(async()=>((await stored(page))?.blocks??[]).filter(b=>/ night$/.test(b.label)).length,{timeout:15000}).toBe(2);
    await shot(page,'5-asleep-kept',lang);
    await generate(page,fr);
    expect(((await stored(page)).blocks??[]).filter(b=>/ night$/.test(b.label)).length).toBe(2);
  });

  test('6: Bake again bakes in the usual oven saved since',async({page})=>{
    await fresh(page,NOW,lang);
    await neapolitan(page,fr);
    await expect.poll(async()=>(await journal(page)).length).toBe(1);
    expect((await stored(page)).ovenType).toBe('home_oven_standard');
    // After the bake the baker saves a usual oven; the next week they bake again.
    await page.evaluate(()=>{const p=JSON.parse(localStorage.getItem('bh_profile_v1'));localStorage.setItem('bh_profile_v1',JSON.stringify({...p,ovenTypePizza:'pizza_oven'}));});
    const later=await reopen(page,SGT('2026-12-26T10:00'),lang);
    await later.getByRole('button',{name:'Menu',exact:true}).tap();
    await later.locator('#bakerhub-menu').getByRole('button',{name:fr?'Mes fournées':'My bakes',exact:true}).tap();
    await later.locator('#bakerhub-menu [data-journal-entry]').first().tap();
    await later.getByRole('dialog',{name:fr?'Fournée du journal':'Bake journal entry'}).getByRole('button',{name:fr?/^Refaire la semaine suivante/:/^Bake again next week/}).tap();
    await expect(later.getByLabel(fr?'Nombre de pizzas':'Number of pizzas',{exact:true})).toBeVisible();
    await expect.poll(async()=>(await stored(later))?.ovenType,{timeout:15000}).toBe('pizza_oven');
    // On to the bake time, which says where it bakes.
    const forward=later.locator('.bh-step-actions:visible [data-bh-forward]:visible, .bh-batch-actions:visible [data-bh-forward]:visible').first();
    await forward.tap();
    if(await later.locator('[data-kitchen-slider]:visible').count())await forward.tap();
    await expect(later.locator('[data-usual-oven-text]:visible')).toHaveText(fr?'Cuisson dans votre four à pizza':'Baking in your pizza oven');
    await shot(later,'6-bake-again-usual-oven',lang);
  });

  test('7 and 8: the pizza path ends with "Rate this bake →"; one notes field, in the rating sheet',async({page})=>{
    await fresh(page,NOW,lang);
    await neapolitan(page,fr);await pick(page,2);
    // Before the bake time: no rating yet.
    await cards(page);
    await expect(page.locator('[data-guide-rate]:visible')).toHaveCount(0);
    // At the bake: the bar's right button, as on the bread path.
    const bake=await reopen(page,AT_BAKE,lang);
    await enter(bake);await cards(bake);
    await bakeOne(bake,fr);
    // Round 110 (3.2): with pizzas chosen the rating is offered once the last one is marked baked (it was the screen's
    // brown button from the bake time on, with one of two baked).
    await expect(bake.locator('[data-guide-rate]:visible')).toHaveCount(0);
    await bakeOne(bake,fr,1);
    const rate=bake.locator('.bh-bottom-actions:visible [data-guide-rate], [data-guide-rate]:visible').first();
    await expect(rate).toBeVisible();
    await expect(rate).toHaveAccessibleName(fr?'Noter cette fournée →':'Rate this bake →');
    const rb=await rate.boundingBox(),back=await bake.locator('[data-cook-back]:visible').boundingBox();
    expect(rb.height).toBeGreaterThanOrEqual(44);
    expect(Math.abs(rb.y-back.y)).toBeLessThan(12);expect(rb.x).toBeGreaterThan(back.x);
    expect(await bake.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
    // One brown button: Save and Share step back.
    const brown=await bake.evaluate(()=>[...document.querySelectorAll('button')].filter(b=>{const r=b.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(b).backgroundColor==='rgb(107, 68, 35)'&&!b.closest('[role=dialog]');}).map(b=>b.getAttribute('aria-label')||b.textContent));
    expect(brown).toHaveLength(1);
    // The end of the bake has no second notes box.
    await expect(bake.getByRole('textbox',{name:fr?'Mes notes pour la prochaine fois':'Notes for next time',exact:true})).toHaveCount(0);
    await bake.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
    await shot(bake,'7-pizza-end-rate',lang);
    await rate.tap();
    const sheet=bake.getByRole('dialog',{name:fr?'Fournée du journal':'Bake journal entry'});
    await expect(sheet).toBeVisible();
    await expect(sheet.getByText(fr?'Comment s’est passée votre cuisson ?':'How did it turn out?')).toBeVisible();
    // Nothing was recorded by the tap.
    expect((await journal(bake))[0].rating).toBeNull();
    const notes=sheet.getByRole('textbox',{name:fr?'Mes notes pour la prochaine fois':'Notes for next time',exact:true});
    const text=fr?'Moins de sel.':'Less salt.';
    await notes.fill(text);
    await notes.blur(); // round 114: the note is kept as it is written; no Save button
    await expect.poll(async()=>(await journal(bake))[0].note).toBe(text);
    await expect.poll(async()=>(await stored(bake)).resultNotes,{timeout:10000}).toBe(text);
    await notes.scrollIntoViewIfNeeded();
    await shot(bake,'8-notes-rating-sheet',lang);
    await bake.waitForTimeout(2500);
    expect((await journal(bake))[0].note).toBe(text);
    // A bake saved with both older texts shows both, the rating sheet's second; Bake again reads the same.
    const two=fr?['Pâte un peu collante.','Four plus chaud.']:['Dough a bit sticky.','Hotter oven.'];
    const store=await bake.evaluate(()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)])));
    const all=JSON.parse(store.bh_journal_v1);all[0].session.resultNotes=two[0];all[0].note=two[1];store.bh_journal_v1=JSON.stringify(all);
    const s=JSON.parse(store.bh_session_v1);s.resultNotes=two[0];store.bh_session_v1=JSON.stringify(s);
    const context=bake.context();await bake.close();
    const old=await context.newPage();
    await pinClock(old,SGT('2026-12-26T10:00'));
    await old.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
    await old.addInitScript(([st])=>{if(sessionStorage.getItem('seeded2'))return;sessionStorage.setItem('seeded2','1');localStorage.clear();for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},[store]);
    await old.goto(fr?'/fr':'/');
    await old.getByRole('button',{name:'Menu',exact:true}).tap();
    await old.locator('#bakerhub-menu').getByRole('button',{name:fr?'Mes fournées':'My bakes',exact:true}).tap();
    await old.locator('#bakerhub-menu [data-journal-entry]').first().tap();
    const oldSheet=old.getByRole('dialog',{name:fr?'Fournée du journal':'Bake journal entry'});
    await expect(oldSheet.getByRole('textbox',{name:fr?'Mes notes pour la prochaine fois':'Notes for next time',exact:true})).toHaveValue(two.join('\n'));
    await oldSheet.getByRole('button',{name:fr?/^Refaire la semaine suivante/:/^Bake again next week/}).tap();
    const last=old.locator('[data-previous-note]:visible').first();
    await expect(last).toContainText(two[0]);await expect(last).toContainText(two[1]);
    await shot(old,'8-last-time',lang);
  });
});

// (3) The saved loaf of round 65, its starter in the fridge (America/Denver): the take-out Wed 9:45pm, the feed 10:45pm.
for(const [lang,locale] of LANGS) test.describe(`${lang} starter`,()=>{
  test.use({locale,timezoneId:'America/Denver'});
  const fr=lang==='fr';
  test('3: a tick on "Take starter out of the fridge" never becomes a tick on the feed',async({page})=>{
    test.setTimeout(120000);
    const st=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','r65-dana-loaf.json'),'utf8'));
    const s=JSON.parse(st.bh_session_v1);s.starterLocation='fridge';st.bh_session_v1=JSON.stringify(s);
    const jj=JSON.parse(st.bh_journal_v1);for(const e of jj)if(e.session)e.session.starterLocation='fridge';st.bh_journal_v1=JSON.stringify(jj);
    for(const key of Object.keys(st))if(key.startsWith('bh_guide_done_v2:'))delete st[key];
    const feed=Date.parse('2026-12-23T22:45:00-07:00');
    await open(page,feed-25*60000,lang,{...st,bh_pointers_v1:'all'});
    await enter(page);
    if(!(await page.locator('section[data-guide-step]:visible').count()))await section(page,fr?/^Préparation/:/^Preparation/);
    const takeOut=fr?/Sortir le levain/:/Take (the )?starter out/;
    const open1=page.locator('section[data-guide-step][data-direct-step]:visible').first();
    await expect(open1).toBeVisible({timeout:20000});
    // (Which step the guide opens on is round 102's; the take-out is the page before the feed.)
    if(!takeOut.test(await open1.getAttribute('data-guide-title')??''))await page.locator('[data-step-prev]:visible').tap();
    await expect(open1).toHaveAttribute('data-guide-title',takeOut,{timeout:20000});
    await page.getByRole('checkbox',{name:fr?'Étape faite':'Step done',exact:true}).click(); // round 114: once done it reads "Done · Undo"
    await expect(open1).toHaveAttribute('data-guide-done','true');
    await page.waitForTimeout(800);
    // Five minutes after the feed's time the take-out has left the list. Its tick goes with it.
    const later=await reopen(page,feed+5*60000,lang);
    await enter(later);
    if(!(await later.locator('section[data-guide-step]').count()))await section(later,fr?/^Préparation/:/^Preparation/);
    await later.locator('section[data-guide-step]').first().waitFor({state:'attached',timeout:20000});
    await later.waitForTimeout(1500);
    const done=await later.evaluate(()=>[...document.querySelectorAll('section[data-guide-step][data-guide-done="true"]')].map(el=>el.getAttribute('data-guide-title')));
    expect(done.filter(title=>!takeOut.test(title??''))).toEqual([]);
    const titles=await later.evaluate(()=>[...document.querySelectorAll('section[data-guide-step]')].map(el=>el.getAttribute('data-guide-title')));
    expect(titles.some(title=>/Feed|Rafraîchi/i.test(title??''))).toBe(true);
    await shot(later,'3-feed-not-ticked',lang);
  });
});
