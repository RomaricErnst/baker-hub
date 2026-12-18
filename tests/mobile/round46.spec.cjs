// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

// 6 Dec 2026 round 46 (CLAUDE.md, round 46): the three tested redesigns (A the baker's flours, B Preparation as one
// progression on the rail, C the bake-day strip) and the five live bugs (D). EN/FR, run at 320 and 390.
test.use({serviceWorkers:'block'});
const SGT=s=>Date.parse(s+'+08:00');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
async function start(page,at,lang,{last,journal}={}){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([p,l,j])=>{if(location.protocol==='about:')return;if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);if(l&&!localStorage.getItem('bh_last_equipment_v1'))localStorage.setItem('bh_last_equipment_v1',l);if(j&&!localStorage.getItem('bh_journal_v1'))localStorage.setItem('bh_journal_v1',j);},
  [JSON.stringify({version:1,weekdayAsked:true}),last?JSON.stringify(last):null,journal?JSON.stringify(journal):null]);
 await page.goto(lang==='fr'?'/fr':'/');
}
const fwdB=page=>page.locator('.bh-batch-actions:visible [data-bh-forward]:visible');
const fwd=page=>page.locator('.bh-step-actions:visible [data-bh-forward], [data-bh-forward]:visible').first();
async function toBakeTime(page,fr,style,bake){
 await page.getByRole('button',{name:'Pizza',exact:true}).tap();
 await page.getByRole('button',{name:style,exact:true}).tap();
 await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
 await fwdB(page).first().tap();await fwdB(page).tap();
 const t=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});await t.fill(bake);await t.blur();
 await page.waitForTimeout(500);
}
async function keep(page){
 const sheet=page.locator('[data-decision-sheet]');await page.waitForTimeout(1200);
 if(await sheet.locator('[data-simple-keep-all], [data-simple-keep]').count())await sheet.locator('[data-simple-keep-all], [data-simple-keep]').first().tap();
 await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
}
async function toPreparation(page,fr){
 await page.locator('.bh-bake-navigator-trigger').tap();
 await page.getByRole('dialog').getByRole('button',{name:fr?/^Préparation/:/^Preparation/}).tap();
}
async function reopenAt(page,at,fr){
 // Away and back, as a baker comes back (the clock moves while the page is closed).
 const path=new URL(page.url()).pathname;
 await page.goto('about:blank');await page.clock.setSystemTime(new Date(at));await page.goto(path);
 const resume=page.getByRole('button',{name:fr?/^Reprendre/:/^Resume/}).first();
 // Round 48: wait for the page to settle on home's Resume or the bake (the bare isVisible check raced a slow load).
 await expect(resume.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:15000});
 if(await resume.isVisible().catch(()=>false))await resume.tap();
 await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:15000});
 if(!(await page.locator('[data-prep-count-slot]').count()))await toPreparation(page,fr);
 await page.evaluate(()=>window.scrollTo(0,0));
}
const openStep=page=>page.locator('section[data-guide-phase="preparation"]:visible:has([id^="bake-step-"])');
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);}

const B=(f1,w1,name,extra={})=>({flour1:f1,flour2:null,ratio1:100,w1,wOverride:w1,w1Source:'typical',brandProduct:name,...extra});
const nuvolaOro={...B('pizza00',280,'Caputo Nuvola'),flour2:'manitoba',ratio1:88,w2:370,w2Source:'typical',customFlour2Name:'Caputo Manitoba Oro'};
const entry=(id,day,style,blend)=>({v:1,id,createdAt:SGT(day+'T09:00'),updatedAt:SGT(day+'T09:00'),styleKey:style,bakeType:'pizza',eatTime:SGT(day+'T19:00'),rating:5,note:'',photoIds:[],accountEventId:null,
 session:{version:1,savedAt:SGT(day+'T09:00'),tab:'custom',flourChosen:true,flourBlend:blend,styleKey:style,bakeType:'pizza',recipeGenerated:true}});
