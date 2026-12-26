const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

// Screenshot reproduction fixes the user's local clock. Recipe/temperature
// details were not visible: these explicit fixture assumptions are not a claim
// to reproduce the user's unknown recipe or a physical fermentation outcome.
// Round 114: one bar: the section's button in the header.
test.use({timezoneId:'Asia/Singapore'});
const NOW=Date.parse('2026-09-25T08:49:00+08:00');
const BAKE=Date.parse('2026-09-26T19:30:00+08:00');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const row=(plan,id)=>plan.locator(`[data-key-timing="${id}"]`);
async function expand(plan,id){const r=row(plan,id);if(!await r.locator('.bh-key-exact').isVisible())await r.locator('.bh-key-time').tap();await expect(r.locator('.bh-key-exact')).toBeVisible();}
const reset=page=>page.getByRole('button',{name:/^(Revenir aux horaires recommandés|Return to recommended times)$/});
const confirm=plan=>plan.getByRole('button',{name:/^(Appliquer|Apply)$/});
async function openAvailability(page){
 const group=page.getByRole('group',{name:/^(Quand ne pouvez-vous pas vous occuper de la pâte \?|When can’t you touch the dough\?)$/});
 // Round 42 (3): one row of chips, nothing to unfold.
 if(await group.locator('summary').count()&&await group.getAttribute('open')===null)await group.locator('summary').tap();
 return group;
}
const bakeTarget=page=>page.getByLabel(/^(Date et heure de cuisson|Bake date and time)$/);
async function seed(page,{locale='fr',mode='custom',preferment='poolish',extra={},now=NOW}={}){
 await page.clock.setFixedTime(now);
 const data={version:1,savedAt:NOW,tab:mode,bakeType:'pizza',styleKey:'neapolitan',numItems:4,itemWeight:260,pizzaDiameter:30,ovenType:'pizza_oven',mixerType:'spiral',yeastType:'instant',kitchenTemp:22,humidity:'normal',fridgeTemp:5,flourBlend:null,prefermentType:preferment,prefOffsetH:preferment==='none'?0:11,prefGoesInFridge:true,flourInFridge:false,startTime:Date.parse('2026-09-25T20:00:00+08:00'),eatTime:BAKE,blocks:[],recipeGenerated:false,modeChosen:true,qtyChosen:true,flourChosen:true,prefermentChosen:true,activeStep:7,advancedStep:9,highestStep:7,advancedHighestStep:9,setupOverview:false,activeTab:'setup',...extra};
 await page.addInitScript(data=>{
  if(!sessionStorage.getItem('feedback-seeded')){localStorage.setItem('bh_session_v1',JSON.stringify(data));sessionStorage.setItem('feedback-seeded','1');}
  sessionStorage.setItem('bh_locale_resume',JSON.stringify({activeStep:7,advancedStep:9,setupOverview:false,activeTab:'setup',reviewMode:true}));
 },data);
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.goto(locale==='fr'?'/fr':'/');
 const plan=page.getByRole('region',{name:locale==='fr'?'Vos moments clés':'Your key times',exact:true});
 await expect(plan).toBeVisible();
 return {plan,data};
}
async function enter(plan,id,value){
 const r=row(plan,id);
 if(!await r.locator('input[type="datetime-local"]').count())await r.locator('.bh-key-time').tap();
 await r.locator('input[type="datetime-local"]').fill(value);
}
async function fits(page,locator){
 // Native viewport visibility ignores fixed setup actions; center the control
 // as a baker can by scrolling, then retain the strict real hit-target check.
 await locator.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
 const r=await locator.boundingBox();expect(r.x).toBeGreaterThanOrEqual(0);expect(r.x+r.width).toBeLessThanOrEqual(page.viewportSize().width+1);
 expect(await locator.evaluate(el=>{const r=el.getBoundingClientRect(),top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return top===el||el.contains(top);})).toBe(true);
}
for(const mode of ['simple','custom'])test(`${mode}: screenshot clock; adding work replans poolish at fixed bake, removing it clears constraints`,async({page},info)=>{
 const {plan}=await seed(page,{mode});
 const work=(await openAvailability(page)).locator('[data-busy-chip="weekday"]:visible').first();
 await work.tap();
 await expect.poll(async()=>(await stored(page)).blocks.length).toBeGreaterThan(0);
 await expect.poll(async()=>{
  const s=await stored(page),pref=s.startTime-s.prefOffsetH*3600000;
  return pref>=NOW&&!s.blocks.some(b=>pref>=b.from&&pref<b.to);
 }).toBe(true);
 expect((await stored(page)).eatTime).toBe(BAKE);
 await expect(page.getByText(/Le créneau ne permet pas de préparer/)).toHaveCount(0);
 await expect(row(plan,'pref')).toHaveAttribute('data-candidate-valid','true');
 await expect(row(plan,'pref').getByRole('img',{name:'Compatible avec le planning estimé'})).toBeVisible();
 await fits(page,row(plan,'pref').locator('.bh-key-time'));
 await info.attach('poolish-after-work-block',{body:await page.screenshot(),contentType:'image/png'});
 await work.tap();await expect.poll(async()=>(await stored(page)).blocks.length).toBe(0);
 expect((await stored(page)).eatTime).toBe(BAKE);
});

