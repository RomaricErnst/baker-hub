// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {answerMixFromHome}=require('./answer-mix.cjs');
const fs=require('node:fs'),path=require('node:path');

// 26 Dec 2026, round 114 (CLAUDE.md): the approved v4 design in the app. Its numbered points and v4's ten tasks, EN/FR at
// the suite's widths: brown is the thing to do now, one place for "Step done", two bakes, the menu, the lists, My bakes.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SG=s=>Date.parse(s+'+08:00');
const fixture=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
const shift=(v,ms)=>JSON.parse(JSON.stringify(v),(k,x)=>typeof x==='number'&&x>1.6e12&&x<2.2e12?x+ms:x);
const planKey=id=>'bh_guide_done_v2:'+JSON.stringify({bake:id})+':plan';
const DUE='2026-12-24T17:32';// the pizza's Start Dough is Thu 5:30pm
/** The pizza of the design's samples (4 × 260 g, 3 pizzas chosen, bake Fri 7:30pm), with other bakes beside it. */
function seed(lang,{loafAt,past=false,draft=false}={}){
 const s=fixture(`r114-pizza-${lang}.json`),base=JSON.parse(s.bh_journal_v1)[0],rows=[base];
 if(loafAt){const f=fixture('r113-loaf.json'),e=JSON.parse(f.bh_journal_v1)[0],plan=JSON.parse(Object.entries(f).find(([k])=>k.endsWith(':plan'))[1]);
  const first=plan.steps.filter(x=>x.at).map(x=>x.at).sort((a,b)=>a-b)[0],ms=loafAt-first,loaf=shift(e,ms);loaf.id='loaf';loaf.rating=null;loaf.session={...loaf.session,bakedDone:false};
  rows.push(loaf);for(const k of ['',':'+lang])s[planKey('loaf')+k]=JSON.stringify(shift({...plan,steps:plan.steps.map(x=>({...x,done:false}))},ms));}
 if(past)rows.push(Object.assign(shift(base,-7*864e5),{id:'old',rating:null,note:'',session:{...shift(base,-7*864e5).session,bakedDone:true}}));
 if(draft){s.bh_session_v1=JSON.stringify({...base.session,recipeGenerated:false,eatTime:null,savedAt:SG('2026-12-24T13:00')});delete s.bh_journal_current_v1;}
 s.bh_journal_v1=JSON.stringify(rows);s.bh_pointers_v1='all';return s;
}
async function open(page,lang,st,at,url){
 await page.clock.install({time:new Date(SG(at))});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([s])=>{if(location.protocol==='about:'||sessionStorage.getItem('r114'))return;sessionStorage.setItem('r114','1');localStorage.clear();for(const [k,v] of Object.entries(s))localStorage.setItem(k,v);},[st]);
 await page.goto(url??(lang==='fr'?'/fr':'/'));
}
const noOverflow=page=>expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
/** Every control on screen is 44 px high or more (a text link inside a sentence reaches it with its padding). */
const reach=page=>expect.poll(()=>page.evaluate(()=>[...document.querySelectorAll('button')].filter(e=>{const r=e.getBoundingClientRect();return r.width>1&&r.height>1&&r.height<43.5&&getComputedStyle(e).visibility!=='hidden';}).map(e=>e.getAttribute('aria-label')||e.innerText))).toEqual([]);
const brown=loc=>expect.poll(()=>loc.evaluate(e=>getComputedStyle(e).backgroundColor)).toBe('rgb(107, 68, 35)');
const cream=loc=>expect.poll(()=>loc.evaluate(e=>getComputedStyle(e).backgroundColor)).toBe('rgb(240, 235, 224)');

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 const card=page=>page.locator('.bh-home-card').first(),primary=page=>page.locator('[data-home-primary]').first();
 const section=async(page,re)=>{const t=page.locator('.bh-bake-navigator-trigger').first();await t.tap();await page.getByRole('navigation',{name:/^(Your bake|Votre fournée)$/}).locator('button').filter({hasText:re}).first().tap();};
 const recipe=/^(Recipe|Recette)/,shopping=/^(Shopping|Liste de courses|Courses)/,menu=/^(Pizza menu|Carte des pizzas)/;

 test(`${lang}: a step due is brown on Home and in the bar; one "Step done", its Undo in reach; the next step is cream until its time`,async({page})=>{
  test.setTimeout(120000);
  await open(page,lang,seed(lang),DUE);
  await expect(page.locator('[data-home-step]')).toHaveText(L('Now: Start Dough',/^Maintenant\s: Pétrir la pâte$/));await brown(card(page));await noOverflow(page);await reach(page);
  await primary(page).tap();
  await expect(page.locator('[data-direct-title]:visible')).toHaveText(L('Start Dough','Pétrir la pâte'));
  await expect(page.locator('[data-step-photo]:visible')).toHaveCount(1);await expect(page.locator('[data-direct-bake]:visible')).toContainText(L('Classic Neapolitan','Napolitaine classique'));
  const done=page.locator('[data-step-done]:visible');await expect(done).toHaveCount(1);await brown(done);await noOverflow(page);
  // The amounts are read without scrolling on a phone.
  const bar=await page.locator('.bh-step-actions:visible').first().boundingBox();expect((await page.locator('[data-amount]:visible').first().boundingBox()).y).toBeLessThan(bar.y);
  await done.tap();
  await expect(page.locator('[data-done-place="undo"]:visible')).toContainText(L('Undo','Annuler'));
  // Round 150: the flour and water rest first; the yeast and salt are the next thing to do, not the first fold.
  const next=page.locator('.bh-step-actions:visible .bh-step-cta');await expect(next).toContainText(L('Add yeast and salt','Levure et sel'));await expect(next).toContainText(L('6:00pm','18h00'));await cream(next);
  await page.evaluate(()=>scrollTo(0,99999));await expect(page.locator('[data-done-place="undo"]:visible')).toBeInViewport();
  await page.locator('[data-logo-home]').tap();
  await expect(page.locator('[data-home-time]')).toHaveText(L('6:00pm','18h00'));await cream(card(page));
  // Undo puts the step back to do.
  await primary(page).tap();await page.locator('[data-step-prev]:visible').tap();await page.locator('[data-done-place="undo"]:visible').tap();await brown(page.locator('[data-step-done]:visible'));
 });

 test(`${lang}: from the Recipe, the list and the toppings the button names the step due and opens it; looking records nothing`,async({page})=>{
  test.setTimeout(120000);
  await open(page,lang,seed(lang),DUE);await primary(page).tap();await expect(page.locator('[data-direct-title]:visible')).toBeVisible();
  for(const where of [recipe,shopping]){
   await section(page,where);const go=page.locator('.bh-step-actions:visible .bh-step-cta');await expect(go).toContainText(L('Start Dough','Pétrir'));await expect(go).toContainText(L('Now','Maintenant'));await brown(go);await noOverflow(page);await reach(page);
  }
  await expect(page.locator('[data-shop-bake]')).toHaveText(L('Classic Neapolitan · Bake Fri 7:30pm',/^Napolitaine classique · Cuire ven\. 19h30$/));
  await page.locator('.bh-step-actions:visible .bh-step-cta').tap();
  await expect(page.locator('[data-direct-title]:visible')).toHaveText(L('Start Dough','Pétrir la pâte'));
  await page.locator('[data-all-steps]:visible').tap();await page.locator('[data-sheet-toppings]').tap();
  await expect(page.locator('h1:visible')).toHaveText(L('Prepare the toppings','Préparer les garnitures'));await expect(page.locator('[data-section-times]')).toHaveText(L('For 3 pizzas · before Fri 7:30pm',/^Pour 3 pizzas · avant ven\. 19h30$/));
  // Its two buttons never lead to the same place.
  await expect(page.locator('[data-toppings-back]')).toContainText(L('Start Dough','Pétrir'));await expect(page.locator('[data-prep-to-oven]')).toContainText(L('Shopping list','Liste de courses'));await noOverflow(page);
  expect(await page.evaluate(()=>{const e=JSON.parse(localStorage.getItem('bh_session_v1'));return [e.mixExecution??null,e.execution??null];})).toEqual([null,null]);
 });

 test(`${lang}: before the plan starts nothing is brown on Home, and the Recipe leads to the list`,async({page})=>{
  await open(page,lang,seed(lang),'2026-12-24T10:00');await cream(card(page));await expect(page.locator('[data-home-time]')).toHaveText(L('5:30pm','17h30'));
  await primary(page).tap();await section(page,recipe);
  await expect(page.locator('[data-recipe-next]:visible')).toContainText(L('Shopping list','Liste de courses'));
  await expect(page.locator('[data-recipe-foot] [data-keep-account]')).toBeVisible();
  // The title renames; the date and time, and the quantity, are two actions.
  await expect(page.locator('[data-summary-time]')).toBeVisible();await page.locator('[data-summary-edit]').tap();
  await page.locator('[data-count-step]').last().waitFor();await page.waitForTimeout(400); // the photo takes its height on the page's second frame
  const plus=page.locator('[data-count-step]').last(),at=await plus.boundingBox();await expect(page.locator('#quantity-count')).toHaveValue('4');
  await plus.tap();await expect(page.locator('#quantity-count')).toHaveValue('5');expect((await plus.boundingBox()).y).toBe(at.y); // it never moves under the finger
  await noOverflow(page);await reach(page);
 });

 test(`${lang}: two bakes: with nothing due here, the brown button opens the other bake's step`,async({page})=>{
  test.setTimeout(120000);
  await open(page,lang,seed(lang,{loafAt:SG('2026-12-24T17:15')}),'2026-12-24T17:40');
  const cards=page.locator('[data-home-row="soon"]');await expect(cards).toHaveCount(1);await noOverflow(page);
  await page.locator('[data-live-bake]').filter({hasText:L('Classic Neapolitan','Napolitaine classique')}).first().tap();
  await page.locator('[data-step-done]:visible').first().tap();
  await section(page,recipe);
  const other=page.locator('[data-other-bake]:visible').first();await expect(other).toBeVisible();await brown(other);await other.tap();
  await expect(page.locator('[data-direct-bake]:visible')).not.toContainText(L('Classic Neapolitan','Napolitaine classique'));
 });

 test(`${lang}: the pizza menu: − and + under the photo, + never moves, the photo opens the ingredients; too many pizzas are said, never dropped`,async({page})=>{
  test.setTimeout(150000);
  await open(page,lang,seed(lang),DUE);await primary(page).tap();await page.locator('[data-step-done]:visible').first().tap();await section(page,menu);
  await expect(page.locator('[data-pizzas-head] h1')).toHaveText(L('3 of 4 chosen','3 sur 4 choisies'));await noOverflow(page);
  const tile=page.locator('[data-pizza-card]').nth(3),plus=tile.getByRole('button',{name:/^\+ /}),before=await plus.boundingBox();
  await plus.tap();await expect(page.locator('[data-pizzas-head] h1')).toHaveText(L('Your 4 pizzas','Vos 4 pizzas'));
  const a=await tile.boundingBox(),b=await plus.boundingBox();expect(Math.round(b.x)).toBe(Math.round(before.x));expect(b.y-a.y).toBeGreaterThan(0);
  await plus.tap();
  await expect(page.locator('[data-over-pick]')).toContainText(L('Dough for 4: the 5th needs another dough, or smaller balls.',/Pâte pour 4\s: la 5e demande une autre pâte, ou des pâtons plus petits\./));
  await expect(tile).toHaveAttribute('aria-label',/· 2$/); // all five are still there
  await page.locator('[data-fix-over-pick]').tap();
  await expect(page.getByRole('dialog').filter({visible:true}).first()).toBeVisible();await page.keyboard.press('Escape');
  await page.locator('.bh-pizza-card-photo').first().tap();
  await expect(page.getByRole('dialog').getByRole('heading',{name:L('Before baking','Avant cuisson')})).toBeVisible();await expect(page.locator('[data-sheet-story]')).toBeVisible();
 });

 test(`${lang}: a ticked line that needs more is unticked, one that needs less keeps its tick`,async({page})=>{
  test.setTimeout(120000);
  await open(page,lang,seed(lang),DUE);await primary(page).tap();await section(page,shopping);
  const rows=page.locator('[data-shop-row]:visible'),tomato=rows.filter({hasText:/omat/}).first(),mozza=rows.filter({hasText:/ozzarella/}).first(),flour=rows.first();
  for(const r of [tomato,mozza,flour]){await r.getByRole('checkbox').tap();await expect(r.getByRole('checkbox')).toHaveAttribute('aria-checked','true');}
  await page.locator('[data-choose-pizzas]:visible').tap();
  await page.locator('[data-pizza-card]').filter({hasText:/Margherita/}).first().getByRole('button',{name:/^\+ /}).tap();
  await section(page,shopping);
  await expect(tomato.getByRole('checkbox')).toHaveAttribute('aria-checked','false');await expect(tomato.locator('[data-shop-grew]')).toBeVisible();await expect(flour.getByRole('checkbox')).toHaveAttribute('aria-checked','true');
  await page.locator('[data-choose-pizzas]:visible').tap();
  const m=page.locator('[data-pizza-card]').filter({hasText:/Margherita/}).first().getByRole('button',{name:/^− /});await m.tap();
  await section(page,shopping);await expect(tomato.getByRole('checkbox')).toHaveAttribute('aria-checked','true');await expect(mozza.getByRole('checkbox')).toHaveAttribute('aria-checked','true');
 });

 test(`${lang}: My bakes: rated with a note kept as typed, shared without an account, deleted by name with Undo`,async({page})=>{
  test.setTimeout(150000);
  await open(page,lang,seed(lang,{past:true}),'2026-12-24T10:00');await page.locator('[data-home-more]').tap();
  const list=page.locator('.bh-my-bakes');await expect(list.locator('h2')).toHaveText(L('Baked','Cuites'));await expect(list.locator('[data-journal-open]')).toHaveCount(1);await noOverflow(page);await reach(page);
  await list.locator('[data-journal-entry="old"]').tap();
  const sheet=page.locator('[data-rating-page]');await expect(sheet.locator('h2')).toHaveText(L('How did it turn out?',/^Comment s’est passée votre cuisson\s\?$/));
  await expect(sheet.locator('.bh-rating-ends')).toHaveText(L('DisappointingExcellent','DécevantExcellent'));await cream(sheet.locator('[data-journal-done]'));
  await sheet.locator('.bh-rating-row button').nth(3).tap();await brown(sheet.locator('[data-journal-done]'));
  await sheet.locator('textarea').fill('Airier rim');await expect(sheet.locator('[data-note-kept]')).toBeVisible();await noOverflow(page);
  await sheet.locator('[data-journal-share]').tap();const share=page.getByRole('dialog',{name:L('Share this bake','Partager cette fournée')});await expect(share.locator('canvas').last()).toBeVisible();await expect(share.getByRole('button',{name:L('Share image','Partager l’image')})).toBeVisible();await page.keyboard.press('Escape');await expect(share).toHaveCount(0);
  await sheet.locator('[data-journal-done]').tap();
  const rated=list.locator('[data-journal-entry="old"]');await expect(rated).toContainText('4/5');await expect(rated).toContainText('Airier rim');
  await rated.tap();await sheet.locator('[data-journal-delete]').tap();
  const gone=list.locator('[data-journal-removed]');await expect(gone).toContainText(L('Classic Neapolitan · deleted','Napolitaine classique · supprimée'));
  await gone.getByRole('button').tap();await expect(rated).toContainText('4/5');
 });

 test(`${lang}: a draft waits in My bakes; deleted, it comes back with Undo`,async({page})=>{
  await open(page,lang,seed(lang,{draft:true}),'2026-12-24T14:00');await expect(page.locator('[data-home-more]')).toContainText(L('1 draft','1 brouillon'));await page.locator('[data-home-more]').tap();
  const row=page.locator('[data-draft-home]');await expect(row).toContainText(L('Draft','Brouillon'));
  await page.locator('[data-draft-options]').tap();await page.locator('[data-draft-delete]').tap();await expect(row).toHaveCount(0);
  expect(await page.evaluate(()=>localStorage.getItem('bh_session_v1'))).toBeNull();
  await page.locator('[data-draft-removed]').getByRole('button').tap();await expect(row).toBeVisible();
  await row.tap();await expect(page.locator('#bakerhub-menu')).toHaveCount(0);await noOverflow(page);
 });

 test(`${lang}: the bake time moves by half an hour, typed or suggested; Customize stays in My choices`,async({page})=>{
  test.setTimeout(120000);
  await open(page,lang,seed(lang),'2026-12-24T10:00');await primary(page).tap();await section(page,/^(My choices|Mes choix)/);
  await expect(page.locator('[data-mode-switch]')).toBeVisible();await expect(page.locator('[data-name-row]')).toContainText(L('Classic Neapolitan','Napolitaine classique'));await noOverflow(page);await reach(page);
  await page.getByRole('button',{name:L('Edit: Bake time',/^Modifier : Heure de cuisson/)}).tap();
  const field=page.getByLabel(L('Bake date and time','Date et heure de cuisson'),{exact:true});await expect(field).toHaveValue('2026-12-25T19:30');
  await page.locator('[data-bake-step="later"]').tap();await expect(field).toHaveValue('2026-12-25T20:00');await page.locator('[data-bake-step="earlier"]').tap();await expect(field).toHaveValue('2026-12-25T19:30');await noOverflow(page);
 });
}

