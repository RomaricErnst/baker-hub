// Round 43: the Bake Line (owner: Vertical line + Dough route's big durations). The geometry is pure and
// display-only: it reads the arrays the plan's rows and the .ics calendar read, and never changes a plan.
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const {utils}=require('./load-production.cjs');
require.extensions['.tsx']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},fileName:filename}).outputText,filename);
const L=require('../app/utils/bakeLine.ts');
const {keyPlanEvents,buildPlanCalendar}=require('../app/utils/planCalendar.ts');
const {busyHit}=require('../app/utils/scheduleAvailability.ts');
const React=require('react');const {renderToStaticMarkup}=require('react-dom/server');
const {BakeLineList,BakeLineMini,BakeLineBar}=require(path.join(__dirname,'../app/components/BakeLine.tsx'));
const H=3600000;
const at=(d,h,m=0)=>new Date(2026,11,d,h,m);

// The prototypes' plan: Neapolitan, Fri 4 Dec 6:00pm → Sat 7:30pm, asleep Fri 11pm–Sat 7am.
const bake=at(5,19,30),bakeEnd=at(5,20,30);
const night={label:'Friday night',from:at(4,23),to:at(5,7)};
function plan(blocks=[night],style='neapolitan',start=at(4,18),temp=22){
 return utils.buildSchedule(start,bake,blocks,temp,45,'hand',style,4,1,undefined,1,undefined,'all');
}
/** Builds the line as the page will: rows = the calendar's events with the rows' busy tag (busyHit). */
function lineFor(s,{blocks=[night],locale='en',extra={}}={}){
 const fr=locale.startsWith('fr');
 const events=keyPlanEvents(s.availabilityActions,fr,{});
 const busy=(key,t)=>blocks.some(b=>busyHit({id:key,at:t},+b.from,+b.to));
 const first=events.find(e=>e.key==='mix');
 const steps=events.filter(e=>e!==first).map(e=>({key:e.key,at:e.at,label:e.label,busy:busy(e.key,e.at)}));
 return {events,model:L.buildBakeLine({locale,start:first.at,startKey:'mix',startLabel:first.label,startBusy:busy('mix',first.at),steps,bakeAt:bake,bakeEnd,actions:s.availabilityActions,blocks,...extra})};
}

test('the plan is as the prototypes drew it (fixture check)',()=>{
 const ids=plan().availabilityActions.map(a=>a.id);
 assert.deepEqual(ids,['mix','mix-finish','fold-1','fold-2','divide','cold-in-2','cold-out-2','preheat','bake']);
});

test('spells: where the dough is, with its length in words (EN and FR)',()=>{
 const {model}=lineFor(plan());
 assert.deepEqual(model.spells.map(s=>s.label),['Room temp · 2 h 45','Fridge · 18 h 45','Out of the fridge · 4 h','Oven · 1 h']);
 const fr=lineFor(plan(),{locale:'fr'}).model;
 assert.deepEqual(fr.spells.map(s=>s.label),['Ambiante · 2 h 45','Frigo · 18 h 45','Hors du frigo · 4 h','Four · 1 h']);
 // Each spell's words are written once, in its first part, in readable type (never a count).
 const labels=model.gaps.concat([model.tail]).flatMap(g=>g?g.parts.map(p=>p.spellLabel).filter(Boolean):[]);
 assert.deepEqual(labels,['Room temp · 2 h 45','Fridge · 18 h 45','Out of the fridge · 4 h','Oven · 1 h']);
});

test('the summary leads: EN and FR',()=>{
 assert.equal(lineFor(plan()).model.summary,'Fri 6:00pm to Sat 7:30pm: 2 h 45 at room temperature, 18 h 45 in the fridge, 4 h out, then the bake. No steps in your busy times.');
 assert.equal(lineFor(plan(),{locale:'fr'}).model.summary,'Du ven. 18h00 au sam. 19h30 : 2 h 45 à température ambiante, 18 h 45 au frigo, 4 h hors du frigo, puis la cuisson. Aucune étape pendant vos indisponibilités.');
 // No busy times: no sentence about them.
 assert.doesNotMatch(lineFor(plan([]),{blocks:[]}).model.summary,/busy/);
});

