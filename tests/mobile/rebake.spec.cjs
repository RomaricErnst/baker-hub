const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
// Round 114: one bar: the section's button in the header.

// Bake again from My bakes: the kitchen is asked again, then the scheduler opens
// on the shifted bake (a week later), not the previous bake's times, and the
// recipe can be generated.
const journal=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_journal_v1')||'[]'));
const local=(page,days,h)=>page.evaluate(([days,h])=>{const d=new Date();d.setDate(d.getDate()+days);d.setHours(h,0,0,0);return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16);},[days,h]);

for(const mode of ['simple','custom'])test(`${mode}: bake again opens the next week's bake and generates it`,async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog',d=>d.accept());
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.goto('/');
 await page.getByRole('button',{name:'Pizza',exact:true}).tap();
 await page.getByRole('button',{name:'Classic Neapolitan',exact:true}).tap();
 await page.locator('.bh-style-confirm').getByRole('button',{name:/^Quantity →$/}).tap();
 const quantity=page.getByLabel('Number of pizzas',{exact:true});
 await quantity.fill('4');await quantity.blur();
 await page.locator('.bh-step-actions:visible').locator('[data-bh-forward]:visible').tap();
 if(await page.locator('[data-kitchen-slider]:visible').count())await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').tap();
 const bakeDate=page.getByLabel('Bake date and time',{exact:true});
 await bakeDate.fill(await local(page,2,19));await bakeDate.blur();
 await page.getByRole('button',{name:'Generate my recipe',exact:true}).tap();
 await expect.poll(async()=>(await journal(page)).length).toBe(1);
 const [first]=await journal(page);
 if(mode==='custom'){
  // Make it a Custom bake: the saved session says so.
  await page.evaluate(id=>{const all=JSON.parse(localStorage.getItem('bh_journal_v1'));all[0].session.tab='custom';localStorage.setItem('bh_journal_v1',JSON.stringify(all));},first.id);
 }
 // Bake again is offered once the bake is behind (round 20, item 7): it was baked yesterday evening.
 const yesterday=await local(page,-1,19);
 await page.evaluate(([id,v])=>{const all=JSON.parse(localStorage.getItem('bh_journal_v1'));for(const e of all)if(e.id===id)e.eatTime=+new Date(v);localStorage.setItem('bh_journal_v1',JSON.stringify(all));},[first.id,yesterday]);
 await page.getByRole('button',{name:'Menu',exact:true}).tap();
 await page.getByRole('button',{name:'My bakes',exact:true}).tap();
 await page.locator(`#bakerhub-menu [data-journal-entry="${first.id}"]`).tap();
 await page.getByRole('dialog',{name:'Bake journal entry'}).getByRole('button',{name:/^Bake again next week/}).tap();
 const nextWeek=await local(page,9,19); // the draft's own bake, a week on
 // A Customized bake opens on its bake time, then Create my recipe (20 Nov 2026 round 6, A13); round 34: the kitchen
 // temperature first, last week's value as its preset.
 if(mode==='custom'){await expect(page.locator('.bh-bake-navigator-trigger').first()).toContainText('Kitchen');await expect(page.locator('[data-last-kitchen]')).toHaveText(/^Last time: \d+\s?°C$/);
  await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').tap();
  await expect(page.locator('.bh-bake-navigator-trigger').first()).toContainText('Bake time');await expect(page.getByLabel('Number of pizzas',{exact:true})).toHaveCount(0);return expect(errors).toEqual([]);}
 // Bake again opens on how much (18 Nov 2026 retention round 3); the kitchen follows, then the bake time.
 await expect(page.getByLabel('Number of pizzas',{exact:true})).toBeVisible();
 await page.locator('.bh-step-actions:visible [data-bh-forward]:visible, .bh-batch-actions:visible [data-bh-forward]:visible').first().tap();
 const kitchen=page.locator('[data-kitchen-slider]:visible');
 await expect(kitchen.or(page.getByLabel('Bake date and time',{exact:true})).first()).toBeVisible();
 if(await kitchen.count())await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').tap();
 await expect(page.getByLabel('Bake date and time',{exact:true})).toHaveValue(nextWeek);
 await expect(page.getByText('Adjust the plan above to continue.')).toHaveCount(0);
 await page.getByRole('button',{name:'Generate my recipe',exact:true}).tap();
 await expect.poll(async()=>(await journal(page)).length).toBe(2);
 const want=await page.evaluate(v=>+new Date(v),nextWeek);
 await expect.poll(()=>page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('bh_session_v1')||'null');return s&&s.recipeGenerated?+new Date(s.eatTime):null;})).toBe(want);
 await expect(page.locator('[data-recipe-plan]')).toBeVisible();
 expect(errors).toEqual([]);
});
