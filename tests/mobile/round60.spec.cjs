// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {nextStep,openPreparation}=require('./direct-bar.cjs'); // round 114: past a due step (the bar then holds only "Step done") through All steps
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →

// 13 Dec 2026 round 60 (CLAUDE.md, round 60): simpler bake day. Preparation's button is the section's forward until a
// step is within the hour; the oven's rows open in place; Baking & serving is the same list; Your plan's rows open their
// step in Preparation; Customize after a Simple recipe walks every Custom page; the one-time pointers. EN/FR, 320 and 390.
// Round 114: the step's one "Step done" is in the bottom bar (or at the step's end while it is ahead), so it is looked for on the page.
test.use({serviceWorkers:'block'});
const SGT=s=>Date.parse(s+'+08:00');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const fwdB=page=>page.locator('.bh-batch-actions:visible [data-bh-forward]:visible');
async function start(page,at,lang){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([p,l])=>{if(location.protocol==='about:')return;if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);if(!localStorage.getItem('bh_last_equipment_v1'))localStorage.setItem('bh_last_equipment_v1',l);},
  [JSON.stringify({version:1,weekdayAsked:true}),JSON.stringify({ovenPizza:'home_oven_steel',mixer:'hand',kitchenTemp:24})]);
 await page.goto(lang==='fr'?'/fr':'/');
}
async function bakeTime(page,fr,bake){
 const t=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
 for(let i=0;i<4;i++){await page.waitForTimeout(300);await t.fill(bake);await t.blur();await page.waitForTimeout(300);if((await t.inputValue())===bake)break;}
}
async function neapolitan(page,fr,bake){
 await page.getByRole('button',{name:'Pizza',exact:true}).tap();
 await page.getByRole('button',{name:fr?'Napolitaine classique':'Classic Neapolitan',exact:true}).tap();
 await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
 await fwdB(page).first().tap();await fwdB(page).tap();
 await bakeTime(page,fr,bake);
 await page.getByRole('button',{name:fr?'Générer ma recette':'Generate my recipe',exact:true}).tap();
 const sheet=page.locator('[data-decision-sheet]');await page.waitForTimeout(1200);
 if(await sheet.locator('[data-simple-keep-all], [data-simple-keep]').count())await sheet.locator('[data-simple-keep-all], [data-simple-keep]').first().tap();
 await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
}
async function toSection(page,re){
 await page.locator('.bh-bake-navigator-trigger').first().tap();
 await page.getByRole('dialog').getByRole('button',{name:re}).first().tap();
 await page.waitForTimeout(500);
}
async function reopenAt(page,at,fr){
 const path=new URL(page.url()).pathname;
 await page.goto('about:blank');await page.clock.setSystemTime(new Date(at));await page.goto(path);
 const resume=page.locator(HOME_RESUME).first();
 await expect(resume.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:15000});
 if(await resume.isVisible().catch(()=>false))await resume.tap();
 await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:15000});
}
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);}

