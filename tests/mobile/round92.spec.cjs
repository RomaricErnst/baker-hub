// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →
const fs=require('node:fs'),path=require('node:path');

// 21 Dec 2026 round 92 (CLAUDE.md, round 92): a late baker gets one answer. The reviewer's bake (Contemporary
// Neapolitan, 10 pizzas, room-temperature poolish Sun 20 Dec 9:30pm, Start Dough Mon 7:00am, bake Tue 22 Dec 7:30pm)
// reopened Mon 1:00am with nothing recorded. (1) Adjust timing shows the updated plan's card alone: no key-times editor
// judging the plan it replaces ("The plan needs another available time", "…in the past", "Fermentation too long").
// "Use this plan" saves the card's plan (poolish Mon 7:00am, bake Tue 7:30pm) and the editor then shows it; "Back"
// keeps the old plan and returns to Preparation. (2) Preparation's overdue poolish, Start Dough and starter feed carry
// "Not yet" beside "Different time?", one line, which opens the Recipe's own "Not yet" answer (round 104: one card in place).
// EN/FR, 320 and 390.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const fixture=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
const contemporary=fixture('r72-contemporary-poolish.json');
const MIX=SGT('2026-12-21T07:00'),BAKE=SGT('2026-12-22T19:30'),POOLISH=MIX-9.5*3600000;
const reviewer=(more={})=>({...JSON.parse(contemporary.bh_session_v1),startTime:MIX,acceptedStartTime:MIX,acceptedPreparationAt:POOLISH,eatTime:BAKE,acceptedEatTime:BAKE,...more});
const entryFor=(id,s,createdAt)=>({v:1,id,createdAt,updatedAt:createdAt,bakeType:s.bakeType,styleKey:s.styleKey,bakeName:s.bakeName??'',numItems:s.numItems,itemWeight:s.itemWeight,kitchenTemp:s.kitchenTemp,eatTime:s.eatTime,session:s,rating:null,note:'',photoIds:[],accountEventId:null});
const journal=s=>({bh_session_v1:JSON.stringify(s),bh_profile_v1:contemporary.bh_profile_v1,bh_journal_v1:JSON.stringify([entryFor('r92-poolish',s,SGT('2026-12-19T10:00'))]),bh_journal_current_v1:'r92-poolish'});
async function install(page,store,at){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([st])=>{if(location.protocol==='about:'||sessionStorage.getItem('r92-seeded'))return;sessionStorage.setItem('r92-seeded','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},[store]);
}
const home=(page,lang)=>page.goto(lang==='fr'?'/fr':'/');
async function resume(page,lang){
 const res=page.locator(HOME_RESUME).first();
 await expect(res.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:20000});
 if(await res.isVisible().catch(()=>false))await res.tap();
 await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:20000});
}
async function toSection(page,re){await page.locator('.bh-bake-navigator-trigger').first().tap();await page.getByRole('dialog').getByRole('button',{name:re}).first().tap();await page.waitForTimeout(600);}
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);}
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const planOf=s=>({startTime:s.startTime,eatTime:s.eatTime,acceptedPreparationAt:s.acceptedPreparationAt,prefOffsetH:s.prefOffsetH,prefGoesInFridge:s.prefGoesInFridge,prefermentType:s.prefermentType,execution:s.execution??null,mixExecution:s.mixExecution??null});
const SHOTS=process.env.R92_SHOTS;
const shot=async(page,name,full=false)=>{if(SHOTS)await page.screenshot({path:path.join(SHOTS,`${name}-${page.viewportSize().width}.png`),fullPage:full});};

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 const card=page=>page.getByRole('region',{name:L('Updated plan','Nouveau plan')}).filter({visible:true});
 const stale=page=>page.getByText(L(/needs another available time|in the past|Fermentation too long/,/nécessite un autre créneau|dans le passé|Fermentation trop longue/)).filter({visible:true});
 async function adjustTiming(page){
  await page.locator('section[data-direct-step]:visible [data-all-steps]').tap();
  await page.getByRole('dialog').getByRole('button',{name:L(/Adjust timing/,/Ajuster/)}).first().tap();
 }
 // "Different time? · Not yet" on one line, each a 44 px target, nothing cut, nothing over the page's width.
 async function notYetLine(page){
  const late=page.locator('[data-late-question]').filter({visible:true});
  await expect(late).toBeVisible({timeout:20000});
  const notYet=late.locator('[data-late-not-yet]'),other=late.getByRole('button',{name:L('Different time?','À une autre heure ?')});
  await expect(notYet).toHaveText(L('Not yet','Pas encore'));
  const a=await other.boundingBox(),b=await notYet.boundingBox();
  expect(Math.abs(a.y-b.y)).toBeLessThan(2);expect(b.x).toBeGreaterThan(a.x);
  expect(a.height).toBeGreaterThanOrEqual(44);expect(b.height).toBeGreaterThanOrEqual(44);
  // About 10 % to spare for WebKit's wider text: the pair fits the step's width with that margin.
  const room=await late.evaluate(el=>el.getBoundingClientRect().width);
  expect((b.x+b.width-a.x)*1.1).toBeLessThanOrEqual(room);
  // The two Done answers stay plain buttons (round 26, B1.2): no filled primary among them.
  // Round 113: a mix still inside its planned time has the one "Yes".
  for(const sel of ['[data-late-planned]','[data-late-now]'])if(sel==='[data-late-planned]'||await late.locator(sel).count())expect(await late.locator(sel).evaluate(el=>getComputedStyle(el).backgroundColor)).not.toBe('rgb(107, 68, 35)');
  await noOverflow(page);
  return notYet;
 }

 test(`${lang}: Adjust timing on the missed poolish is one plan card; Use this plan saves it, the editor then shows it`,async({page})=>{
  await install(page,journal(reviewer()),SGT('2026-12-21T01:00'));
  await home(page,lang);await resume(page,lang);
  await expect(page.locator('[data-late-question]').filter({visible:true})).toBeVisible({timeout:20000});
  const before=planOf(await stored(page));
  await adjustTiming(page);
  await expect(card(page)).toHaveCount(1,{timeout:20000});
  await expect(card(page).locator('[data-replan-method]').filter({visible:true})).toHaveCount(1);
  await expect(card(page)).toContainText(L('Tue 22 Dec · 7:30pm','mar. 22 déc. · 19h30'));
  // No second answer: no key-times editor and none of its sentences on the old plan.
  await expect(page.locator('li[data-key-timing]').filter({visible:true})).toHaveCount(0);
  await expect(stale(page)).toHaveCount(0);
  await noOverflow(page);
  await shot(page,`after-adjust-timing-${lang}`,true);
  expect(planOf(await stored(page))).toEqual(before);
  // Use this plan: the poolish Mon 7:00am, Start Dough Mon 4:30pm, the bake unchanged, nothing recorded.
  await card(page).locator('[data-replan-method="poolish"]').tap();
  await expect(card(page)).toHaveCount(0,{timeout:20000});
  const st=await stored(page);
  expect(st.acceptedPreparationAt).toBe(SGT('2026-12-21T07:00'));expect(st.startTime).toBe(SGT('2026-12-21T16:30'));expect(st.eatTime).toBe(BAKE);
  expect(st.execution).toBeFalsy();
  // Adjust timing again: the editor, on the new plan, with no stale sentence.
  await toSection(page,L(/^Preparation/,/^Préparation/));
  await adjustTiming(page);
  const rows=page.locator('li[data-key-timing]').filter({visible:true});
  await expect(rows.first()).toBeVisible({timeout:20000});
  await expect(card(page)).toHaveCount(0);
  const at=await rows.evaluateAll(els=>els.map(el=>Number(el.getAttribute('data-at'))));
  expect(at).toContain(SGT('2026-12-21T07:00'));expect(at).toContain(BAKE);expect(at).not.toContain(POOLISH);
  await expect(stale(page)).toHaveCount(0);
  await shot(page,`after-editor-new-plan-${lang}`,true);
 });

 test(`${lang}: Back keeps the old plan and returns to Preparation; Preparation's "Not yet" opens the same flow`,async({page})=>{
  await install(page,journal(reviewer()),SGT('2026-12-21T01:00'));
  await home(page,lang);await resume(page,lang);
  const before=planOf(await stored(page));
  const notYet=await notYetLine(page);
  await shot(page,`after-preparation-poolish-${lang}`);
  await notYet.tap();
  // Round 104: Preparation's "Not yet" shows one card in place (the same region name), not the Adjust timing page.
  await expect(card(page)).toHaveCount(1,{timeout:20000});
  await expect(card(page)).toHaveAttribute('data-rescue',/same|moved|none/);
  await expect(stale(page)).toHaveCount(0);
  await card(page).getByRole('button',{name:L('Back','Retour'),exact:true}).tap();
  // Back where Adjust timing was opened, the old plan intact (its question still asked), nothing recorded.
  await expect(page.locator('.bh-bake-navigator').first()).toContainText(L('Make Poolish','Préparer le poolish'),{timeout:20000});
  await expect(page.locator('[data-late-question]').filter({visible:true})).toContainText(L('Have you made the poolish?','Avez-vous préparé le poolish'));
  await expect(page.locator('[data-prep-state]')).toHaveAttribute('data-prep-state','live');
  expect(planOf(await stored(page))).toEqual(before);
  // The bar's "Back to Recipe" cancels too: the Recipe, the plan unchanged.
  await adjustTiming(page);
  await expect(card(page)).toHaveCount(1,{timeout:20000});
  await page.getByRole('button',{name:L('Back to Recipe','Retour à la recette')}).filter({visible:true}).last().tap();
  await expect(card(page)).toHaveCount(0,{timeout:20000});
  expect(planOf(await stored(page))).toEqual(before);
 });

 test(`${lang}: an overdue Start Dough carries "Not yet", which answers in place (round 104)`,async({page})=>{
  // The same bake as a direct dough: Start Dough Mon 7:00am, missed, clock Mon 7:20am (late, before its next step).
  await install(page,journal(reviewer({prefermentType:'none',prefOffsetH:0,acceptedPreparationAt:MIX})),SGT('2026-12-21T07:20'));
  await home(page,lang);await resume(page,lang);
  await expect(page.locator('[data-late-question]').filter({visible:true})).toContainText(L('Have you started the dough?','Avez-vous commencé la pâte'),{timeout:20000});
  const before=planOf(await stored(page));
  const notYet=await notYetLine(page);
  await shot(page,`after-preparation-mix-${lang}`);
  await notYet.tap();
  // Round 104: "Not yet" answers in place with one card (it opened the bake-time question): no setup page, nothing recorded.
  await expect(page.locator('[data-rescue]').filter({visible:true})).toHaveCount(1,{timeout:20000});
  await expect(page.getByText(L(/When will the first pizza go into the oven\?/,/Quand enfourner la première pizza/)).filter({visible:true})).toHaveCount(0);
  await expect(stale(page)).toHaveCount(0);
  expect(planOf(await stored(page))).toEqual(before);
 });
}

