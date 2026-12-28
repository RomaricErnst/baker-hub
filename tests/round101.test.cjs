const {test,beforeEach}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
require('./load-production.cjs');
// Round 101 (23 Dec 2026, trust blockers; CLAUDE.md, round 101). One test per fix where logic allows; the journeys
// are in tests/mobile/round101.spec.cjs.
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
function storage(){const values=new Map();return {getItem:k=>values.has(k)?values.get(k):null,setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k),values};}
beforeEach(()=>{global.localStorage=storage();});

test('1: a restored bake takes its baked counts back, and a tab that only mounted reports nothing',()=>{
 const page=read('app/[locale]/page.tsx');
 const apply=page.slice(page.indexOf('function applySession('),page.indexOf('// Bake again with fewer pizzas'));
 assert.ok(apply.length>1000,'applySession found');
 assert.match(apply,/setBakedPartyQtys\(session\.pizzaParty\?\.bakedQtys \?\? \{\}\)/);
 assert.match(apply,/if \(session\.bakedDone\) setBakedDone\(true\)/);
 assert.match(apply,/setPizzaPartyQtys\(validQtys\)/);
 const tab=read('app/components/pizzaParty/BakeTab.tsx');
 assert.match(tab,/if \(countsReported\.current === doneCounts\) return;/,'no report of the counts it mounted with');
});

test('2: the sign-in intent ends when the sheet closes without a sign-in, and survives the trip to Google',()=>{
 const header=read('app/components/Header.tsx');
 assert.match(header,/if \(authSheetWasOpen\.current && !user && !oauthLeaving\.current\) clearAuthIntent\(\);/);
 assert.match(header,/oauthLeaving\.current = true;\s*\n\s*await supabase\.auth\.signInWithOAuth/);
 assert.match(header,/addEventListener\('pagehide', leaving\)/);
});

test('3: a tick whose step left the list is dropped, never moved onto the step that took its number',()=>{
 const {guideStepSignatures,remapCompletedSteps}=require('../app/utils/guideProgress.ts');
 const step=title=>({phase:'preparation',title});
 const before=guideStepSignatures([null,step('Take starter out of the fridge'),step('Feed the starter'),step('Last feed before mixing'),step('Start Dough')]);
 const after=guideStepSignatures([null,step('Feed the starter'),step('Last feed before mixing'),step('Start Dough')]);
 assert.deepEqual(remapCompletedSteps([1],before,after),[],'the take-out tick goes with its step');
 assert.deepEqual(remapCompletedSteps([1,2],before,after),[1],'the feed keeps its own tick');
 // The list kept its length (a trailing slot of the old list): the tick still does not land on the feed.
 const padded=[...after,''];
 assert.equal(padded.length,before.length);
 assert.deepEqual(remapCompletedSteps([1],before,padded),[]);
 assert.deepEqual(remapCompletedSteps([1,4],before,padded),[3],'Start Dough is found by its title');
 // A language switch still keeps the numbers.
 const fr=guideStepSignatures([null,step('Sortir le levain du réfrigérateur'),step('Rafraîchir le levain'),step('Rafraîchir avant le pétrissage'),step('Pétrir la pâte')]);
 assert.deepEqual(remapCompletedSteps([1,3],before,fr),[1,3]);
 // A restored bake waits for its steps with the saved titles (BakeGuide).
 const guide=read('app/components/BakeGuide.tsx');
 assert.match(guide,/knownSignatures\.current = current\.some\(Boolean\) \? current : savedSignatures;/);
 assert.match(guide,/savedSteps\.every\(sig => sig === null \|\| typeof sig === 'string'\)/,'the saved list starts with an empty slot');
});

