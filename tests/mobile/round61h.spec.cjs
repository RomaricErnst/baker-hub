// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →

// 14 Dec 2026 round 61h (CLAUDE.md, Round 61h; owner option B): round 60's one-time card is three one-time pointers on
// the real controls: after the first recipe the bar, then the Menu; Preparation's bottom button on the first visit; the
// strip's Now tick on the first bake day. One at a time, never a tap or the focus taken, waiting while a sheet is open,
// once per device. EN/FR, 320 and 390. This spec starts with nothing seen (the rest of the suite starts with all seen).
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
test.use({storageState:{cookies:[],origins:[]}});
const SHOTS=process.env.POINTER_SHOTS;
async function shot(page,name){if(SHOTS)await page.screenshot({path:`${SHOTS}/${name}.png`});}
/** Round 108: a pointer never lies over a title or a control, so it waits until the reader has scrolled to plain text
 *  under its control. The reader's first scroll (a scripted scroll is undone by usePageTop until then), then down a step
 *  at a time until the pointer shows. */
async function scrollUntilPointer(page){
 await page.evaluate(()=>window.dispatchEvent(new Event('touchmove')));
 for(let y=0;y<=2400;y+=90){
  await page.evaluate(v=>window.scrollTo(0,v),y);
  await page.waitForTimeout(1300);
  if(await page.locator('[data-pointer]').count())return;
 }
}
/** Nothing that takes a tap, and no title, under the pointer. */
async function coversNothing(page){
 expect(await page.evaluate(()=>{const p=document.querySelector('[data-pointer]').getBoundingClientRect();
  return Array.from(document.querySelectorAll('h1, h2, button, a[href], input, select, textarea, summary, label')).filter(el=>!el.closest('[data-pointer]')&&el.getClientRects().length).filter(el=>{const r=el.getBoundingClientRect();
   return r.width>=8&&r.height>=8&&r.left<p.right&&r.right>p.left&&r.top<p.bottom&&r.bottom>p.top;}).map(el=>el.tagName+':'+(el.textContent||'').trim().slice(0,30));})).toEqual([]);
}
/** The pointer on screen: one at a time, inside the screen, never the focus, taps pass through its text. */
async function pointerShown(page,id,text,name){
 const p=page.locator('[data-pointer]');
 await expect(p).toHaveCount(1,{timeout:15000});
 await expect(p).toHaveAttribute('data-pointer',id);
 await expect(p).toHaveRole('note');
 await expect(p).toHaveAccessibleName(new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$'));
 await expect(p).toContainText(text);
 const g=await p.evaluate(el=>{const r=el.getBoundingClientRect(),t=el.querySelector('p').getBoundingClientRect();
  const under=document.elementFromPoint(t.left+8,t.top+t.height/2);
  return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,vw:innerWidth,vh:innerHeight,through:!el.contains(under),focus:el.contains(document.activeElement),lines:Math.round(t.height/parseFloat(getComputedStyle(el).lineHeight))};});
 expect(g.left).toBeGreaterThanOrEqual(0);expect(g.right).toBeLessThanOrEqual(g.vw);expect(g.top).toBeGreaterThanOrEqual(0);expect(g.bottom).toBeLessThanOrEqual(g.vh);
 expect(g.through).toBe(true);expect(g.focus).toBe(false);expect(g.lines).toBeLessThanOrEqual(2);
 await shot(page,name);
 return p;
}

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 61h (${lang})`,()=>{
  test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB'});

  test('the bar, then the Menu after the first recipe; the button on the first Preparation; the tick on bake day; once',async({page},info)=>{
   test.setTimeout(240000);
   const w=info.project.use.viewport?.width;
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-10T10:00'),lang);
   await expect(page.locator('[data-pointer-live]')).toHaveCount(1);
   await expect(page.locator('[data-pointer]')).toHaveCount(0); // nothing before a recipe
   await neapolitan(page,fr,'2026-12-11T19:30');
   // 1. The bar. Round 108: not over the Recipe's title or its links. Round 114: the photo is under the bar, so it may show at once.
   await page.waitForTimeout(1500);
   await scrollUntilPointer(page);
   await coversNothing(page);
   let p=await pointerShown(page,'bar',L('Tap to move around your bake','Touchez pour naviguer dans votre fournée'),`bar-${lang}-${w}`);
   // It waits while a sheet is open (the bar's own sheet, opened through the pointer's text: taps pass through).
   await page.locator('.bh-bake-navigator-trigger').first().tap();
   await expect(page.getByRole('dialog')).toBeVisible();
   await expect(page.locator('[data-pointer]')).toHaveCount(0);
   await page.getByRole('dialog').getByRole('button',{name:L('Close','Fermer'),exact:true}).tap();
   p=await pointerShown(page,'bar',L('Tap to move around your bake','Touchez pour naviguer dans votre fournée'),`bar-${lang}-${w}`);
   await p.getByRole('button',{name:L('Got it','Compris'),exact:true}).tap();
   // 2. Round 108: no second pointer follows it (the Menu's is gone; one pointer per visit).
   await page.waitForTimeout(2000);
   await expect(page.locator('[data-pointer]')).toHaveCount(0);
   // 3. The first Preparation: the bottom button (the strip's tick, if shown, waits its turn).
   // Round 70 (A): the day before, Preparation is a preview (its button pages through the steps): the pointer about the
   // button that follows the bake waits until the guide is live.
   await toSection(page,fr?/^Préparation/:/^Preparation/);
   await page.waitForTimeout(1500);
   await expect(page.locator('[data-pointer]')).toHaveCount(0);
   // 4. Bake day: the strip's Now tick, then (in live Preparation) the button, once each.
   await reopenAt(page,SGT('2026-12-11T15:00'),fr);
   await expect(page.locator('section[data-direct-step]:visible [data-strip-now]').first()).toBeVisible();
   // Round 70 (A): both are first shown on bake day, so whichever control is on screen first leads (POINTER_ORDER puts
   // the button first when both are ready: WebKit CI on combo4; Chromium had the strip in view first). One each.
   const STRIP=L('Where your dough is now — the dot is now','Où en est votre pâte — le point, c’est maintenant');
   const BUTTON=L('This button follows your bake: it takes you to what’s due','Ce bouton suit votre fournée : il vous mène à l’étape du moment');
   // Round 78: Preparation's bottom button no longer follows the bake (it is "Next step ›", the next step in order), so the
   // button's pointer has no control to point at there: only the strip's shows.
   void BUTTON;
   // Round 114: the strip is on the step's page, under which "Have you mixed the dough?" stands; a pointer never shows over
   // an open question (round 110), so the mix is answered first.
   await require('./answer-mix.cjs').answerMixOnStep(page,6000);
   // Round 118 (2): the balls' fridge step was never ticked either, and is asked once: another open question.
   const fridge=page.locator('[data-fridge-yes]:visible').first();
   await fridge.waitFor({timeout:6000}).then(()=>fridge.tap()).catch(()=>{});
   await scrollUntilPointer(page); // round 108: once no title or control is under the bar
   await expect(page.locator('[data-pointer]')).toHaveCount(1,{timeout:15000});
   await expect(page.locator('[data-pointer]')).toHaveAttribute('data-pointer','strip');
   await coversNothing(page);
   p=await pointerShown(page,'strip',STRIP,`strip-${lang}-${w}`);
   await p.getByRole('button',{name:L('Got it','Compris'),exact:true}).tap();
   await toSection(page,fr?/^Préparation/:/^Preparation/);
   await page.waitForTimeout(1500);
   await expect(page.locator('[data-pointer]')).toHaveCount(0);
   await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_pointers_v1')||'[]'))).toEqual(['bar','strip']); // round 108: no Menu pointer
   // Never again on this device.
   await reopenAt(page,SGT('2026-12-11T16:00'),fr);
   await page.waitForTimeout(1500);
   await expect(page.locator('[data-pointer]')).toHaveCount(0);
   expect(errors).toEqual([]);
  });
 });
}
