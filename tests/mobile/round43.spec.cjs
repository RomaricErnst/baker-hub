// Round 61h: storage cleared → the one-time pointers seeded as seen again (bh_pointers_v1), as the config does.
// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {openPreparation}=require('./direct-bar.cjs'); // round 114
const {HOME_RESUME}=require('./home-entry.cjs');
const {answerMixInGuide}=require('./answer-mix.cjs'); // round 94: the brown card or Continue planning, not Resume →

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

  // Round 64 (owner): the Recipe shows Key times, not the line; the line with its spells and the night lives in
  // Preparation, the one full timeline. Zoom 1 now reads it there.
  test('zoom 1: Preparation is the line — spells in words, the night named once; the Recipe has Key times only',async({page})=>{
   test.setTimeout(180000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,SGT('2026-12-04T17:00'),lang);
   await toBakeTime(page,fr);await setTime(page,fr,'2026-12-05T19:30');
   await page.getByRole('button',{name:L('Generate my recipe','Générer ma recette'),exact:true}).tap();
   await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
   const plan=page.locator('[data-recipe-plan]:visible').first();
   await expect(plan.locator('[data-bake-line], [data-line-gap]')).toHaveCount(0);
   await expect(plan.locator('li[data-key-time]').first()).toBeVisible();
   await openPreparation(page,fr); // round 114: from "Your bake" (before the plan starts the Recipe's button is the Pizza menu)
   await expect(page.locator('section[data-direct-step]:visible')).toHaveCount(1);
   // Round 78: Preparation is a direct guide; the line's spells and the night are its "All steps" sheet.
   await page.locator('section[data-direct-step]:visible [data-all-steps]').tap();
   const line=page.getByRole('dialog');
   await expect(line.locator('[data-line-summary]')).toHaveCount(0);
   // Durations in words, in readable type (never pale italics).
   const fridge=line.locator('[data-sheet-wait]:visible').filter({hasText:L(/^Fridge · \d+ h/,/^Frigo · \d+ h/)});
   await expect(fridge).toHaveCount(1);
   const style=await fridge.evaluate(e=>{const c=getComputedStyle(e);return {size:parseFloat(c.fontSize),italic:c.fontStyle,color:c.color};});
   expect(style.size).toBeGreaterThanOrEqual(13);expect(style.italic).toBe('normal');
   // The night: hatched, named once, "Nothing to do until 5:15pm" (round 59: the balls' time out of the fridge, 2 h 15 at
   // 20 °C; was 3:30pm); no step count, no "Work".
   await expect(line.locator('[data-sheet-busy]:visible')).toHaveCount(1);
   // Round 78: one quiet line in the sheet, readable type.
   const busyLine=line.locator('[data-sheet-busy]:visible');
   await expect(busyLine).toHaveText(L(/^Asleep \d+(:\d\d)?(am|pm)–7am · nothing to do until 5:15pm$/,/^Nuit \d+h(\d\d)?–7h · rien à faire avant 17h15$/)); // round 52: the start too
   const bs=await busyLine.evaluate(e=>{const c=getComputedStyle(e);return {size:parseFloat(c.fontSize),weight:Number(c.fontWeight),color:c.color};});
   expect(bs.size).toBeGreaterThanOrEqual(14);void bs.weight;
   await expect(line).not.toContainText(/\bWork\b|travail|\d+ steps?\b|\d+ étapes?/);
   await inside(page,line.locator('[data-sheet-wait], [data-sheet-busy]'));
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r43-plan-${lang}-${test.info().project.name}.png`),fullPage:true});
   expect(errors).toEqual([]);
  });

  // Round 69 (03, review "Compare the cost of both choices"): the options carry no mini line; the heading counts the steps
  // in busy times once, each suggestion says what it clears, Keep acknowledges the count.
  test('zoom 2: "Before your recipe" states the cost once; each option its day, time and what it clears',async({page})=>{
   test.setTimeout(180000);
   await start(page,SGT('2026-12-04T21:00'),lang);
   await toBakeTime(page,fr);await setTime(page,fr,'2026-12-05T13:00');
   await page.getByRole('button',{name:L('Generate my recipe','Générer ma recette'),exact:true}).tap();
   const sheet=page.locator('[data-decision-sheet]');
   await expect(sheet.locator('[data-simple-accept]')).toBeVisible({timeout:30000});
   await expect(sheet.locator('[data-clash-heading]')).toHaveText(L(/^\d+ steps while you sleep$/,/^\d+ étapes pendant la nuit$/));
   await expect(sheet.locator('[data-option-line]')).toHaveCount(0);
   const first=sheet.locator('[data-simple-accept]');
   await expect(first.locator('[data-option-busy]')).toHaveText(L(/clear of sleep$/,/en dehors de la nuit$/));
   const said=Number((await sheet.locator('[data-clash-heading]').innerText()).match(/\d+/)[0]);
   const keep=sheet.locator('[data-simple-keep-all]');
   expect(Number((await keep.locator('small').first().innerText()).match(/\d+/)[0])).toBe(said);
   await noOverflow(page);
   await sheet.first().screenshot({path:test.info().outputPath(`r43-sheet-${lang}-${test.info().project.name}.png`)});
  });

  test('zoom 3: bake day — the bar says where the dough is, shows the strip of its places with Now and the time left',async({page})=>{
   test.setTimeout(180000);
   await start(page,SGT('2026-12-04T17:00'),lang);
   await toBakeTime(page,fr);await setTime(page,fr,'2026-12-05T19:30');
   await page.getByRole('button',{name:L('Generate my recipe','Générer ma recette'),exact:true}).tap();
   await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
   await openPreparation(page,fr); // round 114: from "Your bake" (before the plan starts the Recipe's button is the Pizza menu)
   // Round 61 (9): the strip shows from 12 h before the plan's first step (Start Dough Fri 7:15pm; it is 5pm), with no Now tick yet.
   // Round 114: the strip is on the step's page (with "All steps") and in the sheet the bar opens, no longer under the bar.
   await expect(page.locator('section[data-direct-step]:visible [data-bake-strip]')).toHaveCount(1);
   await expect(page.locator('section[data-direct-step]:visible [data-strip-now]:not([data-strip-now-before])')).toHaveCount(0);
   await page.clock.setFixedTime(new Date(SGT('2026-12-05T10:00')));
   await page.reload();
   const resume=page.locator(HOME_RESUME).first();
   if(await resume.count())await resume.tap();
   // Round 111 (owner, 24 Dec 2026): the mix was never recorded; she answers Home's question once, then the bar says
   // where the dough is (until then it names the mix).
   await answerMixInGuide(page);
   const bar=page.locator('.bh-bake-navigator-trigger:visible').first();
   // Round 44 (owner B): one line at 320 px, the countdown on the line, the whole sentence for screen readers.
   await expect(bar.locator('[aria-hidden="true"]').filter({hasText:L('In the fridge · out','Au frigo · sortie')}).first()).toBeVisible();
   // Round 59: the take-out is 5:15pm (the balls' time out of the fridge; was 3:30pm).
   await expect(bar.locator('[data-navigator-tail]')).toHaveText(L(' 5:15pm',' 17h15'));
   await expect(bar.locator('[data-navigator-sr]')).toHaveText(L('Now: in the fridge · out at 5:15pm, in 7 h 15','Maintenant : au frigo · sortie à 17h15, dans 7 h 15'));
   const oneLineBar=async()=>{const r=await page.locator('.bh-navigator-current:visible').first().evaluate(e=>{const l=e.querySelector('.bh-navigator-line');const t=e.querySelector('[data-navigator-tail]');const a=l.getBoundingClientRect(),b=t?t.getBoundingClientRect():a;return {top:Math.abs(a.top-b.top),lines:Math.round(a.height/parseFloat(getComputedStyle(l).lineHeight))};});expect(r.top).toBeLessThan(4);expect(r.lines).toBeLessThanOrEqual(1);};
   await oneLineBar();
   const line=page.locator('[data-navigator-line]:visible');
   await expect(line).toHaveCount(1);
   // Round 46 (C): the strip replaces the dots: the dough's places in words, a Now tick and the time left; no step
   // dots, no counts, no caption (steps live in Preparation). Screen readers hear the bar's sentence.
   await expect(line.locator('[data-strip-now]')).toHaveCount(1);
   // Round 48 (7): "Now · 7 h 15 until <the next step>" above the bar (round 59: the take-out at 5:15pm; was 5 h 30).
   await expect(line.locator('[data-strip-left]')).toHaveText(L(/^\S.* in 7 h 15$/,/^\S.* dans 7 h 15$/)) // round 50 (9): Now said once; round 113 (B12): a sentence, "Take the dough out … in 7 h 15";
   // Round 50 (9): widths in proportion to time; at 320 px the fridge may keep only its length ("18 h 15").
   await expect(line.locator('[data-strip-seg="fridge"]')).toContainText(L(/Fridge|\d+\s?h/,/Frigo|\d+\s?h/));
   await expect(line.locator('[data-line-dot], [data-line-caption], [data-line-count]')).toHaveCount(0);
   await expect(line.locator('[data-bake-strip]')).toHaveAttribute('aria-hidden','true');
   await inside(page,line.locator('[data-bake-strip]'));
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r43-bar-${lang}-${test.info().project.name}.png`)});
   // A tap on the strip opens "Your bake", as the bar does.
   await line.tap();
   const sheet=page.getByRole('dialog',{name:L('Your bake','Votre fournée'),exact:true});
   await expect(sheet).toBeVisible();
   await sheet.getByRole('button',{name:L('Close','Fermer'),exact:true}).tap();
   // A hands-on step that is due: "Now: <step>" (round 48, 2; it read "<step> · now"), still one line.
   await page.clock.setFixedTime(new Date(SGT('2026-12-05T19:31')));
   await page.reload();
   {const r=page.locator(HOME_RESUME).first();if(await r.count())await r.tap();}
   await expect(page.locator('.bh-bake-navigator-trigger:visible .bh-navigator-line').first()).toContainText(L('Now: ','Maintenant : '));
   await oneLineBar();
   // The line stays in view while the step is read.
   await page.evaluate(()=>window.scrollBy(0,800)); // mobile WebKit has no mouse wheel
   await expect(line).toBeInViewport();
  });
 });
}

