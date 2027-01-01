import type {RecipeResult} from '../utils';
import {mixNearPeak, preMixPeakAfterMove, preMixRiseH, secondFeedPeak} from './starterPeak';

/** A mix, preferment or feed recorded within 15 minutes of its planned time is the plan's step (round 11, Maya:
 * "Mixed now" 1 min early read "The rest of the plan needs new times."). Every time the plan shows sits on the
 * quarter-hour grid, so 15 minutes is the plan's own precision; at 30 °C a 15 min shift moves the instant yeast
 * the remaining plan would call for by about 6 % (1.32 → 1.24 g for 623 g of flour), within a kitchen scale's
 * reading at that weight. A record inside it never re-times the starter chain and is never judged on that dose. */
export const RECORDED_ON_PLAN_MS=15*60_000;
export function recordedOnPlan(at:number,plannedAt:number){return Number.isFinite(at)&&Number.isFinite(plannedAt)&&Math.abs(at-plannedAt)<=RECORDED_ON_PLAN_MS;}

/** The yeast already in a mixed dough still fits a candidate plan when the plan's own dose for it is within the
 * readiness band of what went in (round 20, critical 3): the model's budget = (used / needed)^(1/b) between 0.9
 * and 1.1, the ±10 % band every entered amount and readiness window uses. A mix recorded 25 minutes early or late
 * then keeps a plan with the remaining steps re-timed from the recorded mix; it was refused on a third-decimal
 * difference ("The rest of the plan needs new times." and "No slot found" in the editor). Other ingredients stay
 * exact: they are weighed, not timed. */
export const RECORDED_YEAST_BAND={min:0.9,max:1.1};
export function recordedYeastFits(usedG:number|undefined,neededG:number|undefined,doseExponent:number):boolean{
  if(usedG===undefined||neededG===undefined)return usedG===neededG;
  if(!(usedG>0)||!(neededG>0))return Math.abs((usedG??0)-(neededG??0))<0.0005;
  const budget=Math.pow(usedG/neededG,1/doseExponent);
  return budget>=RECORDED_YEAST_BAND.min-1e-9&&budget<=RECORDED_YEAST_BAND.max+1e-9;
}

/** A clock crossing a planned time is never evidence that ingredients were used. */
export interface BakeExecution {
  method: 'none' | 'poolish' | 'biga';
  actualAt: number;
  recordedAt: number;
  inFridge: boolean;
  prefHours: number;
  prefWindow?: {min:number;max:number};
  recipe: RecipeResult;
  /** The baker gave this time ("Different time?"); a tap is recorded as planned and shows no time. */
  stated?: boolean;
  /** Round 104: "I'm starting now" for a direct dough: the mix has begun, it is not finished (`mixStartedOnly`). */
  started?: boolean;
  /** Round 112 (C4): recorded by answering the late question (`lateAnswer`), not by ticking along. */
  answer?: boolean;
  /** Round 113 (R2): the time the plan runs from when `actualAt`, given once later steps were done, could not move them. */
  planAt?: number;
}
/** Round 112 (C4): a first record made more than 15 minutes after the step's planned time answers Home's question; a later
 *  change of its time keeps what it was. A start ("Start now") is not an answer: its tick comes after. */
export function lateAnswer(previous: { answer?: boolean } | null | undefined, plannedAt: number, now: number, started = false, onTimeMs = RECORDED_ON_PLAN_MS): { answer?: true } {
  // Round 113 (R6): a mix ticked before its planned end is on time, not an answer to a late question (`onTimeMs`).
  return (previous ? previous.answer : !started && now - plannedAt > onTimeMs) ? { answer: true } : {};
}
/** Round 104: a mix, poolish or biga the baker said they are starting is under way, not done, until its tick (the page
 * clears `started`). Round 113: the clock never ends it (rule A). It did, after the mix's own length: the step then read
 * "Done" with its box ticked while Home still named it, and the baker who tapped the box to finish unticked it. */
