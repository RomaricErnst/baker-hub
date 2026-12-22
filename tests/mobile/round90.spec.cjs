// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →
const fs=require('node:fs'),path=require('node:path');

// 21 Dec 2026 round 90 (CLAUDE.md, round 90; owner-approved "flour search fix, honest labels"). The review's release checks
// (flour-recheck.pdf): the baker's own bags are rows of the list, so T65 / "T 65", Nuvola, Nuvola Super and a brand that
// does not exist answer the same with the bag selected, previous or never seen; Overnight, 2–3 days and Clear filters never
// change the selection or the formula; a replaced blend is restored after two replacements; "Other results (n)"; the
// Saccorosso note on one line. EN/FR, 320 and 390 in the config. Fixture r72-contemporary-poolish.json with King Arthur 00
// chosen and another bake on Caputo Nuvola Super (past or to come), clock Thu 17 Dec 10:30 SGT.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const poolish=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','r72-contemporary-poolish.json'),'utf8'));
const one=(name,w,src='exact')=>({flour1:'pizza00',flour2:null,ratio1:100,w1:w,wOverride:w,w1Source:src,brandProduct:name});
const KA=one('King Arthur 00 Pizza Flour',200,'typical'),SUPER=one('Caputo Nuvola Super',330);
const BLEND={flour1:'pizza00',flour2:'pizza00',ratio1:85,w1:330,wOverride:330,w1Source:'exact',brandProduct:'Caputo Nuvola Super',w2:270,w2Source:'exact',customFlour2Name:'Caputo Pizzeria'};
const SHOTS='/home/claude/bh-r90-scratch/shots-r90';
const MEASURE=process.env.R90_MEASURE;
async function shot(page,name,at){if(!fs.existsSync(SHOTS))return;if(at)await at.first().evaluate(el=>{el.scrollIntoView({block:'start',behavior:'instant'});window.scrollBy(0,-150);});await page.waitForTimeout(150);await page.screenshot({path:path.join(SHOTS,`${name}-${page.viewportSize().width}.png`)});}
async function oneLine(loc){const r=await loc.evaluate(e=>{const cs=getComputedStyle(e);const lh=parseFloat(cs.lineHeight)||parseFloat(cs.fontSize)*1.4;const pad=parseFloat(cs.paddingTop)+parseFloat(cs.paddingBottom);return {h:e.getBoundingClientRect().height-pad,lh,sw:e.scrollWidth,cw:e.clientWidth};});expect(r.h).toBeLessThan(r.lh*1.6);expect(r.sw).toBeLessThanOrEqual(r.cw+1);}
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);}
/** Opens the Flour step of a Custom contemporary bake using `flour`; `other` is another bake on Nuvola Super. */
async function openFlour(page,lang,{flour=KA,other=null}={}){
 const s=JSON.parse(poolish.bh_session_v1);
 const cur={...s,flourChosen:true,flourBlend:flour};
 const entry=(id,sess,createdAt,eat)=>({v:1,id,createdAt,updatedAt:createdAt,bakeType:'pizza',styleKey:'contemporary',bakeName:'Pizza night',numItems:10,itemWeight:260,kitchenTemp:18,eatTime:eat,session:{...sess,eatTime:eat},rating:null,note:'',photoIds:[],accountEventId:null});
 const journal=[entry('r90-cur',cur,SGT('2026-12-17T09:00'),cur.eatTime)];
 if(other)journal.unshift(entry('r90-other',{...s,flourChosen:true,flourBlend:SUPER,tab:'custom'},SGT('2026-12-10T09:00'),other==='past'?SGT('2026-12-12T19:30'):SGT('2027-01-02T19:30')));
 const store={...poolish,bh_session_v1:JSON.stringify(cur),bh_journal_current_v1:'r90-cur',bh_journal_v1:JSON.stringify(journal)};
 await page.clock.install({time:new Date(SGT('2026-12-17T10:30'))});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([st])=>{if(location.protocol==='about:'||sessionStorage.getItem('r90-seeded'))return;sessionStorage.setItem('r90-seeded','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},[store]);
 await page.goto(lang==='fr'?'/fr':'/');
 const res=page.locator(HOME_RESUME).first();
 await expect(res.or(page.locator('.bh-bake-navigator-trigger')).or(page.locator('[data-live-bake]')).first()).toBeVisible({timeout:20000});
 if(await res.isVisible().catch(()=>false))await res.tap();
 else if(!(await page.locator('.bh-bake-navigator-trigger').first().isVisible().catch(()=>false)))await page.locator('[data-live-bake]').first().tap();
 await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:20000});
 if(!(await page.locator('[data-edit-choices]:visible').count())){await page.locator('.bh-bake-navigator-trigger').first().tap();await page.getByRole('dialog').getByRole('button',{name:lang==='fr'?/^Recette/:/^Recipe/}).first().tap();}
 await page.locator('[data-edit-choices]:visible').first().tap();
 await page.getByRole('button',{name:lang==='fr'?/: Farine/:/Edit: Flour/}).first().tap();
 await expect(page.locator('[data-flour-view]')).toBeVisible();
}
/** A FitLine shows one line: its visible wording within its box (the spoken copy is hidden). */
async function fitsOne(loc){const r=await loc.evaluate(e=>{const v=e.querySelector('[data-fit-level]')||e;const rects=v.getClientRects();return {lines:new Set([...rects].map(x=>Math.round(x.top))).size,w:v.getBoundingClientRect().width,cw:e.clientWidth};});expect(r.lines).toBe(1);expect(r.w).toBeLessThanOrEqual(r.cw+1);}
const search=page=>page.locator('[data-flour-search] input[type="search"]');
const results=page=>page.locator('[data-flour-results] [data-flour-row]');
const rowOf=(page,re)=>results(page).filter({has:page.locator('strong',{hasText:re})});
const title=page=>page.locator('[data-catalogue-title]').first();
const card=page=>page.locator('[data-flour-card]');
const formula=page=>page.evaluate(()=>JSON.stringify(JSON.parse(localStorage.getItem('bh_session_v1')||'{}').flourBlend));
async function filtersOpen(page){if(!(await page.locator('[data-rise-chip="overnight"]').isVisible()))await page.locator('[data-flour-search] summary').tap();}

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 const count=n=>new RegExp(`^${n} ${n===1?L('result','résultat'):L('results','résultats')}$`);

 test(`${lang}: entry — "Change flour" and the search: y before the footer at 390; one card, the other bag a row`,async({page})=>{
  await openFlour(page,lang,{other:'past'});
  await page.waitForTimeout(300);
  const y=await page.evaluate(()=>{const top=el=>el?Math.round(el.getBoundingClientRect().top):null;const bar=[...document.querySelectorAll('.bh-step-actions')].find(el=>el.getClientRects().length&&getComputedStyle(el).position==='fixed');return {heading:top(document.querySelector('[data-flour-search-title]')),input:top(document.querySelector('[data-flour-search] input[type="search"]')),footer:bar?Math.round(bar.getBoundingClientRect().top):innerHeight,scrollY:Math.round(scrollY)};});
  if(MEASURE){fs.mkdirSync(path.dirname(MEASURE),{recursive:true});const all=fs.existsSync(MEASURE)?JSON.parse(fs.readFileSync(MEASURE,'utf8')):{};all[`${lang}-${page.viewportSize().width}x${page.viewportSize().height}`]=y;fs.writeFileSync(MEASURE,JSON.stringify(all,null,1));await shot(page,`${process.env.R90_TAG||'after'}-entry-${lang}`);}
  if(page.viewportSize().width>=390){expect(y.heading).toBeLessThan(y.footer);expect(y.input+44).toBeLessThanOrEqual(y.footer);}
  await expect(card(page)).toHaveCount(1);
  await expect(card(page)).toContainText('King Arthur 00 Pizza Flour');
  // Nuvola Super leads the list, with its history, and only once.
  const first=results(page).first();
  await expect(first).toContainText('Caputo Nuvola Super');
  await expect(first.locator('[data-flour-row-history]')).toContainText(L('Last time · Sat 12 Dec','Dernière fois · sam. 12 déc.'));
  await expect(rowOf(page,/^Caputo Nuvola Super$/)).toHaveCount(1);
  await fitsOne(first.locator('[data-flour-row-history]'));
  await noOverflow(page);
  await shot(page,`entry-${lang}`);
 });

 for(const other of ['past','future']){
  test(`${lang}: the same queries with the bag selected, previous (${other}) and unseen`,async({page})=>{
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await openFlour(page,lang,{other});
   const before=await formula(page);
   // Previous bag.
   await search(page).fill('nuvola super');
   await expect(title(page)).toHaveText(count(1));
   await expect(rowOf(page,/^Caputo Nuvola Super$/)).toHaveCount(1);
   if(other==='past')await expect(rowOf(page,/^Caputo Nuvola Super$/).locator('[data-flour-row-history]')).toBeVisible();
   else await expect(rowOf(page,/^Caputo Nuvola Super$/).locator('[data-flour-row-history]')).toHaveCount(0);
   if(other==='past')await shot(page,`nuvola-super-${lang}`);
   await search(page).fill('nuvola');
   await expect(rowOf(page,/^Caputo Nuvola$/)).toHaveCount(1);
   await expect(rowOf(page,/^Caputo Nuvola Super$/)).toHaveCount(1);
   await search(page).fill('caputo');
   await expect(rowOf(page,/^Caputo Nuvola Super$/)).toHaveCount(1);
   // The selected bag: found once, marked Selected.
   await search(page).fill('king arthur 00');
   await expect(title(page)).toHaveText(count(1));
   await expect(results(page).first().locator('[data-flour-row-selected]')).toBeVisible();
   // Unseen.
   await search(page).fill('Petra 1');
   await expect(rowOf(page,/^Petra 1$/)).toHaveCount(1);
   // T65 typed any way: the same results.
   await search(page).fill('T65');
   const n=(await title(page).textContent()).trim();
   for(const q of ['T 65','t65','T-65']){await search(page).fill(q);await expect(title(page)).toHaveText(n);}
   await expect(rowOf(page,/365/)).toHaveCount(0);
   // A brand that does not exist.
   await search(page).fill('Zzyzx Mills');
   await expect(page.locator('[data-flour-none]')).toBeVisible();
   await expect(page.locator('[data-flour-none]')).toContainText(L('No matching flour','Aucune farine trouvée'));
   await page.locator('[data-flour-clear-search]').tap();
   expect(await formula(page)).toBe(before);
   await expect(card(page)).toContainText('King Arthur 00 Pizza Flour');
   await noOverflow(page);
   expect(errors).toEqual([]);
  });
 }

 test(`${lang}: Overnight, 2–3 days, Clear filters: the selection and the formula never move; "Other results (n)"`,async({page})=>{
  await openFlour(page,lang,{other:'past'});
  const before=await formula(page),cardText=await card(page).textContent();
  await search(page).fill('caputo');
  await filtersOpen(page);
  await page.locator('[data-rise-chip="overnight"]').tap();
  await expect(page.locator('[data-duration-results="overnight"]')).toBeVisible();
  await page.locator('[data-duration-show-all]').tap();
  const other=page.locator('[data-duration-group="estimated"] [data-fit-level]').first();
  await expect(other).toHaveText(/^(Other results|Autres résultats) \(\d+\)$/);
  await oneLine(page.locator('[data-duration-group="estimated"] .bh-one-line').first());
  // Nuvola Super is still findable under the chip, once.
  await expect(page.locator('[data-duration-results] [data-flour-row]').filter({has:page.locator('strong',{hasText:/^Caputo Nuvola Super$/})})).toHaveCount(1);
  await shot(page,`caputo-overnight-${lang}`,page.locator('[data-duration-group="estimated"]'));
  await page.locator('[data-rise-chip="days"]').tap();
  await expect(page.locator('[data-duration-results="days"]')).toBeVisible();
  expect(await formula(page)).toBe(before);
  await page.locator('[data-filters-clear]').tap();
  await expect(page.locator('[data-duration-results]')).toHaveCount(0);
  await expect(title(page)).toHaveText(/\d+ (results|résultats)/);
  expect(await formula(page)).toBe(before);
  expect(await card(page).textContent()).toBe(cardText);
  await noOverflow(page);
 });

 test(`${lang}: a blend replaced twice is restored: 85/15 → Saccorosso (Cuoco) → Classica → restore`,async({page})=>{
  await openFlour(page,lang,{flour:BLEND});
  const original=await formula(page);
  await search(page).fill('Cuoco');
  await rowOf(page,/^Caputo Saccorosso$/).locator('button[aria-pressed]').tap();
  await expect(card(page)).toContainText('Caputo Saccorosso');
  const restore=page.locator('[data-flour-restore]');
  await expect(restore).toBeVisible();
  await oneLine(restore.locator('.bh-one-line').first());
  await search(page).fill('Classica');
  await rowOf(page,/^Caputo Classica$/).locator('button[aria-pressed]').tap();
  await expect(card(page)).toContainText('Caputo Classica');
  await expect(restore).toBeVisible();
  await expect(restore).toContainText(/Nuvola Super|85/);
  await shot(page,`restore-${lang}`,card(page));
  await restore.tap();
  await expect(card(page)).toContainText('Nuvola Super');
  await expect(card(page)).toContainText('Pizzeria');
  await expect(restore).toHaveCount(0);
  await expect.poll(()=>formula(page)).toBe(original);
  // The replaced bags are findable (nothing hidden by having been picked).
  await search(page).fill('Classica');
  await expect(rowOf(page,/^Caputo Classica$/)).toHaveCount(1);
 });

 test(`${lang}: Caputo Saccorosso's other names fit one line in Details`,async({page})=>{
  await openFlour(page,lang);
  await search(page).fill('Cuoco');
  await rowOf(page,/^Caputo Saccorosso$/).locator('[data-flour-details]').tap();
  const note=page.getByRole('dialog').locator('[data-spec-note]');
  await expect(note).toContainText(/Cuoco/);
  await expect(note).toContainText(/Chef’s Flour/);
  await fitsOne(note);
  await note.scrollIntoViewIfNeeded();
  await shot(page,`saccorosso-note-${lang}`);
 });
}
