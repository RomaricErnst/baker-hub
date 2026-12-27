// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {openPreparation}=require('./direct-bar.cjs'); // round 114
const {HOME_RESUME,openBakeFromHome}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →
const fs=require('node:fs'),path=require('node:path');

// 16 Dec 2026 round 69 (CLAUDE.md, round 69): the outside review "Keep the baker's place". Home rows say the quantity
// (0); a home row lands on its step, opened, under the bake bar (01); back from Pizzas or the Shopping list the Recipe
// opens where it was left (02); the clash sheet's two choices and its way back fit 320 × 480 (03); a shared final feed
// says where it goes (04); a pizza card names its advance step (05). EN/FR, 320 and 390.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const fixture=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
const roman=fixture('r67-roman.json');
async function boot(page,{at,store,lang}){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([st])=>{if(location.protocol==='about:'||localStorage.getItem('bh_session_v1'))return;for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},[store||{bh_profile_v1:JSON.stringify({version:1,weekdayAsked:true}),bh_pointers_v1:'all'}]);
 await page.goto(lang==='fr'?'/fr':'/');
}
async function resume(page,fr){
 const res=page.locator(HOME_RESUME).first();
 await expect(res.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:20000});
 if(await res.isVisible().catch(()=>false))await res.tap();
 await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:20000});
}
async function toSection(page,re){await page.locator('.bh-bake-navigator-trigger').first().tap();await page.getByRole('dialog').getByRole('button',{name:re}).first().tap();await page.waitForTimeout(600);}
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);}
const twins=()=>{const st={...roman};const j=JSON.parse(st.bh_journal_v1);j.push({...j[0],id:'r69-twin',createdAt:j[0].createdAt+1000,updatedAt:j[0].updatedAt+1000});st.bh_journal_v1=JSON.stringify(j);
 const s=JSON.parse(st.bh_session_v1);s.destination='batch';st.bh_session_v1=JSON.stringify(s);return st;};
const barsBottom=page=>page.evaluate(()=>Math.max(document.querySelector('.bh-header-stack')?.getBoundingClientRect().bottom??0,document.querySelector('.bh-bake-navigator')?.getBoundingClientRect().bottom??0));
const bottomBarTop=page=>page.evaluate(()=>{const b=[...document.querySelectorAll('.bh-step-actions')].find(el=>el.getClientRects().length&&getComputedStyle(el).position==='fixed');return b?b.getBoundingClientRect().top:innerHeight;});

