// Round 61h: storage cleared → the one-time pointers seeded as seen again (bh_pointers_v1), as the config does.
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

// 20 Nov 2026 retention round 6 (engine track), owner-approved batch.
// B2 (Priya): Customize after a Simple sourdough recipe clears the feed Simple implied; Update recipe asks
// the Starter question and shows no clash computed without it. B4 (Thomas): a pizza kneaded after work
// gets "out of the fridge when you're home, bake after the shortest warm-up" in the Before-your-recipe sheet.
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
test.use({actionTimeout:20000});
async function install(page,storage,at){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([storage])=>{if(sessionStorage.getItem('r6-seeded'))return;sessionStorage.setItem('r6-seeded','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');for(const k in storage)localStorage.setItem(k,storage[k]);},[storage]);
}
async function walkTo(page,title,fill){
 for(let i=0;i<8;i++){
  const h=(await page.locator('h1').first().innerText()).trim();
  if(title.test(h))return;
  await fill?.(h);
  await page.locator('[data-bh-forward]:visible').first().tap();await page.waitForTimeout(300);
 }
}

test.describe('Priya: Customize after a Simple levain recipe',()=>{
 test.use({timezoneId:'Europe/London',locale:'en-GB'});
 test('Update recipe asks the Starter question, with no clash from a plan without it',async({page})=>{
  const busy={version:1,blockers:{sleep:{enabled:true,from:'23:00',to:'07:00'},work:{enabled:true,from:'09:00',to:'17:30'}}};
  await install(page,{bh_profile_v1:JSON.stringify(busy)},'2026-11-30T19:30:00Z');
  await page.goto('/');
  await page.getByRole('button',{name:/^Bread & meals/}).tap();
  await page.getByRole('button',{name:/^(?:Pain au levain|Sourdough loaf)/}).first().tap();
  await walkTo(page,/baking plan/i,async h=>{
   if(/warm/i.test(h)){const t=page.getByLabel('Temperature where the dough rests');await t.fill('19');await t.blur();}
   if(/starter/i.test(h))await page.getByRole('button',{name:'In the fridge'}).tap();
  });
  const bakeDate=page.getByLabel('Bake date and time');
  await bakeDate.fill('2026-12-06T11:00');await bakeDate.blur();
  await page.getByRole('button',{name:/^Generate my recipe/}).tap();
  await expect.poll(async()=>(await stored(page))?.recipeGenerated??false,{timeout:30000}).toBe(true);
  await page.getByRole('button',{name:/^Edit choices$/}).last().tap(); // round 76
  await page.getByRole('button',{name:/^Customize( · | my bake)/}).tap(); /* round 93: the bake time's Customize is a row, "Customize my bake" / « Personnaliser ma recette » */
  // Round 60 (c): Customize opens the walk on Equipment; My choices is its way back.
  // Round 88: the walk has no "to check" line any more; its first page is Equipment.
  await expect(page.getByRole('heading',{level:1,name:'Your equipment',exact:true})).toBeVisible();
  await page.locator('.bh-step-actions:visible').getByRole('button',{name:'Previous step',exact:true}).tap();
  // Priya's path: the bake time first (the plan now hangs off a provisional mix), then Update recipe.
  await page.getByRole('button',{name:'Edit: Bake time'}).tap();
  await expect(page.getByText('Tell us when your starter was last fed.')).toBeVisible();
  await expect(page.locator('[data-simple-decision]')).toHaveCount(0);
  await page.getByRole('button',{name:/Back to my choices/}).tap();
  // Round 34 (owner): Customize after a Simple recipe shows Equipment and Flour preselected, still to check; passing
  // them leads on to the Starter question (round 60 (c): My choices' "Equipment →" is gone; its row opens the step).
  await page.getByRole('button',{name:'Edit: Your equipment',exact:true}).tap();
  const starterHeading=page.getByRole('heading',{name:'Your starter'});
  for(let i=0;i<8&&!(await starterHeading.isVisible());i++){
   const next=page.locator('.bh-step-actions:visible [data-bh-forward]:visible, .bh-step-actions:visible button:has-text("Update recipe"), .bh-step-actions:visible button:has-text("Flour →")').first();
   await next.tap();await page.waitForTimeout(200);
  }
  await expect(starterHeading).toBeVisible();
  await expect(page.locator('[data-simple-decision]')).toHaveCount(0);
  expect((await stored(page)).lastFedTime??null).toBeNull();
  // Answered, the recipe is made from a complete plan, with its starter feeds.
  await page.getByRole('button',{name:'4–5 days ago'}).tap();
  await page.getByRole('button',{name:'Active & healthy'}).tap();
  await page.getByRole('button',{name:'Update recipe'}).last().tap();
  await expect.poll(async()=>(await stored(page))?.starterEvents?.some(e=>e.kind==='pre_mix')??false,{timeout:30000}).toBe(true);
  await expect(page.locator('[data-simple-decision]')).toHaveCount(0);
  await expect(page.getByRole('heading',{name:/^(?:Pain au levain|Sourdough loaf)/})).toBeVisible();
 });
});

