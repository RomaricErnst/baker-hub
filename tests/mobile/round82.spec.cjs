// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {nextStep,nextIs}=require('./direct-bar.cjs'); // round 114: past a due step (the bar then holds only "Step done") through All steps
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →
const {answerMixFromHome,answerMixInGuide}=require('./answer-mix.cjs'); // round 111: the mix question is answered once, as a baker would (on Home; in the guide where a bake saved before Home knew its mix)
const fs=require('node:fs'),path=require('node:path');

// 20 Dec 2026 round 82 (CLAUDE.md, round 82; owner-approved 19 Dec: "Group instructions when convenient, but preserve every
// independently timed action and reminder"): one page per kitchen visit. The classic Neapolitan (r73 fixture: Thu 20:00
// mix, rise with folds 21:15 and 21:45, 22:30 shape, 22:45 into the fridge, Fri 17:15 take-out, 18:45 preheat, 19:30 bake):
// the shaping and the fridge are one page with two named controls, each ticked on its own; the folds are two pages; the
// preheat stays its own page; a reload keeps the ticks; Home and the bar name the individual action. EN/FR, 320 and 390.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const neapolitan=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','r73-neapolitan.json'),'utf8'));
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
const head=page=>page.locator('section[data-direct-step]:visible');
const title=page=>page.locator('[data-direct-title]:visible');
const bar=page=>page.locator('.bh-direct-bar:visible');
/** Round 114: one action's own control, wherever it sits (the bar when due, "Done · Undo" above it, else on its line). */
const ctl=(page,title)=>page.locator(`[data-action-done="${title}"]:visible`);
const controls=page=>page.locator('[data-action-done]:visible');
const ticks=page=>page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('bh_guide_done_v2')&&!k.includes('}:')).map(k=>localStorage.getItem(k)).join('|'));
/** One line: no overflow, and every text box on one line. */
async function oneLine(loc){const r=await loc.evaluate(el=>{const tops=[];const walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
 for(let n=walk.nextNode();n;n=walk.nextNode()){if(!n.textContent.trim())continue;const range=document.createRange();range.selectNodeContents(n);
  for(const x of range.getClientRects())if(x.width>0)tops.push(x.top+x.height/2);}
 const rows=[];for(const t of tops.sort((a,b)=>a-b))if(!rows.length||t-rows[rows.length-1]>4)rows.push(t);
 let text=0;const walk2=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);for(let n=walk2.nextNode();n;n=walk2.nextNode()){const range=document.createRange();range.selectNodeContents(n);text+=range.getBoundingClientRect().width;}
 return {over:el.scrollWidth>el.clientWidth+1,lines:rows.length,w:el.getBoundingClientRect().width,text,box:el.parentElement.getBoundingClientRect().width};});
 // About 10 % to spare on the words (WebKit draws wider): the label's padding and box are fixed.
 expect(r.over).toBe(false);expect(r.lines).toBeLessThanOrEqual(1);expect(r.w).toBeLessThanOrEqual(r.box+0.5);}
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);}
const SHOTS=process.env.R82_SHOTS;
async function shot(page,name){if(SHOTS&&page.viewportSize().width===390)await page.screenshot({path:path.join(SHOTS,name+'.png')});}

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 const SHAPE=L('Divide and shape into balls','Diviser et façonner'),FRIDGE=L('Shaped dough into the fridge','Mettre les pâtons au réfrigérateur');
 const PAGE=L('Shape the balls and refrigerate','Façonner et mettre au frigo');

 test(`${lang}: the shaping and the fridge are one page with two named controls; ticking the second leaves the first; a reload keeps it`,async({page})=>{
  await boot(page,{at:SGT('2026-12-17T22:35'),lang});
  await toSection(page,fr?/^Préparation/:/^Preparation/);
  // The due page: the shaping (22:30) and the fridge (22:45), one kitchen visit, named by both.
  await expect(title(page)).toHaveText(PAGE,{timeout:20000});
  await expect(head(page)).toHaveCount(1);
  await expect(head(page).locator('[data-direct-when]')).toContainText(L('10:30pm · 15 min','22h30 · 15 min'));
  await expect(head(page).locator('[data-prep-status]')).toHaveText(L('Now','Maintenant'));
  // Each action keeps its own line (time and title) and its own named control.
  await expect(page.locator('[data-direct-action]:visible')).toHaveText([`${L('10:30pm','22h30')}${SHAPE}`,`${L('10:45pm','22h45')}${FRIDGE}`]);
  await expect(controls(page)).toHaveCount(2);await expect(ctl(page,SHAPE)).toHaveText(L('Shaping done','Façonnage fait'));await expect(ctl(page,FRIDGE)).toHaveText(L('Balls in the fridge','Pâtons au frigo')); // round 114: the one due is in the bar, the other on its own line
  for(const c of await controls(page).all()){expect((await c.boundingBox()).height).toBeGreaterThanOrEqual(44);await oneLine(c);}
  // The readiness sign of the rise sits on this page, in the instruction.
  await expect(page.locator('[data-ready-before]:visible')).toContainText(L('Before shaping: ','Avant de façonner\u00a0: '));
  // Coordinator 2: one sentence per fact: the shaping's own "cover and refrigerate" goes when the fridge is on the page.
  await expect(page.locator('section[data-guide-title="'+SHAPE+'"]:visible')).not.toContainText(L('Cover and put in the fridge until the time shown','Couvrez et mettez au frigo jusqu’à l’heure indiquée'));
  await expect(page.locator('section[data-guide-title="'+FRIDGE+'"]:visible')).toContainText(L('Cover the container or tray tightly','Couvrez bien la boîte'));
  // The green line names the 22:45 action, inside the page, until it is confirmed (owner's pass case at 22:35).
  await expect(page.getByText(L('10:45pm','22h45')).filter({visible:true}).first()).toBeVisible();
  // One Tips / Ask row for the page, one brown button.
  await expect(page.locator('[data-step-footer]:visible')).toHaveCount(1);
  await expect(bar(page).locator('[data-step-next]')).toHaveCount(1);
  await noOverflow(page);
  await shot(page,`merged-before-tick-${lang}`);
  const before=await ticks(page);
  // Tick the fridge: its own control reads its time and Undo; the shaping stays to do.
  await ctl(page,FRIDGE).locator('input').check();
  await expect(ctl(page,FRIDGE)).toHaveText(L('In fridge at 10:45pmUndo','Au frigo à 22h45Annuler'));
  await expect(ctl(page,SHAPE)).toHaveText(L('Shaping done','Façonnage fait'));
  await expect(ctl(page,SHAPE).locator('input')).not.toBeChecked();
  await oneLine(ctl(page,FRIDGE));
  // Coordinator 3 (a): one time for one fact: the tap within 15 minutes is recorded at the plan's 22:45; until 22:45 has
  // passed the bar says the plain rest state (never "since" a time still ahead), then "since 10:45pm".
  const navBar=page.locator('.bh-bake-navigator-trigger').first();
  await expect(navBar).toContainText(L('out at 5:15pm','sortie à 17h15')/* round 114: said in full, for a screen reader */);
  await expect(navBar).not.toContainText(L('since','depuis'));
  // Coordinator 4 (b): nothing is due (the dough rests until the take-out): the green "Next", no "Back to".
  await expect(page.locator('[data-direct-back-to-due]:visible')).toHaveCount(0);
  await page.clock.fastForward('00:16:00');
  await expect(navBar).toContainText(L('since 10:45pm','depuis 22h45'),{timeout:15000});
  await expect(navBar).not.toContainText(L('10:35pm','22h35'));
  // Refrigeration recorded: tomorrow is next.
  await nextIs(page,expect,L('Dough out','Sortir les pâtons')/* round 114: the bar's short name */,L('Fri 5:15pm','ven. 17h15'));
  const after=await ticks(page);
  expect(after).not.toBe(before);
  // One step id stored for the fridge, none for the shaping (ids as before, no page id).
  const stored=JSON.parse(after.split('|').find(x=>x.startsWith('['))||'[]');
  // Round 111: and the mix, which she answered once on the way in (Home asks until it is answered).
  expect(stored.length).toBe(2);
  await shot(page,`merged-after-tick-${lang}`);
  // A reload keeps the tick on the fridge, and only there.
  await page.reload();
  const res=page.locator(HOME_RESUME).first();
  if(await res.isVisible({timeout:3000}).catch(()=>false))await res.tap();
  if(!(await title(page).count()))await toSection(page,fr?/^Préparation/:/^Preparation/);
  // Round 102: when the reload shows home, its card names the next step ("Fri 5:15pm · Take the dough out of the
  // fridge") and opens it (it reopened the page last read); the shaping and the fridge are the page before it.
  await expect(title(page)).toBeVisible({timeout:20000});
  if((await title(page).innerText()).trim()!==PAGE)await bar(page).locator('[data-step-prev]').tap();
  await expect(title(page)).toHaveText(PAGE,{timeout:20000});
  await expect(ctl(page,FRIDGE).locator('input')).toBeChecked();
  await expect(ctl(page,SHAPE).locator('input')).not.toBeChecked();
  expect(await ticks(page)).toBe(after);
 });

 test(`${lang}: the folds remain two pages; the preheat after the take-out stays its own page; the arrows record nothing`,async({page})=>{
  await boot(page,{at:SGT('2026-12-17T18:30'),lang});
  await toSection(page,fr?/^Préparation/:/^Preparation/);
  await page.locator('[data-all-steps]:visible').tap();
  const sheet=page.locator('[data-all-steps-sheet]');
  // One row per page; the merged page carries its two actions and times.
  await expect(sheet.locator('[data-sheet-row]')).toHaveCount(7);
  await expect(sheet.locator('[data-sheet-row]').nth(3)).toContainText(PAGE);
  await expect(sheet.locator('[data-sheet-actions]')).toHaveText(L('10:30pm Shape the balls · 10:45pm Into the fridge','22h30 Façonner · 22h45 Pâtons au frigo'));
  await expect(sheet.locator('[data-sheet-wait]').first()).toBeVisible();
  await shot(page,`all-steps-${lang}`);
  await sheet.locator('[data-sheet-row]').first().tap();
  await expect(title(page)).toHaveText(L('Start Dough','Pétrir la pâte'));
  // Coordinator 1: the rise's set-up (container, level mark) is on the mix's page, not on the first fold.
  // Round 84: "a clear tub shows the rise" became the word "clear" in the line (the Why chip is gone).
  const SETUP=L('Transfer dough to a lightly oiled, clear container with a lid','Transférez dans un récipient transparent légèrement huilé, avec couvercle');
  await expect(page.locator('[data-rise-setup]:visible')).toContainText(SETUP);
  await expect(page.locator('[data-rise-setup]:visible')).toContainText(L('Mark the level with a rubber band','Marquez le niveau avec un élastique'));
  const before=await ticks(page);
  const titles=[];
  for(let i=0;i<10;i++){titles.push((await title(page).textContent()).trim());const nx=bar(page).locator('[data-step-next]');if(!(await nx.count()))break;await nextStep(page);
   if(i===0){await shot(page,`fold-page-${lang}`);await expect(page.locator('section[data-guide-step]:visible')).not.toContainText(SETUP);
    await expect(page.locator('section[data-guide-step]:visible')).toContainText(L('One set of stretch & folds','Une série de rabats'));}}
  expect(titles).toEqual([L('Start Dough','Pétrir la pâte'),L('Fold 1','Rabat 1'),L('Fold 2','Rabat 2'),PAGE,L('Take the dough out of the fridge','Sortir les pâtons')]);
  // A wait is no page: the rise has none of its own.
  expect(titles).not.toContain(L('Let the dough rise','Pointage'));
  await bar(page).locator('[data-direct-oven]').tap();await page.waitForTimeout(600);
  for(let i=0;i<4;i++){const pv=bar(page).locator('[data-step-prev]');if(!(await pv.count()))break;await pv.tap();}
  await expect(title(page)).toHaveText(L('Preheat the oven','Préchauffer le four'));
  await expect(page.locator('[data-direct-action]:visible')).toHaveCount(0);
  await nextStep(page);
  await expect(title(page)).toHaveText(L('Bake the pizzas','Cuire les pizzas'));
  expect(await ticks(page)).toBe(before);
  await noOverflow(page);
 });

 test(`${lang}: a fold page has its own control; Home and the bar name the individual action, not the page`,async({page})=>{
  // 21:45: the second fold is due.
  await boot(page,{at:SGT('2026-12-17T21:45'),lang});
  await toSection(page,fr?/^Préparation/:/^Preparation/);
  await expect(title(page)).toHaveText(L('Fold 2','Rabat 2'),{timeout:20000});
  const fold=page.locator('[data-fold-tick]:visible');
  await expect(fold).toHaveCount(1);
  await expect(fold).toHaveText(L('Fold done','Rabat fait'));
  await oneLine(fold);
  await nextIs(page,expect,L('Shape the balls','Façonner'),L('10:30pm','22h30'));
  // Coordinator (b): fold 2 is due; read from fold 1 (before it), the way back names it.
  await bar(page).locator('[data-step-prev]').tap();
  await expect(title(page)).toHaveText(L('Fold 1','Rabat 1'));
  await expect(page.locator('[data-direct-back-to-due]:visible')).toContainText(L('Fold 2','Rabat 2')); // round 102: the way back reads the step, then its time (it read "Back to · 7:45pm · Fold 2")
  await page.locator('[data-direct-back-to-due]:visible').tap();
  await expect(title(page)).toHaveText(L('Fold 2','Rabat 2'));
  await fold.locator('input').check();
  await expect(fold).toHaveText(L('Folded at 9:45pmUndo','Rabat fait à 21h45Annuler'));
  // 22:35: the bar names the shaping (one action), never the page's name.
  await page.clock.setSystemTime(new Date(SGT('2026-12-17T22:35')));
  await page.reload();
  const res=page.locator(HOME_RESUME).first();
  if(await res.isVisible({timeout:3000}).catch(()=>false))await res.tap();
  const trigger=page.locator('.bh-bake-navigator-trigger').first();
  await expect(trigger).toBeVisible({timeout:20000});
  await expect(trigger).not.toContainText(PAGE);
  await expect(trigger).toContainText(L(/Shape/,/Façonner/));
  // Home, through the logo (round 102: a new address load reopens the bake itself, now on the due page).
  await page.locator('[data-logo-home]').tap();
  await expect(page.locator(HOME_RESUME).first()).toBeVisible({timeout:20000});
  // Round 94 names the card by the page its tap opens (the page's own title); this check had only ever read the bake
  // reopened by the address load, never home. The card and its landing are one page (round 102).
  await expect(page.locator('[data-home-step]')).toContainText(L(/Shape|mix the dough/,/Façonner|pétri/),{timeout:20000});
  await answerMixFromHome(page);await page.locator(HOME_RESUME).first().tap();await answerMixInGuide(page);
  await expect(title(page)).toHaveText(PAGE,{timeout:20000});
 });
}