// The baker is working until shortly before an evening party, but can arrange
// the one final fridge removal. These are software fixtures, not bake trials.
// Round 59: a Neapolitan's balls now come out at the end of work (their time out of the fridge), so the party's busy
// take-out is read on a New York pizza, as round 59's fridge-removal unit tests do.
// Round 106: New York balls have their time out too; a thin Roman pizza keeps the generic bounds this story needs.
const PARTY_STYLE='pizza_romana';
const PARTY_NOW=Date.parse('2026-10-25T12:00:00+08:00');
const PARTY_MIX=Date.parse('2026-10-29T18:00:00+08:00');
const PARTY_BAKE=Date.parse('2026-10-30T19:00:00+08:00');
const partyBlock=end=>({label:'Work',from:Date.parse('2026-10-30T09:00:00+08:00'),to:Date.parse(`2026-10-30T${end}:00+08:00`)});
const plainBlocks=blocks=>blocks.map(({fridgeRemoval,...block})=>block);
const arrangeButton=(card,locale)=>card.getByRole('button',{name:locale==='fr'?'Oui, quelqu’un s’en charge':'Yes, someone will',exact:true});
async function seedParty(page,locale,mode,end='18:00'){
 return seed(page,{locale,mode,preferment:'none',now:PARTY_NOW,extra:{styleKey:PARTY_STYLE,savedAt:PARTY_NOW,kitchenTemp:24,fridgeTemp:5,mixerType:'hand',startTime:PARTY_MIX,eatTime:PARTY_BAKE,blocks:[partyBlock(end)]}});
}
for(const locale of ['fr','en'])for(const mode of ['custom'])test(`${locale} ${mode}: arranged fridge removal keeps evening party, survives reload, undoes and reconfirms changed time`,async({page},info)=>{
 const {plan}=await seedParty(page,locale,mode);
 const card=plan.locator('.bh-fridge-arrangement');
 await expect(card).toHaveAttribute('data-fridge-removal','pending');
 await expect(reset(page)).toHaveCount(0);
 await expect(card.getByRole('heading',{name:locale==='fr'?/^Garder l’enfournement à/:/^Keep baking at/})).toBeVisible();
 // One list of later times, above the plan; the card points to it.
 await expect(card).toContainText(locale==='fr'?'Ou choisissez un enfournement plus tard':'Or pick one of the later baking times above');
 await expect(card.locator('.bh-target-choices')).toHaveCount(0);
 await expect(page.locator('.bh-target-presets .bh-target-choices button')).toHaveCount(3);
 await expect(plan.locator('.bh-plan-notice')).toHaveCount(0);
 await expect(row(plan,'fridge-removal')).toHaveAttribute('data-candidate-valid','false');
 const before=await stored(page),labelBefore=await card.locator('strong').innerText();
 const actionTimesBefore=await plan.locator('time[datetime]').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('datetime')));
 const button=arrangeButton(card,locale);await fits(page,button);
 expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await info.attach('fridge-removal-choice',{body:await page.screenshot(),contentType:'image/png'});
 await button.tap();
 await expect(card).toHaveAttribute('data-fridge-removal','arranged');
 await expect(row(plan,'mix')).toHaveAttribute('data-candidate-valid','true');
 await expect.poll(async()=>(await stored(page)).blocks.some(block=>!!block.fridgeRemoval)).toBe(true);
 const accepted=await stored(page);
 expect(accepted.startTime).toBe(before.startTime);expect(accepted.eatTime).toBe(before.eatTime);
 expect(plainBlocks(accepted.blocks)).toEqual(before.blocks);
 expect(await card.locator('strong').innerText()).toBe(labelBefore);
 expect(await plan.locator('time[datetime]').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('datetime')))).toEqual(actionTimesBefore);
 expect(accepted.blocks[0].fridgeRemoval.bake).toBe(PARTY_BAKE);
 expect(accepted.blocks[0].fridgeRemoval.at).toBeGreaterThan(accepted.blocks[0].from);
 expect(accepted.blocks[0].fridgeRemoval.at).toBeLessThan(accepted.blocks[0].to);
 await page.reload();await expect(plan).toBeVisible();
 await expect(card).toHaveAttribute('data-fridge-removal','arranged');
 await expect(row(plan,'mix')).toHaveAttribute('data-candidate-valid','true');
 expect((await stored(page)).blocks).toEqual(accepted.blocks);
 const undo=card.getByRole('button',{name:locale==='fr'?'Annuler':'Undo',exact:true});await fits(page,undo);await undo.tap();
 await expect(card).toHaveAttribute('data-fridge-removal','pending');
 await expect(row(plan,'fridge-removal')).toHaveAttribute('data-candidate-valid','false');
 await expect.poll(async()=>(await stored(page)).blocks).toEqual(before.blocks);
 await arrangeButton(card,locale).tap();await expect(card).toHaveAttribute('data-fridge-removal','arranged');
 // A newly requested bake is not the appointment the baker confirmed.
 await bakeTarget(page).fill('2026-10-30T19:15');await bakeTarget(page).blur();
 await expect.poll(async()=>(await stored(page)).eatTime).toBe(PARTY_BAKE+15*60000);
 await expect(card).toHaveAttribute('data-fridge-removal','pending');
 await expect(row(plan,'fridge-removal')).toHaveAttribute('data-candidate-valid','false');
 await expect.poll(async()=>(await stored(page)).blocks.every(block=>!block.fridgeRemoval)).toBe(true);
 await page.locator('.bh-target-presets .bh-target-choices button').first().tap();
 await expect(row(plan,'mix')).toHaveAttribute('data-candidate-valid','true');
 await expect(card).toHaveCount(0);
 await expect.poll(async()=>(await stored(page)).eatTime).toBeGreaterThan(PARTY_BAKE+15*60000);
 expect(plainBlocks((await stored(page)).blocks)).toEqual(before.blocks);
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
});

for(const mode of ['custom'])test(`fr ${mode}: arranged fridge removal from a stale saved plan cannot reactivate`,async({page})=>{
 const oldBake=PARTY_BAKE-15*60000;
 const block={...partyBlock('18:00'),fridgeRemoval:{at:Date.parse('2026-10-30T14:45:00+08:00'),bake:oldBake}};
 const {plan}=await seed(page,{locale:'fr',mode,preferment:'none',now:PARTY_NOW,extra:{styleKey:PARTY_STYLE,savedAt:PARTY_NOW,kitchenTemp:24,fridgeTemp:5,mixerType:'hand',startTime:PARTY_MIX,eatTime:PARTY_BAKE,blocks:[block]}});
 const card=plan.locator('.bh-fridge-arrangement');
 await expect(card).toHaveAttribute('data-fridge-removal','pending');
 await expect(row(plan,'fridge-removal')).toHaveAttribute('data-candidate-valid','false');
 await expect.poll(async()=>(await stored(page)).blocks).toEqual([partyBlock('18:00')]);
 // Returning to the former time must not resurrect the obsolete commitment.
 await bakeTarget(page).fill('2026-10-30T18:45');await bakeTarget(page).blur();
 await expect.poll(async()=>(await stored(page)).eatTime).toBe(oldBake);
 await expect(card).toHaveAttribute('data-fridge-removal','pending');
 await expect(row(plan,'fridge-removal')).toHaveAttribute('data-candidate-valid','false');
 await expect.poll(async()=>(await stored(page)).blocks).toEqual([partyBlock('18:00')]);
 await bakeTarget(page).fill('2026-10-30T19:00');await bakeTarget(page).blur();
 await expect.poll(async()=>(await stored(page)).eatTime).toBe(PARTY_BAKE);
 await expect(card).toHaveAttribute('data-fridge-removal','pending');
 await expect(row(plan,'fridge-removal')).toHaveAttribute('data-candidate-valid','false');
 await expect.poll(async()=>(await stored(page)).blocks).toEqual([partyBlock('18:00')]);
});

