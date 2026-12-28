// Round 113, part 3 (owner, 26 Dec 2026). A: a cool kitchen's rise check names a shaping time the plan holds, so
// following it never moves the bake. B: a baguette's divide-and-shape step is 30 minutes and its words hold a 15-minute rest.
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path');
const {HOME_RESUME}=require('./home-entry.cjs');
const fixture=name=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',name),'utf8'));
const Z=s=>Date.parse(s+'Z');
const SHOTS=process.env.R113C_SHOTS;
const shot=async(page,name,lang)=>{if(SHOTS){fs.mkdirSync(SHOTS,{recursive:true});await page.screenshot({path:`${SHOTS}/${name}-${lang}-${page.viewportSize().width}.png`});}};
// Thomas (tests/mobile/baguette-final-proof.spec.cjs): four baguettes at 20 °C, asleep from 23:30.
const baguettes={version:1,tab:'simple',bakeType:'bread',bakeName:'',styleKey:'baguette',numItems:4,itemWeight:320,ovenType:'home_oven_standard',
 mixerType:'hand',yeastType:'instant',humidity:'normal',fridgeTemp:6,kitchenTemp:20,flourBlend:{flour1:'bread',flour2:null,ratio1:100},flourChosen:true,
 prefermentType:'none',prefOffsetH:0,prefGoesInFridge:false,flourInFridge:false,recipeGenerated:true,modeChosen:true,qtyChosen:true,
 customKitchenConfirmed:true,activeStep:99,advancedStep:99,highestStep:99,advancedHighestStep:99,setupOverview:false,activeTab:'plan',
 confirmedSettings:['oven=home_oven_standard','yeast=instant','climate=20'],
 startTime:Z('2026-11-27T20:00'),eatTime:Z('2026-11-28T11:00'),savedAt:Z('2026-11-26T18:00'),
 blocks:[{label:'Fri night',from:Z('2026-11-27T22:30'),to:Z('2026-11-28T06:00')}]};
async function boot(page,at,lang,state){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([st])=>{if(location.protocol==='about:'||sessionStorage.getItem('r113c'))return;sessionStorage.setItem('r113c','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');for(const k in st)localStorage.setItem(k,st[k]);},[state]);
 await page.goto(lang==='fr'?'/fr':'/');
 const res=page.locator(HOME_RESUME).first();
 await expect(res.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:20000});
 if(await res.isVisible().catch(()=>false))await res.tap();
 await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:20000});
 await page.evaluate(()=>window.scrollTo(0,0));
 const t=page.locator('.bh-bake-navigator-trigger').first();
 if(await t.getAttribute('aria-expanded')!=='true')await t.tap();
 await page.getByRole('dialog').getByRole('button',{name:lang==='fr'?/^Préparation/:/^Preparation/}).first().tap();await page.waitForTimeout(600);
}
const step=page=>page.locator('section[data-guide-step]:visible').first();
async function openStep(page,re){
 await page.locator('[data-all-steps]:visible').first().tap();
 const sheet=page.locator('[data-all-steps-sheet]');await expect(sheet).toBeVisible();
 await sheet.locator('[data-sheet-row]').filter({hasText:re}).first().tap();await expect(sheet).toBeHidden();
}
const noOverflow=async page=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);

for(const [lang,locale] of [['en','en-GB'],['fr','fr-FR']]) test.describe(`round 113 part 3 (${lang})`,()=>{
 test.use({actionTimeout:20000,timezoneId:'Europe/Paris',locale});
 const L=(en,fr)=>lang==='fr'?fr:en;
 test('B: four baguettes are divided, rested 15 minutes and shaped in a 30-minute step',async({page})=>{
  await boot(page,'2026-11-26T19:30:00Z',lang,{bh_session_v1:JSON.stringify(baguettes)});
  await openStep(page,L(/Divide and shape/,/Division et façonnage/));
  await expect(step(page)).toContainText(L('30 min','30 min'));
  await expect(step(page)).toContainText(L('Cover and rest 15 min, until the pieces no longer spring back','Couvrez et laissez reposer 15\u00a0min, jusqu’à ce que les pâtons ne se rétractent plus'));
  await noOverflow(page);await shot(page,'B-baguette-shaping',lang);
 });
 test('A: a cool kitchen’s rise check names a shaping time the plan holds',async({page})=>{
  // Priya's customized loaf at 19 °C, mixed on Friday at 8:00 for Saturday 10:00, no busy times: the whole bulk, shaped
  // at its end, then the fridge (round 122: one trip); the step may be planned at midnight.
  const f=fixture('priya-levain-tue.json'),s={...JSON.parse(f.bh_session_v1),startTime:Z('2026-11-20T07:00'),eatTime:Z('2026-11-21T09:00'),blocks:[]};
  await boot(page,'2026-11-19T12:00:00Z',lang,{bh_session_v1:JSON.stringify(s)});
  await openStep(page,L(/Shape the loaf/,/Façonner/));
  const text=await step(page).innerText();
  const m=text.match(L(/Leave it out and shape at (\d{1,2}):(\d\d)([ap])m\./,/Laissez-la dehors et façonnez à (\d{1,2})h(\d\d)\./));
  expect(m,text).toBeTruthy();
  // At most two hours after the step's own time, never less than one.
  const min=x=>{const k=x.match(/(\d{1,2})[:h](\d\d)\s*([ap]m)?/);return (Number(k[1])%(k[3]?12:24)+(k[3]==='pm'?12:0))*60+Number(k[2]);};
  const planned=min(await step(page).locator('[data-direct-when]').first().innerText()/* round 114: the step's own time line (the day's strip above it starts with the mix) */.then(t=>t.replace(/midnight/i,'12:00am').replace(/minuit/i,'0h00').match(/\d{1,2}[:h]\d\d\s*(?:[ap]m)?/)[0])),later=min(m[0].match(/\d{1,2}[:h]\d\d\s*(?:[ap]m)?/)[0]);
  expect(later-planned).toBeGreaterThanOrEqual(60);expect(later-planned).toBeLessThanOrEqual(120);
  await noOverflow(page);await shot(page,'A-rise-check',lang);
 });
});
