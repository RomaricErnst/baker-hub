// Round 127, 28 Dec 2026: a second group of fresh bakers. CLAUDE.md, "Round 127".
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
require('./load-production.cjs');
const utils=require('../app/utils.ts'),{ROLL_LATE_BREADS,rollTitle}=require('../app/utils/breadProfiles.ts');
const H=3600000,plan=(style,h,t=20,blocks=[],bake=new Date(2027,0,17,13,30))=>utils.buildSchedule(new Date(+bake-h*H),bake,blocks,t,30,'hand',style,6,1,undefined,1,undefined,'all');
test('pocket pita and laffa rise in bulk, rest 15 min and are rolled just before the heat',()=>{
  a.deepEqual([...ROLL_LATE_BREADS],['greek_pita','pita','laffa']);
  for(const style of ['pita','laffa'])for(const h of [3,5,9]){const p=plan(style,h);
    a.ok(p.bulkFermHours>=1,`${style} ${h}: ${p.bulkFermHours}`);a.ok(p.rollStart);a.ok((+p.bakeStart-+p.rollStart)/60000<=15);a.equal(p.finalProofHours,0.25);}
  a.equal(rollTitle('greek_pita',false),'Roll and dock');a.equal(rollTitle('pita',false),'Roll out the portions');
});
test('same-day breads rise mostly before shaping',()=>{
  for(const style of ['kebab_bread','batbout','pan_bagnat','fougasse','panuozzo'])for(const h of [5,8]){const p=plan(style,h);if(p.totalColdHours>0)continue;
    a.ok(p.bulkFermHours>=2*p.finalProofHours*0.6,`${style} ${h}: ${p.bulkFermHours} / ${p.finalProofHours}`);}
});
test('a brioche kneaded late still comes out of the fridge in the morning, never at 3:30am',()=>{
  const D=(d,h,m)=>new Date(2027,0,d,h,m),night=[{from:D(16,23,0),to:D(17,7,0),label:'Sat night'}];
  for(const style of ['brioche','pain_mie','pain_viennois'])for(const at of [D(16,20,45),D(16,21,25),D(16,22,0)]){
    const p=utils.buildSchedule(at,D(17,8,30),night,21,30,'hand',style,1,1,undefined,1,undefined,'all');
    a.equal(p.divideBallTime.getHours(),7,`${style} ${at}`);}
});
test('the bake time asks about a late mix first; a second feed says what to feed',()=>{
  const page=fs.readFileSync(path.join(__dirname,'../app/[locale]/page.tsx'),'utf8'),guide=fs.readFileSync(path.join(__dirname,'../app/components/BakeGuide.tsx'),'utf8');
  a.match(page,/data-mix-first-yes/);a.match(guide,/feed=\{refeedWords\}/);a.match(guide,/onLateStarted\(t\)/);
});
