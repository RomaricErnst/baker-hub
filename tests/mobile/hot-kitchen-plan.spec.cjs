// Round 61h: storage cleared → the one-time pointers seeded as seen again (bh_pointers_v1), as the config does.
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {resumeToRecipe}=require('./home-entry.cjs'); // round 94: the brown card opens Preparation; these read the Recipe (main's "View ingredients →")

// Round 8 (21 Nov 2026, owner: "simplify for hot kitchen on short plan, especially for the Simple protocol";
// tests/hot-kitchen-plan.test.cjs). Wei Ling (Singapore, 31 °C, 4 Neapolitan pizzas, same day: Start Dough
// 10:30am, bake 7:00pm) and Maya (30 °C, Start Dough Fri 6:00pm, bake Sat 7:30pm, weekdays 9–18 and nights
// 23–7 busy) had the dough in and out of the fridge twice (Wei Ling 11:45, 1:45, 2:00, 4:45; Maya into the
// fridge 7:15pm, out to shape 9:15pm, back in). Now the balls are shaped after the warm rise and go into the
// fridge once: Wei Ling 11:45 shape, 12:00 in, 4:45 out; Maya 7:15pm shape, 7:30pm in, Sat 5:15pm out.
const Z=s=>Date.parse(s+'Z');
const SHOTS=process.env.SHOTS;
test.use({actionTimeout:20000,timezoneId:'Asia/Singapore'});
test.slow();
/** Round 64: the Recipe's Key times (rows) and their workload lines (the full wording, read by screen readers). */
async function keyTimes(page){
 const plan=page.locator('[data-recipe-plan-steps]:visible').first();
 await expect(plan).toBeVisible();
 const rows=(await plan.locator('li[data-key-time]').allInnerTexts()).map(t=>t.replace(/\s+/g,' ').trim());
 // Round 65 (owner): every hands-on step is a row of its own (no workload line).
 return {rows,work:[]};
}
async function install(page,storage,at){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([storage])=>{if(sessionStorage.getItem('r8h-seeded'))return;sessionStorage.setItem('r8h-seeded','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');for(const k in storage)localStorage.setItem(k,storage[k]);},[storage]);
}
const base={version:1,tab:'simple',bakeType:'pizza',bakeName:'',styleKey:'neapolitan',numItems:4,itemWeight:260,pizzaDiameter:30,
 ovenType:'home_oven_standard',mixerType:'hand',yeastType:'instant',humidity:'humid',fridgeTemp:6,flourBlend:{flour1:'pizza00',flour2:null,ratio1:100},
 prefermentType:'none',prefermentFlourPct:20,prefOffsetH:0,prefGoesInFridge:false,flourInFridge:false,recipeGenerated:true,modeChosen:true,
 qtyChosen:true,flourChosen:true,prefermentChosen:true,customKitchenConfirmed:true,activeStep:99,advancedStep:99,highestStep:99,
 advancedHighestStep:99,setupOverview:false,activeTab:'plan'};
