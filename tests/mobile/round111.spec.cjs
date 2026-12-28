// @ts-check
const {test,expect}=require('../../.ci-tools/node_modules/@playwright/test');
const {HOME_RESUME}=require('./home-entry.cjs');
const fs=require('node:fs'),path=require('node:path');

// 24 Dec 2026, round 111 (CLAUDE.md). Owner decision: Home asks "Did you mix the dough?" until the baker ANSWERS. Until
// then Home's card and the bar name no later step as Now and the bar never says "Rising"; it is never a gate (every
// section reachable, nothing recorded by the clock). Leftovers of round 110: a step due now is in the bar on My choices
// too; "Plan updated" names a mix the baker timed by the minute they gave. EN/FR; the suite's widths.
test.use({serviceWorkers:'block',timezoneId:'Asia/Singapore'});
const SGT=s=>Date.parse(s+'+08:00');
const fixture=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8'));
async function install(page,store,at){
 await page.clock.install({time:new Date(at)});
 await page.route('http://127.0.0.1:54321/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));
 await page.addInitScript(([st])=>{if(location.protocol==='about:'||sessionStorage.getItem('r111-seeded'))return;sessionStorage.setItem('r111-seeded','1');localStorage.clear();localStorage.setItem('bh_pointers_v1','all');for(const [k,v] of Object.entries(st))localStorage.setItem(k,String(v));},[store]);
}
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('bh_session_v1')||'null'));
async function noOverflow(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);}
const SHOTS=process.env.R110_SHOTS;
const shot=async(page,name)=>{if(SHOTS)await page.screenshot({path:path.join(SHOTS,`${name}-${page.viewportSize().width}.png`)});};
async function toSection(page,re){await page.locator('.bh-bake-navigator-trigger').first().tap();await page.getByRole('dialog').getByRole('button',{name:re}).first().tap();await page.waitForTimeout(600);}