// Round 44 (owner A): home's mini line per bake, drawn only from the plan saved with it (the guide's :plan snapshot); a
// bake without one gets no line (nothing rebuilt from its session). Fixture as retention-round4 (London).
{
 const H=3600000;
 const session=(extra={})=>({version:1,savedAt:Date.parse('2026-11-20T10:00:00Z')-48*H,tab:'simple',bakeType:'pizza',bakeName:'',styleKey:'neapolitan',numItems:6,itemWeight:250,pizzaDiameter:30,ovenType:'home_oven_standard',mixerType:'hand',yeastType:'instant',kitchenTemp:30,humidity:'humid',fridgeTemp:6,flourBlend:{flour1:'bread',flour2:null,ratio1:100},prefermentType:'none',prefermentFlourPct:20,prefOffsetH:0,prefGoesInFridge:false,flourInFridge:false,startTime:Date.parse('2026-11-20T16:00:00Z'),eatTime:Date.parse('2026-11-22T19:00:00Z'),blocks:[],recipeGenerated:true,modeChosen:true,qtyChosen:true,flourChosen:true,prefermentChosen:true,customKitchenConfirmed:true,activeStep:99,advancedStep:99,highestStep:99,advancedHighestStep:99,setupOverview:false,activeTab:'plan',...extra});
 const loaf=session({bakeType:'bread',styleKey:'baguette',numItems:2,itemWeight:320,ovenType:'home_oven_stone_bread',kitchenTemp:22,humidity:'normal',startTime:Date.parse('2026-11-21T07:00:00Z'),eatTime:Date.parse('2026-11-21T12:00:00Z')});
 const pizza=session();
 const entryFor=(id,s)=>({v:1,id,createdAt:s.savedAt,updatedAt:s.savedAt,bakeType:s.bakeType,styleKey:s.styleKey,bakeName:'',numItems:s.numItems,itemWeight:s.itemWeight,kitchenTemp:s.kitchenTemp,eatTime:s.eatTime,session:s,rating:null,note:'',photoIds:[],accountEventId:null});
 const planKey=id=>'bh_guide_done_v2:'+JSON.stringify({bake:id})+':plan';
 const day='2026-11-21';
 const loafPlan=JSON.stringify({locale:'en',steps:[
  {step:1,at:Date.parse(day+'T07:00:00Z'),phase:'preparation',action:true,done:true,title:'Start Dough'},
  {step:2,at:Date.parse(day+'T07:30:00Z'),phase:'preparation',action:false,done:false,title:'Let the dough rise'},
  {step:3,at:Date.parse(day+'T09:15:00Z'),phase:'preparation',action:true,done:false,title:'Divide and shape'},
  {step:4,at:Date.parse(day+'T09:30:00Z'),phase:'preparation',action:false,done:false,title:'Let the shaped dough rise'},
  {step:5,at:Date.parse(day+'T11:15:00Z'),phase:'cooking',action:true,done:false,title:'Preheat the oven'},
  {step:6,at:Date.parse(day+'T12:00:00Z'),phase:'cooking',action:true,done:false,title:'Bake the baguettes'}]});
 test.describe('round 44 home (en)',()=>{
  test.use({timezoneId:'Europe/London',locale:'en-GB'});
  // Round 94 (owner design "A clear way back into the bake"): home has no mini line; the timeline lives in Preparation.
  test('A: no mini line on home, with or without a saved plan',async({page})=>{
   const storage={bh_session_v1:JSON.stringify(loaf),bh_journal_v1:JSON.stringify([entryFor('loaf',loaf),entryFor('pizza',pizza)]),bh_journal_current_v1:'loaf',[planKey('loaf')]:loafPlan};
   await page.clock.install({time:new Date('2026-11-21T08:00:00Z')});
   await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
   await page.addInitScript(([s])=>{if(sessionStorage.getItem('r44-seeded'))return;sessionStorage.setItem('r44-seeded','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');for(const k in s)localStorage.setItem(k,s[k]);},[storage]);
   await page.goto('/');
   await expect(page.locator('[data-live-bake="loaf"]')).toBeVisible();
   await expect(page.locator('[data-live-line]')).toHaveCount(0);
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r44-home-${test.info().project.name}.png`)});
  });
 });
}
