// Round 77 (18 Dec 2026, owner-approved, three fixes before the beta): (A) "Find a bake time starting now" opens the
// bake-time question on the proposed bake, said in one line, nothing recorded; (B) a missed step the plan depends on (Make
// Poolish / Make Biga, the starter's pre-mix feed) is named first by the bar, Preparation's button and home, until it is
// answered or Start Dough is recorded; (C) one jar: at most two bakes to a shared feed, the pair the same from every
// bake's view; two bakes of one name at one time are told apart by quantity, else order.
const {test}=require('node:test'),a=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const resolve=Module._resolveFilename;
Module._resolveFilename=function(r,...x){return resolve.call(this,r.startsWith('@/')?path.join(__dirname,'..',r.slice(2)):r,...x);};
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,resolveJsonModule:true},fileName:f}).outputText,f);
require.extensions['.ts']=compile;require.extensions['.tsx']=compile;
const G=require('../app/utils/guideProgress.ts');
const S=require('../app/utils/sharedStarter.ts');
const {twinOrderWord}=require('../app/utils/twinBakes.ts');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const page=read('app/[locale]/page.tsx'),guide=read('app/components/BakeGuide.tsx'),journal=read('app/lib/localJournal.ts');
const code=s=>s.split('\n').filter(l=>!/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');

const H=3600000,day=Date.parse('2026-12-30T00:00:00+08:00'),at=h=>day+h*H;
// The reviewer's bake: poolish 7:00am, Start Dough 4:30pm, rest, fridge, take-out, oven the next day.
const poolishPlan=(done={})=>[
  {step:1,at:at(7),phase:'preparation',action:true,done:!!done.pref,asks:'poolish'},
  {step:2,at:at(16.5),phase:'preparation',action:true,done:!!done.mix,mix:true},
  {step:3,at:at(16.85),phase:'preparation',action:false,done:false},
  {step:4,at:at(18.25),phase:'preparation',action:true,done:false},
  {step:5,at:at(24+15.5),phase:'preparation',action:true,done:false},
  {step:6,at:at(24+18.75),phase:'cooking',action:true,done:false},
  {step:7,at:at(24+19.5),phase:'cooking',action:true,done:false},
];

test('B: the reviewer\'s case, 1:20pm, poolish at 7:00am unrecorded: the poolish is named first, as a question', () => {
  const steps=poolishPlan();
  a.deepEqual(G.clockMark(steps,at(13+1/3)),{step:1,kind:'now',held:true});
  a.equal(G.missedKeyStep(steps,at(13+1/3)).step,1);
  a.deepEqual(G.rowStep(steps,at(13+1/3)),{step:1,current:true,asks:'poolish'});
  // Until Start Dough's time: at 4:29pm still the poolish; from 4:30pm the clock leads (the mix, then the folds), never
  // "Make Poolish" at fold time or in the night for a baker who ticks nothing.
  a.equal(G.clockMark(steps,at(16.48)).step,1);
  a.deepEqual(G.clockMark(steps,at(16.6)),G.clockMark(steps.map(({asks,...s})=>s),at(16.6)));
  a.equal(G.missedKeyStep(steps,at(19)),null);a.equal(G.missedKeyStep(steps,at(25)),null);
  // Within its 15 minutes the question is not asked yet: the normal clock (the poolish is Now anyway).
  a.deepEqual(G.clockMark(steps,at(7.2)),{step:1,kind:'now',held:false});
  a.equal(G.missedKeyStep(steps,at(7.2)),null);
  // The oven's time ends it (never a gate).
  a.equal(G.missedKeyStep(steps,at(24+19)),null);
});

test('B: answered or Start Dough recorded, the clock as before', () => {
  // Without the flag (main's snapshot), the same steps give main's marks: "Next: Start Dough" after the poolish's rest.
  const plain=poolishPlan().map(({asks,...s})=>s);
  a.deepEqual(G.clockMark(plain,at(13+1/3)),{step:2,kind:'next',held:false});
  // Recorded poolish: the normal timeline.
  a.deepEqual(G.clockMark(poolishPlan({pref:true}),at(13+1/3)),G.clockMark(plain.map(s=>s.step===1?{...s,done:true}:s),at(13+1/3)));
  a.equal(G.missedKeyStep(poolishPlan({pref:true}),at(13+1/3)),null);
  // Start Dough recorded, the poolish never ticked: the question goes.
  const mixed=poolishPlan({mix:true});
  a.equal(G.missedKeyStep(mixed,at(15)),null,'Start Dough recorded early');
  a.equal(G.missedKeyStep(mixed,at(17)),null);
  a.deepEqual(G.clockMark(mixed,at(17)),G.clockMark(mixed.map(({asks,...s})=>s),at(17)));
  a.deepEqual(G.rowStep(mixed,at(17)),G.rowStep(mixed.map(({asks,...s})=>s),at(17)));
});

test('B: a direct dough is unchanged; a sourdough pre-mix feed and a biga ask the same way', () => {
  const direct=poolishPlan().slice(1).map(({asks,...s})=>s);
  for(const h of [13,16.7,17,20])a.equal(G.missedKeyStep(direct,at(h)),null);
  const feed=[{step:1,at:at(9),phase:'preparation',action:true,done:false,asks:'feed'},{step:2,at:at(15),phase:'preparation',action:true,done:false,mix:true},{step:3,at:at(24+10),phase:'cooking',action:true,done:false}];
  a.deepEqual(G.rowStep(feed,at(12)),{step:1,current:true,asks:'feed'});
  a.equal(G.clockMark(feed,at(12)).step,1);
  a.equal(G.missedKeyStep(feed,at(15.5)),null,'the mix\'s time has come');
  a.equal(G.missedKeyStep(feed.map(s=>s.step===1?{...s,done:true}:s),at(12)),null);
  a.equal(G.missedStepQuestion('poolish',false),'Did you make the poolish?');
  a.equal(G.missedStepQuestion('biga',false),'Did you make the biga?');
  a.equal(G.missedStepQuestion('feed',false),'Did you feed the starter?');
  a.equal(G.missedStepQuestion('poolish',true),'Avez-vous préparé le poolish\u00a0?');
  a.equal(G.missedStepQuestion('biga',true),'Avez-vous préparé la biga\u00a0?');
  a.equal(G.missedStepQuestion('feed',true),'Avez-vous rafraîchi le levain\u00a0?');
  // The home row's short form where the question does not fit one line (FitLine, measured in the reader's browser).
  a.deepEqual(['poolish','biga','feed'].map(k=>G.missedStepQuestion(k,false,true)),['Poolish made?','Biga made?','Starter fed?']);
  a.deepEqual(['poolish','biga','feed'].map(k=>G.missedStepQuestion(k,true,true)),['Poolish préparé\u00a0?','Biga préparée\u00a0?','Levain rafraîchi\u00a0?']);
  // Round 94 (owner design): the brown card asks in full; a plain row under it takes the short form.
  a.match(page,/lead: lead\(row, true\)/);
});

test('B: wiring: the guide marks the steps, opens the missed one, home asks', () => {
  a.match(guide,/asks:firstAction\?\(prefermentType==='biga'\?'biga':'poolish'\):starterFeed\?\.kind==='pre_mix'\?'feed':undefined/);
  a.match(guide,/const missed = missedKeyStep\(clockSteps\(\), now\);\n\s*if \(missed\) return missed\.step;/);
  a.match(journal,/if \(asked\) return \{ at: asked\.at, label: name\(asked\), current: true, ask: row!\.asks \};/); // round 94: homeTarget
  // Round 94: the single card is gone; the brown card asks ("Did you make the poolish?").
  a.match(page,/row\.ask \? missedStepQuestion\(row\.ask, fr, short\)/);
});

test('A: "Find a bake time starting now" never records: it opens the bake-time question on the proposal', () => {
  const src=code(page);
  a.match(src,/data:'data-start-now-find',onClick:\(\)=>\{close\(\);openProposedBakeTime\(ask\.at,ask\.find\);\}/);
  a.doesNotMatch(src,/data-start-now-find',onClick:\(\)=>\{close\(\);recordStartNow/);
  // The picker is remounted on the proposal (a mounted Simple picker kept Thu 24 Dec), and the line says it.
  a.match(src,/setEatTime\(new Date\(proposal\.bake\)\);setStarterPlanResetKey\(k=>k\+1\);\n\s*setStartNowProposal\(proposal\.feasible\?proposal\.bake:null\)/);
  a.match(page,/`En commençant maintenant, la cuisson serait \$\{dayMonth\(d,locale\)\} à \$\{formatClock\(d,locale\)\}\.`:`Starting now, your bake would be \$\{dayMonth\(d,locale\)\} \$\{formatClock\(d,locale\)\}\.`/);
});

// C: three live sourdough bakes on one Saturday 1pm feed (the reviewer's case).
const sat=Date.parse('2026-12-19T13:00:00+08:00'),now=Date.parse('2026-12-18T12:00:00+08:00'),sun9=Date.parse('2026-12-20T09:00:00+08:00');
const use=(id,need,bakeAt,mixH,createdH,count)=>({id,name:'the loaves',feedAt:sat,peakAt:sat+5*H,mixAt:sat+mixH*H,ratio:2,need:{mid:need,max:need},createdAt:now-createdH*H,bakeAt,feeds:[{at:sat,ratio:2}],count});
const when=o=>new Date(o).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'Asia/Singapore'}).replace(' ','').toLowerCase();

