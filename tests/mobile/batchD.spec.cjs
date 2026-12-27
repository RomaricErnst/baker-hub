// @ts-check
const {test,expect:strict}=require('../../.ci-tools/node_modules/@playwright/test');
// SHOTS_ONLY=1 (the before shots, against the build before this batch): the checks do not stop the walk.
const expect=process.env.SHOTS_ONLY?strict.configure({soft:true}):strict;
const {HOME_RESUME}=require('./home-entry.cjs');
const fs=require('node:fs'),path=require('node:path');

// 24 Dec 2026, batch D (CLAUDE.md, "Batch D": round 106 and leftovers).
// A: New York balls leave the fridge 2 h 15 before the bake at 22 °C (was about 4 h), and the take-out step says until
//    when they stay good to stretch. B: the single feed of a fridge starter states its readiness sign; a plan with two
//    feeds keeps its own line. C: a levain dough shaped after the fridge in a cool kitchen gets the rise check; a warm
//    kitchen does not. E1: before a choice the shopping country is the time zone's, else the language's. E2: the
//    imperial salt row never splits a number from its unit. EN/FR at 320 and 390. Shots: SHOTS=<dir>.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const fixture=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
async function shot(page,name,lang){
  if(!process.env.SHOTS)return;
  fs.mkdirSync(process.env.SHOTS,{recursive:true});
  await page.screenshot({path:path.join(process.env.SHOTS,`${name}-${lang}-${page.viewportSize().width}.png`)});
}
async function fresh(page,lang,at='2026-12-22T10:30'){
  await page.clock.install({time:new Date(SGT(at))});
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.addInitScript(()=>{if(sessionStorage.getItem('seeded'))return;sessionStorage.setItem('seeded','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');localStorage.setItem('bh_profile_v1',JSON.stringify({version:1,weekdayAsked:true}));});
  await page.goto(lang==='fr'?'/fr':'/');
}
async function boot(page,{at,lang,state}){
  await page.clock.install({time:new Date(at)});
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.addInitScript(([st])=>{if(location.protocol==='about:'||localStorage.getItem('bh_session_v1'))return;localStorage.setItem('bh_pointers_v1','all');for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},[state]);
  await page.goto(lang==='fr'?'/fr':'/');
  const res=page.locator(HOME_RESUME).first();
  await expect(res.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:20000});
  if(await res.isVisible().catch(()=>false))await res.tap();
  await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:20000});
}
async function toBakeTime(page,fr,family,style,when='2026-12-25T19:30'){
  await page.getByRole('button',{name:family}).first().tap();
  await page.getByRole('button',{name:style}).first().tap();
  await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
  await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').first().tap();
  await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').tap();
  const time=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
  await time.fill(when);await time.blur();
}
async function generate(page,fr){
  await page.getByRole('button',{name:fr?'Générer ma recette':'Generate my recipe',exact:true}).tap();
  await page.waitForTimeout(800);
  const keep=page.locator('[data-decision-sheet] [data-simple-keep-all], [data-decision-sheet] [data-simple-keep]');
  if(await keep.count())await keep.first().tap();
  await expect.poll(async()=>(await stored(page))?.recipeGenerated,{timeout:60000}).toBe(true);
}
async function toSection(page,re){
  await page.evaluate(()=>window.scrollTo(0,0));
  const t=page.locator('.bh-bake-navigator-trigger').first();
  if(await t.getAttribute('aria-expanded')!=='true')await t.tap();
  await page.getByRole('dialog').getByRole('button',{name:re}).first().tap();await page.waitForTimeout(600);
}
const step=page=>page.locator('section[data-guide-step]:visible');
async function openStep(page,re){
  await page.locator('[data-all-steps]:visible').first().tap();
  const sheet=page.locator('[data-all-steps-sheet]');await expect(sheet).toBeVisible();
  await sheet.locator('[data-sheet-row]').filter({hasText:re}).first().tap();await page.waitForTimeout(400);
}
const noOverflow=async page=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
const SIGN={en:'Ready when it has doubled and domes. Still flat at mixing time? Feed it once more and wait for the dome.',
  fr:'Prêt quand il a doublé et forme un dôme. Encore plat à l’heure du pétrissage\u00a0? Rafraîchissez-le une fois de plus et attendez le dôme.'};
