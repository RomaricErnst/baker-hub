import {EVENING_BRIOCHE,withUsualShaping,buildSchedule,hasCoherentScheduleShape,withLongerPreheat,type AvailabilityBlock,type PlanLadder,type PlanShape,type ScheduleResult} from '../utils';
import type {MixerType} from '../data';
import {withHotProofPreheat} from './ovenPreheat';
import {planActions,findAvailabilityConflicts,type AvailabilityAction} from './scheduleAvailability';
export interface ScheduleDraftInput {
  isSourdough?: boolean;
  start:Date; bake:Date; blocks:AvailabilityBlock[]; kitchenTemp:number; preheatMin:number;
  mixerType:MixerType; styleKey:string; numItems?:number; mixingBatches?:number; from:Date|null; to:Date|null;
  completedMixAt?:number;
  /** Levain bulk multiplier for a baker-chosen starter % (starterBulkFactor). */
  starterFactor?:number;
  /** The previous plan's fridge-exit lead in minutes (Bake again), or an entered yeast's fit (buildSchedule exitLeadMin, PlanShape). */
  exitLeadMin?:PlanShape;
  /** One-trip ladder scope (buildSchedule planLadder): 'all' for a Simple bake, 'off' for a bake kept as made. */
  planLadder?:PlanLadder;
  /** Minutes of preheat the baker added on the plan: the Preheat step alone moves (withLongerPreheat). */
  preheatExtraMin?:number;
  extraActions?:AvailabilityAction[]; methodValid:boolean; now?:number;
}
/** Round 55 (Bangkok, 70 s freeze): a cache of built drafts for one search. `buildSchedule` depends only on its
 *  arguments (never the clock), so a search that asks the same mix twice (each ratio pass, the raised levain) builds it
 *  once. Round 145: a search reads the usual 15 minutes of shaping, as the commercial one does (`withUsualShaping`), so a
 *  country loaf's longer step never moves its plan. The cached schedule is read, never handed on: pass a cache only where the result's `valid` is all that is used. */
export type DraftBuildCache = Map<string, ScheduleResult>;
const blocksKeys = new WeakMap<AvailabilityBlock[], string>();
function blocksKey(blocks:AvailabilityBlock[]){let k=blocksKeys.get(blocks);if(k===undefined){k=JSON.stringify(blocks.map(b=>[+b.from,+b.to,b.label,b.coveredActions??null]));blocksKeys.set(blocks,k);}return k;}
/** Read-only preview using the production schedule builder and action-duration checks. */
export function assessScheduleDraft(input:ScheduleDraftInput,cache?:DraftBuildCache):DraftAssessment {
  // Round 112 (B2): the hot kitchen's earlier preheat is put on the plan once it is judged, so no judgement reads it.
  const found=assessDraft(input,cache);
  return found.schedule?{...found,schedule:withHotProofPreheat(found.schedule,input.styleKey,input.kitchenTemp,input.blocks)}:found;
}
interface DraftAssessment {schedule:ScheduleResult|null; valid:boolean; reason:'date'|'range'|'method'|'busy'|'timing'|null; conflict?:AvailabilityAction}
function assessDraft(input:ScheduleDraftInput,cache?:DraftBuildCache):DraftAssessment {
  const {start,bake,from,to,extraActions=[],now=Date.now()}=input;
  if(![+start,+bake].every(Number.isFinite)||(input.completedMixAt===undefined&&+start<=now)||+bake<=+start)return {schedule:null,valid:false,reason:'date'};
  // Round 145: every levain judgement reads the usual 15 minutes of shaping too (the plan shown takes 30 only where it costs
  // nothing): building both for each of ten thousand candidates doubled the search.
  const usual=<T,>(fn:()=>T):T=>input.isSourdough||cache?withUsualShaping(fn):fn();
  const build=()=>withLongerPreheat(usual(()=>buildSchedule(start,bake,input.blocks,input.kitchenTemp,input.preheatMin,input.mixerType,input.styleKey,input.numItems,input.mixingBatches,input.isSourdough,input.starterFactor??1,input.exitLeadMin,input.planLadder)),bake,input.preheatExtraMin??0,input.blocks);
  let schedule:ScheduleResult;
  if(cache){
    const key=JSON.stringify([+start,+bake,input.kitchenTemp,input.preheatMin,input.mixerType,input.styleKey,input.numItems??null,input.mixingBatches??null,!!input.isSourdough,input.starterFactor??1,input.exitLeadMin??null,input.planLadder??null,input.preheatExtraMin??0])+blocksKey(input.blocks);
    const hit=cache.get(key);
    if(hit)schedule=hit;else{schedule=build();if(cache.size>4000)cache.clear();cache.set(key,schedule);}
  }else schedule=build();
  // The builder historically rounds bake anchors. Never approve a candidate
  // whose rendered agenda silently differs from the requested fixed time.
  if(+schedule.bakeStart!==+bake)return {schedule,valid:false,reason:'timing'};
  if(!hasCoherentScheduleShape(schedule,start)||extraActions.some(action=>!Number.isFinite(+action.at)||+action.at>+start||(action.end!==undefined&&+action.end>+start)))return {schedule,valid:false,reason:'timing'};
  if(!input.methodValid)return {schedule,valid:false,reason:'method'};
  // A brioche shaped the evening before starts the afternoon before: every judge of a plan reads its reach here, and no search is widened.
  const earliest=from&&schedule.eveningShaped?Math.min(+from,+bake-EVENING_BRIOCHE.reachH*3600000):from?+from:NaN;
  if(!from||!to||+from>=+to||+start<earliest||+start>+to||(schedule.batchMixWindows?.some(batch=>+batch.start>+to)??false))return {schedule,valid:false,reason:'range'};
  const actions=planActions(schedule.availabilityActions??[],extraActions,input.completedMixAt);
  const conflict=findAvailabilityConflicts(actions,input.blocks,now)[0]?.action;
  if(conflict)return {schedule,valid:false,reason:'busy',conflict};
  if(schedule.preparationInvalid||schedule.bulkConflict||schedule.coldExitConflict||(input.completedMixAt===undefined&&actions.some(a=>+a.at<now)))return {schedule,valid:false,reason:'timing'};
  return {schedule,valid:true,reason:null};
}
