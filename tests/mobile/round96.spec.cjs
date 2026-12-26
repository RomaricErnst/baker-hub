// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

// 22 Dec 2026 round 96 (CLAUDE.md, round 96): the shopping country renames the basket as its shelves do, the help sheet
// names the country's national chains (checked per kind) before shop types and older extras, and ticks and amounts stay
// across the switch. EN/FR at 320 and 390. Screenshots go to SHOTS when set (the round's US/UK/France/Singapore basket).
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const LANGS=[['fr','fr-FR'],['en','en-GB']];
const SHOTS=process.env.SHOTS;
/** The help sheet from its top, the viewport only (a full-page capture repeats the sticky bars). */
const shotTop=async(page,file)=>{await page.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(200);await page.screenshot({path:file});};

async function open(page,lang){
  await page.clock.install({time:new Date(SGT('2026-12-22T10:30'))});
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.addInitScript(()=>{if(sessionStorage.getItem('seeded'))return;sessionStorage.setItem('seeded','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');localStorage.setItem('bh_profile_v1',JSON.stringify({version:1,weekdayAsked:true}));});
  await page.goto(lang==='fr'?'/fr':'/');
}
/** Classic Neapolitan through Simple to its recipe, 4 balls, bake Fri 25 Dec 7:30pm. */
async function neapolitan(page,fr){
  await page.getByRole('button',{name:'Pizza',exact:true}).tap();
  await page.getByRole('button',{name:fr?'Napolitaine classique':'Classic Neapolitan',exact:true}).tap();
  await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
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
/** Two Margheritas and two Diavolas from the Pizza menu, then the Shopping list. */
async function basket(page,fr){
  await page.locator('[data-add-fillings]:visible').tap();
  for(const name of ['Margherita','Margherita','Diavola','Diavola']){
    const plus=page.getByRole('button',{name:new RegExp(`^\\+.*${name}`)}).first();
    if(!await plus.count())throw new Error('no + for '+name);
    await plus.scrollIntoViewIfNeeded();await plus.tap();await page.waitForTimeout(150);
  }
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.locator('.bh-bake-navigator-trigger').first().tap();
  await page.getByRole('navigation',{name:/^(Your bake|Votre fournée)$/}).locator('button').filter({hasText:/Liste de courses|Shopping/}).first().tap();
  await page.locator('[data-names-control]').waitFor();
}
async function country(page,label){
  await page.locator('[data-names-control]').tap();
  await page.locator('[data-names-options]').getByRole('button',{name:label,exact:true}).tap();
  await page.waitForTimeout(300);
}

const NAMES={
  en:{us:['Canned whole peeled tomatoes','Fresh mozzarella (ball)','Instant yeast (RapidRise or bread machine)'],uk:['Tinned plum tomatoes (whole or chopped)','Italian mozzarella ball','Fast action dried yeast'],france:['Tomates pelées en conserve','Mozzarella au lait de vache (boule)','Instant dry yeast'],singapore:['Canned whole peeled tomatoes','Fresh mozzarella ball','Instant dry yeast']},
  fr:{us:['Tomates pelées en conserve (canned whole peeled)','Mozzarella fraîche (fresh mozzarella)','Levure instantanée (instant yeast)'],uk:['Tomates pelées en boîte (tinned plum tomatoes)','Boule de mozzarella italienne','Levure sèche de boulanger (fast action)'],france:['Tomates pelées en conserve','Mozzarella au lait de vache (boule)','Levure de boulanger sèche instantanée'],singapore:['Tomates pelées en boîte (canned)','Boule de mozzarella fraîche','Levure sèche instantanée']},
};
const LABEL={us:['US','États-Unis'],uk:['UK','Royaume-Uni'],france:['France','France'],singapore:['Singapore','Singapour']};

for(const [lang,locale] of LANGS) test.describe(lang,()=>{
  test.use({locale});
  const fr=lang==='fr';

  test('1: the country renames the basket (US, UK, France, Singapore); ticks and amounts stay',async({page},info)=>{
    test.setTimeout(240000);
    await open(page,lang);await neapolitan(page,fr);await basket(page,fr);
    const w=info.project.name.replace(/\D/g,'');
    await country(page,LABEL.uk[fr?1:0]);
    const [tomUk,mozUk]=NAMES[lang].uk;
    const moz=page.locator(`button.bh-shopping-check[aria-label="${mozUk}"]:visible`);
    await expect(moz).toBeVisible();
    // Tick the mozzarella and read its amount; switching the country keeps both.
    await moz.tap();await expect(moz).toHaveAttribute('aria-checked','true');
    const amount=async name=>(await page.locator(`button.bh-shopping-check[aria-label="${name}"]:visible`).locator('xpath=following-sibling::span[@data-shop-buy]').innerText()).replace(/\s+/g,' ');
    const mozAmount=await amount(mozUk),tomAmount=await amount(tomUk);
    for(const place of ['us','uk','france','singapore']){
      await country(page,LABEL[place][fr?1:0]);
      const [tom,mo,yeast]=NAMES[lang][place];
      await expect(page.locator(`button.bh-shopping-check[aria-label="${tom}"]:visible`)).toBeVisible();
      await expect(page.locator(`button.bh-shopping-check[aria-label="${mo}"]:visible`)).toHaveAttribute('aria-checked','true');
      expect(await amount(mo)).toBe(mozAmount);expect(await amount(tom)).toBe(tomAmount);
      await expect(page.locator(`button.bh-shopping-check[aria-label="${yeast}"]:visible`)).toBeVisible();
      if(SHOTS)await page.screenshot({path:`${SHOTS}/basket-${place}-${lang}-${w}.png`,fullPage:true});
    }
  });

  test('2: the help sheet names the country’s national chains, then shop types (mozzarella and flour)',async({page},info)=>{
    test.setTimeout(240000);
    await open(page,lang);await neapolitan(page,fr);await basket(page,fr);
    const w=info.project.name.replace(/\D/g,'');
    await country(page,LABEL.uk[fr?1:0]);
    const mozUk=NAMES[lang].uk[1];
    await page.getByRole('button',{name:new RegExp(`· ${mozUk.replace(/[()]/g,'\\$&')}$`)}).tap();
    const sheet=page.locator('[data-shop-help]:visible');
    await expect(sheet).toHaveAccessibleName(mozUk);
    await expect(sheet.getByRole('heading',{level:1})).toHaveText(mozUk);
    await expect(sheet).toContainText(fr?'Tesco · Asda · Morrisons · Aldi · Lidl · Tout supermarché · Épicerie italienne':'Tesco · Asda · Morrisons · Aldi · Lidl · Any supermarket · Italian deli');
    if(SHOTS)await shotTop(page,`${SHOTS}/help-mozzarella-uk-${lang}-${w}.png`);
    // The sheet's own country select: France leads with the national chains, Grand Frais only after.
    await sheet.getByRole('combobox').selectOption('france');
    const fsShops=await sheet.locator('h2 + p, h2 ~ p').allInnerTexts();
    const line=fsShops.find(t=>t.startsWith('Carrefour'));
    expect(line).toBeTruthy();
    expect(line.indexOf('Grand Frais')).toBeGreaterThan(line.indexOf('Auchan'));
    await expect(sheet.getByRole('heading',{level:1})).toHaveText('Mozzarella au lait de vache (boule)');
    if(SHOTS)await shotTop(page,`${SHOTS}/help-mozzarella-france-${lang}-${w}.png`);
    await sheet.getByRole('button',{name:fr?'Retour aux courses':'Back to Shopping list'}).tap();
    // The dough's flour row opens the same sheet: France names its checked chains for 00 flour.
    await page.locator('[data-dough-help]').first().tap();
    await expect(page.locator('[data-shop-help]:visible')).toContainText(fr?'Carrefour · Intermarché · Auchan · Tout supermarché · Épicerie italienne · En ligne':'Carrefour · Intermarché · Auchan · Any supermarket · Italian deli · Online');
    if(SHOTS)await shotTop(page,`${SHOTS}/help-flour-france-${lang}-${w}.png`);
    await page.locator('[data-shop-help]:visible select').selectOption('singapore');
    await expect(page.locator('[data-shop-help]:visible')).toContainText(fr?'Farine à pain (riche en protéines)':'Bread flour (high protein)');
    if(SHOTS)await shotTop(page,`${SHOTS}/help-flour-singapore-${lang}-${w}.png`);
  });
});
