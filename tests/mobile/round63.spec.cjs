// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

// 14 Dec 2026 round 63 (CLAUDE.md, round 63): the audit's lines, each one line or a replacement. The hands-on line and
// Simple's assumptions on the bake-time screen (1, 2); a bread's oven and slicing times (8); the tray's size on the
// quantity step (5); Bake again with last time's rating, note and one change as two choices (3); grams with °F (4).
// EN/FR, 320 and 390. SHOTS=<dir> writes screenshots.
test.use({serviceWorkers:'block'});
const SGT=s=>Date.parse(s+'+08:00');
const SHOTS=process.env.SHOTS;
const fwdB=page=>page.locator('.bh-batch-actions:visible [data-bh-forward]:visible');
const journal=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_journal_v1')||'[]'));
async function shot(page,name,info){if(SHOTS)await page.screenshot({path:`${SHOTS}/${name}-${info.project.name.replace(/\D/g,'')}.png`});}
async function start(page,at,lang){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(p=>{if(location.protocol==='about:')return;if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);},JSON.stringify({version:1,weekdayAsked:true}));
 await page.goto(lang==='fr'?'/fr':'/');
}
async function bakeTime(page,fr,bake){
 const t=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
 for(let i=0;i<4;i++){await page.waitForTimeout(300);await t.fill(bake);await t.blur();await page.waitForTimeout(300);if((await t.inputValue())===bake)break;}
}
/** One line: the element is no taller than one line of its own text, and nothing is cut. */
async function oneLine(loc){
 const m=await loc.evaluate(el=>{const cs=getComputedStyle(el),lh=parseFloat(cs.lineHeight)||parseFloat(cs.fontSize)*1.5;return {h:el.getBoundingClientRect().height,lh,cut:el.scrollWidth>el.clientWidth+1};});
 expect(m.h,`one line (${m.h} px for a ${m.lh} px line)`).toBeLessThanOrEqual(m.lh*1.4);expect(m.cut,'not cut').toBe(false);
}
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);}

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 63 (${lang})`,()=>{
  test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB'});

  test('1, 2, 3: the hands-on line and the assumptions before Generate; Bake again offers one change',async({page},info)=>{
   test.setTimeout(240000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-10T10:00'),lang);
   await page.getByRole('button',{name:'Pizza',exact:true}).tap();
   await page.getByRole('button',{name:L('Classic Neapolitan','Napolitaine classique'),exact:true}).tap();
   await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
   await fwdB(page).first().tap();await fwdB(page).tap();
   // Nothing before a bake time is picked.
   await expect(page.locator('[data-hands-on]')).toHaveCount(0);
   await bakeTime(page,fr,'2026-12-13T19:30');
   const line=page.locator('[data-hands-on]');
   await expect(line).toBeVisible({timeout:20000});
   // The fullest wording that fits one line (FitLine): the minutes, then "hands-on", give way on a narrow phone.
   // Round 67 (06): the start bold on its own line, the effort and the night as metadata under it.
   await expect(line.locator('[data-hands-on-start]')).toHaveText(fr?/^Début sam\. \d+h\d\d$/:/^Start Sat \d+:\d\d[ap]m$/);
   await expect(line.locator('.bh-one-line')).toHaveText(fr?/^\d+ gestes(, \d+ min)? · rien la nuit$/:/^\d+ (hands-on )?moments(, \d+ min)? · none at night$/);
   if(info.project.name.endsWith('390'))await expect(line.locator('.bh-one-line')).toHaveText(fr?/\d+ min/:/hands-on moments/);
   await expect(line.locator('.bh-visually-hidden')).toHaveText(fr?/gestes à faire, environ \d+ minutes en tout, rien la nuit\.$/:/hands-on moments, about \d+ minutes in all, none at night\.$/);
   await oneLine(line.locator('.bh-one-line'));
   // The first action is the plan's own: the recipe's plan starts at the same time.
   const said=(await line.locator('[data-hands-on-start]').innerText()).match(fr?/(\d+h\d\d)/:/(\d+:\d\d[ap]m)/)[1];
   // Round 71 (owner): no assumptions line (what the baker did not choose is assumed silently).
   await expect(page.locator('[data-simple-assumptions]')).toHaveCount(0);
   await expect(page.locator('[data-customize-link]')).toContainText(L(/^Customize my bake/,/^Personnaliser ma recette/)); /* round 93: the bake time's Customize is a row, "Customize my bake" / « Personnaliser ma recette » */
   await noOverflow(page);
   await page.locator('[data-generate-recipe]').scrollIntoViewIfNeeded();
   await shot(page,`1-bake-time-${lang}`,info);
   await page.getByRole('button',{name:L('Generate my recipe','Générer ma recette'),exact:true}).tap();
   const sheet=page.locator('[data-decision-sheet]');await page.waitForTimeout(1200);
   if(await sheet.locator('[data-simple-keep-all], [data-simple-keep]').count())await sheet.locator('[data-simple-keep-all], [data-simple-keep]').first().tap();
   await expect.poll(async()=>(await journal(page)).length,{timeout:60000}).toBe(1);
   await expect(page.locator('[data-recipe-plan]')).toContainText(said);
   // Bake again: the bake is behind, rated 3 with a note that names the outcome.
   const [first]=await journal(page);
   // The edit runs in the next page (an init script), as bake-journal does: edited under the open page, the page's own
   // journal save could write the bake back before the menu reads it (WebKit CI: no "Bake again" for a bake still ahead).
   await page.addInitScript(([id,note])=>{const all=JSON.parse(localStorage.getItem('bh_journal_v1')||'[]');for(const e of all)if(e.id===id){e.eatTime=Date.now()-20*3600000;e.rating=3;e.note=note;}localStorage.setItem('bh_journal_v1',JSON.stringify(all));},[first.id,L('Dough too sticky to shape','Pâte trop collante au façonnage')]);
   await page.reload();await expect(page.getByRole('button',{name:'Menu',exact:true})).toBeVisible();
   await page.getByRole('button',{name:'Menu',exact:true}).tap();
   await page.locator('#bakerhub-menu').getByRole('button',{name:L('My bakes','Mes fournées'),exact:true}).tap();
   await page.locator(`#bakerhub-menu [data-journal-entry="${first.id}"]`).tap();
   await page.getByRole('dialog').getByRole('button',{name:fr?/^Refaire/:/^Bake again/}).tap();
   const intro=page.locator('[data-rebake-intro]');
   await expect(intro).toBeVisible({timeout:15000});
   await expect(intro.locator('[data-previous-note]')).toHaveText(L('Last time: 3/5 · Dough too sticky to shape','La dernière fois : 3/5 · Pâte trop collante au façonnage'));
   const repeat=intro.locator('[data-rebake-repeat]'),apply=intro.locator('[data-rebake-apply]');
   await expect(repeat).toHaveText(L('Repeat exactly','Refaire à l’identique'));
   await expect(repeat).toHaveAttribute('aria-pressed','true'); // never a silent change
   await expect(apply).toHaveText(fr?/^Appliquer : moins d’eau, \d+\s?% au lieu de \d+\s?%$/:/^Apply: less water, \d+% instead of \d+%$/);
   const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'{}').manualHydration??null);
   await apply.tap();
   await expect(apply).toHaveAttribute('aria-pressed','true');
   await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'{}').manualHydration??null)).not.toBe(before);
   for(const b of [repeat,apply])expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
   await noOverflow(page);
   await shot(page,`3-bake-again-${lang}`,info);
   await repeat.tap();
   await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'{}').manualHydration??null)).toBe(before);
   expect(errors).toEqual([]);
  });

  test('5: a Roman tray is sized from the tray; "Use my own weight" stays',async({page},info)=>{
   test.setTimeout(120000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-10T10:00'),lang);
   await page.getByRole('button',{name:'Pizza',exact:true}).tap();
   await page.getByRole('button',{name:fr?/romaine.*plaque|Teglia/i:/Roman.*(tray|teglia)/i}).first().tap();
   await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
   const tray=page.locator('[data-tray-size]:visible');
   await expect(tray).toBeVisible();
   await expect(page.locator('label[for="quantity-count"]:visible')).toHaveText(fr?/^(Nombre de plaques|Plaques) · (environ 1 pour 4 personnes|env\. 1 pour 4)$/:/^(Number of trays|Trays) · about 1 for 4( people)?$/);
   await oneLine(page.locator('label[for="quantity-count"]:visible'));
   await expect(tray.locator('legend')).toHaveText(L('Tray, inside (cm)','Plaque, intérieur (cm)'));
   const short=tray.locator('[data-tray-side="short"]'),long=tray.locator('[data-tray-side="long"]');
   await expect(short).toHaveValue('30');await expect(long).toHaveValue('40');
   await expect(tray.locator('[data-each-pizza]')).toContainText(fr?/700\s?g de pâte par plaque/:/700 g of dough per tray/);
   await expect(tray.locator('[data-tray-bake-note]')).toHaveCount(0); // the reference tray: no extra line
   // Its link is a 44 px target on the same line as the weight.
   expect((await tray.locator('[data-each-pizza]').boundingBox()).height).toBeLessThanOrEqual(48);
   await short.fill('25');await short.blur();await long.fill('30');await long.blur();
   await expect(tray.locator('[data-each-pizza]')).toContainText(fr?/438\s?g de pâte par plaque/:/438 g of dough per tray/);
   await expect(page.locator('[data-tray-people]:visible')).toHaveText(fr?/ · (environ 2 pour 4 personnes|env\. 2 pour 4)$/:/ · about 2 for 4( people)?$/);
   await expect(tray.locator('[data-tray-bake-note]')).toHaveText(L('Another size can change the bake time.','Autre taille : la cuisson peut changer.'));
   await oneLine(tray.locator('[data-tray-bake-note]'));
   // Full precision is kept: 700 g × (25 × 30) / (30 × 40).
   await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'{}').itemWeight)).toBe(437.5);
   for(const f of [short,long])expect((await f.boundingBox()).height).toBeGreaterThanOrEqual(44);
   await noOverflow(page);
   await shot(page,`5-tray-${lang}`,info);
   await tray.locator('[data-tray-own-weight]').tap();
   const own=tray.locator('[data-tray-weight]');
   await expect(own).toHaveValue('438');
   await own.fill('500');await own.blur();
   await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'{}').itemWeight)).toBe(500);
   await expect(tray.locator('[data-tray-side]')).toHaveCount(0);
   await expect(tray.locator('[data-tray-bake-note]')).toHaveText(L('Another thickness can change the bake time.','Autre épaisseur : la cuisson peut changer.'));
   await oneLine(tray.locator('[data-tray-bake-note]'));
   await tray.locator('[data-tray-use-size]').tap();
   await expect(tray.locator('[data-tray-side="short"]')).toHaveValue('30');
   expect(errors).toEqual([]);
  });

  test('8: a loaf says when it goes into the oven and when it can be sliced',async({page},info)=>{
   test.setTimeout(120000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-10T10:00'),lang);
   await page.getByRole('button',{name:fr?/^Pain/:/^Bread/}).first().tap();
   await page.getByRole('button',{name:fr?/^Baguette/:/^Baguette/}).first().tap();
   await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
   await fwdB(page).first().tap();await fwdB(page).tap();
   await bakeTime(page,fr,'2026-12-12T11:00');
   const ready=page.locator('[data-bread-ready]');
   await expect(ready).toBeVisible({timeout:20000});
   // Round 112 (A1): the line says in the oven, out, and from when it gives warm slices (the short forms are for 320 px).
   await expect(ready.locator('[data-fit-level]')).toHaveText(fr?/^(Au four à|Four) 11h00 · sortie (à )?11h30 · tranches (tièdes )?(dès )?11h45$/:/^(In the oven|Oven) 11:00am · out 11:30am · (warm slices|slice) (from )?11:45am$/);
   // Round 112 (A1): at 320 px it may break, only between its phrases: each phrase is whole on one line.
   expect(await ready.locator('[data-fit-level] span').evaluateAll(els=>els.map(el=>new Set([...el.getClientRects()].map(r=>Math.round(r.top))).size))).toEqual([1,1,1]);
   await expect(page.locator('[data-hands-on]')).toBeVisible();
   await oneLine(page.locator('[data-hands-on] .bh-one-line')); // round 67 (06): the metadata line
   await noOverflow(page);
   await ready.scrollIntoViewIfNeeded();
   await shot(page,`8-bread-${lang}`,info);
   expect(errors).toEqual([]);
  });
 });
}