test('4: while the choices are edited and the recipe is not updated, nothing is written to the journal or the plan snapshot',()=>{
 const page=read('app/[locale]/page.tsx');
 assert.match(page,/const planUnaccepted = recipeGenerated && \(protocolStale \|\| !!acceptedPlan\?\.bakeAt && !!eatTime && \+eatTime !== acceptedPlan\.bakeAt && !mixExecution && !execution\) && !starterRecoveryPending;/);
 assert.match(page,/const refreshAcceptedJournal = \(\) => planUnaccepted \? false : refreshCurrentJournalSnapshot\(buildSessionPayload\(\)\);/);
 assert.equal((page.match(/refreshCurrentJournalSnapshot\(/g)||[]).length,1,'every refresh goes through the accepted-plan guard');
 const guide=read('app/components/BakeGuide.tsx');
 assert.match(guide,/const planSnapshot = progressScope && !planUnaccepted && /);
});

test('5: a preset with nothing to cover in a too-short window is applied to the first window that holds one',()=>{
 const picker=read('app/components/SchedulePicker.tsx');
 assert.match(picker,/const lateNights = !!saved\?\.sleep\.enabled && had!\.nights === 0 && freshNights\.length > 0;/);
 assert.match(picker,/const lateWork = !!saved\?\.work\.enabled && had!\.workdays === 0 && freshWorkdays\.length > 0;/);
 // The window itself: a bake two hours away holds no night, the same bake two days on holds two.
 const {recurringBlockEntries}=require('../app/utils/scheduleAvailability.ts');
 const sleep={enabled:true,from:'23:00',to:'07:00'};
 const now=new Date(2026,11,20,9,0);
 assert.equal(recurringBlockEntries('sleep',sleep,now,new Date(2026,11,20,11,0)).length,0);
 assert.equal(recurringBlockEntries('sleep',sleep,now,new Date(2026,11,22,19,0)).length,2);
});

test('6: Bake again takes the usual oven only when last time\'s oven was assumed',()=>{
 const {rebakeUsualOven}=require('../app/utils/usualOven.ts');
 const profile={ovenTypePizza:'pizza_oven',ovenTypeBread:'dutch_oven'};
 assert.equal(rebakeUsualOven({tab:'simple',ovenType:'home_oven_standard'},profile,'pizza'),'pizza_oven');
 assert.equal(rebakeUsualOven({tab:'simple',ovenType:'standard_bread'},profile,'bread'),'dutch_oven');
 assert.equal(rebakeUsualOven({tab:'simple',ovenType:null},profile,'pizza'),'pizza_oven');
 // An oven the baker chose for that bake is kept: Simple's "Change", a Custom bake, another oven than the standard one.
 assert.equal(rebakeUsualOven({tab:'simple',ovenType:'home_oven_standard',simpleOvenChanged:true},profile,'pizza'),null);
 assert.equal(rebakeUsualOven({tab:'custom',ovenType:'home_oven_standard'},profile,'pizza'),null);
 assert.equal(rebakeUsualOven({tab:'simple',ovenType:'home_oven_steel'},profile,'pizza'),null);
 // No usual oven, a standard one, or one the style cannot bake in: last time's oven stays.
 assert.equal(rebakeUsualOven({tab:'simple',ovenType:'home_oven_standard'},null,'pizza'),null);
 assert.equal(rebakeUsualOven({tab:'simple',ovenType:'home_oven_standard'},{ovenTypePizza:'home_oven_standard'},'pizza'),null);
 assert.equal(rebakeUsualOven({tab:'simple',ovenType:'standard_bread'},profile,'bread',['standard_bread','steam_oven']),null);
 assert.match(read('app/[locale]/page.tsx'),/\.\.\.\(simpleOvenChanged \? \{simpleOvenChanged: true\} : \{\}\)/,'the choice is saved with the bake');
});

test('7: the pizza cards page offers the rating in its bar once every pick is baked or the bake time has passed',()=>{
 const tab=read('app/components/pizzaParty/BakeTab.tsx');
 // Round 110 (3.2): with pizzas chosen, once the last is baked (or the bake is two hours past); not from the bake time on.
 assert.match(tab,/const rateOffered = !!onRate && !!onBack && \(bakeOver \|\| \(allSelectedDone && !bakedEarly\)\);/);
 assert.match(tab,/oneLineCta\(l === 'fr' \? 'Noter cette fournée' : 'Rate this bake'\)/);
 const guide=read('app/components/BakeGuide.tsx');
 assert.match(guide,/oneLineCta\(fr \? 'Noter cette fournée' : 'Rate this bake'\)/,'the bread path\'s own words');
 // Save and Share step back when the bar holds the brown button.
 const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),ts=require('typescript');
 require.extensions['.tsx']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},fileName:filename}).outputText,filename);
 const Completion=require('../app/components/JourneyCompletion.tsx').default;
 const brown=html=>(html.match(/background:var\(--terra\)/g)||[]).length;
 const props={isFr:false,onSave(){},onShare(){}};
 assert.equal(brown(renderToStaticMarkup(React.createElement(Completion,props))),1);
 assert.equal(brown(renderToStaticMarkup(React.createElement(Completion,{...props,quiet:true}))),0);
});

