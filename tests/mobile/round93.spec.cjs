// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const fs=require('node:fs'),path=require('node:path');
const {HOME_RESUME}=require('./home-entry.cjs');

// 21 Dec 2026 round 93 (CLAUDE.md, round 93): the owner's two designs.
// Bake time: (1) the other bakes this plan does not clash with read "1 other bake scheduled" / « 1 autre fournée prévue »
// ("2 other bakes scheduled" for two), brown, the whole row a 44 px toggle whose chevron turns up when open (aria-expanded),
// hidden at zero; (2) Customize is a quiet cream row 8 px under Generate, 56 px, "Customize my bake" / « Personnaliser ma
// recette » over "Oven, flour, fermentation & more", opening Custom as the link did. Generate does not move.
// Recipe: (3) the ingredients card holds its header with two toggle chips (Baker's % / Cups, aria-pressed, no plus signs,
// "%" under 360 px), two flour lines, and under Total dough the yield ("4 dough balls × 260 g", a bread's own words) and
// the bowl allowance ("16 g extra in case dough sticks to the bowl.", none at 0). EN/FR, 320 and 390 in the config.
// Fixture: r73-neapolitan.json (Simple Neapolitan 4 × 260 g, bake Fri 18 Dec 7:30pm), its journal entry as the other bake.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const fixture=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
const r73=fixture('r73-neapolitan.json');
const shotDir='/home/claude/bh-r93-scratch/shots/spec';
async function shot(page,name){if(!fs.existsSync(path.dirname(shotDir)))return;fs.mkdirSync(shotDir,{recursive:true});await page.screenshot({path:path.join(shotDir,`${name}-${page.viewportSize().width}.png`)});}
/** A device with `n` other bakes planned (the r73 bake, and a second named "Friday lunch"); no bake on screen. */
function otherBakes(n){const e=JSON.parse(r73.bh_journal_v1)[0];const list=[];
 if(n>=1)list.push(e);
 if(n>=2)list.push({...e,id:'r93-second',bakeName:'Friday lunch',createdAt:e.createdAt+1000,updatedAt:e.updatedAt+1000});
 return {bh_profile_v1:r73.bh_profile_v1,bh_pointers_v1:'all',bh_journal_v1:JSON.stringify(list)};}
