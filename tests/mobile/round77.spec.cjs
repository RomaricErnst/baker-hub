// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path');

// 18 Dec 2026 round 77 (CLAUDE.md, round 77): three fixes before the beta. (A) "Find a bake time starting now" opens the
// bake-time question on the proposed bake with one line, nothing recorded (the reviewer's Simple bake kept Thu 24 Dec).
// (B) The reviewer's Contemporary poolish bake reopened at 1:20pm, the 7:00am poolish unrecorded: home asks "Did you make
// the poolish?", Preparation opens on the question and its bar and button name Make Poolish; a recorded poolish keeps the
// normal timeline; a pre-mix feed asks "Did you feed the starter?". (C) is engine-free display (unit test).
// EN/FR, 320 and 390.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const fixture=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
const contemporary=fixture('r72-contemporary-poolish.json');
const shifted=(days,more={})=>{const s=JSON.parse(contemporary.bh_session_v1),d=days*86400000;for(const k of ['startTime','eatTime','acceptedStartTime','acceptedPreparationAt','acceptedEatTime'])if(typeof s[k]==='number')s[k]-=d;return {...s,...more};};
const entryFor=(id,s,createdAt)=>({v:1,id,createdAt,updatedAt:createdAt,bakeType:s.bakeType,styleKey:s.styleKey,bakeName:s.bakeName??'',numItems:s.numItems,itemWeight:s.itemWeight,kitchenTemp:s.kitchenTemp,eatTime:s.eatTime,session:s,rating:null,note:'',photoIds:[],accountEventId:null});
const journal=(s,others=[])=>({bh_session_v1:JSON.stringify(s),bh_profile_v1:contemporary.bh_profile_v1,bh_journal_v1:JSON.stringify([entryFor('r77-poolish',s,SGT('2026-12-28T10:00')),...others]),bh_journal_current_v1:'r77-poolish'});
async function install(page,store,at){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([st])=>{if(location.protocol==='about:'||sessionStorage.getItem('r77-seeded'))return;sessionStorage.setItem('r77-seeded','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},[store]);
}
const home=(page,lang)=>page.goto(lang==='fr'?'/fr':'/');
async function resume(page,lang){
 const res=page.getByRole('button',{name:lang==='fr'?/^Reprendre/:/^Resume/}).first();
 await expect(res.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:20000});
 if(await res.isVisible().catch(()=>false))await res.tap();
 await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:20000});
}
async function toSection(page,re){await page.locator('.bh-bake-navigator-trigger').first().tap();await page.getByRole('dialog').getByRole('button',{name:re}).first().tap();await page.waitForTimeout(600);}
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);}
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const inView=async loc=>{const b=await loc.boundingBox();const h=loc.page().viewportSize().height;return !!b&&b.y>=0&&b.y+b.height<=h;};
const snapshotSaved=page=>expect.poll(()=>page.evaluate(()=>Object.keys(localStorage).some(k=>k.endsWith(':plan')))).toBe(true);

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test(`${lang}: B, the poolish missed at 1:20pm is named first: home asks, Preparation opens on the question`,async({page})=>{
  const s=shifted(0);
  await install(page,journal(s),SGT('2026-12-30T13:20'));
  await home(page,lang);await resume(page,lang);
  // Resume opens Preparation on the poolish: the bar and the brown button name it, the question is in view.
  await expect(page.locator('[data-prep-state]')).toHaveAttribute('data-prep-state','live',{timeout:20000});
  await expect(page.locator('.bh-bake-navigator').first()).toContainText(L('Now: Make Poolish','Maintenant : Préparer le poolish'));
  await expect(page.locator('.bh-bake-navigator').first()).not.toContainText(L('Start Dough','Pétrir'));
  const q=page.locator('[data-late-question]');
  await expect(q).toContainText(L('Have you made the poolish?','Avez-vous préparé le poolish ?'));
  await expect.poll(()=>inView(q.locator('[data-late-planned]'))).toBe(true);
  // Above the bottom bar, not under it.
  // Round 78: Preparation is a direct guide: it opens on the missed step itself, "Now", its question in view above the bar.
  const barTop=await page.locator('.bh-direct-bar').evaluate(el=>el.getBoundingClientRect().top);
  expect((await q.locator('[data-late-planned]').boundingBox()).y+44).toBeLessThanOrEqual(barTop);
  await expect(page.locator('[data-direct-title]:visible')).toHaveText(L('Make Poolish','Préparer le poolish'));
  await expect(page.locator('section[data-direct-step]:visible [data-prep-status]')).toHaveText(L('Now','Maintenant'));
  await snapshotSaved(page);
  const w=page.viewportSize().width;
  if(w===320&&process.env.R77_SHOTS)await page.screenshot({path:path.join(process.env.R77_SHOTS,`prep-${lang}-320.png`)});
  // Nothing recorded by the question being asked.
  let st=await stored(page);expect(st.execution).toBeFalsy();
  // Home: the single card asks.
  await page.goto('about:blank');await home(page,lang);
  await expect(page.locator('[data-home-due]')).toHaveText(L(/^ · Did\u00a0you\u00a0make\u00a0the\u00a0poolish\?$/,/^ · Avez-vous\u00a0préparé\u00a0le\u00a0poolish\u00a0\?$/));
  await noOverflow(page);
  if(w===320&&process.env.R77_SHOTS)await page.screenshot({path:path.join(process.env.R77_SHOTS,`home-${lang}-320.png`)});
  // Answered "as planned": the normal timeline (Start Dough next), the question gone.
  await resume(page,lang);
  await expect(page.locator('[data-late-question]')).toBeVisible({timeout:20000});
  await page.locator('[data-late-question] [data-late-planned]').tap();
  await expect(page.locator('.bh-bake-navigator').first()).toContainText(L('Start Dough','Pétrir'),{timeout:20000});
  await expect(page.locator('[data-late-question]')).toHaveCount(0);
  st=await stored(page);expect(st.execution?.actualAt).toBe(SGT('2026-12-30T07:00'));
  // Reopened with the poolish recorded: the normal timeline, home included.
  await page.goto('about:blank');await home(page,lang);
  await expect(page.locator('body')).not.toContainText(L('Did you make the poolish?','Avez-vous préparé le poolish'));
  await resume(page,lang);
  await expect(page.locator('.bh-bake-navigator').first()).toContainText(L('Next: Start Dough','Ensuite : Pétrir'),{timeout:20000});
  await expect(page.locator('[data-late-question]:visible')).toHaveCount(0);
 });

 test(`${lang}: B, two bakes on home: the poolish bake's row asks, and opens Preparation on the question`,async({page})=>{
  const s=shifted(0),other=shifted(-3,{bakeName:fr?'Pizzas du dimanche':'Sunday pizzas'});
  await install(page,journal(s,[entryFor('r77-other',other,SGT('2026-12-29T10:00'))]),SGT('2026-12-30T13:20'));
  await home(page,lang);
  // First visit (no guide snapshot yet): the row opens the bake; the guide then saves its plan.
  await page.locator('[data-live-bake="r77-poolish"]').tap();
  await expect(page.locator('[data-prep-state]')).toHaveAttribute('data-prep-state','live',{timeout:20000});
  await snapshotSaved(page);
  await page.goto('about:blank');await home(page,lang);
  const row=page.locator('[data-live-bake="r77-poolish"]');
  await expect(row).toBeVisible({timeout:20000});
  // The question whole, or its short form where it does not fit one line (measured: WebKit sets text wider).
  await expect(row.locator('[data-live-step] [data-fit-level]')).toHaveText(L(/^(Did you make the poolish\?|Poolish made\?)$/,/^(Avez-vous préparé le poolish\u00a0\?|Poolish préparé\u00a0\?)$/));
  await expect(row.locator('[data-live-step]')).toContainText(L('Did you make the poolish?','Avez-vous préparé le poolish\u00a0?'));
  await expect(row.locator('[data-live-ask]')).toHaveText('›');
  await expect(row.locator('[data-live-time]')).toHaveCount(0);
  const step=await row.locator('[data-live-step]').boundingBox();
  expect(step.height).toBeLessThan(26);
  // Never cut: the shown wording fits its box; the short one with about 10 % to spare at 320 px.
  expect(await row.locator('[data-live-step]').evaluate(el=>el.scrollWidth<=el.clientWidth+0.5)).toBe(true);
  const room=await row.locator('[data-live-text]').evaluate(el=>el.getBoundingClientRect().width);
  const shortW=await page.evaluate(([t,f])=>{const s=document.createElement('span');s.style.cssText='position:absolute;visibility:hidden;white-space:nowrap;font:'+f;s.textContent=t;document.body.append(s);const w=s.getBoundingClientRect().width;s.remove();return w;},[L('Poolish made?','Poolish préparé\u00a0?'),await row.locator('[data-live-step]').evaluate(el=>getComputedStyle(el).font)]);
  expect(shortW*1.1+14).toBeLessThanOrEqual(room);
  await noOverflow(page);
  await row.tap();
  await expect(page.locator('[data-late-question]')).toBeVisible({timeout:20000});
  await expect(page.locator('.bh-bake-navigator').first()).toContainText(L('Now: Make Poolish','Maintenant : Préparer le poolish'));
 });

 test(`${lang}: A, "Find a bake time starting now" opens the bake time on the proposal, nothing recorded`,async({page})=>{
  // The reviewer's Simple bake: poolish Wed 23 Dec, bake Thu 24 Dec 7:30pm, "I'm starting now" on Fri 18 Dec 1:00pm.
  const s=shifted(7,{tab:'simple',customBakeQuestion:false});
  await install(page,{bh_session_v1:JSON.stringify(s),bh_profile_v1:contemporary.bh_profile_v1},SGT('2026-12-18T13:00'));
  await home(page,lang);await resume(page,lang);
  await toSection(page,L(/^Preparation/,/^Préparation/));
  await expect(page.locator('[data-prep-state]')).toHaveAttribute('data-prep-state','preview',{timeout:20000});
  const start=page.locator('[data-preview-start]');
  if(!(await start.count())){await page.locator('section[data-direct-step]:visible [data-all-steps]').tap();await page.getByRole('dialog').locator('[data-sheet-row]').first().tap();} // round 78: the first step, from "All steps"
  const before=await stored(page);
  await start.tap();
  const sheet=page.locator('[data-start-now-sheet]');
  await sheet.locator('[data-start-now-find]').tap();
  await expect(sheet).toHaveCount(0);
  await expect(page.getByText(L(/When will the first pizza go into the oven\?/,/Quand enfourner la première pizza/))).toBeVisible({timeout:20000});
  await expect(page.locator('[data-start-now-proposal]')).toHaveText(L('Starting now, your bake would be Sat 19 Dec 7:30pm.','En commençant maintenant, la cuisson serait sam. 19 déc. à 19h30.'));
  // The question shows the proposal (it kept Thu 24 Dec).
  await expect(page.locator('body')).toContainText(L('Sat 19 Dec · 7:30pm','sam. 19 déc. · 19h30'));
  await expect(page.locator('body')).not.toContainText(L('Thu 24 Dec · 7:30pm','jeu. 24 déc. · 19h30'));
  const st=await stored(page);expect(st.execution).toBeFalsy();expect(st.mixExecution).toBeFalsy();expect(before.eatTime).toBe(SGT('2026-12-24T19:30'));
  await noOverflow(page);
 });
}

test('B, a starter\'s pre-mix feed missed: "Did you feed the starter?" first',async({page})=>{
 const f=fixture('priya-levain-tue.json');
 const s=JSON.parse(f.bh_session_v1);s.autoStarterPct=30;f.bh_session_v1=JSON.stringify(s);
 f.bh_journal_v1=JSON.stringify(JSON.parse(f.bh_journal_v1).map(e=>e.session?{...e,session:{...e.session,autoStarterPct:30}}:e));
 const pre=(s.starterEvents||[]).find(e=>e.kind==='pre_mix');
 await install(page,f,pre.time+3*3600000);
 await home(page,'en');await resume(page,'en');
 await toSection(page,/^Preparation/);
 await expect(page.locator('.bh-bake-navigator').first()).not.toContainText('Start Dough',{timeout:20000});
 await expect(page.locator('[data-late-question]')).toContainText('Have you fed the starter?');
 await snapshotSaved(page);
 await page.goto('about:blank');await home(page,'en');
 await expect(page.locator('[data-home-due]')).toHaveText(/^ · Did\u00a0you\u00a0feed\u00a0the\u00a0starter\?$/);
});
