// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {nextStep,nextIs,openPreparation}=require('./direct-bar.cjs'); // round 114: past a due step (the bar then holds only "Step done") through All steps
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →
const {answerMixFromHome,answerMixInGuide}=require('./answer-mix.cjs'); // round 111: the mix question is answered once, as a baker would (on Home; in the guide where a bake saved before Home knew its mix)
const fs=require('node:fs'),path=require('node:path');

// 19 Dec 2026 round 78 (CLAUDE.md, round 78): Preparation as a direct guide. One step fills the page; "‹ Previous" and
// "Next ›" move one step in the displayed order and record nothing; the green line names the next outstanding timed
// action; "All steps ›" opens the overview as a dialog with "Reading" and "Now" marks. The reviewer's pass tests on the
// classic Neapolitan (r73 fixture: Thu 20:00 mix, folds 21:15/21:45, 22:30 shape, 22:45 fridge, Fri 17:15 take-out,
// 18:45 preheat, 19:30 bake). EN/FR, 320 and 390.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const fixture=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
const neapolitan=fixture('r73-neapolitan.json');
async function boot(page,{at,lang}){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([st])=>{if(location.protocol==='about:'||localStorage.getItem('bh_session_v1'))return;localStorage.setItem('bh_pointers_v1','all');for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},[neapolitan]);
 await page.goto(lang==='fr'?'/fr':'/');
 const res=page.locator(HOME_RESUME).first();
 await expect(res.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:20000});
 if(await res.isVisible().catch(()=>false)){await answerMixFromHome(page);await res.tap();await answerMixInGuide(page);}
 await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:20000});
}
async function toSection(page,re){await page.locator('.bh-bake-navigator-trigger').first().tap();await page.getByRole('dialog').getByRole('button',{name:re}).first().tap();await page.waitForTimeout(600);}
async function toPrep(page,fr){if(!(await page.locator('[data-direct-step]:visible').count()))await toSection(page,fr?/^Préparation/:/^Preparation/);await expect(page.locator('[data-direct-title]:visible')).toHaveCount(1,{timeout:20000});}
const step=page=>page.locator('section[data-direct-step]:visible');
const title=page=>page.locator('[data-direct-title]:visible');
/** What the baker has recorded: the session's facts and every guide tick. */
const recorded=page=>page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('bh_session_v1')||'{}');
 return JSON.stringify({ex:s.execution??null,mix:s.mixExecution??null,feeds:s.starterFeedRecords??null,ticks:Object.keys(localStorage).filter(k=>k.startsWith('bh_guide_done_v2')&&!/:(plan|open|view|steps)/.test(k)).sort().map(k=>[k,localStorage.getItem(k)])});});
/** One line: no overflow, and every text box of the label on one line top. */
async function oneLine(loc){const r=await loc.evaluate(el=>{const tops=[];const walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
 for(let n=walk.nextNode();n;n=walk.nextNode()){if(!n.textContent.trim()||n.parentElement.closest('.bh-visually-hidden'))continue;const range=document.createRange();range.selectNodeContents(n);
  for(const x of range.getClientRects())if(x.width>0)tops.push(x.top+x.height/2);}
 const rows=[];for(const t of tops.sort((a,b)=>a-b))if(!rows.length||t-rows[rows.length-1]>4)rows.push(t);
 return {over:el.scrollWidth>el.clientWidth+1,lines:rows.length};});
 expect(r.over).toBe(false);expect(r.lines).toBeLessThanOrEqual(1);}
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);}
/** About 10 % to spare for WebKit: the row's labels' own widths and gaps against the row. */
async function spare(row){const r=await row.evaluate(el=>{let used=0;const kids=Array.from(el.children);for(const k of kids){const range=document.createRange();range.selectNodeContents(k);used+=range.getBoundingClientRect().width;}
 return {used:used*1.1+(kids.length-1)*parseFloat(getComputedStyle(el).columnGap||'0'),box:el.clientWidth};});expect(r.used).toBeLessThanOrEqual(r.box+0.5);}
const SHOTS=process.env.R78_SHOTS;