export function startedOnly(record: { started?: boolean } | undefined | null): boolean {
  return record?.started === true;
}
export function normalizeBakeExecution(value: unknown): BakeExecution | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const v=value as BakeExecution;
  if (!['none','poolish','biga'].includes(v.method) || !Number.isFinite(v.actualAt)
    || !Number.isFinite(v.recordedAt) || v.actualAt>v.recordedAt || !Number.isFinite(v.prefHours)
    || v.prefHours<0 || typeof v.inFridge!=='boolean' || !v.recipe
    || !['flour','water','salt','totalDough'].every(key=>Number.isFinite(v.recipe[key as keyof RecipeResult]))) return undefined;
  return v;
}
/** The plan in the last generated recipe, as the baker accepted it. */
export interface AcceptedPlan { startTime:number; preparationAt:number; bakeAt?:number }
export function normalizeAcceptedPlan(startTime:unknown, preparationAt:unknown, bakeAt?:unknown): AcceptedPlan | undefined {
  if (typeof startTime!=='number' || !Number.isFinite(startTime)) return undefined;
  const prep=typeof preparationAt==='number'&&Number.isFinite(preparationAt)&&preparationAt<=startTime?preparationAt:startTime;
  return {startTime,preparationAt:prep,...(typeof bakeAt==='number'&&Number.isFinite(bakeAt)&&bakeAt>startTime?{bakeAt}:{})};
}
/** "Plan updated" after a regenerated recipe: what moved since the accepted plan. */
export function acceptedPlanMove(accepted:AcceptedPlan|undefined, startTime:number, bakeAt:number|undefined): {from:number;to:number;bakeFrom?:number} | null {
  if (!accepted || accepted.startTime===startTime) return null;
  return {from:accepted.startTime,to:startTime,...(accepted.bakeAt!==undefined&&bakeAt!==undefined&&accepted.bakeAt!==bakeAt?{bakeFrom:accepted.bakeAt}:{})};
}
/** The time "Have you mixed / made …?" asks about. While the recipe matches the
 * current plan, that plan is the accepted one. While an edit is waiting for the
 * recipe to update, ask about the plan the baker last accepted, so an edit that
 * merely moves the pending start into the past never asks about a plan they did
 * not see. Sessions saved before acceptance was recorded keep the current plan. */
export function promptedPreparationAt(current:number, accepted:number|undefined, recipeStale:boolean): number {
  return recipeStale && accepted!==undefined ? accepted : current;
}
export function preparationStatus(plannedAt:number, execution:BakeExecution|undefined, now:number) {
  return execution ? 'made' : plannedAt<=now ? 'unconfirmed' : 'planned';
}

export interface StarterFeedRecord {
  kind:'refresh'|'intermediate_refresh'|'pre_mix';
  plannedAt:number;
  actualAt:number;
  recordedAt:number;
  ratio:number;
  previousFedAt?:number;
  previousPeakAt?:number;
  /** The baker gave this time ("Different time?"); a tick is recorded as planned. */
  stated?:boolean;
  /** Round 53: the feed's amounts when it was done (starterBuild at its ratio), shown on the done step as they were. */
  seed?:number;
  flour?:number;
  /** Round 53: a feed done at another time that moved nothing else: the mix it kept, said once on the step. */
  mixKept?:number;
  /** Round 149: the levain fed a second time: the peak its step shows, which the planner uses for this feed. */
  peakAt?:number;
  /** Round 120 (A1): the starter plan as it was before a feed done at another time re-timed it, so Undo gives it back. */
  before?:Record<string,unknown>;
}
/** The session fields a feed done at another time may change (`updateStarterAfterMissedFeed`). */
export const FEED_PLAN_FIELDS=['startTime','starterEvents','timingOverrides','lastFedTime','lastFedAge','lastFeedRatio','planningMode','knownPeakTime','hasNotFedYet','starterLocation','starterState','simpleStarterAnswer',
  'fridgeOutTime','feed2Time','usingPeak2','starterFridgeInTime','starterTimingValid','starterRecoveryPending','protocolStale','executionClash','acceptedStartTime','acceptedPreparationAt','acceptedEatTime','eatTime'] as const;
