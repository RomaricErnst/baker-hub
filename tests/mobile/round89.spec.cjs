// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →
const fs=require('node:fs'),path=require('node:path');

// 21 Dec 2026 round 89 (CLAUDE.md, round 89; owner-approved "flour evidence clean-up, one label fewer"). The Petra 1 card
// is green for a night (the mill's sheet via its distributor, up to 48 h in the fridge); Pasini Marrone's Details give its
// hours as the importer's; "Cuoco" finds Caputo Saccorosso; the selected bag from a bake still to come has no label; "Last
// time · …" stays one line. EN/FR, 320 and 390 in the config. Fixture r72-contemporary-poolish.json, clock Thu 17 Dec 10:30 SGT.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const poolish=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','r72-contemporary-poolish.json'),'utf8'));
const nuvola={flour1:'pizza00',flour2:null,ratio1:100,w1:280,wOverride:280,w1Source:'exact',brandProduct:'Caputo Nuvola'};
const SHOTS='/home/claude/bh-r89-scratch/shots';
async function shot(page,name,at){if(!fs.existsSync(SHOTS))return;if(at)await at.first().evaluate(el=>{el.scrollIntoView({block:'start',behavior:'instant'});window.scrollBy(0,-150);});await page.waitForTimeout(150);await page.screenshot({path:path.join(SHOTS,`${name}-${page.viewportSize().width}.png`)});}
async function oneLine(loc){const r=await loc.evaluate(e=>{const cs=getComputedStyle(e);const lh=parseFloat(cs.lineHeight)||parseFloat(cs.fontSize)*1.4;const pad=parseFloat(cs.paddingTop)+parseFloat(cs.paddingBottom);return {h:e.getBoundingClientRect().height-pad,lh,sw:e.scrollWidth,cw:e.clientWidth};});expect(r.h).toBeLessThan(r.lh*1.6);expect(r.sw).toBeLessThanOrEqual(r.cw+1);}
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);}
/** Opens the Flour step of a Custom contemporary bake; `other` is another bake with the same flour, baked (past) or to come. */
async function openFlour(page,lang,other){
 const s=JSON.parse(poolish.bh_session_v1);
 const cur={...s,flourChosen:true,flourBlend:nuvola};
 const entry=(id,sess,createdAt,eat)=>({v:1,id,createdAt,updatedAt:createdAt,bakeType:'pizza',styleKey:'contemporary',bakeName:'Pizza night',numItems:10,itemWeight:260,kitchenTemp:18,eatTime:eat,session:{...sess,eatTime:eat},rating:null,note:'',photoIds:[],accountEventId:null});
 const journal=[entry('r89-cur',cur,SGT('2026-12-17T09:00'),cur.eatTime)];
 if(other)journal.unshift(entry('r89-other',{...s,flourChosen:true,flourBlend:nuvola,tab:'custom'},SGT('2026-12-10T09:00'),other==='past'?SGT('2026-12-12T19:30'):SGT('2027-01-02T19:30')));
 const store={...poolish,bh_session_v1:JSON.stringify(cur),bh_journal_current_v1:'r89-cur',bh_journal_v1:JSON.stringify(journal)};
 await page.clock.install({time:new Date(SGT('2026-12-17T10:30'))});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([st])=>{if(location.protocol==='about:'||sessionStorage.getItem('r89-seeded'))return;sessionStorage.setItem('r89-seeded','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},[store]);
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
const rowOf=(page,re)=>page.locator('[data-flour-results] [data-flour-row]').filter({has:page.locator('strong',{hasText:re})});

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test(`${lang}: Petra 1 is green for a night: the mill's sheet via its distributor`,async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await openFlour(page,lang);
  await search(page).fill('Petra');
  const c=page.locator('[data-rise-chip="overnight"]');
  if(!(await c.isVisible()))await page.locator('[data-flour-search] summary').tap();
  await c.tap();
  const row=page.locator('[data-duration-group="published"] [data-flour-row]').filter({has:page.locator('strong',{hasText:/^Petra 1$/})});
  await expect(row).toHaveCount(1);
  const fit=row.locator('[data-flour-fit]');
  await expect(fit).toHaveText(L('Published · fridge up to 48\u00a0h','Publié · frigo jusqu’à 48\u00a0h'));
  const sage=await page.evaluate(()=>{const d=document.createElement('span');d.style.color='var(--sage-text)';document.body.append(d);const c=getComputedStyle(d).color;d.remove();return c;});
  expect(await fit.evaluate(el=>getComputedStyle(el).color)).toBe(sage);
  await noOverflow(page);
  await shot(page,`petra-green-${lang}`,row);
  await row.locator('[data-flour-details]').tap();
  const dlg=page.getByRole('dialog');
  await expect(dlg.locator('[data-flour-rise="cold"]')).toContainText(L('Fridge up to 48\u00a0h','Frigo jusqu’à 48\u00a0h'));
  await expect(dlg.locator('[data-flour-rise="cold"]')).toContainText(L('Mill’s sheet, via its distributor · marchispa.it','Fiche du moulin, via son distributeur · marchispa.it'));
  expect(errors).toEqual([]);
 });

 test(`${lang}: Pasini Marrone's Details give the importer's hours, never as the mill's`,async({page})=>{
  await openFlour(page,lang);
  await search(page).fill('Marrone');
  const row=rowOf(page,/Molino Pasini Marrone/);
  await expect(row).toHaveCount(1);
  await row.locator('[data-flour-details]').tap();
  const dlg=page.getByRole('dialog');
  const line=dlg.locator('[data-flour-rise="importer-riseColdH"]');
  await expect(line).toContainText(L('Importer: 1–\u20603\u00a0days at 0–\u20604\u00a0°C','Importateur\u202f: 1 à 3\u00a0jours à 0–\u20604\u00a0°C'));
  await expect(line).toContainText('brickovenbaker.com');
  await expect(dlg).not.toContainText(L('Manufacturer describes','Le fabricant'));
  await line.scrollIntoViewIfNeeded();
  await shot(page,`pasini-importer-${lang}`);
 });

 test(`${lang}: "Cuoco" finds Caputo Saccorosso, whose Details say it is sold as Cuoco`,async({page})=>{
  await openFlour(page,lang);
  await search(page).fill('Cuoco');
  const rows=page.locator('[data-flour-results] [data-flour-row] strong');
  await expect(rows).toHaveText(['Caputo Saccorosso']);
  await noOverflow(page);
  await shot(page,`cuoco-search-${lang}`,page.locator('[data-flour-results]'));
  await page.locator('[data-flour-results] [data-flour-row] [data-flour-details]').first().tap();
  // Round 90 (coordinator): Caputo's US name is Chef's Flour; Cuoco is the European/UK 1 kg bag.
  await expect(page.getByRole('dialog').locator('[data-spec-note]')).toContainText(L('Also sold as Cuoco (1\u00a0kg) and Chef’s Flour','Aussi vendue sous les noms Cuoco (1\u00a0kg) et Chef’s Flour'));
 });

 test(`${lang}: the bag from a bake still to come has no label; a catalogue tap reads "Selected"`,async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await openFlour(page,lang,'future');
  const selected=page.locator('[data-flour-card][data-selected="true"]');
  await expect(selected).toHaveCount(1);
  await expect(selected.locator('[data-flour-tag]')).toHaveCount(0);
  await expect(page.locator('[data-flour-list]')).not.toContainText(L('From another bake','D’une autre fournée'));
  await noOverflow(page);
  await shot(page,`no-label-${lang}`,selected);
  await page.locator('[data-flour-results] [data-flour-row] button[aria-pressed]').first().tap();
  await expect(selected.locator('[data-flour-tag]')).toHaveText(L('Selected','Sélectionnée'),{timeout:10000});
  await oneLine(selected.locator('[data-flour-tag]'));
  expect(errors).toEqual([]);
 });

 test(`${lang}: "Last time · …" stays one line`,async({page})=>{
  await openFlour(page,lang,'past');
  const tag=page.locator('[data-flour-card][data-selected="true"] [data-flour-tag]');
  await expect(tag).toHaveText(L('Last time · Sat 12 Dec','Dernière fois · sam. 12 déc.'));
  await oneLine(tag);
  await noOverflow(page);
  await shot(page,`last-time-${lang}`,page.locator('[data-flour-card][data-selected="true"]'));
 });
}