test('8: one note per bake: both older texts are kept, the rating sheet\'s second, and one save writes both',()=>{
 const {mergeNotes}=require('../app/utils/bakeNotes.ts');
 assert.equal(mergeNotes('Dough a bit sticky.','Hotter oven.'),'Dough a bit sticky.\nHotter oven.');
 assert.equal(mergeNotes('','Hotter oven.'),'Hotter oven.');
 assert.equal(mergeNotes('Dough a bit sticky.',''),'Dough a bit sticky.');
 assert.equal(mergeNotes('Same.','Same.'),'Same.');
 assert.equal(mergeNotes('Sticky.','Sticky.\nHotter oven.'),'Sticky.\nHotter oven.','already merged: unchanged');
 assert.equal(mergeNotes(undefined,null),'');
 assert.equal(mergeNotes('a'.repeat(1500),'b'.repeat(1500)).length,2000);
 const J=require('../app/lib/localJournal.ts');
 const bake=(over={})=>({bakeType:'pizza',styleKey:'neapolitan',bakeName:'',numItems:4,itemWeight:260,kitchenTemp:24,eatTime:Date.UTC(2026,11,25,11),recipeGenerated:true,tab:'simple',...over});
 const entry=J.recordGeneratedBake(bake({resultNotes:'Dough a bit sticky.'}),1000).entry;
 assert.equal(J.getJournalEntry(entry.id).note,'Dough a bit sticky.','"Notes for next time" shows in the rating sheet');
 // A bake stored with both texts.
 const raw=JSON.parse(localStorage.getItem('bh_journal_v1'));raw[0].note='Hotter oven.';localStorage.setItem('bh_journal_v1',JSON.stringify(raw));
 assert.equal(J.getJournalEntry(entry.id).note,'Dough a bit sticky.\nHotter oven.');
 // The sheet's save is the bake's one note from then on, emptied included.
 const saved=J.updateJournalEntry(entry.id,{note:'Hotter oven, less salt.'});
 assert.equal(saved.note,'Hotter oven, less salt.');assert.equal(saved.session.resultNotes,'Hotter oven, less salt.');
 assert.equal(J.getJournalEntry(entry.id).note,'Hotter oven, less salt.');
 assert.equal(J.updateJournalEntry(entry.id,{note:''}).note,'');
 assert.equal(J.getJournalEntry(entry.id).note,'');
 // A rating alone leaves the note.
 J.updateJournalEntry(entry.id,{note:'Kept.'});
 assert.equal(J.updateJournalEntry(entry.id,{rating:4}).note,'Kept.');
 // The end of the bake has no second box for a bake with a journal entry; Bake again reads the merged text.
 const page=read('app/[locale]/page.tsx');
 assert.match(page,/const pageNotesChange = journalId \? undefined : setResultNotes;/);
 assert.ok(!/onResultNotesChange=\{setResultNotes\}/.test(page));
 assert.match(page,/setPreviousNote\(rb\?mergeNotes\(snapNote,pendingPreviousNote\.current\)/);
 for(const [file,label] of [['messages/en.json','Notes for next time'],['messages/fr.json','Mes notes pour la prochaine fois']])assert.equal(JSON.parse(read(file)).journal.noteLabel,label);
});

test('9: the two iPhone widths run one after the other, with their timeouts',()=>{
 const yml=read('.github/workflows/iphone-webkit.yml');
 const job=yml.slice(yml.indexOf('  iphone:'),yml.indexOf('  starter-matrix:'));
 assert.match(job,/strategy:\n\s+fail-fast: false\n(\s+#.*\n)*\s+max-parallel: 1\n\s+matrix:\n\s+width:/);
 assert.match(job,/timeout-minutes: 110/);assert.match(job,/timeout-minutes: 100/);
});
