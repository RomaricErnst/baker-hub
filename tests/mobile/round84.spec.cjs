// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {nextStep}=require('./direct-bar.cjs'); // round 114: past a due step (the bar then holds only "Step done") through All steps
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →
const fs=require('node:fs'),path=require('node:path');

// 20 Dec 2026 round 84 (CLAUDE.md, round 84; owner's editorial decision): shorter step tips, readiness signs in the
// instructions, no "Why" chip. Instructions say what to do, readiness signs when to proceed, tips how to succeed, Ask
// handles exceptions. EN/FR, 320 and 390. Fixtures: r73 Neapolitan (home oven, and with a steel), r72 poolish at 4
// pizzas, r52 biga (wood oven), r65 Dana's levain loaf (counter starter).
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const fixture=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
function edit(name,fn){const st=fixture(name);const s=JSON.parse(st.bh_session_v1);fn(s);st.bh_session_v1=JSON.stringify(s);
 if(st.bh_journal_v1){try{st.bh_journal_v1=JSON.stringify(JSON.parse(st.bh_journal_v1).map(e=>e.session?{...e,session:(fn(e.session),e.session)}:e));}catch{}}return st;}
async function boot(page,{at,lang,state}){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([st])=>{if(location.protocol==='about:'||localStorage.getItem('bh_session_v1'))return;localStorage.setItem('bh_pointers_v1','all');for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},[state]);
 await page.goto(lang==='fr'?'/fr':'/');
 const res=page.locator(HOME_RESUME).first();
 await expect(res.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:20000});
 if(await res.isVisible().catch(()=>false))await res.tap();
 await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:20000});
}
async function toSection(page,re){const t=page.locator('.bh-bake-navigator-trigger').first();if(await t.getAttribute('aria-expanded')!=='true')await t.tap();await page.getByRole('dialog').getByRole('button',{name:re}).first().tap();await page.waitForTimeout(600);}
const title=page=>page.locator('[data-direct-title]:visible');
const step=page=>page.locator('section[data-guide-step]:visible');
/** Opens a step from "All steps" by its title. */
async function open(page,re){
 await page.locator('[data-all-steps]:visible').first().tap();
 const sheet=page.locator('[data-all-steps-sheet]');await expect(sheet).toBeVisible();
 await sheet.locator('[data-sheet-row]').filter({hasText:re}).first().tap();await page.waitForTimeout(400);
}
async function tips(page,fr){const chip=page.locator('button:visible').filter({hasText:fr?/^Astuces$/:/^Tips$/}).first();await chip.tap();await page.waitForTimeout(200);return page.locator('[data-step-panel="tips"]:visible').first();}
async function noWhy(page){await expect(page.locator('button:visible').filter({hasText:/^(Why|Pourquoi)$/})).toHaveCount(0);await expect(page.locator('[data-step-panel="why"]')).toHaveCount(0);}