export function normalizeStarterFeedRecords(value:unknown):StarterFeedRecord[] {
  if(!Array.isArray(value))return [];
  return value.filter((v):v is StarterFeedRecord=>!!v&&['refresh','intermediate_refresh','pre_mix'].includes(v.kind)
    &&[v.plannedAt,v.actualAt,v.recordedAt,v.ratio].every(Number.isFinite)&&v.actualAt<=v.recordedAt&&[1,2,4,5,10].includes(v.ratio));
}
export function overdueStarterFeed<T extends {kind:string;time:Date}>(events:T[],records:StarterFeedRecord[],now:number,mixAt?:number) {
  // A feed planned before the last recorded one is behind the baker: never asked again (18 Nov 2026 retention).
  // Like the mix question, a feed is asked only from its time until the plan's next step: unanswered by then,
  // the plan is assumed followed and the question goes (owner's rule A, 18 Nov 2026 retention round 3).
  const lastFed=Math.max(-Infinity,...records.map(record=>record.actualAt));
  const due=events.filter(event=>['refresh','intermediate_refresh','pre_mix'].includes(event.kind)&&+event.time<=now&&+event.time>lastFed
    &&!records.some(record=>record.kind===event.kind&&(record.plannedAt===+event.time||record.actualAt===+event.time))).sort((a,b)=>+b.time-+a.time)[0];
  if(!due)return undefined;
  // The mix is the plan's next step after a pre-mix feed: the starter events alone have none, so the question
  // stayed until the shaping (18 Nov 2026 retention round 4, 9–11 h).
  const next=Math.min(Infinity,...events.filter(event=>+event.time>+due.time).map(event=>+event.time),...(mixAt!==undefined&&mixAt>+due.time?[mixAt]:[]));
  return next<=now?undefined:due;
}

/**
 * A feed done at another time than planned moves only what depends on its rise: the steps after it,
 * up to and including the starter going into the fridge (which resets the chain), or, when no fridge
 * spell follows, every later feed and the mix (same feed-to-mix interval, so the same levain).
 * The fed event takes the actual time; the shift is rounded to the plan's quarter hour.
 * Earlier steps and the bake time never move (Priya's retention review, 17 Nov 2026).
 */
export interface FeedShiftOptions {
  /** Whether a hands-on starter step at this instant falls in a busy period. */
  busy?:(ms:number)=>boolean;
  /** Whether the dough, mixed at this instant, still fits before the fixed bake ('free': with its
   * hands-on steps out of the busy periods; 'busy': it fits but a step falls in one; false: it does not fit). */
  mixFits?:(mixMs:number)=>'free'|'busy'|false;
  now?:number;
}
const FEEDS=['refresh','intermediate_refresh','pre_mix'];
/**
 * A feed done at another time than planned re-times only what its rise affects (Priya's retention
 * reviews, 17–18 Nov 2026). Earlier steps and the bake time never move; the fed event takes the actual time.
 * In order of preference:
 *  1. keep: the next feed, or the mix, stays where it is when the starter is still near its peak at the
 *     planned mix (the pre-mix peak re-derived through the shared peak model, starterPeak.ts);
 *  2. the pre-mix feed alone moves, within free time, so the planned mix meets its peak;
 *  3. every later starter step and the mix move by the feed's own shift (rounded to the quarter hour),
 *     up to and including a starter going into the fridge (which resets the chain), when the dough
 *     still fits; a fridge_in that lands in a busy period takes the nearest free quarter near its peak.
 * `fits` is false only when the dough no longer fits before the bake; `busy` when a hands-on step of
 * the result falls in a busy period although no free option was found.
 */
