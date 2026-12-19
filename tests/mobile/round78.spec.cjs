// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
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
 const res=page.getByRole('button',{name:lang==='fr'?/^Reprendre/:/^Resume/}).first();
 await expect(res.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:20000});
 if(await res.isVisible().catch(()=>false))await res.tap();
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

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test(`${lang}: preview opens on the first step; its back returns to the actual source; Previous/Next from step 5 record nothing`,async({page})=>{
  await boot(page,{at:SGT('2026-12-17T18:30'),lang});
  // From the Recipe's "Preparation →": the first step, its back is ‹ Recipe.
  if(!(await page.locator('[data-recipe-next]:visible').count()))await toSection(page,fr?/^Recette/:/^Recipe/);
  await page.locator('[data-recipe-next]:visible').tap();
  await expect(title(page)).toHaveText(L('Start Dough','Pétrir la pâte'),{timeout:20000});
  await expect(step(page).locator('[data-prep-status]')).toHaveText(L('Preview','Aperçu'));
  await expect(step(page).locator('[data-direct-next]')).toContainText(L('Next · 9:15pm · Fold 1','Ensuite · 21h15 · Rabat 1'));
  const back=page.locator('.bh-direct-bar [data-step-source]');
  await expect(back).toHaveAccessibleName(L('Back to Recipe','Retour à la recette'));
  const next=page.locator('.bh-direct-bar [data-step-next]');
  await expect(next).toHaveText(L('Next step ›','Suivante ›'));
  await expect(next).toHaveAccessibleName(L(/^Next step: Bulk|^Next step: Let/,/^Étape suivante\u00a0: /));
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
  for(let i=0;i<4;i++){await page.locator('.bh-direct-bar [data-step-next]').tap();}
  await expect(title(page)).toHaveText(L('Take the dough out of the fridge','Sortir les pâtons'));
  await expect(page.locator(':focus')).toHaveAttribute('data-direct-title','true');
  await page.locator('.bh-direct-bar [data-step-prev]').tap();
  await expect(title(page)).toHaveText(L('Shaped dough into the fridge','Mettre les pâtons au réfrigérateur'));
  await page.locator('.bh-direct-bar [data-step-next]').tap();
  await page.locator('.bh-direct-bar [data-step-next]').tap();
  await expect(title(page)).toHaveText(L('Preheat the oven','Préchauffer le four'));
  await expect(page.locator('.bh-direct-bar [data-step-prev]')).toHaveText(L('‹ Previous step','‹ Précédente'));
  expect(await recorded(page)).toBe(before);
  // The last step: Baking & serving →, which opens that section and starts nothing.
  await page.locator('.bh-direct-bar [data-step-next]').tap();
  await expect(title(page)).toHaveText(L('Bake the pizzas','Cuire les pizzas'));
  await expect(page.locator('[data-direct-oven]')).toHaveAccessibleName(L('Baking & serving →','Cuisson & service →'));
  await oneLine(page.locator('[data-direct-oven]'));
  if(SHOTS&&fr&&w===320)await page.screenshot({path:path.join(SHOTS,'last-step-fr-320.png')});
  await page.locator('[data-direct-oven]').tap();
  await expect(page.locator('h1.bh-page-title:visible')).toHaveText(L('Baking & serving','Cuisson & service'),{timeout:20000});
  expect(await recorded(page)).toBe(before);
  // Baking & serving's "preview the bake" label (a bake under way, its oven far off; coordinator, from round 79's bar
  // measures: « Aperçu de la cuisson → » was cut at 320 px FR) now reads « Voir la cuisson → »: measured in the bar's own
  // brown font against the bar's forward column at this width (the grid's 2fr beside "‹ Preparation", 10 px padding at
  // 320 px), with about 10 % to spare.
  const fit=await page.locator('.bh-step-actions:visible [data-guide-next]').evaluate((el,label)=>{const cs=getComputedStyle(el);const c=document.createElement('canvas').getContext('2d');
   c.font=`${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;const vw=innerWidth,pad=vw<=360?20:36;return {text:c.measureText(label).width,box:(Math.min(vw,680)-32-12)*2/3-pad};},L('Preview baking →','Voir la cuisson →'));
  expect(fit.text*1.1).toBeLessThanOrEqual(fit.box);
 });

 test(`${lang}: at 22:35 the due shaping, the 22:45 step in the green line; reading tomorrow records nothing; All steps marks Reading and Now apart`,async({page})=>{
  await boot(page,{at:SGT('2026-12-17T22:35'),lang});
  await toPrep(page,fr);
  await expect(title(page)).toHaveText(L(/^Divide and shape/,'Diviser et façonner'));
  await expect(step(page).locator('[data-prep-status]')).toHaveText(L('Now','Maintenant'));
  await expect(step(page).locator('[data-direct-next]')).toContainText(L('Next · 10:45pm','Ensuite · 22h45'));
  const w=page.viewportSize().width;
  // Leave the app and return: still there.
  await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'));});
  await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{value:'visible',configurable:true});document.dispatchEvent(new Event('visibilitychange'));});
  await expect(title(page)).toHaveText(L(/^Divide and shape/,'Diviser et façonner'));
  await expect(step(page).locator('[data-direct-next]')).toContainText(L('10:45pm','22h45'));
  const before=await recorded(page);
  // Read tomorrow's take-out: Ahead, one way back to the due step, nothing recorded.
  await page.locator('.bh-direct-bar [data-step-next]').tap();
  await page.locator('.bh-direct-bar [data-step-next]').tap();
  await expect(title(page)).toHaveText(L('Take the dough out of the fridge','Sortir les pâtons'));
  await expect(step(page).locator('[data-prep-status]')).toHaveText(L('Ahead','En avance'));
  const backTo=step(page).locator('[data-direct-back-to-due]');
  await expect(backTo).toContainText(L(/Back to · 10:30pm · \S/,/Revenir · 22h30 · \S/));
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
  await expect(sheet.locator('[data-sheet-now]')).toContainText(L('Divide and shape','Diviser et façonner'));
  await expect(sheet.locator('[data-sheet-now] [data-sheet-mark="reading"]')).toHaveCount(0);
  await expect(sheet.locator('[data-sheet-folds]')).toContainText(L('Folds · 9:15pm, 9:45pm','Rabats · 21h15, 21h45'));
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
  await expect(title(page)).toHaveText(L(/^Divide and shape/,'Diviser et façonner'));
  // "Back to · …" returns to the due step; nothing recorded throughout.
  await page.locator('.bh-direct-bar [data-step-next]').tap();
  await step(page).locator('[data-direct-back-to-due]').tap();
  await expect(title(page)).toHaveText(L(/^Divide and shape/,'Diviser et façonner'));
  expect(await recorded(page)).toBe(before);
  await noOverflow(page);
 });

 test(`${lang}: a 9:45pm reminder lands on the second fold; Previous then Next records nothing`,async({page})=>{
  await boot(page,{at:SGT('2026-12-17T21:45'),lang});
  await toPrep(page,fr);
  await expect(step(page).locator('[data-prep-status]')).toHaveText(L('Now','Maintenant'));
  // Owner (review-2 p. 3): fold 2 is the action at hand, so the green line names what follows it.
  await expect(step(page).locator('[data-direct-next]')).toContainText(L('Next · 10:30pm · Divide and shape','Ensuite · 22h30 · Diviser et façonner'));
  const fold2=step(page).locator('[data-fold-tick="fold-2"]');
  await expect(fold2).toBeVisible();
  const b=await fold2.boundingBox(),h=page.viewportSize().height;
  expect(b.y).toBeGreaterThanOrEqual(0);expect(b.y+b.height).toBeLessThanOrEqual(h);
  if(SHOTS&&fr&&page.viewportSize().width===320){await step(page).locator('[data-direct-next]').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(SHOTS,'due-step-green-line-inside-fr-320.png')});}
  const t=await title(page).textContent();
  const before=await recorded(page);
  await page.locator('.bh-direct-bar [data-step-prev]').tap();
  await page.locator('.bh-direct-bar [data-step-next]').tap();
  await expect(title(page)).toHaveText(t);
  expect(await recorded(page)).toBe(before);
  // Fold 2 ticked: likewise, what follows it.
  await step(page).locator('[data-fold-tick="fold-2"]').tap();
  await expect(step(page).locator('[data-direct-next]')).toContainText(L('Next · 10:30pm · Divide and shape','Ensuite · 22h30 · Diviser et façonner'));
 });
}
