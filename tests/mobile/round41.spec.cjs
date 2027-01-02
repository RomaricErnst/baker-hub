// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

// 4 Dec 2026 round 41 (CLAUDE.md, round 41): the Recipe's "+ %" and "+ Cups" chips, "Adjust %" as Fine-tune for the
// recipe on screen (no last-time carry, the recipe unchanged without an edit, Undo after one), and My bake listing only
// what the baker decided. EN/FR, run at 320 and 390.
test.use({serviceWorkers:'block'});
const SGT=s=>Date.parse(s+'+08:00');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
async function start(page,at,lang,extra={}){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([p,x])=>{if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);for(const [k,v] of Object.entries(x))if(localStorage.getItem(k)===null)localStorage.setItem(k,v);},[JSON.stringify({version:1,weekdayAsked:true}),extra]);
 await page.goto(lang==='fr'?'/fr':'/');
}
async function neapolitanRecipe(page,fr){
 await page.getByRole('button',{name:'Pizza',exact:true}).tap();
 await page.getByRole('button',{name:fr?'Napolitaine classique':'Classic Neapolitan',exact:true}).tap();
 await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
 await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').first().tap();
 await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').tap();
 const time=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
 await time.fill('2026-12-05T19:00');await time.blur();
 await page.getByRole('button',{name:fr?'Générer ma recette':'Generate my recipe',exact:true}).tap();
 const sheet=page.locator('[data-decision-sheet]');
 if(await sheet.locator('[data-simple-keep-all], [data-simple-keep]').count())await sheet.locator('[data-simple-keep-all], [data-simple-keep]').first().tap();
 await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
 await expect(page.locator('.bh-recipe-output:visible')).toBeVisible();
}
/** The list as the baker reads it: every amount, % and sub-line, in order. */
const listText=page=>page.locator('.bh-recipe-output:visible').first().evaluate(root=>[...root.querySelectorAll('[data-grams],[data-pct],[data-vol],[data-total-dough]')].map(e=>e.textContent));
/** What makes the recipe and its plan. */
const recipeState=async page=>{const s=await stored(page);const keep={};for(const k of ['tab','startTime','eatTime','numItems','itemWeight','kitchenTemp','fridgeTemp','ovenType','mixerType','yeastType','prefermentType','flourBlend','flourChosen','manualHydration','manualSalt','wastePct','yeastPctOverride','confirmedSettings'])keep[k]=s?.[k];return keep;};
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);}

