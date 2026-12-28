// Round 108 (23 Dec 2026): look-and-feel polish. Phone spec: tests/mobile/batchC.spec.cjs; pointers: round61h.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const page=read('app/[locale]/page.tsx'),list=read('app/components/ToppingSelector.tsx'),line=read('app/components/BakeLine.tsx');
test('where-to-find page: the page title type and the bottom bar',()=>{
  a.match(list,/<h1 className="bh-page-title" style=\{\{margin:'0 0 14px'\}\}>\{shopItemName\(item, location, l\)\}<\/h1>/);
  a.match(list,/<BottomActions><button type="button" className="bh-back-action" data-shop-help-back/);
  a.ok(list.indexOf('data-shop-help-back')>list.indexOf('Pas encore de suggestion pour ce pays'),'the bar closes the page (its slot left a gap under the title)');
  a.doesNotMatch(list,/fontFamily:'Georgia,serif',fontSize:30/);
});
test('shopping: no help link on pantry rows; one tick style',()=>{
  a.match(list,/help\.available && !item\.isCommonPantry && <button type="button" data-topping-help/);
  const css=read('app/components/sandwichParty/SandwichParty.module.css');
  a.match(css,/accent-color:var\(--sage\)/);a.doesNotMatch(css,/\.checked \{[^}]*line-through/);
});
test('labels: strip durations on the quarter, the countdown unbroken, Save once on the pizza end screen',()=>{
  a.match(line,/if \(ms >= 15 \* 60000\) ms = Math\.round\(ms \/ 900000\) \* 900000;/);
  a.match(read('app/components/BakeGuide.tsx'),/`dans\\u00a0\$\{whole\}` : `in\\u00a0\$\{whole\}`/);
  a.match(read('app/components/pizzaParty/BakeTab.tsx'),/onSave=\{saveKind==='download'\?onSave:undefined\}/);
});
test('a disabled Update times looks disabled; white Oven on the strip; a lighter Plan updated line',()=>{
  a.match(page,/data-remaining-apply disabled=\{!valid\}[^>]*opacity:\.5/);
  /* Round 114: sand until the bake is due, then brown with white words */ a.match(line,/color: due \? '#fff' : 'var\(--char\)'/);
  a.match(page,/data-plan-moved role="status" style=\{\{margin:'12px 0 16px',padding:'2px 0 2px 12px',borderLeft:'2px solid var\(--border\)'/);
});
test('flour filters: one option per mill, sorted by the name shown',()=>{
  const b=read('app/components/FlourCatalogueBrowser.tsx');
  a.match(b,/'Mulino Casillo':'Molino Casillo'/);a.match(b,/localeCompare\(y\.name,fr\?'fr':'en',\{sensitivity:'base'\}\)/);
});
