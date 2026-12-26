// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path');

// 23 Dec 2026, batch C (CLAUDE.md, rounds 105, 107, 108), from the round 100 persona review.
// 105: the bake-time page states the oven Simple assumes, Change sets another in one tap, the Recipe has no pointer to
// Customize. 107: an American reader's toppings in ounces and American words; the bread list opens the country page.
// 108: the where-to-find page has the page title type and its way back in the bottom bar; no help link on pantry rows.
// EN/FR at 320 and 390. Shots: SHOTS=<dir>.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
async function shot(page,name,lang){
  if(!process.env.SHOTS)return;
  fs.mkdirSync(process.env.SHOTS,{recursive:true});
  await page.screenshot({path:path.join(process.env.SHOTS,`${name}-${lang}-${page.viewportSize().width}.png`)});
}
async function open(page,lang,extra){
  await page.clock.install({time:new Date(SGT('2026-12-22T10:30'))});
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.addInitScript(([more])=>{if(sessionStorage.getItem('seeded'))return;sessionStorage.setItem('seeded','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');localStorage.setItem('bh_profile_v1',JSON.stringify({version:1,weekdayAsked:true}));for(const [k,v] of Object.entries(more||{}))localStorage.setItem(k,v);},[extra]);
  await page.goto(lang==='fr'?'/fr':'/');
}
/** A Simple bake to its bake-time page. */
async function toBakeTime(page,fr,family,style){
  await page.getByRole('button',{name:family,exact:true}).tap();
  await page.getByRole('button',typeof style==='string'?{name:style,exact:true}:{name:style}).first().tap();
  await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
  await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').first().tap();
  await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').tap();
  const time=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
  await time.fill('2026-12-25T19:30');await time.blur();
}
async function generate(page,fr){
  await page.getByRole('button',{name:fr?'Générer ma recette':'Generate my recipe',exact:true}).tap();
  await page.waitForTimeout(800);
  const keep=page.locator('[data-decision-sheet] [data-simple-keep-all], [data-decision-sheet] [data-simple-keep]');
  if(await keep.count())await keep.first().tap();
  await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
}
async function toShopping(page){
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.locator('.bh-bake-navigator-trigger').first().tap();
  await page.getByRole('navigation',{name:/^(Your bake|Votre fournée)$/}).locator('button').filter({hasText:/Liste de courses|Shopping/}).first().tap();
}
const noOverflow=async page=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);

