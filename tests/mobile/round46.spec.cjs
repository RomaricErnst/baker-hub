// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {nextStep}=require('./direct-bar.cjs'); // round 114: past a due step (the bar then holds only "Step done") through All steps
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →
const {answerMixFromHome,answerMixInGuide}=require('./answer-mix.cjs'); // round 111: the mix question is answered once, as a baker would (on Home; in the guide where a bake saved before Home knew its mix)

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
 const resume=page.locator(HOME_RESUME).first();
 // Round 48: wait for the page to settle on home's Resume or the bake (the bare isVisible check raced a slow load).
 await expect(resume.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:15000});
 if(await resume.isVisible().catch(()=>false)){await answerMixFromHome(page);await resume.tap();await answerMixInGuide(page);}
 await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:15000});
 // Round 104: the guide's step is given a moment to show before going on through the bar: the instant check decided by
 // the phone's speed whether a second entry (the bar's sheet) followed Home's card.
 await page.locator('section[data-direct-step]:visible').first().waitFor({state:'visible',timeout:4000}).catch(()=>{});
 if(!(await page.locator('section[data-direct-step]:visible').count()))await toPreparation(page,fr);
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
   await expect(flour.locator('[data-recent-title]')).toHaveCount(0); // round 88 (owner): no style heading above the bags; the name stays the group's
   await expect(flour.getByRole('radiogroup',{name:L('Your Neapolitan flours','Vos farines napolitaines'),exact:true})).toBeVisible();
   const cards=flour.locator('[data-flour-card]');
   // Round 90: only the selected bag is a card; the baker's other flour leads the list as a row, with its history.
   await expect(cards).toHaveCount(1);
   await expect(cards.first()).toHaveAttribute('data-selected','true');
   await expect(cards.first().locator('[data-flour-tag]')).toHaveText(L('Last time · Sat 5 Dec','Dernière fois · sam. 5 déc.')); // round 88: « Dernière fois », one line
   // The blend is on the card: both flours and their share, never behind a panel.
   await expect(cards.first().locator('[data-flour-part]')).toHaveCount(2);
   await expect(cards.first()).toContainText(fr?'88 %':'88%');
   await expect.poll(async()=>(await stored(page))?.flourBlend?.customFlour2Name).toBe('Caputo Manitoba Oro');
   // Round 51 (2): one page; the search follows the cards. Round 86 (D): its heading reads by situation (a blend: "Replace blend").
   await expect(flour.locator('[data-flour-search-title]')).toHaveText(L('Replace blend','Remplacer le mélange'));
   await noOverflow(page);
   // One tap: another of the baker's flours, alone.
   const mine=flour.locator('[data-flour-results] [data-flour-row]').first();
   await expect(mine).toContainText('Caputo Pizzeria');
   await expect(mine.locator('[data-flour-row-history]')).toBeVisible();
   await mine.locator('button[aria-pressed]').tap();
   await expect(cards.first()).toContainText('Caputo Pizzeria');
   await expect.poll(async()=>{const b=(await stored(page))?.flourBlend;return [b?.brandProduct,b?.flour2];}).toEqual(['Caputo Pizzeria',null]);
   // The catalogue: "How long will it rise?" in words.
   // Round 55 (owner): the rise is the first filter, inside the folded Filters.
   await flour.locator('summary').filter({hasText:L('Filters','Filtres')}).first().tap();
   await flour.locator('[data-rise-chip="days"]').tap();
   await expect(flour.locator('[data-rise-chip="days"]')).toHaveAttribute('aria-pressed','true');
   await expect(flour.locator('[data-flour-fit]').first()).toHaveText(fr?/^Publié · frigo /:/^Published · fridge /); // round 87 (owner C): a chip lists the products published for its window first, green
   await expect(flour.locator('[data-flour-fit]').first()).toHaveAttribute('data-fit-kind','published');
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
   // Round 78: Preparation is a direct guide. It opens on one step, the one due: 20 minutes late and unrecorded, the
   // poolish (round 77 B), "Now", its question there; the rail's rows and spells are the "All steps" sheet.
   await expect(page.locator('[data-prep-state]')).toHaveAttribute('data-prep-state','live');
   await expect(openStep(page)).toHaveCount(1);
   const first=await openStep(page).getAttribute('data-guide-title');
   expect(first).toBe(L('Make Poolish','Préparer le poolish'));
   await expect(openStep(page).locator('[data-prep-status]')).toHaveText(L('Now','Maintenant'));
   await openStep(page).locator('[data-all-steps]').tap();
   expect(await page.locator('[data-sheet-wait]').count()).toBeGreaterThan(1);
   await page.getByRole('dialog').getByRole('button',{name:L('Close','Fermer')}).tap();
   const next=page.locator('.bh-direct-bar [data-step-next]');
   expect(await next.evaluate(b=>b.scrollWidth<=b.clientWidth+1&&b.getBoundingClientRect().height<=66)).toBe(true);
   // Round 114: the poolish asks about itself, so the step after it is not the brown one.
   await expect(next).toHaveAttribute('data-cta-tone','later');
   // Next step reads the next step; never a tick on the way: the poolish step is not done.
   for(let i=0;i<6;i++){await nextStep(page);if(await openStep(page).locator('[data-not-yet]').count())break;}
   await expect(openStep(page)).not.toHaveAttribute('data-guide-title',first);
   await expect(page.locator(`section[data-guide-title="${first}"]`)).not.toHaveAttribute('data-guide-done','true');
   // A step read early says so, and its tick is plain.
   // Round 81 (coordinator): on the step's time line, "· in 24 h 15" (its time is not said a second time).
   await expect(openStep(page).locator('[data-direct-when] [data-not-yet]')).toHaveText(L(/^\s·\sin\s\d/,/^\s·\sdans\s\d/)); // Round 108: the countdown's spaces are no-break, so it never wraps; \s matches both.
   // Round 114 (coordinator): the poolish is still to make, so a step after it offers no tick yet.
   await expect(openStep(page).locator('[data-step-done-plain]')).toHaveCount(0);
   // C: the strip: places in words, the preferment as one, Now and the time left; no dots, no counts.
   const line=page.locator('section[data-direct-step]:visible [data-all-steps]') /* round 114: the strip is on the step's page */;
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
   // Round 78: the page opens on the next thing to do (no word: it is not due yet), with what follows it in the green line.
   await expect(page.locator('section[data-direct-step]:visible')).toHaveCount(1);
   await expect(page.locator('section[data-direct-step]:visible [data-prep-status]')).toHaveText('');
   await expect(page.locator('.bh-bake-navigator-trigger:visible').first()).toContainText(L(/ in \d/,/ dans /)); // round 48 (7); round 50 (9): Now said once; round 113 (B12): "… in 7 h 15"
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
   // Round 104 (owner decision; WebKit CI, fr): 75 minutes after a mix never recorded, with no action due yet, Home's
   // card asks "Did you mix the dough?" and opens Start Dough, the step it names; the bar still says where the dough is.
   // `reopenAt` went on to Preparation through the bar whenever no step was on screen the instant after the tap, which
   // opened the due page (the rise) on a fast run and left Start Dough on a slow one: the same test passed in English
   // and failed in French. The entry is now explicit: Home's card and its step, then on to the rise.
   {const path=new URL(page.url()).pathname;
    await page.goto('about:blank');await page.clock.setSystemTime(new Date(s.startTime+75*60000));await page.goto(path);
    const card=page.locator('[data-home-primary]').first(),shown=page.locator('section[data-direct-step]:visible');
    await expect(card.or(shown).first()).toBeVisible({timeout:15000});
    if(await card.isVisible().catch(()=>false)){
     await expect(card.locator('[data-home-step]')).toHaveText(L('Did you mix the dough?','Avez-vous pétri la pâte\u00a0?'));
     await card.tap();
     await expect(shown).toHaveAttribute('data-guide-title',L('Start Dough','Pétrir la pâte'),{timeout:15000});
     // Round 110 (2.2): while Home asks about the mix the bar never says "Rising" (the dough is not mixed for all the
     // app knows); answered "as planned", the clock leads again.
     await expect(page.locator('.bh-bake-navigator-trigger:visible').first()).not.toContainText(L('Rising','En pousse'));
     await page.locator('[data-late-planned]').filter({visible:true}).first().tap();
     await nextStep(page);
    }
    await expect(shown).not.toHaveAttribute('data-guide-action','true',{timeout:15000});
    await page.evaluate(()=>window.scrollTo(0,0));}
   const bar=page.locator('.bh-bake-navigator-trigger:visible').first();
   await expect(bar).toContainText(L('Now: at room temperature','Maintenant : à température ambiante')) /* round 114: the line shows the next step; where the dough is stays in its spoken text */;
   await expect(bar).not.toContainText(L(' · now',' · maintenant'));
   // Round 55 (Bangkok): a same-day plan shows its strip too.
   await expect(page.locator('[data-bake-strip]')).toHaveCount(1);
   // The rise (a wait) has no tick. Round 78: the direct guide opens on it (the clock's Now).
   const rise=page.locator('section[data-direct-step]:visible');
   await expect(rise).not.toHaveAttribute('data-guide-action','true');
   await expect(rise.locator('[data-step-done]')).toHaveCount(0);
   // D5: the bar's button is one line, never cut.
   const next=page.locator('.bh-direct-bar [data-step-next]:visible, [data-direct-oven]:visible').first();
   expect(await next.evaluate(b=>b.scrollWidth<=b.clientWidth+1&&b.getBoundingClientRect().height<=66)).toBe(true);
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r46-focaccia-${lang}.png`)});
  });
 });
}