// Round 113: the line names a shaping time the plan holds (within two hours of the take-out, the bake unmoved), where it
// said "1 to 2 h before shaping" whatever the plan's times.
const CHECK={en:/Not risen by about half\? Leave it out and shape at \d{1,2}:(?:00|15|30|45)[ap]m\./,
  fr:/La pâte n’a pas gonflé de moitié\u00a0\? Laissez-la dehors et façonnez à \d{1,2}h(?:00|15|30|45)\./};

for(const [lang,locale] of [['en','en-GB'],['fr','fr-FR']]) test.describe(`batch D (${lang})`,()=>{
  test.use({locale});
  const fr=lang==='fr',L=(en,f)=>fr?f:en;

  test('A, D: New York balls come out 2 h 15 before the bake at 22 °C and say until when they stay good',async({page})=>{
    test.setTimeout(180000);
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await fresh(page,lang);
    await toBakeTime(page,fr,/^Pizza/,L(/^New York pizza/,/^Pizza new-yorkaise/));
    await generate(page,fr);
    const s=await stored(page);
    expect(s.kitchenTemp).toBe(22);
    await toSection(page,fr?/^Préparation/:/^Preparation/);
    await openStep(page,L(/Take the dough out of the fridge/,/Sortir les pâtons/));
    // Bake Fri 7:30pm: out at 5:15pm (the generic bounds gave 3:30pm), good to stretch until 8:30pm (3 h 15 at 22 °C).
    await expect(step(page).first()).toContainText(L('5:15pm','17h15'));
    await expect(step(page).first()).toContainText(L('2 h 15','2 h 15'));
    const wait=step(page).first().locator('[data-balls-wait="use-by"]');
    await expect(wait).toHaveText(L('The balls stay good to stretch until 8:30pm.','Les pâtons restent bons à étaler jusqu’à 20h30.'));
    expect((await wait.boundingBox())?.height??0).toBeLessThan(page.viewportSize().width===320?72:48);
    await noOverflow(page);
    await shot(page,'A-ny-takeout',lang);
    expect(errors).toEqual([]);
  });

  test('B: the one feed of a fridge starter states its readiness sign; a plan with two feeds keeps its line',async({page})=>{
    test.setTimeout(120000);
    // r52: a fridge starter taken out and fed once (the levain build) before the mix.
    await boot(page,{at:SGT('2026-12-10T12:00'),lang,state:fixture('r52-singapore-levain.json')});
    await toSection(page,fr?/^Préparation/:/^Preparation/);
    await openStep(page,L(/Final feed/,/Rafraîchi final/));
    await expect(step(page).first()).toContainText(SIGN[lang]);
    await expect(step(page).first()).not.toContainText(L('Has the starter risen and filled with bubbles?','Le levain a-t-il monté et fait des bulles ?'));
    await expect(step(page).first().locator('[data-starter-states]')).toBeVisible();
    await noOverflow(page);
    await shot(page,'B-single-feed',lang);
    // C: the same bake at 30 °C, its warm bulk run in full: shaped after the fridge, no rise check.
    await openStep(page,L(/Shape the loaf/,/Façonner/));
    await expect(step(page).first()).toContainText(L('Take the dough out of the fridge.','Sortez la pâte du réfrigérateur.'));
    await expect(step(page).first()).not.toContainText(CHECK[lang]);
  });

  test('B, C: two feeds keep their own line; the rise check shows only for a levain dough shaped after the fridge in a cool kitchen',async({page})=>{
    test.setTimeout(120000);
    // Priya, 19 °C, fridge starter with a revival feed and a final feed.
    await boot(page,{at:SGT('2026-11-19T12:00'),lang,state:fixture('priya-levain-tue.json')});
    await toSection(page,fr?/^Préparation/:/^Preparation/);
    await openStep(page,L(/Final feed/,/Rafraîchi final/));
    await expect(step(page).first()).not.toContainText(SIGN[lang]);
    await expect(step(page).first()).toContainText(L('Has the starter risen and filled with bubbles?','Le levain a-t-il monté et fait des bulles ?'));
    // Her dough goes into the fridge in one piece and is shaped as it comes out, in a 19 °C kitchen. In this device's time
    // zone the two hours after the take-out are in her busy time: no rise check (round 113: the line names a time the plan
    // holds, or is not there; tests/mobile/round113c.spec.cjs has it).
    await openStep(page,L(/Shape the loaf/,/Façonner/));
    await expect(step(page).first()).toContainText(L('Take the dough out of the fridge.','Sortez la pâte du réfrigérateur.'));
    await expect(step(page).first()).not.toContainText(CHECK[lang]);
    await noOverflow(page);
    await shot(page,'C-cool-shaping',lang);
  });
});