test('C: three bakes on one feed: the two planned first share it, the third keeps its own; every view adds up', () => {
  const A=use('a',120,sun9,5,3,'2 loaves'),B=use('b',165,sun9,5,2,'3 loaves'),C=use('c',120,sun9+75*60000,5.5,1,'2 loaves');
  const all=[A,B,C],view=u=>S.sharedStarterFeedFor(u,all.filter(o=>o!==u),now);
  const sa=view(A),sb=view(B);
  a.equal(sa.otherId,'b');a.equal(sb.otherId,'a');a.equal(view(C),null);
  a.deepEqual({...sa,leads:undefined,otherId:undefined},{...sb,leads:undefined,otherId:undefined},'both bakes read the same numbers');
  a.equal(sa.build.total,380);a.equal(sa.keep,95);
  a.equal(sa.build.total-sa.first.dough-sa.second.dough,sa.keep,'the allocation adds up');
  a.deepEqual(S.sharedFeedDestinations(sa,false,when).map(d=>`${d.label} ${d.grams}`),['9:00am · 2 loaves 120','9:00am · 3 loaves 165','Keep in the jar 95']);
  // The same pairs whatever order the bakes are listed in.
  for(const order of [[C,B,A],[B,C,A]])for(const u of order)a.equal(S.sharedStarterFeedFor(u,order.filter(o=>o!==u),now)?.otherId??null,view(u)?.otherId??null);
  // A new bake never plans on a feed two others share; the bake paired with this one stays offered.
  a.deepEqual(S.unpairedStarterUses([A,B],now).map(u=>u.id),[]);
  a.deepEqual(S.unpairedStarterUses([B,C],now,A).map(u=>u.id),['b','c'],'B is this bake\'s partner, C is free');
  a.deepEqual(S.unpairedStarterUses([A],now).map(u=>u.id),['a'],'one other bake: as before');
});