test('reduced motion: no tick drawing',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await open(page,'en',seed('en'),DUE);
 await page.locator('[data-home-primary]').first().tap();await page.locator('[data-step-done]:visible').first().tap();
 expect(await page.evaluate(()=>document.documentElement.classList.contains('bh-just-ticked'))).toBe(false);
});

// GitHub's iPhone run, 27 Dec 2026: a bake opened from Home could land dimmed, its page taking no tap, or without its step
// (the opening waited for a photo's motion; the motion is gone). A baker taps fast: the card twice, the step at once, Back.
for(const lang of ['en','fr'])for(const [name,at,step] of [['a step with a photo',DUE,['Start Dough','Pétrir la pâte']],['a step without one','2026-12-25T17:20',['Take the dough out of the fridge','Sortir les pâtons']]]){
 test(`${lang}: Home opens the bake at once (${name}): the card tapped twice, the step at once, Back and again`,async({page})=>{
  const fr=lang==='fr';
  await open(page,lang,seed(lang),at);
  // The take-out: the mix is answered first ("as planned"), else Home asks about it.
  if(at!==DUE)await answerMixFromHome(page);
  const card=page.locator('[data-home-primary]').first(),title=page.locator('[data-direct-title]:visible');
  const live=async()=>{await expect(title).toHaveText(step[fr?1:0]);await expect(page.locator('[inert]')).toHaveCount(0);
   expect((await page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'{}'))).protocolStale).not.toBe(true);};
  const strip=page.locator('[data-all-steps]:visible').first(),steps=page.locator('[data-all-steps-sheet]');
  await expect(card).toBeVisible();
  const box=await card.boundingBox(),x=box.x+box.width/3,y=box.y+box.height/3;
  await page.touchscreen.tap(x,y);await page.touchscreen.tap(x,y);
  await live();
  // On a busy phone the second tap can land on the open bake: only its timeline is under the card (the list of steps opens,
  // GitHub's iPhone run, 27 Dec 2026); nothing is ticked.
  await page.waitForTimeout(500);if(await steps.count()){await page.keyboard.press('Escape');await expect(steps).toBeHidden();}
  await expect(page.locator('[data-done-place="undo"]:visible')).toHaveCount(0);
  await strip.tap();await expect(steps).toBeVisible();
  await page.keyboard.press('Escape');await expect(steps).toBeHidden();
  // Back (the phone's own) shows the bakes to start; Forward is the bake again, and it takes a tap at once.
  await page.waitForTimeout(500); // closing the sheet takes its own step back first; a thumb is never quicker
  await page.goBack();await expect(page.locator('.bh-opening-choice:visible').first()).toBeVisible();
  await page.goForward();
  await strip.tap();await expect(steps).toBeVisible();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(700);await live();
 });
}