for(const lang of ['en','fr']){
 const fr=lang==='fr';
 test(`${lang}: home rows name the quantity on one line; a row lands on its step, opened, nothing ticked`,async({page})=>{
  await page.setViewportSize({width:page.viewportSize().width,height:480});
  await boot(page,{at:SGT('2026-12-16T13:40'),lang,store:twins()}); // round 94: before the mix is 15 min late (the card then asks)
  // Round 94 (owner design): the first twin is the brown card (its step, then the bake and quantity), the second a plain
  // row under it (its step, then the bake); both end with their order (round 77, C).
  const rows=page.locator('[data-live-bake]');await expect(rows).toHaveCount(2,{timeout:20000});
  const brown=page.locator('[data-home-primary]'),row=page.locator('[data-home-row="soon"]');
  const name=brown.locator('[data-home-name]');
  await expect(name).toContainText(fr?/· 2\splaques · (première|seconde)$/:/· 2\strays · (first|second)$/);
  await expect(brown).toHaveAttribute('aria-label',fr?/ · Mer\. 19h30 · Romaine sur plaque · 2\splaques · (première|seconde)$/:/ · Wed 7:30pm · Roman tray pizza · 2\strays · (first|second)$/);
  await expect(row).toHaveAttribute('aria-label',fr?/ · Mer\. 19h30 · Romaine sur plaque · (première|seconde)$/:/ · Wed 7:30pm · Roman tray pizza · (first|second)$/);
  expect((await name.evaluate(el=>el.getBoundingClientRect().height))).toBeLessThan(48); // round 114: the name with its quantity and order may take two lines, never cut
  expect([await brown.getAttribute('aria-label'),await row.getAttribute('aria-label')].map(t=>t.split(' · ').at(-1)).sort()).toEqual(fr?['première','seconde']:['first','second']);
  await noOverflow(page);
  await rows.first().tap();
  const open=page.locator('[id^="bake-step-"]:visible').first();await expect(open).toBeVisible({timeout:20000});
  await page.waitForTimeout(1800);
  const card=open.locator('xpath=..');
  const title=await page.locator('[data-direct-title]:visible').boundingBox(); // round 78: the step page's title
  expect(title.y).toBeGreaterThanOrEqual(await barsBottom(page)-1); // under the bake bar
  const bottom=await bottomBarTop(page);
  expect(title.y+title.height).toBeLessThan(bottom);
  // The step's time and its first action (the late question, or Step done) above the fixed bottom bar.
  const act=page.locator('[data-late-question]:visible, [data-step-done]:visible').first();const ab=await act.boundingBox();expect(ab.y+Math.min(ab.height,44)).toBeLessThanOrEqual(page.viewportSize().height); // round 114: Step done is in the bar itself
  await expect(page.locator('[data-guide-done="true"]')).toHaveCount(0);
  // Round 78: the step is the page (the schedule is "All steps"), so it opens at the page's top.
 });
 test(`${lang}: the navigator's Preparation keeps the overview at the top`,async({page})=>{
  await boot(page,{at:SGT('2026-12-16T12:30'),lang,store:roman});await resume(page,fr);
  await toSection(page,fr?/^Préparation/:/^Preparation/);await page.waitForTimeout(1500);
  expect(await page.evaluate(()=>scrollY)).toBeLessThan(5);
 });
 test(`${lang}: back from Pizzas (and a pizza's details) or the Shopping list, the Recipe opens where it was left`,async({page})=>{
  await boot(page,{at:SGT('2026-12-15T22:38'),lang,store:roman});await resume(page,fr);
  if(!(await page.locator('[data-recipe-plan]:visible').count()))await toSection(page,fr?/^Recette/:/^Recipe/);
  const folds=page.locator('[data-key-folds]').first();await folds.scrollIntoViewIfNeeded();await folds.tap();
  const add=page.locator('[data-add-fillings]').first();await add.evaluate(el=>el.scrollIntoView({block:'center'}));await page.waitForTimeout(300); // in view above the bottom bar, as a finger finds it
  const y0=(await add.boundingBox()).y;
  await add.tap();await page.locator('[data-pizza-open]').first().tap();await page.waitForTimeout(600);await page.keyboard.press('Escape');
  await page.getByRole('button',{name:fr?/Retour à la recette/:/Back to Recipe/}).first().tap();await page.waitForTimeout(1800);
  expect(Math.abs((await page.locator('[data-add-fillings]').first().boundingBox()).y-y0)).toBeLessThan(6);
  await expect(page.locator('[data-key-folds]').first()).toHaveAttribute('aria-expanded','true'); // the folds stay open
  // Preparation (round 76: the Recipe's button): back to the folds row it was left from.
  await folds.evaluate(el=>el.scrollIntoView({block:'center'}));await folds.tap();await folds.tap();const f0=(await folds.boundingBox()).y;
  await openPreparation(page,fr);await page.waitForTimeout(800);
  await page.getByRole('button',{name:fr?/Retour à la recette/:/Back to Recipe/}).first().tap();await page.waitForTimeout(1800);
  expect(Math.abs((await page.locator('[data-key-folds]').first().boundingBox()).y-f0)).toBeLessThan(6);
 });
 test(`${lang}: the clash sheet: heading, both choices and the way back within 480 px; nothing applied`,async({page})=>{
  await page.setViewportSize({width:page.viewportSize().width,height:480});
  await boot(page,{at:SGT('2026-12-15T22:38'),lang});
  await page.getByRole('button',{name:'Pizza',exact:true}).tap();
  await page.getByRole('button',{name:fr?/^Romaine sur plaque/:/^Roman tray/}).first().tap();
  await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
  const fwd=page.locator('.bh-batch-actions:visible [data-bh-forward]:visible');await fwd.first().tap();await fwd.tap();
  const t=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
  for(let i=0;i<4;i++){await page.waitForTimeout(300);await t.fill('2026-12-18T14:00');await t.blur();await page.waitForTimeout(300);if((await t.inputValue())==='2026-12-18T14:00')break;}
  await page.getByRole('button',{name:fr?/^Journées en semaine/:/^Weekday daytimes/}).tap();await page.waitForTimeout(1200);
  await page.locator('[data-generate-recipe]').tap();
  const sheet=page.locator('[data-decision-sheet] [role=dialog]');await expect(sheet).toBeVisible({timeout:30000});
  await expect(sheet.locator('[data-suggest-when]').first()).toBeVisible({timeout:30000});
  await expect(sheet.locator('[data-clash-heading]')).toHaveText(fr?/^\d étapes pendant le travail$/:/^\d steps during work$/);
  await expect(sheet.locator('[data-clash-span]')).toHaveText(fr?'Vendredi · 9h–18h':'Friday · 9am–6pm');
  await expect(sheet.locator('[data-clash-steps] summary')).toHaveText(fr?/^Voir les \d étapes$/:/^See the \d steps$/);
  await expect(sheet.locator('[data-keep-when]')).toHaveText(fr?/^Ven\. 18 déc\. · 14h00$/:/^Fri 18 Dec · 2:00pm$/);
  await expect(sheet.locator('[data-suggest-when]').first()).toHaveText(fr?/^Ven\. 18 déc\. · \d+h\d\d$/:/^Fri 18 Dec · \d+:\d\d[ap]m$/);
  await expect(sheet.locator('[data-option-line]')).toHaveCount(0); // the cost is said once, above
  for(const sel of ['[data-suggest-when]','[data-simple-keep-all]','[data-decision-sheet-close]']){const b=await sheet.locator(sel).first().boundingBox();expect(b.y+b.height).toBeLessThanOrEqual(480);}
  const st=await page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'{}'));
  expect(st.recipeGenerated).toBeFalsy(); // nothing applied until a choice
  await noOverflow(page);
 });
 test(`${lang}: a pizza's prep badge carries its lead on one line; the description stays; same card height`,async({page})=>{
  await boot(page,{at:SGT('2026-12-15T22:38'),lang,store:roman});await resume(page,fr);
  await toSection(page,/^(Pizzas|Pizza menu|Carte des pizzas)/); // round 73 (3)
  const card=page.locator('[data-pizza-card]',{hasText:fr?'Romarin':'Rosmarino'}).first();await card.scrollIntoViewIfNeeded();
  const badge=card.locator('[data-pizza-prep]');
  // Round 79: the 30 min drain fits inside this plan's preheat, so the badge is the hands-on time alone.
  await expect(badge.locator('[data-fit-level]')).toHaveText(fr?/^10 min de travail$/:/^10 min active$/);
  expect(await badge.evaluate(el=>el.scrollWidth<=el.clientWidth+0.5&&el.getBoundingClientRect().height<22)).toBe(true); // one line, not cut
  // Round 114: the story and the ingredients are on the pizza's own page, a tap on its photo away.
  const hs=await page.locator('[data-pizza-card]').evaluateAll(cs=>cs.map(c=>Math.round(c.getBoundingClientRect().height)));
  expect(Math.max(...hs)).toBeLessThanOrEqual(330);
  await noOverflow(page);
 });
}