export function shiftStarterPlanAfterFeed<T extends {kind:string;time:Date;bellPeakTime?:Date;bellStartTime?:Date;cardNote?:string}>(events:T[],fed:{kind:string;time:Date},actualAt:number,mixAt:number,formatPeak?:(d:Date)=>string,options:FeedShiftOptions={}) {
  const plannedAt=+fed.time,quarter=15*60000,hour=3600000;
  // Within the plan's precision the plan holds: only the fed step shows its recorded time (round 11).
  const shiftMs=recordedOnPlan(actualAt,plannedAt)?0:Math.round((actualAt-plannedAt)/quarter)*quarter;
  const busy=options.busy??(()=>false),now=options.now??-Infinity;
  const sorted=[...events].sort((a,b)=>+a.time-+b.time);
  const feedBefore=(at:number)=>sorted.filter(e=>+e.time<at&&['last_fed',...FEEDS].includes(e.kind)).at(-1);
  const notePeak=(event:T,out:T)=>{if(formatPeak&&event.cardNote&&event.bellPeakTime&&out.bellPeakTime)out.cardNote=event.cardNote.split(formatPeak(event.bellPeakTime)).join(formatPeak(out.bellPeakTime));};
  // A moved feed's peak moves with it ("Peak around…" on the card and the bell): a pre-mix
  // feed through the shared peak model against the feed before it (refAt: where that feed now is),
  // any other step by its own move. The card's note names the new peak time.
  const withTime=(event:T,at:number,refAt?:number|null):T=>{
    const delta=at-+event.time;
    const previous=feedBefore(+event.time);
    const oldRef=previous?+previous.time:null,newRef=refAt===undefined?oldRef:refAt;
    if(!delta&&newRef===oldRef)return event;
    const out:T={...event,time:new Date(at)};
    if(event.bellStartTime)out.bellStartTime=new Date(+event.bellStartTime+delta);
    if(event.bellPeakTime){
      const peak=event.kind==='pre_mix'?preMixPeakAfterMove(+event.time,+event.bellPeakTime,oldRef,at,newRef):+event.bellPeakTime+delta;
      out.bellPeakTime=new Date(peak);
      notePeak(event,out);
    }
    return out;
  };
  const fedEvent=sorted.find(e=>e.kind===fed.kind&&+e.time===plannedAt);
  const fedOut=fedEvent?withTime(fedEvent,actualAt):undefined;
  const result=(next:T[],moved:Map<number,number>,mixShiftMs:number,isBusy=false)=>({events:next,moved,mixShiftMs,fits:true,busy:isBusy});
  const baseMoved=()=>{const m=new Map<number,number>();if(actualAt!==plannedAt)m.set(plannedAt,actualAt);return m;};
  const swap=(replacements:Map<T,T>)=>sorted.map(e=>e===fedEvent?fedOut!:replacements.get(e)??e);
  // The steps after the feed, up to the mix.
  const after=sorted.filter(e=>+e.time>plannedAt&&+e.time<mixAt&&e!==fedEvent&&e.kind!=='last_fed'&&e.kind!=='known_peak');
  const nextStep=after[0];
  if(fedEvent&&shiftMs){
    // 1 · keep: the next feed stays (a pre-mix through the peak model against the moved feed), or,
    // when the moved feed is the pre-mix itself, the mix stays near its new peak.
    if(nextStep?.kind==='pre_mix'&&nextStep.bellPeakTime){
      const kept=withTime(nextStep,+nextStep.time,actualAt);
      const riseH=preMixRiseH(+nextStep.time,+nextStep.bellPeakTime,feedBefore(+nextStep.time)?+feedBefore(+nextStep.time)!.time:null);
      if(+nextStep.time>actualAt&&mixNearPeak(mixAt,+kept.bellPeakTime!,riseH))return result(swap(new Map([[nextStep,kept]])),baseMoved(),0);
      // 2 · the pre-mix feed alone moves into free time so the planned mix meets its peak, nearest first.
      if(!after.slice(1).some(e=>e.kind!=='pre_mix')){
        const span=Math.max(Math.abs(shiftMs),3*hour);
        for(let step=quarter;step<=span;step+=quarter)for(const sign of [1,-1]){
          const at=+nextStep.time+sign*step;
          if(at<=actualAt+hour||at<=now||at>=mixAt-hour||busy(at))continue;
          const moved=withTime(nextStep,at,actualAt);
          if(!mixNearPeak(mixAt,+moved.bellPeakTime!,riseH))continue;
          const m=baseMoved();m.set(+nextStep.time,at);
          return result(swap(new Map([[nextStep,moved]])),m,0);
        }
      }
    }else if(fed.kind==='pre_mix'&&fedOut?.bellPeakTime&&fedEvent.bellPeakTime&&!after.length){
      const previous=feedBefore(plannedAt);
      if(mixNearPeak(mixAt,+fedOut.bellPeakTime,preMixRiseH(plannedAt,+fedEvent.bellPeakTime,previous?+previous.time:null)))return result(swap(new Map()),baseMoved(),0);
    }else if(nextStep&&nextStep.kind==='intermediate_refresh'&&fedEvent.bellPeakTime&&+nextStep.time>=+fedEvent.bellPeakTime+shiftMs-2*hour){
      // An intermediate refresh still fed near the moved peak keeps its time and everything after it.
      return result(swap(new Map()),baseMoved(),0);
    }
  }
  // 3 · the chain follows the feed's own shift.
  const moved=baseMoved();
  let chainOpen=true;
  const replacements=new Map<T,T>();
  for(const event of sorted){
    if(event===fedEvent||+event.time<=plannedAt||!chainOpen||!shiftMs||event.kind==='last_fed'||event.kind==='known_peak')continue;
    let at=+event.time+shiftMs;
    if(event.kind==='fridge_in'&&+event.time<mixAt){
      chainOpen=false;
      // At the peak, within the solver's hold band: the nearest free quarter when the peak falls in a busy period.
      if(busy(at))for(let step=quarter;step<=2*hour;step+=quarter){const free=[at-step,at+step].find(t=>t>now&&!busy(t));if(free!==undefined){at=free;break;}}
    }
    moved.set(+event.time,at);
    const previous=feedBefore(+event.time);
    replacements.set(event,withTime(event,at,!previous?null:previous===fedEvent?actualAt:moved.get(+previous.time)??+previous.time));
  }
  const mixShiftMs=chainOpen?shiftMs:0;
  const next=swap(replacements);
  const fit=mixShiftMs&&options.mixFits?options.mixFits(mixAt+mixShiftMs):'free';
  const starterBusy=[...replacements.values()].some(e=>[...FEEDS,'fridge_in','fridge_out'].includes(e.kind)&&busy(+e.time));
  // The mix follows only an unbroken chain of rises from this feed.
  return {events:next,moved,mixShiftMs,fits:fit!==false,busy:fit==='busy'||starterBusy};
}

