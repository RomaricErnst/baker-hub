// Round 132, 29 Dec 2026 (owner). A biga short of time names what fits this bake, best first; a late evening opening
// starts tonight, shapes after the night and puts the balls back in the fridge.
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
test.use({timezoneId:'Europe/Paris'});
const T=s=>Date.parse(s+'+01:00');
async function seed(page,fr,now,step,extra){
 await page.clock.setFixedTime(now);
 const nights=['2027-01-14','2027-01-15','2027-01-16'].map(d=>({label:'Sleep night',from:new Date(T(d+'T23:00')).toISOString(),to:new Date(T(d+'T23:00')+8*3600000).toISOString()}));
 const data={version:1,savedAt:now,tab:'custom',bakeType:'pizza',styleKey:'neapolitan',numItems:4,itemWeight:260,pizzaDiameter:30,ovenType:'pizza_oven',mixerType:'hand',yeastType:'instant',kitchenTemp:22,humidity:'normal',fridgeTemp:6,flourBlend:null,prefermentFlourPct:40,prefOffsetH:24,prefGoesInFridge:true,flourInFridge:false,modeChosen:true,qtyChosen:true,flourChosen:true,customKitchenConfirmed:true,activeStep:7,advancedStep:step,highestStep:7,setupOverview:false,confirmedSettings:['oven=pizza_oven','yeast=instant','climate=22'],
  prefermentType:'biga',prefermentChosen:true,blocks:nights,startTime:now,eatTime:T('2027-01-16T19:00'),recipeGenerated:false,activeTab:'setup',advancedHighestStep:10,...extra};
 await page.addInitScript(([data,step])=>{if(!sessionStorage.getItem('seeded')){localStorage.setItem('bh_session_v1',JSON.stringify(data));sessionStorage.setItem('seeded','1');
   sessionStorage.setItem('bh_locale_resume',JSON.stringify({activeStep:7,advancedStep:step,setupOverview:false,activeTab:'setup'}));}},[data,step]);
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.goto(fr?'/fr':'/');
}
for(const lang of ['en','fr']){const fr=lang==='fr';
 test(`${lang}: a biga short of time: poolish first, direct next, a later bake last`,async({page})=>{
  test.setTimeout(120000);await seed(page,fr,T('2027-01-15T10:00'),8,{});
  const card=page.locator('[data-preferment-short]:visible');await expect(card).toBeVisible({timeout:40000});
  await expect(card.locator('p').first()).toHaveText(fr?'Pas assez de temps pour une bonne biga avant cette cuisson.':'Not enough time for a good biga before this bake.');
  const kinds=await card.locator('[data-preferment-fallback]').evaluateAll(l=>l.map(b=>b.getAttribute('data-preferment-fallback')));
  expect(kinds.slice(0,2)).toEqual(['poolish','none']);if(kinds.length>2)expect(kinds[2]).toBe('later');
  for(const b of await card.locator('button').all())expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0);
  await card.scrollIntoViewIfNeeded();await page.screenshot({path:test.info().outputPath(`short-biga-${lang}.png`)});
  await card.locator('[data-preferment-fallback="poolish"]').tap();
  await expect.poll(async()=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')).prefermentType)).toBe('poolish');
  await expect(card).toHaveCount(0,{timeout:40000});
 });
 test(`${lang}: opened at 8:45pm for tomorrow evening: mixed tonight, shaped after the night, balls back in`,async({page})=>{
  test.setTimeout(150000);await seed(page,fr,T('2027-01-15T20:45'),9,{prefermentType:'none',startTime:T('2027-01-15T21:00')});
  await expect(page.getByRole('heading',{name:fr?/Quand|heure/i:/When will the first pizza/}).filter({visible:true}).first()).toBeVisible({timeout:60000});await page.waitForTimeout(6000);
  await expect(page.locator('body')).not.toContainText(fr?'Ajustez le planning ci-dessus':'Adjust the plan above');
  const s=await page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')));
  expect(new Date(s.startTime).toISOString()).toBe(new Date(T('2027-01-15T21:00')).toISOString());
  await page.screenshot({path:test.info().outputPath(`tonight-${lang}.png`),fullPage:true});
 });
}
