// @ts-check  (scratch audit, not committed)
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore',locale:'en-GB'});
const SGT=s=>Date.parse(s+'+08:00');
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
const forward=page=>page.locator('.bh-step-actions:visible [data-bh-forward]:visible');
const bar=page=>page.locator('.bh-step-actions:visible, [data-companion-action]:visible').last();
const unnamed=async(page,where)=>{const cdp=await page.context().newCDPSession(page);const {nodes}=await cdp.send('Accessibility.getFullAXTree');const bad=nodes.filter(n=>!n.ignored&&['button','link','checkbox','combobox','textbox','radio','menuitem'].includes(n.role?.value)&&!(n.name?.value||'').trim());
 for(const n of bad){let html='';try{const r=await cdp.send('DOM.resolveNode',{backendNodeId:n.backendDOMNodeId});const o=await cdp.send('Runtime.callFunctionOn',{objectId:r.object.objectId,functionDeclaration:'function(){return this.outerHTML.slice(0,300)+" PARENT "+(this.parentElement?.outerHTML.slice(0,250))}',returnByValue:true});html=o.result.value;}catch(e){}console.log('AX-EMPTY @',where,n.role.value,html);}const dom=await page.evaluate(()=>[...document.querySelectorAll('button,[role=button]')].filter(b=>!(b.getAttribute('aria-label')||b.textContent||b.getAttribute('title')||'').trim()&&!b.getAttribute('aria-labelledby')).map(b=>{const r=b.getBoundingClientRect();return `${Math.round(r.x)},${Math.round(r.y)} ${r.width}x${r.height} hidden=${b.closest('[hidden],[aria-hidden=true]')?1:0} ${b.outerHTML.slice(0,240)} PARENT ${b.parentElement?.outerHTML.slice(0,200)}`;}));console.log('DOM-EMPTY @',where,dom.join('\n'));const snap0=await page.locator('body').ariaSnapshot();console.log('ARIA-EMPTY @',where,snap0.split('\n').filter(l=>/- (button|link|checkbox|combobox|textbox)( \[|:|$)|- (button|link) ""/.test(l)).join('\n'));const snap=await page.evaluate(()=>{const out=[];for(const b of document.querySelectorAll('button, [role=button], summary')){const r=b.getBoundingClientRect();if(!r.width||!r.height)continue;const cs=getComputedStyle(b);if(cs.visibility==='hidden')continue;if(b.closest('[aria-hidden=true]'))continue;
 const name=(b.getAttribute('aria-label')||b.innerText||b.getAttribute('title')||'').trim();if(!name)out.push(b.outerHTML.slice(0,300));}return out;});console.log('UNNAMED @',where,JSON.stringify(snap,null,1));};
test('audit',async({page})=>{
 test.setTimeout(300000);
 await page.clock.install({time:new Date(SGT('2026-12-02T11:00'))});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.goto('/');
 await unnamed(page,'home');
 await page.getByRole('button',{name:/^Pizza/}).first().tap();
 await page.getByRole('button',{name:/^Classic Neapolitan/}).first().tap();
 await page.getByRole('button',{name:/^Quantity →$/}).tap();
 await unnamed(page,'qty');
 await forward(page).tap();await forward(page).tap();
 await unnamed(page,'baketime');
 const whyB=page.locator('summary:visible').filter({hasText:/Why|Pourquoi/}); console.log('WHY count',await whyB.count());
 await page.screenshot({path:'/home/claude/bh-r31-scratch/audit/baketime.png',fullPage:true});
 const date=page.getByLabel('Bake date and time',{exact:true});
 console.log('VALUE BEFORE', await date.inputValue());
 await date.fill('2026-12-02T19:00');await date.blur();
 const go=page.getByRole('button',{name:'Generate my recipe',exact:true});
 await expect(go).toBeEnabled({timeout:30000});await go.tap();
 await page.waitForTimeout(3000);
 await unnamed(page,'after generate');
 await page.screenshot({path:'/home/claude/bh-r31-scratch/audit/sheet.png',fullPage:true});
 await page.getByRole('button',{name:'Bake at 7:30pm'}).first().tap();await page.waitForTimeout(3000);
 await unnamed(page,'recipe');
 await page.screenshot({path:'/home/claude/bh-r31-scratch/audit/recipe.png',fullPage:true});
 const why=page.getByText('Why?').first(); if(await why.count()){await why.tap();await unnamed(page,'why');}
 await bar(page).getByRole('button').last().tap();await page.waitForTimeout(800);await unnamed(page,'shopping');
 await bar(page).getByRole('button').last().tap();await page.waitForTimeout(800);await unnamed(page,'prep');
 await page.screenshot({path:'/home/claude/bh-r31-scratch/audit/prep.png',fullPage:true});
 for(const sum of await page.locator('summary:visible').all()){try{await sum.tap();}catch{}}
 await unnamed(page,'prep summaries open');
 await page.locator('.bh-navigator-band:visible').first().tap();await page.waitForTimeout(500);await unnamed(page,'navigator sheet');
 await page.keyboard.press('Escape');
 // weekday clash
 await page.goto('/');await page.evaluate(()=>{localStorage.clear();localStorage.setItem('bh_profile_v1',JSON.stringify({version:1,blockers:{sleep:{enabled:true,from:'23:00',to:'07:00'},work:{enabled:true,from:'09:00',to:'18:00'}}}));});await page.reload();
 await page.getByRole('button',{name:/^Pizza/}).first().tap();
 await page.getByRole('button',{name:/^Classic Neapolitan/}).first().tap();
 await page.getByRole('button',{name:/^Quantity →$/}).tap();
 await forward(page).tap();await forward(page).tap();
 const d2=page.getByLabel('Bake date and time',{exact:true});await d2.fill('2026-12-03T19:00');await d2.blur();
 await page.waitForTimeout(1500);
 await page.getByRole('button',{name:'Generate my recipe',exact:true}).tap();await page.waitForTimeout(3000);
 await unnamed(page,'clash sheet');
 await page.screenshot({path:'/home/claude/bh-r31-scratch/audit/clash.png',fullPage:true});
});