// 18 Nov 2026 retention round 3: one clash statement, one action. The fridge exit and the preheat both fall
// in the busy time: the card names both, its one Keep covers both; no separate fridge card, no step list.
for(const locale of ['fr','en'])for(const mode of ['custom'])test(`${locale} ${mode}: a fridge exit and an overlapping preheat are one statement and one Keep`,async({page})=>{
 const {plan}=await seedParty(page,locale,mode,'18:45');
 const decision=page.locator('#step-9 [data-simple-decision]');
 await expect(decision).toBeVisible();
 await expect(decision).toContainText(locale==='fr'?/préchauff/i:/preheat/i);
 await expect(plan.locator('.bh-fridge-arrangement')).toHaveCount(0);
 await expect(plan.locator('.bh-plan-notice')).toHaveCount(0);
 await expect(page.getByRole('button',{name:locale==='fr'?/^Je peux assurer cette étape/:/^I can cover this step/})).toHaveCount(0);
 // The card's choices are the sheet's: a verified later bake, or Keep; nothing else.
 await expect(decision.locator('button:not([data-simple-accept]):not([data-simple-keep-all])')).toHaveCount(0);
 await expect(decision.locator('[data-simple-keep-all]')).toHaveCount(1);
 const before=await stored(page);await decision.locator('[data-simple-keep-all]').tap();
 await expect(decision).toHaveCount(0);
 await expect(row(plan,'mix')).toHaveAttribute('data-candidate-valid','true');
 const after=await stored(page);expect(after.startTime).toBe(before.startTime);expect(after.eatTime).toBe(before.eatTime);
 const span=blocks=>blocks.map(({label,from,to})=>({label,from,to}));
 expect(span(after.blocks)).toEqual(span(before.blocks));
 expect(after.blocks.some(block=>(block.coveredActions?.length??0)>0)).toBe(true);
});

// Simple never hands the baker a list of steps to repair: one decision card
// with the nearest verified time, or keeping the time with someone at home.
for(const locale of ['fr','en'])test(`${locale} simple: one decision card keeps the evening party with someone at home, survives reload and undoes`,async({page})=>{
 const {plan}=await seedParty(page,locale,'simple');
 const decision=page.locator('[data-simple-decision]');
 await expect(decision).toBeVisible();
 await expect(decision).toContainText(locale==='fr'?/ce plan sort la pâte du réfrigérateur à .* avant\), pendant « [^»]+ »/:/this plan takes your dough out of the fridge at .* before\), during “[^”]+”/ /* round 31, A2: the seed's busy time is named by its own label */);
 await expect(page.locator('.bh-fridge-arrangement')).toHaveCount(0);
 await expect(page.locator('.bh-plan-notice')).toHaveCount(0);
 await expect(page.getByRole('button',{name:locale==='fr'?/^Je peux assurer cette étape/:/^I can cover this step/})).toHaveCount(0);
 const keep=page.locator('[data-simple-keep]');await fits(page,keep);
 expect((await keep.boundingBox()).height).toBeGreaterThanOrEqual(44);
 const before=await stored(page);
 await keep.tap();
 await expect(page.locator('[data-simple-covered]')).toBeVisible();
 await expect(decision).toHaveCount(0);
 await expect.poll(async()=>(await stored(page)).blocks.some(block=>!!block.fridgeRemoval)).toBe(true);
 const accepted=await stored(page);
 expect(accepted.startTime).toBe(before.startTime);expect(accepted.eatTime).toBe(before.eatTime);
 expect(plainBlocks(accepted.blocks)).toEqual(before.blocks);
 await page.reload();await expect(plan).toBeVisible();
 await expect(page.locator('[data-simple-covered]')).toBeVisible();
 await page.locator('[data-simple-undo]').tap();
 await expect(decision).toBeVisible();
 await expect.poll(async()=>(await stored(page)).blocks).toEqual(before.blocks);
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
});

for(const locale of ['fr','en'])test(`${locale} simple: two clashing steps offer only a verified later bake, never a cover list`,async({page})=>{
 await seedParty(page,locale,'simple','18:45');
 const decision=page.locator('[data-simple-decision]');
 await expect(decision).toBeVisible();
 await expect(page.locator('[data-simple-keep]')).toHaveCount(0);
 await expect(page.locator('.bh-plan-notice')).toHaveCount(0);
 // Like Custom: the way forward is the normal next step, disabled, with the reason; never a scroll-only button.
 await expect(page.locator('#bh-plan-choice-hint:visible')).toHaveText(locale==='fr'?'Choisissez une des options ci-dessus.':'Choose one of the options above.');
 await expect(page.locator('[aria-describedby="bh-plan-choice-hint"]:visible')).toBeDisabled();
 await expect(page.getByRole('button',{name:/^(Choose a time that fits|Choisir un horaire qui convient)/})).toHaveCount(0);
 const before=await stored(page);
 await page.locator('[data-simple-accept]').tap();
 await expect(decision).toHaveCount(0);
 await expect(page.locator('#bh-plan-choice-hint:visible')).toHaveCount(0);
 await expect.poll(async()=>(await stored(page)).eatTime).toBeGreaterThan(before.eatTime);
 expect(plainBlocks((await stored(page)).blocks)).toEqual(before.blocks);
 // Suggested bakes sit on the quarter-hour grid.
 expect((await stored(page)).eatTime%(15*60000)).toBe(0);
 const moved=(await stored(page)).eatTime,field=bakeTarget(page);
 await expect(field).not.toHaveValue('2026-10-30T19:00');
 // Undo puts back the bake time the baker chose, in the field and the plan alike.
 await expect(page.locator('[data-simple-moved]')).toBeVisible();
 await page.locator('[data-simple-moved-undo]').tap();
 await expect.poll(async()=>(await stored(page)).eatTime).toBe(before.eatTime);
 await expect(field).toHaveValue('2026-10-30T19:00');
 await expect(page.locator('[data-simple-moved]')).toHaveCount(0);
 await expect(decision).toBeVisible();
 expect(moved).toBeGreaterThan(before.eatTime);
});

for(const locale of ['fr','en'])test(`${locale} simple: two clashing steps can keep the chosen bake time in one tap`,async({page})=>{
 await seedParty(page,locale,'simple','18:45');
 const decision=page.locator('[data-simple-decision]');
 await expect(decision).toBeVisible();
 const keepAll=page.locator('[data-simple-keep-all]');
 await expect(keepAll).toContainText(locale==='fr'?/^\S+ \d+ \S+ · \d+h\d+ Je garde cet horaire et j’assure les \d\sétapes/:/^\S+ \d+ \S+ · \d+:\d+[ap]m I keep this time and handle the \d\ssteps/); // round 68 (03)
 await fits(page,keepAll);
 expect((await keepAll.boundingBox()).height).toBeGreaterThanOrEqual(44);
 const before=await stored(page);
 await keepAll.tap();
 await expect(decision).toHaveCount(0);
 const after=await stored(page);
 expect(after.eatTime).toBe(before.eatTime);
 expect(plainBlocks(after.blocks).map(({coveredActions,...block})=>block)).toEqual(before.blocks);
 expect(after.blocks.some(block=>(block.coveredActions?.length??0)>0||!!block.fridgeRemoval)).toBe(true);
});