test('busy times: hatched, named, "Nothing to do until 3:30pm", never a step count',()=>{
 const {model}=lineFor(plan());
 assert.equal(model.busy.length,1);
 assert.equal(model.busy[0].label,'Asleep · until Sat 7:00am');
 assert.equal(model.busy[0].note,'Nothing to do until 3:30pm');
 assert.equal(lineFor(plan(),{locale:'fr'}).model.busy[0].note,'Rien à faire avant 15h30');
 for(const b of model.busy) assert.doesNotMatch(`${b.label} ${b.note??''}`,/\bsteps?\b|\d+ étape|Work|travail/i);
 // The busy part of the fridge gap carries the label; the fridge's own label stays in its first part.
 const fridgeGap=model.gaps.find(g=>g&&g.parts.some(p=>p.busy));
 assert.equal(fridgeGap.parts.filter(p=>p.busy).length,1);
 assert.ok(fridgeGap.parts.every(p=>p.spell==='fridge'));
});

test('a step in busy time is its own dot with a gold ring (the rows\' busy tag), not a band count',()=>{
 // A "School run" from 7:00pm to 8:00pm covers the folds.
 const school={label:'School run',from:at(4,19),to:at(4,20)};
 const s=plan([school]);
 const {model}=lineFor(s,{blocks:[school]});
 const folds=model.rows.find(r=>r.keys.includes('folds'));
 assert.equal(folds.busy,true);
 assert.equal(model.rows.filter(r=>r.busy).length,1);
 assert.equal(model.busy[0].label,'School run · until 8:00pm');
 assert.match(model.summary,/1 step in your busy times\.$/);
});

test('one renderer: the line ≡ the rows ≡ the .ics calendar (same steps, same times)',()=>{
 for(const [style,start,temp,locale] of [['neapolitan',at(4,18),22,'en'],['pain_campagne',at(4,15),19,'fr'],['focaccia',at(5,8),24,'en']]){
  const s=plan([night],style,start,temp);
  const {events,model}=lineFor(s,{locale});
  const ics=buildPlanCalendar({title:'T',events,bakeAt:bake,bakeEnd,bakeLabel:locale==='fr'?'Enfourner':'Bake',bakeId:'x',now:at(1,0)});
  const vevents=ics.replace(/\r\n /g,'').split('BEGIN:VEVENT').slice(1).map(v=>({start:/DTSTART:(\S+)/.exec(v)[1],summary:/SUMMARY:(.*)/.exec(v)[1].replace(/ · T$/,'').replace(/\\([,;])/g,'$1')}));
  const icsSteps=vevents.flatMap(v=>v.summary.split(' · ').map(label=>({label,start:v.start})));
  const lineSteps=model.rows.flatMap(r=>r.labels.map(label=>({label,at:+r.at})));
  // Same steps.
  assert.deepEqual(lineSteps.map(x=>x.label).sort(),icsSteps.map(x=>x.label).sort(),style);
  // Same times: each line step on the quarter of its calendar event's step (the calendar groups steps within 20 min).
  const exact=new Map(events.map(e=>[e.label,+e.at]));exact.set(locale==='fr'?'Enfourner':'Bake',+bake);
  for(const x of lineSteps) assert.equal(x.at,Math.round(exact.get(x.label)/9e5)*9e5,`${style} ${x.label}`);
  // And the dots are the rows.
  const h=L.horizontalLine(model,{width:300});
  assert.deepEqual(h.dots.map(d=>d.key),model.rows.map(r=>r.key));
 }
});

test('rows group exactly as Your plan grouped them (same time shares a row; the first action and the bake never)',()=>{
 const start=at(4,18);
 const rows=L.lineRows({locale:'en',start,startKey:'mix',startLabel:'Start Dough',bakeAt:bake,actions:[],
  steps:[{key:'cold-out-2',at:at(5,15,32),label:'Take out'},{key:'divide',at:at(5,15,28),label:'Shape'},{key:'preheat',at:at(5,18,45),label:'Preheat'}],editable:['preheat']});
 assert.deepEqual(rows.map(r=>r.labels.join(' · ')),['Start Dough','Take out · Shape','Preheat','Bake']);
});

