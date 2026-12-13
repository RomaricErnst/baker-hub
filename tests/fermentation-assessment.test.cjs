globalThis.__bhSearchSync=true; // round 56: a replan's plan is read at once here (in the app it runs in slices)
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

require.extensions['.ts'] = (module, filename) => {
  module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020},
    fileName: filename,
  }).outputText, filename);
};
const {assessTimingWindow,hasActionConflict} = require('../app/utils/fermentationAssessment.ts');
const Module = require('node:module');
const path = require('node:path');
const resolve = Module._resolveFilename;
Module._resolveFilename = function(request, ...args) {
  return resolve.call(this, request.startsWith('@/')
    ? path.join(__dirname, '..', request.slice(2)) : request, ...args);
};
require.extensions['.tsx'] = (module, filename) => {
  module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020,
      jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true},
    fileName: filename,
  }).outputText, filename);
};
const {commercialReadinessWindow, STYLE_FERM_DEFAULTS, climateRtH} = require('../app/components/SchedulePicker.tsx');
const {getBreadProtocol} = require('../app/utils/breadProfiles.ts');
const date = text => new Date(text);
const base = {
  mixTime: date('2026-09-23T12:00:00Z'),
  bakeTime: date('2026-09-24T18:00:00Z'),
  windowFrom: date('2026-09-23T10:00:00Z'),
  windowTo: date('2026-09-23T14:00:00Z'),
};

test('mixing window includes both boundaries and normalizes positions', () => {
  for (const [hour, marker] of [[10, 0], [12, 0.5], [14, 1]]) {
    assert.deepEqual(assessTimingWindow({...base, mixTime: date(`2026-09-23T${hour}:00:00Z`)}),
      {status: 'within', marker, offsetMinutes: 0});
  }
});

test('earlier and later mixing have signed offsets and bounded markers', () => {
  assert.deepEqual(assessTimingWindow({...base, mixTime: date('2026-09-22T10:00:00Z')}),
    {status: 'early', marker: 0, offsetMinutes: -1440});
  assert.deepEqual(assessTimingWindow({...base, mixTime: date('2026-09-24T14:00:00Z')}),
    {status: 'late', marker: 1, offsetMinutes: 1440});
});

test('multi-day and midnight-spanning windows compare absolute instants', () => {
  assert.deepEqual(assessTimingWindow({...base,
    mixTime: date('2026-09-23T00:00:00Z'),
    windowFrom: date('2026-09-22T12:00:00Z'),
    windowTo: date('2026-09-23T12:00:00Z'),
  }), {status: 'within', marker: 0.5, offsetMinutes: 0});
  assert.equal(assessTimingWindow({...base,
    mixTime: date('2026-09-23T20:00:00+08:00'),
  }).marker, 0.5);
});

test('invalid or absent guidance and impossible ordering stay unavailable without NaN', () => {
  const cases = [
    {windowFrom: null}, {windowTo: null},
    {windowFrom: new Date(NaN)}, {windowTo: new Date(NaN)},
    {mixTime: new Date(NaN)}, {bakeTime: new Date(NaN)},
    {windowFrom: base.windowTo, windowTo: base.windowFrom},
    {windowFrom: base.windowTo},
    {mixTime: base.bakeTime},
    {mixTime: date('2026-09-25T00:00:00Z')},
    {windowTo: base.bakeTime},
    {windowTo: date('2026-09-25T00:00:00Z')},
  ];
  for (const changes of cases) {
    assert.deepEqual(assessTimingWindow({...base, ...changes}),
      {status: 'unavailable', marker: null, offsetMinutes: null});
  }
});

test('style and climate guidance is supplied by the caller, never inferred from duration', () => {
  const windows = [
    ['2026-09-22T10:00:00Z', '2026-09-22T14:00:00Z', 'late'],
    ['2026-09-23T10:00:00Z', '2026-09-23T14:00:00Z', 'within'],
    ['2026-09-24T10:00:00Z', '2026-09-24T14:00:00Z', 'early'],
  ];
  for (const [from, to, status] of windows) {
    const result = assessTimingWindow({...base, windowFrom: date(from), windowTo: date(to)});
    assert.equal(result.status, status);
    assert.ok(Number.isFinite(result.marker));
    assert.ok(result.marker >= 0 && result.marker <= 1);
    assert.ok(Number.isFinite(result.offsetMinutes));
  }
});

const assessHours = ({from, to}, mixHours) => {
  const bakeTime = date('2026-10-01T18:00:00Z');
  return assessTimingWindow({bakeTime,
    mixTime: new Date(+bakeTime - mixHours * 3600000),
    windowFrom: new Date(+bakeTime - from * 3600000),
    windowTo: new Date(+bakeTime - to * 3600000),
  });
};