const CUE={en:'Look for a visible rise, bubbles at the sides and gently rounded edges. The dough should wobble slightly when you move the bowl.',
 fr:'La pâte a pris du volume. Des bulles apparaissent sur les côtés, les bords sont légèrement bombés et la pâte tremble un peu quand on bouge le bol.'};

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test(`${lang}: no Why chip on any page; D2 range for 260 g; D9 no oven-door figure`,async({page})=>{
  await boot(page,{at:SGT('2026-12-17T18:30'),lang,state:fixture('r73-neapolitan.json')});
  await toSection(page,fr?/^Préparation/:/^Preparation/);
  await open(page,L(/Start Dough/,/Pétrir/));
  for(let i=0;i<12;i++){await noWhy(page);const nx=page.locator('.bh-direct-bar:visible [data-step-next]');if(!(await nx.count()))break;await nextStep(page);await page.waitForTimeout(200);}
  await open(page,L(/Shape the balls/,/Façonner/));
  const p=await tips(page,fr);
  await expect(p).toContainText(L('For 260 g balls, aim for roughly 250–270 g.','Pour des pâtons de 260 g, visez environ 250 à 270\u00a0g.'));
  await expect(p).not.toContainText(L('nobody will notice','personne ne verra'));
  // A short rise before the fridge keeps its own one cue (a method of its own), on the action that ends the rise.
  await expect(step(page).locator('[data-ready-before]').first()).toContainText(L('Smooth and a little puffy.','Lisse et légèrement gonflée.'));
  await expect(page.locator('body')).not.toContainText(L('Risen by about half','environ 50'));
  await toSection(page,fr?/^Cuisson/:/^Baking/);
  await open(page,L(/Preheat/,/Préchauffer/));
  await noWhy(page);
  await expect(step(page)).not.toContainText(/20–30/);
 });

 test(`${lang}: D2 scales with the piece (320 g balls); D9 with a steel`,async({page})=>{
  await boot(page,{at:SGT('2026-12-17T18:30'),lang,state:edit('r73-neapolitan.json',s=>{s.itemWeight=320;s.ovenType='home_oven_steel';})});
  await toSection(page,fr?/^Préparation/:/^Preparation/);
  await open(page,L(/Shape the balls/,/Façonner/));
  const p=await tips(page,fr);
  await expect(p).toContainText(L('For 320 g balls, aim for roughly 305–335 g.','Pour des pâtons de 320 g, visez environ 305 à 335\u00a0g.'));
  await toSection(page,fr?/^Cuisson/:/^Baking/);
  await open(page,L(/Preheat/,/Préchauffer/));
  await expect(step(page)).toContainText(L('Do not open during preheat','N’ouvrez pas pendant le préchauffage'));
  await expect(step(page)).not.toContainText(/20–30/);
 });

 test(`${lang}: levain: one end-of-rise cue; the last feed keeps its decision in view`,async({page})=>{
  await boot(page,{at:SGT('2026-12-15T22:38'),lang,state:fixture('r65-dana-loaf.json')});
  await toSection(page,fr?/^Préparation/:/^Preparation/);
  await open(page,L(/Final feed/,/Rafraîchi final/));
  await noWhy(page);
  await expect(step(page)).toContainText(L('Has the starter risen and filled with bubbles? Check whether it is still rising, at its peak or already falling.','Le levain a-t-il monté et fait des bulles ? Vérifiez s’il monte encore, s’il est à son pic ou s’il commence à redescendre.'));
  const states=step(page).locator('[data-starter-states]');
  await expect(states).toBeVisible();
  for(const s of fr?['Monte encore :','À son pic :','Commence à redescendre :']:['Still rising:','At its peak:','Already falling:'])await expect(states).toContainText(s);
  // Its full advice stays one tap away, closed.
  await expect(step(page).locator('details[data-starter-advice]')).not.toHaveAttribute('open','');
  await open(page,L(/Dough into the fridge/,/réfrigérateur/));
  await expect(step(page).locator('[data-ready-before]').first()).toContainText(CUE[lang]);
  // The fold's tips diagnose nothing from the rise alone.
  await open(page,L(/Fold 1/,/Rabat 1/));
  const p=await tips(page,fr);
  await expect(p).not.toContainText(/75\s?%|30\s?%|Over-bulk|Under-bulk|Surfermentation|Sous-fermentation/);
  await expect(p).not.toContainText(/oiled hands|huilez légèrement vos mains/);
 });

 test(`${lang}: a later feed opened from its reminder: the advice opens in place`,async({page})=>{
  // The second feed's reminder (Fri 25 Dec 9:30am): Preparation lands on it.
  await boot(page,{at:SGT('2026-12-25T09:31'),lang,state:fixture('r65-dana-loaf.json')});
  await toSection(page,fr?/^Préparation/:/^Preparation/);
  await expect(title(page)).toHaveText(L('Feed the starter','Rafraîchir le levain'),{timeout:20000});
  await expect(step(page).locator('[data-direct-when]')).toContainText(L('9:30am','9h30'));
  // No Tips chip here: the advice is the step's own disclosure.
  await expect(page.locator('button:visible').filter({hasText:fr?/^Astuces$/:/^Tips$/})).toHaveCount(0);
  const url=page.url(),t=await title(page).textContent();
  const adv=step(page).locator('details[data-starter-advice]');
  await expect(adv.locator('summary')).toHaveText(L('Starter advice','Conseils pour le levain'));
  await adv.locator('summary').tap();
  await expect(adv).toHaveAttribute('open','');
  await expect(adv).toContainText(L('Is the float test reliable?','Le test de flottaison est-il fiable ?'));
  await expect(adv.locator('img')).toBeVisible();
  expect(page.url()).toBe(url);await expect(title(page)).toHaveText(t);
  // The first feed has the full advice in its Tips.
  await open(page,L(/Feed the starter/,/Rafraîchir le levain/));
  const p=await tips(page,fr);
  await expect(p).toContainText(L('My starter passed its peak — can I still use it?','Mon levain a dépassé son pic — puis-je l’utiliser ?'));
  await expect(p).not.toContainText(/1–2\s?h|deux heures/);
 });

 test(`${lang}: poolish: one sign at mixing; the collapse answer one tap away`,async({page})=>{
  await boot(page,{at:SGT('2026-12-17T18:30'),lang,state:edit('r72-contemporary-poolish.json',s=>{s.numItems=4;})});
  await toSection(page,fr?/^Préparation/:/^Preparation/);
  await open(page,L(/Start Dough/,/Pétrir/));
  await expect(step(page).locator('[data-pref-ready]')).toHaveText(L('Before adding the poolish: small bubbles across its surface.','Avant d’ajouter le poolish\u00a0: de petites bulles sur toute sa surface.'));
  await open(page,L(/Make Poolish/,/poolish/));
  const p=await tips(page,fr);
  await expect(p).toContainText(L('My poolish collapsed — is it ruined?','Mon poolish est retombé — est-il fichu ?'));
  await expect(p.locator('img')).toBeVisible();
  await expect(p.locator('figcaption')).toHaveCount(0);
  await expect(p.locator('[data-preferment-guide]')).toHaveAttribute('href',fr?'/fr/biga-and-poolish':'/biga-and-poolish');
 });

 test(`${lang}: biga: no 0 g flour row at the mix; the wood-fire guide opens in place on Preheat and Bake`,async({page})=>{
  await boot(page,{at:SGT('2026-12-09T18:00'),lang,state:fixture('r52-nantes-biga.json')});
  await toSection(page,fr?/^Préparation/:/^Preparation/);
  await open(page,L(/Start Dough/,/Pétrir/));
  await expect(step(page)).not.toContainText(/Manitoba/);
  await expect(step(page)).not.toContainText(/\b0 g\b/);
  await toSection(page,fr?/^Cuisson/:/^Baking/);
  for(const re of [L(/Preheat/,/Préchauffer/),L(/Bake the pizzas/,/Cuire les pizzas/)]){
   await open(page,re);
   const p=await tips(page,fr);
   const g=p.locator('details[data-wood-fire]');
   await expect(g.locator('summary')).toHaveText(L('Running a wood fire','Faire un feu de bois'));
   await g.locator('summary').tap();
   await expect(g).toContainText(L('Which wood should I use, and why is my fire smoky?','Quel bois choisir et pourquoi mon feu fume-t-il ?'));
   await expect(g.locator('[data-wood-sources]')).toContainText('Forno Bravo');
  }
  // Heat recovery stays on Bake.
  await expect(page.locator('[data-step-panel="tips"]:visible').first()).toContainText(L('With wood: how do I recover heat between pizzas?','Au bois : comment relancer la chaleur entre les pizzas ?'));
 });
}
