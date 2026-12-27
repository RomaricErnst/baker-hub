// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →
const {answerMixFromHome,answerMixInGuide}=require('./answer-mix.cjs'); // round 111: the mix question is answered once, as a baker would (on Home; in the guide where a bake saved before Home knew its mix)
const fs=require('node:fs'),path=require('node:path');

// 18 Dec 2026 round 76 (CLAUDE.md, round 76): the Recipe footer and choices. "Edit choices" / « Modifier » and
// "Preparation →" in the bar; the toppings row by party size; the Shopping list as one named link above Key times in its
// three states; the serving time under Bake; the summary line that opens the choices screen, which asks what to change;
// "My choices" in Your bake; Preparation's footer on one line and "Now" in its header (A, B). EN/FR, 320 and 390 in the
// config (375 locally with W). Fixtures: r73-neapolitan.json (Simple Classic Neapolitan, 4 × 260 g, Start Dough Thu 17 Dec
// 8:00pm, bake Fri 7:30pm SGT) and r72-contemporary-poolish.json (two mixing batches, folds 4:53pm and 5:06pm Wed 30 Dec).
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const fixture=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
const neapolitan=fixture('r73-neapolitan.json'),contemporary=fixture('r72-contemporary-poolish.json');
const withSession=(store,patch)=>{const s=JSON.parse(store.bh_session_v1);return {...store,bh_session_v1:JSON.stringify({...s,...patch})};};
async function boot(page,{at,store,lang}){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([st])=>{if(location.protocol==='about:'||localStorage.getItem('bh_session_v1'))return;localStorage.setItem('bh_pointers_v1','all');for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},[store]);
 await page.goto(lang==='fr'?'/fr':'/');
 const res=page.locator(HOME_RESUME).first();
 await expect(res.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:20000});
 if(await res.isVisible().catch(()=>false)){await answerMixFromHome(page);await res.tap();await answerMixInGuide(page);}
 await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:20000});
}
async function toSection(page,re){await page.locator('.bh-bake-navigator-trigger').first().tap();await page.getByRole('dialog').getByRole('button',{name:re}).first().tap();await page.waitForTimeout(600);}
async function toRecipe(page,fr){if(!(await page.locator('[data-recipe-plan]:visible').count()))await toSection(page,fr?/^Recette/:/^Recipe/);await expect(page.locator('[data-recipe-plan]:visible').first()).toBeVisible({timeout:20000});}
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);}
/** One line: a single line box and nothing cut (FitLine's shown wording fits). */
const oneLine=loc=>loc.evaluate(el=>{const cs=getComputedStyle(el);const lh=parseFloat(cs.lineHeight)||parseFloat(cs.fontSize)*1.4;const t=el.querySelector('[data-fit-level]')??el;return {lines:Math.round(t.getBoundingClientRect().height/lh),over:el.scrollWidth>el.clientWidth+1};});
const bar=page=>page.locator('.bh-recipe-next:visible, .bh-step-actions:visible').last();

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test(`${lang}: 1–3, 6, 7: the Recipe's footer, the serving time under Bake, the summary line that edits`,async({page})=>{
  await boot(page,{at:SGT('2026-12-17T18:30'),store:neapolitan,lang});
  await toRecipe(page,fr);
  const buttons=bar(page).getByRole('button');
  await expect(buttons).toHaveText([L('Edit choices','Modifier'),L('Pizza menu','Carte des pizzas')]); // round 114: the way on before the plan starts
  await expect(buttons.first()).toHaveAccessibleName(L('Edit choices','Modifier mes choix'));
  await expect(buttons.first()).not.toContainText('‹');
  const next=buttons.last();
  expect(await next.evaluate(el=>getComputedStyle(el).backgroundColor)).toBe('rgb(107, 68, 35)');
  expect((await next.boundingBox()).height).toBeLessThan(56);
  // 2: no "Follow step by step"; 3: no green box, the serving time is the Bake row's sub-line in the sage text colour.
  await expect(page.locator('[data-plan-all-prep]')).toHaveCount(0);
  const answer=page.locator('[data-plan-bake] [data-plan-answer]');
  await expect(answer).toHaveCount(1);
  await expect(answer.locator('[data-fit-level]')).toHaveText(L(/^(Pizzas out|Out) ~\d{1,2}:\d\d–\d{1,2}:\d\dpm$/,/^(Pizzas prêtes vers|Prêtes vers|Prêtes) \d\dh\d\d–\d\dh\d\d$/));
  // Its spoken text is the full wording.
  await expect(answer).toContainText(L(/^Pizzas out ~/,/^Pizzas prêtes vers /));
  expect(await answer.evaluate(el=>getComputedStyle(el).color)).toBe('rgb(79, 91, 66)');
  expect((await oneLine(answer)).lines).toBe(1);
  // 6: the summary line opens the choices screen; its name says so; 44 px of reach; the title keeps its rename.
  const summary=page.locator('[data-summary-edit]');
  await expect(summary).toHaveAccessibleName(L(/^Edit choices: 4 × 260\s?g/,/^Modifier mes choix\u00a0: 4 × 260\s?g/)); // round 114: the bake's day and time are the line above
  await expect(page.locator('[data-bake-summary]')).toContainText(L('Fri 18 Dec · 7:30pm','ven. 18 déc. · 19h30'));
  await expect(page.locator('[data-bake-rename]')).toHaveAccessibleName(L(/Rename this bake$/,/Renommer la fournée$/));
  const box=await summary.evaluate(el=>{const r=el.getBoundingClientRect();return r.height;});
  expect(box).toBeGreaterThanOrEqual(44);
  await expect(page.locator('[data-oven-customize]')).toHaveCount(0); // round 105: the pointer is gone (the oven is said on the bake-time page)
  await expect(page.locator('[data-why-recipe] summary')).toHaveText(L('Why this recipe?','Pourquoi cette recette\u00a0?'));
  // A tap lands on what it reads: the summary's text (round 105: the pointer under it is gone).
  expect(await page.evaluate(()=>{const hit=sel=>{const el=document.querySelector(sel);const r=el.getClientRects()[0];return document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.closest('button');};
   return [hit('[data-summary-edit]')?.hasAttribute('data-summary-edit')];/* round 114: its words are the button's own */})).toEqual([true]);
  await noOverflow(page);
  await summary.tap();
  // Round 114: the quantity opens the quantity itself; every choice stays behind "Edit choices".
  await expect(page.locator('#quantity-count')).toHaveValue('4');
  // "Edit choices" opens the choices.
  await page.locator('.bh-step-actions:visible').getByRole('button',{name:L('Back to Recipe','Retour à la recette')}).first().tap();
  await toRecipe(page,fr);
  await bar(page).getByRole('button').first().tap();
  await expect(page.getByRole('heading',{level:1,name:L('What would you like to change?','Que souhaitez-vous modifier\u00a0?'),exact:true})).toBeVisible();
 });

 test(`${lang}: 5: one named Shopping list link, before the deadline, before preparation, during the bake`,async({page})=>{
  const states=[
   // Round 83: the three states are the Shopping list errand row's time cue, after what the list covers (the cue shortens,
   // then goes; the coverage stays).
   ['2026-12-15T10:00','shop',L(/^Dough ingredients only( · (Shop by|By) Wed(nesday)? evening| · By Wed)?$/,/^Pâte seulement( · d’ici mer(credi|\.) (soir)?)?$/)],
   ['2026-12-17T18:30','check',L(/^Dough ingredients only( · Check ingredients)?$/,/^Pâte seulement( · Vérifier les ingrédients)?$/)],
   ['2026-12-18T12:00','begun',L('Dough ingredients only','Pâte seulement')],
  ];
  for(const [at,state,text] of states){
   const ctx=await page.context().browser().newContext({...test.info().project.use,timezoneId:'Asia/Singapore',serviceWorkers:'block',locale:fr?'fr-FR':'en-GB'});
   const p=await ctx.newPage();
   await boot(p,{at:SGT(at),store:neapolitan,lang});
   await toRecipe(p,fr);
   const link=p.locator('[data-plan-cue-shop]:visible');
   await expect(link).toHaveAttribute('data-shop-state',state);
   await expect(link.locator('[data-errand-status] [data-fit-level]')).toHaveText(text);
   await expect(link.locator('[data-errand-name]')).toHaveText(L('Shopping list','Liste de courses'));
   const fit=await oneLine(link.locator('[data-errand-status]'));expect(fit.lines).toBe(1);expect(fit.over).toBe(false);
   expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
   await expect(p.getByText(L(/Starts soon|Check you have flour/,/Ça commence bientôt|Vérifiez farine/))).toHaveCount(0);
   // The link sits above Key times' rows and opens the Shopping list.
   expect(await p.evaluate(()=>{const l=[...document.querySelectorAll('[data-plan-cue-shop]')].find(e=>e.offsetParent);const ol=[...document.querySelectorAll('[data-key-times]')].find(e=>e.offsetParent);return !!l&&!!ol&&l.getBoundingClientRect().bottom<=ol.getBoundingClientRect().top+1;})).toBe(true);
   await link.tap();
   await expect(p.locator('.bh-navigator-current')).toContainText(L('Shopping list','Liste de courses'));
   await noOverflow(p);
   await ctx.close();
  }
 });

 test(`${lang}: 4, 8: the toppings row by party size; "My choices" in Your bake`,async({page})=>{
  // Round 83 (supersedes the toppings row): the Pizza menu errand row ("Pizzas" for one pizza, the navigator's name).
  for(const [n,label,detail] of [[1,'Pizzas',L('Optional · Choose your pizza','Facultatif · Choisir la pizza')],[8,L('Pizza menu','Carte des pizzas'),L('Optional · Choose your pizzas','Facultatif · Choisir les pizzas')]]){
   const ctx=await page.context().browser().newContext({...test.info().project.use,timezoneId:'Asia/Singapore',serviceWorkers:'block'});
   const p=await ctx.newPage();
   await boot(p,{at:SGT('2026-12-17T18:30'),store:withSession(neapolitan,{numItems:n}),lang});
   await toRecipe(p,fr);
   const row=p.locator('[data-add-fillings]:visible');
   await expect(row.locator('[data-errand-name]')).toHaveText(label);await expect(row.locator('[data-errand-status] [data-fit-level]')).toHaveText(detail);
   expect(await row.evaluate(el=>el.getClientRects().length&&el.getBoundingClientRect().height)).toBeLessThan(60);
   await noOverflow(p);
   if(n===8){
    await p.locator('.bh-bake-navigator-trigger').first().tap();
    const sheet=p.getByRole('dialog');
    await expect(sheet.locator('[data-destination-label]').first()).toHaveText(L('My choices','Mes choix'));
    await expect(sheet).toContainText(L('Style, quantity, time','Style, quantité, heure'));
    await expect(sheet.locator('[data-destination-label]')).not.toContainText([L('My bake','Ma fournée')]);
   }
   await ctx.close();
  }
  // Picks (round 83): the status "3 of 8 pizzas chosen" on one line under the row's name.
  await boot(page,{at:SGT('2026-12-17T18:30'),store:withSession(neapolitan,{numItems:8,pizzaParty:{qtys:{margherita:3}}}),lang});
  await toRecipe(page,fr);
  const row=page.locator('[data-add-fillings]:visible');
  await expect(row.locator('[data-fit-level]')).toHaveText(L('3 of 8 pizzas chosen','3 sur 8 pizzas choisies'));
  const fit=await oneLine(row.locator('[data-errand-status]'));expect(fit.lines).toBe(1);expect(fit.over).toBe(false);
  await noOverflow(page);
 });

 test(`${lang}: 9: the Shopping list goes back to the Pizza menu when pizzas are picked`,async({page})=>{
  await boot(page,{at:SGT('2026-12-17T18:30'),store:withSession(neapolitan,{numItems:8,pizzaParty:{qtys:{margherita:3}}}),lang});
  await toRecipe(page,fr);
  await page.locator('[data-plan-cue-shop]:visible').tap();
  await expect(page.locator('.bh-navigator-current')).toContainText(L('Shopping list','Liste de courses'));
  const back=bar(page).getByRole('button').first();
  await expect(back).toHaveAccessibleName(L('Back to Pizza menu','Retour à la carte des pizzas'));
  await expect(back.locator('[aria-hidden="true"]')).toHaveText(L('‹ Pizza menu','‹ Carte des pizzas'));
  await bar(page).getByRole('button').last().tap();
  await expect(page.locator('.bh-navigator-current')).toContainText(L('Preparation','Préparation'));
  await expect(bar(page).getByRole('button').first()).toHaveAccessibleName(L('Back to Shopping list','Retour aux courses'));
 });

 test(`${lang}: A, B: Preparation's footer on one line, its header says Now with the bar`,async({page})=>{
  await boot(page,{at:SGT('2026-12-30T16:55'),store:contemporary,lang});
  await toSection(page,L(/^Preparation/,/^Préparation/));
  // Round 78: the footer is "‹ Previous · Next step ›" (one line); the 4:53pm fold is due, so the green line names what
  // follows it (owner, review-2 p. 3), batch 2's fold at its own minute; the step's status and the bar both say Now.
  const next=page.locator('.bh-direct-bar [data-step-next]');
  await expect(next).toBeHidden(); // round 114: the due fold has its one "done" in the bar
  await expect(next.locator('.bh-step-cta-name')).toContainText(L('Batch 2 · Fold 1','Pétrissée 2 · Rabat 1'));await expect(next.locator('.bh-step-cta-line')).toContainText(L('5:06pm','17h06')); // round 114: named on the bar's button
  await expect(page.locator('section[data-direct-step]:visible [data-prep-status]')).toHaveText(L('Now','Maintenant'));
  await expect(page.locator('.bh-navigator-current').first()).toContainText(L('Now','Maintenant'));
  await noOverflow(page);
 });
}
