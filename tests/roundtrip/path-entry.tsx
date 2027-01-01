// Mounts the REAL SchedulePicker with parent-like state, one scenario per mount.
// Every solver output the parent would receive is recorded on window.__h so the
// runner can compare plans on data (times, feeds, validity), not only card text.
import React, { useState, useCallback, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import SchedulePicker from '../../app/components/SchedulePicker';
import StarterStrip from '../../app/components/StarterStrip';
import {buildSchedule,starterBulkFactor,coolBulkStretch,raisedLevainFits} from '../../app/utils';
import {profileBlocksForBake} from '../../app/utils/scheduleAvailability';
import {loadProfile,DEFAULT_BLOCKERS} from '../../app/lib/profile';
import {starterFeedToMixHours} from '../../app/lib/starterTiming';
import {getPrefPeakH_RT} from '../../app/components/FermentChart';
import {buildItems} from '../../app/components/Timeline';
import {otherBakeBusyBlocks,otherBakeHandsOnBlocks,newNightHandsOn,findAvailabilityConflicts} from '../../app/utils/scheduleAvailability';
import {sharedStarterFeedFor,jarFeedsAhead} from '../../app/utils/sharedStarter';

type Ratio = 1 | 2 | 4 | 5 | 10;
const w = window as any;
// Round 149: a 1:1:1 feed's own rise (a mature starter without rye), for the second-feed sweep.
w.__rise=(temp:number,style:string)=>getPrefPeakH_RT('sourdough',temp,style);
// Round 66 (one jar): the page's pieces a two-bake sweep needs (the other bake's busy times, the shared pair).
w.__jar={buildItems,otherBakeBusyBlocks,otherBakeHandsOnBlocks,newNightHandsOn,findAvailabilityConflicts,sharedStarterFeedFor,jarFeedsAhead};

function Harness({ sc }: { sc: any }) {
  const [eatTime,setEatTime]=useState<Date>(sc.eat);
  w.__changeBake=setEatTime;
  // A fresh picker over the same parent state: each Custom step mounts its own (page.tsx).
  const [pickerKey,setPickerKey]=useState(0);
  w.__remountPicker=()=>setPickerKey(k=>k+1);
  // A starter-% edit made on another step: new bulk factor + the page's replan flag.
  const [bulkFactor,setBulkFactor]=useState<number>(sc.starterBulkFactor ?? 1);
  const [replanPending,setReplanPending]=useState(false);
  w.__changeStarterFactor=(factor:number)=>{setBulkFactor(factor);setReplanPending(true);};
  // sc.levainAuto mirrors page.tsx's levain %: the baker's (sc.bakerPct) or the planner's raise
  // (autoStarterPct, allowed only without a baker % and when raisedLevainFits for sc.flour g).
  const [autoPct,setAutoPct]=useState<number|undefined>(undefined);
  const AUTO=!!sc.levainAuto;
  // Round 115: the longer warm bulk of a cool kitchen, as page.tsx holds it (only where the levain % is the page's).
  const [longBulk,setLongBulk]=useState(false);
  const factor=(AUTO?starterBulkFactor(sc.bakerPct??autoPct,sc.temp):bulkFactor)*(longBulk?coolBulkStretch(sc.temp):1);
  w.__h.rec.longBulk=longBulk;
  w.__h.rec.autoPct=autoPct;
  const [startTime, setStartTime] = useState<Date>(sc.start);
  // sc.extraBlocks (round 27): one-off busy times beside the profile's presets (the picker applies presets only to
  // an empty list, so both are passed together, as a restored bake would).
  const [blocks, setBlocks] = useState<any[]>(()=>sc.extraBlocks?.length
    ?[...profileBlocksForBake(sc.start,sc.eat,loadProfile()?.blockers??DEFAULT_BLOCKERS),...sc.extraBlocks]:[]);
  const [starterLocation, setStarterLocation] = useState<'rt' | 'fridge'>(sc.loc);
  const [lastFedAge, setLastFedAge] = useState<any>(sc.age);
  const [lastFedTime, setLastFedTime] = useState<Date | null>(sc.lastFed);
  const [lastFeedRatio, setLastFeedRatio] = useState<Ratio>(1);
  const [nextFeedRatio, setNextFeedRatio] = useState<Ratio>(1);
  const [nextFeedRatioOverride, setNextFeedRatioOverride] = useState<Ratio | null>(null);
  const [ratioMode, setRatioMode] = useState<'recommend' | 'keep'>(sc.ratioMode);
  const [tang, setTang] = useState<'mild' | 'balanced' | 'tangy'>('balanced');

  const rec = w.__h.rec;
  // Compare effective parent state, including the initial ratio. A callback
  // emitting the unchanged initial value is not a state divergence.
  rec.nextRatio = nextFeedRatio; rec.bake = +eatTime;
  // PAGE mode mirrors app/[locale]/page.tsx on the branch: the parent feeds
  // starter events, timing overrides, validity and the confirmed-plan key back
  // into the picker. The 29 Aug harness (component-only) did not.
  const PAGE = !!sc.page;
  // sc.feedToMixLive (round 42, item 11): canRaiseStarterPct reads the plan's own feed-to-mix hours, as the page's does
  // (page.tsx feedToMixH), so a raised levain judged at the requested bake can be judged again after a suggestion.
  const [timingOverrides, setTimingOverrides] = useState<any>({});
  const [accepted, setAccepted] = useState<string | null>(null);
  const [starterEvents, setStarterEvents] = useState<any[]>([]);
  const liveFeedToMixH = starterFeedToMixHours(starterEvents, startTime, lastFedTime);
  const [starterTimingValid, setStarterTimingValid] = useState(true);
  const key = (st: Date, bl: any[]) => JSON.stringify([+st, +eatTime, bl.map((x: any) => [+x.from, +x.to, x.label])]);
  const onChange = useCallback((s: Date, _e: Date, b: any[], opts?: any) => {
    setAccepted(opts?.preservePlan ? JSON.stringify([+s,+_e,b.map((x:any)=>[+x.from,+x.to,x.label])]) : null);
    if (opts?.timingOverrides !== undefined) setTimingOverrides(opts.timingOverrides);
    if (opts?.starterPlan) setStarterEvents(opts.starterPlan.events);
    setStartTime(s); setEatTime(_e); setBlocks(b);
    rec.start = s?.toISOString(); rec.blocks = b.map((x: any) => `${x.label}|${+x.from}|${+x.to}`);
    if (opts?.timingOverrides) rec.overrides = JSON.stringify(opts.timingOverrides);
  }, [rec]);

  // sc.pageFactor: pass the starter-% bulk factor to buildSchedule as page.tsx does
  // (opt-in so the historical cases keep their schedule). sc.planLadder / sc.mode: the page's Simple ladder and mode
  // (round 11, one-trip-levain.mjs; undefined keeps the historical Custom cases). sc.mixer / sc.fridgeTemp
  // default to the historical 'hand' and 6 °C.
  const mixer=sc.mixer??'hand';
  const schedule=useMemo(()=>sc.full?buildSchedule(startTime,eatTime,blocks,sc.temp,45,mixer,sc.style,sc.numItems??4,sc.batches??1,!sc.commercial,sc.pageFactor||AUTO?factor:1,undefined,sc.planLadder):undefined,[startTime,eatTime,blocks,sc,factor,mixer,AUTO]);
  w.__h.schedule=schedule;
  // PAGE mode also renders the Recipe's starter strip from the events the parent holds (peak-consistency.mjs).
  return (<>
    {PAGE && !sc.commercial && <StarterStrip events={starterEvents} mixAt={startTime} blocks={blocks} fr={false} />}
    <SchedulePicker key={pickerKey}
      startTime={startTime} eatTime={eatTime} blocks={blocks} preheatMin={45}
      styleKey={sc.style} kitchenTemp={sc.temp} starterBulkFactor={factor}
      {...(AUTO&&!sc.noCoolBulk?{longBulk,onLongBulkChange:setLongBulk}:{})}
      {...(AUTO?{autoStarterPct:sc.bakerPct===undefined?autoPct??null:null,onAutoStarterPctChange:(p:number|null)=>setAutoPct(p??undefined),
        canRaiseStarterPct:sc.bakerPct===undefined?(pct:number,ratios:number[])=>sc.raiseFits!==false&&raisedLevainFits(sc.flour??500,sc.temp,sc.feedToMixLive?liveFeedToMixH:undefined,pct,ratios):undefined}:{})}
      replanPending={replanPending} onReplanHandled={()=>setReplanPending(false)} bakeType={sc.commercial||sc.full&&sc.style==='sourdough'?'pizza':'bread'} isSourdough={!sc.commercial} prefermentType={sc.commercial?(sc.preferment??'poolish'):'levain'} mode={sc.mode??'custom'} planLadder={sc.planLadder}
      {...(sc.full?{schedule,mixerType:mixer,numItems:sc.numItems??4,mixingBatches:sc.batches??1}:{})}
      onChange={onChange}
      {...(sc.jarFeeds?{jarFeeds:sc.jarFeeds}:{})}
      {...(sc.secondFeedPeakAt?{secondFeedPeakAt:sc.secondFeedPeakAt}:{})}
      starterLocation={starterLocation} onStarterLocationChange={(l) => { setStarterLocation(l); rec.loc = l; }}
      planningMode="last_fed"
      lastFedTime={lastFedTime} onLastFedTimeChange={setLastFedTime}
      lastFedAge={lastFedAge} onLastFedAgeChange={(a) => { setLastFedAge(a); rec.age = a; }}
      lastFeedRatio={lastFeedRatio} onLastFeedRatioChange={setLastFeedRatio}
      nextFeedRatio={nextFeedRatio} onNextFeedRatioChange={(r) => { setNextFeedRatio(r); rec.nextRatio = r; }}
      nextFeedRatioOverride={nextFeedRatioOverride} onNextFeedRatioOverrideChange={setNextFeedRatioOverride}
      ratioMode={ratioMode} onRatioModeChange={setRatioMode}
      tang={tang} onTangChange={setTang}
      fridgeTemp={sc.fridgeTemp??6} flourStrength={sc.flourStrength??1.0}
      {...(PAGE ? { timingOverrides, confirmedPlan: accepted === key(startTime, blocks), savedStarterEvents: starterEvents,
                    starterTimingValid } : {})}
      onStarterEventsChange={(ev) => { if (PAGE) setStarterEvents(ev || []); rec.fullEvents = ev || []; rec.events = (ev || []).map((e: any) => `${e.kind ?? e.type}@${e.time ? +new Date(e.time) : ''}`).join(','); }}
      onFeedTimeChange={(t) => { rec.feed = t ? +t : null; }}
      onFridgeOutTimeChange={(t) => { rec.fridgeOut = t ? +t : null; }}
      onScheduleValidityChange={(v) => { rec.scheduleValid = v; }}
      onStarterTimingValidityChange={(v) => { if (PAGE) setStarterTimingValid(v); rec.starterValid = v; }}
    />
  </>);
}

w.__mount = async (el: HTMLElement, sc: any) => {
  w.__h = { rec: {} };
  const root = createRoot(el);
  // Drain React's mount, parent feedback, and effects before the runner takes
  // its first snapshot. Timers and the deliberately rapid user taps remain real.
  if(sc.commercial){root.render(<Harness sc={sc}/>);return root;}
  const previous=w.IS_REACT_ACT_ENVIRONMENT;
  w.IS_REACT_ACT_ENVIRONMENT=true;
  try { await React.act(async()=>{root.render(<Harness sc={sc} />);}); }
  finally {w.IS_REACT_ACT_ENVIRONMENT=previous;}
  return root;
};

