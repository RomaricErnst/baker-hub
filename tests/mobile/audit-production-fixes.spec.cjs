const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');

async function seed(page,locale,partial,chosen=false){
 await page.route('http://127.0.0.1:54321/**',route=>route.fulfill({status:401,contentType:'application/json',body:'{"message":"Isolated audit fixture"}'}));
 const bake=new Date();bake.setDate(bake.getDate()+4);bake.setHours(19,30,0,0);
 const data={version:1,savedAt:Date.now(),bakeName:'AUDIT isolated coverage',tab:'simple',bakeType:'pizza',styleKey:'neapolitan',numItems:partial?24:2,itemWeight:260,pizzaDiameter:30,ovenType:'home_oven_standard',mixerType:'hand',yeastType:'instant',kitchenTemp:22,humidity:'normal',fridgeTemp:5,flourBlend:{flour1:'pizza00',flour2:null,ratio1:100},prefermentType:'none',prefOffsetH:0,flourInFridge:false,startTime:+bake-24*3600000,eatTime:+bake,blocks:[],recipeGenerated:true,modeChosen:true,qtyChosen:true,flourChosen:true,prefermentChosen:true,activeStep:99,advancedStep:99,highestStep:99,advancedHighestStep:99,setupOverview:false,activeTab:partial?'service':'plan',pizzaParty:{qtys:partial?{margherita:2}:{},bakedQtys:{},tab:partial?'bake':'pick'},navigation:{batchView:'style',protocolView:'fillings',serviceView:'fillings',returnTo:null}};
 data.flourChosen=chosen;
 await page.addInitScript(data=>{
  if(sessionStorage.getItem('audit-production-fixture'))return;
  sessionStorage.setItem('audit-production-fixture','1');
  localStorage.setItem('bh_session_v1',JSON.stringify(data));
  sessionStorage.setItem('bh_locale_resume',JSON.stringify({activeStep:99,advancedStep:99,activeTab:data.activeTab,setupOverview:false,navigation:data.navigation}));
 },data);
 await page.goto(locale==='fr'?'/fr':'/');
}

async function navigate(page,name,locale){
 await page.locator('.bh-bake-navigator-trigger').tap();
 await page.getByRole('navigation',{name:locale==='fr'?'Votre fournée':'Your bake',exact:true}).getByRole('button').filter({has:page.getByText(name,{exact:true})}).tap();
}

for(const locale of ['fr','en']){
 for(const chosen of [false,true])test(`${locale}: ${chosen?'selected':'recommended'} flour is named in recipe and shopping`,async({page})=>{
  await seed(page,locale,false,chosen);
  const flour=locale==='fr'?'Farine à pizza 00':chosen?'Pizza flour 00':'00 pizza flour';
  await expect(page.getByText(new RegExp(flour)).filter({visible:true}).first()).toBeVisible();
  await navigate(page,locale==='fr'?'Liste de courses':'Shopping list',locale);
  await expect(page.getByText(new RegExp(flour)).filter({visible:true}).first()).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 });
 test(`${locale}: partial toppings are disclosed before cooking and throughout preparation`,async({page})=>{
  await seed(page,locale,true);
  const visible=()=>page.locator('[data-testid="selection-coverage"]:visible');
  const coverage=locale==='fr'?'2 pizzas sur 24':'2 of 24 pizzas';
  // Round 95: the bake opens on the cooking cards, whose partial-menu line says it ("2 pizzas chosen of 24 · Choose the
  // other 22"); Shopping and Preparation keep the coverage line.
  const partial=page.locator('[data-cards-partial]:visible');
  await expect(partial).toContainText(locale==='fr'?'2 pizzas choisies sur 24':'2 pizzas chosen of 24');
  await expect(partial).toContainText('22');
  await expect(page.getByText(locale==='fr'?'Tout est prêt. Bon appétit !':'Everything is ready. Enjoy!',{exact:true})).toHaveCount(0);
  await navigate(page,locale==='fr'?'Liste de courses':'Shopping list',locale);
  await expect(visible()).toContainText(coverage);
  await navigate(page,locale==='fr'?'Préparer les garnitures':'Prepare the toppings',locale); // round 114: the toppings' own page, under Preparation in "Your bake"
  await expect(visible()).toContainText(coverage);
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 });
}