// One jar for two loaves (round 9's twin fixture): the starter card shows what is made and where it goes.
const H=3600000;const Z=s=>Date.parse(s+'Z');
const pf=fixture('priya-levain-tue.json');const base=JSON.parse(pf.bh_session_v1);const baseEntry=JSON.parse(pf.bh_journal_v1)[0];
const MINE=baseEntry.id,CAMP='camp-1';
const jar=(s,fridgeIn,feedAt,peakAt,mixAt)=>({...s,startTime:mixAt,acceptedStartTime:mixAt,feed2Time:feedAt,
 starterEvents:[{kind:'fridge_in',time:fridgeIn,isPast:true,isActive:false,historicalStorage:true,label:'Starter into the fridge',cardTimeFormat:'absolute',cardNote:'x',bellStyle:'none',bellSigmaScale:1},
  {kind:'fridge_out',time:Z('2026-11-19T19:00'),isPast:false,isActive:false,label:'Starter out of the fridge',cardTimeFormat:'absolute',cardNote:'~90 min',bellStyle:'none',bellSigmaScale:1},
  ...s.starterEvents.filter(e=>e.kind!=='last_fed').map(e=>e.kind==='pre_mix'?{...e,time:feedAt,bellPeakTime:peakAt}:e)]});
const camp=jar({...base,bakeName:'',levainNeed:{mid:120,max:130},eatTime:Z('2026-11-21T09:00')},Z('2026-11-12T16:00'),Z('2026-11-20T08:15'),Z('2026-11-20T17:27'),Z('2026-11-20T17:15'));
const mine=jar({...base,bakeName:'',savedAt:base.savedAt+H,levainNeed:{mid:142,max:150}},Z('2026-11-13T07:33'),Z('2026-11-20T08:30'),Z('2026-11-20T17:42'),Z('2026-11-20T17:30'));
const entryOf=(id,s)=>({...baseEntry,id,bakeType:s.bakeType,styleKey:s.styleKey,bakeName:'',numItems:s.numItems,eatTime:s.eatTime,session:s});
const jarStore=(lang,single)=>single?{...pf,bh_session_v1:JSON.stringify(mine),bh_journal_v1:JSON.stringify([{...baseEntry,bakeName:'',session:mine}])}
 :{...pf,bh_session_v1:JSON.stringify(mine),bh_journal_v1:JSON.stringify([entryOf(CAMP,camp),{...baseEntry,bakeName:'',session:mine}])};

