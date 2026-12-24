// Round 112 (24 Dec 2026): what a bread's bake time means, shaped breads in a hot kitchen, the mix question's side effects.
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
require('./load-production.cjs');
const S=require('../app/utils/servingTime.ts');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const guide=read('app/components/BakeGuide.tsx'),page=read('app/[locale]/page.tsx');
const at=(h,m=0)=>new Date(2026,11,24,h,m);
const hm=d=>d&&`${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}`;

test('A1: the chosen time is the oven; out and the slices follow from the plan\'s own numbers',()=>{
 const loaf=S.breadTimes('pain_levain',900,at(19));
 assert.deepEqual([loaf.kind,hm(loaf.out),hm(loaf.slice)],['warm','19:50','20:50']); // the owner's example
 const baguette=S.breadTimes('baguette',320,at(19));
 assert.deepEqual([baguette.kind,hm(baguette.out),hm(baguette.slice)],['warm','19:25','19:45']);
 const whole=S.breadTimes('pain_complet',900,at(19));
 assert.deepEqual([whole.kind,hm(whole.slice)],['slice','22:50']);
 assert.equal(S.breadTimes('pain_seigle',750,at(19)).kind,'nextDay');
 const brioche=S.breadTimes('brioche',400,at(19));
 assert.deepEqual([brioche.kind,brioche.slice],['whenCool',null]); // no sourced time: none given
 for(const none of ['pita','greek_pita','piadina','focaccia','fougasse'])assert.equal(S.breadTimes(none,300,at(19)),null,none);
 const line=(kind,t,fr)=>S.breadLine(fr?'19h00':'7:00pm',fr?'19h50':'7:50pm',kind,t,fr).map(p=>p.join(' · '));
 assert.deepEqual(line('warm','8:50pm',false),['In the oven 7:00pm · out 7:50pm · warm slices from 8:50pm','Oven 7:00pm · out 7:50pm · warm slices 8:50pm','Oven 7:00pm · out 7:50pm · slice 8:50pm']);
 assert.deepEqual(line('warm','20h50',true),['Au four à 19h00 · sortie à 19h50 · tranches tièdes dès 20h50','Four 19h00 · sortie 19h50 · tranches tièdes 20h50','Four 19h00 · sortie 19h50 · tranches 20h50']);
 assert.equal(line('nextDay',null,false)[0],'In the oven 7:00pm · out 7:50pm · slice the next day');
 assert.equal(line('whenCool',null,true)[0],'Au four à 19h00 · sortie à 19h50 · à trancher à froid');
});

test('A2: cooling is a range from its low end, and every slice time comes from one function',()=>{
 const r=(s,w,fr)=>S.breadCoolingRange(s,w,fr);
 assert.equal(r('pain_campagne',400),'1–2 h');assert.equal(r('pain_levain',900),'1–3 h');assert.equal(r('pain_levain',900,true),'1–3\u00a0h');
 assert.equal(r('pain_levain',1001),'3–4 h');assert.equal(r('pain_complet',900),'3–4 h');assert.equal(r('pain_seigle',750),'24 h');
 assert.equal(r('pain_au_seigle',800),'2–3 h');assert.equal(r('brioche',400),null);
 // The short breads keep their values.
 assert.equal(r('baguette',320),'20–30 min');assert.equal(r('fougasse',400),'10–15 min');assert.equal(r('focaccia',700),'15 min');
 assert.equal(r('ciabatta',250),'30 min');assert.equal(r('bagel',110),'20 min');assert.equal(r('pain_viennois',200),'30–60 min');
 assert.match(guide,/`Warm slices after 1 h, cleanest after \$\{clean \/ 60\} h\.`/);
 assert.equal((page.match(/breadTimes\(/g)??[]).length,3); // the bake-time question, the clash sheet's options, the Recipe
 assert.doesNotMatch(page,/breadSliceMinutes|breadCoolingUpperMinutes/);
});
