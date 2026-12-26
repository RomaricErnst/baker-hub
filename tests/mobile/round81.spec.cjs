// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {nextStep,nextIs,openPreparation}=require('./direct-bar.cjs'); // round 114: past a due step (the bar then holds only "Step done") through All steps
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →
const {answerMixFromHome,answerMixInGuide}=require('./answer-mix.cjs'); // round 111: the mix question is answered once, as a baker would (on Home; in the guide where a bake saved before Home knew its mix)
const fs=require('node:fs'),path=require('node:path');

// 19 Dec 2026 round 81 (CLAUDE.md, round 81; owner: "a few repeats at the end of preparation, need to streamline"): the
// oven steps live in one place. Preparation's direct guide ends before the oven (its last page, the take-out, leads on
// with "Baking & serving →"); Baking & serving is the same direct guide (one oven step per page, ‹ Preparation on its
// first page, ‹ Previous step / Next step ›, the bake order after Bake with pizzas chosen); "All steps" still lists the
// whole day, the oven last, and a row of the oven opens Baking & serving on it; at the oven's time Home and the bar open
// Baking & serving on the due step; the arrows record nothing; one sentence per oven fact (no "Allow 30–45 min" beside a
// timed preheat, the floor check once, as the launch condition). The classic Neapolitan (r73 fixture: Thu 20:00 mix,
// Fri 17:15 take-out, 18:45 preheat, 19:30 bake). EN/FR, 320 and 390.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const fixture=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
const neapolitan=fixture('r73-neapolitan.json');
/** The fixture with another oven (the plan's preheat follows the oven). */
function withOven(ovenType,ovenConstruction){const st={...neapolitan};const s=JSON.parse(st.bh_session_v1);s.ovenType=ovenType;s.ovenConstruction=ovenConstruction;st.bh_session_v1=JSON.stringify(s);return st;}
async function boot(page,{at,lang,state=neapolitan}){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([st])=>{if(location.protocol==='about:'||localStorage.getItem('bh_session_v1'))return;localStorage.setItem('bh_pointers_v1','all');for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},[state]);
 await page.goto(lang==='fr'?'/fr':'/');
 const res=page.locator(HOME_RESUME).first();
 await expect(res.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:20000});
 if(await res.isVisible().catch(()=>false)){await answerMixFromHome(page);await res.tap();await answerMixInGuide(page);}
 await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:20000});
}
async function toSection(page,re){await page.locator('.bh-bake-navigator-trigger').first().tap();await page.getByRole('dialog').getByRole('button',{name:re}).first().tap();await page.waitForTimeout(600);}
const step=page=>page.locator('section[data-direct-step]:visible');
const title=page=>page.locator('[data-direct-title]:visible');
const bar=page=>page.locator('.bh-direct-bar:visible');
/** What the baker has recorded: the session's facts and every guide tick. */
const recorded=page=>page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('bh_session_v1')||'{}');
 return JSON.stringify({ex:s.execution??null,mix:s.mixExecution??null,feeds:s.starterFeedRecords??null,ticks:Object.keys(localStorage).filter(k=>k.startsWith('bh_guide_done_v2')&&!/:(plan|open|view|steps|cook)/.test(k)).sort().map(k=>[k,localStorage.getItem(k)])});});
/** One line: no overflow, and every text box of the label on one line top. */
async function oneLine(loc){const r=await loc.evaluate(el=>{const tops=[];const walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
 for(let n=walk.nextNode();n;n=walk.nextNode()){if(!n.textContent.trim()||n.parentElement.closest('.bh-visually-hidden'))continue;const range=document.createRange();range.selectNodeContents(n);
  for(const x of range.getClientRects())if(x.width>0)tops.push(x.top+x.height/2);}
 const rows=[];for(const t of tops.sort((a,b)=>a-b))if(!rows.length||t-rows[rows.length-1]>4)rows.push(t);
 return {over:el.scrollWidth>el.clientWidth+1,lines:rows.length};});
 expect(r.over).toBe(false);expect(r.lines).toBeLessThanOrEqual(1);}
