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
