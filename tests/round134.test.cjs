// Round 134, 30 Dec 2026. CLAUDE.md, "Round 134".
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const r=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('the one-feed floor is a last pass: only a fridge starter with no plan, after the same-day pass',()=>{
  const s=r('app/components/SchedulePicker.tsx');
  const pass=s.indexOf("starterLocation==='fridge'&&completedMixAt===undefined&&!execution&&!keptStarterPlan){\n          oneFeedRef.current=true;");
  a.ok(pass>s.indexOf('const sameFound=yield* replanStarterG(candidateBlocks,overrides);'));
  a.ok(pass<s.indexOf('const fewer=yield* fewestBusyPlanG(checked,candidateBlocks);'));
  a.match(s,/oneFeedRef\.current && cycles > 0 \? adjPeakH \* Math\.min\(1\.5, 1\.25 \* cycles\) : adjPeakH \* \(_sameDayW \? 1 : 1\.25\) \* cycles/);
  a.match(r('tests/roundtrip/alternatives.mjs'),/one-feed\.mjs/);
});
test('the shopping row: one chevron with its words as the name',()=>{
  const t=r('app/components/ToppingSelector.tsx');
  a.equal((t.match(/className="bh-shop-where"[^\n]*aria-label=\{`\$\{help\.label\} · [^\n]*<Chevron side\/>/g)||[]).length,2);
  a.doesNotMatch(t,/coeurs/);a.doesNotMatch(r('app/lib/auditedPizzaRecipes.json'),/coeurs/);
});
test('the photos: a brioche in its tin at each step, pizza balls out of the fridge',()=>{
  require('./load-production.cjs');const {stepPhoto}=require('../app/utils/stepPhotos.ts');
  const b=(k,x={})=>stepPhoto(k,{styleKey:'brioche',items:2,...x})?.match(/([a-z-]+)-v1/)?.[1]??null;
  a.deepEqual(['shape','fridgeBalls','takeOut','bake','cool'].map(k=>b(k)),['brioche-shaped','brioche-fridge','brioche-fridge','brioche-risen','brioche-cooling']);
  a.equal(b('shape',{weight:80}),null);
  a.match(stepPhoto('takeOut',{styleKey:'neapolitan',items:4}),/balls-out/);a.equal(stepPhoto('takeOut',{styleKey:'neapolitan',items:2}),null);a.equal(stepPhoto('takeOut',{styleKey:'pan',items:4}),null);
  for(const f of ['balls-out','brioche-shaped','brioche-fridge','brioche-risen','brioche-cooling'])a.ok(fs.existsSync(path.join(__dirname,`../public/step-photos/${f}-v1.webp`)));
});
test('round 135: shorter steps: no "Weigh the ingredients above." for one batch, one bake time for the brioche being baked',()=>{
  const g=r('app/components/BakeGuide.tsx');
  a.match(g,/!\(batch&&batch\.count>1\) && measure!=='noScale' && !\(finalDoughYeast && recipe\?\.yeast\?\.yeastType==='active_dry'\) \? \[\]/);
  a.match(g,/grams >= 300 \? line\.replace/);a.match(g,/isBread && !breadProtocol && !leanBake && <p/);
  a.match(r('app/[locale]/page.tsx'),/<FitLine as="span" wrapLast data-key-name=""/);
});