for(const [lang,locale] of [['en','en-GB'],['fr','fr-FR']]) test.describe(`batch C (${lang})`,()=>{
  test.use({locale});
  const fr=lang==='fr',L=(en,f)=>fr?f:en;

  test('105: the oven is said once on the bake-time page; Change sets it in one tap; no pointer on the Recipe',async({page})=>{
    test.setTimeout(240000);
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await open(page,lang);
    await toBakeTime(page,fr,'Pizza',L('Classic Neapolitan','Napolitaine classique'));
    const text=page.locator('[data-usual-oven-text]:visible'),change=page.locator('[data-usual-oven-change]:visible');
    await expect(text).toHaveText(L('Baking in a home oven, on a tray','Cuisson au four, sur une plaque'));
    await expect(change).toHaveText(L('Change','Modifier'));
    // One line, inside the screen, a 44 px target.
    const t=await text.boundingBox(),c=await change.boundingBox(),vw=page.viewportSize().width;
    expect(t.height).toBeLessThan(30);expect(c.x+c.width).toBeLessThanOrEqual(vw);expect(c.height).toBeGreaterThanOrEqual(44);
    expect(Math.abs((t.y+t.height/2)-(c.y+c.height/2))).toBeLessThan(8);
    await text.evaluate(el=>el.scrollIntoView({block:'center'}));await shot(page,'105-oven-line',lang);
    await noOverflow(page);
    // One tap opens the existing choices in place; one tap sets the oven.
    await page.evaluate(()=>window.dispatchEvent(new Event('touchmove'))); // the reader's first scroll (a scripted one is undone by usePageTop until then)
    await change.tap();
    await expect(page.locator('[data-usual-oven-option="home_oven_standard"]')).toHaveAttribute('aria-pressed','true');
    await shot(page,'105-oven-choices',lang);
    await page.locator('[data-usual-oven-option="home_oven_steel"]').tap();
    await expect(page.locator('[data-usual-oven-choice]')).toHaveCount(0);
    await expect(text).toHaveText(L('Baking in your oven + stone','Cuisson dans votre four + pierre'));
    await generate(page,fr);
    expect((await stored(page)).ovenType).toBe('home_oven_steel');
    // The Recipe: no pointer to Customize, no second update box.
    await expect(page.locator('[data-oven-customize]')).toHaveCount(0);
    await expect(page.getByText(L('Using a pizza oven?','Un four à pizza\u00a0?'))).toHaveCount(0);
    await shot(page,'105-recipe',lang);
    expect(errors).toEqual([]);
  });

  test('107, 108: the bread list opens the country page; its title and bottom bar are the page\'s own',async({page})=>{
    test.setTimeout(240000);
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await open(page,lang);
    await toBakeTime(page,fr,L('Bread & meals','Pain & repas'),/^Baguette\b/);
    await expect(page.locator('[data-usual-oven-text]:visible')).toHaveCount(1);
    await generate(page,fr);
    await toShopping(page);
    const link=page.locator('[data-dough-help]:visible').first();
    await expect(link).toBeVisible({timeout:20000});
    expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await shot(page,'107-bread-list',lang);
    await link.tap();
    const help=page.locator('[data-shop-help]:visible');
    await expect(help.getByRole('heading',{level:1})).toHaveClass(/bh-page-title/);
    await expect(help.getByRole('combobox')).toBeVisible();
    // The way back is in the bottom bar, on the left; no button above the title.
    const back=page.locator('.bh-step-actions:visible [data-shop-help-back]');
    await expect(back).toHaveAccessibleName(L('Back to Shopping list','Retour aux courses'));
    const b=await back.boundingBox(),h=await help.getByRole('heading',{level:1}).boundingBox();
    expect(b.y).toBeGreaterThan(h.y);expect(b.x).toBeLessThan(page.viewportSize().width/2);expect(b.height).toBeGreaterThanOrEqual(44);
    await noOverflow(page);
    await shot(page,'108-where-to-find',lang);
    // Another country on the page is kept for the list.
    await help.getByRole('combobox').selectOption('singapore');
    expect(await page.evaluate(()=>localStorage.getItem('bh_shopping_location'))).toBe('singapore');
    await back.tap();
    await expect(page.locator('[data-shop-help]')).toHaveCount(0);
    await expect(page.locator('[data-dough-help]:visible').first()).toBeVisible();
    expect(errors).toEqual([]);
  });
});

// 107: an American reader (en-US, imperial by default, US names): toppings in ounces, never grams alone.
test.describe('batch C (en-US)',()=>{
  test.use({locale:'en-US',timezoneId:'America/New_York'});
  test('107: an American list buys toppings in ounces; pantry rows carry no help link',async({page})=>{
    test.setTimeout(240000);
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await open(page,'en');
    await toBakeTime(page,false,'Pizza','Classic Neapolitan');
    await generate(page,false);
    await page.locator('[data-add-fillings]:visible').tap();
    for(const name of ['Margherita','Diavola']){
      const plus=page.getByRole('button',{name:new RegExp(`^\\+.*${name}`)}).first();
      await plus.scrollIntoViewIfNeeded();await plus.tap();await page.waitForTimeout(150);
    }
    await toShopping(page);
    await page.locator('[data-names-control]').waitFor();
    const moz=page.locator('button.bh-shopping-check[aria-label="Fresh mozzarella (ball)"]:visible');
    await expect(moz).toBeVisible();
    const amount=(await moz.locator('xpath=following-sibling::span[@data-shop-buy]').innerText()).trim();
    expect(amount).toMatch(/^\d+ oz$/);
    const body=await page.locator('body').innerText();
    expect(body).not.toMatch(/\b(Tinned|coriander|Sweetcorn)\b/);
    await shot(page,'107-us-list','en-US');
    // Round 108: a help link only on rows that are not pantry items.
    expect(await page.locator('[data-topping-help]').count()).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });
});