/** About 10 % to spare for WebKit: the row's labels' own widths and gaps against the row. */
async function spare(row){const r=await row.evaluate(el=>{let used=0;const kids=Array.from(el.children).filter(k=>k.getBoundingClientRect().width>0);for(const k of kids){const range=document.createRange();range.selectNodeContents(k);used+=range.getBoundingClientRect().width;}
 return {used:used*1.1+(kids.length-1)*parseFloat(getComputedStyle(el).columnGap||'0'),box:el.clientWidth};});expect(r.used).toBeLessThanOrEqual(r.box+0.5);}
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);}
async function targets(page){for(const b of await bar(page).locator('button').all())expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);}
/** The time line's first row holds the time, its length and the countdown on one line, unclipped (a long span may wrap). */
async function timeLine(loc){const r=await loc.evaluate(el=>{const n=el.querySelector('[data-not-yet]');const rects=n?[...n.getClientRects()].filter(x=>x.width>0):[];
 const range=document.createRange();range.setStart(el.firstChild,0);range.setEnd(el.firstChild,1);const first=range.getBoundingClientRect();
 return {clip:el.scrollWidth>el.clientWidth+1,rows:rects.length,same:rects.length?Math.abs(rects[0].top-first.top)<4:false};});
 expect(r.clip).toBe(false);return r;}
const SHOTS=process.env.R81_SHOTS;
async function shot(page,name){if(SHOTS&&page.viewportSize().width===390)await page.screenshot({path:path.join(SHOTS,name+'.png')});}