test.describe('Thomas: pizza kneaded after work',()=>{
 test.use({timezoneId:'Europe/Paris',locale:'fr-FR'});
 test('one fridge trip: the dough stays whole until after work, shaped at 19h00, bake 21h00',async({page})=>{
  const busy={version:1,blockers:{sleep:{enabled:true,from:'23:00',to:'07:00'},work:{enabled:true,from:'09:00',to:'19:00'}}};
  // Round 34: Simple uses no oven from last time; Thomas's steel is his profile's, as it is the scenario.
  await install(page,{bh_profile_v1:JSON.stringify({...busy,ovenTypePizza:'home_oven_steel'}),bh_last_equipment_v1:JSON.stringify({ovenPizza:'home_oven_steel',mixer:'hand',kitchenTemp:20,fridgeTemp:6,yeast:'fresh'})},'2026-12-03T19:00:00Z');
  await page.goto('/fr');
  await page.getByRole('button',{name:/^Pizza/}).first().tap();
  // Round 59: a Neapolitan's balls now come out at 19h00 after work with nothing to choose (their time out of the
  // fridge); the clash this story exercises is read on a New York pizza, as round 59's unit test (B4) does.
  // Round 106: New York balls have their time out too; the story is read on a thin Roman pizza (generic bounds).
  await page.getByRole('button',{name:/^Romaine fine/}).first().tap();
  await walkTo(page,/plan/i);
  const bakeDate=page.getByLabel('Date et heure de cuisson',{exact:true});
  await bakeDate.fill('2026-12-04T20:30');await bakeDate.blur();
  await page.getByRole('button',{name:/^Générer ma recette/}).tap();
  const sheet=page.getByRole('dialog',{name:'Avant votre recette'});
  // Round 8 (owner: one fridge trip in Simple, every kitchen): shaping after the 21h00 knead's rise would be a
  // new step at night, so the dough stays in the fridge in one piece until after work and is shaped then (was:
  // shaped at 7h00, the balls out at 17h45). The clash is that take-out, in the generic sentence (it is not the
  // shaped balls' final exit), at 18h30 (the latest before the 60 min preheat and a 1 h rest).
  await expect(sheet).toContainText(/Sortir la pâte du réfrigérateur tombe à 18h30, pendant vos journées en semaine \(9h–19h\)\./ /* round 31, A2 */);
  const options=sheet.locator('.bh-plan-option');
  // The shortest warm-up is for shaped balls (none in this plan); the later bake is the one that takes the dough
  // out at 19h00, when he is free: 2 h before the bake (1 h rest after shaping, then the proof while the oven heats).
  await expect(options).toHaveCount(2);
  await expect(options.nth(0)).toContainText(/^\S+ \d+ \S+ · 21h00/); // round 68 (03): the day and time lead; round 69 (03): the full date, as Keep
  await expect(options.nth(0)).toContainText('Sortie du frigo à 19h00');
  await expect(options.nth(0)).toContainText('2 h pour se réchauffer');
  await expect(options.nth(1)).toContainText(/20h30/); // round 68 (03): Keep leads with its time
  await options.nth(0).tap();
  await expect.poll(async()=>(await stored(page))?.recipeGenerated??false,{timeout:20000}).toBe(true);
  const s=await stored(page);
  expect(s.eatTime).toBe(Date.parse('2026-12-04T20:00:00Z'));
  // Round 64: Key times — the take-out is a key time; the preheat is in its workload line.
  const plan=page.locator('[data-recipe-plan-steps]:visible').first();
  await expect(plan).toBeVisible();
  await expect(plan.locator('li[data-key-time]').filter({hasText:'Sortir la pâte du réfrigérateur · Diviser et façonner'})).toContainText('19h00');
  // Round 65 (owner): the preheat is its own row.
  await expect(plan.locator('li[data-key-time]').filter({hasText:'20h00'}).first()).toContainText(/Préchauff/);
 });
});
