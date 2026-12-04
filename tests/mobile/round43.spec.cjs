// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

// 4 Dec 2026 round 43 (CLAUDE.md, round 43): the Bake Line. Your plan is the line (every row, the rail beside it, the
// spells in words, busy times hatched and named); each "Before your recipe" option carries a mini line on one shared
// scale; once the plan has started the bake-day bar says where the dough is and shows the line with Now, and a dot
// opens its step. EN/FR, run at 320 and 390.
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
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);}
async function inside(page,loc){const vw=page.viewportSize().width;for(const el of await loc.all()){const b=await el.boundingBox();if(b){expect(b.x).toBeGreaterThanOrEqual(-0.5);expect(b.x+b.width).toBeLessThanOrEqual(vw+0.5);}}}

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 43 (${lang})`,()=>{
  test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB'});

  test('zoom 1: Your plan is the line — every row, spells in words, the night named once, a summary first',async({page})=>{
   test.setTimeout(180000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-04T17:00'),lang);
   await toBakeTime(page,fr);await setTime(page,fr,'2026-12-05T19:30');
   await page.getByRole('button',{name:L('Generate my recipe','Générer ma recette'),exact:true}).tap();
   await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
   const plan=page.locator('[data-recipe-plan]:visible').first();
   const line=plan.locator('[data-bake-line]');
   await expect(line).toHaveCount(1);
   await expect(plan.locator('[data-plan-all-steps]')).toHaveCount(0);
   // The summary leads, for screen readers; the rail and the gaps are hidden from them.
   await expect(line.locator('[data-line-summary]')).toHaveText(L(/^Fri 7:15pm to Sat 7:30pm: .* at room temperature, .* in the fridge, .* out, then the bake\. No steps in your busy times\.$/,
     /^Du ven\. 19h15 au sam\. 19h30 : .* à température ambiante, .* au frigo, .* hors du frigo, puis la cuisson\. Aucune étape pendant vos indisponibilités\.$/));
   for(const gap of await line.locator('[data-line-gap]').all())await expect(gap).toHaveAttribute('aria-hidden','true');
   // Durations in words, in readable type (never pale italics).
   const fridge=line.locator('[data-line-spell-label]').filter({hasText:L(/^Fridge · \d+ h/,/^Frigo · \d+ h/)});
   await expect(fridge).toHaveCount(1);
   const style=await fridge.evaluate(e=>{const c=getComputedStyle(e);return {size:parseFloat(c.fontSize),italic:c.fontStyle,color:c.color};});
   expect(style.size).toBeGreaterThanOrEqual(13);expect(style.italic).toBe('normal');
   // The night: hatched, named once, "Nothing to do until 3:30pm"; no step count, no "Work".
   await expect(line.locator('[data-line-busy-label]')).toHaveCount(1);
   await expect(line.locator('[data-line-busy-label]')).toHaveText(L(/^Asleep · until Sat 7:00am$/,/^Sommeil · jusqu’à sam\. 7h00$/));
   await expect(line.locator('[data-line-busy-note]')).toHaveText(L('Nothing to do until 3:30pm','Rien à faire avant 15h30'));
   await expect(line).not.toContainText(/\bWork\b|travail|\d+ steps?\b|\d+ étapes?/);
   // The break mark never sits beside a label: it is below the label's box.
   for(const part of await line.locator('[data-line-part]').filter({has:page.locator('[data-line-break]')}).all()){
    const label=part.locator('[data-line-spell-label], [data-line-busy-label]').first();
    if(!await label.count())continue;
    const [lb,bb]=[await label.boundingBox(),await part.locator('[data-line-break]').boundingBox()];
    expect(bb.y).toBeGreaterThanOrEqual(lb.y+lb.height-2);
   }
   await inside(page,line.locator('[data-line-spell-label], [data-line-busy-label], [data-line-busy-note]'));
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r43-plan-${lang}-${test.info().project.name}.png`),fullPage:true});
   expect(errors).toEqual([]);
  });

  test('zoom 2: each option in "Before your recipe" carries a mini line on one scale; Keep\'s night steps are ringed',async({page})=>{
   test.setTimeout(180000);
   await start(page,SGT('2026-12-04T21:00'),lang);
   await toBakeTime(page,fr);await setTime(page,fr,'2026-12-05T13:00');
   await page.getByRole('button',{name:L('Generate my recipe','Générer ma recette'),exact:true}).tap();
   const sheet=page.locator('[data-decision-sheet]');
   await expect(sheet.locator('[data-option-line]').first()).toBeVisible({timeout:30000});
   // Round 42's count sentence stays.
   await expect(sheet.locator('[data-simple-decision]')).toContainText(L(/\d+ steps fall while you’re asleep\./,/\d+ étapes tombent pendant votre sommeil\./));
   const keep=sheet.locator('[data-simple-keep-all]');
   await expect(keep.locator('[data-option-line="keep"]')).toHaveCount(1);
   expect(await keep.locator('[data-line-dot][data-line-busy]').count()).toBeGreaterThan(0);
   const first=sheet.locator('[data-simple-accept]');
   await expect(first.locator('[data-option-line]')).toHaveCount(1);
   await expect(first.locator('[data-line-dot][data-line-busy]')).toHaveCount(0);
   // One shared scale: the night is hatched at the same place on both lines.
   const hatch=async loc=>(await loc.locator('[data-line-busy-span]').first().boundingBox());
   const [a,b]=[await hatch(first),await hatch(keep)];
   expect(Math.abs(a.x-b.x)).toBeLessThan(2);expect(Math.abs(a.width-b.width)).toBeLessThan(2);
   await inside(page,sheet.locator('[data-option-line] svg'));
   await noOverflow(page);
   await sheet.first().screenshot({path:test.info().outputPath(`r43-sheet-${lang}-${test.info().project.name}.png`)});
  });

  test('zoom 3: bake day — the bar says where the dough is, shows the line with Now; a dot opens its step; a tick never moves Now',async({page})=>{
   test.setTimeout(180000);
   await start(page,SGT('2026-12-04T17:00'),lang);
   await toBakeTime(page,fr);await setTime(page,fr,'2026-12-05T19:30');
   await page.getByRole('button',{name:L('Generate my recipe','Générer ma recette'),exact:true}).tap();
   await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
   await page.locator('[data-recipe-next]:visible').first().tap();
   await page.locator('[data-shopping-next]:visible').first().tap();
   // Before the plan starts the bar is unchanged.
   await expect(page.locator('[data-navigator-line]')).toHaveCount(0);
   await page.clock.setFixedTime(new Date(SGT('2026-12-05T10:00')));
   await page.reload();
   const resume=page.getByRole('button',{name:L(/^Resume/,/^Reprendre/)}).first();
   if(await resume.count())await resume.tap();
   const bar=page.locator('.bh-bake-navigator-trigger:visible').first();
   await expect(bar).toContainText(L('Now: in the fridge · out at 3:30pm (in 5 h 30)','Maintenant : au frigo · sortie à 15h30 (dans 5 h 30)'));
   const line=page.locator('[data-navigator-line]:visible');
   await expect(line).toHaveCount(1);
   await expect(line.locator('[data-line-now]')).toHaveCount(1);
   await expect(line.locator('[data-bake-line-bar]')).toHaveAttribute('aria-hidden','true');
   await inside(page,line.locator('svg'));
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r43-bar-${lang}-${test.info().project.name}.png`)});
   const nowX=async()=>Number(await line.locator('[data-line-now] line').getAttribute('x1'));
   const before=await nowX();
   // Tap the shaping dot: its step opens and its label shows under the line.
   await line.locator('[data-line-dot-button="divide"]').dispatchEvent('click');
   await expect(line.locator('[data-line-dot-label]')).toContainText(L('Divide and shape','Diviser et façonner'));
   await expect(page.locator('section[data-guide-title]:visible').filter({hasText:L(/Divide and shape/,/Division et boulage/)}).first()).toBeVisible();
   // Tick it: the dot gets its check, Now stays where the clock is.
   const done=page.locator('[data-step-done]:visible').first();
   if(await done.count()){await done.dispatchEvent('click');await expect(line.locator('[data-line-dot="divide"] path')).toHaveCount(1);}
   expect(await nowX()).toBe(before);
   // The line stays in view while the step is read.
   await page.evaluate(()=>window.scrollBy(0,800)); // mobile WebKit has no mouse wheel
   await expect(line).toBeInViewport();
  });
 });
}
