// Round 153 (2 Jan 2027, owner): a poolish's yeast is part of the dough's total, as a biga's (round 151); a pan pizza holds
// about 250 g of cheese and 190 g of tomato per 25 × 35 cm pan, and a tray's toppings follow its size.
process.env.TZ='UTC';
const fs=require('node:fs'),ts=require('typescript'),{test}=require('node:test'),a=require('node:assert/strict');
const {utils:u}=require('./load-production.cjs');
const H=3600000,start=new Date('2026-12-09T08:00Z');
const recipe=(style,hours,T,pref,pct,fridge)=>u.calculateRecipe(style,'home_oven_standard',4,260,T,'normal',u.buildSchedule(start,new Date(+start+hours*H),[],T,45,'hand',style,4,1,false),6,'instant','custom','hand',undefined,undefined,undefined,undefined,pref,fridge,pct,undefined,undefined,undefined,0,fridge,undefined,fridge?18:undefined);
test('the poolish dough holds the yeast its style, kitchen and plan call for, whatever the poolish',()=>{
  const needs=new Set();
  for(const style of ['neapolitan','newyork','baguette','focaccia'])for(const T of [16,22,28,33])for(const h of [8,24,48])for(const pct of [10,30,50])for(const fridge of [false,true]){
    const need=recipe(style,h,T,'none').yeast.pct,r=recipe(style,h,T,'poolish',pct,fridge),p=r.preferment,own=p.prefYeastGramsIDY/r.flour*100,all=(p.prefYeastGramsIDY+p.finalYeastGramsIDY)/r.flour*100;
    needs.add(need.toFixed(3));
    if(own>=need*.9)a.equal(p.finalYeastGramsIDY,0);else a.ok(Math.abs(all-need)<.003,`${style} ${T} °C ${h} h ${pct} % ${fridge}: ${all} against ${need}`);
  }
  a.ok(needs.size>20,'the total moves with the style, the kitchen and the plan');
});
test('the poolish itself still follows its own hours and temperature',()=>{
  const own=(T,fridge)=>{const r=recipe('neapolitan',24,T,'poolish',30,fridge);return r.preferment.prefYeastGramsIDY/r.preferment.prefFlour*100;};
  a.ok(own(20,true)>own(20,false)*1.5);a.ok(own(18,true)>own(28,true));
});
const load=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,f);
test('a pan pizza: about 250 g of cheese, 190 g of tomato, by the size of the pan; other styles unchanged',()=>{
  delete require.extensions['.json'];const json=(m,f)=>{m.exports=JSON.parse(fs.readFileSync(f,'utf8'));};
  require.extensions['.ts']=load;require.extensions['.json']=json;
  const T=require('../app/lib/toppingDatabase.ts'),g=(id,ing,s)=>{const i=T.PIZZAS.find(p=>p.id===id).ingredients.find(x=>x.id===ing);return Math.round(i.qtyPerPizza.amount*T.toppingMultiplier(i,s));};
  a.equal(g('margherita','fior_di_latte','pan'),250);a.equal(g('margherita','san_marzano','pan'),190);a.equal(g('detroit_red_top','brick_cheese','pan'),250);
  a.equal(g('quattro_formaggi','mozzarella_lm','pan'),150);a.equal(g('truffle_bianca','fior_di_latte','pan'),230);
  a.equal(g('margherita','fior_di_latte','neapolitan'),100);a.equal(g('margherita','fior_di_latte','newyork'),135);
  a.equal(T.toppingSizeFactor(undefined,'pan',null),1);a.equal(T.toppingSizeFactor(undefined,'pan',[25,35]),1);a.equal(T.toppingSizeFactor(undefined,'pan',[20,25]),.55);a.equal(T.toppingSizeFactor(30,'neapolitan',null),1);
});
