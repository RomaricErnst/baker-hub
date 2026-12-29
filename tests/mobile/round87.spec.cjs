// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →
const fs=require('node:fs'),path=require('node:path');

// 20 Dec 2026 round 87 (CLAUDE.md, round 87): the flour catalogue's duration chips and card tags, owner decision C.
// "Overnight" and "2–3 days" prioritise, never hide: products whose mill publishes cold hours for the window first, the
// estimated and unknown groups one quiet row away, with or without a typed search. One function decides each card's group
// and tag: green only for the product's own published hours; an estimate is grey; a plan longer than the published hours
// says both; Caputo Pizzeria (the mill's 8–12 h) is never green on a 27 h plan. Release gate, EN/FR, 320 and 390.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const fixture=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
// A contemporary pizza with a fridge poolish: Make Poolish Wed, Start Dough Wed 4:30pm, bake Thu 7:30pm (a recipe exists).
const base=fixture('r72-contemporary-poolish.json');
const SHOTS=process.env.R87_SHOTS;
async function open(page,lang){
 await page.clock.install({time:new Date(SGT('2026-12-17T10:30'))});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([st])=>{if(location.protocol==='about:'||sessionStorage.getItem('r87-seeded'))return;sessionStorage.setItem('r87-seeded','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},[base]);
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
const search=page=>page.locator('[data-flour-search] input[type="search"]');
async function chip(page,which){
 const c=page.locator(`[data-rise-chip="${which}"]`);
 if(!(await c.isVisible()))await page.locator('[data-flour-search] summary').tap();
 await c.tap();
 await expect(c).toHaveAttribute('aria-pressed','true');
}
const rowOf=(page,name)=>page.locator('[data-flour-results] [data-flour-row]').filter({has:page.locator('strong',{hasText:name})});
const groupRows=(page,g)=>page.locator(`[data-duration-group="${g}"] [data-flour-row]`);
const oneLine=async loc=>{const b=await loc.evaluate(el=>({h:el.getBoundingClientRect().height,lh:parseFloat(getComputedStyle(el).lineHeight)||20,sw:el.scrollWidth,cw:el.clientWidth}));expect(b.h).toBeLessThan(b.lh*1.8);expect(b.sw).toBeLessThanOrEqual(b.cw+1);};
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);}
// Screenshots for the owner: the part the case is about, under the sticky bar.
const shot=async(page,name,at)=>{if(!SHOTS)return;if(at)await at.first().evaluate(el=>{el.scrollIntoView({block:'start',behavior:'instant'});window.scrollBy(0,-140);const end=document.documentElement.scrollHeight-window.innerHeight;if(window.scrollY>end-200)window.scrollTo(0,end);});await page.screenshot({path:path.join(SHOTS,`${name}-${page.viewportSize().width}.png`)});};

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test(`${lang}: T65 typed + Overnight: four published first, "Show all T65 results (20)" opens estimated (6) and unknown (10)`,async({page})=>{
  await open(page,lang);
  await expect(page.locator('[data-rise-chip]')).toHaveCount(2);
  await expect(page.locator('[data-rise-chip="day"]')).toHaveCount(0);
  await search(page).fill('T65');
  await chip(page,'overnight');
  const head=page.locator('[data-duration-group="published"] [data-catalogue-title]');
  await expect(head).toContainText(L('(4)','(4)'));
  expect(await head.locator('[data-fit-level]').innerText()).toMatch(fr?/^(Durée publiée pour une nuit au froid|Publiée pour une nuit) \(4\)$/:/^(Published for a night in the fridge|Published for a night) \(4\)$/);
  await oneLine(head.locator('.bh-one-line'));
  await expect(groupRows(page,'published')).toHaveCount(4);
  for(const t of await groupRows(page,'published').locator('strong').allInnerTexts())expect(t).toMatch(/^Grands Moulins de Paris /);
  await expect(groupRows(page,'published').locator('[data-fit-kind="published"]')).toHaveCount(4);
  // Green only here: the sage text colour.
  const col=await groupRows(page,'published').first().locator('[data-flour-fit]').evaluate(el=>getComputedStyle(el).color);
  const ash=await page.evaluate(()=>{const d=document.createElement('span');d.style.color='var(--sage-text)';document.body.append(d);const c=getComputedStyle(d).color;d.remove();return c;});
  expect(col).toBe(ash);
  await expect(page.locator('[data-duration-group="estimated"]')).toHaveCount(0);
  const all=page.locator('[data-duration-show-all]');
  await expect(all).toContainText(L('(20)','(20)'));
  expect(await all.textContent()).toContain(L('Show all T65 results (20)','Afficher tous les résultats T65 (20)'));
  expect((await all.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await oneLine(all.locator('.bh-one-line'));
  await noOverflow(page);
  await shot(page,`t65-overnight-${lang}`,page.locator('[data-duration-group="published"]'));
  await all.tap();
  await expect(groupRows(page,'estimated')).toHaveCount(6);
  await expect(groupRows(page,'unknown')).toHaveCount(10);
  await expect(page.locator('[data-duration-group="estimated"] .bh-one-line, [data-duration-group="estimated"] [data-fit-level]').first()).toContainText(L('Other results (6)','Autres résultats (6)') /* round 90 (3) */);
  await expect(page.locator('[data-duration-group="unknown"]').first()).toContainText(L('Duration unknown (10)','Durée inconnue (10)'));
  // Estimated W only (Celnat T65): grey, never green.
  const celnat=rowOf(page,'Celnat T65 Bio').locator('[data-flour-fit]');
  await expect(celnat).toHaveText(L('Estimated to hold a night','Devrait tenir une nuit (estimation)'));
  expect(await celnat.evaluate(el=>getComputedStyle(el).color)).not.toBe(ash);
  await expect(groupRows(page,'unknown').first().locator('[data-flour-fit]')).toHaveText(L('Duration unknown','Durée inconnue'));
  await shot(page,`t65-unknown-${lang}`,page.locator('[data-duration-group="unknown"]'));
  await noOverflow(page);
  await shot(page,`t65-show-all-${lang}`,page.locator('[data-duration-group="estimated"]'));
  // The same rule for 2–3 days: no verified match, the row stays.
  await page.locator('[data-rise-chip="days"]').tap();
  await expect(page.locator('[data-duration-none]')).toHaveText(L('No verified match for 2–3 days in the fridge','Aucune correspondance vérifiée pour 2–3 jours au froid'));
  await expect(page.locator('[data-duration-show-all]')).toBeVisible();
 });

 test(`${lang}: Overnight with no query; an exact name; unknown W with published hours (GMP 00234); Fazer is a retailer's; Details names the estimate`,async({page})=>{
  await open(page,lang);
  await chip(page,'overnight');
  const head=page.locator('[data-duration-group="published"] [data-catalogue-title]');
  // Round 89: 17 → 16 (Petra 1 and 5072 published; Pasini Verde, Dallagiovanna La Napoletana and Fazer 00 are sellers' hours).
  await expect(head).toContainText('(16)');
  await expect(groupRows(page,'published')).toHaveCount(16);
  expect(await page.locator('[data-duration-show-all]').textContent()).toMatch(fr?/Afficher tous les résultats \(\d+\)|Tout afficher \(\d+\)/:/Show all results \(\d+\)|Show all \(\d+\)/);
  await expect(page.locator('[data-rise-note]')).toHaveText(L('Products whose mill gives hours for this come first.','Les farines dont le moulin donne une durée passent en premier.'));
  await noOverflow(page);
  await shot(page,`overnight-noquery-${lang}`,page.locator('[data-duration-group="published"]'));
  // An exact product name lands in the published group.
  await search(page).fill('Campaillette Grand Siècle');
  await expect(groupRows(page,'published')).toHaveCount(1);
  await expect(groupRows(page,'published').locator('[data-flour-fit]')).toHaveText(L('Published · fridge 12–14\u00a0h','Publié · frigo 12–14\u00a0h'));
  // No W, published hours: GMP 00234 (cold 10–15 h at the mill).
  await search(page).fill('00234');
  const gm=groupRows(page,'published').filter({hasText:'00234'});
  await expect(gm.locator('[data-flour-fit]')).toHaveText(L('Published · fridge 10–15\u00a0h','Publié · frigo 10–15\u00a0h'));
  // Details: the published hours with their source; an estimate is named as one.
  await gm.locator('[data-flour-details]').tap();
  await expect(page.getByRole('dialog').locator('[data-flour-rise="cold"]')).toContainText(L('Fridge 10–15\u00a0h','Frigo 10–15\u00a0h'));
  await page.getByRole('dialog').getByRole('button',{name:L('Close','Fermer')}).tap();
  // Round 89 (owner decision 3): Fazer 00's "up to 72 h" is a wholesaler's (Kespro): never published, and with no W unknown.
  await search(page).fill('Fazer');
  await expect(page.locator('[data-duration-group="published"] [data-flour-row]').filter({hasText:'Suomalainen'})).toHaveCount(0);
  await page.locator('[data-duration-show-all]').tap();
  const fz=groupRows(page,'unknown').filter({hasText:'Suomalainen'});
  await fz.locator('[data-flour-details]').tap();
  await expect(page.getByRole('dialog').locator('[data-flour-rise="retailer-riseColdUpToH"]')).toContainText(L('Retailer: fridge up to 72\u00a0h','Revendeur\u202f: frigo jusqu’à 72\u00a0h'));
  await page.getByRole('dialog').getByRole('button',{name:L('Close','Fermer')}).tap();
  await search(page).fill('Celnat T65');
  await page.locator('[data-duration-show-all]').tap();
  await rowOf(page,'Celnat T65 Bio').locator('[data-flour-details]').tap();
  await expect(page.getByRole('dialog').locator('[data-flour-rise="estimate"]')).toHaveText(fr?/^Estimation\u202f: environ \d+–\d+\u00a0h au frigo pour une pâte directe, d’après W\u00a0~\d+ \(table de Molini Lario\)\. Non publiée pour cette farine\.$/:/^Estimated: about \d+–\d+\u00a0h in the fridge for a direct dough, from W\u00a0~\d+ \(Molini Lario’s table\)\. Not published for this flour\.$/);
  await shot(page,`details-estimate-${lang}`);
 });

 test(`${lang}: with the plan: Caputo Pizzeria is never green; a plan longer than published; no "Fine for this plan"`,async({page})=>{
  await open(page,lang);
  const page_=page;
  await search(page).fill('Caputo Pizzeria');
  const pz=rowOf(page,'Caputo Pizzeria').locator('[data-flour-fit]');
  await expect(pz).toHaveAttribute('data-fit-kind','total-short');
  await expect(pz).toHaveText(L('The mill gives 8–12\u00a0h; your plan is longer','Le moulin indique 8–12\u00a0h\u202f; votre planning est plus long'));
  await expect(page.locator('[data-flour-results]')).not.toContainText(L('Fine for this plan','Convient à ce planning'));
  await expect(page.locator('[data-flour-results]')).not.toContainText(L('27 h','27 h'));
  await shot(page,`pizzeria-plan-${lang}`,page.locator('[data-flour-results]'));
  await rowOf(page,'Caputo Pizzeria').locator('[data-flour-details]').tap();
  await expect(page_.getByRole('dialog').locator('[data-flour-rise="conflict"]')).toContainText(L('The mill gives 8–12\u00a0h of rising; its product page also says “long-rising doughs”.','Le moulin indique 8–12\u00a0h de pousse\u202f; sa page produit parle aussi de «\u00a0pâtes à longue maturation\u00a0».'));
  await shot(page,`pizzeria-details-${lang}`);
  await page.getByRole('dialog').getByRole('button',{name:L('Close','Fermer')}).tap();
  // A plan longer than the published duration: Campaillette (12–14 h).
  await search(page).fill('Campaillette');
  const cp=rowOf(page,'Campaillette').locator('[data-flour-fit]');
  await expect(cp).toHaveAttribute('data-fit-kind','published-short');
  await expect(cp).toHaveText(fr?/^Publié jusqu’à 14\u00a0h au frigo\u202f; votre planning en a \d+\u00a0h(\u00a0\d+)?$/:/^Published up to 14\u00a0h in the fridge; your plan has \d+\u00a0h(\u00a0\d+)?$/);
  await shot(page,`plan-longer-${lang}`,page.locator('[data-flour-results]'));
  // The plan has a poolish: GMP T65 Tradition's 12–24 h are a direct dough's and do not vouch for it (grey, said so).
  await search(page).fill('T65 Tradition');
  const tr=rowOf(page,'Grands Moulins de Paris T65 Tradition').first().locator('[data-flour-fit]');
  await expect(tr).toHaveAttribute('data-fit-kind','direct-only');
  await expect(tr).toHaveText(L(/^Would shorten your plan · fridge 19.h.30, not 20.h.30$/,/^Raccourcirait votre planning · frigo 19.h.30 au lieu de 20.h.30$/));
  await shot(page,`plan-direct-only-${lang}`,page.locator('[data-flour-results]'));
  // Estimates are grey and name the dough's fridge hours.
  await search(page).fill('Nuvola');
  // A plan shorter than the mill's figure (owner, 21 Dec): grey and neutral, never "Fine".
  const nu=rowOf(page,'Caputo Nuvola').first().locator('[data-flour-fit]');
  await expect(nu).toHaveAttribute('data-fit-kind','published-long');
  await expect(nu).toHaveText(L('Published for 48\u00a0h in the fridge; your plan has 20\u00a0h\u00a030','Publié pour 48\u00a0h au froid\u202f; votre planning en prévoit 20\u00a0h\u00a030'));
  const nv=rowOf(page,'Caputo Nuvola Super').locator('[data-flour-fit]');
  await expect(nv).toHaveText(fr?/^Devrait tenir ce planning \(estimation\) · frigo \d+\u00a0h(\u00a0\d+)?$/:/^Estimated to hold this plan · fridge \d+\u00a0h(\u00a0\d+)?$/);
  await noOverflow(page);
  await shot(page,`plan-badges-${lang}`,page.locator('[data-flour-results]'));
 });
}