test('compression: a spell over 3 h is 72 px with a break mark; short gaps keep their time',()=>{
 const {model}=lineFor(plan());
 const parts=model.gaps.flatMap(g=>g?g.parts:[]);
 for(const p of parts){
  const h=(p.to-p.from)/H;
  if(h>3){assert.equal(p.broken,true);assert.ok(p.height>=56&&p.height<=72);}
  else assert.equal(p.broken,false);
 }
 assert.equal(L.partHeight(0.25,false).height,0);
 assert.equal(L.partHeight(2,false).height,40);
 assert.deepEqual(L.partHeight(18.75,false),{height:72,broken:true});
});

test('sourdough: a plain ready band on its own lane, its words on Start Dough, clear of the night',()=>{
 const s=plan([night],'pain_au_levain',at(5,7),22);
 const events=keyPlanEvents(s.availabilityActions,false,{});
 const first=events.find(e=>e.key==='mix');
 const steps=[{key:'starter-pre_mix-1',at:at(4,21),label:'Feed the starter'},...events.filter(e=>e!==first).map(e=>({key:e.key,at:e.at,label:e.label}))];
 const model=L.buildBakeLine({locale:'en',start:at(4,21),startKey:'starter-pre_mix-1',startLabel:'Feed the starter',steps:steps.slice(1).concat([{key:'mix',at:first.at,label:first.label}]),bakeAt:bake,actions:s.availabilityActions,blocks:[night],starterBand:{from:+at(5,5,40),to:+at(5,9,10)}});
 const mix=model.rows.find(r=>r.keys.includes('mix'));
 assert.equal(mix.starterReady,'Starter ready 6–9am');
 assert.equal(mix.inBusy,false);
 assert.equal(model.rows[0].dot,'starter');
 assert.match(model.summary,/Starter ready 6–9am\./);
 const fr=L.buildBakeLine({locale:'fr',start:at(4,21),startKey:'starter-pre_mix-1',startLabel:'Rafraîchir',steps:[{key:'mix',at:first.at,label:'Pétrir'}],bakeAt:bake,actions:s.availabilityActions,blocks:[night],starterBand:{from:+at(5,5,40),to:+at(5,9,10)}});
 assert.equal(fr.rows.find(r=>r.keys.includes('mix')).starterReady,'Levain prêt 6h–9h');
 // The lane spans are a band and a line, never a curve: two kinds only.
 const kinds=new Set(model.gaps.flatMap(g=>g?g.parts.flatMap(p=>p.starter.map(x=>x.kind)):[]));
 for(const k of kinds) assert.ok(k==='line'||k==='ready');
});

test('Now on bake day: where the dough is and the next step, from the clock (EN and FR)',()=>{
 const {model}=lineFor(plan());
 const next={key:'cold-out-2',label:'Take the shaped dough out of the fridge',at:+at(5,15,30)};
 assert.equal(L.nowLine(model,+at(5,10),next,'en'),'Now: in the fridge · out at 3:30pm (in\u00a05\u00a0h\u00a030)');
 assert.equal(L.nowLine(model,+at(5,10),next,'fr'),'Maintenant : au frigo · sortie à 15h30 (dans\u00a05\u00a0h\u00a030)');
 assert.equal(L.nowLine(model,+at(5,17),{key:'preheat',label:'Preheat',at:+at(5,18,45)},'en'),'Now: out of the fridge · preheat at 6:45pm (in\u00a01\u00a0h\u00a045)');
 assert.equal(L.nowLine(model,+at(4,12),{key:'mix',label:'Start Dough',at:+at(4,18)},'en'),null); // before the dough
});

test('horizontal zooms: a shared scale for options, compression with breaks for the bar',()=>{
 const a=lineFor(plan()).model;
 const later=utils.buildSchedule(at(5,7,30),new Date(+bake-15*60000),[night],22,45,'hand','neapolitan',4,1,undefined,1,undefined,'all');
 const evs=keyPlanEvents(later.availabilityActions,false,{});const f=evs.find(e=>e.key==='mix');
 const b=L.buildBakeLine({locale:'en',start:f.at,startKey:'mix',startLabel:f.label,steps:evs.filter(e=>e!==f).map(e=>({key:e.key,at:e.at,label:e.label})),bakeAt:new Date(+bake-15*60000),actions:later.availabilityActions,blocks:[night]});
 const scale=L.sharedScale([a,b]);
 const ha=L.horizontalLine(a,{width:300,...scale}),hb=L.horizontalLine(b,{width:300,...scale});
 assert.ok(hb.dots[0].x>ha.dots[0].x,'a later start sits further right on the shared scale');
 for(const h of [ha,hb]) for(const d of h.dots) assert.ok(d.x>=0&&d.x<=300);
 const bar=L.horizontalLine(a,{width:300,compress:true,now:+at(5,10)});
 assert.ok(bar.breaks.length>=1);
 assert.ok(bar.now>0&&bar.now<300);
 const xs=bar.dots.map(d=>d.x);assert.deepEqual([...xs].sort((p,q)=>p-q),xs);
});

