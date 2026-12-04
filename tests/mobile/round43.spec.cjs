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
   // Round 44: one dark line, 15 px, weight 500.
   const busyLine=line.locator('[data-line-busy-label]');
   await expect(busyLine).toHaveText(L('Asleep until 7:00am · nothing to do until 3:30pm','Sommeil jusqu’à 7h00 · rien à faire avant 15h30'));
   const bs=await busyLine.evaluate(e=>{const c=getComputedStyle(e);return {size:parseFloat(c.fontSize),weight:Number(c.fontWeight),color:c.color};});
   expect(bs.size).toBeGreaterThanOrEqual(15);expect(bs.weight).toBeGreaterThanOrEqual(500);expect(bs.color).toBe('rgb(43, 36, 32)');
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
   // Round 44: the same fact in words under each line.
   await expect(first.locator('[data-option-busy]')).toHaveText(L('No steps while you sleep','Aucune étape pendant votre sommeil'));
   const n=await keep.locator('[data-line-dot][data-line-busy]').count();
   await expect(keep.locator('[data-option-busy]')).toHaveText(L(/^\d+ steps? while you sleep$/,/^\d+ étapes? pendant votre sommeil$/));
   // The same number as the sheet's sentence ("2 steps fall while you're asleep").
   const said=Number((await sheet.locator('[data-simple-decision] > p').first().innerText()).match(/\d+/)[0]);
   expect(Number((await keep.locator('[data-option-busy]').innerText()).match(/\d+/)[0])).toBe(said);
   expect(n).toBeGreaterThan(0);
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
   // Round 44 (owner B): one line at 320 px, the countdown on the line, the whole sentence for screen readers.
   await expect(bar.locator('[aria-hidden="true"]').filter({hasText:L('In the fridge · out','Au frigo · sortie')}).first()).toBeVisible();
   await expect(bar.locator('[data-navigator-tail]')).toHaveText(L(' 3:30pm',' 15h30'));
   await expect(bar.locator('[data-navigator-sr]')).toHaveText(L('Now: in the fridge · out at 3:30pm, in 5 h 30','Maintenant : au frigo · sortie à 15h30, dans 5 h 30'));
   const oneLineBar=async()=>{const r=await page.locator('.bh-navigator-current:visible').first().evaluate(e=>{const l=e.querySelector('.bh-navigator-line');const t=e.querySelector('[data-navigator-tail]');const a=l.getBoundingClientRect(),b=t?t.getBoundingClientRect():a;return {top:Math.abs(a.top-b.top),lines:Math.round(a.height/parseFloat(getComputedStyle(l).lineHeight))};});expect(r.top).toBeLessThan(4);expect(r.lines).toBeLessThanOrEqual(1);};
   await oneLineBar();
   const line=page.locator('[data-navigator-line]:visible');
   await expect(line).toHaveCount(1);
   await expect(line.locator('[data-line-now]')).toHaveCount(1);
   await expect(line.locator('[data-line-countdown]')).toHaveText('5 h 30');
   {const c=await line.locator('[data-line-countdown]').boundingBox(),cap=await line.locator('[data-line-caption]').boundingBox();expect(c.y+c.height).toBeLessThanOrEqual(cap.y);}
   await expect(line.locator('[data-line-hit]')).toHaveAttribute('aria-hidden','true');
   // Round 44: no two markers closer than their 44 px target (merged ones carry a count).
   const xs=[];for(const m of await line.locator('[data-line-dot-button]').all()){const b=await m.boundingBox();xs.push(b.x+b.width/2);}
   for(let i=1;i<xs.length;i++)expect(xs[i]-xs[i-1]).toBeGreaterThanOrEqual(43.5);
   // The caption names the next step with its time; a tap on it opens that step.
   const caption=line.locator('[data-line-caption]');
   await expect(caption).toHaveText(L(/^Next: Take the (shaped )?dough out of the fridge · 3:30pm$/,/^Ensuite : Sortir les pâtons.* · 15h30$/));
   {const b=await caption.boundingBox();await page.touchscreen.tap(b.x+20,b.y+b.height/2);}
   await expect(page.locator('section[data-guide-title]:visible').filter({hasText:L(/out of the fridge/,/Sortir/)}).first()).toBeVisible();
   await inside(page,line.locator('svg'));
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r43-bar-${lang}-${test.info().project.name}.png`)});
   const nowX=async()=>Number(await line.locator('[data-line-now] line').getAttribute('x1'));
   const before=await nowX();
   // A real touch on the shaping marker (or the cluster holding it): its step opens and its label shows under the line.
   const marker=line.locator('[data-line-dot-keys~="divide"]');
   {const b=await marker.boundingBox();await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);}
   await expect(caption).not.toHaveText(L(/^Next:/,/^Ensuite/)); // the tapped step's own label and time
   await expect(page.locator('[data-step-done]:visible').first()).toBeVisible(); // a step is open
   // Tick it: the dot gets its check, Now stays where the clock is.
   const done=page.locator('[data-step-done]:visible').first();
   if(await done.count()){await done.dispatchEvent('click');}
   expect(await nowX()).toBe(before);
   // A hands-on step that is due: "<step> · now", still one line.
   await page.clock.setFixedTime(new Date(SGT('2026-12-05T19:31')));
   await page.reload();
   {const r=page.getByRole('button',{name:L(/^Resume/,/^Reprendre/)}).first();if(await r.count())await r.tap();}
   await expect(page.locator('.bh-bake-navigator-trigger:visible [data-navigator-tail]').first()).toHaveText(L(' · now',' · maintenant'));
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
  test('A: a mini line under a bake that has a saved plan; none for a bake without one',async({page})=>{
   const storage={bh_session_v1:JSON.stringify(loaf),bh_journal_v1:JSON.stringify([entryFor('loaf',loaf),entryFor('pizza',pizza)]),bh_journal_current_v1:'loaf',[planKey('loaf')]:loafPlan};
   await page.clock.install({time:new Date('2026-11-21T08:00:00Z')});
   await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
   await page.addInitScript(([s])=>{if(sessionStorage.getItem('r44-seeded'))return;sessionStorage.setItem('r44-seeded','1');localStorage.clear();for(const k in s)localStorage.setItem(k,s[k]);},[storage]);
   await page.goto('/');
   await expect(page.locator('[data-live-bake]')).toHaveCount(2);
   const line=page.locator('[data-live-line="loaf"]');
   await expect(line).toHaveCount(1);
   await expect(line).toHaveAttribute('aria-hidden','true');
   await expect(line.locator('[data-line-now]')).toHaveCount(1);
   await expect(page.locator('[data-live-line="pizza"]')).toHaveCount(0);
   await inside(page,line.locator('svg'));
   await noOverflow(page);
   await page.screenshot({path:test.info().outputPath(`r44-home-${test.info().project.name}.png`)});
  });
 });
}
