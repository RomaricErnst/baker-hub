// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →
const fs=require('node:fs'),path=require('node:path');

// 20 Dec 2026 round 86 (CLAUDE.md, round 86): the flour picker, owner decisions B and D. (B) A replaced flour or blend
// is kept as one compact restore row under the selected card until the baker commits: 85/15 → bag A → bag B still
// restores the original ratios and exact W; a single flour restores too; a confident scan replaces (row offered), a
// low-confidence one shows its candidate first; Suggested vs Selected; "Last time" only for a past bake. (D) The selected
// bag once (search finds it marked Selected), headings by situation, one empty-search answer, Details never selects, an
// explicit pick survives a visit to Preferment, and the page is no taller than main's. EN/FR, 320 and 390.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const fixture=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
const base=fixture('r72-contemporary-poolish.json');
const nuvola={flour1:'pizza00',flour2:null,ratio1:100,w1:280,wOverride:280,w1Source:'exact',brandProduct:'Caputo Nuvola'};
// The original blend: Nuvola 85 % (an exact W the baker typed, 301) + Manitoba Oro 15 %.
const blend8515={flour1:'pizza00',flour2:'pizza00',ratio1:85,w1:301,wOverride:301,w1Source:'manual',brandProduct:'Caputo Nuvola',w2:370,w2Source:'exact',customFlour2Name:'Caputo Manitoba Oro'};
const longOne={flour1:'manitoba',flour2:null,ratio1:100,w1:400,wOverride:400,w1Source:'typical',brandProduct:"Giusto's High Performer High Protein Malted Unbleached Flour"};
const entry=(id,s,createdAt,eat)=>({v:1,id,createdAt,updatedAt:createdAt,bakeType:'pizza',styleKey:'contemporary',bakeName:'Pizza night',numItems:10,itemWeight:260,kitchenTemp:18,eatTime:eat??s.eatTime,session:{...s,eatTime:eat??s.eatTime},rating:null,note:'',photoIds:[],accountEventId:null});
function store(kind){
 const s=JSON.parse(base.bh_session_v1);
 let cur={...s};
 if(kind==='single'||kind==='remembered')cur={...s,flourChosen:true,flourBlend:nuvola};
 if(kind==='blend')cur={...s,flourChosen:true,flourBlend:blend8515};
 if(kind==='long')cur={...s,flourChosen:true,flourBlend:longOne};
 const out={...base,bh_session_v1:JSON.stringify(cur)};
 if(kind==='remembered'||kind==='future'){
  const eat=kind==='future'?SGT('2027-01-02T19:30'):SGT('2026-12-12T19:30');
  out.bh_journal_v1=JSON.stringify([entry('r86-old',{...s,flourChosen:true,flourBlend:nuvola,tab:'custom'},SGT('2026-12-10T09:00'),eat),entry('r86-cur',cur,SGT('2026-12-17T09:00'))]);
  out.bh_journal_current_v1='r86-cur';
 }
 return out;
}
// Main 7e0e1bad, the same fixtures (document height on the Flour step): the page never grows.
const MAIN_HEIGHT={'none-en-320':1223,'none-fr-320':1279,'none-en-390':1074,'none-fr-390':1096,'remembered-en-320':1654,'remembered-fr-320':1620,'remembered-en-390':1458,'remembered-fr-390':1431,'blend-en-320':1574,'blend-fr-320':1630,'blend-en-390':1448,'blend-fr-390':1448,'long-en-320':1550,'long-fr-320':1606,'long-en-390':1403,'long-fr-390':1403};
async function open(page,kind,lang){
 await page.clock.install({time:new Date(SGT('2026-12-17T10:30'))});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 const st=store(kind);
 await page.addInitScript(([st])=>{if(location.protocol==='about:'||sessionStorage.getItem('r86-seeded'))return;sessionStorage.setItem('r86-seeded','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},[st]);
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
const row=(page,name)=>page.locator('[data-flour-results] [data-flour-row]').filter({has:page.locator('strong',{hasText:new RegExp(`^${name}$`)})}).locator('button[aria-pressed]');
const selectedCard=page=>page.locator('[data-flour-card][data-selected="true"]');
const savedBlend=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'{}').flourBlend);
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);}
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test(`${lang}: 85/15 replaced by bag A, then bag B, restores the original ratios and exact W`,async({page})=>{
  await open(page,'blend',lang);
  await expect(page.locator('[data-flour-search-title]')).toHaveText(L('Replace blend','Remplacer le mélange'));
  await expect(page.locator('[data-flour-restore]')).toHaveCount(0);
  await row(page,'Caputo Nuvola Super').tap();
  await expect(selectedCard(page)).toContainText('Caputo Nuvola Super');
  const restore=page.locator('[data-flour-restore]');
  await expect(restore).toBeVisible();
  await expect(page.locator('[data-flour-search-title]')).toHaveText(L('Change flour','Changer de farine'));
  // The restore row is one 44 px control under the selected card, on one line.
  expect((await restore.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await expect(restore).toContainText(L('Restore','Rétablir'));
  await row(page,'Caputo Pizzeria').tap();
  await expect(selectedCard(page)).toContainText('Caputo Pizzeria');
  // Still the ORIGINAL (named in full for a screen reader, the short form where the line is narrow).
  await expect(restore).toHaveCount(1);
  expect(await restore.innerText()).toMatch(fr?/Rétablir (Nuvola 85\u202f% \+ Manitoba Oro 15\u202f%|le mélange 85\/15)/:/Restore (Nuvola 85% \+ Manitoba Oro 15%|blend 85\/15)/);
  await expect(restore.locator('.bh-visually-hidden, [data-fit-level]').first()).toBeAttached();
  expect(await restore.textContent()).toContain(L('Nuvola 85% + Manitoba Oro 15%','Nuvola 85\u202f% + Manitoba Oro 15\u202f%'));
  await noOverflow(page);
  if(process.env.R86_SHOTS&&page.viewportSize().width===390)await page.screenshot({path:path.join(process.env.R86_SHOTS,`restore-${lang}-390.png`)});
  if(process.env.R86_SHOTS&&page.viewportSize().width===320&&!fr)await page.screenshot({path:path.join(process.env.R86_SHOTS,`restore-${lang}-320.png`)});
  await restore.tap();
  await expect(page.locator('[data-flour-restore]')).toHaveCount(0);
  await expect(selectedCard(page)).toContainText(fr?'85\u202f%':'85%');
  await expect(page.locator('[data-flour-search-title]')).toHaveText(L('Replace blend','Remplacer le mélange'));
  await expect.poll(async()=>{const b=await savedBlend(page);return b&&[b.ratio1,b.w1,b.w1Source,b.customFlour2Name,b.w2,b.brandProduct].join('|');},{timeout:8000}).toBe('85|301|manual|Caputo Manitoba Oro|370|Caputo Nuvola');
 });

 test(`${lang}: a single flour restores; Details never selects; the selected bag shows once, and search marks it Selected`,async({page})=>{
  await open(page,'single',lang);
  await expect(page.locator('[data-flour-search-title]')).toHaveText(L('Change flour','Changer de farine'));
  // The selected card carries the pack photo and Details; the suggestions leave Nuvola out, Nuvola Super stays.
  await expect(selectedCard(page).locator('img[width="48"][src*="caputo_nuvola.webp"]')).toBeVisible();
  await expect(selectedCard(page).locator('[data-flour-details]')).toBeVisible();
  await expect(selectedCard(page).locator('[data-flour-tag]')).toHaveCount(1);
  await expect(row(page,'Caputo Nuvola')).toHaveCount(0);
  await expect(row(page,'Caputo Nuvola Super')).toHaveCount(1);
  await expect(page.locator('[data-catalogue-title]')).toHaveText(L('Other popular flours','Autres farines courantes'));
  // Details opens and closes; nothing is selected.
  const pizzeria=page.locator('[data-flour-results] [data-flour-row]').filter({hasText:'Caputo Pizzeria'}).first();
  await pizzeria.locator('[data-flour-details]').tap();
  const dialog=page.getByRole('dialog',{name:'Caputo Pizzeria'});
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button',{name:L('Close','Fermer')}).tap();
  await expect(dialog).toBeHidden();
  await expect(selectedCard(page)).toContainText('Caputo Nuvola');
  await expect(page.locator('[data-flour-restore]')).toHaveCount(0);
  // Search for the bag itself: one result pressed and marked Selected, Nuvola Super not.
  await page.locator('[data-flour-search] input[type="search"]').fill('Nuvola');
  const hit=row(page,'Caputo Nuvola');
  await expect(hit).toHaveAttribute('aria-pressed','true');
  await expect(hit).toContainText(L('Selected','Sélectionnée'));
  await expect(row(page,'Caputo Nuvola Super')).toHaveAttribute('aria-pressed','false');
  expect(await page.locator('[aria-pressed="true"][data-flour-row] , [data-flour-results] button[aria-pressed="true"]').count()).toBe(1);
  // Replace, then restore the single flour.
  await page.locator('[data-flour-search] input[type="search"]').fill('');
  await row(page,'Caputo Pizzeria').tap();
  await expect(selectedCard(page)).toContainText('Caputo Pizzeria');
  await expect(page.locator('[data-flour-restore]')).toContainText(L('Restore Caputo Nuvola','Rétablir Caputo Nuvola'));
  await page.locator('[data-flour-restore]').tap();
  await expect(selectedCard(page)).toContainText('Caputo Nuvola');
  await expect.poll(async()=>(await savedBlend(page))?.brandProduct,{timeout:8000}).toBe('Caputo Nuvola');
 });

 test(`${lang}: Suggested before a pick, Selected after; "Choose flour"; an empty search with and without a filter`,async({page})=>{
  await open(page,'none',lang);
  await expect(page.locator('[data-flour-search-title]')).toHaveText(L('Choose flour','Choisir une farine'));
  await expect(page.locator('[data-flour-default]')).toContainText(L('Suggested','Suggérée'));
  // Empty search: one answer, Clear search; no Clear filters until a filter is on; no second hand-entry route.
  await page.locator('[data-flour-search] input[type="search"]').fill('Nuvolaa');
  const none=page.locator('[data-flour-none]');
  await expect(none).toContainText(L('No matching flour','Aucune farine trouvée'));
  await expect(none).toContainText(L('Try a shorter name, or enter the details printed on your bag.','Essayez un nom plus court, ou saisissez les valeurs imprimées sur votre sac.'));
  await expect(none.locator('[data-flour-clear-search]')).toBeVisible();
  await expect(none.locator('[data-filters-clear-none]')).toHaveCount(0);
  await expect(page.locator('[data-flour-manual]')).toHaveCount(1);
  await expect(page.getByText(L('Still selected','Toujours sélectionnée'))).toHaveCount(0);
  await page.locator('[data-flour-search] summary').tap();
  await page.locator('[data-flour-search] select').first().selectOption({index:1});
  await expect(none.locator('[data-filters-clear-none]')).toBeVisible();
  await none.locator('[data-filters-clear-none]').tap();
  await expect(none.locator('[data-filters-clear-none]')).toHaveCount(0);
  if(process.env.R86_SHOTS&&page.viewportSize().width===390)await page.screenshot({path:path.join(process.env.R86_SHOTS,`empty-${lang}-390.png`)});
  await none.locator('[data-flour-clear-search]').tap();
  await expect(page.locator('[data-flour-search] input[type="search"]')).toHaveValue('');
  await expect(page.locator('[data-flour-results] [data-flour-row]').first()).toBeVisible();
  // Typing and filtering changed nothing.
  await expect(page.locator('[data-flour-default]')).toContainText(L('Suggested','Suggérée'));
  // "View all" expands in place; "Show fewer" returns to the same suggestions.
  const names=()=>page.locator('[data-flour-results] [data-flour-row] strong').allInnerTexts();
  const before=await names();
  await page.locator('[data-flour-show-all]').tap();
  await expect.poll(async()=>(await names()).length).toBeGreaterThan(before.length);
  expect((await names()).slice(0,before.length)).toEqual(before);
  await page.locator('[data-flour-show-fewer]').tap();
  await expect.poll(names).toEqual(before);
  // A tap selects: "Selected", the heading turns to "Change flour"; a suggested default leaves no restore row.
  await row(page,'Caputo Pizzeria').tap();
  await expect(selectedCard(page).locator('[data-flour-tag]')).toHaveText(L('Selected','Sélectionnée'));
  await expect(page.locator('[data-flour-default]')).toHaveCount(0);
  await expect(page.locator('[data-flour-restore]')).toHaveCount(0);
  await expect(page.locator('[data-flour-search-title]')).toHaveText(L('Change flour','Changer de farine'));
 });

 test(`${lang}: "Last time" only for a bake that happened; a planned bake has no label (round 89)`,async({page})=>{
  await open(page,'future',lang);
  // Round 89 (owner): "From another bake" is gone; the planned bake's flour carries no label.
  // Round 90: with nothing chosen there is no card; the planned bake's flour is a row of the list, still with no label.
  await expect(page.locator('[data-flour-view]')).not.toContainText(L('From another bake','D’une autre fournée'));
  await expect(page.locator('[data-flour-view]')).not.toContainText(L('Last time','Dernière fois'));
  // Nothing chosen for this bake: the page says which flour it uses.
  await expect(page.locator('[data-flour-default]')).toContainText(L('Suggested','Suggérée'));
 });

 test(`${lang}: a remembered flour reads "Last time"; the blend editor's headings; a pick survives a visit to Preferment`,async({page})=>{
  await open(page,'remembered',lang);
  await expect(page.locator('[data-flour-list]')).toContainText(L('Last time','Dernière fois'));
  await page.locator('[data-change-blend="start"]').tap();
  await expect(page.locator('[data-blend-page] [data-flour-search-title]')).toHaveText(L('Add a second flour','Ajouter une deuxième farine'));
  if(process.env.R86_SHOTS&&page.viewportSize().width===390)await page.screenshot({path:path.join(process.env.R86_SHOTS,`blend-editor-${lang}-390.png`)});
  await page.locator('[data-blend-page] [data-flour-row] button[aria-pressed]').first().tap();
  await page.getByRole('button',{name:L('+ Add a third flour','+ Ajouter une 3e farine')}).tap();
  await expect(page.locator('[data-blend-page] [data-flour-search-title]')).toHaveText(L('Add a third flour','Ajouter une troisième farine'));
  await page.getByRole('button',{name:L('Cancel','Annuler')}).tap();
  await page.locator('[data-flour-back]').tap();
  // Pick a single bag, go to Preferment through My choices and come back: the pick stands.
  await row(page,'Caputo Pizzeria').tap();
  await expect(selectedCard(page)).toContainText('Caputo Pizzeria');
  await page.getByRole('button',{name:L('Back to my choices','Retour à mes choix')}).first().tap();
  await page.getByRole('button',{name:L(/Edit: Preferment/,/: Préferment/)}).first().tap();
  await expect(page.locator('[data-flour-view]')).toHaveCount(0);
  await page.getByRole('button',{name:L('Back to my choices','Retour à mes choix')}).first().tap();
  await page.getByRole('button',{name:L(/Edit: Flour/,/: Farine/)}).first().tap();
  await expect(selectedCard(page)).toContainText('Caputo Pizzeria');
 });

 test(`${lang}: a confident scan match replaces with the restore row; a low-confidence one asks first`,async({page})=>{
  let confidence='low';
  await page.route('**/api/flour-scan',r=>r.request().method()==='GET'?r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({token:'r86'})}):r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({result:{name:'Caputo Pizzeria',w:270,protein:12.5,readability:'clear',confidence,source:'database',note:''}})}));
  await open(page,'single',lang);
  for(const c of ['low','high']){
   confidence=c;
   await page.locator('[data-flour-scan]').tap();
   await page.locator('input[type="file"]').first().setInputFiles({name:'bag.png',mimeType:'image/png',buffer:PNG});
   await page.getByRole('button',{name:c==='low'?L('Check the match →','Vérifier la correspondance →'):L('Use this flour →','Utiliser cette farine →')}).tap();
   if(c==='low'){
    const cand=page.locator('[data-scan-candidate]');
    await expect(cand).toContainText(L('Is this your flour?','Est-ce votre farine'));
    await expect(selectedCard(page)).toContainText('Caputo Nuvola');
    await expect(page.locator('[data-flour-restore]')).toHaveCount(0);
    await cand.getByRole('button',{name:L('Not this one','Ce n’est pas la mienne')}).tap();
    await expect(cand).toHaveCount(0);
    await expect(selectedCard(page)).toContainText('Caputo Nuvola');
   }else{
    await expect(selectedCard(page)).toContainText('Caputo Pizzeria');
    await expect(page.locator('[data-flour-restore]')).toContainText(L('Restore Caputo Nuvola','Rétablir Caputo Nuvola'));
   }
  }
 });

 test(`${lang}: the Flour page is no taller than main's (no history, remembered, blend, long name)`,async({page})=>{
  const w=page.viewportSize().width;
  for(const kind of ['none','remembered','blend','long']){
   await page.evaluate(()=>sessionStorage.clear()).catch(()=>{});
   await open(page,kind,lang);
   await page.waitForTimeout(400);
   const h=await page.evaluate(()=>document.documentElement.scrollHeight);
   expect(h,`${kind}-${lang}-${w}`).toBeLessThanOrEqual(MAIN_HEIGHT[`${kind}-${lang}-${w}`]);
   await noOverflow(page);
   if(process.env.R86_SHOTS&&w===390&&(kind==='none'||kind==='single'||kind==='remembered'))await page.screenshot({path:path.join(process.env.R86_SHOTS,`${kind}-${lang}-${w}.png`)});
  }
 });
}