// Round 114: a chosen chip is filled and pressed (aria-pressed); no ✓ is typed before its words.
for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 41 (${lang})`,()=>{
  test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB'});

  test('1: one view control in the list header: + % and + Cups, both on fit, names, live region, remembered',async({page})=>{
   test.setTimeout(180000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-02T11:00'),lang);
   await neapolitanRecipe(page,fr);
   // The three links under the list are gone.
   await expect(page.getByText(/No kitchen scale\?|Pas de balance \?/)).toHaveCount(0);
   await expect(page.locator('[data-bakers-pct], [data-no-scale]')).toHaveCount(0);
   const pct=page.getByRole('button',{name:L('Show baker’s percentages','Afficher les pourcentages du boulanger'),exact:true}).filter({visible:true});
   const cups=page.getByRole('button',{name:L('Show cups, approximate','Afficher les tasses, approximatives'),exact:true}).filter({visible:true});
   // Default off (weight first), on the heading's line, right-aligned.
   await expect(pct).toHaveAttribute('aria-pressed','false');await expect(cups).toHaveAttribute('aria-pressed','false');
   // Round 93 (owner's design): no plus signs; "Baker's %" ("%" under 360 px) and "Cups", inside the ingredients card.
   await expect(pct).toHaveText(page.viewportSize().width<360?L('Baker\'s %','En %')/* round 114: words at 320 too */:L('Baker\'s %','% boulanger'),{useInnerText:true});await expect(cups).toHaveText(L('Cups','Tasses'),{useInnerText:true});
   await expect(page.locator('[data-pct-header]:visible')).toHaveCount(0);
   await expect(page.locator('[data-cups]:visible')).toHaveCount(0);
   const heading=await page.locator('#bh-whole-dough-title:visible').boundingBox(), chip=await cups.boundingBox();
   expect(chip.y).toBeLessThan(heading.y+heading.height+60); // round 114: one row of views under the heading
   expect(chip.height).toBeGreaterThanOrEqual(44);
   expect(chip.x+chip.width).toBeLessThanOrEqual(page.viewportSize().width-15);
   const before=await listText(page);
   await pct.tap();
   await expect(pct).toHaveAttribute('aria-pressed','true');await expect(pct).toHaveText(new RegExp('^\\s*'+(page.viewportSize().width<360?L('Baker\'s %','En %')/* round 114: words at 320 too */:L('Baker\'s %','% boulanger'))+'\\s*$'),{useInnerText:true});
   await expect(page.locator('[data-view-said]:visible, [data-view-said]').first()).toHaveText(L('Percentages shown','Pourcentages affichés'));
   await expect(page.locator('[data-pct-header]:visible')).toHaveCount(1);
   await cups.tap();
   await expect(cups).toHaveAttribute('aria-pressed','true');await expect(cups).toHaveText(L(/^\s*Cups\s*$/,/^\s*Tasses\s*$/),{useInnerText:true});
   await expect(page.locator('[data-view-said]').first()).toHaveText(L('Cups shown','Tasses affichées'));
   // On: cream fill and a brown border, never a filled brown button.
   // Round 93: the pill is the chip's drawn span inside its 44 px target.
   await expect.poll(()=>cups.evaluate(b=>{const c=getComputedStyle(b.firstElementChild);return [c.backgroundColor,c.borderTopColor];})).toEqual(['rgb(240, 235, 224)','rgb(107, 68, 35)']);
   // Weight stays the main figure; cups are a grey sub-line on flour and water (not salt, yeast, Total).
   const after=await listText(page);
   const grams=a=>a.filter(t=>/\d\s?g$/.test(t));
   expect(grams(after)).toEqual(grams(before));
   const cupLines=await page.locator('[data-cups]:visible').allTextContents();
   expect(cupLines.length).toBe(2);
   for(const c of cupLines)expect(c).toMatch(L(/^≈ .*cups?/,/^≈ .*tasses?/));
   await expect(page.locator('[data-cups-note]:visible')).toHaveText(L('Spoon the flour into the cup and level it: about 127 g each.','Versez la farine à la cuillère, puis arasez\u00a0: environ 127\u00a0g par tasse.'));
   await expect(page.locator('[data-adjust-pct]:visible')).toHaveText(L('Adjust %','Ajuster les %'));
   await noOverflow(page);
   await page.locator('.bh-recipe-output:visible').first().screenshot({path:test.info().outputPath(`r41-chips-${lang}.png`)});
   expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('bh_recipe_view_v1')))).toEqual({pct:true,cups:true});
   // Remembered: the shopping list reads the Cups chip as the no-scale setting did.
   await page.locator('[data-plan-cue-shop]:visible').first().tap(); // round 76: the Shopping list is the named link above Key times
   await expect(page.getByText(L(/cups?\b/,/tasses?\b/)).filter({visible:true}).first()).toBeVisible();
   expect(errors).toEqual([]);
  });

  test('1: a stored no-scale setting and Baker’s % are migrated to the chips',async({page})=>{
   test.setTimeout(180000);
   await start(page,SGT('2026-12-02T11:00'),lang,{bh_measure:'noScale',bh_bakers_pct:'1'});
   await neapolitanRecipe(page,fr);
   await expect(page.locator('[data-view-chip="pct"]:visible')).toHaveAttribute('aria-pressed','true');
   await expect(page.locator('[data-view-chip="cups"]:visible')).toHaveAttribute('aria-pressed','true');
   // Weight first even without a scale.
   const water=page.locator('.bh-recipe-output:visible [data-grams]').nth(1);
   await expect(water).toHaveText(/\d\s?g$/);
  });

  test('2 and 3: Adjust % is Fine-tune for this recipe: no carry, the same recipe without an edit, Undo after one; My bake lists only what the baker decided',async({page})=>{
   test.setTimeout(240000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   // Last time's Custom choices (the owner's video: a tabletop oven and a Caputo blend), never brought in by Adjust.
   await start(page,SGT('2026-12-02T11:00'),lang,{bh_recipe_view_v1:JSON.stringify({pct:true,cups:false}),bh_last_equipment_v1:JSON.stringify({pizza:{oven:'pizza_oven',mixer:'stand',yeast:'fresh',fridgeTemp:4,flour:{flour1:'pizza00',flour2:'manitoba',ratio1:85,brandProduct:'Caputo Nuvola'},preferment:'poolish'}})});
   await neapolitanRecipe(page,fr);
   const list0=await listText(page), state0=await recipeState(page);
   await page.locator('[data-adjust-pct]:visible').tap();
   await expect(page.getByRole('heading',{level:1}).filter({visible:true}).first()).toContainText(L('Fine-tune','Peaufine'));
   // No equipment check, nothing preselected from last time.
   await expect(page.getByText(L('As last time','Comme la dernière fois'),{exact:false}).filter({visible:true})).toHaveCount(0);
   const s1=await stored(page);
   expect(s1.ovenType).toBe(state0.ovenType);expect(s1.flourBlend).toEqual(state0.flourBlend);expect(s1.yeastType).toBe(state0.yeastType);
   await page.locator('[data-adjust-update]:visible').tap();
   await expect(page.locator('.bh-recipe-output:visible')).toBeVisible();
   await expect.poll(async()=>(await stored(page))?.tab).toBe('simple');
   expect(await listText(page)).toEqual(list0);
   expect(await recipeState(page)).toEqual(state0);
   await expect(page.locator('[data-adjusted]:visible')).toHaveCount(0);
   // An edit: 60 % water. The recipe follows, "Adjusted · Undo" under the list.
   await page.locator('[data-adjust-pct]:visible').tap();
   const hyd=page.getByRole('textbox',{name:L('Hydration, % of flour','Hydratation, % de farine'),exact:true});
   await hyd.fill('60');await hyd.blur();
   await page.locator('[data-adjust-update]:visible').tap();
   await expect(page.locator('[data-adjusted]:visible')).toContainText(L('Adjusted · Undo','Ajusté · Annuler'),{timeout:60000});
   await expect.poll(async()=>(await stored(page))?.manualHydration).toBe(60);
   expect((await stored(page)).tab).toBe('simple');
   await expect(page.locator('.bh-recipe-output:visible [data-pct]').nth(1)).toHaveText(L('60%','60 %'));
   // My bake: the Fine-tune row, nothing assumed (no oven, kneading, flour, yeast, preferment rows, no "to check").
   await page.locator('[data-edit-choices]:visible').first().tap(); // round 76: Edit choices
   const fineRow=page.getByText(L('Fine-tune the dough','Peaufiner la pâte'),{exact:true}).filter({visible:true});
   await expect(fineRow).toHaveCount(1);
   await expect(page.getByText(L('60% water · 2.8% salt','60 % d’eau · 2,8 % de sel'),{exact:true}).filter({visible:true})).toHaveCount(1);
   for(const word of L(['Equipment and kitchen','Oven','Flour','Preferment','Yeast','To check'],['Équipement et cuisine','Four','Farine','Préferment','Levure','à vérifier']))
    await expect(page.getByText(word,{exact:true}).filter({visible:true})).toHaveCount(0);
   await expect(page.locator('[data-review-check]:visible')).toHaveCount(0);
   await expect(page.locator('[data-mode-switch]:visible')).toHaveText(L(/^Customize · /,/^Personnaliser · /));
   await page.screenshot({path:test.info().outputPath(`r41-my-bake-${lang}.png`),fullPage:true});
   // Undo restores the recipe before the adjustment.
   await page.locator('[data-review-forward], .bh-back-action').filter({hasText:L('Back to Recipe','Retour à la recette')}).filter({visible:true}).first().tap();
   await page.locator('[data-adjust-undo]:visible').tap();
   await expect.poll(async()=>(await stored(page))?.manualHydration).toBeUndefined();
   await expect(page.locator('[data-adjusted]:visible')).toHaveCount(0);
   expect(await listText(page)).toEqual(list0);
   expect(await recipeState(page)).toEqual(state0);
   expect(errors).toEqual([]);
  });
 });
}
