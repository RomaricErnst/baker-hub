// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const LOG=new WeakMap();test.beforeEach(async({page})=>{const l=[];LOG.set(page,l);page.on('console',m=>{const t=m.text();if(t.startsWith('ZZ'))l.push(t)});});
test.afterEach(async({page},info)=>{if(info.status===info.expectedStatus)return;console.log('TRACE\n'+LOG.get(page).join('\n')+'\nEND');try{console.log('DBG',JSON.stringify(await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('bh_session_v1')||'null');return {sheet:document.querySelector('[data-decision-sheet]')?.innerText.slice(0,500),body:document.body.innerText.replace(/\s*\n\s*/g,' | ').slice(0,900),gen:s?.recipeGenerated,stale:s?.protocolStale,start:s?.startTime&&new Date(s.startTime).toISOString(),eat:s?.eatTime&&new Date(s.eatTime).toISOString(),pct:s?.autoStarterPct,cov:s?.blocks?.map(b=>(b.coveredActions||[]).map(c=>c.id+'@'+new Date(c.at).toISOString()).join(',')).filter(Boolean)}}),null,1));}catch(e){console.log('DBG err',e.message)}});
const fs=require('node:fs'),path=require('node:path');

// 26 Dec 2026, round 113 part 2 (CLAUDE.md): "Create my recipe" always answers; one flour everywhere; Home keeps a cooling
// loaf, every planned bake and an unfinished plan beside the rating; the second half of the balls is a step of its own; the
// app opens on the bake whose step is due. EN/FR; the suite's widths. R113B_SHOTS=<dir> writes screenshots.
// Round 114: the step's one "Step done" is in the bottom bar (or at the step's end while it is ahead), so it is looked for on the page.
test.use({serviceWorkers:'block',timezoneId:'Europe/London'});
const T=s=>Date.parse(s+'Z');
const SHOTS=process.env.R113B_SHOTS;
const shot=async(page,name)=>{if(SHOTS)await page.screenshot({path:path.join(SHOTS,`${name}-${page.viewportSize().width}.png`)});};
const fixture=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
const noOverflow=async page=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
const planKey=id=>'bh_guide_done_v2:'+JSON.stringify({bake:id});
/** Every stored time of `value` moved by `ms`. */
const shift=(value,ms)=>JSON.parse(JSON.stringify(value),(k,v)=>typeof v==='number'&&v>1.6e12&&v<2.2e12?v+ms:v);
/** One saved bake (its journal entry and the guide's own plan) from a fixture, under `id`, its bake at `eat`. */
function bake(file,id,eat,more={}){
 const f=fixture(file),entry=JSON.parse(f.bh_journal_v1)[0],ms=eat-entry.eatTime,plan=Object.entries(f).find(([k])=>k.endsWith(':plan'))?.[1];
 const e=shift(entry,ms);e.id=id;e.session={...e.session,...more};if(more.numItems)e.numItems=more.numItems;
 return {entry:e,plan:plan&&!more.numItems?JSON.stringify(shift(JSON.parse(plan),ms)):null};
}
/** The device's storage: these bakes, `current` on screen last (its session is the draft), or another draft. */
function store(bakes,current,session){
 const own=bakes.find(b=>b.entry.id===current);
 const out={bh_pointers_v1:'all',bh_profile_v1:JSON.stringify({version:1,weekdayAsked:true}),bh_journal_v1:JSON.stringify(bakes.map(b=>b.entry)),bh_session_v1:JSON.stringify(session??own.entry.session)};
 if(current)out.bh_journal_current_v1=current;
 for(const b of bakes)if(b.plan)out[planKey(b.entry.id)+':plan']=b.plan;
 return out;
}
async function install(page,st,at){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([s])=>{if(location.protocol==='about:'||sessionStorage.getItem('r113b'))return;sessionStorage.setItem('r113b','1');localStorage.clear();for(const [k,v] of Object.entries(s))localStorage.setItem(k,v);},[st]);
}
const openAt=async(page,at,url)=>{await page.goto('about:blank');await page.clock.setSystemTime(new Date(at));await page.goto(url);};
const title=page=>page.locator('section[data-direct-step]:visible [data-direct-title]').first();

