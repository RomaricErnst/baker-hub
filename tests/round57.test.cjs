// Round 57 (9 Dec 2026, owner): a protocol adapted to the flour. (2) a mill-published W is stated (fermentation only);
// (3) a biga whose strongest flour has a known W under 300 gets one quiet line; (1) bassinage, (6) home-oven rim.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const resolve=Module._resolveFilename,original=Module._load;
Module._resolveFilename=function(r,...x){return resolve.call(this,r.startsWith('@/')?path.join(__dirname,'..',r.slice(2)):r,...x)};
Module._load=function(id,parent,main){if(id==='next-intl')return {useLocale:()=>'en',useTranslations:()=>()=>''};return original.call(this,id,parent,main);};
const compile=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,resolveJsonModule:true},fileName:f}).outputText,f);
require.extensions['.tsx']=compile;require.extensions['.ts']=compile;
const B=require('../app/components/FlourCatalogueBrowser.tsx');
const BF=require('../app/utils/bigaFlour.ts');
const DB=require('../lib/flourCatalogue.json');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const pick=id=>{const f=DB.find(x=>x.id===id);a.ok(f,id);return f;};
const asBlend=(id,extra={})=>{const f=pick(id);return {flour1:B.flourBehaviour(f),flour2:null,ratio1:100,w1:B.flourEngineW(f),w1Source:B.catalogueWSource(f),brandProduct:`${f.brand} ${f.name}`,...extra};};

test('(3) biga note: a known W under 300 says so, with the published range; 300+ or unknown W says nothing',()=>{
  a.equal(BF.bigaLightFlourLine(BF.bigaLightFlour(asBlend('caputo_nuvola')),false),'Nuvola (W 270–290) is light for a long biga: a poolish suits it better.');
  a.equal(BF.bigaLightFlourLine(BF.bigaLightFlour(asBlend('caputo_nuvola')),true),'Nuvola (W 270–290) est un peu faible pour une biga longue : un poolish lui convient mieux.');
  a.ok(BF.bigaLightFlour(asBlend('caputo_pizzeria')));
  for(const id of ['caputo_cuoco','petra_5037','caputo_manitoba','stagioni_gold'])a.equal(BF.bigaLightFlour(asBlend(id)),null,id);
  a.equal(BF.bigaLightFlour(asBlend('caputo_bio')),null,'estimated W: no note');
  a.equal(BF.bigaLightFlour({flour1:'pizza00',flour2:null,ratio1:100}),null,'default flour');
  // The biga takes the strongest flour: Nuvola with Manitoba Oro is fine.
  const oro=pick('caputo_manitoba');
  a.equal(BF.bigaLightFlour(asBlend('caputo_nuvola',{flour2:'pizza00',ratio1:70,w2:B.flourEngineW(oro),w2Source:'exact',customFlour2Name:`${oro.brand} ${oro.name}`})),null);
  // A W the baker typed is known too.
  a.equal(BF.bigaLightFlour({flour1:'pizza00',flour2:null,ratio1:100,w1:240,w1Source:'manual',brandProduct:'My 00'}).wText,'W 240');
});

test('(3) the note sits on the Preferment step and under the Recipe\'s biga stage, with the poolish as a quiet way',()=>{
  const picker=read('app/components/PrefermentPicker.tsx'),out=read('app/components/RecipeOutput.tsx'),page=read('app/[locale]/page.tsx');
  a.match(picker,/data-biga-flour-note/);a.match(picker,/data-biga-use-poolish[^>]*onClick=\{\(\) => onSelect\('poolish'\)\}/);
  a.match(out,/data-biga-flour-note/);a.match(out,/data-biga-see-poolish/);
  a.match(page,/bigaNote=\{bigaFlourLine\}/);a.match(page,/openSetupStep\(7,true\)/);
});
