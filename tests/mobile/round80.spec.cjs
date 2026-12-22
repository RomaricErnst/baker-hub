// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {HOME_RESUME}=require('./home-entry.cjs'); // round 94: the brown card or Continue planning, not Resume →
const fs=require('node:fs'),path=require('node:path');

// 19 Dec 2026 round 80 (CLAUDE.md, round 80; owner-approved "one-view screens use the height they have"): on a phone Home's
// two photo strips take the height the screen has left. At 393 × 852 (an iPhone from the Home Screen) no empty band over
// 15 % of the screen and both cards whole; at 320 × 568 the sizes are main's (88 px, 68 px with a bake above); a height
// change under 100 px (Safari's toolbar) resizes nothing, a larger one (rotation, standalone) does. EN/FR, Chromium.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const roman=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','r67-roman.json'),'utf8'));
const fresh={bh_profile_v1:JSON.stringify({version:1,weekdayAsked:true}),bh_pointers_v1:'all'};
async function boot(page,{lang,store,size}){
 await page.setViewportSize(size);
 await page.clock.install({time:new Date(SGT('2026-12-15T22:38'))});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([st])=>{if(location.protocol==='about:'||localStorage.getItem('bh_session_v1'))return;for(const [k,v] of Object.entries(st))localStorage.setItem(k,v);},[store]);
 await page.goto(lang==='fr'?'/fr':'/');
 await expect(page.locator('[id^="opening-title-"]')).toHaveCount(2,{timeout:20000});
 if(store===roman)await expect(page.locator(HOME_RESUME).first()).toBeVisible({timeout:20000});
 await page.waitForTimeout(600);
}
const strips=page=>page.locator('.bh-opening-foods').evaluateAll(els=>els.map(e=>Math.round(e.getBoundingClientRect().height)));
/** The largest empty horizontal band in the first view: no text, picture, control or border edge in it. */
const emptyBand=page=>page.evaluate(()=>{
 const vh=innerHeight,iv=[];
 const add=(t,b)=>{t=Math.max(0,t);b=Math.min(vh,b);if(b>t)iv.push([t,b]);};
 const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
 while((n=w.nextNode())){if(!n.textContent.trim()||!n.parentElement||!n.parentElement.checkVisibility())continue;const r=document.createRange();r.selectNodeContents(n);for(const q of r.getClientRects())if(q.width>0)add(q.top,q.bottom);}
 for(const el of document.body.querySelectorAll('img,button,input')){if(!el.checkVisibility())continue;const r=el.getBoundingClientRect();if(r.width>0&&r.height<vh*0.9)add(r.top,r.bottom);}
 for(const el of document.body.querySelectorAll('*')){const s=getComputedStyle(el);if(!el.checkVisibility())continue;const r=el.getBoundingClientRect();if(r.height<1||r.height>vh*0.9)continue;if(parseFloat(s.borderTopWidth)>0)add(r.top,r.top+1);if(parseFloat(s.borderBottomWidth)>0)add(r.bottom-1,r.bottom);}
 iv.sort((x,y)=>x[0]-y[0]);let cur=0,best=0;for(const [t,b] of iv){best=Math.max(best,t-cur);cur=Math.max(cur,b);}return Math.max(best,vh-cur)/vh;
});

for(const lang of ['en','fr']){
 for(const [label,store] of [['no bake',fresh],['one bake',roman]]){
  test(`${lang}, ${label}: at 393 × 852 the photos take the spare height; both cards whole, no band over 15 %`,async({page})=>{
   await boot(page,{lang,store,size:{width:393,height:852}});
   const [a,b]=await strips(page);
   expect(a).toBe(b); // an equal split
   expect(a).toBeGreaterThan(store===roman?68:88);expect(a).toBeLessThanOrEqual(200);
   for(const r of await page.locator('.bh-opening-choice').evaluateAll(els=>els.map(e=>e.getBoundingClientRect())))expect(r.bottom).toBeLessThanOrEqual(852);
   expect(await page.evaluate(()=>document.documentElement.scrollHeight)).toBeLessThanOrEqual(852); // still one view
   expect(await emptyBand(page)).toBeLessThan(0.15);
   // The title sits under what is above it: no centring band.
   await expect(page.locator('[data-home-fill]')).toHaveAttribute('data-filled','');
   // Nothing else grows: the card names and the description keep their sizes.
   expect(await page.locator('#opening-title-pizza').evaluate(e=>getComputedStyle(e.parentElement).fontSize)).toBe('22px');
   expect(await page.locator('#opening-description-pizza').evaluate(e=>getComputedStyle(e).fontSize)).toBe('15px');
  });
  test(`${lang}, ${label}: at 320 × 568 the strips are main's size`,async({page})=>{
   await boot(page,{lang,store,size:{width:320,height:568}});
   // Round 94: with a bake, home's card replaced the Resume card; in French it is a line shorter at 320 px, and the strips
   // take that height (round 80's own rule), never less than main's size.
   const [a,b]=await strips(page);
   if(store===roman){expect(a).toBe(b);expect(a).toBeGreaterThanOrEqual(68);expect(a).toBeLessThanOrEqual(88);}
   else{expect([a,b]).toEqual([88,88]);await expect(page.locator('[data-home-fill]')).not.toHaveAttribute('data-filled','');}
  });
 }
 test(`${lang}: a height change under 100 px resizes nothing; entering a taller view does; a family tap still works`,async({page})=>{
  await boot(page,{lang,store:roman,size:{width:393,height:664}});
  const at664=await strips(page);
  await page.setViewportSize({width:393,height:740});await page.waitForTimeout(400); // Safari's bars collapsing: +76 px
  expect(await strips(page)).toEqual(at664);
  await page.setViewportSize({width:393,height:852});await page.waitForTimeout(400); // +188 px from the last fit: standalone
  const at852=await strips(page);
  expect(at852[0]).toBeGreaterThan(at664[0]);
  await page.setViewportSize({width:393,height:800});await page.waitForTimeout(400); // −52 px: kept
  expect(await strips(page)).toEqual(at852);
  await page.setViewportSize({width:800,height:852});await page.waitForTimeout(400); // desktop: today's 173 px
  expect(await strips(page)).toEqual([173,173]);
  await page.setViewportSize({width:393,height:852});await page.waitForTimeout(400);
  await page.locator('[data-early-family="pizza"]').tap();
  await expect(page.getByRole('button',{name:lang==='fr'?'Napolitaine classique':'Classic Neapolitan',exact:true})).toBeVisible({timeout:20000});
 });
}