test('all actual commercial style windows remain finite across climate, flour and cold availability', () => {
  assert.equal(Object.keys(STYLE_FERM_DEFAULTS).length, 28); // round 59: the contemporary Neapolitan
  let valid = 0, unavailable = 0;
  for (const [style, defaults] of Object.entries(STYLE_FERM_DEFAULTS)) {
    if (getBreadProtocol(style)?.method === 'unleavened') continue;
    for (const kitchenTemp of [16, 22, 30, 35]) {
      for (const flourStrength of [0.8, 1, 1.2]) {
        for (const totalWindowH of [1, 96]) {
          const label = `${style}/${kitchenTemp}/${flourStrength}/${totalWindowH}`;
          const bounds = commercialReadinessWindow({...defaults, kitchenTemp, flourStrength,
            totalWindowH, preheatMin: 45});
          assert.ok(Number.isFinite(bounds.from) && Number.isFinite(bounds.to), label);
          const result = assessHours(bounds, (bounds.from + bounds.to) / 2);
          if (bounds.from > bounds.to) {
            valid++;
            assert.equal(result.status, 'within', label);
            assert.ok(Math.abs(result.marker - 0.5) < 1e-8, label);
            assert.equal(assessHours(bounds, bounds.from + 1).status, 'early', label);
            assert.equal(assessHours(bounds, bounds.to - 0.5).status, 'late', label);
          } else {
            unavailable++;
            assert.equal(result.status, 'unavailable', label);
            assert.equal(result.marker, null, label);
          }
        }
      }
    }
  }
  assert.ok(valid > 0 && unavailable > 0, 'matrix exercises usable and contradictory windows');
});

test('shared bounds retain the actual solver window rather than the broad old chart plateau', () => {
  const defaults = STYLE_FERM_DEFAULTS.neapolitan;
  const input = {...defaults, kitchenTemp: 22, flourStrength: 1, totalWindowH: 96, preheatMin: 45};
  const bounds = commercialReadinessWindow(input);
  assert.deepEqual(bounds, {from: 34, to: 8});
  assert.equal(assessHours(bounds, 40).status, 'early', '40h is outside solver guidance despite old 50h graphic');
  assert.equal(assessHours(commercialReadinessWindow({...input, totalWindowH: 1}), 6).status,
    'unavailable', 'no cold availability must not become a fabricated green range');
});

test('commercial climate dosing does not shorten roomy timing guides and stronger flour never narrows them', () => {
  for (const defaults of Object.values(STYLE_FERM_DEFAULTS)) {
    const input = {...defaults, totalWindowH: 96, preheatMin: 45, flourStrength: 1};
    assert.deepEqual(commercialReadinessWindow({...input, kitchenTemp: 16}),
      commercialReadinessWindow({...input, kitchenTemp: 35}));
    const weak = commercialReadinessWindow({...input, kitchenTemp: 22, flourStrength: 0.8});
    const strong = commercialReadinessWindow({...input, kitchenTemp: 22, flourStrength: 1.2});
    assert.ok(strong.from >= weak.from);
    assert.equal(strong.to, weak.to);
    if (defaults.coldH === 0) assert.deepEqual(strong, weak, 'room-only guidance has no cold flour scaling');
  }
});

test('contradictory hot sourdough style bounds remain unavailable rather than reversed into green', () => {
  const invalid = [];
  for (const [style, defaults] of Object.entries(STYLE_FERM_DEFAULTS)) {
    const protocol = getBreadProtocol(style);
    if (protocol && !protocol.supportedPreferments.includes('levain')) continue;
    for (const kitchenTemp of [16, 22, 30, 35]) {
      const from = (defaults.preferredColdH ?? defaults.coldH)
        + climateRtH(defaults.rtH, kitchenTemp, true);
      const to = defaults.minTotalFermH;
      const result = assessHours({from, to}, (from + to) / 2);
      if (from <= to) {
        invalid.push(`${style}/${kitchenTemp}`);
        assert.equal(result.status, 'unavailable');
      } else assert.equal(result.status, 'within');
    }
  }
  assert.deepEqual(invalid.sort(), ['roman/30', 'roman/35', 'pan/30', 'pan/35',
    'pain_seigle/30', 'pain_seigle/35'].sort());
});

test('availability uses half-open boundaries and scheduled actions, not passive spans',()=>{
 const from=date('2030-06-04T09:00:00Z'),to=date('2030-06-04T18:00:00Z');
 const blocks=[{from,to}],now=+from-3600000;
 assert.equal(hasActionConflict([from],blocks,now),true);
 assert.equal(hasActionConflict([to],blocks,now),false);
 assert.equal(hasActionConflict([new Date(+from-1),to],blocks,now),false);
 assert.equal(hasActionConflict([from],blocks,+to),false);
 assert.equal(hasActionConflict([new Date(+from+1)],blocks,now),true);
});