for(const lang of ['en','fr'])test.describe(`starter made vs used (${lang})`,()=>{
 const fr=lang==='fr';
 test.use({timezoneId:'Europe/London',locale:fr?'fr-FR':'en-GB'});
 for(const single of [false,true])test(`${single?'one bake':'two bakes, one jar'}: feeds by their weight, then the dough's levain and the jar's rest`,async({page})=>{
  await page.clock.install({time:new Date(Z('2026-11-19T12:00'))});
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.addInitScript(([s])=>{if(sessionStorage.getItem('seeded'))return;sessionStorage.setItem('seeded','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');for(const k in s)localStorage.setItem(k,s[k]);},[jarStore(lang,single)]);
  await page.goto(fr?'/fr':'/');
  // Round 94: this bake's own row when home shows one, else My bakes (a plan beyond 12 h is "N more scheduled").
  await openBakeFromHome(page,MINE,fr);
  await page.waitForTimeout(1200);
  await toSection(page,fr?/^Recette/:/^Recipe/);
  const sum=page.getByText(fr?'Préparer le levain':'Prepare the starter',{exact:true});await sum.scrollIntoViewIfNeeded();await sum.tap();
  const dests=page.locator('[data-starter-amount]');await expect(dests).toBeVisible();
  const text=(await dests.innerText()).replace(/\s+/g,' ').trim(); // WebKit's innerText ends the grid with a line break (CI combo4)
  if(single)expect(text).toMatch(fr?/^Dans la pâte \d+\sg Reste dans le bocal \d+\sg$/:/^In the dough \d+ g Keep in the jar \d+ g$/);
  else expect(text).toMatch(fr?/^Pain de 9h00 120\sg Pain de 10h00 142\sg Reste dans le bocal \d+\sg$/:/^9:00am loaf 120 g 10:00am loaf 142 g Keep in the jar \d+ g$/);
  const rows=page.locator('[data-starter-feed-row]');
  await expect(rows.last()).toContainText(fr?/^Rafraîchi final · \d+\sg/:/^Final feed · \d+ g/);
  const total=Number((await rows.last().innerText()).match(/· (\d+)\s?g/)[1]);
  const g=[...text.matchAll(/(\d+)\s?g/g)].map(m=>+m[1]);
  if(!single)expect(g.reduce((x,y)=>x+y,0)).toBe(total); // made = what goes in each dough + what stays
  await expect(rows.last().locator('[data-starter-feed-line]')).toHaveText(fr?/^\d+\sg de chaque · levain, farine et eau$/:/^\d+ g each · starter, flour and water$/);
  await expect(page.getByText(fr?/vont dans la pâte|pour les deux fournées ·/:/goes in the bread dough|for both bakes ·/)).toHaveCount(0);
  await noOverflow(page);
 });
});
