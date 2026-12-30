// Round 138 (30 Dec 2026, owner): "Not enough time for a good poolish" sits first inside the chosen card, in view after the tap.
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
for(const lang of ['en','fr'])for(const kind of ['Poolish','Biga']){const fr=lang==='fr';
 test(`${lang}: ${kind} short of time: the message is in the card, in view after the tap`,async({page})=>{
  test.setTimeout(120000);await seed(page,fr,T('2027-01-15T21:55'),8,{prefermentType:'none',eatTime:T('2027-01-16T13:00')});
  const card=page.locator('[data-pref-card]').filter({has:page.getByRole('button',{name:new RegExp('^'+kind)})}).filter({visible:true}).first();
  await card.getByRole('button',{name:new RegExp('^'+kind)}).first().tap();
  const box=card.locator('[data-preferment-too-close]');await expect(box).toBeVisible({timeout:40000});
  await expect(page.locator('[data-preferment-too-close]:visible')).toHaveCount(1);
  await page.waitForTimeout(500);
  const b=await box.boundingBox(),bar=await page.evaluate(()=>Math.min(...[...document.querySelectorAll('[data-bh-forward]')].filter(e=>e.offsetParent||e.getClientRects().length).map(e=>e.getBoundingClientRect().top)));
  await page.screenshot({path:test.info().outputPath('box.png')});
  expect(b.y).toBeGreaterThan(90);expect(b.y+b.height).toBeLessThanOrEqual(bar+4);
  const line=await card.locator('[data-pref-flour-line]').boundingBox();expect(line.y).toBeGreaterThan(b.y+b.height-1);
  await box.locator('button').first().tap();await expect(box).toHaveCount(0,{timeout:40000});
 });
}