const minuteOf=t=>t.getHours()*60+t.getMinutes();
const inNight=a=>{
 const night=x=>x>=23*60||x<7*60;
 if(a.end&&+a.end>+a.at){for(let t=+a.at;t<+a.end;t+=60000)if(night(minuteOf(new Date(t))))return true;return false;}
 const x=minuteOf(a.at);
 return /^(fold-|cold-|preheat$)/.test(a.id)?x>23*60||x<7*60:night(x);
};
test('two days of direct bakes favor waking hours within each style’s fermentation window',()=>{
 const {findFixedBakeSchedule}=require('../app/utils/scheduleEdit.ts');
 const {isOvernightPreparation}=require('../app/utils/scheduleAvailability.ts');
 const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),{NextIntlClientProvider}=require('next-intl');
 const Picker=require('../app/components/SchedulePicker.tsx').default;
 const messages=require('../messages/en.json');
 const hour=3600000;
 let checked=0,nightPlans=0,noonEvening=0,daytime=0,enrichedHard=0;
 for(const styleKey of ['neapolitan','baguette','brioche'])for(const day of [2,3])for(let clock=0;clock<24;clock++){
  const bake=new Date(2030,10,day,clock),now=+bake-48*hour;
  const range=commercialReadinessWindow({...STYLE_FERM_DEFAULTS[styleKey],flourStrength:1,kitchenTemp:22,preheatMin:45,totalWindowH:48});
  const start=new Date(+bake-(range.to+range.from)*hour/2);
  const input={id:'mix',at:start,start,bake,prefHours:0,hasPreferment:false,prefWarmupHours:0,supported:true,
   window:()=>({from:new Date(+bake-range.from*hour),to:new Date(+bake-range.to*hour)}),
   methodValid:()=>true,now,blocks:[],kitchenTemp:22,preheatMin:45,mixerType:'hand',styleKey,numItems:4,preferDaytime:true};
  const plan=findFixedBakeSchedule(input);
  assert.ok(plan.found,styleKey+' '+bake);
  // Round 21 (owner rule E1): a quick step (fold, fridge in/out, preheat) may sit on 23:00 or 07:00; a long one must end by
  // 23:00 (a span overlaps the night, a point starting at 23:00 is in it).
  const overnight=plan.candidate.schedule.availabilityActions.filter(a=>a.id!=='bake'&&inNight(a));
  assert.deepEqual(plan.candidate.schedule.availabilityActions.filter(isOvernightPreparation),overnight);
  const markup=renderToStaticMarkup(React.createElement(NextIntlClientProvider,{locale:'en',timeZone:'Asia/Singapore',messages},
   React.createElement(Picker,{startTime:plan.candidate.times.start,eatTime:bake,blocks:[],preheatMin:45,styleKey,kitchenTemp:22,
    bakeType:styleKey==='neapolitan'?'pizza':'bread',mode:'simple',prefermentType:'none',mixerType:'hand',numItems:4,
    schedule:plan.candidate.schedule,recipeGenerated:true,confirmedPlan:true,sessionRestored:true,onChange:()=>{}})));
  assert.equal(markup.includes('data-overnight-preparation'),overnight.length>0,styleKey+' '+clock);
  if(overnight.length)nightPlans++;
  if(clock===12||clock===19){noonEvening++;if(!overnight.length)daytime++;}
  if(styleKey==='brioche' && (clock===12||clock===19)){
   const blocks=[];
   for(let offset=-3;offset<=0;offset++){
    const from=new Date(2030,10,day+offset,23),to=new Date(2030,10,day+offset+1,7);
    blocks.push({from,to,label:'Night'});
   }
   const hard=findFixedBakeSchedule({...input,blocks});
   if(hard.found){
    enrichedHard++;
    for(const action of hard.candidate.schedule.availabilityActions)assert.ok(action.id==='bake'||!inNight(action),action.id+' '+action.at);
   }
  }
  checked++;
 }
 console.log({checked,nightPlans,noonEvening,daytime,enrichedHard});
 assert.ok(enrichedHard>0,'The enforced night blocks must still permit an enriched bake');
 assert.equal(checked,144);assert.ok(daytime>noonEvening/2,'Most noon and evening recipes should have entirely daytime preparation');
});

test('enriched doughs may run overnight: their window reaches 16 h', () => {
  for (const style of ['brioche', 'pain_mie', 'pain_viennois']) {
    const bounds = commercialReadinessWindow({...STYLE_FERM_DEFAULTS[style], kitchenTemp: 22, flourStrength: 1, totalWindowH: 40, preheatMin: 30});
    assert.equal(bounds.from, 16, style);
  }
  const baguette = commercialReadinessWindow({...STYLE_FERM_DEFAULTS.baguette, kitchenTemp: 22, flourStrength: 1, totalWindowH: 40, preheatMin: 30});
  assert.notEqual(baguette.from, 16, 'lean doughs keep their own window');
});
