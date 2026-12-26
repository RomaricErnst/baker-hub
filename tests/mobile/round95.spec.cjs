// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {nextStep}=require('./direct-bar.cjs'); // round 114: past a due step (the bar then holds only "Step done") through All steps
const fs=require('node:fs'),path=require('node:path');
const {resumeToRecipe}=require('./home-entry.cjs');

// 22 Dec 2026 round 95 (CLAUDE.md, round 95): the French mobile review "from plan to oven", owner "Ok. Go ahead."; the
// verification /home/claude/bh-r95-scratch/verification.md. (1) Each blend flour has its own cups and its own tick;
// (2) the wordmark goes Home and keeps the plan; (3) "Vos 4 pizzas"; (4) the "too late" line names busy times; (12) the
// bar names the section, not a step of another one; the cards page "My pizzas" with the count, two quiet links, one hint
// and a grid of photo cards; the shopping names control; the baked counter "0 sur 1". EN/FR at 320 and 390.
// Round 114: no typed ▾: the chevron is drawn.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const r72=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','r72-contemporary-poolish.json'),'utf8'));
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const NB=/[\u00a0\u202f]/g;
const LANGS=[['fr','fr-FR'],['en','en-GB']];
// The page mounts Pizza Party in Simple's and Custom's trees (one hidden): every cards-page locator reads the visible one.

/** Page errors and console errors, read at the end of each test (round 95 CI: the cards' ResizeObserver loop, WebKit). */
const errorsOf=new WeakMap();
test.beforeEach(({page})=>{const errors=[];errorsOf.set(page,errors);page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/ResizeObserver/.test(m.text()))errors.push(m.text());});});
test.afterEach(({page})=>{expect(errorsOf.get(page)).toEqual([]);});
async function open(page,at,lang,seed){
  await page.clock.install({time:new Date(at)});
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.addInitScript(([st])=>{if(sessionStorage.getItem('seeded'))return;sessionStorage.setItem('seeded','1');localStorage.clear();for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},[seed]);
  await page.goto(lang==='fr'?'/fr':'/');
}
async function fresh(page,at,lang,profile={version:1,weekdayAsked:true}){
  await open(page,at,lang,{bh_pointers_v1:'all',bh_profile_v1:JSON.stringify(profile)});
}
/** Classic Neapolitan through Simple to its recipe (4 balls unless `qty`), bake Fri 25 Dec 7:30pm. */
async function neapolitan(page,fr,qty){
  await page.getByRole('button',{name:'Pizza',exact:true}).tap();
  await page.getByRole('button',{name:fr?'Napolitaine classique':'Classic Neapolitan',exact:true}).tap();
  await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
  if(qty){const q=page.locator('input[inputmode="numeric"]:visible').first();await q.fill(String(qty));await q.blur();}
  await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').first().tap();
  await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').tap();
  const time=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
  await time.fill('2026-12-25T19:30');await time.blur();
  await page.getByRole('button',{name:fr?'Générer ma recette':'Generate my recipe',exact:true}).tap();
  await page.waitForTimeout(800);
  const keep=page.locator('[data-decision-sheet] [data-simple-keep-all], [data-decision-sheet] [data-simple-keep]');
  if(await keep.count())await keep.first().tap();
  await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
}
/** Picks `n` pizzas on the Pizza menu (from the Recipe's errand row). */
async function pick(page,n){
  await page.locator('[data-add-fillings]:visible').tap();
  const plus=page.getByRole('group').getByRole('button',{name:/^\+/});
  await plus.first().waitFor();
  for(let i=0;i<n;i++){const b=plus.nth(i);await b.scrollIntoViewIfNeeded();await b.tap();await page.waitForTimeout(120);}
  await page.evaluate(()=>window.scrollTo(0,0));
}
async function section(page,re){
  await page.locator('.bh-bake-navigator-trigger').first().tap();
  await page.getByRole('navigation',{name:/^(Your bake|Votre fournée)$/}).locator('button').filter({hasText:re}).first().tap();
  await page.waitForTimeout(600);
}
/** Baking & serving, then its last oven page's forward button, "My pizzas". */
async function cards(page,fr){
  await section(page,/Cuisson|Baking/);
  for(let i=0;i<8&&!(await page.locator('[data-cook-pizzas]:visible').count());i++){if(!await page.locator('.bh-direct-bar [data-step-next]').count())break;await nextStep(page);await page.waitForTimeout(250);}
  const go=page.locator('[data-cook-pizzas]:visible');
  await expect(go).toHaveAccessibleName(fr?'Mes pizzas →':'My pizzas →');
  await go.tap();
  await page.locator('[data-cards-grid]:visible').waitFor();
  await page.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(400);
}