test('C: two same-time twins: the quantity when it differs, else the order', () => {
  const A=use('a',120,sun9,5,3,'2 loaves'),B=use('b',120,sun9,5,2,'2 loaves');
  const s=S.sharedStarterFeedFor(A,[B],now);
  a.deepEqual(S.sharedFeedDestinations(s,false,when).map(d=>d.label),['9:00am loaves · first','9:00am loaves · second','Keep in the jar']);
  const fr=S.sharedStarterFeedFor({...A,name:'les pains'},[{...B,name:'les pains'}],now);
  a.deepEqual(S.sharedFeedDestinations(fr,true,()=>'9h00').map(d=>d.label),['Pains de 9h00 · première','Pains de 9h00 · seconde','Reste dans le bocal']);
  a.match(S.sharedFeedLine(s,false,g=>`${g} g`,when),/for the loaves \(first\), .* for the loaves \(second\)$/);
  // Different bake times keep their times (round 9).
  const B2=use('b',120,sun9+H,5,2,'2 loaves');
  a.deepEqual(S.sharedFeedDestinations(S.sharedStarterFeedFor(A,[B2],now),false,when).map(d=>d.label),['9:00am loaves','10:00am loaves','Keep in the jar']);
  a.equal(twinOrderWord(0,2,true),'première');a.equal(twinOrderWord(1,2,true),'seconde');a.equal(twinOrderWord(1,3,true),'deuxième');a.equal(twinOrderWord(1,2,false),'second');
});

test('C, rule B: with zero or one other bake the shared feed is main\'s, field for field', () => {
  const A=use('a',120,sun9,5,3),B=use('b',165,sun9+H,5.25,2),C=use('c',90,sun9,4.5,1);
  for(const [x,y] of [[A,B],[B,A],[A,C],[C,B]]){
    const s=S.sharedStarterFeedFor(x,[y],now);
    a.ok(s);a.equal(s.otherId,y.id);
    a.equal('count' in s.first||'count' in s.second,false,'no field without a count');
  }
  a.equal(S.sharedStarterFeedFor(A,[],now),null);
  a.match(read('app/utils/sharedStarter.ts'),/if \(rest\.length <= 1\) return pairFeedFor\(own, others, now\);/);
});