// An American reader: ounces and °F by default; "Show grams" turns the weights only.
test.describe('round 63 (en-US): grams with °F',()=>{
 test.use({timezoneId:'America/Denver',locale:'en-US'});
 test('4: Show grams keeps °F; the Menu names the third choice',async({page},info)=>{
  test.setTimeout(240000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.clock.install({time:new Date('2026-12-10T10:00:00-07:00')});
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.addInitScript(p=>{if(location.protocol==='about:')return;if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);},JSON.stringify({version:1,weekdayAsked:true}));
  await page.goto('/');
  await page.getByRole('button',{name:'Pizza',exact:true}).tap();
  await page.getByRole('button',{name:'Classic Neapolitan',exact:true}).tap();
  await page.getByRole('button',{name:/^Quantity →$/}).tap();
  await fwdB(page).first().tap();await fwdB(page).tap();
  await bakeTime(page,false,'2026-12-13T19:30');
  await page.getByRole('button',{name:'Generate my recipe',exact:true}).tap();
  const sheet=page.locator('[data-decision-sheet]');await page.waitForTimeout(1200);
  if(await sheet.locator('[data-simple-keep-all], [data-simple-keep]').count())await sheet.locator('[data-simple-keep-all], [data-simple-keep]').first().tap();
  const toggle=page.locator('[data-units-toggle]:visible');
  await expect(toggle).toHaveText('Show grams',{timeout:60000});
  const whole=page.locator('.bh-recipe-output:visible').first();
  await expect(whole).toContainText(/\d oz/);
  await toggle.tap();
  await expect(toggle).toHaveText('Show ounces');
  await expect(whole).not.toContainText(/\d oz/);
  await expect(whole).toContainText(/\d g/);
  // Temperatures stay °F: nothing on the Recipe reads °C.
  const text=await page.locator('main, body').first().innerText();
  expect(text).toMatch(/°F/);expect(text).not.toMatch(/\d\s?°C/);
  expect(await page.evaluate(()=>[localStorage.getItem('bh_units'),localStorage.getItem('bh_weights')])).toEqual([null,'g']);
  await shot(page,'4-grams-fahrenheit-en',info);
  await page.getByRole('button',{name:'Menu',exact:true}).tap();
  await page.getByRole('button',{name:'Language & units',exact:true}).tap();
  await expect(page.locator('[data-units-setting]')).toHaveValue('imperial-g');
  await page.locator('[data-units-setting]').selectOption('imperial');
  await expect.poll(()=>page.evaluate(()=>localStorage.getItem('bh_weights'))).toBe(null);
  expect(errors).toEqual([]);
 });
});
