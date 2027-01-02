// Round 159 (3 Jan 2027, owner): the poolish share stops where the dough keeps water for its own mix; a bread that comes out of
// the oven in a busy time says so, with an earlier bake in one tap.
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
test.use({timezoneId:'Europe/Paris'});
const T=s=>Date.parse(s+'+01:00');
async function seed(page,fr,now,step,extra){
 await page.clock.setFixedTime(now);
 const nights=['2027-01-14','2027-01-15','2027-01-16'].map(d=>({label:'Sleep night',from:new Date(T(d+'T23:00')).toISOString(),to:new Date(T(d+'T23:00')+8*3600000).toISOString()}));
 const data={version:1,savedAt:now,tab:'custom',bakeType:'pizza',styleKey:'contemporary',numItems:4,itemWeight:260,pizzaDiameter:30,ovenType:'pizza_oven',mixerType:'spiral',yeastType:'instant',kitchenTemp:22,humidity:'normal',fridgeTemp:6,flourBlend:null,prefOffsetH:8,prefGoesInFridge:true,flourInFridge:false,modeChosen:true,qtyChosen:true,flourChosen:true,customKitchenConfirmed:true,activeStep:7,advancedStep:step,highestStep:7,setupOverview:false,confirmedSettings:['oven=pizza_oven','yeast=instant','climate=22'],
  prefermentType:'none',prefermentChosen:true,blocks:nights,startTime:now,eatTime:T('2027-01-16T11:30'),recipeGenerated:false,activeTab:'setup',advancedHighestStep:10,...extra};
 await page.addInitScript(([data,step])=>{if(!sessionStorage.getItem('seeded')){localStorage.setItem('bh_session_v1',JSON.stringify(data));sessionStorage.setItem('seeded','1');
   sessionStorage.setItem('bh_locale_resume',JSON.stringify({activeStep:7,advancedStep:step,setupOverview:false,activeTab:'setup'}));}},[data,step]);
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.goto(fr?'/fr':'/');
}
for(const lang of ['en','fr']){const fr=lang==='fr';
 test(`${lang}: the poolish share stops where the dough still has water, and says why`,async({page})=>{
  test.setTimeout(120000);await seed(page,fr,T('2027-01-14T12:00'),8,{styleKey:'neapolitan',ovenType:'pizza_oven',manualHydration:55,prefermentType:'poolish',prefermentFlourPct:60,eatTime:T('2027-01-16T19:00')});
  const card=page.locator('[data-pref-card="poolish"]').filter({visible:true}).first();await expect(card.locator('[data-pref-flour-line]')).toContainText(fr?'47\u202f%':'47%',{timeout:40000});
  await card.locator('[data-pref-adjust]').tap();await expect(card.locator('[data-pref-cap]')).toHaveText(fr?/^Au plus 47/:/^At most 47%/);
  await expect(card.locator('input[type=range]')).toHaveAttribute('max','47');await page.screenshot({path:test.info().outputPath('cap.png')});
 });
 test(`${lang}: a loaf out of the oven after bedtime says so, and one tap bakes it earlier`,async({page})=>{
  test.setTimeout(150000);await page.clock.setFixedTime(T('2027-01-14T12:00'));await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));await page.goto(fr?'/fr':'/');
  await page.locator('button:visible').filter({hasText:fr?/^\s*Pain/:/^\s*Bread/}).first().tap();await page.locator('button:visible').filter({hasText:fr?/^\s*Pain de campagne/:/^\s*Country (?:bread|loaf)/}).first().tap();
  const when=page.locator('input[type=datetime-local]:visible').first();
  for(let i=0;i<6&&!await when.count();i++){await page.locator('[data-bh-forward]:visible').first().tap();await when.waitFor({timeout:2500}).catch(()=>{});}
  await when.fill('2027-01-15T22:30');await when.blur();
  const line=page.locator('[data-bread-out-busy]').filter({visible:true});await expect(line).toBeVisible({timeout:60000});
  await expect(line).toContainText(fr?/^À sortir du four à 23h\d\d, pendant la nuit\./:/^It comes out of the oven at 11:\d\dpm, while you’re asleep\./);await page.screenshot({path:test.info().outputPath('out.png')});
  await line.locator('[data-bread-out-move]').tap();await expect(line).toHaveCount(0,{timeout:60000});
  await expect.poll(()=>when.inputValue()).toMatch(/T2[12]:\d\d$/);
 });
}
