// Round 139 (31 Dec 2026): one bake search builds each dough schedule once (Fine-tune froze for 31 s).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
test('the fixed-bake search runs inside the build-once memo',()=>{
  const s=fs.readFileSync(path.join(__dirname,'../app/utils/scheduleEdit.ts'),'utf8');
  assert.match(s,/export function findFixedBakeSchedule[^\n]*\n  return withScheduleMemo\(\(\)=>searchFixedBake\(input,pins\)\);/);
});
