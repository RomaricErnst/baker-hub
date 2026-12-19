// Round 79 (19 Dec 2026, owner-approved small fixes): (1) the French sleep preset reads « Nuit » (the stored label stays
// ' night'); (2) the Pizza menu's forward button is the destination alone, "Shopping list →" / « Liste de courses → »;
// (3) a pizza card's lead-time badge shows only when the topping's prep starts before the plan's preheat visit.
const {test}=require('node:test'),a=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const resolve=Module._resolveFilename;
Module._resolveFilename=function(request,...args){return resolve.call(this,request.endsWith('/auditedPizzaRecipes')?path.join(__dirname,'../app/lib/auditedPizzaRecipes.ts'):request.startsWith('@/')?path.join(__dirname,'..',request.slice(2)):request,...args)};
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,f);
process.env.TZ='UTC';
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const bw=require('../app/utils/busyWords.ts');
const {PIZZAS}=require('../app/lib/toppingDatabase.ts');
const {pizzaAdvanceLead,pizzaCardLead}=require('../app/lib/toppingTypes.ts');
const strip=s=>s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[^:'"`])\/\/.*$/gm,'$1');

test('1: the French sleep preset is « Nuit » wherever its name shows; English stays "Asleep"', () => {
  a.deepEqual(bw.ASLEEP,{en:'Asleep',fr:'Nuit'});
  a.equal(bw.busySummary({sleep:{from:'23:00',to:'07:00'},work:{from:'09:00',to:'18:00'},fr:true}),'Nuit 23h–7h · En semaine 9h–18h');
  a.equal(bw.busySummary({sleep:{from:'23:00',to:'07:00'},fr:false}),'Asleep 11pm–7am');
  a.equal(bw.busyShadeLabel('Friday night',true),'nuit');
  a.equal(bw.busyShadeLabel('Friday night',false),'asleep');
  // The stored label is unchanged: a night block is still read by its ' night' suffix.
  a.equal(bw.busyKind('Friday night'),'sleep');
  for(const f of ['app/utils/busyWords.ts','app/components/SchedulePicker.tsx','app/components/ProfileSheet.tsx','app/[locale]/page.tsx','app/utils/bakeLine.ts'])
    a.doesNotMatch(strip(read(f)),/'Sommeil'/,f);
  a.match(read('app/components/ProfileSheet.tsx'),/blockerRow\('sleep', fr \? 'Nuit' : 'Asleep'\)/);
  a.match(read('app/components/SchedulePicker.tsx'),/Modifier les heures de \$\{kind==='sleep'\?ASLEEP\.fr:/);
  a.match(read('app/[locale]/page.tsx'),/b\.label\.endsWith\(' night'\)\?\(fr\?'Nuit':'Asleep'\)/);
});

test('2: the Pizza menu goes on to "Shopping list →", never a longer label that clips', () => {
  const page=strip(read('app/[locale]/page.tsx'));
  a.doesNotMatch(page,/pâte seule|dough only →|pain seul|bread only →/);
  a.match(page,/const fillingsForward=[^\n]*\n\s*label:locale==='fr'\?'Liste de courses →':'Shopping list →',/);
});

test('3: the card badge shows a lead only when it starts before the preheat visit', () => {
  const drain=PIZZAS.find(x=>x.id==='patate_rosmarino');
  a.equal(pizzaAdvanceLead(drain,'roman','en').lead,30);
  // A 45 min preheat holds the 30 min drain: no badge. A 20 min preheat does not: the badge stays.
  a.equal(pizzaCardLead(drain,'roman','en',45),null);
  a.equal(pizzaCardLead(drain,'roman','en',30),null); // starting at the preheat visit is that visit
  a.deepEqual(pizzaCardLead(drain,'roman','fr',20),{full:'égoutter 30 min avant',short:'30 min avant',lead:30});
  // Without a known preheat lead the badge is as before.
  a.deepEqual(pizzaCardLead(drain,'roman','en',undefined),pizzaAdvanceLead(drain,'roman','en'));
  // The octopus's 1 h pre-cook starts before a 45 min preheat: it keeps its badge.
  const pulpo=PIZZAS.find(x=>x.id==='pulpo_gallega');
  a.deepEqual(pizzaCardLead(pulpo,'neapolitan','en',45),{full:'pre-cook 60 min ahead',short:'60 min ahead',lead:60});
  a.equal(pizzaCardLead(pulpo,'neapolitan','en',60),null);
  // A step with no time of its own (potatoes boiled and cooled, Genovese onions) keeps its badge (owner, 19 Dec 2026).
  a.deepEqual(pizzaCardLead(PIZZAS.find(x=>x.id==='teglia_patata_provola'),'roman','en',45),{full:'pre-cook',short:'pre-cook',lead:0});
  // With a 45 min preheat only leads over 45 min and lead-less steps remain, every style.
  for(const st of ['neapolitan','roman','newyork','detroit'])for(const p of PIZZAS){const r=pizzaCardLead(p,st,'en',45);if(r)a.ok(r.lead>45||r.lead===0,`${st} ${p.id}`);}
  // Wiring: the card reads the plan's own preheat lead.
  const sel=read('app/components/ToppingSelector.tsx');
  a.match(sel,/const advance = pizzaCardLead\(pizza, styleKey, l, preheatLeadMin\);/);
  a.equal((sel.match(/preheatLeadMin=\{preheatLeadMin\}/g)??[]).length,2);
  a.match(read('app/components/PizzaParty.tsx'),/<ToppingSelector\n\s*preheatLeadMin=\{preheatLeadMin\}/);
  const page=read('app/[locale]/page.tsx');
  a.match(page,/const pizzaPreheatLeadMin=schedule&&eatTime&&schedule\.preheatStart&&Number\.isFinite\(\+schedule\.preheatStart\)\?Math\.round\(\(\+eatTime-\+schedule\.preheatStart\)\/60000\):preheatMin;/);
  a.equal((page.match(/preheatLeadMin=\{pizzaPreheatLeadMin\}/g)??[]).length,2);
});