// Round 114: on home the time and the step are two lines, "9:15pm" / "Next: Fold 1" ("Now: …" when due); My bakes is always one tap away under the card.
for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en,url=fr?'/fr':'/';
 const card=page=>page.locator('[data-home-primary]').first();
 const row=(page,kind)=>page.locator(`[data-home-row="${kind}"]`);

 test(`${lang}: A1 Bake again of a Customized loaf that clashes: "Create my recipe" on the starter page asks`,async({page})=>{
  test.setTimeout(180000);
  await install(page,fixture('r113-loaf.json'),T('2027-01-17T10:00'));
  await page.goto(url);
  await page.locator('[data-live-again]').tap();
  await expect(page.locator('.bh-kitchen-range:visible')).toBeVisible({timeout:20000});
  await page.locator('.bh-kitchen-range:visible').fill('17');
  await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').tap();
  const field=page.getByLabel(L('Bake date and time','Date et heure de cuisson'),{exact:true});
  await expect(field).toBeVisible({timeout:20000});
  // A bake whose preheat falls in the working day (round 120: at 17 °C the evening bake now has a plan, the rise overnight).
  for(let i=0;i<4;i++){await page.waitForTimeout(400);await field.fill('2027-01-20T18:15');await field.blur();await page.waitForTimeout(400);if((await field.inputValue())==='2027-01-20T18:15')break;}
  await page.locator('[data-bh-forward]:visible').last().tap();
  await page.getByText(L('4–5 days ago',/^Il y a 4.5 jours$/)).filter({visible:true}).first().tap();
  await page.getByText(L('Active & healthy',/^Actif/)).filter({visible:true}).first().tap();
  const create=page.locator('[data-rebake-generate]:visible');
  await expect(create).toBeEnabled({timeout:20000});
  await create.tap();
  const sheet=page.locator('[data-decision-sheet]');
  await expect(sheet).toBeVisible({timeout:90000});
  await expect(sheet.locator('#bh-decision-sheet-title')).toHaveText(L('Before your recipe','Avant votre recette'));
  await noOverflow(page);await shot(page,`A1-${lang}`);
  await sheet.locator('[data-simple-keep-all], [data-simple-keep]').first().tap();
  await expect(page.locator('[data-recipe-plan]:visible').first()).toBeVisible({timeout:60000});
 });

 test(`${lang}: A3 a loaf on its rack stays on Home until its slices, then the rating, which goes once rated`,async({page})=>{
  test.setTimeout(120000);
  // In the oven Wed 8:15pm, warm slices from 10:00pm.
  await install(page,fixture('r113-loaf.json'),T('2027-01-13T21:20'));
  await page.goto(url);
  await expect(card(page).locator('[data-home-step]')).toHaveText(L('Cool the bread','Laisser refroidir le pain'),{timeout:20000});await expect(card(page).locator('[data-home-time]')).toHaveText(L(/^warm slices from 10:00pm$/i,/^tranches tièdes dès 22h00$/i));
  await expect(page.locator('[data-live-again]')).toHaveCount(0);
  await noOverflow(page);await shot(page,`A3-cooling-${lang}`);
  await card(page).tap();
  await expect(title(page)).toHaveText(L(/^Cool the bread$/,/^Laisser refroidir le pain$/),{timeout:20000});
  await page.locator('[data-logo-home]').first().tap();
  await expect(card(page)).toBeVisible({timeout:20000});
  // Past the slice time: the rating (its sheet opens by itself on the evening of the bake), then Home without it.
  await openAt(page,T('2027-01-13T22:20'),url);
  const sheet=page.getByRole('dialog');
  if(!await sheet.first().waitFor({timeout:4000}).then(()=>true,()=>false))await row(page,'rate').tap();
  await expect(sheet.first()).toBeVisible({timeout:20000});
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0,{timeout:20000});
  if(await page.locator('[data-logo-home]:visible').count())await page.locator('[data-logo-home]').first().tap();
  await expect(row(page,'rate')).toHaveCount(1,{timeout:20000});
  await row(page,'rate').tap();
  await page.getByRole('dialog').getByRole('button',{name:/^5( |$|\/)/}).first().tap();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0,{timeout:20000});
  await expect(row(page,'rate')).toHaveCount(0);
 });

 test(`${lang}: A3 the rating never hides a planned bake, and opening a bake never hides an unfinished plan`,async({page})=>{
  test.setTimeout(120000);
  const now=T('2027-01-14T20:00');
  const loaf=bake('r113-loaf.json','loaf',T('2027-01-13T20:15')),a=bake('r73-neapolitan.json','pizza-a',T('2027-01-16T19:30')),b=bake('r73-neapolitan.json','pizza-b',T('2027-01-17T19:30'));
  // An unfinished plan: a focaccia left on its kitchen page.
  const draft={...a.entry.session,bakeType:'bread',styleKey:'focaccia',numItems:1,itemWeight:900,recipeGenerated:false,eatTime:null,computedRecipe:null,pizzaParty:null,savedAt:now-600000};
  await install(page,store([loaf,a,b],null,draft),now);
  await page.goto(url);
  await expect(card(page)).toHaveAttribute('data-live-bake','pizza-a',{timeout:20000});
  await expect(row(page,'more')).toContainText(L('1 planned, 1 draft','1 prévue, 1 brouillon')); // round 114: the later plan and the draft are counted on My bakes' link
  await expect(row(page,'rate')).toContainText(L('Rate your last bake','Notez la dernière'));
  await noOverflow(page);await shot(page,`A3-home-${lang}`);
  // The pizza opened, then Home again: the focaccia is still there, and continues where it was left.
  await card(page).tap();
  await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:20000});
  await expect.poll(()=>page.evaluate(()=>localStorage.getItem('bh_journal_current_v1'))).toBe('pizza-a');
  await openAt(page,now+3600000,url);
  if(!await card(page).isVisible().catch(()=>false)){const logo=page.locator('[data-logo-home]').first();await logo.or(card(page)).first().waitFor({timeout:20000});if(!await card(page).isVisible())await logo.tap();}
  await row(page,'more').tap({timeout:20000});
  await expect(page.locator('[data-draft-home]')).toContainText('ocaccia');
  await page.locator('[data-draft-home]').tap();
  await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null')?.styleKey),{timeout:20000}).toBe('focaccia');
  await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible();
  // It is the draft again: nothing kept twice.
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('bh_local_bakes_v1')||'[]').filter(r=>r.home).length)).toBe(0);
 });

 test(`${lang}: A4 the rest of the balls is a step of its own: Home, its page, its tick, All steps, Key times`,async({page})=>{
  test.setTimeout(150000);
  // Ten Neapolitans on a tray: the last pizza bakes long after the first, so half the balls come out later.
  const p=bake('r73-neapolitan.json','party',T('2027-01-16T19:30'),{numItems:10});
  await install(page,store([p],'party'),T('2027-01-15T12:00'));
  const REST=L('Take the rest of the balls out','Sortir le reste des pâtons');
  await page.goto(url);await card(page).tap();
  await expect(title(page)).toBeVisible({timeout:20000});
  const plan=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),planKey('party')+':plan');
  await expect.poll(async()=>(await plan())?.steps.some(s=>s.title===REST),{timeout:20000}).toBe(true);
  const saved=await plan(),rest=saved.steps.find(s=>s.title===REST),out=saved.steps.filter(s=>s.phase==='preparation'&&s.at<rest.at).at(-1);
  expect((saved.folds??[]).some(f=>f.id==='balls-rest')).toBe(false);
  // Key times on the Recipe name it.
  await page.locator('.bh-bake-navigator-trigger').first().tap();
  await page.getByRole('dialog').getByRole('button',{name:L(/^Recipe/,/^Recette/)}).first().tap();
  await expect(page.locator('[data-recipe-plan]:visible')).toContainText(L(/rest of the balls/i,/reste des pâtons/i),{timeout:20000});
  await page.locator('[data-recipe-plan]:visible').getByText(L(/rest of the balls/i,/reste des pâtons/i)).first().scrollIntoViewIfNeeded();
  await noOverflow(page);await shot(page,`A4-key-times-${lang}`);
  // At its time, the first half ticked: Home names it, its page opens on it, unticked.
  await openAt(page,out.at+60000,url);
  if(await card(page).isVisible().catch(()=>false)||!await title(page).isVisible().catch(()=>false)){await card(page).waitFor({timeout:20000});await card(page).tap();}
  await expect(title(page)).toHaveText(L(/out of the fridge/,/^Sortir les pâtons$/),{timeout:20000});
  await page.locator('[data-step-done]:visible input').first().tap();
  await openAt(page,rest.at+60000,url);
  await expect(card(page).locator('[data-home-step]')).toHaveText(`${L('Now: ','Maintenant\u00a0: ')}${REST}`,{timeout:20000});
  await noOverflow(page);await shot(page,`A4-home-${lang}`);
  await card(page).tap();
  await expect(title(page)).toHaveText(REST,{timeout:20000});
  const tick=page.locator('[data-step-done]:visible input').first();
  await expect(tick).not.toBeChecked();
  await noOverflow(page);await shot(page,`A4-page-${lang}`);
  await tick.tap();await expect(tick).toBeChecked();
  await expect.poll(async()=>(await plan()).steps.filter(s=>s.done).map(s=>s.title).includes(REST)).toBe(true);
  // One row in "All steps", after the first take-out, ticked.
  await page.locator('section[data-direct-step]:visible [data-all-steps]').tap();
  const line=page.locator('[data-all-steps-sheet] [data-sheet-row]').filter({hasText:REST});
  await expect(line).toHaveCount(1);await expect(line).toHaveAttribute('data-sheet-done','true');
  await noOverflow(page);await shot(page,`A4-all-steps-${lang}`);
 });

 test(`${lang}: A5 the app opens on the bake whose step is due, not on the last one touched`,async({page})=>{
  test.setTimeout(120000);
  // Friday: the loaf's flour and water are due at 6:30pm; the pizza, opened last, has nothing before Saturday.
  const loaf=bake('r113-loaf.json','loaf',T('2027-01-16T20:15')),pizza=bake('r73-neapolitan.json','pizza',T('2027-01-17T19:30'));
  const steps=JSON.parse(loaf.plan).steps,mix=steps.find(s=>s.mix)??steps.find(s=>/mix|Flour/i.test(s.title));
  for(const s of steps)if(s.at<mix.at)s.done=true;
  loaf.plan=JSON.stringify({...JSON.parse(loaf.plan),steps});
  await install(page,store([loaf,pizza],'pizza'),mix.at-3*3600000);
  await page.goto(url);
  const own=page.locator('[data-live-bake="pizza"]').first();
  if(await own.waitFor({timeout:4000}).then(()=>true,()=>false))await own.tap();
  else{await page.getByRole('button',{name:'Menu',exact:true}).tap();await page.locator('#bakerhub-menu').getByRole('button',{name:L('My bakes','Mes fournées'),exact:true}).tap();await page.locator('#bakerhub-menu [data-journal-entry="pizza"]').tap();await page.getByRole('dialog').getByRole('button',{name:L('Open my bake','Ouvrir ma fournée'),exact:true}).tap();}
  await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:20000});
  await expect.poll(()=>page.evaluate(()=>localStorage.getItem('bh_journal_current_v1'))).toBe('pizza');
  await page.waitForTimeout(800);
  // Left inside the pizza; the same tab comes back at the loaf's time (its history entry says where it was).
  await page.goto('about:blank');
  await page.clock.setSystemTime(new Date(mix.at+60000));
  await page.goBack();
  await expect.poll(()=>page.evaluate(()=>localStorage.getItem('bh_journal_current_v1')),{timeout:20000}).toBe('loaf');
  await expect(title(page)).toBeVisible({timeout:20000});
  await expect(page.locator('.bh-bake-navigator-trigger').first()).toContainText(L('Now','Maintenant'));
  await noOverflow(page);await shot(page,`A5-${lang}`);
 });

 test(`${lang}: A2 a stone alone in Customize keeps the plan and names one flour everywhere`,async({page})=>{
  test.setTimeout(180000);
  const p=bake('r73-neapolitan.json','p',T('2027-01-16T19:30'));
  await install(page,store([p],'p'),T('2027-01-14T18:00'));
  await page.goto(url);await card(page).tap();
  const recipe=page.locator('[data-recipe-plan]:visible').first();
  const toRecipe=async()=>{await page.locator('.bh-bake-navigator-trigger').first().tap();await page.getByRole('dialog').getByRole('button',{name:L(/^Recipe/,/^Recette/)}).first().tap();};
  await toRecipe();await expect(recipe).toBeVisible({timeout:20000});
  const plan=async()=>(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),planKey('p')+':plan'))?.steps.filter(x=>x.phase==='preparation').map(x=>[x.title,x.at]);
  const flour=async()=>(await page.locator('body').innerText()).split('\n').map(t=>t.trim()).filter(t=>/^(Bread flour|Pizza flour|00 pizza flour|Farine (de blé|à pain|à pizza|type|forte|T\d))/i.test(t))[0];
  const before=await flour(),steps=await plan();expect(before).toBeTruthy();
  await page.locator('[data-edit-choices]:visible').tap();
  await page.getByRole('button',{name:L(/^Customize/,/^Personnaliser/)}).filter({visible:true}).first().tap();
  await page.getByText(L('Home oven + stone or steel',/Four .*pierre ou acier/)).filter({visible:true}).first().tap();
  const update=page.getByRole('button',{name:L(/^Update recipe/,/^Mettre à jour la recette/)}).filter({visible:true}).last();
  for(let i=0;i<8&&!await update.isVisible().catch(()=>false);i++){await page.locator('[data-bh-forward]:visible').last().tap();await page.waitForTimeout(700);}
  await update.tap();
  await expect(recipe).toBeVisible({timeout:60000});await page.waitForTimeout(3000);
  expect(await flour()).toBe(before);
  expect(await plan()).toEqual(steps);
  await noOverflow(page);await shot(page,`A2-recipe-${lang}`);
  await page.locator('[data-edit-choices]:visible').tap();
  await expect(page.getByText(before,{exact:false}).filter({visible:true}).first()).toBeVisible({timeout:20000});
  await shot(page,`A2-choices-${lang}`);
 });

 test(`${lang}: B7 B9 B10 the whole shopping row ticks, "bought" everywhere, and the toppings sit by their work`,async({page})=>{
  test.setTimeout(150000);
  const p=bake('r73-neapolitan.json','p',T('2027-01-16T19:30'),{pizzaParty:{qtys:{margherita:2,pepperoni:2}}});
  // Before the dough begins: the list still has its deadline.
  await install(page,store([p],'p'),p.entry.session.startTime-6*3600000);
  await page.goto(url);await card(page).tap();
  const go=async name=>{await page.locator('.bh-bake-navigator-trigger').first().tap();await page.getByRole('dialog').getByRole('button',{name}).first().tap();};
  await go(L(/^Shopping/,/^(Liste de )?courses/i));
  const rows=page.locator('[data-shop-row]:visible');
  await expect(rows.first()).toBeVisible({timeout:20000});
  // Weight only for the pepperoni: no slice count.
  await expect(rows.filter({hasText:/pepperoni/i}).first()).not.toContainText(/slices|tranches/);
  await expect(page.locator('[data-shop-bought]:visible')).toHaveCount(0);
  await noOverflow(page);await shot(page,`B10-list-${lang}`);
  const n=await rows.count();expect(n).toBeGreaterThan(4);
  // A tap on the row's words, away from its box, ticks it; 44 px at least. The yeast's own link keeps its tap.
  for(let i=0;i<n;i++){const r=rows.nth(i);await r.scrollIntoViewIfNeeded();const b=await r.boundingBox();expect(b.height).toBeGreaterThanOrEqual(44);await r.tap({position:{x:b.width-24,y:14}});}
  await expect(page.locator('[data-shop-bought]:visible').first()).toHaveText(L('Everything is bought','Tout est acheté'));
  await page.locator('[data-shop-bought]:visible').first().scrollIntoViewIfNeeded();
  await noOverflow(page);await shot(page,`B10-bought-${lang}`);
  await page.locator('.bh-bake-navigator-trigger').first().tap();
  await expect(page.getByRole('dialog')).toContainText(L('Everything is bought','Tout est acheté'));
  await shot(page,`B10-navigator-${lang}`);
  await page.getByRole('dialog').getByRole('button',{name:L(/^Recipe/,/^Recette/)}).first().tap();
  const errand=page.locator('[data-errand="shopping"]:visible').first();
  await expect(errand).toContainText(L('Everything is bought','Tout est acheté'),{timeout:20000});
  await errand.scrollIntoViewIfNeeded();await noOverflow(page);await shot(page,`B10-recipe-${lang}`);
  // One unticked: the deadline is back.
  await errand.tap();await expect(rows.first()).toBeVisible({timeout:20000});
  const b=await rows.first().boundingBox();await rows.first().tap({position:{x:b.width-12,y:b.height/2}});
  await expect(page.locator('[data-shop-bought]:visible')).toHaveCount(0);
  // The toppings to prepare.
  await go(L(/^Toppings/,/^Garnitures/)); // round 114: their own page, under Preparation in "Your bake"
  const main=page.locator('body');
  await expect(main).toContainText(L('Drain','À égoutter'),{timeout:20000});
  await expect(main).toContainText(L('Open & take out','À ouvrir et sortir'));
  await expect(main).not.toContainText(L('Slice & chop','Émincer'));
  await noOverflow(page);await shot(page,`B9-${lang}`);
 });

 test(`${lang}: B11 "Last time: 5/5 · note" keeps its rating after a reload`,async({page})=>{
  const p=bake('r73-neapolitan.json','p',T('2027-01-16T19:30'),{previousNote:L('more salt','plus de sel'),previousRating:5});
  await install(page,store([p],'p'),T('2027-01-15T12:00'));
  await page.goto(url);await card(page).tap();
  await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:20000});
  await page.reload();
  if(await card(page).isVisible().catch(()=>false))await card(page).tap();
  await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:20000});
  await page.locator('.bh-bake-navigator-trigger').first().tap();await page.getByRole('dialog').getByRole('button',{name:L(/^Recipe/,/^Recette/)}).first().tap();
  await expect(page.locator('[data-previous-note]:visible, [data-recipe-plan]:visible').first()).toBeVisible({timeout:20000});
  await expect(page.locator('body')).toContainText(/5\/5\s·\s(more salt|plus de sel)/);
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')).previousRating)).toBe(5);
 });
}