// E1: before a choice, the country is where the device is. These contexts opt out of the suite's shared default
// (playwright.mobile.config.cjs: the suite's readers shop where their language says) to read the app's own rule.
for(const [locale,zone,place,label] of [['fr-FR','Asia/Ho_Chi_Minh','vietnam','Vietnam'],['fr-FR','Europe/Paris','france','France'],['en-US','America/New_York','us','US'],['en-GB','Europe/London','uk','UK'],['en-GB','Asia/Bangkok','thailand',null],['fr-FR','Asia/Tokyo','france','France']])
test.describe(`batch D E1 (${locale} in ${zone})`,()=>{
  test.use({locale,timezoneId:zone});
  test(`shops in ${place} before any choice; a choice wins`,async({page})=>{
    const fr=locale.startsWith('fr');
    await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
    await page.addInitScript(()=>{window.__bhShopByZone=true;if(sessionStorage.getItem('seeded'))return;sessionStorage.setItem('seeded','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');});
    await page.goto(fr?'/fr':'/');
    await page.getByRole('button',{name:'Menu',exact:true}).tap();
    await page.getByRole('button',{name:fr?'Langue et unités':'Language & units',exact:true}).tap();
    const select=page.getByLabel(fr?/Pays des courses/:/Where you shop/).first();
    await expect(select).toHaveValue(place);
    expect(await page.evaluate(()=>localStorage.getItem('bh_shopping_location'))).toBeNull();
    // A choice the baker makes is kept over the place.
    await select.selectOption('singapore');
    await page.reload();
    expect(await page.evaluate(()=>localStorage.getItem('bh_shopping_location'))).toBe('singapore');
    void label;
  });
});

// E2: the imperial salt row on the shopping list (en-US starts in imperial).
test.describe('batch D E2 (en-US)',()=>{
  test.use({locale:'en-US',timezoneId:'America/New_York'});
  test('the salt amount keeps each number with its unit and the row fits',async({page})=>{
    test.setTimeout(180000);
    await fresh(page,'en');
    await toBakeTime(page,false,/^Pizza/,/^Classic Neapolitan/);
    await generate(page,false);
    await toSection(page,/Shopping/);
    const salt=page.locator('button.bh-shopping-check[aria-label="Table salt"]:visible');
    await expect(salt).toBeVisible();
    const amount=salt.locator('xpath=following-sibling::span[@data-shop-buy]');
    const text=await amount.innerText();
    expect(text).toMatch(/^[\d ⅛¼⅜½⅝¾⅞]+\u00a0tsp · \d+\u00a0g$/);
    // Two lines at most (it may break at the dot), never a lone "g".
    const box=await amount.boundingBox();expect(box.height).toBeLessThanOrEqual(52);
    await noOverflow(page);
    await shot(page,'E2-salt','en-US');
  });
});