test('poolish live invalid-to-valid draft updates feedback, Cancel restores and Reset survives reload',async({page})=>{
 const {plan}=await seed(page);
 // Under these explicit assumptions the pre-block plan matures for 11 hours.
 const before=await stored(page);
 // Automatic mixing may now move with preparation. Fifteen minutes before
 // baking is outside every supported poolish maturation path.
 await enter(plan,'pref','2026-09-26T19:15');
 await expect(confirm(plan)).toBeDisabled();
 await expect(row(plan,'pref')).toHaveAttribute('data-candidate-valid','false');
 await expect(row(plan,'pref').locator('.bh-key-valid-selection')).toHaveCount(0);
 await enter(plan,'pref','2026-09-25T09:15');
 await expect(confirm(plan)).toBeEnabled();
 await expect(row(plan,'pref')).toHaveAttribute('data-candidate-valid','true');
 await expect(reset(page)).toBeVisible(); // changed drafts can return directly to recommendations
 await expect(page.getByText(/Le créneau ne permet pas de préparer/)).toHaveCount(0);
 expect((await stored(page)).prefOffsetH).toBe(before.prefOffsetH);
 await plan.getByRole('button',{name:'Annuler',exact:true}).tap();
 await expect(reset(page)).toHaveCount(0);
 await enter(plan,'pref','2026-09-25T09:15');await confirm(plan).tap();
 await expect.poll(async()=>(await stored(page)).prefOffsetH).toBe(10.75);
 await expect(reset(page)).toBeVisible();
 await page.reload();await expect(plan).toBeVisible();await expect(reset(page)).toBeVisible();
 await reset(page).tap();await expect(reset(page)).toHaveCount(0);
 expect((await stored(page)).eatTime).toBe(BAKE);
});

for(const locale of ['fr','en'])test(`${locale}: committed manual time is preserved on blocker change, reset uses current blockers`,async({page})=>{
 const {plan}=await seed(page,{locale,preferment:'none'});
 await enter(plan,'mix','2026-09-25T20:15');await expect(confirm(plan)).toBeEnabled();await confirm(plan).tap();
 const pinned=(await stored(page)).startTime;
 await (await openAvailability(page)).locator('[data-busy-chip="weekday"]:visible').first().tap();
 await expect.poll(async()=>(await stored(page)).blocks.length).toBeGreaterThan(0);
 expect((await stored(page)).startTime).toBe(pinned);
 await expect(reset(page)).toBeVisible();await page.reload();await expect(plan).toBeVisible();await expect(reset(page)).toBeVisible();
 const blocks=(await stored(page)).blocks;
 await fits(page,reset(page));await reset(page).tap();await expect(reset(page)).toHaveCount(0);
 expect((await stored(page)).blocks).toEqual(blocks);expect((await stored(page)).eatTime).toBe(BAKE);
 await expect.poll(async()=>(await stored(page)).startTime).not.toBe(pinned);
 expect((await stored(page)).timingOverrides??{}).toEqual({});
 await expect(plan.locator('.bh-key-note')).toHaveCount(0);
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
});

test('custom full blackout has no green slots; removing it preserves the preceding work preset',async({page})=>{
 const {plan}=await seed(page,{preferment:'none'});
 const availability=await openAvailability(page);
 await availability.locator('[data-busy-chip="weekday"]:visible').first().tap();
 const workBlocks=(await stored(page)).blocks;
 await availability.getByRole('button',{name:/Ajouter un moment/}).tap();
 await availability.getByPlaceholder('Nom (facultatif), ex. Week-end').fill('Absence totale');
 const dates=availability.locator('input[type="datetime-local"]');
 await dates.nth(0).fill('2026-09-25T08:45');await dates.nth(1).fill('2026-09-26T20:00');
 await availability.getByRole('button',{name:'Ajouter',exact:true}).tap();
 await expect.poll(async()=>(await stored(page)).blocks.some(b=>b.label==='Absence totale')).toBe(true);
 await expect(plan.locator('.bh-key-window[aria-busy="true"]')).toHaveCount(0,{timeout:30000});
 await expand(plan,'mix');await expect(row(plan,'mix').locator('.bh-key-window')).toHaveAttribute('data-has-windows','false');
 await enter(plan,'mix','2026-09-25T20:15');await expect(confirm(plan)).toBeDisabled();
 await plan.getByRole('button',{name:'Annuler',exact:true}).tap();
 await availability.getByRole('button',{name:'Supprimer Absence totale',exact:true}).tap();
 await expect.poll(async()=>(await stored(page)).blocks).toEqual(workBlocks);
 expect((await stored(page)).eatTime).toBe(BAKE);
 await expand(plan,'mix');await expect(row(plan,'mix').locator('.bh-key-window')).toHaveAttribute('data-has-windows','true',{timeout:30000});
});

test('biga rapid overnight toggles keep the final blockers and fixed bake authoritative',async({page})=>{
 const {plan}=await seed(page,{preferment:'biga',extra:{startTime:Date.parse('2026-09-27T17:30:00+08:00'),eatTime:Date.parse('2026-09-28T19:30:00+08:00'),prefOffsetH:24}});
 const bake=(await stored(page)).eatTime;
 const nights=(await openAvailability(page)).locator('[data-busy-chip="sleep"]:visible');
 await nights.tap();await nights.tap();await nights.tap();
 await expect.poll(async()=>(await stored(page)).blocks.some(b=>b.label.endsWith(' night'))).toBe(true);
 await expect(plan.locator('.bh-key-window[aria-busy="true"]')).toHaveCount(0,{timeout:30000});
 expect((await stored(page)).eatTime).toBe(bake);
 await nights.tap();
 await expect.poll(async()=>(await stored(page)).blocks.some(b=>b.label.endsWith(' night'))).toBe(false);
 expect((await stored(page)).eatTime).toBe(bake);
 await page.reload();await expect(plan).toBeVisible();expect((await stored(page)).blocks).toEqual([]);
});