/** Round 147: the levain feed given a second time. The feed moves to now with its own rise (`secondFeedPeak`), the first one
 *  becomes the last feed before it, and the mix keeps its place beside the peak. */
export function shiftStarterPlanAfterSecondFeed<T extends {kind:string;time:Date;bellPeakTime?:Date;bellStartTime?:Date;cardNote?:string}>(events:T[],fed:T,actualAt:number,mixAt:number,formatPeak?:(d:Date)=>string,mixFits?:FeedShiftOptions['mixFits'],made?:{seed:number;flour:number}) {
  const quarter=15*60000,first=+fed.time;
  if(!fed.bellPeakTime||recordedOnPlan(actualAt,first))return null;
  const before=[...events].sort((a,b)=>+a.time-+b.time).filter(e=>+e.time<first&&['last_fed',...FEEDS].includes(e.kind)).at(-1);
  const peak=secondFeedPeak(first,+fed.bellPeakTime,before?+before.time:null,before?.kind!=='refresh',actualAt);
  const riseH=preMixRiseH(actualAt,peak,first),kept=mixNearPeak(mixAt,peak,riseH);
  const mixShiftMs=kept?0:Math.round((peak-+fed.bellPeakTime)/quarter)*quarter;
  const again:T={...fed,time:new Date(actualAt),bellPeakTime:new Date(peak),...(made?{made}:{}),...(fed.bellStartTime?{bellStartTime:new Date(actualAt)}:{})};
  if(formatPeak&&fed.cardNote)again.cardNote=fed.cardNote.split(formatPeak(fed.bellPeakTime)).join(formatPeak(new Date(peak)));
  const fit=mixShiftMs&&mixFits?mixFits(mixAt+mixShiftMs):'free';
  return {events:events.map(e=>e===fed?again:e.kind==='last_fed'?{...e,time:new Date(first),bellPeakTime:fed.bellPeakTime}:e),moved:new Map([[first,actualAt]]),mixShiftMs,fits:fit!==false,busy:fit==='busy'};
}

/** Mixing is one confirmed action, including for sourdough and a made preferment. */
export interface MixExecution {actualAt:number;recordedAt:number;recipe:RecipeResult;
 /** The baker gave this time; a tap ("Step done", "Yes, at …") is the plan's time and shows none (18 Nov 2026 retention round 4). */
 stated?:boolean;
 /** Round 104: started, not finished (`mixStartedOnly`). */
 started?:boolean;
 /** Round 112 (C4): recorded by answering the late question (`lateAnswer`). */
 answer?:boolean;
 /** Round 113 (R2): the time the plan runs from, when it is not `actualAt` (as `BakeExecution.planAt`). */
 planAt?:number}
export function normalizeMixExecution(value:unknown):MixExecution|undefined {
 if(!value||typeof value!=='object')return undefined;
 const v=value as MixExecution;
 return Number.isFinite(v.actualAt)&&Number.isFinite(v.recordedAt)&&v.actualAt<=v.recordedAt&&v.recipe
  &&['flour','water','salt','totalDough'].every(key=>Number.isFinite(v.recipe[key as keyof RecipeResult]))?v:undefined;
}
