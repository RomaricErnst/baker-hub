// Round 99 (owner, 23 Dec 2026: "Apply never does nothing"), EN and FR, 320 and 390.
// Round 98 found the time editor's Apply returning in silence when its re-check failed at the tap although the button
// was enabled (planning-calendar's WebKit flake). Here the editor is open on a valid draft, the clock moves past the
// drafted time, and Apply is tapped: it applies or says why, and never stays open silently.
// R99_SHOTS=<dir> saves screenshots for review.
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {pinClock,Z}=require('./clock.cjs');
const NOW=Z('2026-12-21T04:00'); // Monday, on the quarter hour
const shot=async(page,name)=>{if(process.env.R99_SHOTS)await page.screenshot({path:`${process.env.R99_SHOTS}/${name}-${page.viewportSize().width}.png`,fullPage:false});};
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));

async function openPlan(page,fr){
 await pinClock(page,NOW);
 // Start Dough an hour from now, a direct Neapolitan dough baked 26 h later: the draft can move to 30 min from now.
 const start=new Date(NOW+3600000),bake=new Date(+start+26*3600000);
 const data={version:1,savedAt:NOW,tab:'simple',bakeType:'pizza',styleKey:'neapolitan',numItems:2,itemWeight:250,pizzaDiameter:30,ovenType:'pizza_oven',mixerType:'hand',yeastType:'instant',kitchenTemp:22,humidity:'normal',fridgeTemp:5,flourBlend:null,prefermentType:'none',prefOffsetH:0,prefGoesInFridge:true,flourInFridge:false,startTime:+start,eatTime:+bake,blocks:[],recipeGenerated:true,modeChosen:true,qtyChosen:true,flourChosen:true,prefermentChosen:true,activeStep:7,advancedStep:9,highestStep:7,advancedHighestStep:9,setupOverview:false,activeTab:'setup'};
 await page.addInitScript(data=>{if(!sessionStorage.getItem('r99-seeded')){localStorage.setItem('bh_session_v1',JSON.stringify(data));sessionStorage.setItem('r99-seeded','1');}sessionStorage.setItem('bh_locale_resume',JSON.stringify({activeStep:7,advancedStep:9,setupOverview:false,activeTab:'setup',reviewMode:true}));},data);
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.goto(fr?'/fr':'/');
 const plan=page.getByRole('region',{name:fr?'Vos moments clés':'Your key times',exact:true});
 await expect(plan).toBeVisible();
 return {plan,start,bake};
}

for(const lang of ['en','fr']){
 const fr=lang==='fr';
 test.describe(`round 99 (${lang})`,()=>{
  test.use({locale:fr?'fr-FR':'en-GB'});
  test('Apply after the clock passed the draft: refused with the reason in the row, never silent; a later time then applies',async({page})=>{
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const {plan,start}=await openPlan(page,fr);
   const apply=plan.getByRole('button',{name:fr?'Appliquer':'Apply',exact:true});
   const mix=plan.locator('[data-key-timing="mix"]');
   await mix.locator('.bh-key-time').tap();
   await mix.getByRole('button',{name:'- 30 min',exact:true}).tap();
   const draft=+start-1800000; // 30 min from now
   await expect(mix).toHaveAttribute('data-at',String(draft));
   await expect(mix).toHaveAttribute('data-candidate-valid','true');
   await expect(apply).toBeEnabled();
   for(const b of [mix.getByRole('button',{name:'+ 30 min',exact:true}),apply])expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
   await shot(page,`r99-${lang}-draft`);
   // The clock moves past the drafted time while the editor is open (no render in between).
   await page.clock.setSystemTime(new Date(NOW+40*60000));
   await apply.tap();
   // Either applied (the plan holds the draft) or refused and said: the editor stays open, Apply grey, the reason on the row.
   const s=await stored(page);
   if(s.startTime!==draft){
    await page.waitForTimeout(1000); // main closed the row a moment after the tap, the draft neither applied nor named
    await expect(mix.locator('.bh-key-note')).toHaveText(fr?/dans le passé|ne convient plus/:/in the past|no longer fits/);
    await expect(apply).toBeDisabled();
    await expect(mix.locator('input[type="datetime-local"]')).toBeVisible();
    expect((await stored(page)).startTime).toBe(+start);
   }
   await shot(page,`r99-${lang}-refused`);
   // A later time fits again: Apply is enabled and applies.
   await mix.getByRole('button',{name:'+ 30 min',exact:true}).tap();
   await mix.getByRole('button',{name:'+ 30 min',exact:true}).tap();
   await expect(mix).toHaveAttribute('data-at',String(draft+3600000));
   await expect(apply).toBeEnabled();
   await apply.tap();
   await expect(apply).toHaveCount(0);
   await expect.poll(async()=>(await stored(page)).startTime).toBe(draft+3600000);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
   expect(errors).toEqual([]);
  });
 });
}