// Round 114: the bar's forward button names the step it opens, with its time under it (it read "Next step ›"); the green line that said the same is gone.
for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test(`${lang}: preview opens on the first step; its back returns to the actual source; Previous/Next from step 5 record nothing`,async({page})=>{
  await boot(page,{at:SGT('2026-12-17T18:30'),lang});
  // Preparation opens on the first step. Round 114: before the plan starts it is reached from "Your bake".
  if(!(await page.locator('[data-recipe-next]:visible').count()))await toSection(page,fr?/^Recette/:/^Recipe/);
  await openPreparation(page,fr);
  await expect(title(page)).toHaveText(L('Start Dough','Pétrir la pâte'),{timeout:20000});
  await expect(step(page).locator('[data-prep-status]')).toHaveText(L('Preview','Aperçu'));
  await nextIs(page,expect,L('Fold 1','Rabat 1'),L('9:15pm','21h15'));
  const back=page.locator('.bh-direct-bar [data-step-source]');
  await expect(back).toHaveAccessibleName(L('Back to Recipe','Retour à la recette'));
  const next=page.locator('.bh-direct-bar [data-step-next]');
  await expect(next).toHaveAccessibleName(L(/^Next step: \S/,/^Étape suivante\u00a0: \S/));
  // Round 82: the rise is no page; its first fold is the next page.
  await expect(next).toHaveAccessibleName(L(/^Next step: Fold 1, Thu 9:15pm$/,/^Étape suivante\u00a0: Rabat 1, jeu\. 21h15$/));
  // The bar does not say "Next" with another time than the green line on the same screen.
  await expect(page.locator('.bh-bake-navigator').first()).not.toContainText(L('Next:','Ensuite :'));
  for(const loc of [step(page).locator('[data-prep-status]'),step(page).locator('[data-all-steps]'),next,back])await oneLine(loc);
  await spare(step(page).locator('[data-direct-head] > div').first());await spare(page.locator('.bh-direct-bar'));
  await noOverflow(page);
  const w=page.viewportSize().width;
  if(SHOTS&&fr&&w===320)await page.screenshot({path:path.join(SHOTS,'preview-first-step-fr-320.png')});
  await back.tap();
  await expect(page.locator('[data-recipe-plan]:visible').first()).toBeVisible({timeout:20000});
  // From the Shopping list: ‹ Shopping. Preparation reopens on the step last read.
  await toSection(page,fr?/^Courses|^Liste de courses/:/^Shopping/);
  await page.locator('.bh-step-actions:visible').getByRole('button',{name:fr?/^Préparation/:/^Preparation/}).tap();
  await expect(title(page)).toHaveText(L('Start Dough','Pétrir la pâte'),{timeout:20000});
  await expect(page.locator('.bh-direct-bar [data-step-source]')).toHaveAccessibleName(L('Back to Shopping list','Retour aux courses'));
  // Walk to step 5 (Fri take-out), then Previous and Next: 4 and 6, nothing recorded.
  const before=await recorded(page);
  for(let i=0;i<4;i++){await nextStep(page);}
  await expect(title(page)).toHaveText(L('Take the dough out of the fridge','Sortir les pâtons'));
  await expect(page.locator(':focus')).toHaveAttribute('data-direct-title','true');
  await page.locator('.bh-direct-bar [data-step-prev]').tap();
  // Round 82: the shaping (22:30–22:45) and the fridge (22:45) are one kitchen visit, one page named by both.
  await expect(title(page)).toHaveText(L('Shape the balls and refrigerate','Façonner et mettre au frigo'));
  await nextStep(page);
  // Round 81 (owner): Preparation ends before the oven: the take-out is its last page (the oven's steps are Baking &
  // serving's), and it leads on with "Baking & serving →", which opens that section and starts nothing.
  await expect(title(page)).toHaveText(L('Take the dough out of the fridge','Sortir les pâtons'));
  await expect(page.locator('.bh-direct-bar [data-step-prev]')).toHaveText(L('‹ Previous step','‹ Précédente'));
  expect(await recorded(page)).toBe(before);
  await expect(page.locator('.bh-direct-bar [data-step-next]')).toHaveCount(0);
  await expect(page.locator('[data-direct-oven]')).toHaveAccessibleName(L(/^Next step: Preheat the oven/,/^Étape suivante\u00a0: Préchauffer le four/)) /* round 114: the button names the step it opens */;
  await oneLine(page.locator('[data-direct-oven]'));
  if(SHOTS&&fr&&w===320)await page.screenshot({path:path.join(SHOTS,'last-step-fr-320.png')});
  await page.locator('[data-direct-oven]').tap();
  // Round 81: Baking & serving is the same direct guide: its first page, Preheat (its section title for screen readers).
  await expect(title(page)).toHaveText(L('Preheat the oven','Préchauffer le four'),{timeout:20000});
  await expect(page.locator('h1.bh-page-title.bh-visually-hidden')).toHaveText(L('Baking & serving','Cuisson & service'));
  expect(await recorded(page)).toBe(before);
  // Round 81: Baking & serving's "Voir la cuisson →" button (coordinator, round 78) is gone with its footer; the bar is
  // ‹ Preparation / Next step › (measured in round81.spec).
 });

 test(`${lang}: at 22:35 the due shaping, the 22:45 step in the green line; reading tomorrow records nothing; All steps marks Reading and Now apart`,async({page})=>{
  await boot(page,{at:SGT('2026-12-17T22:35'),lang});
  await toPrep(page,fr);
  // Round 82: the due shaping shares its page with the 22:45 fridge (one kitchen visit); the green line sits under the
  // page's last part, so it is read on the page, not inside the head's section.
  const PAGE=L('Shape the balls and refrigerate','Façonner et mettre au frigo');
  await expect(title(page)).toHaveText(PAGE);
  await expect(step(page).locator('[data-prep-status]')).toHaveText(L('Now','Maintenant'));
  await expect(page.locator('section[data-direct-step]:visible').last()).toContainText(L('10:45pm','22h45'));
  const w=page.viewportSize().width;
  // Leave the app and return: still there.
  await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'));});
  await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{value:'visible',configurable:true});document.dispatchEvent(new Event('visibilitychange'));});
  await expect(title(page)).toHaveText(PAGE);
  await expect(page.locator('section[data-direct-step]:visible').last()).toContainText(L('10:45pm','22h45'));
  const before=await recorded(page);
  // Read tomorrow's take-out: Ahead, one way back to the due step, nothing recorded.
  // Round 82: the take-out is the next page (the fridge is on the shaping's page).
  await nextStep(page);
  await expect(title(page)).toHaveText(L('Take the dough out of the fridge','Sortir les pâtons'));
  await expect(step(page).locator('[data-prep-status]')).toHaveText(L('Ahead','En avance'));
  const backTo=step(page).locator('[data-direct-back-to-due]');
  await expect(backTo).toContainText(L(/Back to \S.* · 10:30pm/,/Revenir\u00a0: \S.* · 22h30/)); // round 102: the way back reads the step, then its time (it read "Back to · 7:45pm · Fold 2")
  await oneLine(backTo.locator('.bh-one-line'));
  if(SHOTS&&fr&&w===320){await backTo.scrollIntoViewIfNeeded();await page.screenshot({path:path.join(SHOTS,'reading-ahead-fr-320.png')});await page.evaluate(()=>window.scrollTo(0,0));}
  expect(await recorded(page)).toBe(before);
  // All steps: Reading on the take-out, Now on the shaping; a dialog; Close restores the step and its scroll.
  // A small scroll that keeps the link clear of the sticky bars (a tap under them would scroll the page first).
  // Mobile WebKit has no mouse wheel: mark the reader's first scroll (usePageTop, round71.spec), then scroll by script.
  await page.evaluate(()=>window.dispatchEvent(new Event('touchmove')));
  await page.evaluate(()=>window.scrollBy(0,30));await page.waitForTimeout(300);
  const y=await page.evaluate(()=>window.scrollY);expect(y).toBeGreaterThan(0);
  await step(page).locator('[data-all-steps]').tap();
  const sheet=page.getByRole('dialog',{name:L('All steps','Toutes les étapes')});
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('[data-sheet-reading] [data-sheet-mark="reading"]')).toHaveText(L('Reading','Vous lisez'));
  await expect(sheet.locator('[data-sheet-reading]')).toContainText(L('Take the dough out of the fridge','Sortir les pâtons'));
  await expect(sheet.locator('[data-sheet-now]')).toContainText(PAGE);
  await expect(sheet.locator('[data-sheet-now] [data-sheet-mark="reading"]')).toHaveCount(0);
  // Round 82: the folds are rows of their own; the shaping's row lists its two actions and times.
  await expect(sheet.locator('[data-sheet-row]').filter({hasText:L('Fold 2','Rabat 2')})).toContainText(L('9:45pm','21h45'));
  await expect(sheet.locator('[data-sheet-actions]')).toContainText(L('10:30pm Shape the balls · 10:45pm Into the fridge','22h30 Façonner · 22h45 Pâtons au frigo'));
  await expect(sheet.locator('[data-sheet-wait]').first()).toBeVisible();
  await expect(sheet.locator('[data-sheet-summary] [data-add-calendar]')).toBeVisible();
  await expect(sheet.getByRole('button',{name:L('Close','Fermer')})).toBeFocused();
  await expect(page.locator('.bh-direct-bar')).toBeHidden();
  if(SHOTS&&fr&&w===320)await page.screenshot({path:path.join(SHOTS,'all-steps-sheet-fr-320.png')});
  await sheet.getByRole('button',{name:L('Close','Fermer')}).tap();
  await expect(sheet).toHaveCount(0);
  await expect(title(page)).toHaveText(L('Take the dough out of the fridge','Sortir les pâtons'));
  expect(Math.abs(await page.evaluate(()=>window.scrollY)-y)).toBeLessThanOrEqual(2);
  await expect(step(page).locator('[data-all-steps]')).toBeFocused();
  // A click that does not focus the button (WebKit's tap): the focus still returns to it, not to the page.
  await page.evaluate(()=>document.activeElement?.blur());
  await step(page).locator('[data-all-steps]').evaluate(b=>b.click());await expect(sheet).toBeVisible();
  await sheet.getByRole('button',{name:L('Close','Fermer')}).evaluate(b=>b.click());await expect(sheet).toHaveCount(0);
  await expect(step(page).locator('[data-all-steps]')).toBeFocused();
  expect(Math.abs(await page.evaluate(()=>window.scrollY)-y)).toBeLessThanOrEqual(2);
  // Escape and the browser's Back close it too; the page stays.
  await step(page).locator('[data-all-steps]').tap();await expect(sheet).toBeVisible();
  await page.keyboard.press('Escape');await expect(sheet).toHaveCount(0);
  await step(page).locator('[data-all-steps]').tap();await expect(sheet).toBeVisible();
  await page.goBack();await expect(sheet).toHaveCount(0);
  await expect(title(page)).toHaveText(L('Take the dough out of the fridge','Sortir les pâtons'));
  // A row opens its step.
  await step(page).locator('[data-all-steps]').tap();
  await sheet.locator('[data-sheet-now]').tap();
  await expect(title(page)).toHaveText(PAGE);
  // "Back to · …" returns to the due step; nothing recorded throughout.
  await nextStep(page);
  await step(page).locator('[data-direct-back-to-due]').tap();
  await expect(title(page)).toHaveText(PAGE);
  expect(await recorded(page)).toBe(before);
  await noOverflow(page);
 });

 test(`${lang}: a 9:45pm reminder lands on the second fold; Previous then Next records nothing`,async({page})=>{
  await boot(page,{at:SGT('2026-12-17T21:45'),lang});
  await toPrep(page,fr);
  await expect(step(page).locator('[data-prep-status]')).toHaveText(L('Now','Maintenant'));
  // Owner (review-2 p. 3): fold 2 is the action at hand, so the green line names what follows it.
  await nextIs(page,expect,L('Divide and shape','Diviser et façonner'),L('10:30pm','22h30'));
  const fold2=step(page).locator('[data-fold-tick="fold-2"]');
  await expect(fold2).toBeVisible();
  const b=await fold2.boundingBox(),h=page.viewportSize().height;
  expect(b.y).toBeGreaterThanOrEqual(0);expect(b.y+b.height).toBeLessThanOrEqual(h);
  if(SHOTS&&fr&&page.viewportSize().width===320){await step(page).locator('[data-direct-next]').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(SHOTS,'due-step-green-line-inside-fr-320.png')});}
  const t=await title(page).textContent();
  const before=await recorded(page);
  await page.locator('.bh-direct-bar [data-step-prev]').tap();
  await nextStep(page);
  await expect(title(page)).toHaveText(t);
  expect(await recorded(page)).toBe(before);
  // Fold 2 ticked: likewise, what follows it.
  await step(page).locator('[data-fold-tick="fold-2"]').tap();
  await nextIs(page,expect,L('Divide and shape','Diviser et façonner'),L('10:30pm','22h30'));
 });
}
