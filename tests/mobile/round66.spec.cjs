// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →
const fs=require('node:fs'),path=require('node:path');

// 16 Dec 2026 round 66 (CLAUDE.md, round 66, T2): Dana (Denver) planned a pain au levain for Sat 10:00 (mix Fri 7:15pm,
// final feed Fri 7:30am at 1:2:2; fixture `r66-dana-loaf.json`, her loaf saved with its steps). A sourdough pizza for
// Sat 7:00pm planned beside it shares that feed: mix Fri 7:00pm, no feed of its own before it; both starter cards say
// the one feed with both amounts, the jar's earlier feeds with the same amounts, and where each levain goes. EN in full,
// FR smoke; 320 and 390 (projects).
test.use({serviceWorkers:'block',timezoneId:'America/Denver'});
test.setTimeout(240000);
const fixture=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','r66-dana-loaf.json'),'utf8'));
// Round 115 (A2): her loaf's saved levain as today's rule saves it, 22.5 % at 20 °C (it was 85 g, 17 %, for a feed 11 h 45
// before the mix). A bake saved before is brought up to date when it is next opened.
for(const key of ['bh_session_v1','bh_journal_v1']){const v=JSON.parse(fixture[key]);for(const s of Array.isArray(v)?v.map(e=>e.session):[v])if(s.levainNeed)s.levainNeed={mid:115,max:127};fixture[key]=JSON.stringify(v);}
async function open(page,lang){
 await page.clock.install({time:new Date('2026-12-21T20:05:00-07:00')});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(st=>{if(location.protocol==='about:'||localStorage.getItem('bh_journal_v1'))return;for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},fixture);
 await page.goto(lang==='fr'?'/fr':'/');
}
async function planPizza(page){
 const family=page.getByRole('button',{name:/^Pizza/}).first();
 await expect(family).toBeVisible({timeout:60000});
 await family.tap();
 await page.getByRole('button',{name:'Sourdough pizza'}).tap();
 await page.getByRole('button',{name:'Quantity →'}).tap();
 await page.getByRole('button',{name:'Kitchen →'}).tap();
 const t=page.getByLabel('Temperature where the dough rests');
 await t.evaluate(e=>{const s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;s.call(e,'20');e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));});
 // A second sourdough bake takes the first bake's starter answer (round 23): no starter question.
 await page.getByRole('button',{name:'Bake time →'}).tap();
 const dt=page.getByLabel('Bake date and time');
 await dt.fill('2026-12-26T19:00');await dt.dispatchEvent('change');await dt.evaluate(e=>e.blur());
 await expect(page.locator('[data-other-bake-busy]').first()).toContainText(/Fri 6:30–6:45pm, 7:15–7:30pm, 7:45–8:00pm/,{timeout:60000});
 await page.getByRole('button',{name:/^Generate my recipe/}).tap();
}
async function starterCard(page){
 const prep=page.getByText(/^(Prepare the starter|Préparer le levain)$/).first();
 await expect(prep).toBeVisible({timeout:60000});
 await prep.scrollIntoViewIfNeeded();await prep.tap();
 await expect(page.locator('[data-starter-amount]:visible').first()).toBeVisible();
 // WebKit's innerText ends a CSS grid with a line break (CI combo4, iPhone 390): trimmed.
 return {amount:(await page.locator('[data-starter-amount]:visible').first().innerText()).trim(),lines:await page.locator('[data-starter-feed-line]:visible').allInnerTexts()};
}
test('en: the pizza shares the loaf\'s final feed; both cards say one feed, one amount per feed',async({page})=>{
 await open(page,'en');
 await planPizza(page);
 const plan=page.locator('[data-recipe-plan]:visible');
 await expect(plan).toBeVisible({timeout:60000});
 const keys=await plan.locator('li[data-key-time]').allInnerTexts();
 const flat=keys.map(k=>k.replace(/\s+/g,' '));
 expect(flat.some(k=>/^Fri 7:30am Final feed/.test(k)),flat.join(' / ')).toBe(true);
 expect(flat.filter(k=>/Feed the starter/.test(k)).length).toBe(2);
 expect(flat.some(k=>/^7:00pm Start Dough/.test(k)),flat.join(' / ')).toBe(true);
 expect(flat.join(' ')).not.toMatch(/Intermediate|Last feed before mixing/);
 const pizza=await starterCard(page);
 // Round 69 (04): the shared feed's parts, then where it goes, each dough by its oven time, then the jar.
 expect(pizza.amount.replace(/\s+/g,' ')).toMatch(/^10:00am loaf \d+ g 7:00pm pizzas \d+ g Keep in the jar \d+ g$/);
 expect(pizza.lines.at(-1)).toMatch(/^1:2:2 · \d+ g starter, \d+ g flour, \d+ g water$/);
 await expect(page.locator('[data-jar-clash]')).toHaveCount(0);
 // The loaf: the same feeds with the same amounts, the same shared line.
 await page.getByRole('button',{name:'Menu',exact:true}).tap();
 await page.getByRole('button',{name:/My bakes/}).first().tap();
 await page.getByRole('button',{name:/sourdough loaf/i}).first().tap(); // round 68 (07): "1 sourdough loaf" after the day
 const resume=page.getByRole('button',{name:/^(Open|Resume|Continue)/}).first(); // the bake's own sheet (round 94 left it)
 if(await resume.isVisible().catch(()=>false))await resume.tap();
 const loaf=await starterCard(page);
 expect(loaf.amount).toBe(pizza.amount); // round 69 (04): the same destinations on both cards
 expect(loaf.lines).toEqual(pizza.lines);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
});
test('fr: the shared feed in French',async({page})=>{
 await open(page,'en');
 await planPizza(page);
 await expect(page.locator('[data-recipe-plan]:visible')).toBeVisible({timeout:60000});
 await page.goto('/fr');
 // Round 94: the bake's card or row names it after its step ("… · Pizza au levain · …"); a plan beyond 12 h is in My bakes.
 const row=page.locator('[data-live-bake][aria-label*="Pizza au levain"]').first();
 await expect(row.or(page.locator('[data-home-more]')).first()).toBeVisible({timeout:60000});
 if(await row.count())await row.tap();
 else{await page.getByRole('button',{name:'Menu',exact:true}).tap();await page.locator('#bakerhub-menu').getByRole('button',{name:'Mes fournées',exact:true}).tap();await page.getByRole('button',{name:/pizza au levain/i}).first().tap();await page.getByRole('dialog').getByRole('button',{name:'Ouvrir ma fournée',exact:true}).tap();}
 // Round 68 (02): a home row opens its step in Preparation; the starter card is on the Recipe.
 await page.locator('.bh-bake-navigator-trigger').first().tap();await page.getByRole('dialog').getByRole('button',{name:/^Recette/}).first().tap();
 const card=await starterCard(page);
 expect(card.amount.replace(/\s+/g,' ')).toMatch(/^Pain de 10h00 \d+ g Pizzas de 19h00 \d+ g Reste dans le bocal \d+ g$/); // round 69 (04)
 expect(card.lines.at(-1)).toMatch(/^1:2:2 · \d+ g de levain, \d+ g de farine, \d+ g d’eau$/);
});
