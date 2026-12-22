// Round 61h: storage cleared → the one-time pointers seeded as seen again (bh_pointers_v1), as the config does.
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {HOME_RESUME,resumeToRecipe}=require('./home-entry.cjs'); // round 94: the brown card opens Preparation; these read the Recipe (main's "View ingredients →")

// 20 Nov 2026 round 7 (D4, Thomas, Lyon, 20 °C): baguettes kneaded Friday 21:00, asleep 23:30–7:00, baked
// Saturday noon. A shaped baguette proofs at most the equivalent of 1.5 h at 24 °C (2 h to the bake at
// 20 °C; tests/baguette-final-proof.test.cjs, docs/YEAST-MODEL.md §13). With this oven's 30 min preheat: out of
// the fridge at 9h30 (main 9h15), shaped after a 1 h rest, apprêt 1 h 30 (main 1 h 45), the recipe's instant yeast 1,8 g (main 1,7 g).
const Z=s=>Date.parse(s+'Z');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
test.use({actionTimeout:20000,timezoneId:'Europe/Paris',locale:'fr-FR'});
async function install(page,storage,at){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([storage])=>{if(sessionStorage.getItem('r7-seeded'))return;sessionStorage.setItem('r7-seeded','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');for(const k in storage)localStorage.setItem(k,storage[k]);},[storage]);
}
// Round 60 (b): a plan row ends with the "›" that opens its step in Preparation.
const session={version:1,tab:'simple',bakeType:'bread',bakeName:'',styleKey:'baguette',numItems:4,itemWeight:320,ovenType:'home_oven_standard',
 mixerType:'hand',yeastType:'instant',humidity:'normal',fridgeTemp:6,kitchenTemp:20,flourBlend:{flour1:'bread',flour2:null,ratio1:100},flourChosen:true,
 prefermentType:'none',prefOffsetH:0,prefGoesInFridge:false,flourInFridge:false,recipeGenerated:true,modeChosen:true,qtyChosen:true,
 customKitchenConfirmed:true,activeStep:99,advancedStep:99,highestStep:99,advancedHighestStep:99,setupOverview:false,activeTab:'plan',
 confirmedSettings:['oven=home_oven_standard','yeast=instant','climate=20'],
 startTime:Z('2026-11-27T20:00'),eatTime:Z('2026-11-28T11:00'),savedAt:Z('2026-11-26T18:00'),
 blocks:[{label:'Fri night',from:Z('2026-11-27T22:30'),to:Z('2026-11-28T06:00')}]};

test('Thomas, baguettes at 20 °C: out of the fridge at 9h30, a short apprêt, the yeast re-solved',async({page})=>{
 await install(page,{bh_session_v1:JSON.stringify(session)},'2026-11-26T19:30:00Z');
 await page.goto('/fr');
 await resumeToRecipe(page);
 await page.screenshot({path:process.env.SHOT??'test-results/baguette-final-proof.png',fullPage:true});
 // Round 64: Key times. The take-out is a key time; the fridge and the preheat are in the workload lines.
 const plan=page.locator('[data-recipe-plan-steps]:visible').first();
 await expect(plan).toBeVisible();
 await expect(plan.locator('li[data-key-time]').filter({hasText:'Sortir la pâte du réfrigérateur · Diviser et façonner'})).toContainText('9h30');
 const work=(await plan.locator('[data-key-workload] > .bh-visually-hidden').allTextContents()).join(' | ');
 // Round 65 (review 05): the dough into the fridge before the night (23h15) is its own key time.
 await expect(plan.locator('li[data-key-time]').filter({hasText:'23h15'})).toContainText(/réfrigérateur/);
 // Round 65 (owner): the preheat is its own row.
 await expect(plan.locator('li[data-key-time]').filter({hasText:'11h30'})).toContainText(/Préchauff/);
 // The yeast is re-solved for the shorter warm tail: 1,7 g → 1,8 g instant (5,2 → 5,3 g fresh) on main → here.
 // Round 7 Fine-tune: the 1.5 % bowl-loss margin adds dough, so 5,3 → 5,4 g fresh.
 // Round 8 (flour): the yeast is no longer divided again by the bread flour's tolerance (0.9) at a fixed plan: 5,4 → 4,8 g fresh.
 // Round 42 (5): the fresh-yeast amount sits behind the yeast row's "?".
 // Round 71: the other yeasts' amounts are in the yeast sheet, opened from the yeast's name.
 await page.locator('[data-yeast-type-open]:visible').first().tap();
 await expect(page.locator('[data-yeast-sheet] [data-yeast-option="fresh"]')).toContainText('4,8 g');
});