// Round 114: the bar's forward button names the step it opens, with its time under it (it read "Next step ›"); the green line that said the same is gone.
for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 const PREHEAT=L('Preheat the oven','Préchauffer le four'),BAKE=L('Bake the pizzas','Cuire les pizzas'),TAKEOUT=L('Take the dough out of the fridge','Sortir les pâtons');

 test(`${lang}: Preparation ends before the oven; All steps still lists it; Baking & serving is one oven step per page; the arrows record nothing`,async({page})=>{
  await boot(page,{at:SGT('2026-12-17T18:30'),lang});
  if(!(await page.locator('[data-recipe-next]:visible').count()))await toSection(page,fr?/^Recette/:/^Recipe/);
  await openPreparation(page,fr);
  await expect(title(page)).toHaveText(L('Start Dough','Pétrir la pâte'),{timeout:20000});
  const before=await recorded(page);
  // Every Preparation page, Next by Next: none is the preheat or the bake; the last is the take-out.
  const titles=[(await title(page).textContent()).trim()];
  while(await bar(page).locator('[data-step-next]').count()){await nextStep(page);titles.push((await title(page).textContent()).trim());}
  expect(titles).not.toContain(PREHEAT);expect(titles).not.toContain(BAKE);
  expect(titles[titles.length-1]).toBe(TAKEOUT);
  // Its time line carries the countdown once ("Fri 5:15pm · 2 h 15 · in 22 h 45"), no "Not yet" sentence.
  await expect(step(page).locator('[data-direct-when]')).toContainText(L('Fri 5:15pm · 2 h 15 · in 22 h 45','ven. 17h15 · 2 h 15 · dans 22 h 45'));
  await expect(step(page)).not.toContainText(L('Not yet','Pas encore'));
  {const r=await timeLine(step(page).locator('[data-direct-when]'));expect(r.rows).toBe(1);expect(r.same).toBe(true);}
  // Its green line names the preheat; its brown button leads on to Baking & serving.
  await nextIs(page,expect,L('Preheat the oven','Préchauffer le four'),L('6:45pm','18h45'));
  const oven=bar(page).locator('[data-direct-oven]');
  await expect(oven).toHaveAccessibleName(L(/^Next step: Preheat the oven/,/^Étape suivante\u00a0: Préchauffer le four/)) /* round 114: the button names the step it opens */;
  await oneLine(oven);await spare(bar(page));await targets(page);
  await shot(page,`prep-last-page-${lang}`);
  // "All steps": the whole day, the oven's two steps last; a tap on Bake opens Baking & serving on Bake.
  await step(page).locator('[data-all-steps]').tap();
  const sheet=page.getByRole('dialog',{name:L('All steps','Toutes les étapes')});
  await expect(sheet).toBeVisible();
  const rows=sheet.locator('[data-sheet-row]');
  const n=await rows.count();
  await expect(rows.nth(n-2)).toContainText(PREHEAT);await expect(rows.nth(n-1)).toContainText(BAKE);
  await expect(sheet.locator('[data-sheet-reading]')).toContainText(TAKEOUT);
  await shot(page,`all-steps-sheet-${lang}`);
  await rows.nth(n-1).tap();
  await expect(sheet).toHaveCount(0);
  await expect(title(page)).toHaveText(BAKE,{timeout:20000});
  await expect(page.locator('h1.bh-page-title.bh-visually-hidden')).toHaveText(L('Baking & serving','Cuisson & service'));
  await expect(step(page)).toHaveCount(1);
  await expect(step(page).locator('[data-prep-status]')).toHaveText(L('Preview','Aperçu'));
  // Bake is the last oven page: no pizzas chosen, nothing done, so nothing on the right; ‹ Previous step on the left.
  await expect(bar(page).locator('[data-step-next]')).toHaveCount(0);
  await expect(bar(page).locator('[data-cook-pizzas],[data-guide-rate]')).toHaveCount(0);
  await expect(bar(page).locator('[data-step-prev]')).toHaveText(L('‹ Previous step','‹ Précédente'));
  await expect(page.locator('.bh-step-actions:visible [data-guide-next]')).toHaveCount(0);
  // The bake's span with its countdown ("Fri 7:30–8:30pm · in 25 h") may wrap at 320 px, never clip.
  await expect(step(page).locator('[data-direct-when] [data-not-yet]')).toHaveText(L(' · in 25 h',' · dans 25 h'));
  await timeLine(step(page).locator('[data-direct-when]'));
  await expect(step(page)).not.toContainText(L('Not yet','Pas encore'));
  // The floor check said once, as the launch condition (a home oven here: the standard steps).
  await expect(step(page)).not.toContainText(L('one last time','une dernière fois'));
  await shot(page,`baking-bake-page-${lang}`);
  // Previous: Preheat, the first page: ‹ Preparation on the left, Next step › on the right; its green line names the bake.
  await bar(page).locator('[data-step-prev]').tap();
  await expect(title(page)).toHaveText(PREHEAT);
  await expect(page.locator(':focus')).toHaveAttribute('data-direct-title','true');
  const back=bar(page).locator('[data-step-source]');
  await expect(back).toContainText(L('‹ Preparation','‹ Préparation')); // shown short, the whole phrase is its name (BackLabel)
  await expect(back).toHaveAccessibleName(L('Back to Preparation','Retour à la préparation'));
  await expect(bar(page).locator('[data-step-next]')).toHaveAccessibleName(L(/^Next step: \S/,/^Étape suivante\u00a0: \S/));
  await nextIs(page,expect,L('Bake the pizzas','Cuire les pizzas'),L('7:30pm','19h30'));
  // The standard home oven's 45 min preheat: the time line gives it; no "Allow 45 min" beside it, its reason under it.
  await expect(step(page).locator('[data-direct-when]')).toContainText(L('45 min','45 min'));
  // Coordinator: the step's time once: "Fri 6:45pm · 45 min · in 24 h 15" on its time line, no "Not yet: at …" sentence.
  await expect(step(page).locator('[data-direct-when]')).toContainText(L('Fri 6:45pm · 45 min · in 24 h 15','ven. 18h45 · 45 min · dans 24 h 15'));
  await expect(step(page)).not.toContainText(L('Not yet','Pas encore'));
  {const r=await timeLine(step(page).locator('[data-direct-when]'));expect(r.rows).toBe(1);expect(r.same).toBe(true);}
  await expect(step(page)).not.toContainText(L('Allow 45 min','Comptez 45 min'));
  await expect(step(page).locator('[data-direct-note]')).toHaveText(L('The tray must hold its heat through each pizza.','La plaque doit garder sa chaleur d’une pizza à l’autre.'));
  for(const loc of [back,bar(page).locator('[data-step-next]'),step(page).locator('[data-prep-status]'),step(page).locator('[data-all-steps]')])await oneLine(loc);
  await spare(bar(page));await spare(step(page).locator('[data-direct-head] > div').first());await targets(page);await noOverflow(page);
  await shot(page,`baking-preheat-page-${lang}`);
  await nextStep(page);
  await expect(title(page)).toHaveText(BAKE);
  expect(await recorded(page)).toBe(before);
  // ‹ Preparation from the first oven page goes back; Baking & serving then reopens on the step last read there.
  await bar(page).locator('[data-step-prev]').tap();await back.tap();
  await expect(title(page)).not.toHaveText(PREHEAT,{timeout:20000});
  await toSection(page,fr?/^Cuisson/:/^Baking/);
  await expect(title(page)).toHaveText(PREHEAT,{timeout:20000});
  expect(await recorded(page)).toBe(before);
 });

 test(`${lang}: a tabletop pizza oven says each fact once: no "Allow 30–45 min" beside the timed preheat, the floor check is the launch condition`,async({page})=>{
  await boot(page,{at:SGT('2026-12-17T18:30'),lang,state:withOven('pizza_oven','tabletop')});
  await toSection(page,fr?/^Cuisson/:/^Baking/);
  await expect(title(page)).toHaveText(PREHEAT,{timeout:20000});
  await expect(step(page).locator('[data-direct-when]')).toContainText(/\d+\s?min|\d\s?h/);
  await expect(step(page)).not.toContainText(L('Allow 30–45 min','Comptez 30–45 min'));
  await expect(step(page)).not.toContainText(L('infrared','infrarouge'));
  await expect(step(page).locator('[data-direct-note]')).toHaveText(L('The stone must heat through, not just its surface.','La pierre doit chauffer à cœur, pas seulement en surface.'));
  await nextStep(page);
  await expect(title(page)).toHaveText(BAKE);
  await expect(step(page)).toContainText(L('Launch when the floor reads','Enfournez quand la sole affiche'));
  await expect(step(page)).not.toContainText(L('one last time','une dernière fois'));
  await noOverflow(page);
 });

 test(`${lang}: with pizzas chosen, the Bake page leads on to the bake order`,async({page})=>{
  await boot(page,{at:SGT('2026-12-17T18:30'),lang});
  if(!(await page.locator('[data-add-fillings]:visible').count()))await toSection(page,fr?/^Recette/:/^Recipe/);
  await page.locator('[data-add-fillings]:visible').tap();
  const card=page.getByRole('group',{name:/^Margherita(?: · \d+)?$/});
  for(let i=0;i<2;i++)await card.getByRole('button',{name:/^\+/}).tap();
  await toSection(page,fr?/^Cuisson/:/^Baking/);
  await expect(title(page)).toHaveText(PREHEAT,{timeout:20000});
  const before=await recorded(page);
  await nextStep(page);
  await expect(title(page)).toHaveText(BAKE);
  const order=bar(page).locator('[data-cook-pizzas]');
  // Round 95: the button names the page it opens, "My pizzas" (it read "Bake order"), the cards page's title.
  await expect(order).toHaveText(L('My pizzas →','Mes pizzas →'));
  await expect(page.locator('[data-cook-pizzas]:visible')).toHaveCount(1);
  await oneLine(order);await spare(bar(page));await targets(page);
  expect(await recorded(page)).toBe(before);
  await order.tap();
  await expect(page.getByRole('heading',{name:L('My pizzas','Mes pizzas')}).first()).toBeVisible({timeout:20000});
  await expect(page.locator('[data-cook-back]:visible')).toHaveAccessibleName(L('Back to Preparation','Retour à la préparation'));
  expect(await recorded(page)).toBe(before);
 });

 test(`${lang}: at the oven's time, Home and the bar open Baking & serving on the due step`,async({page})=>{
  // 18:50: the preheat (18:45) is due. Home's Resume opens Baking & serving on it.
  await boot(page,{at:SGT('2026-12-18T18:50'),lang});
  await expect(title(page)).toHaveText(PREHEAT,{timeout:20000});
  await expect(step(page).locator('[data-prep-status]')).toHaveText(L('Now','Maintenant'));
  await expect(step(page).locator('[data-not-yet]')).toHaveCount(0); // due: the status word says Now, no countdown
  // Preparation then the bar's Baking & serving: the due step again.
  await toSection(page,fr?/^Préparation/:/^Preparation/);
  await expect(title(page)).not.toHaveText(PREHEAT);
  await expect(bar(page).locator('[data-step-next],[data-direct-oven]').first()).toBeVisible();
  await toSection(page,fr?/^Cuisson/:/^Baking/);
  await expect(title(page)).toHaveText(PREHEAT,{timeout:20000});
  // From Preparation's last page, Baking & serving → lands on the due oven step too.
  await toSection(page,fr?/^Préparation/:/^Preparation/);
  await step(page).locator('[data-all-steps]').tap();
  const sheet=page.getByRole('dialog',{name:L('All steps','Toutes les étapes')});
  await expect(sheet.locator('[data-sheet-now]')).toContainText(PREHEAT);
  await sheet.getByRole('button',{name:new RegExp(TAKEOUT)}).first().tap();
  await bar(page).locator('[data-direct-oven]').tap();
  await expect(title(page)).toHaveText(PREHEAT,{timeout:20000});
 });

 test(`${lang}: at the bake's time Home opens Baking & serving on Bake`,async({page})=>{
  await boot(page,{at:SGT('2026-12-18T19:35'),lang});
  await expect(title(page)).toHaveText(BAKE,{timeout:20000});
  await expect(step(page).locator('[data-prep-status]')).toHaveText(L('Now','Maintenant'));
  await expect(bar(page).locator('[data-step-prev]')).toBeVisible();
 });
}