test('render: the rows are the list, the rail is aria-hidden, a hidden summary leads; no red, no "Work"',()=>{
 const {model}=lineFor(plan());
 const html=renderToStaticMarkup(React.createElement(BakeLineList,{model,fr:false,renderRow:r=>React.createElement('span',null,r.labels.join(' · '))}));
 assert.match(html,/^<div data-bake-line="true"><p class="bh-visually-hidden" data-line-summary="true">Fri 6:00pm to Sat 7:30pm/);
 assert.equal((html.match(/<li data-line-row=/g)||[]).length,model.rows.length);
 // The gaps are list items hidden from screen readers.
 assert.equal((html.match(/<li data-line-gap/g)||[]).length,0);
 assert.ok((html.match(/<li aria-hidden="true" data-line-gap/g)||[]).length>0);
 assert.match(html,/data-line-spell-label="true"[^>]*>Fridge · 18 h 45</);
 assert.match(html,/Nothing to do until 3:30pm/);
 assert.doesNotMatch(html,/#?(?:red|C4522A|ff0000)|⚠|Work/i);
 // Every gutter and gap is aria-hidden.
 const mini=renderToStaticMarkup(React.createElement(BakeLineMini,{model}));
 assert.match(mini,/aria-hidden="true"/);
 const bar=renderToStaticMarkup(React.createElement(BakeLineBar,{model,now:+at(5,10),locale:'en'}));
 assert.match(bar,/data-line-now/);
 assert.equal((bar.match(/data-line-dot-button/g)||[]).length,model.rows.length);
});

test('ticks add a check on a dot and never move Now',()=>{
 const {model}=lineFor(plan());
 const now=+at(5,10);
 const a=renderToStaticMarkup(React.createElement(BakeLineBar,{model,now,locale:'en'}));
 const b=renderToStaticMarkup(React.createElement(BakeLineBar,{model,now,locale:'en',done:new Set(['mix','folds'])}));
 const nowX=h=>/data-line-now"?[^>]*><line x1="([\d.]+)"/.exec(h)?.[1];
 assert.equal(nowX(a),nowX(b));
 assert.ok(b.includes('var(--sage)'));
});

test('the ready line sits under Start Dough in French too (a feed named "avant le pétrissage" is not the mix)',()=>{
 const s=plan([night],'pain_au_levain',at(5,7),22);
 const ev=keyPlanEvents(s.availabilityActions,true,{});const f=ev.find(e=>e.key==='mix');
 const m=L.buildBakeLine({locale:'fr',start:at(5,4),startKey:'starter-pre_mix-1',startLabel:'Rafraîchir avant le pétrissage',startStarter:true,steps:[{key:'mix',at:f.at,label:'Pétrir la pâte'}],bakeAt:bake,actions:s.availabilityActions,blocks:[night],starterBand:{from:+at(5,5,40),to:+at(5,9,10)}});
 assert.equal(m.rows.find(r=>r.starterReady).keys[0],'mix');
 assert.equal(m.rows[0].dot,'starter');
});

test('a busy time is named once, however many parts it spans',()=>{
 const s=plan([night],'pain_au_levain',at(4,23,30),22);
 const ev=keyPlanEvents(s.availabilityActions,false,{});const f=ev.find(e=>e.key==='mix');
 const m=L.buildBakeLine({locale:'en',start:f.at,startKey:'mix',startLabel:f.label,steps:ev.filter(e=>e!==f).map(e=>({key:e.key,at:e.at,label:e.label})),bakeAt:bake,actions:s.availabilityActions,blocks:[night]});
 const parts=m.gaps.flatMap(g=>g?g.parts:[]);
 assert.ok(parts.filter(p=>p.busy).length>1,'the night spans several parts');
 assert.equal(parts.filter(p=>p.busyLabel).length,1);
});
