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
// Round 114: a family card is its photo (4:5, 8:7 under a bake's card) and its name; the photo's shape is fixed, so a
// browser bar that comes or goes moves nothing, and nothing is measured any more.
const photos=page=>page.locator('.bh-opening-photo').evaluateAll(els=>els.map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)];}));
for(const lang of ['en','fr']){
 for(const [label,store] of [['no bake',fresh],['one bake',roman]])for(const size of [{width:393,height:852},{width:320,height:568}])
  test(`${lang}, ${label}, ${size.width} × ${size.height}: two equal photos in their own shape; the page fits its width`,async({page})=>{
   await boot(page,{lang,store,size});
   const [a,b]=await photos(page);
   expect(a).toEqual(b);
   // Round 145: with no bake, two full-width photos one above the other, sized by the screen; under a bake's card, side by side as before.
   if(store===roman)expect(Math.abs(a[1]/a[0]-7/8)).toBeLessThan(0.03);else{expect(a[0]).toBeGreaterThan(size.width-60);expect(a[1]).toBeGreaterThan(140);}
   // No bake: both cards whole on the phone's first view.
   if(store===fresh&&size.width===393)for(const r of await page.locator('.bh-opening-choice').evaluateAll(els=>els.map(e=>e.getBoundingClientRect().bottom)))expect(r).toBeLessThanOrEqual(852);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
  });
 test(`${lang}: a height change resizes nothing; a family tap still works`,async({page})=>{
  await boot(page,{lang,store:roman,size:{width:393,height:664}});
  const before=await photos(page);
  await page.setViewportSize({width:393,height:740});await page.waitForTimeout(400); // Safari's bars collapsing: +76 px
  expect(await photos(page)).toEqual(before);
  await page.locator('[data-early-family="pizza"]').tap();
  await expect(page.getByRole('button',{name:lang==='fr'?'Napolitaine classique':'Classic Neapolitan',exact:true})).toBeVisible({timeout:20000});
 });
}