for(const storage of ['rt','fridge'])test(`levain ${storage}: blocker changes preserve confirmed mixing and Reset after reload retains blocks`,async({page})=>{
 const bake=Date.parse('2026-09-30T18:00:00+08:00');
 const {plan}=await seed(page,{preferment:'none',extra:{startTime:bake-26*3600000,eatTime:bake,yeastType:'sourdough',planningMode:'last_fed',lastFedTime:NOW-(storage==='rt'?3*3600000:8*86400000),lastFedAge:storage==='rt'?'today':'week',starterLocation:storage,lastFeedRatio:1,nextFeedRatio:1,ratioMode:'keep',starterTimingValid:true}});
 await expand(plan,'mix');await row(plan,'mix').getByRole('button',{name:'+ 30 min',exact:true}).tap();await expect(confirm(plan)).toBeEnabled();await confirm(plan).tap();
 const pinned=(await stored(page)).startTime;
 await (await openAvailability(page)).locator('[data-busy-chip="sleep"]:visible').tap();
 await expect.poll(async()=>(await stored(page)).blocks.length).toBeGreaterThan(0);
 expect((await stored(page)).startTime).toBe(pinned);expect((await stored(page)).eatTime).toBe(bake);
 await expect(reset(page)).toBeVisible();await page.reload();await expect(plan).toBeVisible();await expect(reset(page)).toBeVisible();
 const blocks=(await stored(page)).blocks;
 await reset(page).tap();await expect(reset(page)).toHaveCount(0);
 expect((await stored(page)).blocks).toEqual(blocks);expect((await stored(page)).eatTime).toBe(bake);
});

for(const ratioMode of ['recommend','keep'])for(const scenario of [
 {style:'pain_levain',hours:46,temp:22},
 {style:'pain_levain',hours:46,temp:30},
 {style:'sourdough',hours:70,temp:22},
])test(`starter nights round trip and reload: ${scenario.style} ${scenario.hours}h ${scenario.temp}C ${ratioMode}`,async({page})=>{
 test.setTimeout(90000);
 const bake=NOW+scenario.hours*3600000;
 const {plan}=await seed(page,{extra:{styleKey:scenario.style,bakeType:scenario.style==='pain_levain'?'bread':'pizza',ovenType:scenario.style==='pain_levain'?'standard_bread':'pizza_oven',mixerType:'hand',kitchenTemp:scenario.temp,fridgeTemp:6,startTime:NOW+22*3600000,eatTime:bake,yeastType:'sourdough',prefermentType:'levain',planningMode:'last_fed',lastFedTime:NOW-60*3600000,lastFedAge:'days23',starterLocation:'rt',lastFeedRatio:1,nextFeedRatio:1,ratioMode,starterTimingValid:true}});
 const nights=(await openAvailability(page)).locator('[data-busy-chip="sleep"]:visible');
 const settle=async()=>{
  let previous='',since=Date.now();
  await expect.poll(async()=>{
   const s=await stored(page),value=JSON.stringify([s.startTime,s.starterEvents,s.nextFeedRatio,s.blocks]);
   if(value!==previous){previous=value;since=Date.now();}
   return Date.now()-since;
  },{timeout:20000,intervals:[150]}).toBeGreaterThanOrEqual(1200);
 };
 const snapshot=async()=>{const s=await stored(page);return {start:s.startTime,bake:s.eatTime,events:s.starterEvents,blocks:s.blocks,overrides:s.timingOverrides??{}};};
 await settle();
 // Establish an explicit night-constrained recommendation before testing the
 // persisted-page path; fresh-mount equality is covered by the jsdom matrix.
 if((await stored(page)).blocks.some(b=>b.label.endsWith(' night')))await nights.tap();
 await nights.tap();await settle();
 const before=await snapshot();
 await nights.tap();
 await expect.poll(async()=>(await stored(page)).blocks.some(b=>b.label.endsWith(' night'))).toBe(false);
 await nights.tap();await settle();
 expect(await snapshot()).toEqual(before);
 await expect(row(plan,'mix')).toHaveAttribute('data-at',String(before.start));
 const visibleEvents=await plan.locator('[data-key-timing^="starter:"]').evaluateAll(rows=>rows.map(el=>({id:el.getAttribute('data-key-timing'),at:Number(el.getAttribute('data-at'))})));
 for(const event of visibleEvents.filter(e=>e.at>=NOW&&!e.id.includes('last_fed')&&!e.id.includes('known_peak'))){
  expect(before.blocks.some(b=>event.at>=b.from&&event.at<b.to),event.id+' must respect nights').toBe(false);
 }
 await page.reload();await expect(plan).toBeVisible();await settle();
 expect(await snapshot()).toEqual(before);
 await expect(row(plan,'mix')).toHaveAttribute('data-at',String(before.start));
});

test('rapid time-step taps keep the last candidate authoritative for feedback and commit',async({page})=>{
 const {plan}=await seed(page,{preferment:'none'});
 await expand(plan,'mix');const mixRow=row(plan,'mix');
 const before=await stored(page);
 await expect(plan.getByRole('slider')).toHaveCount(0);
 for(const direction of ['+','+','-','+','+'])await mixRow.getByRole('button',{name:`${direction} 30 min`,exact:true}).tap();
 await expect(confirm(plan)).toBeVisible();
 const finalTime=Number(await mixRow.getAttribute('data-at'));
 expect(finalTime).toBe(before.startTime+90*60000);
 await expect(plan.locator('.bh-key-window[aria-busy="true"]')).toHaveCount(0,{timeout:30000});
 await expect(mixRow).toHaveAttribute('data-at',String(finalTime));
 const valid=await mixRow.getAttribute('data-candidate-valid');
 expect((await stored(page)).startTime).toBe(before.startTime);
 if(valid==='true'){
  await expect(confirm(plan)).toBeEnabled();await expect(mixRow.locator('.bh-key-valid-selection')).toHaveCount(1);
  await expect(plan.locator('.bh-key-note')).toHaveCount(0);await confirm(plan).tap();
  await expect.poll(async()=>(await stored(page)).startTime).toBe(finalTime);
 }else{
  await expect(confirm(plan)).toBeDisabled();await expect(mixRow.locator('.bh-key-valid-selection')).toHaveCount(0);
  await expect(plan.locator('.bh-key-note')).not.toHaveCount(0);
  await plan.getByRole('button',{name:'Annuler',exact:true}).tap();
 }
 expect((await stored(page)).eatTime).toBe(BAKE);
});

