// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

// 24 Dec 2026, Thailand as a shopping country (CLAUDE.md, "Thailand"; owner: "Do add Thailand."): "Where you shop:
// Thailand" renames the basket with Thai shelf words in brackets (the UI stays English or French), the help sheet names
// the chains checked for each kind (Big C, Lotus's and Tops, found across the country, first; then Villa Market and
// Gourmet Market, mostly in Bangkok; then Makro's wholesale packs), and ticks and amounts stay across the switch.
// EN/FR at 320 and 390. Screenshots go to SHOTS when set.
// Round 114: no typed ▾: the chevron is drawn.
test.use({serviceWorkers:'block',timezoneId:'Asia/Bangkok'});
const ICT=s=>Date.parse(s+'+07:00');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const LANGS=[['fr','fr-FR'],['en','en-GB']];
const SHOTS=process.env.SHOTS;
/** The whole help sheet (its alternatives and where to look), not the page's sticky bars. */
const shotTop=async(page,file)=>{await page.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(200);await page.locator('[data-shop-help]:visible').screenshot({path:file});};
const esc=s=>s.replace(/[()]/g,'\\$&');

async function open(page,lang){
  await page.clock.install({time:new Date(ICT('2026-12-22T10:30'))});
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.addInitScript(()=>{if(sessionStorage.getItem('seeded'))return;sessionStorage.setItem('seeded','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');localStorage.setItem('bh_profile_v1',JSON.stringify({version:1,weekdayAsked:true}));});
  await page.goto(lang==='fr'?'/fr':'/');
}
/** Classic Neapolitan through Simple to its recipe, 4 balls, bake Fri 25 Dec 7:30pm (home's Pizza card, then the style). */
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
async function basket(page){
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
const row=(page,name)=>page.locator(`button.bh-shopping-check[aria-label="${name}"]:visible`);
const amount=async(page,name)=>(await row(page,name).locator('xpath=following-sibling::span[@data-shop-buy]').innerText()).replace(/\s+/g,' ');

// [tomatoes, mozzarella, yeast] as the list names them.
const NAMES={
  en:{uk:['Tinned plum tomatoes (whole or chopped)','Italian mozzarella ball','Fast action dried yeast'],thailand:['Canned whole peeled tomatoes (มะเขือเทศปอกเปลือก)','Fresh mozzarella ball','Instant dry yeast (ยีสต์สำเร็จรูป)']},
  fr:{uk:['Tomates pelées en boîte (tinned plum tomatoes)','Boule de mozzarella italienne','Levure sèche de boulanger (fast action)'],thailand:['Tomates pelées en boîte (มะเขือเทศปอกเปลือก)','Boule de mozzarella fraîche','Levure sèche instantanée (ยีสต์สำเร็จรูป)']},
};
const UK={en:'UK',fr:'Royaume-Uni'},TH={en:'Thailand',fr:'Thaïlande'};

for(const [lang,locale] of LANGS) test.describe(lang,()=>{
  test.use({locale});
  const fr=lang==='fr';

  test('1: Thailand renames the basket with its shelf words; ticks and amounts stay; the control is one line',async({page},info)=>{
    test.setTimeout(240000);
    await open(page,lang);await neapolitan(page,fr);await basket(page);
    const w=info.project.name.replace(/\D/g,'');
    await country(page,UK[lang]);
    const [tomUk,mozUk,yeastUk]=NAMES[lang].uk;
    await expect(row(page,yeastUk)).toBeVisible();
    await row(page,mozUk).tap();await expect(row(page,mozUk)).toHaveAttribute('aria-checked','true');
    const mozAmount=await amount(page,mozUk),tomAmount=await amount(page,tomUk);
    // Thailand is one of the options, in the page's language.
    await country(page,TH[lang]);
    const control=page.locator('[data-names-control]');
    await expect(control).toHaveText(fr?'Pays des courses\u202f: Thaïlande':'Where you shop: Thailand');
    const box=await control.boundingBox();
    expect(box.height).toBeLessThanOrEqual(46);
    expect(await control.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
    const [tom,moz,yeast]=NAMES[lang].thailand;
    await expect(row(page,tom)).toBeVisible();
    await expect(row(page,yeast)).toBeVisible();
    await expect(row(page,tomUk)).toHaveCount(0);
    // The tick and the amounts are the same bake's: a name change only.
    await expect(row(page,moz)).toHaveAttribute('aria-checked','true');
    expect(await amount(page,moz)).toBe(mozAmount);expect(await amount(page,tom)).toBe(tomAmount);
    // The choice is the menu's too (one setting).
    expect(await page.evaluate(()=>localStorage.getItem('bh_shopping_location'))).toBe('thailand');
    // Nothing on the list runs off the phone's width with the Thai words.
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
    if(SHOTS)await page.screenshot({path:`${SHOTS}/basket-thailand-${lang}-${w}.png`,fullPage:true});
  });

  test('2: the help sheet in Thailand: the chains across the country first, then Bangkok shops and Makro',async({page},info)=>{
    test.setTimeout(240000);
    await open(page,lang);await neapolitan(page,fr);await basket(page);
    const w=info.project.name.replace(/\D/g,'');
    await country(page,TH[lang]);
    const sheet=page.locator('[data-shop-help]:visible');
    const back=()=>sheet.getByRole('button',{name:fr?'Retour aux courses':'Back to Shopping list'}).tap();
    const [tom,moz]=NAMES[lang].thailand;
    // Mozzarella: Tops (across the country), then the Bangkok shops and Makro, then the shop types; block or shredded as the alternative.
    await page.getByRole('button',{name:new RegExp(`· ${esc(moz)}$`)}).tap();
    await expect(sheet.getByRole('heading',{level:1})).toHaveText(moz);
    await expect(sheet).toContainText(fr?'Tops · Villa Market (surtout Bangkok) · Gourmet Market (surtout Bangkok) · Makro (conditionnements de gros) · Épicerie de produits importés · En ligne':'Tops · Villa Market (mostly Bangkok) · Gourmet Market (mostly Bangkok) · Makro (wholesale packs) · Imported-food shop · Online');
    await expect(sheet).toContainText(fr?'Mozzarella en bloc ou râpée (มอสซาเรลล่าชีส)':'Mozzarella block or shredded (มอสซาเรลล่าชีส)');
    await expect(sheet.getByRole('combobox')).toHaveValue('thailand');
    if(SHOTS)await shotTop(page,`${SHOTS}/help-mozzarella-thailand-${lang}-${w}.png`);
    await back();
    // Tomatoes: the three chains found across the country lead.
    await page.getByRole('button',{name:new RegExp(`· ${esc(tom)}$`)}).tap();
    await expect(sheet).toContainText(fr?'Big C · Lotus’s · Tops · Villa Market (surtout Bangkok) · Makro (conditionnements de gros) · Tout supermarché · Épicerie de produits importés':'Big C · Lotus’s · Tops · Villa Market (mostly Bangkok) · Makro (wholesale packs) · Any supermarket · Imported-food shop');
    await back();
    // The dough's flour row: 00 flour at Tops and online, bread flour (แป้งขนมปัง) as the alternative.
    await page.locator('[data-dough-help]').first().tap();
    await expect(sheet).toContainText(fr?'Tops · Lazada (en ligne) · Magasin de fournitures de pâtisserie · Épicerie de produits importés · En ligne':'Tops · Lazada (online) · Baking supplier · Imported-food shop · Online');
    await expect(sheet).toContainText(fr?'Farine à pain (แป้งขนมปัง)':'Bread flour (แป้งขนมปัง)');
    if(SHOTS)await shotTop(page,`${SHOTS}/help-flour-thailand-${lang}-${w}.png`);
  });
});