for(const lang of ['en','fr']){
 const fr=lang==='fr',L=(en,f)=>fr?f:en;
 const url=fr?'/fr':'/';
 test(`${lang}: Home asks about the mix until it is answered; the bar stays on it on every section; the answer's own minute`,async({page})=>{
  // A Simple Neapolitan: Start Dough Thu 17 Dec 8:00pm, folds 9:10pm and 9:40pm, shaping 10:30pm. Nothing recorded.
  await install(page,fixture('r73-neapolitan.json'),SGT('2026-12-17T20:50'));
  const card=page.locator('[data-home-primary]').first(),bar=page.locator('.bh-bake-navigator-trigger').first();
  const ASK=L('Did you mix the dough?','Avez-vous pétri la pâte\u00a0?'),MIX=L('Start Dough','Pétrir la pâte');
  // The guide saves its own plan on a first visit (the fixture's predates Home reading the mix).
  await page.goto(url);await page.locator(HOME_RESUME).first().tap();
  await expect(page.locator('[data-direct-title]:visible').first()).toBeVisible({timeout:20000});
  await page.waitForTimeout(800);
  // 10:37pm: both folds and the shaping are past on the clock. Home still asks, and names no later step.
  await page.goto('about:blank');await page.clock.setSystemTime(new Date(SGT('2026-12-17T22:37')));await page.goto(url);
  // Round 126 (owner, 28 Dec 2026): the shaping leads, the question a small line beside it.
  await expect(card.locator('[data-home-aside]')).toHaveText(ASK,{timeout:20000});
  await expect(card.locator('[data-home-step]')).toContainText(L(/shape/i,/façonn/i));
  await noOverflow(page);
  await shot(page,`111-home-still-asks-${lang}`);
  // Its tap opens the mix; the bar names it, never "Rising"; the page asks once.
  await card.tap();
  await page.locator('[data-mix-aside]:visible').tap();
  await expect(page.locator('[data-direct-title]:visible')).toHaveText(MIX,{timeout:20000});
  await expect(bar).not.toContainText(L('Rising','En pousse'));
  const late=page.locator('[data-late-question]').filter({visible:true});
  await expect(late).toHaveCount(1);
  // Never a gate: every section opens, and the bar says the same on each (My choices included).
  for(const [re,name] of [[L(/^Recipe/,/^Recette/),'recipe'],[L(/^My choices/,/^Mes choix/),'choices'],[L(/^Baking & serving/,/^Cuisson & service/),'oven']]){
   await toSection(page,re);
   await expect(bar).not.toContainText(L('Rising','En pousse'));
   if(name==='choices'){await noOverflow(page);await shot(page,`111-my-choices-bar-${lang}`);}
  }
  // The clock recorded nothing.
  {const s=await stored(page);expect(s.execution).toBeFalsy();expect(s.mixExecution).toBeFalsy();}
  // She answers with the time: "Finished mixing just now · 10:37pm". The clock leads again, and the update line
  // names the mix by that minute (the grid read 10:30pm beside the step's 10:37pm).
  await toSection(page,L(/^Preparation/,/^Préparation/));
  await expect(late.or(page.locator('[data-mix-aside]:visible')).first()).toBeVisible({timeout:20000});if(!await late.count())await page.locator('[data-mix-aside]:visible').tap();
  await expect(late).toHaveCount(1,{timeout:20000});
  await late.locator('[data-late-now]').tap();
  await expect(page.locator('section[data-direct-step]:visible [data-done-one-time]')).toHaveText(L(/Done at 10:37pm$/,/Terminé à 22h37$/),{timeout:20000});
  await expect(page.getByText(L(/Plan updated: Dough mixed (Thu )?10:37pm/,/Plan mis à jour : Pâte pétrie (jeu\. )?22h37/)).first()).toBeVisible({timeout:20000});
  await expect(bar).not.toContainText(L('Now: Start Dough',/Maintenant\s: Pétrir/));
  await noOverflow(page);
  await shot(page,`111-answered-plan-updated-${lang}`);
  // Home no longer asks.
  await page.locator('[data-logo-home]').first().tap();
  await expect(card).toBeVisible({timeout:20000});
  await expect(card.locator('[data-home-step]')).not.toHaveText(ASK);
 });
 // 25 Dec 2026 (WebKit CI, 390 px): the day after, "Napolitaine classique · prévu jeu. 20h00" left the name within a pixel of
 // its room; the line's own measuring never settled there and Home was the error screen. The name is walked across its
 // room in 0.05 px steps, with an inline box's `offsetWidth` rounded outward as WebKit rounds it (Chromium too, then).
 test(`${lang}: the day after, Home's question survives a name as wide as its room`,async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{const d=Object.getOwnPropertyDescriptor(HTMLElement.prototype,'offsetWidth');Object.defineProperty(HTMLElement.prototype,'offsetWidth',{configurable:true,get(){if(getComputedStyle(this).display!=='inline')return d.get.call(this);const r=this.getBoundingClientRect();return Math.ceil(r.right-0.001)-Math.floor(r.left+0.001);}});});
  await install(page,fixture('r73-neapolitan.json'),SGT('2026-12-17T20:02'));
  const card=page.locator('[data-home-primary]').first();
  await page.goto(url);await card.tap();
  await expect(page.locator('[data-direct-title]:visible').first()).toBeVisible({timeout:20000});
  await page.waitForTimeout(800);
  await page.goto('about:blank');await page.clock.setSystemTime(new Date(SGT('2026-12-18T15:16'))); // round 112 (C1): before the take-out, where the question closes (it was 17:16)
  await page.goto(url);
  await expect(card.locator('[data-home-aside]')).toHaveText(L('Did you mix the dough?','Avez-vous pétri la pâte\u00a0?'),{timeout:20000}); // round 126: beside the take-out to come
  await page.evaluate(()=>document.fonts.ready);
  // Round 114: the name is one line that may shorten (CSS), the due time a line of its own: nothing is measured any more.
  expect(await card.locator('[data-home-time]').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  await expect(card).toBeVisible();
  // Round 112 (C1): out of the fridge, a step no unmixed dough can reach: the question has closed, the card names the step.
  await page.goto('about:blank');await page.clock.setSystemTime(new Date(SGT('2026-12-18T17:16')));await page.goto(url);
  await expect(card.locator('[data-home-step]')).toHaveText(L(/out of the fridge/,/^(?:(?:Maintenant|Ensuite)\s:\s)?Sorti/),{timeout:20000});
  {const s=await stored(page);expect(s.execution).toBeFalsy();expect(s.mixExecution).toBeFalsy();}
  expect(errors).toEqual([]);
 });
}