test('overlapping midnight blockers reject a free start whose mixing duration crosses a block; replace and exact end remain consistent',async({page})=>{
 const {plan}=await seed(page,{preferment:'none'});
 const availability=await openAvailability(page);
 const add=async(label,from,to)=>{
  await availability.getByRole('button',{name:/Ajouter un moment/}).tap();
  await availability.getByPlaceholder('Nom (facultatif), ex. Week-end').fill(label);
  const dates=availability.locator('input[type="datetime-local"]');
  await dates.nth(0).fill(from);await dates.nth(1).fill(to);
  await availability.getByRole('button',{name:'Ajouter',exact:true}).tap();
  await expect.poll(async()=>(await stored(page)).blocks.some(b=>b.label===label)).toBe(true);
 };
 await enter(plan,'mix','2026-09-25T23:45');await expect(confirm(plan)).toBeEnabled();await confirm(plan).tap();
 const pinned=(await stored(page)).startTime;
 // Spiral mixing is a modeled active interval: 23:45 itself is free, but
 // its first three minutes overlap the block beginning at23:46.
 await add('Passage de minuit','2026-09-25T23:46','2026-09-26T00:15');
 expect((await stored(page)).startTime).toBe(pinned);
 await expect(row(plan,'mix')).toHaveAttribute('data-candidate-valid','false');
 await add('Chevauchement','2026-09-26T00:00','2026-09-26T00:30');
 await enter(plan,'mix','2026-09-26T00:15');await expect(confirm(plan)).toBeDisabled();
 await enter(plan,'mix','2026-09-26T00:30');await expect(confirm(plan)).toBeEnabled();
 await plan.getByRole('button',{name:'Annuler',exact:true}).tap();
 // The current UI edits custom blocks by removing/replacing, with no inline edit.
 await availability.getByRole('button',{name:'Supprimer Chevauchement',exact:true}).tap();
 await add('Chevauchement modifié','2026-09-26T00:00','2026-09-26T00:45');
 await enter(plan,'mix','2026-09-26T00:30');await expect(confirm(plan)).toBeDisabled();
 await enter(plan,'mix','2026-09-26T00:45');await expect(confirm(plan)).toBeEnabled();await confirm(plan).tap();
 expect((await stored(page)).blocks.map(b=>b.label)).toEqual(['Passage de minuit','Chevauchement modifié']);
 expect((await stored(page)).eatTime).toBe(BAKE);
});

test('previous/continue and browser back/forward reopen scheduling with confirmed overrides intact',async({page})=>{
 const {plan}=await seed(page,{preferment:'none'});
 await enter(plan,'mix','2026-09-25T20:15');await expect(confirm(plan)).toBeEnabled();await confirm(plan).tap();
 const before=await stored(page);
 await page.locator('#step-9 .bh-step-actions').getByRole('button',{name:'Étape précédente',exact:true}).tap();
 await expect(page.locator('#step-10')).toBeVisible();
 await page.locator('#step-10 .bh-step-actions').getByRole('button',{name:'Heure de cuisson →',exact:true}).tap();
 await expect(plan).toBeVisible();await expect(reset(page)).toBeVisible();
 await page.goBack();await expect(page.locator('#step-10')).toBeVisible();
 await page.goForward();await expect(plan).toBeVisible();await expect(reset(page)).toBeVisible();
 const after=await stored(page);
 expect(after.startTime).toBe(before.startTime);expect(after.eatTime).toBe(before.eatTime);
 expect(after.timingOverrides).toEqual(before.timingOverrides);expect(after.blocks).toEqual(before.blocks);
 await expand(plan,'mix');await expect(row(plan,'mix')).toHaveAttribute('data-at',String(before.startTime));
});

test('compact Organisation progress and one-tap timing editor stay usable on narrow screens',async({page},info)=>{
 const {plan}=await seed(page,{mode:'simple',preferment:'none'});
 // One bar, one target: it names the step and opens "Your bake" (16 Nov 2026).
 const navigator=page.locator('.bh-bake-navigator-trigger');
 await expect(navigator).toContainText('Mes choix'); // round 76
 await expect(navigator).toContainText('Heure de cuisson');
 const bar=navigator.locator('.bh-bake-navigator-trigger');
 const navBox=await navigator.boundingBox(),r=await bar.boundingBox();
 expect(navBox.height).toBeLessThanOrEqual(96);
 expect(r.height).toBeGreaterThanOrEqual(44);expect(r.x+r.width).toBeLessThanOrEqual(page.viewportSize().width);
 await bar.tap();await expect(page.getByRole('dialog',{name:'Votre fournée',exact:true})).toBeVisible();
 await page.keyboard.press('Escape');await expect(page.getByRole('dialog',{name:'Votre fournée',exact:true})).toBeHidden();
 const mix=row(plan,'mix');await expect(mix.getByRole('slider')).toHaveCount(0);
 await expect(mix.locator('.bh-key-window')).toHaveCount(0);
 await expect(confirm(plan)).toHaveCount(0);
 const before=await stored(page);
 await expand(plan,'mix');const exact=mix.locator('.bh-key-exact');
 await expect(plan.getByRole('slider')).toHaveCount(0);
 await expect(confirm(plan)).toHaveCount(0);
 await expect(mix.locator('.bh-key-window')).toBeVisible();
 await expect(mix.locator('.bh-window-day').first()).toBeVisible({timeout:30000});
 await expect(mix.locator('.bh-window-rail')).toHaveCount(0);
 await expect(mix.locator('.bh-window-options button').first()).toBeVisible();
 await fits(page,mix.locator('.bh-key-modify'));await fits(page,exact);
 await fits(page,mix.getByRole('button',{name:'+ 30 min',exact:true}));
 await info.attach('compact-inline-editor',{body:await page.screenshot(),contentType:'image/png'});
 await mix.locator('.bh-key-modify').tap();await expect(exact).toHaveCount(0);
 expect((await stored(page)).startTime).toBe(before.startTime);expect((await stored(page)).eatTime).toBe(before.eatTime);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
});

for(const locale of ['fr','en'])test(`${locale}: explicit oven target and suggested times survive availability, back and reload`,async({page})=>{
 const {plan}=await seed(page,{locale,preferment:'none'});
 const target=bakeTarget(page);
 await expect(target).toHaveValue('2026-09-26T19:30');
 const suggestions=page.locator('details').filter({has:page.locator('summary').filter({hasText:locale==='fr'?'Autres horaires proposés':'Other suggested times'})});
 await expect(suggestions).toHaveCount(0);
 await target.fill('2026-09-26T18:30');await target.blur();
 await expect.poll(async()=>(await stored(page)).eatTime).not.toBe(BAKE);
 const selected=await stored(page),selectedTarget=await target.inputValue();
 await (await openAvailability(page)).locator('[data-busy-chip="weekday"]:visible').first().tap();
 await expect.poll(async()=>(await stored(page)).blocks.length).toBeGreaterThan(0);
 expect((await stored(page)).eatTime).toBe(selected.eatTime);await expect(target).toHaveValue(selectedTarget);
 await page.locator('#step-9 .bh-step-actions').getByRole('button',{name:locale==='fr'?'Étape précédente':'Previous step',exact:true}).tap();
 await expect(page.locator('#step-10')).toBeVisible();
 // React commits the visible step before its history effect runs.
 await expect.poll(()=>page.evaluate(()=>history.state?.bakerNavigation?.customStep)).toBe(10);
 await page.goBack();await expect(plan).toBeVisible();
 await expect(target).toHaveValue(selectedTarget);
 await page.reload();await expect(plan).toBeVisible();await expect(target).toHaveValue(selectedTarget);
 expect((await stored(page)).eatTime).toBe(selected.eatTime);
});