for(const [lang,locale] of LANGS) test.describe(lang,()=>{
  test.use({locale});
  const fr=lang==='fr';

  test('1: an 85/15 blend of two type-0 flours: each row its own cups and its own tick (Shopping), its own cups (Recipe)',async({page})=>{
    const blend={flour1:'pizza00',flour2:'pizza00',ratio1:85,w1:270,wOverride:270,w1Source:'exact',brandProduct:'Caputo Nuvola',w2:370,w2Source:'exact',customFlour2Name:'Caputo Manitoba Oro'};
    const s={...JSON.parse(r72.bh_session_v1),flourChosen:true,flourBlend:blend,numItems:4,prefermentType:'none'};
    await open(page,SGT('2026-12-17T10:30'),lang,{...r72,bh_pointers_v1:'all',bh_session_v1:JSON.stringify(s),bh_recipe_view_v1:JSON.stringify({pct:false,cups:true})});
    await resumeToRecipe(page);
    const rows=page.locator('.bh-recipe-output:visible [data-cups]');
    const recipeCups=(await rows.allInnerTexts()).map(t=>t.replace(NB,' '));
    // Whole dough: Nuvola, Manitoba Oro, then the water; the two flours read different cups.
    expect(recipeCups.length).toBeGreaterThanOrEqual(3);
    expect(recipeCups[0]).not.toBe(recipeCups[1]);
    await section(page,/Liste de courses|Shopping/);
    const nuvola=page.locator('button.bh-shopping-check[aria-label="Caputo Nuvola"]'),oro=page.locator('button.bh-shopping-check[aria-label="Caputo Manitoba Oro"]');
    const row=b=>b.locator('xpath=..');
    const [a,b]=[(await row(nuvola).innerText()).replace(NB,' '),(await row(oro).innerText()).replace(NB,' ')];
    expect(a).toMatch(fr?/environ 4 tasses/i:/about 4 cups/i);
    expect(b).toMatch(fr?/environ ¾ tasse/i:/about ¾ cup/i);
    // One tick ticks one row.
    await oro.tap();
    await expect(oro).toHaveAttribute('aria-checked','true');
    await expect(nuvola).toHaveAttribute('aria-checked','false');
    await expect(row(nuvola)).not.toContainText('+');
  });

  for(const target of ['shopping','preparation']) test(`2: the wordmark goes Home from ${target}, the plan kept`,async({page})=>{
    await open(page,SGT('2026-12-17T10:30'),lang,{...r72,bh_pointers_v1:'all'});
    await resumeToRecipe(page);
    await section(page,target==='shopping'?/Liste de courses|Shopping/:/^Préparation|^Preparation/);
    const before=await stored(page);
    await page.locator('[data-logo-home]').tap();
    await expect(page.locator('[data-home-primary]')).toBeVisible({timeout:20000});
    await expect(page.locator('.bh-bake-navigator-trigger:visible')).toHaveCount(0);
    const after=await stored(page);
    expect(after.recipeGenerated).toBe(true);
    expect(after.eatTime).toBe(before.eatTime);
    // The card opens the bake again.
    await page.locator('[data-home-primary]').tap();
    await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible();
  });

  test('3 and C: "Vos 4 pizzas"; the cards page: title and count on one line, quiet links, hint, a grid of 4 in one view',async({page})=>{
    // The review's phone: 390 × 844 (the curated project's 390 runs at 664 px high).
    if(page.viewportSize().width===390)await page.setViewportSize({width:390,height:844});
    await fresh(page,SGT('2026-12-22T11:00'),lang);
    await neapolitan(page,fr);
    await pick(page,4);
    await expect(page.getByRole('heading',{level:1}).first()).toHaveText(fr?'Vos 4 pizzas':'Your 4 pizzas');
    await expect(page.locator('[data-see-selection]:visible')).toBeVisible();
    await expect(page.locator('[data-pizza-count]')).not.toContainText(fr?'Choisissez':'Pick one');
    // The selection sheet is "My selection", distinct from the cards page.
    await page.locator('[data-see-selection]:visible').tap();
    await expect(page.getByRole('dialog').getByText(fr?'Ma sélection':'My selection',{exact:true})).toBeVisible();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    await cards(page,fr);
    const title=page.getByRole('heading',{level:1,name:fr?'Mes pizzas':'My pizzas'});
    const count=page.locator('[data-baked-count]:visible');
    await expect(count).toHaveText(fr?'0 sur 4 cuites':'0 of 4 baked');
    const [tb,cb]=[await title.boundingBox(),await count.boundingBox()];
    expect(Math.abs((tb.y+tb.height)-(cb.y+cb.height))).toBeLessThan(12); // the count on the title's line
    await expect(page.locator('[data-cards-hint]:visible')).toHaveText(fr?'Touchez une pizza pour voir sa fiche.':'Tap a pizza to see its card.');
    await expect(page.locator('[data-cooking-guide]:visible')).toHaveText(fr?'‹ Guide de cuisson':'‹ Cooking guide');
    await expect(page.locator('[data-cards-prepare]:visible')).toBeVisible();
    await expect(page.getByText(/Quelle pizza part|Which pizza goes next/)).toHaveCount(0);
    // Round 114: one line under the section, the same on every page: when the plan starts.
    await expect(page.locator('[data-navigator-bake]').first()).toHaveText(fr?/^Début jeu\. 17h30$/:/^Starts Thu 5:30pm$/);
    const grid=page.locator('[data-pizza-card]:visible');
    await expect(grid).toHaveCount(4);
    const boxes=await Promise.all([0,1,2,3].map(i=>grid.nth(i).boundingBox()));
    expect(boxes[0].y).toBeCloseTo(boxes[1].y,0);expect(boxes[2].y).toBeGreaterThan(boxes[0].y); // two columns
    const vw=page.viewportSize();
    if(vw.height>=800){ // 390 × 844: all four in one view, above the bottom bar
      const bar=await page.locator('.bh-step-actions:visible').last().boundingBox();
      expect(boxes[3].y+boxes[3].height).toBeLessThanOrEqual(bar.y+1);
    }
    for(const b of boxes){expect(b.x).toBeGreaterThanOrEqual(0);expect(b.x+b.width).toBeLessThanOrEqual(vw.width+0.5);expect(b.height).toBeGreaterThanOrEqual(44);}
    // A tap opens the pizza's card; nothing is baked; its description is there; the counter reads "0 sur 1".
    await grid.first().tap();
    await expect(page.locator('[data-sheet-story]:visible')).toBeVisible();
    await expect(page.getByText(fr?/^0 sur 1$/:/^0 of 1$/)).toBeVisible();
    await page.getByRole('button',{name:fr?'Fermer':'Close'}).tap();
    await expect(count).toHaveText(fr?'0 sur 4 cuites':'0 of 4 baked');
    // One brown primary at most; the bar goes back to Preparation.
    await expect(page.locator('[data-cook-back]:visible')).toBeVisible();
    await page.screenshot({path:test.info().outputPath(`cards-${lang}.png`)});
  });

  test('C: a partial menu, 1 of 10: the line and the way to choose the other 9; a tap keeps the count',async({page})=>{
    await fresh(page,SGT('2026-12-22T11:00'),lang);
    await neapolitan(page,fr,10);
    await pick(page,1);
    await cards(page,fr);
    const line=page.locator('[data-cards-partial]:visible');
    await expect(line).toContainText(fr?'1 pizza choisie sur 10':'1 pizza chosen of 10');
    await expect(page.locator('[data-baked-count]:visible')).toHaveText(fr?'0 sur 1 cuite':'0 of 1 baked');
    await page.locator('[data-pizza-card]:visible').first().tap();
    await page.getByRole('button',{name:fr?'Fermer':'Close'}).tap();
    await expect(line).toContainText(fr?'1 pizza choisie sur 10':'1 pizza chosen of 10');
    await line.locator('[data-choose-pizzas]').tap();
    await expect(page.getByRole('group').getByRole('button',{name:/^\+/}).first()).toBeVisible();
  });

  test('C: 12 pizzas: a grid of 12 photo cards, names inside their cards',async({page})=>{
    await fresh(page,SGT('2026-12-22T11:00'),lang);
    await neapolitan(page,fr,12);
    await pick(page,12);
    await expect(page.getByRole('heading',{level:1}).first()).toHaveText(fr?'Vos 12 pizzas':'Your 12 pizzas');
    await cards(page,fr);
    const grid=page.locator('[data-pizza-card]:visible');
    await expect(grid).toHaveCount(12);
    await expect(page.locator('[data-baked-count]:visible')).toHaveText(fr?'0 sur 12 cuites':'0 of 12 baked');
    const vw=page.viewportSize().width;
    for(let i=0;i<12;i++){const b=await grid.nth(i).boundingBox();expect(b.x+b.width).toBeLessThanOrEqual(vw+0.5);
      const name=await grid.nth(i).locator('[data-card-name]').boundingBox();expect(name.y+name.height).toBeLessThanOrEqual(b.y+b.height+0.5);}
  });

  test('B: the shopping names control: "Pays des courses : …" (owner, 22 Dec), one line inside the selector',async({page})=>{
    await open(page,SGT('2026-12-17T10:30'),lang,{...r72,bh_pointers_v1:'all'});
    await resumeToRecipe(page);
    await section(page,/Liste de courses|Shopping/);
    const control=page.locator('[data-names-control]');
    await expect(control).toHaveText(fr?/^Pays des courses\u202f: \S.*$/:/^Where you shop: \S.*$/);
    const box=await control.boundingBox();expect(box.height).toBeLessThan(50); // one line, 44 px target
    await control.tap();
    await expect(page.locator('[data-names-help]')).toHaveText(fr?'Adapte les noms, marques et magasins à ce pays.':'Matches product names, brands and shops to this country.');
  });

  test('4: busy times that push the bake to tomorrow are named in the "too late" line',async({page})=>{
    await fresh(page,SGT('2026-12-22T11:00'),lang,{version:1,weekdayAsked:true,blockers:{sleep:{enabled:true,from:'23:00',to:'07:00'},work:{enabled:true,from:'09:00',to:'18:00'}}});
    await page.getByRole('button',{name:'Pizza',exact:true}).tap();
    await page.getByRole('button',{name:fr?'Napolitaine classique':'Classic Neapolitan',exact:true}).tap();
    await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
    await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').first().tap();
    await expect(page.getByRole('heading',{level:1})).toHaveText(fr?'À quelle température reposera la pâte\u202f?':'How warm is it where the dough rests?');
    await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').tap();
    const line=page.locator('[data-too-late-today]');
    await expect(line).toHaveText(fr?'Trop tard pour aujourd’hui avec vos indisponibilités.':'Too late for today with your busy times.',{timeout:60000});
    await expect(line).toHaveAttribute('data-too-late-today','busy');
  });
});