// Round 114: the bar's forward button names the step it opens, with its time under it (it read "Next step ›"); the green line that said the same is gone.
for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 60 (${lang})`,()=>{
  test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB'});

  test('a, b, j: forward until the hour; oven rows open in place; Baking & serving is a list; Your plan opens its step; the pointers once',async({page})=>{
   test.setTimeout(240000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-10T10:00'),lang);
   await neapolitan(page,fr,'2026-12-11T19:30');
   // (j) Round 61h: the card became one-time pointers, seen from the start in the phone suite (round61h.spec shows them).
   // (b) Your plan: a last row to the whole list. Round 64 (owner): Key times rows are not taps; the link opens Preparation.
   // Round 76: the link is gone; the Recipe's own button opens Preparation.
   await expect(page.locator('[data-plan-all-prep]')).toHaveCount(0);
   const all=page.locator('[data-recipe-next]:visible').first();
   await expect(all).toHaveAccessibleName(fr?'Carte des pizzas':'Pizza menu') /* round 114: the way on before the plan starts */;
   await expect(page.locator('[data-plan-open]')).toHaveCount(0);
   await openPreparation(page,fr);
   await expect(page.locator('section[data-direct-step]:visible')).toHaveCount(1);
   // Round 64: the link opens Preparation's list (no step opened for the baker: rows on the Recipe are not taps).
   await expect(page.locator('section[data-guide-phase="preparation"]:visible').first()).toBeVisible();
   // (a) Round 65 (T1): seven hours before Start Dough the one brown button names it ("Next: Start Dough · 5:30pm ↓").
   await page.evaluate(()=>window.scrollTo(0,0));
   await expect(page.locator('[data-direct-oven]:visible')).toHaveCount(0);
   await expect(page.locator('.bh-direct-bar [data-step-next]')).toHaveAccessibleName(fr?/^Étape suivante\u00a0: \S/:/^Next step: \S/); // round 78: the direct guide's Next
   // The oven's rows are their own cards, opening in place (no "· in Baking & serving").
   await expect(page.getByText(L('in Baking & serving','dans Cuisson & service'))).toHaveCount(0);
   // Round 81 (owner): the oven's steps close "All steps" but are Baking & serving's pages: a row opens that section on it.
   const preheat=page.locator('section[data-guide-phase="cooking"][data-direct-step]').first();
   await page.locator('section[data-direct-step]:visible [data-all-steps]').tap();
   await page.getByRole('dialog').locator('[data-sheet-row]').filter({hasText:L('Preheat','Préchauffer')}).first().tap();
   await expect(preheat.locator('[id^="bake-step-"]')).toBeVisible();
   await expect(page.locator('.bh-navigator-current')).toContainText(L('Baking & serving','Cuisson & service'));
   await expect(page.locator('section[data-direct-step]:visible')).toHaveCount(1);
   // No empty step bar under the open step (the blank gap).
   await expect(preheat.locator('.bh-guide-actions')).toHaveCount(0);
   await noOverflow(page);
   // Baking & serving: the same direct guide, Preheat then Bake, one per page, no "Overview" pager.
   await expect(page.locator('section[data-guide-phase="cooking"]:visible')).toHaveCount(1);
   await nextStep(page);
   await expect(page.locator('[data-direct-title]:visible')).toHaveText(L('Bake the pizzas','Cuire les pizzas'));
   await expect(page.getByRole('button',{name:L('Overview','Vue d’ensemble'),exact:true})).toHaveCount(0);
   await noOverflow(page);
   // Within the hour: "Go to: Start Dough · …"; the pointers never come back.
   await reopenAt(page,SGT('2026-12-10T17:00'),fr);
   // Batch B (WebKit CI): give the guide's step a moment to show before going on through the bar; the instant check let
   // the phone's speed decide whether a second entry (the bar's sheet, the due page) followed Home's card.
   await page.locator('section[data-direct-step]:visible').first().waitFor({state:'visible',timeout:4000}).catch(()=>{});
   if(!(await page.locator('section[data-direct-step]:visible').count()))await toSection(page,fr?/^Préparation/:/^Preparation/);
   // Round 61 (5): Start Dough's card opens here, so within the hour (not yet due) the button stays the way on; once due
   // it is that card's own "Step done" ("Go to: Start Dough ↓" with the card on screen did nothing).
   await expect(page.locator('section[data-guide-phase="preparation"]:visible [id^="bake-step-"]').first()).toBeVisible();
   // Round 65 (T1): within the hour the button names it ("Go to: …"; the tap scrolls to its open card).
   await expect(page.locator('.bh-direct-bar [data-step-next]')).toHaveAccessibleName(fr?/^Étape suivante\u00a0: \S/:/^Next step: \S/); // round 78
   await reopenAt(page,SGT('2026-12-10T17:31'),fr);
   // Batch B (WebKit CI): give the guide's step a moment to show before going on through the bar; the instant check let
   // the phone's speed decide whether a second entry (the bar's sheet, the due page) followed Home's card.
   await page.locator('section[data-direct-step]:visible').first().waitFor({state:'visible',timeout:4000}).catch(()=>{});
   if(!(await page.locator('section[data-direct-step]:visible').count()))await toSection(page,fr?/^Préparation/:/^Preparation/);
   // Round 78: due, Start Dough is the page (Now) with its own Step done.
   await expect(page.locator('[data-direct-title]:visible')).toHaveText(L('Start Dough','Pétrir la pâte'));
   await expect(page.locator('[data-step-done]:visible')).toBeVisible();
   await expect(page.locator('[data-pointer]')).toHaveCount(0); // round 61h: no pointer in a suite that starts with them seen
   expect(errors).toEqual([]);
  });

  test('c: Customize after a Simple recipe walks Equipment → … → Fine-tune (round 88: no "to check" line)',async({page})=>{
   test.setTimeout(240000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-10T10:00'),lang);
   await neapolitan(page,fr,'2026-12-11T19:30');
   await toSection(page,fr?/^Ma fournée|^Mes choix/:/^My bake|^My choices/);
   await page.getByRole('button',{name:fr?/Personnaliser/:/Customize/}).first().tap();
   // Round 88 (owner): no "From your recipe — to check" line on any page of the walk.
   const tag=page.locator('[data-walk-tag]');
   await expect(tag).toHaveCount(0);
   const seen=[];
   for(let i=0;i<8;i++){
    const title=(await page.locator('.bh-page-title:visible').first().innerText()).trim();seen.push(title);
    const fwd=page.locator('.bh-step-actions:visible button:visible').last();
    const label=(await fwd.innerText()).trim();
    if(/Update recipe|Back to Recipe|Mettre à jour la recette|Retour à la recette/.test(label)){
     await expect(tag).toHaveCount(0); // Fine-tune, the last page of the walk
     break;
    }
    expect(label).not.toMatch(/Update recipe|Mettre à jour/);
    await fwd.tap();await page.waitForTimeout(600);
   }
   expect(seen.length).toBeGreaterThanOrEqual(4);
   await noOverflow(page);
   expect(errors).toEqual([]);
  });
 });
}
