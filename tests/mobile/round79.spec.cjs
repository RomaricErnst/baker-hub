// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

// 19 Dec 2026 round 79 (CLAUDE.md, round 79): the French sleep preset reads « Nuit »; the Pizza menu's forward button is
// the destination alone, "Shopping list →" / « Liste de courses → », and never clips (about 10 % room left for WebKit);
// a pizza card's lead-time badge shows only when the topping's prep starts before the preheat visit (a 30 min drain fits
// inside the preheat, the octopus's 1 h pre-cook does not). EN/FR, run at 320 and 390.
test.use({serviceWorkers:'block'});
const SGT=s=>Date.parse(s+'+08:00');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
async function start(page,at,lang,prof={version:1,weekdayAsked:true}){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(p=>{if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);},JSON.stringify(prof));
 await page.goto(lang==='fr'?'/fr':'/');
}
const fwd=page=>page.locator('.bh-batch-actions:visible [data-bh-forward]:visible');
async function toBakeTime(page,fr){
 await page.getByRole('button',{name:'Pizza',exact:true}).tap();
 await page.getByRole('button',{name:fr?'Napolitaine classique':'Classic Neapolitan',exact:true}).tap();
 await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
 await fwd(page).first().tap();await fwd(page).tap();
}
async function setTime(page,fr,at){const t=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});await t.fill(at);await t.blur();}
async function generate(page,fr,at){
 await setTime(page,fr,at);
 await page.getByRole('button',{name:fr?'Générer ma recette':'Generate my recipe',exact:true}).tap();
 const sheet=page.locator('[data-decision-sheet]');await page.waitForTimeout(500);
 if(await sheet.locator('[data-simple-keep-all], [data-simple-keep]').count())await sheet.locator('[data-simple-keep-all], [data-simple-keep]').first().tap();
 await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
}
async function toSection(page,re){const t=page.locator('.bh-bake-navigator-trigger:visible').first();if(await t.getAttribute('aria-expanded')!=='true')await t.tap();await page.getByRole('dialog').getByRole('button',{name:re}).first().tap();await page.waitForTimeout(600);}
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);}
/** A one-line bottom-bar label: not ellipsised, and its words take at most 90 % of the room beside the arrow. */
async function roomy(btn){
 const m=await btn.evaluate(b=>{const t=b.querySelector('.bh-cta-text');const cs=getComputedStyle(b);const arrow=b.querySelector('.bh-cta-arrow');
  const avail=b.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)-(arrow?arrow.getBoundingClientRect().width:0);
  const cl=t.cloneNode(true);cl.style.cssText='position:absolute;visibility:hidden;white-space:nowrap;font:'+getComputedStyle(t).font;document.body.appendChild(cl);
  const nat=cl.getBoundingClientRect().width;cl.remove();return {clip:t.scrollWidth>t.clientWidth,nat,avail};});
 expect(m.clip).toBe(false);expect(m.nat).toBeLessThanOrEqual(m.avail*0.9);
}

// Round 114: no typed ✓: a pressed chip is filled.
for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 79 (${lang})`,()=>{
  test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB'});

  test('1: the sleep preset is « Nuit » in French, "Asleep" in English; the stored label stays a night',async({page})=>{
   test.setTimeout(120000);
   await start(page,SGT('2026-12-01T11:00'),lang,{version:1,blockers:{sleep:{enabled:true,from:'23:00',to:'07:00'},work:{enabled:false,from:'09:00',to:'18:00'}}});
   await toBakeTime(page,fr);await setTime(page,fr,'2026-12-03T14:00');
   const chips=page.locator('[data-busy-chips]:visible');
   await expect(chips.locator('[data-busy-chip="sleep"]')).toHaveText(L('Asleep 11pm–7am','Nuit 23h–7h'));
   await expect(chips.getByRole('button',{name:L('Edit hours for Asleep','Modifier les heures de Nuit'),exact:true})).toHaveCount(1);
   await expect(page.getByText(/Sommeil/).filter({visible:true})).toHaveCount(0);
   await expect.poll(async()=>((await stored(page))?.blocks??[]).some(b=>/ night$/.test(b.label))).toBe(true);
   await noOverflow(page);
  });

  test('2 + 3: the Pizza menu goes on to "Shopping list →" in one line; only a lead before the preheat has a badge',async({page})=>{
   test.setTimeout(180000);
   await start(page,SGT('2026-12-04T17:00'),lang);
   await toBakeTime(page,fr);await generate(page,fr,'2026-12-05T19:30');
   // The plan's preheat lead (bake minus preheat start) is at least 45 min here.
   // Pizza menu from the Recipe: "Skip toppings →" with nothing picked.
   await page.locator('[data-add-fillings]:visible').first().tap();
   const bar=page.locator('[data-companion-action]:visible');
   await expect(bar.locator('.bh-cta-one-line')).toHaveAccessibleName(L('Skip toppings →','Sans garniture →'));
   await roomy(bar.locator('.bh-cta-one-line'));
   // No card says "drain 30 min ahead" (it fits inside the preheat).
   const preps=page.locator('[data-pizza-prep]:visible');
   await expect(preps.first()).toBeVisible();
   for(const t of await preps.allTextContents())expect(t).not.toMatch(L(/30 min ahead|drain/,/30 min avant|égoutter/));
   // The octopus's 1 h pre-cook starts before the preheat visit: its badge stays.
   const search=page.getByPlaceholder(L(/^Search \d+ pizzas or an ingredient/,/^Rechercher parmi \d+ pizzas ou un ingrédient/)).first();
   await search.fill(L('Pulpo','Poulpe'));
   const pulpo=page.locator('[data-pizza-card]:visible').filter({hasText:L('Pulpo a la Gallega','Poulpe à la Galicienne')}).first();
   await expect(pulpo.locator('[data-pizza-prep]')).toContainText(L('60 min ahead','60 min avant'));
   await search.fill('');
   // One picked: the bar goes on to the shopping list, the count is in Your bake's bar.
   await page.locator('[data-pizza-card]:visible button[aria-label^="+ "]').first().tap();
   await expect(bar.locator('.bh-cta-one-line')).toHaveAccessibleName(L('Shopping list →','Liste de courses →'));
   await roomy(bar.locator('.bh-cta-one-line'));
   await expect(page.locator('[data-navigator-bake]:visible').first()).toContainText(L(/1 of \d+ chosen/,/1 sur \d+ choisie/));
   // Reached from Preparation: "‹ Preparation" and "Shopping list →", never "Shopping list · dough only".
   await page.locator('[data-pizza-card]:visible button[aria-label^="− "]').first().tap();
   await toSection(page,L(/^Preparation/,/^Préparation/));
   await toSection(page,L(/^Pizza menu/,/^Carte des pizzas/));
   const late=bar.locator('.bh-cta-one-line');
   await expect(late).toHaveAccessibleName(L('Shopping list →','Liste de courses →'));
   await expect(bar).not.toContainText(L('dough only','pâte seule'));
   await roomy(late);
   for(const b of await bar.getByRole('button').all())expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
   await expect(bar.locator('button[style*="var(--terra)"]')).toHaveCount(1);
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r79-pizzas-${lang}.png`)});
  });
 });
}
