const {test}=require('node:test'),a=require('node:assert/strict');
const fs=require('node:fs'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,f);
const {isKeyStageKey,keyTimeRows}=require('../app/utils/planKeySteps.ts');

// Round 7 (owner), kept by round 64's Key times: Make Poolish/Biga, the pre-mix levain feed, Start Dough, Bake.
test('key stages: Make Poolish/Biga, the pre-mix levain feed, Start Dough, Bake',()=>{
 for(const key of ['preferment','mix','bake','starter-pre_mix-1'])a.equal(isKeyStageKey(key),true,key);
 for(const key of ['folds','preheat','preferment-cold-in','preferment-cold-out','starter-refresh-1','starter-intermediate_refresh-1','starter-fridge_out-1','shape','start'])a.equal(isKeyStageKey(key),false,key);
});

// Round 64: busy rows are no longer key rows (a clash is the Recipe's one clash line); rows the baker edits and rows
// with an editor or a note open stay.
test('Key times keep the first row, key stages, the last take-out, rows the baker edits; the rest goes between',()=>{
 const t=h=>new Date(Date.UTC(2026,11,10,h));
 const r=(key,h,o={})=>({key,keys:[key],at:t(h),labels:[key],bake:key==='bake',own:false,...o});
 const rows=[r('preferment',1,{own:true}),r('mix',12),r('folds',13),r('divide',14),r('cold-in-2',15,{busy:true}),r('cold-out-2',30),r('preheat',31),r('bake',32)];
 const keys=keyTimeRows(rows);
 // Round 65: a step in a busy time is a key time (tagged with the busy time's name on the Recipe).
 a.deepEqual(keys.map(k=>k.key),['preferment','mix','cold-in-2','cold-out-2','bake']);
 a.deepEqual(keys[1].between.map(k=>k.key),['folds','divide']);
 a.deepEqual(keys[3].between.map(k=>k.key),['preheat']);
 a.deepEqual(keyTimeRows(rows,{editable:['preheat']}).map(k=>k.key),['preferment','mix','cold-in-2','cold-out-2','preheat','bake']);
 a.deepEqual(keyTimeRows(rows,{pinned:[null,'divide']}).map(k=>k.key),['preferment','mix','divide','cold-in-2','cold-out-2','bake']);
 // Two trips: only the last take-out of the dough is a key time.
 const two=[r('mix',0,{own:true}),r('cold-in',2),r('cold-out',10),r('divide',10.5),r('cold-in-2',11),r('cold-out-2',20),r('bake',22)];
 a.deepEqual(keyTimeRows(two).map(k=>k.key),['mix','cold-out-2','bake']);
});