test('en: an overdue starter feed carries "Not yet", which re-plans the starter as the Recipe\'s "Not yet · Update plan"',async({page})=>{
 const f=fixture('priya-levain-tue.json');
 const s=JSON.parse(f.bh_session_v1);s.autoStarterPct=30;f.bh_session_v1=JSON.stringify(s);
 f.bh_journal_v1=JSON.stringify(JSON.parse(f.bh_journal_v1).map(e=>e.session?{...e,session:{...e.session,autoStarterPct:30}}:e));
 const pre=(s.starterEvents||[]).find(e=>e.kind==='pre_mix');
 await install(page,f,pre.time+3*3600000);
 await home(page,'en');await resume(page,'en');
 await toSection(page,/^Preparation/);
 await expect(page.locator('[data-late-question]').filter({visible:true})).toContainText('Have you fed the starter?',{timeout:20000});
 const notYet=page.locator('[data-late-question]').filter({visible:true}).locator('[data-late-not-yet]');
 await expect(notYet).toHaveText('Not yet');
 await notYet.tap();
 // The starter's own re-plan, nothing recorded for the feed.
 await expect(page.locator('.bh-bake-navigator-trigger').first()).toContainText(/My choices/,{timeout:20000});
 const st=await stored(page);
 expect(st.starterRecoveryPending).toBe(true);
 expect((st.starterFeedRecords||[]).some(r=>r.plannedAt===pre.time)).toBe(false);
});
