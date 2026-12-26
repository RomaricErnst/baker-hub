const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

// Romaric, 13 Nov 2026: the Pizzas page opens on one question and one line, then search, filters
// and pizzas. The style is the first filter chip, the pool size sits in the search field, the
// results count shows only while filtering, "Create my own pizza" sits above the first pizza, and
// "See my selection" under the title opens the selection sheet; the tally sits in the Your bake bar.
// Round 114: no glyphs (a drawn arrow says "opens here").
test.use({timezoneId:'Asia/Singapore'});

for(const fr of [false,true])test(`${fr?'fr':'en'}: Pizzas page, first visit to a chosen pizza`,async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 const L=(en,f)=>fr?f:en;
 await page.goto(fr?'/fr':'/');
 await page.getByRole('button',{name:'Pizza',exact:true}).tap();
 await page.getByRole('button',{name:L('Classic Neapolitan','Napolitaine classique'),exact:true}).tap();
 await page.locator('.bh-style-confirm').getByRole('button',{name:L(/^Quantity →$/,/^Quantité →$/)}).tap();
 await page.locator('.bh-step-actions:visible [data-bh-forward]:visible, .bh-batch-actions:visible [data-bh-forward]:visible').first().tap();
 const k=page.locator('[data-kitchen-slider]:visible');if(await k.count())await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').tap();
 const time=page.getByLabel(L('Bake date and time','Date et heure de cuisson'),{exact:true});
 await time.focus();await time.blur();
 await page.locator('[data-generate-recipe]').tap();
 await expect(page.locator('.bh-navigator-current')).toContainText(L('Recipe','Recette'));

 // The section is named for what the baker picks.
 await page.locator('[data-add-fillings]:visible').tap();
 await expect(page.locator('.bh-navigator-current')).toContainText(/Pizzas|Pizza menu|Carte des pizzas/);
 await expect(page.getByRole('heading',{level:1})).toHaveText(L('Choose 4 pizzas','Choisissez 4 pizzas')); // round 68 (06)
 // No bake summary block, no "suited to" bar, no "Showing N".
 await expect(page.locator('.bh-bake-context')).toHaveCount(0);
 await expect(page.getByText(L(/^Pizzas suited to/,/^Pizzas adaptées à/))).toHaveCount(0);
 await expect(page.locator('[data-results-count]')).toHaveCount(0);
 await expect(page.locator('[data-pizza-count]')).toHaveCount(0); // round 68 (06): the heading says it until a pizza is picked
 await expect(page.getByRole('searchbox')).toHaveAttribute('placeholder',L(/^Search \d+ pizzas or an ingredient…$/,/^Rechercher parmi \d+ pizzas ou un ingrédient…$/));
 await expect(page.locator('[data-style-chip]')).toHaveText(L(/^Neapolitan\s*$/,/^Napolitaine\s*$/));
 await expect(page.locator('[data-create-pizza]')).toHaveText(L('+ Create','+ Créer')); // round 68 (06): in the heading row
 await expect(page.locator('[data-create-pizza]')).toHaveAccessibleName(L('Create my own pizza','Créer ma pizza'));

 // Choosing one turns the line into a tally; its link opens the selection sheet.
 const card=page.getByRole('group',{name:/^Margherita(?: · \d+)?$/});
 await card.getByRole('button',{name:/^\+/}).tap();
 // The tally rides in the sticky Your bake bar (25 Nov 2026): one place, in view at every scroll position.
 await expect(page.locator('[data-navigator-bake]')).toHaveText(L('1 of 4 chosen','1 sur 4 choisie'));
 await expect(page.locator('[data-pizzas-head] h1')).toHaveText(L('1 of 4 chosen','1 sur 4 choisie')); // the title says it too, with the selection and the number under it
 await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
 await expect(page.locator('[data-navigator-bake]')).toBeInViewport();
 await page.evaluate(()=>window.scrollTo(0,0));
 await page.locator('[data-see-selection]').tap();
 await expect(page.getByRole('dialog').filter({hasText:'Margherita'})).toBeVisible();

 // A search shows the results count with a way to clear it.
 await page.keyboard.press('Escape');
 expect(errors).toEqual([]);
});
