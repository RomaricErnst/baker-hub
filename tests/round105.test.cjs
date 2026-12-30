// Round 105: the oven, said once (Simple). The bake-time page states the oven the plan assumes, with Change; the
// Recipe's pizza-oven pointer and the second "update" box are gone.
const test=require('node:test'),a=require('node:assert/strict'),fs=require('fs'),path=require('path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const ts=require('typescript');
function load(file){const src=ts.transpileModule(read(file),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
  const m={exports:{}};new Function('module','exports','require',src)(m,m.exports,id=>id==='../data'?{OVEN_TYPES:{pizza_oven:{name:'Pizza oven',nameFr:'Four à pizza'},home_oven_standard:{},home_oven_steel:{}},BREAD_OVEN_TYPES:{standard_bread:{},dutch_oven:{}}}:require(id));return m.exports;}
const page=read('app/[locale]/page.tsx');
test('the assumed oven has its own line; a chosen or usual oven keeps "your"',()=>{
  const {assumedOvenLine,usualOvenLine}=load('app/utils/usualOven.ts');
  a.equal(assumedOvenLine('home_oven_standard',false),'Baking in a home oven, on a tray');
  a.equal(assumedOvenLine('home_oven_standard',true),'Cuisson au four, sur une plaque');
  a.equal(assumedOvenLine('standard_bread',false),'Baking in a home oven');
  a.equal(assumedOvenLine('standard_bread',true),'Cuisson au four de cuisine');
  a.equal(assumedOvenLine('dutch_oven',false),usualOvenLine('dutch_oven',false));
  a.equal(usualOvenLine('home_oven_steel',true),'Cuisson dans votre four + pierre');
});
test('the line shows for every Simple bake with an oven to change to; one tap sets the oven',()=>{
  a.match(page,/const simpleUsualOvenNode = tab === 'simple' && !!styleKey && !!ovenType && \(simpleOvenStated \|\| simpleOvenChanged \|\| simpleOvenOptions\.length > 1\) && !planEdit/);
  a.match(page,/simpleOvenStated \|\| simpleOvenChanged \? usualOvenLine\(ovenType, fr\) : assumedOvenLine\(ovenType, fr\)/);
  a.match(page,/setOvenType\(key\); setSimpleOvenChanged\(true\); confirmSetting\('oven', key\); setSimpleOvenChoiceOpen\(false\);/);
});
test('the pointer to Customize and the second update box are gone',()=>{
  a.doesNotMatch(page,/ovenCustomizeHint|data-oven-customize|generate\.staleBanner|generate\.regenerate/);
  for(const f of ['messages/en.json','messages/fr.json'])a.doesNotMatch(read(f),/"staleBanner"|"regenerate"/);
  a.match(page,/data-stale-card/); // the one card that says what changed stays
});
test('Bake again keeps the oven the baker used (round 101)',()=>{
  a.match(page,/setOvenType\(snap\.ovenType as AnyOvenType \| null\); setSimpleOvenChanged\(snap\.simpleOvenChanged === true\);/);
});