const JOURNAL=[entry('j1','2026-12-05','neapolitan',nuvolaOro),entry('j2','2026-11-22','neapolitan',B('pizza00',270,'Caputo Pizzeria')),
 entry('j3','2026-11-15','neapolitan',B('pizza00',270,'Caputo Pizzeria')),entry('j4','2026-12-01','newyork',B('bread',260,'King Arthur Bread Flour'))];

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 46 (${lang})`,()=>{
  test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB'});

  test('A: the baker\'s flours for this style, last time selected, blends shown; another flour is guided in words',async({page})=>{
   test.setTimeout(150000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-06T09:20'),lang,{last:{ovenPizza:'pizza_oven',mixer:'hand',kitchenTemp:24},journal:JOURNAL});
   await toBakeTime(page,fr,L('Classic Neapolitan','Napolitaine classique'),'2026-12-07T19:00');
   await page.locator('[data-customize-link]').evaluate(b=>b.click());
   for(let i=0;i<8&&!(await page.locator('#step-6:visible').count());i++){await page.waitForTimeout(300);if(await page.locator('#step-6:visible').count())break;await fwd(page).tap();}
   const flour=page.locator('#step-6');
   await expect(flour.locator('[data-recent-title]')).toHaveText(L('Your Neapolitan flours','Vos farines napolitaines'));
   const cards=flour.locator('[data-flour-card]');
   await expect(cards).toHaveCount(2);
   await expect(cards.first()).toHaveAttribute('data-selected','true');
   await expect(cards.first().locator('[data-flour-tag]')).toHaveText(L('Last time · Sat 5 Dec','La dernière fois · sam. 5 déc.'));
   // The blend is on the card: both flours and their share, never behind a panel.
   await expect(cards.first().locator('[data-flour-part]')).toHaveCount(2);
   await expect(cards.first()).toContainText(fr?'88 %':'88%');
   await expect.poll(async()=>(await stored(page))?.flourBlend?.customFlour2Name).toBe('Caputo Manitoba Oro');
   // Round 51 (2): one page; "Or choose another" and the search follow the cards (the separate page is gone).
   await expect(flour.locator('[data-flour-search-title]')).toHaveText(L('Or choose another','Ou choisissez-en une autre'));
   await noOverflow(page);
   // One tap: another of the baker's flours, alone.
   await cards.nth(1).locator('[role="radio"]').tap();
   await expect(cards.nth(1)).toHaveAttribute('data-selected','true');
   await expect.poll(async()=>{const b=(await stored(page))?.flourBlend;return [b?.brandProduct,b?.flour2];}).toEqual(['Caputo Pizzeria',null]);
   // The catalogue: "How long will it rise?" in words.
   // Round 55 (owner): the rise is the first filter, inside the folded Filters.
   await flour.locator('summary').filter({hasText:L('Filters','Filtres')}).first().tap();
   await flour.locator('[data-rise-chip="days"]').tap();
   await expect(flour.locator('[data-rise-chip="days"]')).toHaveAttribute('aria-pressed','true');
   await expect(flour.locator('[data-flour-fit]').first()).toHaveText(L('Holds 2–3 days in the fridge','Tient 2–3 jours au frigo')); // round 55: the plain tag
   await flour.locator('[data-flour-card][data-selected=true] [data-change-blend]').tap();
   await expect(flour.locator('[data-blend-page]')).toBeVisible();
   await noOverflow(page);
   expect(errors).toEqual([]);
  });

  test('A: memory is per style: a New York bake never gets the Neapolitan blend',async({page})=>{
   test.setTimeout(150000);
   await start(page,SGT('2026-12-06T09:20'),lang,{last:{ovenPizza:'pizza_oven',mixer:'hand',kitchenTemp:24},journal:JOURNAL});
   await toBakeTime(page,fr,L('New York pizza','Pizza new-yorkaise'),'2026-12-07T19:00');
   await page.locator('[data-customize-link]').evaluate(b=>b.click());
   for(let i=0;i<8&&!(await page.locator('#step-6:visible').count());i++){await page.waitForTimeout(300);if(await page.locator('#step-6:visible').count())break;await fwd(page).tap();}
   const cards=page.locator('#step-6 [data-flour-card]');
   await expect(cards).toHaveCount(1);
   await expect(cards.first()).toContainText('King Arthur Bread Flour');
   await expect.poll(async()=>(await stored(page))?.flourBlend?.flour2??null).toBe(null);
  });

  test('B, C: one progression on the rail; Next step opens the next step without a tick; the strip says where the dough is',async({page})=>{
   test.setTimeout(240000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-05T09:00'),lang,{last:{ovenPizza:'pizza_oven',mixer:'hand',kitchenTemp:24,prefChosenPizza:'poolish'}});
   await toBakeTime(page,fr,L('Classic Neapolitan','Napolitaine classique'),'2026-12-06T11:30');
   await page.locator('[data-customize-link]').evaluate(b=>b.click());
   for(let i=0;i<14&&!(await page.locator('[data-finetune-chips]:visible').count());i++){
    if(await fwd(page).isDisabled()){const f=page.getByText('Caputo Pizzeria',{exact:true}).filter({visible:true});if(await f.count())await f.first().tap();
     else await page.locator('[id^="step-"]:visible [role="button"][aria-pressed], [id^="step-"]:visible button[aria-pressed]').first().tap();}
    await fwd(page).tap();await page.waitForTimeout(400);
   }
   await fwd(page).tap();await keep(page);
   const s=await stored(page);expect(s.prefermentType).toBe('poolish');
   await toPreparation(page,fr);
   // Sat, 20 min after the poolish's time: its step is open, the rail lists every step, the subline says so.
   const pref=s.startTime-s.prefOffsetH*3600000;
   await reopenAt(page,pref+20*60000,fr);
   // Round 70 (A): the line says the guide is live and what it is on (it counted the steps).
   await expect(page.locator('[data-section-times]')).toContainText(L(/^Live · (Now|Next): /,/^En cours · (Maintenant|Ensuite) : /));
   await expect(openStep(page)).toHaveCount(1);
   const first=await openStep(page).getAttribute('data-guide-title');
   expect(await page.locator('[data-line-gap]:visible').count()).toBeGreaterThan(1);
   const next=page.locator('[data-prep-next]:visible');
   // Round 61 (5): the due step's card is open, so the button is that card's own "Step done" (named with the step; not
   // tapped here: it ticks).
   // Round 77 (B): 20 minutes late and unrecorded, the poolish is the step the plan depends on: the button names it ("Now:
   // Make Poolish · 9:30am ↓") and brings its question into view, rather than ticking it.
   await expect(next).toHaveAccessibleName(L(/Now: Make Poolish · /,/Maintenant : Préparer le poolish · /));
   expect(await next.getAttribute('aria-label')).toContain(first);
   expect(await next.evaluate(b=>b.scrollWidth<=b.clientWidth+1&&b.getBoundingClientRect().height<=66)).toBe(true);
   await expect.poll(()=>next.evaluate(b=>getComputedStyle(b).backgroundColor)).toBe('rgb(107, 68, 35)');
   await expect(openStep(page)).toHaveCount(1);
   await expect(openStep(page)).toHaveAttribute('data-guide-title',first);
   // Never a tick on the way: the poolish step is not done.
   await expect(page.locator(`section[data-guide-title="${first}"]`)).not.toHaveAttribute('data-guide-done','true');
   // A later step opened in place (its row).
   await page.locator('section[data-guide-phase="preparation"][data-guide-action="true"]:visible').nth(1).getByRole('button').first().tap();
   await expect(openStep(page)).not.toHaveAttribute('data-guide-title',first);
   // A step opened early says so, and its tick is plain.
   await expect(openStep(page).locator('[data-not-yet]')).toContainText(L('Not yet: at','Pas encore : à'));
   await expect(openStep(page).locator('[data-step-done-plain]')).toHaveCount(1);
   // C: the strip: places in words, the preferment as one, Now and the time left; no dots, no counts.
   const line=page.locator('[data-navigator-line]:visible');
   await expect(line.locator('[data-strip-seg="pref"]')).toContainText('Poolish');
   // Round 50 (9): widths in proportion to time; at 320 px the fridge keeps its length ("10 h 15"), its place word when it fits.
   await expect(line.locator('[data-strip-seg="fridge"]')).toContainText(L(/Fridge|\d+\s?h/,/Frigo|\d+\s?h/));
   await expect(line.locator('[data-strip-now]')).toHaveCount(1);
   await expect(line.locator('[data-line-dot], [data-line-count]')).toHaveCount(0);
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r46-prep-open-${lang}.png`)});
   // Late at night, the dough in the fridge: nothing is open, the rail says what is next and when.
   const into=(s.computedRecipe?.timelineSteps??[]).length;void into;
   await reopenAt(page,SGT('2026-12-06T01:00'),fr);
   await expect(openStep(page)).toHaveCount(0);
   await expect(page.locator('[data-prep-now]')).toContainText(L(/^Now 1:00am · nothing to do until /,/^Maintenant 1h00 · rien à faire avant /));
   await expect(line.locator('[data-strip-left]')).toContainText(L(/ until /,/ dans /)); // round 48 (7); round 50 (9): Now said once
   const bar=page.locator('.bh-bake-navigator-trigger:visible').first();
   await expect(bar.locator('[data-navigator-sr]')).toContainText(L('Now: in the fridge','Maintenant : au frigo'));
   await page.screenshot({path:test.info().outputPath(`r46-prep-night-${lang}.png`)});
   // D1: hours after an unrecorded mix, no "Have you mixed?" once the later steps have begun.
   await expect(page.getByText(/^(Have you mixed the dough\?|Avez-vous pétri la pâte \?)$/)).toHaveCount(0);
   expect(errors).toEqual([]);
  });

  test('D: a same-day focaccia: its strip (round 55); during the rise the bar says where the dough is; a wait has no Step done',async({page})=>{
   test.setTimeout(180000);
   await start(page,SGT('2026-12-05T08:30'),lang,{last:{ovenBread:'standard_bread',mixer:'hand',kitchenTemp:24}});
   await page.getByRole('button',{name:L('Bread & meals','Pain & repas'),exact:true}).tap();
   await page.getByRole('button',{name:/^Focaccia/}).first().tap();
   await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
   await fwdB(page).first().tap();await fwdB(page).tap();
   const t=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});await t.fill('2026-12-05T13:45');await t.blur();
   await page.waitForTimeout(500);
   await page.getByRole('button',{name:L('Generate my recipe','Générer ma recette'),exact:true}).tap();await keep(page);
   await toPreparation(page,fr);
   const s=await stored(page);
   await reopenAt(page,s.startTime+75*60000,fr);
   const bar=page.locator('.bh-bake-navigator-trigger:visible').first();
   await expect(bar).toContainText(L('Rising · ','En pousse · '));
   await expect(bar).not.toContainText(L(' · now',' · maintenant'));
   // Round 55 (Bangkok): a same-day plan shows its strip too.
   await expect(page.locator('[data-bake-strip]')).toHaveCount(1);
   // The rise (a wait) has no tick.
   const rise=page.locator('section[data-guide-phase="preparation"][data-guide-action="false"], section[data-guide-phase="preparation"]:not([data-guide-action])').first();
   await rise.getByRole('button').first().tap();
   await expect(rise.locator('[data-step-done]')).toHaveCount(0);
   // D5: the bar's button is one line, its full label or "Next step ↓", never cut.
   const next=page.locator('[data-prep-next]:visible, [data-to-oven]:visible').first();
   expect(await next.evaluate(b=>b.scrollWidth<=b.clientWidth+1&&b.getBoundingClientRect().height<=66)).toBe(true);
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r46-focaccia-${lang}.png`)});
  });
 });
}
