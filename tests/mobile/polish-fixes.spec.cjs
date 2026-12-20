const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

// 14 Nov 2026 polish audit: a preferment that cannot be ready before the bake is said so on its
// own step, with what fits instead (never a plan starting in the past); the yeast's weighing help
// opens full width under its row; planned times read on the 15-minute grid.
test.use({timezoneId:'Asia/Singapore'});
const fwd=page=>page.locator('.bh-step-actions:visible [data-bh-forward]:visible, .bh-batch-actions:visible [data-bh-forward]:visible').first();
async function start(page,count){
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.goto('/');
 await page.getByRole('button',{name:'Pizza',exact:true}).tap();
 await page.getByRole('button',{name:'Classic Neapolitan',exact:true}).tap();
 await page.locator('.bh-style-confirm').getByRole('button',{name:/^Quantity →$/}).tap();
 if(count){const q=page.getByLabel('Number of pizzas',{exact:true});await q.fill(String(count));await q.blur();}
 await fwd(page).tap();
 const k=page.locator('[data-kitchen-slider]:visible');if(await k.count())await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').tap();
}

test('a biga that cannot be ready offers direct dough or a later bake',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await start(page);
 const time=page.getByLabel('Bake date and time',{exact:true});
 // About eight hours ahead, written in the page's time zone (the runner may be in UTC).
 const local=new Date(Date.now()+8*3600000).toLocaleString('sv-SE',{timeZone:'Asia/Singapore'}).slice(0,13);
 await time.fill(`${local.replace(' ','T')}:00`);await time.blur();
 await page.locator('[data-customize-link]').evaluate(b=>b.click());
 for(let i=0;i<8&&!(await page.locator('#step-8:visible').count());i++){
  if(await fwd(page).isDisabled()){
   const flour=page.getByText('Caputo Pizzeria',{exact:true}).filter({visible:true});
   if(await flour.count())await flour.first().tap();
   else await page.locator('[id^="step-"]:visible [role="button"][aria-pressed]').first().tap();
  }
  await fwd(page).tap();
 }
 await page.getByRole('button',{name:/^Biga/}).filter({visible:true}).first().tap();
 const note=page.locator('[data-preferment-too-close]');
 // Round 23 (item 9): the hours are named where they go (the biga, then the dough), and the way on stays open in
 // setup (the bake time's sheet asks the clash once).
 await expect(note).toContainText(/^(A biga needs about \d+\s?h|The biga (in the fridge|in a cool spot) \(\d+\s?h\), then the dough \(\d+\s?h\): about \d+\s?h) before baking; your bake is in \d+\s?h\./);
 await expect(fwd(page)).toBeEnabled();
 await note.locator('[data-preferment-fallback="none"]').tap();
 await expect(note).toHaveCount(0);
 await expect(fwd(page)).toBeEnabled();
 expect(errors).toEqual([]);
});

test('the weighing help opens under the yeast row, at full width',async({page})=>{
 // Two pizzas keep the yeast under 1 g, where the help is offered (yeast model: four now take about 1 g).
 await start(page,2);
 const time=page.getByLabel('Bake date and time',{exact:true});await time.focus();await time.blur();
 await page.locator('[data-generate-recipe]').tap();
 // Round 42 (5): the yeast row's "?" (How to measure the yeast) opens the help under the row.
 const help=page.getByRole('button',{name:'How to measure the yeast',exact:true}).filter({visible:true}).first();
 await help.tap();
 await expect(help).toHaveAttribute('aria-expanded','true');
 const note=page.locator('[data-yeast-help-body]:visible [data-weigh-note]').first();
 await expect(note).toBeVisible();
 // Round 88: the ingredients sit in a card (16 px inside), so "full width" is the card's inner width, not the viewport's
 // (254 px at 320, under 0.8 × 320).
 const box=await note.boundingBox(),inner=await page.locator('[data-ingredient-card]:visible').first().evaluate(e=>e.clientWidth-32);
 expect(box.width).toBeGreaterThan(inner*0.9);
 // Your plan: every time on the quarter hour.
 const times=await page.locator('[data-recipe-plan-steps] [data-plan-time]').allTextContents(); // round 43: the time cell of each row
 for(const t of times.filter(Boolean))expect(t).toMatch(/:(00|15|30|45)(am|pm)/);
});
