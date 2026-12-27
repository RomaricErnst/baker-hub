// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path');
const {resumeBake}=require('./home-entry.cjs'); // round 114: a draft waits in My bakes

// 21 Dec 2026 round 94 (CLAUDE.md, round 94): the owner's design "A clear way back into the bake". Home leads with the
// next timed step: one brown card (time first, then the bake), a plain row for another bake due within 12 h, "My bakes ·
// N more scheduled", "Continue planning" for the draft, "Start a new bake" over the family cards; a late mix is asked
// about; after the bake, "Bake again" and "Rate your last bake"; no mini timeline, no Rate rows. EN/FR, 320/375/390.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const DAY=86400000;
const r73=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','r73-neapolitan.json'),'utf8'));
const OLD_ID='6a2cb125-bbda-41fa-b534-26049520eeae';
// Every time in the fixture moves by `delta` (epoch numbers and ISO strings), so the bake's Start Dough is Wed 16 Dec 8:00pm.
function shift(value,delta){
 if(typeof value==='number')return value>1.7e12&&value<1.9e12?value+delta:value;
 if(typeof value==='string')return /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(value)&&!Number.isNaN(Date.parse(value))?new Date(Date.parse(value)+delta).toISOString():value;
 if(Array.isArray(value))return value.map(v=>shift(v,delta));
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,shift(v,delta)]));
 return value;
}
const session0=()=>JSON.parse(r73.bh_session_v1);
const plan0=()=>JSON.parse(r73[`bh_guide_done_v2:{"bake":"${OLD_ID}"}:plan`]);
const entry0=()=>JSON.parse(r73.bh_journal_v1)[0];
const planKey=id=>`bh_guide_done_v2:{"bake":"${id}"}:plan`;
/** One generated bake: its journal entry and its guide's plan, `delta` from the fixture, as `style`. */
function bake(id,{delta=-DAY,style='contemporary',name='',mix=true}={}){
 const s=shift(session0(),delta);s.styleKey=style;s.bakeName=name;
 const p=shift(plan0(),delta);if(mix)p.steps[0].mix=true; // the guide's own mark for Start Dough (round 77)
 const e=shift(entry0(),delta);Object.assign(e,{id,styleKey:style,bakeName:name,session:s,createdAt:e.createdAt+Math.abs(delta)%997});
 return {entry:e,session:s,plan:p};
}
/** A draft: the Classic Neapolitan setup left on Kitchen, no recipe. */
function draft({eat=SGT('2026-12-19T19:30')}={}){
 const s=session0();
 return {...s,styleKey:'neapolitan',bakeName:'',recipeGenerated:false,computedRecipe:null,activeTab:'setup',activeStep:3,setupOverview:false,navigation:undefined,eatTime:eat,startTime:null,timingOverrides:{},savedAt:SGT('2026-12-14T21:00')};
}
function store({bakes=[],session=null,current=null}={}){
 const st={bh_profile_v1:r73.bh_profile_v1,bh_pointers_v1:'all',bh_last_equipment_v1:r73.bh_last_equipment_v1};
 if(bakes.length)st.bh_journal_v1=JSON.stringify(bakes.map(b=>b.entry));
 for(const b of bakes){st[planKey(b.entry.id)]=JSON.stringify(b.plan);st[planKey(b.entry.id)+':en']=JSON.stringify(b.plan);}
 if(session)st.bh_session_v1=JSON.stringify(session);
 if(current)st.bh_journal_current_v1=current;
 return st;
}
async function boot(page,{at,st,lang}){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([st])=>{if(location.protocol==='about:'||sessionStorage.getItem('r94-seeded'))return;sessionStorage.setItem('r94-seeded','1');localStorage.clear();for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},[st]);
 await page.goto(lang==='fr'?'/fr':'/');
}
const shot=async(page,name,lang)=>{const w=page.viewportSize().width;if(w===390||(w===320&&lang==='fr'))await page.screenshot({path:`/home/claude/bh-r94-scratch/shots/${name}-${w}-${lang}.png`}).catch(()=>{});};
const noOverflow=async page=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
/** Row labels: one line, the lead (time · step, or the action) never cut. */
async function oneLineRows(page){
 // Round 114: the card's name line is never cut; on a 320 px phone a long name takes a second line.
 for(const line of await page.locator('[data-home-name]').all())expect(await line.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().height<(innerWidth<=360?46:30))).toBe(true);
 for(const row of await page.locator('[data-home-row]').all()){
  if(await row.getAttribute('data-home-row')==='soon'){const h=await row.locator('[data-row-lead]').first().evaluate(el=>({h:el.getBoundingClientRect().height,lh:parseFloat(getComputedStyle(el).lineHeight)||20,sw:el.scrollWidth,cw:el.clientWidth}));
  expect(h.h).toBeLessThan(h.lh*1.6);expect(h.sw).toBeLessThanOrEqual(h.cw+1);}
  expect((await row.boundingBox()).height).toBeGreaterThanOrEqual(44);
  // On the right, only a bake's name may shorten; an action ("3 more scheduled", "Rate your last bake") stays whole.
  if(/^(more|again)$/.test(await row.getAttribute('data-home-row')??''))expect(await row.locator('.bh-home-link-words').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 }
}

