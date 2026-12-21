// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

// 7 Dec 2026 round 51 (CLAUDE.md, round 51): the owner's review of the equipment, the flour page and the rise chips.
// EN/FR, run at 320 and 390.
test.use({serviceWorkers:'block'});
const SGT=s=>Date.parse(s+'+08:00');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const B=(f1,w1,name,extra={})=>({flour1:f1,flour2:null,ratio1:100,w1,wOverride:w1,w1Source:'typical',brandProduct:name,...extra});
const nuvolaOro={...B('pizza00',280,'Caputo Nuvola'),flour2:'manitoba',ratio1:88,w2:370,w2Source:'typical',customFlour2Name:'Caputo Manitoba Oro'};
const entry=(id,day,style,blend)=>({v:1,id,createdAt:SGT(day+'T09:00'),updatedAt:SGT(day+'T09:00'),styleKey:style,bakeType:'pizza',eatTime:SGT(day+'T19:00'),rating:5,note:'',photoIds:[],accountEventId:null,
 session:{version:1,savedAt:SGT(day+'T09:00'),tab:'custom',flourChosen:true,flourBlend:blend,styleKey:style,bakeType:'pizza',recipeGenerated:true}});
const JOURNAL=[entry('j1','2026-12-06','neapolitan',nuvolaOro),entry('j2','2026-11-22','neapolitan',B('pizza00',270,'Caputo Pizzeria'))];
async function start(page,lang,weekly){
 await page.clock.install({time:new Date(SGT('2026-12-07T09:20'))});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 const prof=weekly?{version:1,weekdayAsked:true,ovenTypePizza:'pizza_oven'}:{version:1,weekdayAsked:true};
 const last=weekly?{ovenPizza:'pizza_oven',mixer:'hand',kitchenTemp:24}:null;
 await page.addInitScript(([p,l,j])=>{if(location.protocol==='about:')return;if(!localStorage.getItem('bh_profile_v1'))localStorage.setItem('bh_profile_v1',p);if(l&&!localStorage.getItem('bh_last_equipment_v1'))localStorage.setItem('bh_last_equipment_v1',l);if(j&&!localStorage.getItem('bh_journal_v1'))localStorage.setItem('bh_journal_v1',j);},
  [JSON.stringify(prof),last?JSON.stringify(last):null,weekly?JSON.stringify(JOURNAL):null]);
 await page.goto(lang==='fr'?'/fr':'/');
}
const fwdB=page=>page.locator('.bh-batch-actions:visible [data-bh-forward]:visible');
const fwd=page=>page.locator('.bh-step-actions:visible [data-bh-forward], [data-bh-forward]:visible').first();
async function toCustom(page,fr){
 const L=(e,f)=>fr?f:e;
 await page.getByRole('button',{name:'Pizza',exact:true}).tap();
 await page.getByRole('button',{name:L('Classic Neapolitan','Napolitaine classique'),exact:true}).tap();
 await page.getByRole('button',{name:fr?/^Quantité →$/:/^Quantity →$/}).tap();
 await fwdB(page).first().tap();await fwdB(page).tap();
 const t=page.getByLabel(fr?'Date et heure de cuisson':'Bake date and time',{exact:true});await t.fill('2026-12-08T19:00');await t.blur();
 await page.waitForTimeout(500);
 await page.locator('[data-customize-link]').evaluate(b=>b.click());
 await expect(page.locator('#step-3:visible')).toBeVisible({timeout:15000});
}
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);}
async function chipsOneLine(page){
 // Round 55 (owner): the rise chips are the first filter inside the folded Filters.
 const filters=page.locator('#step-6 details').filter({has:page.locator('summary').filter({hasText:/^(Filters|Filtres)/})}).first();
 if(!(await filters.evaluate(d=>d.open)))await filters.locator('summary').tap();
 const chips=page.locator('#step-6 [data-rise-chip]');
 await expect(chips).toHaveCount(2); // round 87 (owner C): "Same day" is gone
 const boxes=await chips.evaluateAll(bs=>bs.map(b=>{const r=b.getBoundingClientRect();return {top:Math.round(r.top),right:r.right,height:r.height,fits:b.scrollWidth<=b.clientWidth+1};}));
 expect(new Set(boxes.map(b=>b.top)).size).toBe(1);
 for(const b of boxes){expect(b.fits).toBe(true);expect(b.height).toBeGreaterThanOrEqual(44);expect(b.height).toBeLessThan(56);}
 expect(Math.max(...boxes.map(b=>b.right))).toBeLessThanOrEqual(await page.evaluate(()=>window.innerWidth));
}

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 test.describe(`round 51 (${lang})`,()=>{
  test.use({timezoneId:'Asia/Singapore',locale:fr?'fr-FR':'en-GB'});

  test('1–3: a weekly baker: tags on ticked cards, no oven line; one flour page with the search; blend actions; short chips',async({page})=>{
   test.setTimeout(180000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await start(page,lang,true);
   await toCustom(page,fr);
   const step=page.locator('#step-3:visible');
   // Oven: "Your usual oven" on the ticked card, and only there.
   await expect(step.locator('[data-carry-tag]')).toHaveCount(1);
   await expect(step.locator('[aria-pressed="true"] [data-carry-tag]')).toHaveText(L('Your usual oven','Votre four habituel'));
   // Another oven ticked: no tag anywhere (the step is now the baker's own choice, also once back on the usual one).
   await step.locator('[role="button"][aria-pressed="false"]').first().tap();
   await expect(step.locator('[data-carry-tag]')).toHaveCount(0);
   await step.locator('[role="button"]').filter({hasText:L('Tabletop pizza oven','Four à pizza compact')}).tap();
   await expect(step.locator('[data-carry-tag]')).toHaveCount(0);
   // Kneading: no oven line, the tag on last time's method.
   await fwd(page).tap();
   await expect(step.getByRole('heading',{name:L('Kneading','Pétrissage'),exact:true})).toBeVisible();
   await expect(step.getByRole('button',{name:L('Change oven','Modifier le four')})).toHaveCount(0);
   await expect(step.getByText(L('Tabletop pizza oven','Four à pizza compact'),{exact:true})).toHaveCount(0);
   await expect(step.locator('[data-carry-tag]')).toHaveCount(1);
   await expect(step.locator('[aria-pressed="true"] [data-carry-tag]')).toHaveText(L('As last time','Comme la dernière fois'));
   await noOverflow(page);
   // Flour: one page, the baker's flours then "Or choose another" with the search visible.
   for(let i=0;i<6&&!(await page.locator('#step-6:visible').count());i++){await fwd(page).tap();await page.waitForTimeout(300);}
   const flour=page.locator('#step-6');
   await expect(flour.locator('[data-recent-title]')).toHaveCount(0); // round 88 (owner): no style heading above the bags; the name stays the group's
   await expect(flour.getByRole('radiogroup',{name:L('Your Neapolitan flours','Vos farines napolitaines'),exact:true})).toBeVisible();
   // Round 86 (D): the heading reads by situation (the ticked blend: "Replace blend").
   await expect(flour.getByRole('heading',{name:L('Replace blend','Remplacer le mélange'),exact:true})).toBeVisible();
   await expect(flour.getByRole('searchbox')).toBeVisible();
   for(const gone of ['[data-another-flour]','[data-make-blend]','[data-flour-now]','[data-flour-back]'])await expect(flour.locator(gone)).toHaveCount(0);
   await expect(flour.getByText(L('Your flour now','Votre farine pour l’instant'))).toHaveCount(0);
   // Cards come before the search in the reading order.
   expect(await flour.evaluate(el=>{const c=el.querySelector('[data-flour-card]'),s=el.querySelector('input[type="search"]');return !!(c.compareDocumentPosition(s)&Node.DOCUMENT_POSITION_FOLLOWING);})).toBe(true);
   // The ticked blend: "Change the blend"; one action, on the ticked card only.
   await expect(flour.locator('[data-change-blend]')).toHaveCount(1);
   await expect(flour.locator('[data-flour-card][data-selected=true] [data-change-blend]')).toHaveText(L('Change the blend','Modifier le mélange'));
   // A single flour ticked: "Blend with another flour", which opens the blend editor.
   // Round 90: the baker's other flour is a row of the list (no second card), tapped like any row.
   await flour.locator('[data-flour-results] [data-flour-row]').first().locator('button[aria-pressed]').tap();
   await expect(flour.locator('[data-flour-card][data-selected=true] [data-change-blend]')).toHaveText(L('Blend with another flour','Mélanger avec une autre farine'));
   // A flour picked below is the ticked card at the top.
   await flour.getByRole('searchbox').fill('Cuoco');
   // Round 89: Cuoco is one flour with Saccorosso (Caputo's own name); searching "Cuoco" finds it.
  await flour.getByRole('button',{name:/^Caputo Saccorosso W/}).first().tap();
   await expect(flour.locator('[data-flour-card]').first()).toHaveAttribute('data-selected','true');
   await expect(flour.locator('[data-flour-card]').first()).toContainText('Caputo Saccorosso');
   await expect.poll(async()=>(await stored(page))?.flourBlend?.brandProduct).toBe('Caputo Saccorosso');
   // Rise chips: short, on one line; no "Your plan" before a recipe.
   await chipsOneLine(page);
   await expect(flour.locator('[data-rise-chip]')).toHaveText(fr?['Une nuit','2–3 jours']:['Overnight','2–3 days']); // round 87 (owner C)
   await expect(flour.locator('[data-rise-plan]')).toHaveCount(0);
   await flour.locator('[data-flour-card][data-selected=true] [data-change-blend]').tap();
   await expect(flour.locator('[data-blend-page]')).toBeVisible();
   await noOverflow(page);
   expect(errors).toEqual([]);
  });

  test('2: a first-timer opens on the search; chips one line; no plan tag before the recipe',async({page})=>{
   test.setTimeout(150000);
   await start(page,lang,false);
   await toCustom(page,fr);
   const step=page.locator('#step-3:visible');
   await step.locator('[role="button"][aria-pressed]').first().tap();
   await expect(step.locator('[data-carry-tag]')).toHaveCount(0);
   await fwd(page).tap();
   await step.locator('[role="button"][aria-pressed]').first().tap();
   await expect(step.locator('[data-carry-tag]')).toHaveCount(0);
   for(let i=0;i<6&&!(await page.locator('#step-6:visible').count());i++){await fwd(page).tap();await page.waitForTimeout(300);}
   const flour=page.locator('#step-6');
   await expect(flour.locator('[data-flour-list]')).toHaveCount(0);
   await expect(flour.getByRole('searchbox')).toBeInViewport();
   await expect(flour.locator('[data-flour-default]')).toHaveCount(1);
   await chipsOneLine(page);
   await expect(flour.locator('[data-rise-plan]')).toHaveCount(0);
   await noOverflow(page);
  });
 });
}
