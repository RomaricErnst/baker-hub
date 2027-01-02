// Round 158 (3 Jan 2027, the owner's iPhone screenshots): the installed app's taller header never covers the title on a photo;
// a poolish that fits with less fridge time is told as such, not "not enough time", and is not "Recommended" beside it.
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
// The status bar of an installed iPhone app: 59 px of safe area and the header's own 10.
const installed=page=>page.addStyleTag({content:'.bh-header-stack{padding-top:69px !important}'});
async function clear(page,name){
 const title=page.locator('.bh-cover .bh-page-title').filter({visible:true}).first();await expect(title).toBeVisible({timeout:40000});
 await page.evaluate(()=>{scrollTo(0,0);dispatchEvent(new Event('resize'));});await page.waitForTimeout(700);
 await page.screenshot({path:test.info().outputPath(name+'.png')});
 const gap=await title.evaluate(t=>{const r=document.createRange();r.selectNodeContents(t);return r.getBoundingClientRect().top-document.querySelector('.bh-header-stack').getBoundingClientRect().bottom;});
 expect(gap,name).toBeGreaterThanOrEqual(8);
}
for(const lang of ['en','fr']){const fr=lang==='fr';
 test(`${lang}: the header never covers the bake-time title, in Safari or installed`,async({page})=>{
  test.setTimeout(120000);await seed(page,fr,T('2027-01-15T12:00'),9,{eatTime:null});
  await clear(page,'safari');await installed(page);await clear(page,'installed');
 });
 test(`${lang}: a poolish with a shorter dough says what it costs, and is not recommended beside it`,async({page})=>{
  test.setTimeout(120000);await seed(page,fr,T('2027-01-15T12:00'),8);
  const card=page.locator('[data-pref-card]').filter({has:page.getByRole('button',{name:/^Poolish/})}).filter({visible:true}).first();
  await card.getByRole('button',{name:/^Poolish/}).first().tap();
  const box=card.locator('[data-preferment-short]');await expect(box).toBeVisible({timeout:40000});
  await page.screenshot({path:test.info().outputPath('poolish.png')});
  await expect(box.locator('p').first()).toHaveText(fr?/^Ce poolish est possible, mais la pâte n’aurait que \d+ h( \d\d)? au réfrigérateur\. Ce style est meilleur à partir de 12 h\.$/:/^This poolish can work, but the dough gets only \d+ h( \d\d)? in the fridge\. This style is better from 12 h\.$/);
  await expect(card).not.toContainText(fr?'Recommandé':'Recommended');
 });
}