test('preferment follows mixing unless explicitly locked; reset stays above the editors',async({page})=>{
 const {plan}=await seed(page);
 await enter(plan,'pref','2026-09-25T09:15');
 await confirm(plan).tap();
 await expand(plan,'mix');
 const pref=row(plan,'pref'),mix=row(plan,'mix');
 const mixInput=mix.locator('input[type="datetime-local"]');
 const prefBefore=await pref.getAttribute('data-at');
 await mixInput.fill('2026-09-26T07:15');
 await expect(pref).not.toHaveAttribute('data-at',prefBefore);
 await expect(confirm(plan)).toBeEnabled();
 await mix.locator('.bh-key-lock input[type="checkbox"]').check();
 const locked=await pref.getAttribute('data-at');
 await mixInput.fill('2026-09-26T07:30');
 await expect(pref).toHaveAttribute('data-at',locked);
 await expect(pref).toContainText('Heure conservée');
 await confirm(plan).tap();
 await expect.poll(async()=>(await stored(page)).timingOverrides.prefLocked).toBe(true);
 await page.reload();await expect(plan).toBeVisible();
 await expect(pref).toContainText('Heure conservée');
 await expand(plan,'mix');
 await expect(mix.locator('.bh-key-lock input[type="checkbox"]')).toBeChecked();
 await mix.locator('.bh-key-lock input[type="checkbox"]').uncheck();
 await mixInput.fill('2026-09-26T07:45');
 await expect(pref).not.toHaveAttribute('data-at',locked);
 const resetButton=reset(page);
 expect(await resetButton.evaluate(el=>!!(el.compareDocumentPosition(document.querySelector('[data-key-timing="pref"]'))&Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
 await resetButton.tap();
 await expect(reset(page)).toHaveCount(0);
 await expand(plan,'mix');await expect(mix.locator('.bh-key-lock input[type="checkbox"]')).not.toBeChecked();
 expect((await stored(page)).eatTime).toBe(BAKE);
});


test('one selected editor keeps linked times visible and Cancel restores both',async({page},info)=>{
 const {plan}=await seed(page);
 const before=await stored(page);
 await expand(plan,'mix');
 await expect(plan.getByRole('slider')).toHaveCount(0);
 await expect(plan.locator('.bh-key-exact')).toHaveCount(1);
 await expect(row(plan,'pref').locator('.bh-key-time')).toBeVisible();
 await expect(row(plan,'mix').locator('.bh-key-exact')).toBeVisible();
 await expect(row(plan,'pref').locator('.bh-key-window')).toHaveCount(0);
 await expect(confirm(plan)).toHaveCount(0);
 const prefBefore=await row(plan,'pref').getAttribute('data-at');
 await enter(plan,'mix','2026-09-25T22:00');
 await expect(row(plan,'pref')).toHaveAttribute('data-at',prefBefore);
 await expect(plan.locator('.bh-linked-feedback')).toContainText('Poolish inchangé');
 // Use a future morning: an evening edit can legitimately keep preferment
 // at the earliest future slot instead of moving it before the fixed clock.
 await enter(plan,'mix','2026-09-26T07:15');
 await expect(row(plan,'pref')).not.toHaveAttribute('data-at',prefBefore);
 await expect(plan.locator('.bh-linked-feedback')).toContainText('Poolish déplacé');
 await expect(confirm(plan)).toBeEnabled();
 await expect(plan.locator('.bh-key-window[aria-busy="true"]')).toHaveCount(0);
 // Selecting another row moves the sole editor without discarding the draft.
 const changedMix=await row(plan,'mix').getAttribute('data-at');
 await expand(plan,'pref');
 await expect(plan.locator('.bh-key-exact')).toHaveCount(1);
 await expect(row(plan,'mix').locator('.bh-key-exact')).toHaveCount(0);
 await expect(row(plan,'mix').locator('.bh-key-window')).toHaveCount(0);
 await expect(row(plan,'mix')).toHaveAttribute('data-at',changedMix);
 await info.attach('linked-compact-editor',{body:await plan.screenshot(),contentType:'image/png'});
 await plan.getByRole('button',{name:'Annuler',exact:true}).tap();
 await expect(plan.locator('.bh-key-exact')).toHaveCount(0);
 await expect(confirm(plan)).toHaveCount(0);
 expect((await stored(page)).startTime).toBe(before.startTime);
 expect((await stored(page)).prefOffsetH).toBe(before.prefOffsetH);
});

test('flexible balling keeps the selected bake while respecting unavailable nights',async({page})=>{
 const bake=Date.parse('2026-09-27T11:30:00+08:00');
 const {plan}=await seed(page,{extra:{fridgeTemp:6,startTime:Date.parse('2026-09-26T23:30:00+08:00'),eatTime:bake}});
 await page.clock.setFixedTime(Date.parse('2026-09-26T12:00:00+08:00'));
 await (await openAvailability(page)).locator('[data-busy-chip="sleep"]:visible').tap();
 await expect(row(plan,'mix')).toHaveAttribute('data-candidate-valid','true');
 await expect(row(plan,'pref')).toHaveAttribute('data-candidate-valid','true');
 const state=await stored(page);
 expect(state.eatTime).toBe(bake);
 expect(state.blocks.length).toBeGreaterThan(0);
 expect(state.blocks.some(b=>state.startTime>=b.from&&state.startTime<b.to)).toBe(false);
 expect(state.blocks.some(b=>state.startTime-state.prefOffsetH*3600000>=b.from&&state.startTime-state.prefOffsetH*3600000<b.to)).toBe(false);
 await expect(plan.locator('.bh-plan-notice')).toHaveCount(0);
});

for(const mode of ['simple','custom'])test(mode+': blocked Friday finishing offers a verified later bake without dropping availability',async({page})=>{
 const bake=Date.parse('2026-10-30T18:00:00+08:00');
 const {plan}=await seed(page,{mode,preferment:'none',extra:{kitchenTemp:24,fridgeTemp:5,mixerType:'hand',startTime:Date.parse('2026-10-29T18:00:00+08:00'),eatTime:bake}});
 await page.clock.setFixedTime(Date.parse('2026-10-25T12:00:00+08:00'));
 await (await openAvailability(page)).locator('[data-busy-chip="weekday"]:visible').first().tap();
 await (await openAvailability(page)).locator('[data-busy-chip="sleep"]:visible').tap();
 await expect(row(plan,'mix')).toHaveAttribute('data-candidate-valid','false');
 // Simple offers one verified time in its decision card; Custom keeps the list.
 const alternatives=mode==='simple'?page.locator('[data-simple-accept]'):page.locator('.bh-target-presets .bh-target-choices');
 await expect(alternatives).toBeVisible();
 if(mode==='simple')await alternatives.tap();else await alternatives.getByRole('button').first().tap();
 await expect(row(plan,'mix')).toHaveAttribute('data-candidate-valid','true');
 const state=await stored(page);
 expect(state.eatTime).toBeGreaterThan(bake);
 expect(state.eatTime).toBeLessThanOrEqual(bake+6*3600000);
 expect(state.blocks.some(b=>b.label.startsWith('Work · '))).toBe(true);
 expect(state.blocks.some(b=>b.label.endsWith(' night'))).toBe(true);
 expect(state.blocks.some(b=>state.startTime>=b.from&&state.startTime<b.to)).toBe(false);
});


// Custom shows Simple's decision card for busy-time clashes and, since 18 Nov 2026, nothing else to
// choose: no per-step list, no "Change my busy times" beside a Keep; the forward button waits.
async function customClash(page,locale){
 const {plan}=await seedParty(page,locale,'custom','18:45');
 const fr=locale==='fr';
 const decision=page.locator('#step-9 [data-simple-decision]');
 await expect(decision).toBeVisible();
 await expect(decision.locator('[data-decision-availability]')).toHaveCount(0);
 await expect(plan.locator('[data-availability-conflicts]')).toHaveCount(0);
 // The last action of the step is its way forward.
 const forward=page.locator('#step-9 .bh-step-actions button').last();
 await expect(forward).toBeDisabled();
 await expect(page.locator('#bh-plan-choice-hint')).toHaveText(fr?'Choisissez une des options ci-dessus.':'Choose one of the options above.');
 await expect(page.getByRole('button',{name:/^(Review affected times|Voir les horaires à ajuster)/})).toHaveCount(0);
 return {plan,decision,forward,fr};
}
for(const locale of ['fr','en'])test(`${locale} custom: the clash card keeps the bake time in one tap, then the recipe can be created`,async({page},info)=>{
 const {plan,decision,forward,fr}=await customClash(page,locale);
 const keepAll=decision.locator('[data-simple-keep-all]');
 await expect(keepAll).toContainText(fr?/^\S+ \d+ \S+ · \d+h\d+ Je garde cet horaire et j’assure les \d\sétapes/:/^\S+ \d+ \S+ · \d+:\d+[ap]m I keep this time and handle the \d\ssteps/); // round 68 (03)
 await fits(page,keepAll);
 await info.attach('custom-clash-card',{body:await page.screenshot(),contentType:'image/png'});
 const before=await stored(page);
 await keepAll.tap();
 await expect(decision).toHaveCount(0);
 await expect(row(plan,'mix')).toHaveAttribute('data-candidate-valid','true');
 const after=await stored(page);
 expect(after.eatTime).toBe(before.eatTime);
 expect(after.blocks.some(block=>(block.coveredActions?.length??0)>0||!!block.fridgeRemoval)).toBe(true);
 // The next step opens; the plan stays valid there and the recipe can be created.
 await expect(forward).toBeEnabled();
 await expect(forward).toHaveText(fr?'Peaufiner →':'Fine-tune →');
 await forward.tap();
 await expect(page.locator('#step-10:visible')).toBeVisible();
 await page.locator('#step-10:visible .bh-step-actions button').last().tap();
 const create=page.locator('#step-9 .bh-step-actions').getByRole('button',{name:fr?'Créer ma recette':'Create my recipe',exact:true});
 await expect(create).toBeEnabled();
 await create.tap();
 await expect.poll(async()=>(await stored(page)).recipeGenerated).toBe(true);
 expect((await stored(page)).eatTime).toBe(before.eatTime);
});
for(const locale of ['fr','en'])test(`${locale} custom: the clash card moves the bake to a verified time`,async({page})=>{
 const {plan,decision,forward}=await customClash(page,locale);
 const before=await stored(page);
 await decision.locator('[data-simple-accept]').tap();
 await expect(decision).toHaveCount(0);
 await expect(row(plan,'mix')).toHaveAttribute('data-candidate-valid','true');
 await expect.poll(async()=>(await stored(page)).eatTime).toBeGreaterThan(before.eatTime);
 expect(plainBlocks((await stored(page)).blocks)).toEqual(before.blocks);
 await expect(page.locator('#step-9 [data-simple-moved]')).toBeVisible();
 await expect(forward).toBeEnabled();
});
// After a recipe exists the card offers no other bake time (the plan keeps the
// baker's bake); resolving returns to the recipe, and "Plan updated" says what moved.
for(const locale of ['fr','en'])for(const way of ['keep','availability'])test(`${locale} custom: resolving a clash on an existing recipe (${way}) returns to an updated recipe`,async({page})=>{
 const fr=locale==='fr';
 await seed(page,{locale,mode:'custom',preferment:'none',now:PARTY_NOW,extra:{styleKey:PARTY_STYLE,savedAt:PARTY_NOW,kitchenTemp:24,fridgeTemp:5,mixerType:'hand',startTime:PARTY_MIX,eatTime:PARTY_BAKE,blocks:[partyBlock('18:45')],recipeGenerated:true,acceptedStartTime:PARTY_MIX,acceptedPreparationAt:PARTY_MIX,acceptedEatTime:PARTY_BAKE}});
 const decision=page.locator('#step-9 [data-simple-decision]');
 await expect(decision).toBeVisible();
 if(way==='keep')await decision.locator('[data-simple-keep-all]').tap();
 else{
  // The busy times above the card are the way to change them (the card's one action is Keep).
  const group=page.getByRole('group',{name:fr?'Quand ne pouvez-vous pas vous occuper de la pâte ?':'When can’t you touch the dough?'});
  // Round 42 (3): one row of chips, nothing to unfold.
  await group.getByRole('button',{name:fr?/^Supprimer/:/^Remove/}).first().tap();
  await expect.poll(async()=>(await stored(page)).blocks.length).toBe(0);
 }
 await expect(decision).toHaveCount(0);
 const forward=page.locator('#step-9 .bh-step-actions button').last();
 await expect(forward).toBeEnabled();
 await forward.tap();
 await expect.poll(async()=>{const s=await stored(page);return s.recipeGenerated&&!s.protocolStale&&s.acceptedStartTime===s.startTime;},{timeout:20000}).toBe(true);
 const after=await stored(page);
 expect(after.eatTime).toBe(PARTY_BAKE);
 const moved=page.locator('[data-plan-moved]');
 if(after.startTime!==PARTY_MIX){
  await expect(moved).toBeVisible();
  await expect(moved).toContainText(fr?/Pétrir la pâte \S/:/Start Dough \S/);
 }else await expect(moved).toHaveCount(0);
});