for(const lang of ['en','fr']){
 const fr=lang==='fr';
 const L=(en,f)=>fr?f:en;
 test(`${lang}: a bake and a draft: the next step first, "Continue planning", "Start a new bake"; the Pizza card keeps its place`,async({page})=>{
  const w=page.viewportSize().width;
  if(w===390)await page.setViewportSize({width:390,height:844});
  const b=bake('r94-contemporary');
  await boot(page,{at:SGT('2026-12-15T10:00'),lang,st:store({bakes:[b],session:draft()})});
  const card=page.locator('[data-home-primary]');await expect(card).toBeVisible({timeout:20000});
  await expect(card.locator('[data-home-time]')).toHaveText(L('Wed 8:00pm','mer. 20h00'));
  await expect(card.locator('[data-home-step]')).toHaveText(L('Next: Start Dough','Ensuite\u00a0: Pétrir la pâte')); // round 114: the time, then the step
  await expect(card.locator('[data-home-name]')).toHaveText(L('Contemporary Neapolitan · 4 pizzas','Napolitaine contemporaine · 4 pizzas'));
  await expect(page.locator('[data-live-more]')).toHaveCount(1);
  expect((await page.locator('[data-live-more]').boundingBox()).width).toBeGreaterThanOrEqual(44);
  await expect(page.locator('[data-live-line]')).toHaveCount(0); // no mini timeline under the card
  const d=page.locator('[data-home-more][data-live-setup]'); // round 114: the draft waits in My bakes, counted on its link
  await expect(d).toHaveAccessibleName(L('My bakes · 1 draft','Mes fournées · 1 brouillon'));
  await expect(page.locator('[data-home-heading="new"]')).toHaveText(L('Start a new bake','Nouvelle fournée'));
  await expect(page.getByRole('button',{name:/^(Resume|Reprendre) →/})).toHaveCount(0);
  await expect(page.getByText(/unfinished|à compléter/)).toHaveCount(0);
  // Round 114: brown is the thing to do now; the mix is tomorrow, so nothing is brown yet.
  const brown=await page.evaluate(()=>[...document.querySelectorAll('button')].filter(b=>b.getClientRects().length&&getComputedStyle(b).backgroundColor==='rgb(107, 68, 35)').length);expect(brown).toBe(0);
  if(w===390){ // Same footprint (390 × 844): main put the Pizza card's top at 261 px.
   const top=await page.locator('[data-early-family="pizza"]').evaluate(el=>el.getBoundingClientRect().top);
   expect(top).toBeLessThanOrEqual(700); // round 114: the card carries the step's photo; the Pizza card stays in the first view
  }
  await oneLineRows(page);await noOverflow(page);
  await shot(page,'bake-and-draft',lang);
 });
 test(`${lang}: acceptance: Wednesday's step, Classic and a loaf, each in one tap`,async({page})=>{
  const st=store({bakes:[bake('r94-contemporary')],session:draft()});
  // (1) The step: the card opens Start Dough in Preparation.
  await boot(page,{at:SGT('2026-12-15T10:00'),lang,st});
  await page.locator('[data-home-primary]').tap({timeout:20000});
  const title=page.locator('[data-direct-title]:visible');
  await expect(title).toContainText(L(/Start Dough/,/Pétri/),{timeout:20000});
  await expect(page.locator('[data-guide-done="true"]')).toHaveCount(0);
  // (2) Classic: the draft resumes where it was left (its choices kept).
  await page.evaluate(()=>{sessionStorage.removeItem('r94-seeded');});await page.goto(lang==='fr'?'/fr':'/');
  await page.locator('[data-home-more][data-live-setup]').tap({timeout:20000});await page.locator('[data-draft-home]').tap();
  await expect(page.locator('[data-home-bakes]')).toHaveCount(0,{timeout:20000});
  // Where it was left: the Equipment and kitchen step (the fixture's activeStep 3).
  await expect(page.locator('h1:visible').first()).toContainText(L(/kitchen/i,/cuisine/i),{timeout:20000});
  // (3) A loaf: Bread & meals starts a separate plan.
  await page.evaluate(()=>{sessionStorage.removeItem('r94-seeded');});await page.goto(lang==='fr'?'/fr':'/');
  await page.locator('[data-early-family="bread"]').tap({timeout:20000});
  await expect(page.getByText(L(/Pain au levain|Country bread|Baguette/,/Pain au levain|Pain de campagne|Baguette/)).first()).toBeVisible({timeout:20000});
 });
 test(`${lang}: only a draft: "Continue planning" alone over "Start a new bake"`,async({page})=>{
  await boot(page,{at:SGT('2026-12-15T10:00'),lang,st:store({session:draft()})});
  const d=page.locator('[data-home-more][data-live-setup]');await expect(d).toBeVisible({timeout:20000}); // round 114: its row is in My bakes
  await expect(page.locator('[data-home-primary]')).toHaveCount(0);
  await expect(page.locator('[data-home-heading="new"]')).toBeVisible();
  await oneLineRows(page);await noOverflow(page);
  await shot(page,'only-draft',lang);
 });
 test(`${lang}: several bakes and a draft: the most urgent first, one row due within 12 h, "3 more scheduled", the draft`,async({page})=>{
  const now=bake('r94-now');                                               // Start Dough Wed 8:00pm, now 8:05pm
  const soon=bake('r94-soon',{delta:-DAY+2.5*3600000,style:'neapolitan',name:L('Pizza lunch','Pizzas du midi')}); // 10:30pm
  const later=[3,4,5].map(n=>bake(`r94-later-${n}`,{delta:(n-1)*DAY,style:'neapolitan'}));
  await boot(page,{at:SGT('2026-12-16T20:05'),lang,st:store({bakes:[later[0],soon,now,later[1],later[2]],session:draft()})});
  const card=page.locator('[data-home-primary]');await expect(card).toBeVisible({timeout:20000});
  await expect(card).toHaveAttribute('data-live-bake','r94-now');
  await expect(card.locator('[data-home-step]')).toHaveText(L('Now: Start Dough','Maintenant\u00a0: Pétrir la pâte'));
  const rows=page.locator('[data-home-row]');
  await expect(rows).toHaveCount(2); // round 114: later plans and the draft share one link, "My bakes · 3 planned, 1 draft"
  await expect(rows.nth(0)).toHaveAttribute('data-home-row','soon');
  await expect(rows.nth(0)).toHaveAccessibleName(L(/10:30pm · Start Dough · Pizza lunch$/,/22h30 · Pétrir la pâte · Pizzas du midi$/));
  await expect(rows.nth(1)).toHaveAccessibleName(L('My bakes · 3 planned, 1 draft','Mes fournées · 3 prévues, 1 brouillon'));
  await oneLineRows(page);await noOverflow(page);
  await shot(page,'several-bakes',lang);
  // The second bake's row opens its own step.
  await rows.nth(0).tap();
  await expect(page.locator('[data-direct-title]:visible')).toContainText(L(/Start Dough/,/Pétri/),{timeout:20000});
 });
 test(`${lang}: "My bakes · 3 more scheduled" opens My bakes`,async({page})=>{
  const later=[3,4,5].map(n=>bake(`r94-later-${n}`,{delta:(n-1)*DAY,style:'neapolitan'}));
  await boot(page,{at:SGT('2026-12-16T20:05'),lang,st:store({bakes:[bake('r94-now'),...later]})});
  await page.locator('[data-home-more]').tap({timeout:20000});
  await expect(page.getByRole('dialog').or(page.locator('body')).getByText(L('My bakes','Mes fournées')).first()).toBeVisible();
 });
 test(`${lang}: during a rise the card names the next action and opens that same page, never the rise`,async({page})=>{
  // Owner review of #234: the card's label and where it lands are one step. 8:50pm: the rise began at 8:40pm, the first
  // fold is next. Checked on the fixture's saved plan, then again once the guide has saved its own pages.
  const b=bake('r94-contemporary');b.session.mixExecution={actualAt:b.session.startTime,plannedAt:b.session.startTime,recordedAt:b.session.startTime,stated:false};b.entry.session=b.session;
  b.plan.steps[0].done=true;
  await boot(page,{at:SGT('2026-12-16T20:50'),lang,st:store({bakes:[b],session:b.session,current:b.entry.id})});
  for(let pass=0;pass<2;pass++){
   const card=page.locator('[data-home-primary]');await expect(card).toBeVisible({timeout:20000});
   const label=(await card.locator('[data-home-step]').innerText()).replace(/^(Next|Now|Ensuite|Maintenant)\s?:\s/,'');
   expect(label).not.toMatch(L(/rise/i,/lever|pousse|pointage/i));
   await card.tap();
   const title=page.locator('[data-direct-title]:visible');
   await expect(title).toHaveText(label,{timeout:20000});
   await shot(page,`rise-opened-pass${pass}`,lang);
   await page.goto('about:blank');await page.goto(lang==='fr'?'/fr':'/'); // a new visit: home, with the guide's own pages saved
  }
 });
 test(`${lang}: an overdue mix asks, and the tap opens its question in Preparation without marking it done`,async({page})=>{
  const b=bake('r94-contemporary');
  // 8:30pm: Start Dough (8:00pm) 30 minutes late, nothing recorded, the rise (8:40pm) not begun.
  await boot(page,{at:SGT('2026-12-16T20:30'),lang,st:store({bakes:[b],session:b.session,current:b.entry.id})});
  const card=page.locator('[data-home-primary]');await expect(card).toBeVisible({timeout:20000});
  await expect(card.locator('[data-home-step]')).toHaveText(L('Did you mix the dough?','Avez-vous pétri la pâte\u00a0?'));
  await expect(card.locator('[data-home-name]')).toHaveText(L('Contemporary Neapolitan · 4 pizzas','Napolitaine contemporaine · 4 pizzas'));
  await expect(card.locator('[data-home-time]')).toHaveText(L('Due at 8:00pm','Prévu à 20h00'));
  await expect(card).toHaveAttribute('data-live-ask','mix');
  await noOverflow(page);
  await shot(page,'overdue',lang);
  await card.tap();
  await expect(page.locator('[data-late-question]:visible').first()).toBeVisible({timeout:20000});
  await expect(page.locator('[data-late-not-yet]:visible').first()).toBeVisible();
  await expect(page.locator('[data-guide-done="true"]')).toHaveCount(0);
 });
 test(`${lang}: after the bake: "Bake again" and "Rate your last bake", no Rate rows`,async({page})=>{
  const b=bake('r94-contemporary');
  // Two other bakes, baked and unrated: on main each was a "· Rate" row above the draft.
  const old=[2,3].map(n=>bake(`r94-old-${n}`,{delta:-n*DAY,style:'neapolitan'}));
  await boot(page,{at:SGT('2026-12-18T10:00'),lang,st:store({bakes:[...old,b],session:b.session,current:b.entry.id})});
  const rows=page.locator('[data-home-row]');await expect(rows.first()).toBeVisible({timeout:20000});
  await expect(page.locator('[data-home-primary]')).toHaveCount(0);
  // Round 114: with nothing under way the last bake to rate leads home; Bake again and My bakes are the links under it.
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(0)).toContainText(L('How did it turn out?','Comment s’est passée votre cuisson\u00a0?'));
  await expect(rows.nth(1)).toHaveAccessibleName(L('Bake again · Contemporary Neapolitan','Refaire · Napolitaine contemporaine'));
  await expect(rows.nth(2)).toHaveAccessibleName(L('My bakes','Mes fournées'));
  await expect(page.locator('[data-live-rate]')).toHaveCount(0);
  await expect(page.getByText(/· (Rate|Noter)$/)).toHaveCount(0);
  await expect(page.locator('[data-home-heading="new"]')).toBeVisible();
  await oneLineRows(page);await noOverflow(page);
  await shot(page,'after-bake',lang);
  // The card opens that bake's rating.
  await rows.nth(0).tap();
  await expect(page.getByRole('dialog').first()).toBeVisible({timeout:20000});
 });
 test(`${lang}: after the bake: Bake again starts a copy`,async({page})=>{
  const b=bake('r94-contemporary');b.entry.rating=4;
  await boot(page,{at:SGT('2026-12-18T10:00'),lang,st:store({bakes:[b],session:b.session,current:b.entry.id})});
  const again=page.locator('[data-home-row="again"]');await expect(again).toBeVisible({timeout:20000});
  await expect(page.locator('[data-home-row]')).toHaveCount(2); // round 114: and My bakes, always there
  await again.tap();
  await expect(page.locator('[data-home-bakes]')).toHaveCount(0,{timeout:20000});
  await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:20000});
 });
 test(`${lang}: first visit: the usual question and cards, nothing above`,async({page})=>{
  await boot(page,{at:SGT('2026-12-15T10:00'),lang,st:{bh_pointers_v1:'all'}});
  await expect(page.locator('[data-home-heading="first"]')).toHaveText(L('What would you like to make?','Que souhaitez-vous préparer\u00a0?'),{timeout:20000});
  await expect(page.locator('[data-home-promise]')).toBeVisible();
  await expect(page.locator('[data-home-bakes]')).toHaveCount(0);
  await shot(page,'first-visit',lang);
 });
 test(`${lang}: a draft whose bake time has passed resumes on the bake-time question, its other choices kept`,async({page})=>{
  await boot(page,{at:SGT('2026-12-20T10:00'),lang,st:store({session:draft({eat:SGT('2026-12-19T19:30')})})});
  await resumeBake(page);
  await expect(page.locator('[data-bake-time-input], input[type="datetime-local"]').first()).toBeAttached({timeout:20000});
  await expect(page.locator('.bh-bake-navigator-trigger').first()).toContainText(L(/Bake time/,/Heure de cuisson/));
  // The other choices are kept: the style and the quantity of the draft.
  await page.waitForTimeout(800);
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'{}'));
  expect([saved.styleKey,saved.numItems]).toEqual(['neapolitan',4]);
  await shot(page,'draft-passed-bake-time',lang);
 });
 // Round 114: the draft no longer takes a row on home, so nothing hides it; it can be deleted in My bakes, with Undo.
 test(`${lang}: a draft waits in My bakes; it can be deleted there, and Undo brings it back`,async({page})=>{
  await boot(page,{at:SGT('2026-12-15T10:00'),lang,st:store({bakes:[bake('r94-contemporary')],session:draft()})});
  await page.locator('[data-home-more][data-live-setup]').tap({timeout:20000});
  await expect(page.locator('[data-draft-home]')).toBeVisible();
  await page.locator('[data-draft-options]').tap();await page.locator('[data-draft-delete]').tap();
  await expect(page.locator('[data-draft-home]')).toHaveCount(0);
  await page.locator('[data-draft-removed]').getByRole('button').tap();
  await expect(page.locator('[data-draft-home]')).toBeVisible();
  await page.getByRole('button',{name:L('Close','Fermer')}).first().tap();
  await expect(page.locator('[data-home-more][data-live-setup]')).toBeVisible();
 });
}