async function boot(page,{at,store,lang}){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([st])=>{if(location.protocol==='about:'||localStorage.getItem('bh_journal_v1')||localStorage.getItem('bh_session_v1'))return;for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},[store]);
 await page.goto(lang==='fr'?'/fr':'/');
}
const fwd=page=>page.locator('.bh-step-actions:visible [data-bh-forward]:visible, .bh-batch-actions:visible [data-bh-forward]:visible');
/** A new Classic Neapolitan bake, at the bake-time question, bake Sat 19 Dec 7:30pm. */
async function toBakeTime(page,fr){
 await page.getByRole('button',{name:'Pizza',exact:true}).tap();
 await page.getByRole('button',{name:fr?'Napolitaine classique':'Classic Neapolitan',exact:true}).tap();
 await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
 await fwd(page).first().tap();await page.waitForTimeout(300);await fwd(page).first().tap();
 const t=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});
 for(let i=0;i<4;i++){await page.waitForTimeout(300);await t.fill('2026-12-19T19:30');await t.blur();await page.waitForTimeout(300);if((await t.inputValue())==='2026-12-19T19:30')break;}
 await expect(page.locator('[data-hands-on]')).toBeVisible({timeout:30000});
 await page.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(300);
}
/** The element is one line: its height is under 1.5 of its line height (padding aside). */
async function oneLine(loc){const r=await loc.evaluate(e=>{const cs=getComputedStyle(e);const lh=parseFloat(cs.lineHeight)||parseFloat(cs.fontSize)*1.3;const pad=parseFloat(cs.paddingTop)+parseFloat(cs.paddingBottom);return {h:e.getBoundingClientRect().height-pad,lh};});expect(r.h,`${r.h} for a ${r.lh} px line`).toBeLessThan(r.lh*1.5);}
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);}
/** Room left on one line, for WebKit's wider text (about 10 %): the text's own width against its box. */
async function roomForWebKit(loc,room=0){const r=await loc.evaluate(e=>{const t=e.matches('button')?e.querySelector('span'):e;const range=document.createRange();range.selectNodeContents(t);return {text:range.getBoundingClientRect().width,box:e.getBoundingClientRect().width};});expect(r.text*1.1,`${r.text} px of text in ${r.box} px`).toBeLessThanOrEqual(r.box-room+1);}

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 const AT='2026-12-17T10:00:00+08:00';

 test(`${lang}: no other bake: no row; Customize is a cream row above the bar with Generate and opens Custom`,async({page})=>{
  test.setTimeout(120000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await boot(page,{at:AT,store:otherBakes(0),lang});
  await toBakeTime(page,fr);
  await expect(page.locator('[data-other-bakes-collapsed]')).toHaveCount(0);
  const gen=await page.locator('[data-generate-recipe]').boundingBox();
  const row=page.locator('[data-customize-link]');
  await expect(row.locator('[data-customize-title]')).toHaveText(L('Customize my bake','Personnaliser ma recette'));
  await expect(row.locator('[data-customize-sub]')).toHaveText(L('Oven, flour, fermentation & more','Four, farine, fermentation et plus'));
  const box=await row.boundingBox();
  if(page.viewportSize().width>=390)expect(box.y+box.height,'whole above the bar that holds Generate (round 145)').toBeLessThanOrEqual(gen.y);
  expect(box.height).toBeGreaterThanOrEqual(56);
  expect(box.height).toBeLessThan(57);
  await oneLine(row.locator('[data-customize-title]'));await roomForWebKit(row.locator('[data-customize-title]'));
  // Not a primary: cream, never the brown fill; Generate stays the one brown button.
  expect(await row.evaluate(e=>getComputedStyle(e).backgroundColor)).toBe('rgb(240, 235, 224)');
  expect(await page.locator('button:visible').evaluateAll(bs=>bs.filter(b=>getComputedStyle(b).backgroundColor==='rgb(107, 68, 35)').length)).toBe(1);
  await noOverflow(page);
  await shot(page,`bake-time-${lang}-none`);
  await page.evaluate(()=>window.dispatchEvent(new Event('touchmove')));
  await row.tap();
  // The same place as round 71's link: Custom, from the bake-time question.
  await expect(page.locator('[data-customize-walk], [data-equipment-panel], .bh-step-page:visible').first()).toBeVisible({timeout:20000});
  await expect.poll(()=>page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('bh_session_v1')||'{}');return [s.tab,s.customBakeQuestion];}),{timeout:10000}).toEqual(['custom',true]);
  expect(errors).toEqual([]);
 });

 for(const n of [1,2])test(`${lang}: ${n} other bake${n>1?'s':''}: one brown row, opens and closes in place`,async({page})=>{
  test.setTimeout(120000);
  await boot(page,{at:AT,store:otherBakes(n),lang});
  await toBakeTime(page,fr);
  const toggle=page.locator('[data-other-bakes-toggle]');
  await expect(toggle).toHaveText(n===1?L('1 other bake scheduled','1 autre fournée prévue'):L('2 other bakes scheduled','2 autres fournées prévues'));
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  const box=await toggle.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  const wrap=await page.locator('[data-other-bakes-collapsed]').boundingBox();
  expect(box.width,'the whole row is the tap target').toBeGreaterThanOrEqual(wrap.width-1);
  expect(await toggle.evaluate(e=>getComputedStyle(e).color)).toBe('rgb(107, 68, 35)');
  // One line with about 10 % to spare for WebKit: the words, the 6 px gap and the 16 px chevron within the row.
  await oneLine(toggle.locator('span').first());await roomForWebKit(toggle,22);
  const lines=page.locator('[data-other-bake-busy]');
  await expect(lines.first()).toBeHidden();
  const genTop=()=>page.locator('[data-customize-link]')/* round 145: Generate is in the fixed bar; the row under the list is what moves */.evaluate(e=>Math.round(e.getBoundingClientRect().top+scrollY));
  const genBefore=await genTop();
  await toggle.tap();
  await expect(toggle).toHaveAttribute('aria-expanded','true');
  await expect(lines).toHaveCount(n);
  for(const l of await lines.all())await expect(l).toBeVisible();
  await expect(lines.first()).toContainText(fr?/jeu\. 20h00/:/Thu 8:00/);
  expect(await toggle.locator('svg').evaluate(e=>getComputedStyle(e).transform)).not.toBe('none');
  await noOverflow(page);
  await shot(page,`bake-time-${lang}-${n}-open`);
  await toggle.tap();
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await expect(lines.first()).toBeHidden();
  expect(await genTop(),'closed again, Generate is back in its place').toBe(genBefore);
 });

 // ── The Recipe's ingredients card ──
 async function openRecipe(page){
  const res=page.locator(HOME_RESUME).first(); // round 94: the brown card, not Resume →
  await expect(res.or(page.locator('.bh-bake-navigator-trigger')).first()).toBeVisible({timeout:20000});
  if(await res.isVisible().catch(()=>false))await res.tap();
  await expect(page.locator('.bh-bake-navigator-trigger').first()).toBeVisible({timeout:20000});
  if(!(await page.locator('[data-recipe-plan]:visible').count())){await page.locator('.bh-bake-navigator-trigger').first().tap();await page.getByRole('dialog').getByRole('button',{name:fr?/^Recette/:/^Recipe/}).first().tap();}
  const card=page.locator('[data-ingredient-card]:visible').first();
  await expect(card).toBeVisible({timeout:20000});
  return card;
 }
 async function toRecipe(page,{store}){await boot(page,{at:'2026-12-16T12:00:00+08:00',store,lang});return openRecipe(page);}
 const withSession=(patch)=>{const s=JSON.parse(r73.bh_session_v1);return {...r73,bh_session_v1:JSON.stringify({...s,...patch})};};

 test(`${lang}: ingredients card: the chips in its header, four states, the yield and the allowance`,async({page})=>{
  test.setTimeout(120000);
  const card=await toRecipe(page,{store:r73});
  const head=card.locator('[data-ingredients-header]');
  const pct=head.getByRole('button',{name:L('Show baker’s percentages','Afficher les pourcentages du boulanger'),exact:true});
  const cups=head.getByRole('button',{name:L('Show cups, approximate','Afficher les tasses, approximatives'),exact:true});
  const narrow=page.viewportSize().width<360;
  await expect(pct).toHaveText(narrow?L('Baker\'s %','En %')/* round 114: words at 320 too */:L('Baker\'s %','% boulanger'),{useInnerText:true});
  await expect(cups).toHaveText(L('Cups','Tasses'),{useInnerText:true});
  // The heading and the chips on one line (the header is one 44 px row).
  const h=await head.evaluate(e=>e.getBoundingClientRect().height);expect(h).toBeLessThan(60);
  const title=await head.locator('h2').boundingBox(),pb=await pct.boundingBox(),cb=await cups.boundingBox();
  expect(Math.abs(pb.y-title.y)).toBeLessThan(4);expect(Math.abs(cb.y-title.y)).toBeLessThan(4);
  for(const b of [pb,cb]){expect(b.height).toBeGreaterThanOrEqual(44);expect(b.width).toBeGreaterThanOrEqual(44);}
  const grams=await card.locator('text=/^\\d[\\d,  ]* g$/').allInnerTexts();
  for(const [p,c,name] of [[false,false,'grams'],[true,false,'pct'],[false,true,'cups'],[true,true,'both']]){
   if((await pct.getAttribute('aria-pressed')==='true')!==p)await pct.tap();
   if((await cups.getAttribute('aria-pressed')==='true')!==c)await cups.tap();
   await expect(pct).toHaveAttribute('aria-pressed',String(p));await expect(cups).toHaveAttribute('aria-pressed',String(c));
   await expect(pct).not.toContainText('✓');await expect(cups).not.toContainText('✓'); // round 114: a chosen chip is filled, no typed ✓
   await expect(card.locator('[data-pct-header]')).toHaveCount(p?1:0);
   await expect(card.locator('[data-cups]').first()).toHaveCount(c?1:0);
   // Grams stay the amounts, whatever is shown beside them; the yeast type stays a control.
   expect(await card.locator('text=/^\\d[\\d,  ]* g$/').allInnerTexts()).toEqual(grams);
   await expect(card.getByRole('button',{name:L(/yeast/i,/levure/i)}).first()).toBeVisible();
   expect((await head.evaluate(e=>e.getBoundingClientRect().height))).toBeLessThan(60);
   await noOverflow(page);
   await card.screenshot({path:fs.existsSync(path.dirname(shotDir))?(fs.mkdirSync(shotDir,{recursive:true}),path.join(shotDir,`ingredients-${lang}-${name}-${page.viewportSize().width}.png`)):undefined});
  }
  // The chips are remembered on the device (round 41).
  await page.reload();await openRecipe(page);
  const again=page.locator('[data-ingredient-card]:visible [data-view-chip="pct"]').first();
  await expect(again).toHaveAttribute('aria-pressed','true',{timeout:20000});
  // Total dough, then what it makes, then the allowance (the recipe's numbers: 1,056 g = 4 × 260 g + 16 g).
  const total=page.locator('[data-ingredient-card]:visible [data-total-dough]').first();
  await expect(total).toContainText(L('1,056 g','1 056 g'),{useInnerText:true});
  await expect(total.locator('[data-total-yield]')).toHaveText(L('4 dough balls × 260 g','4 pâtons de 260 g'),{useInnerText:true});
  await expect(total.locator('[data-total-bowl]')).toHaveText(L('16 g extra in case dough sticks to the bowl.','16 g de plus au cas où la pâte colle au bol.'),{useInnerText:true});
  await expect(page.locator('[data-ingredient-card]:visible')).not.toContainText(L('for the bowl','pour le bol'));
  await expect(page.locator('[data-ingredient-card]:visible')).not.toContainText(/\+ (%|Cups|Tasses)/);
 });

 test(`${lang}: the flour's two lines; a bread's yield in its own words; no allowance line at 0`,async({browser},info)=>{
  test.setTimeout(150000);
  const w=info.project.use.viewport?.width??390,h=info.project.use.viewport?.height??664;
  const open=async(patch)=>{const ctx=await browser.newContext({viewport:{width:w,height:h},locale:fr?'fr-FR':'en-GB',timezoneId:'Asia/Singapore',hasTouch:true,isMobile:true,serviceWorkers:'block'});const page=await ctx.newPage();return {ctx,page,card:await toRecipe(page,{store:withSession(patch)})};};
  let {ctx,page,card}=await open({styleKey:'contemporary'});
  await expect(card.locator('[data-flour-guidance] > span')).toHaveText(L(['00 or strong white bread flour','12.5–13.5% protein · e.g. Caputo Nuvola'],/* round 131: a British bag prints protein */['Farine à pizza 00 ou type 0 · force moyenne','W 250–340 · par ex. Caputo Nuvola']),{useInnerText:true});
  await noOverflow(page);await ctx.close();
  ({ctx,page,card}=await open({bakeType:'bread',styleKey:'baguette',numItems:3,itemWeight:300}));
  await expect(card.locator('[data-total-yield]')).toHaveText(L('3 baguettes × 300 g','3 baguettes de 300 g'),{useInnerText:true});
  await expect(card).not.toContainText(L('dough ball','pâton'));
  await card.screenshot({path:fs.existsSync(path.dirname(shotDir))?(fs.mkdirSync(shotDir,{recursive:true}),path.join(shotDir,`ingredients-${lang}-baguette-${w}.png`)):undefined});
  await ctx.close();
  ({ctx,page,card}=await open({wastePct:0}));
  await expect(card.locator('[data-total-yield]')).toHaveText(L('4 dough balls × 260 g','4 pâtons de 260 g'),{useInnerText:true});
  await expect(card.locator('[data-total-bowl]')).toHaveCount(0);
  await expect(card.locator('[data-total-dough]')).toContainText(L('1,040 g','1 040 g'),{useInnerText:true});
  await card.screenshot({path:fs.existsSync(path.dirname(shotDir))?(fs.mkdirSync(shotDir,{recursive:true}),path.join(shotDir,`ingredients-${lang}-no-allowance-${w}.png`)):undefined});
  await ctx.close();
 });
}