for(const bread of [false,true])test(`Fresh ${bread?'baguette lunch':'pizza night'}: create, add a filling, shop, prepare and serve`,async({page})=>{
 await page.route('http://127.0.0.1:54321/**',route=>route.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.goto('/fr');
 await page.getByRole('button',{name:bread?'Pain & repas':'Pizza',exact:true}).tap();
 await page.getByRole('button',{name:bread?'Baguette':'Napolitaine classique',exact:true}).tap();
 await page.locator('.bh-style-confirm').getByRole('button',{name:/^Quantité →$/}).tap();
 const quantity=page.getByLabel(bread?'Nombre de baguettes':'Nombre de pizzas',{exact:true});
 await quantity.fill('4');await quantity.blur();
 await (async()=>{const b=page.locator('.bh-batch-actions:visible').getByRole('button',{name:/^(Cuisine|Kitchen) →$/});if(await b.count())await b.tap();})();
 await page.locator('.bh-batch-actions:visible').getByRole('button',{name:'Heure de cuisson →',exact:true}).tap();
 const target=await page.evaluate(()=>{
   const d=new Date();d.setDate(d.getDate()+2);d.setHours(19,30,0,0);
   return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16);
 });
 await (async()=>{const k=page.locator('[data-kitchen-slider]:visible');if(await k.count())await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').tap();})();
 const time=page.getByLabel('Date et heure de cuisson',{exact:true});
 await time.fill(target);await time.blur();
 await expect(page.getByRole('region',{name:'Vos moments clés',exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Générer ma recette',exact:true}).tap();
 await expect(page.locator('.bh-navigator-current')).toContainText('Recette');
 await page.locator('[data-add-fillings]:visible').tap();
 if(bread){
   const item=page.getByRole('article').filter({has:page.getByRole('heading',{name:'Jambon-beurre',exact:true})}).getByRole('spinbutton');
   await item.fill('1');await item.blur();
 }else{
   await page.getByRole('group',{name:/^Margherita(?: · \d+)?$/}).getByRole('button',{name:/^\+/}).tap();
 }
 // Plan both, then buy: the toppings step leads on to the Shopping list.
 await page.locator('[data-companion-action]:visible').getByRole('button',{name:'Liste de courses →',exact:true}).tap(); // round 23: as the Recipe's forward button
 await expect(page.locator('.bh-navigator-current')).toContainText('Liste de courses');
 const checkbox=page.getByRole('checkbox').first();
 await checkbox.check();await expect(checkbox).toBeChecked();
 await navigate(page,'Préparation','fr');
 await expect(page.locator('.bh-navigator-current')).toContainText('Préparation');
 await navigate(page,'Cuisson & service','fr');
 await expect(page.locator('.bh-navigator-current')).toContainText('Cuisson & service');
 await navigate(page,'Liste de courses','fr');
 await expect(page.getByRole('checkbox').first()).toBeChecked();
 // Task screens carry the bake in the section bar.
 await expect(page.locator('[data-navigator-bake]')).toContainText('Début'); // round 114: the line under the section is when the plan starts; what is made is on the sheet it opens
 await expect.poll(()=>page.evaluate(isBread=>{
   const draft=JSON.parse(localStorage.getItem('bh_session_v1')??'null');
   return draft&&[draft.numItems,draft.recipeGenerated,isBread?draft.sandwichParty?.qtys?.['baguette-jambon-beurre']:draft.pizzaParty?.qtys?.margherita];
 },bread)).toEqual([4,true,1]);
});
