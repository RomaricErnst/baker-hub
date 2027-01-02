const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
// Round 140 (31 Dec 2026): the same answers give the same plan (sleep off, then on again); a bread shaped late is told once.
test.use({timezoneId:'Asia/Singapore'});
const at=t=>new Date(`2027-01-${t}:00+08:00`);
async function open(page,fr,family,style,now,eat){
 await page.clock.setFixedTime(at(now));await page.goto(fr?'/fr':'/');
 await page.locator('button:visible').filter({hasText:family}).first().tap();
 await page.locator('button:visible').filter({hasText:style}).first().tap();
 const when=page.locator('input[type=datetime-local]:visible').first();
 for(let i=0;i<6&&!await when.count();i++){await page.locator('[data-bh-forward]:visible').first().tap();await page.waitForTimeout(900);}
 await when.fill(`2027-01-${eat}`);await when.blur();
}
const start=page=>page.evaluate(()=>+new Date(JSON.parse(localStorage.getItem('bh_session_v1')||'{}').startTime));
for(const [name,family,style,now,eat,first] of [['a brioche',/^\s*Bread/,/^\s*Brioche(?!s)/,'16T10:00','17T09:00','16T16:45'],['a Neapolitan pizza',/^\s*Pizza/,/^\s*Classic Neapolitan/,'15T21:00','16T19:00','15T21:15']])
test(`sleep off, then on again: ${name} keeps its plan`,async({page})=>{
 await open(page,false,family,style,now,eat);
 await expect.poll(()=>start(page),{timeout:20000}).toBe(+at(first));
 const sleep=page.locator('[data-busy-chip="sleep"]:visible').first();await expect(sleep).toHaveAttribute('aria-pressed','true');
 await sleep.tap();await expect(sleep).toHaveAttribute('aria-pressed','false');await page.waitForTimeout(2500);
 await sleep.tap();await expect(sleep).toHaveAttribute('aria-pressed','true');await page.waitForTimeout(2500);
 expect(await start(page)).toBe(+at(first));
});
for(const lang of ['en','fr'])test(`${lang}: a focaccia shaped 1 h 35 late is offered one later bake`,async({page})=>{
 const fr=lang==='fr',L=(e,f)=>fr?f:e,home=fr?'/fr':'/';
 await open(page,fr,L(/^\s*Bread/,/^\s*Pain/),/^\s*Focaccia/,'16T09:00','16T16:00');
 await page.waitForTimeout(2500);await page.locator('button:visible').filter({hasText:L(/^Generate my recipe/,/^Générer ma recette/)}).first().tap();
 const yeast=page.locator('[role=dialog]:visible button').filter({hasText:/Instant/i}).first();
 await page.waitForTimeout(2500);if(await yeast.count())await yeast.tap();
 await page.waitForTimeout(2500);
 const eat=()=>page.evaluate(()=>+new Date(JSON.parse(localStorage.getItem('bh_session_v1')||'{}').eatTime));
 const card=page.locator('[data-home-primary]').first(),line=page.locator('[data-late-out]').filter({visible:true});
 await page.goto('about:blank');await page.clock.setFixedTime(at('16T14:50'));await page.goto(home);
 await expect(card).toBeVisible({timeout:20000});await card.tap();
 await page.locator('[data-all-steps]').filter({visible:true}).first().tap();
 await page.locator('[data-sheet-row]').filter({hasText:L(/Spread the dough/,/Étaler la pâte/)}).first().tap();
 await page.locator('[data-step-done]').filter({visible:true}).first().tap();
 await expect(line).toHaveCount(1,{timeout:8000});await expect(line).toContainText(L('only at','seulement à'));
 await page.screenshot({path:test.info().outputPath('late-shape.png')});
 await line.locator('[data-late-out-move]').tap();
 // Round 154: the whole dough's fermentation counts, the longer rise in the bowl included: half an hour more here.
 await expect.poll(eat).toBeGreaterThanOrEqual(+at('16T16:30'));const moved=await eat();await expect(line).toHaveCount(0);
 await page.goto('about:blank');await page.clock.setFixedTime(at('16T15:20'));await page.goto(home);
 await expect(card).toBeVisible({timeout:20000});await card.tap();await page.waitForTimeout(2500);
 await expect(line).toHaveCount(0);expect(await eat()).toBe(moved);
});
