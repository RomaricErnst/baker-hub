// Round 120, 27 Dec 2026: three faults of the starter pages. CLAUDE.md, "Round 120".
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
require('./load-production.cjs');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const E=require('../app/utils/bakeExecution.ts');
const page=read('app/[locale]/page.tsx');

test('A1: a feed done at another time keeps the plan it moved, through a save, and Undo gives it back',()=>{
  const before=Object.fromEntries(E.FEED_PLAN_FIELDS.map(k=>[k,1]));
  const record={kind:'pre_mix',plannedAt:1,actualAt:2,recordedAt:3,ratio:4,stated:true,before};
  a.deepEqual(E.normalizeStarterFeedRecords(JSON.parse(JSON.stringify([record]))),[record]);
  for(const k of ['startTime','starterEvents','lastFedTime','simpleStarterAnswer','protocolStale','executionClash'])a.ok(E.FEED_PLAN_FIELDS.includes(k),k);
  // Every field is one the session saves.
  const payload=page.slice(page.indexOf('function buildSessionPayload'),page.indexOf('useEffect(() => { latestSessionPayloadRef.current'));
  for(const k of E.FEED_PLAN_FIELDS)a.match(payload,new RegExp(`\\b${k}\\b`),k);
  a.match(page,/latest=!mixExecution&&!records\.some\(record=>record\.recordedAt>timed\.recordedAt\)/,'a later fact is never rolled back');
});

test('A3: the recipe key of a sourdough does not hold the share its own making fills in',()=>{
  a.match(page,/yeastType==='sourdough'\?null:prefermentType!=='none'\?\(prefermentFlourPct\?\?prefPctDefault\):prefermentFlourPct/);
});
