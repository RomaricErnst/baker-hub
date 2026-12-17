const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

// Round 74: readable from outside. The public pages (About, How Baker Hub calculates, five guides) are in the HTML
// without JavaScript, fit a phone at 320 and 390 px in EN and FR, are in the Menu, lead into the right flow, and
// their Back returns to the bake the baker left (as About's always has).
const PAGES=[
 {slug:'about',h1:['About Baker Hub','À propos de Baker Hub'],fact:['rom@bakerhub.app','rom@bakerhub.app']},
 {slug:'how-it-works',h1:['How Baker Hub calculates','Comment Baker Hub calcule'],fact:['What is estimated from models','Ce qui est estimé par des modèles']},
 {slug:'neapolitan-pizza',h1:['Neapolitan pizza at home','La pizza napolitaine à la maison'],fact:['About 55–62.5% water','Environ 55–62,5\u202f% d’eau']},
 {slug:'biga-and-poolish',h1:['Biga and poolish','Biga et poolish'],fact:['about 1.55 times','environ 1,55 fois']},
 {slug:'flour-guide',h1:['Choosing a flour','Choisir sa farine'],fact:['Manufacturer specification','Spécification du fabricant']},
 {slug:'sourdough',h1:['Planning a sourdough bake','Planifier une fournée au levain'],fact:['1:10:10 2.15 times','1:10:10 2,15 fois']},
 {slug:'pizza-party',h1:['Hosting a pizza party','Organiser une soirée pizza'],fact:['Dairy-free','Sans lactose']},
];
const SHOTS=process.env.SHOTS||'';
const url=(fr,slug)=>(fr?'/fr/':'/')+slug;
const unescapeHtml=s=>s.replace(/<!-- -->/g,'').replace(/&#x27;|&#39;/g,'’').replace(/&amp;/g,'&').replace(/&nbsp;/g,'\u00a0');

for(const locale of ['en','fr']){
 const fr=locale==='fr',L=(e,f)=>fr?f:e;

 test(`${locale}: every public page is readable in its HTML, before any script`,async({request})=>{
  for(const p of PAGES){
   const res=await request.get(url(fr,p.slug),{headers:{'user-agent':'Mozilla/5.0 (compatible; Googlebot/2.1)','accept-language':'fr-FR,fr;q=0.9'}});
   expect(res.status(),p.slug).toBe(200);
   const html=unescapeHtml(await res.text());
   expect(html).toMatch(new RegExp(`<html lang="${locale}"`));
   expect(html).toContain(`<h1`);expect(html).toContain(L(p.h1[0],p.h1[1]));expect(html).toContain(L(p.fact[0],p.fact[1]));
   expect(html).toContain(`<link rel="canonical" href="https://www.bakerhub.app${fr?'/fr':''}/${p.slug}"/>`);
   expect(html).toMatch(/hrefLang="fr" href="https:\/\/www\.bakerhub\.app\/fr\//);
   expect(html).toMatch(/<meta property="og:title"/);expect(html).toMatch(/<meta name="description"/);
  }
  // A crawler asking in French for an English address gets that address, not a redirect.
  const en=await request.get('/how-it-works',{headers:{'user-agent':'Googlebot/2.1','accept-language':'fr-FR'},maxRedirects:0});
  expect(en.status()).toBe(200);
  const sm=await request.get('/sitemap.xml');expect(await sm.text()).toContain('https://www.bakerhub.app/fr/biga-and-poolish');
 });

 test(`${locale}: without JavaScript every page fits the phone and the folds open`,async({browser},testInfo)=>{
  const vp=testInfo.project.use.viewport;
  const ctx=await browser.newContext({javaScriptEnabled:false,viewport:vp,locale:fr?'fr-FR':'en-GB'});
  const page=await ctx.newPage();
  for(const p of PAGES){
   await page.goto(url(fr,p.slug));
   await expect(page.getByRole('heading',{level:1,name:L(p.h1[0],p.h1[1]),exact:true})).toBeVisible();
   const over=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
   expect(over,`${p.slug} overflows by ${over}px`).toBeLessThanOrEqual(1);
   // One brown button: the way into the app.
   await expect(page.locator('[data-site-cta]')).toHaveCount(1);
   if(SHOTS)await page.screenshot({path:`${SHOTS}/${p.slug}-${locale}-${vp.width}.png`,fullPage:true});
  }
  // A fold of How Baker Hub calculates opens with no script (details/summary).
  await page.goto(url(fr,'how-it-works'));
  // Round 75 (6): the science folds sit inside "The science and equations", a first-level fold.
  await page.locator('#science > summary').click();
  const fold=page.locator('#science details.bh-fold').filter({has:page.locator('xpath=./summary',{hasText:L('The sourdough engine','Le moteur de levain')})});
  await expect(fold).not.toHaveAttribute('open','');
  await fold.locator(':scope > summary').click();
  await expect(fold).toHaveAttribute('open','');
  await expect(fold.getByText(L('A mature wheat starter fed 1:1:1 peaks about','Un levain de blé mature rafraîchi à 1:1:1'),{exact:false}).first()).toBeVisible();
  if(SHOTS)await page.screenshot({path:`${SHOTS}/how-it-works-fold-${locale}-${vp.width}.png`});
  await ctx.close();
 });

 test(`${locale}: the Menu lists the guides; a guide's Back returns to the bake; its button opens the flow`,async({page})=>{
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  const now=Date.now(),bake=now+4*86400000;
  const data={version:1,savedAt:now,tab:'simple',bakeType:'pizza',bakeName:'Guide audit',styleKey:'neapolitan',numItems:4,itemWeight:260,pizzaDiameter:30,ovenType:'pizza_oven',mixerType:'hand',yeastType:'instant',kitchenTemp:22,humidity:'medium',fridgeTemp:5,flourBlend:{flour1:'bread',flour2:null,ratio1:100},prefermentType:'none',prefermentFlourPct:20,prefOffsetH:0,prefGoesInFridge:false,flourInFridge:false,startTime:bake-24*3600000,eatTime:bake,blocks:[],recipeGenerated:true,modeChosen:true,qtyChosen:true,flourChosen:true,prefermentChosen:true,activeStep:99,advancedStep:99,highestStep:99,advancedHighestStep:99,setupOverview:false,activeTab:'plan',navigation:{batchView:'style',protocolView:'dough',serviceView:'dough',returnTo:null},confirmedSettings:['climate=22']};
  await page.addInitScript(data=>{if(sessionStorage.getItem('guide-seeded'))return;sessionStorage.setItem('guide-seeded','1');localStorage.setItem('bh_pointers_v1','all');localStorage.setItem('bh_session_v1',JSON.stringify(data));
   sessionStorage.setItem('bh_locale_resume',JSON.stringify({activeStep:99,advancedStep:99,setupOverview:false,activeTab:'plan',reviewMode:true}));},data);
  await page.goto(fr?'/fr':'/');
  const nav=page.locator('.bh-bake-navigator-trigger');
  await expect(nav).toBeVisible();
  const current=(await page.locator('.bh-navigator-current').innerText()).split('\n')[0];
  await page.locator('.bh-header-menu').tap();
  const menu=page.locator('#bakerhub-menu');
  for(const name of L(['How Baker Hub calculates','Neapolitan pizza at home','Biga and poolish','Choosing a flour','Planning a sourdough bake','Hosting a pizza party'],['Comment Baker Hub calcule','La pizza napolitaine à la maison','Biga et poolish','Choisir sa farine','Planifier une fournée au levain','Organiser une soirée pizza']))
   await expect(menu.getByRole('link',{name,exact:true})).toBeVisible();
  if(SHOTS)await page.screenshot({path:`${SHOTS}/menu-guides-${locale}-${page.viewportSize().width}.png`});
  await menu.getByRole('link',{name:L('Biga and poolish','Biga et poolish'),exact:true}).tap();
  await expect(page).toHaveURL(new RegExp(`${fr?'/fr':''}/biga-and-poolish$`));
  await expect(page.getByRole('heading',{level:1,name:L('Biga and poolish','Biga et poolish'),exact:true})).toBeVisible();
  // The header's Back: history back to the bake, intact.
  await page.getByRole('link',{name:L('Back to Baker Hub','Retour à Baker Hub'),exact:true}).first().tap();
  await expect(page.locator('.bh-navigator-current')).toContainText(current);
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')).bakeName)).toBe('Guide audit');
  // The end-of-page Back does the same; the system back too.
  await page.locator('.bh-header-menu').tap();
  await page.locator('#bakerhub-menu').getByRole('link',{name:L('Planning a sourdough bake','Planifier une fournée au levain'),exact:true}).tap();
  await expect(page).toHaveURL(/sourdough$/);
  await page.goBack();
  await expect(page.locator('.bh-navigator-current')).toContainText(current);
 });

 test(`${locale}: a guide's button opens its family with the style selected`,async({page})=>{
  await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.addInitScript(()=>{localStorage.setItem('bh_pointers_v1','all');});
  await page.goto(url(fr,'neapolitan-pizza'));
  const cta=page.locator('[data-site-cta]');
  await expect(cta).toHaveText(L('Plan a Neapolitan bake →','Planifier une napolitaine →'));
  await cta.tap();
  await expect(page).toHaveURL(fr?/\/fr$/:/\/$/);
  await expect(page.getByRole('button',{name:L('Classic Neapolitan','Napolitaine classique'),exact:true})).toHaveAttribute('aria-pressed','true');
  if(SHOTS)await page.screenshot({path:`${SHOTS}/cta-neapolitan-${locale}-${page.viewportSize().width}.png`});
  await page.goto(url(fr,'sourdough'));
  await page.locator('[data-site-cta]').tap();
  await expect(page.getByRole('button',{name:L('Sourdough loaf','Pain au levain'),exact:true})).toHaveAttribute('aria-pressed','true');
 });
}