// Singapore is UTC+8.
const bakers={
 weiling:{now:'2026-11-27T02:00',session:{...base,kitchenTemp:31,startTime:Z('2026-11-28T02:30'),eatTime:Z('2026-11-28T11:00'),savedAt:Z('2026-11-27T01:55'),blocks:[]},
  // Round 59: the balls' time out of the fridge at 31 °C (Neapolitan, ballTimeOut) brings the take-out to 5:15pm.
  en:{shape:'11:45am',inFridge:'12:00pm',out:'5:15pm'},fr:{shape:'11h45',inFridge:'12h00',out:'17h15'}},
 maya:{now:'2026-11-26T04:00',session:{...base,kitchenTemp:30,startTime:Z('2026-11-27T10:00'),eatTime:Z('2026-11-28T11:30'),savedAt:Z('2026-11-26T03:55'),
  blocks:[{label:'Work · Weekdays',from:Z('2026-11-27T01:00'),to:Z('2026-11-27T10:00')},{label:'Sleep night',from:Z('2026-11-27T15:00'),to:Z('2026-11-27T23:00')}]},
  // Round 59: the balls' time out of the fridge at 30 °C brings the take-out to 5:45pm.
  en:{shape:'7:15pm',inFridge:'7:30pm',out:'5:45pm'},fr:{shape:'19h15',inFridge:'19h30',out:'17h45'}},
};
const words={
 en:{fridgeAt:/(?<!starter in the )fridge at [^·|]+/g,shapeWord:/shape/,resume:/^(Resume|View ingredients)/,into:/into the fridge/i,out:/out of the fridge/i,shape:/Divide and shape/,ice:/\d\s*g ice/,intoRow:/into the fridge/i},
 // Round 60 (b): a row ends with the "›" that opens its step in Preparation.
 fr:{fridgeAt:/(?<!levain )au frigo à [^·|]+/g,shapeWord:/façonnage/,resume:/^(Reprendre|Voir les ingrédients)/,into:/(au réfrigérateur|au frigo)\s*›?$/i,out:/Sortir|Sortie du frigo/i,intoRow:/au réfrigérateur|au frigo/i,shape:/Diviser et (façonner|bouler)/,ice:/\d\s*g de glace/},
};
for(const lang of ['en','fr'])for(const [name,b] of Object.entries(bakers)){
 test(`${lang}: ${name}'s hot-kitchen plan moves the dough into the fridge once`,async({page},info)=>{
  const w=words[lang],times=b[lang];
  await install(page,{bh_session_v1:JSON.stringify(b.session)},Z(b.now));
  await page.goto(lang==='fr'?'/fr':'/');
  await resumeToRecipe(page);
  // Round 65 (owner): one Key times row per hands-on step: one row into the fridge, one take-out row (not the shaping),
  // the shaping on its own row.
  const {rows}=await keyTimes(page);
  const into=rows.filter(t=>w.intoRow.test(t)&&!w.out.test(t)),out=rows.filter(t=>w.out.test(t)&&!/rest of the balls|reste des pâtons/i.test(t)); // round 113 (A4): the rest of the balls has its own row
  expect(into,rows.join(' | ')).toHaveLength(1);
  expect(out,rows.join(' | ')).toHaveLength(1);
  expect(rows.join(' | ')).toMatch(w.shape);
  expect(into[0]).toContain(times.inFridge);
  expect(out[0]).toContain(times.out);
  expect(out[0]).not.toMatch(w.shape);
  // The water line still says how to reach a cool dough without a thermometer.
  await expect(page.getByText(w.ice).first()).toBeVisible();
  if(SHOTS)await page.screenshot({path:`${SHOTS}/${name}-${lang}-${info.project.name}.png`,fullPage:true});
 });
}

// Owner (21 Nov 2026): in Simple the one-trip plan holds in every kitchen. A 24 °C kitchen, Start Dough Fri
// 11:00pm for Sat 7:00pm (20 h): shaped at 1:15am after the warm rise, into the fridge at 1:30am, out at 3:00pm
// (was: into the fridge 1:15am, out to shape 5:15am, back in 5:30am).
test('en: Simple at 24 °C, a long plan moves the dough into the fridge once',async({page})=>{
 const s={...base,kitchenTemp:24,humidity:'normal',startTime:Z('2026-11-27T15:00'),eatTime:Z('2026-11-28T11:00'),savedAt:Z('2026-11-26T03:55'),blocks:[]};
 await install(page,{bh_session_v1:JSON.stringify(s)},Z('2026-11-26T04:00'));
 await page.goto('/');
 await resumeToRecipe(page);
 // Round 64: Key times and their workload lines (see above); the 1:15am shaping time is in Preparation only.
 // Round 65 (owner): one row per hands-on step.
 const {rows}=await keyTimes(page);
 expect(rows.filter(t=>words.en.intoRow.test(t)&&!words.en.out.test(t)),rows.join(' | ')).toHaveLength(1);
 expect(rows.filter(t=>words.en.out.test(t)),rows.join(' | ')).toHaveLength(1);
 expect(rows.join(' | ')).toMatch(words.en.shape);
});
