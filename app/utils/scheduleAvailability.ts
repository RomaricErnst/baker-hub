/** Availability concerns hands-on actions, never passive fermentation. */
export interface AvailabilityAction {
  id: string;
  at: Date;
  /** Present only for a known active duration; the end is exclusive. */
  end?: Date;
  /** Set by the canonical builder only for the final, standalone dough removal. */
  fridgeRemovalBake?: number;
}
export interface FridgeRemovalArrangement { at: number; bake: number }
export interface CoveredAction { id:string; at:number; end?:number }
export function normalizeCoveredActions(value:unknown):CoveredAction[]|undefined {
  if (!Array.isArray(value)) return undefined;
  const entries=value.filter((action):action is CoveredAction=>action && typeof action.id==='string' && action.id.length>0
    && Number.isFinite(action.at) && (action.end===undefined || Number.isFinite(action.end) && action.end>=action.at));
  return entries.length?entries.map(({id,at,end})=>end===undefined?{id,at}:{id,at,end}):undefined;
}
export interface AvailabilityPeriod { coveredActions?:CoveredAction[]; from: Date; to: Date; label?: string; fridgeRemoval?: FridgeRemovalArrangement }
export interface AvailabilityConflict { action: AvailabilityAction; block: AvailabilityPeriod }

/** Saved arrangements are a commitment to one exact action, never general availability. */
export function normalizeFridgeRemoval(value: unknown): FridgeRemovalArrangement | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const {at, bake} = value as Record<string, unknown>;
  if (typeof at !== 'number' || typeof bake !== 'number' || !Number.isFinite(at) || !Number.isFinite(bake)
    || Math.abs(at) > 8.64e15 || Math.abs(bake) > 8.64e15 || at >= bake) return undefined;
  return {at, bake};
}

export function getFinalFridgeRemoval(actions: AvailabilityAction[]): AvailabilityAction | undefined {
  return actions.find(action => action.id === 'cold-out-2' && action.end === undefined
    && Number.isFinite(action.fridgeRemovalBake) && +action.at < action.fridgeRemovalBake!);
}

export function isFridgeRemovalCovered(action: AvailabilityAction, block: AvailabilityPeriod): boolean {
  const arrangement = normalizeFridgeRemoval(block.fridgeRemoval);
  return !!arrangement && getFinalFridgeRemoval([action]) === action
    && arrangement.at === +action.at && arrangement.bake === action.fridgeRemovalBake;
}

/** Owner rule E1 (25 Nov 2026), the one busy-time edge rule. A busy time is when the baker cannot touch the dough;
 * times sit on the quarter-hour grid. QUICK hands-on steps (a few minutes: a fold, into or out of the fridge, the
 * take-out, the preheat switched on, the starter into or out of the fridge) may sit exactly on a busy time's edge, at
 * its start ("before bed") or at its end ("on waking"). LONG hands-on steps (Start Dough, Make Poolish/Biga, a feed with
 * mixing, divide & shape, the bake) must END by its start (a step with a span: its end is exclusive) and may start at
 * its end; a long step known only by its start counts as inside when it starts at the busy time's start. Everything
 * inside stays forbidden. Every checker reads this: conflicts and clash sheets, the night rules (the 22:00–07:00
 * night is a busy time to them), the sourdough solver, assessScheduleDraft, the entry-plan ranking and the night line. */
const QUICK_ACTION = /^(?:folds?$|fold-\d|cold-(?:in|out)(?:-2)?$|preheat$|preferment-cold-(?:in|out)$|pref-(?:in|out)$|starter-(?:cold|fridge)|take-out)/;
export const isQuickAction = (id: string): boolean => QUICK_ACTION.test(id);
/** Does a hands-on step fall in the busy interval [from, to) under rule E1? */
let mainEdges = false;
/** Runs `fn` with main's edges (a quick step at a busy time's start counts as inside it), for the night guard of the
 * automatic plans: a plan that E1 alone makes possible must not bring night steps main's plan did not have. */
export function withMainEdges<T>(fn: () => T): T {
  const previous = mainEdges; mainEdges = true;
  try { return fn(); } finally { mainEdges = previous; }
}
/** True inside withMainEdges: main's rules throughout (the night guard's reference plan). */
export const mainEdgesActive = (): boolean => mainEdges;
/** A quick step sitting exactly on a busy time's start: a plan rule E1 alone makes possible. */
export function usesBusyEdge(actions: AvailabilityAction[], blocks: AvailabilityPeriod[]): boolean {
  return actions.some(a => isQuickAction(a.id) && !(a.end && +a.end > +a.at) && blocks.some(b => +b.from === +a.at));
}
export function busyHit(action: Pick<AvailabilityAction,'id'|'at'|'end'>, from: number, to: number): boolean {
  if (!(from < to)) return false;
  const at = +action.at;
  if (!Number.isFinite(at)) return false;
  const end = action.end != null && Number.isFinite(+action.end) && +action.end > at ? +action.end : undefined;
  if (end !== undefined) return at < to && from < end;
  return isQuickAction(action.id) && !mainEdges ? from < at && at < to : from <= at && at < to;
}

/** A moment in busy time. `quick`: the moment is a quick step (rule E1: its start edge is free too); else a long step's
 * start (or the bake), which a busy time starting then holds. */
export function isTimeBlocked(time: Date | number, blocks: AvailabilityPeriod[], quick = false): boolean {
  const at = +time;
  return Number.isFinite(at) && blocks.some(b => busyHit({ id: quick ? 'cold-in' : 'mix', at: new Date(at) }, +b.from, +b.to));
}

export function actionConflicts(action: AvailabilityAction, blocks: AvailabilityPeriod[]): boolean {
  return findAvailabilityConflicts([action], blocks).length > 0;
}

/** The local-clock windows [fromH:00, toH:00) that can hold a step (the one before its day and its day's own), for
 * the night rules: 22:00–07:00 is read as a busy time under rule E1. */
function clockWindows(action:Pick<AvailabilityAction,'at'|'end'>,fromH:number,toH:number):Array<[number,number]> {
  const out:Array<[number,number]>=[];
  const last=action.end!=null&&+action.end>+action.at?new Date(+action.end):action.at;
  for(let d=new Date(action.at.getFullYear(),action.at.getMonth(),action.at.getDate()-1);+d<=+last;d=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1)){
    const from=new Date(d.getFullYear(),d.getMonth(),d.getDate(),fromH);
    const to=new Date(d.getFullYear(),d.getMonth(),d.getDate()+(toH<=fromH?1:0),toH);
    out.push([+from,+to]);
  }
  return out;
}
/** A step in the local-clock window fromH–toH (rule E1 edges). */
export function inClockWindow(action:Pick<AvailabilityAction,'id'|'at'|'end'>,fromH:number,toH:number):boolean {
  return Number.isFinite(+action.at)&&clockWindows(action,fromH,toH).some(([from,to])=>busyHit(action,from,to));
}
/** Round 21 (coordinator): the clock nights (22:00–07:00, 23:00–06:00, 23:00–07:00) are not busy times the baker
 * entered; they keep main's tests (a step's start, its end for a span here), so a plan without busy times is planned
 * exactly as before. Rule E1 applies to the baker's busy times only. */
export function isOvernightPreparation(action:AvailabilityAction):boolean {
  if(action.id==='bake')return false;
  const atNight=(stamp:Date)=>stamp.getHours()<7||stamp.getHours()>=23;
  return atNight(action.at)||Boolean(action.end&&atNight(new Date(+action.end-1)));
}

/** Hands-on steps that fall in the night (22:00–07:00 local, rule E1 edges) and that the baker did not declare free for
 * (round 7 owner rule D4, as utils.ts nightActionIds): free means they entered their own night (a ' night'
 * block) and the step is outside every busy time (rule E1). Used to keep a planner-chosen cool-spot biga (round 8 D1)
 * from adding night steps. */
export function newNightHandsOn(actions:AvailabilityAction[],blocks:AvailabilityPeriod[]):AvailabilityAction[] {
  const ownNight=blocks.some(block=>block.label?.endsWith(' night'));
  const free=(action:AvailabilityAction)=>ownNight&&!blocks.some(block=>busyHit(action,+block.from,+block.to));
  return actions.filter(action=>{
    if(action.id==='bake')return false;
    const h=action.at.getHours();
    return (h>=22||h<7)&&!free(action);
  });
}

/** Round 32 (2): a suggested bake (a later bake, another day, the short warm-up's bake) never falls in the baker's sleep,
 * nor, when they declared none, in the night 22:00–07:00. `nights` are the baker's own night blocks around that bake
 * (null: no sleep declared). The bake is a long step (rule E1: it may start at a night's end, never at its start); its
 * preheat is a quick one. Without a declared sleep, a bake or a preheat that starts 22:00 or later, or before 07:00,
 * is in the night (as newNightHandsOn reads a step's start). */
export function suggestedBakeInNight(bake:Date|number,preheatMin:number,nights:AvailabilityPeriod[]|null):boolean {
  const at=new Date(+bake),heat=new Date(+bake-preheatMin*60000);
  if(nights)return nights.some(block=>busyHit({id:'bake',at},+block.from,+block.to)||busyHit({id:'preheat',at:heat},+block.from,+block.to));
  const h=at.getHours(),hh=heat.getHours();
  return h>=22||h<7||hh>=22||hh<7;
}
/** Round 33 (owner, 2 Dec 2026): which later bakes a suggestion may be, for a requested bake that cannot be met. A
 * later bake on the requested day stays (9:00pm → 10:30pm); on a later day only the requested clock time or after
 * (Thu 9:00pm → Fri 9:00pm, not Fri 7:45am; a lunch bake → the next lunch). The searches take these first and fall back
 * to any bake only when none fits. */
export function laterBakePreferred(bake:Date|number,requested:Date|number):boolean {
  const b=new Date(+bake),r=new Date(+requested);
  if(b.toDateString()===r.toDateString())return true;
  return b.getHours()*60+b.getMinutes()>=r.getHours()*60+r.getMinutes();
}
/** How heavy a plan's night steps are for an entered amount's ranking (round 13): each step between 23:00 and 06:00
 * (a wake-up) outweighs any number of steps in the 22:00–23:00 and 06:00–07:00 shoulders; `newNightHandsOn` decides
 * which steps count (the preferment's start included when the caller passes it). */
/** Round 17 (findings 5, 6): THE night of an entered amount's plan, its ranking and its line, the same with and
 * without the Nights chip: a hands-on step (never the bake) after 22:00 and before 07:00 local time, or inside the
 * baker's own night (a ' night' block). Edges follow rule E1 (busyHit): a quick step at 22:00 or 07:00 is not one, a
 * long step must end by 22:00 (or by the own night's start). */
export function nightHandsOn(actions:AvailabilityAction[],blocks:AvailabilityPeriod[]):AvailabilityAction[] {
  const nights=blocks.filter(block=>block.label?.endsWith(' night'));
  return actions.filter(action=>{
    if(action.id==='bake')return false;
    const m=minuteOfDay(action.at);
    return m>22*60||m<7*60||nights.some(block=>busyHit(action,+block.from,+block.to));
  });
}
/** A wake-up: a step in 23:00–06:00 (rule E1 edges: a quick step at 23:00 or 06:00 is not one; a long one at 23:00 is). */
const minuteOfDay=(at:Date)=>at.getHours()*60+at.getMinutes()+at.getSeconds()/60;
/** A wake-up: after 23:00 and before 06:00 by the clock (exclusive edges, as on main). */
export const isDeepNight=(at:Date|AvailabilityAction)=>{const m=minuteOfDay(at instanceof Date?at:at.at);return m>23*60||m<6*60;};
/** The ranking's night weight (owner O2): a step between 23:00 and 06:00 outweighs any number of shoulder steps. */
export function nightScore(actions:AvailabilityAction[],blocks:AvailabilityPeriod[]):number {
  const steps=nightHandsOn(actions,blocks);
  return steps.length+100*steps.filter(action=>isDeepNight(action)).length;
}

export function planActions(dough:AvailabilityAction[],method:AvailabilityAction[],completedMixAt?:number):AvailabilityAction[] {
  const seen=new Set<string>();
  return [...dough,...method].filter(action=>{
    if(completedMixAt!==undefined&&(action.id==='autolyse'||/^mix(?:-finish)?(?:-batch-\d+)?$/.test(action.id)
      ||action.id==='preferment-cold-out'&&+action.at<=completedMixAt))return false;
    const key=action.id+'@'+(+action.at);
    if(seen.has(key))return false;
    seen.add(key);return true;
  }).sort((a,b)=>+a.at-+b.at);
}

/** Another live bake's hands-on time on this device (`otherBakeBusyBlocks`' label, either language). */
export function isOtherBakeBlock(block: { label?: string }): boolean {
  return / · (?:other bake|autre fournée)$/.test(block.label ?? '');
}
/** The busy times a starter step (feed, into or out of the fridge) is judged against (round 28, B1): another bake's
 *  hands-on time is not one of them. A starter step takes a few minutes and the same baker does it beside the other
 *  dough, as the other bake's own feeds are not a clash for this one (`otherBakeBusyBlocks`). With no other bake,
 *  the blocks themselves (rule B). */
export function starterBusyBlocks<T extends { label?: string }>(blocks: T[]): T[] {
  return blocks.some(isOtherBakeBlock) ? blocks.filter(block => !isOtherBakeBlock(block)) : blocks;
}

/** Round 61e (item 3): the steps a busy time's covers ("I'll handle these steps", Keep) cover. A cover names one step of
 *  the plan it was given for (its id and time). It follows its step when that step's time moves and the step stays in
 *  the same busy time (Sam: after Keep, Start Dough +30 min moved every covered step 30 min and uncovered them all): a
 *  step with the cover's exact time is covered as before; then each cover not used so by its own step covers one step
 *  with the same id inside that busy time (ids such as 'starter-feed' are shared by several steps, so a busy time never
 *  covers more steps of an id than the baker kept there). A step moved into another busy time is not covered (that busy
 *  time's covers do not name it), nor a step that was free when the baker chose Keep. Returns the (action, block)
 *  pairs covered, by index; none without covers. */
function coveredPairs(actions: AvailabilityAction[], blocks: AvailabilityPeriod[]): Set<string> | null {
  let pairs: Set<string> | null = null;
  blocks.forEach((block, b) => {
    const covers = block.coveredActions;
    if (!covers?.length) return;
    pairs ??= new Set<string>();
    const left = covers.map(() => true);
    const exact = (action: AvailabilityAction, c: CoveredAction) => c.id === action.id && c.at === +action.at
      && c.end === (action.end ? +action.end : undefined);
    const free: number[] = [];
    actions.forEach((action, a) => {
      const i = covers.findIndex((c, k) => left[k] && exact(action, c));
      if (i >= 0) { left[i] = false; pairs!.add(`${a}:${b}`); } else free.push(a);
    });
    for (const a of free) {
      const action = actions[a];
      if (!Number.isFinite(+action.at)) continue;
      if (!busyHit(action, +block.from, +block.to)) continue;
      const i = covers.findIndex((c, k) => left[k] && c.id === action.id);
      if (i >= 0) { left[i] = false; pairs!.add(`${a}:${b}`); }
    }
  });
  return pairs;
}

/** Whether a busy time's covers cover this step where it now stands (coveredPairs: its exact time, else a cover of its id
 *  left in that busy time). Callers that judge one step at a time (the page's plan rows) use it. */
export function stepCovered(blocks: AvailabilityPeriod[], action: AvailabilityAction): boolean {
  return blocks.some(block => !!block.coveredActions?.length && busyHit(action, +block.from, +block.to)
    && !!coveredPairs([action], [block])?.size);
}

export function findAvailabilityConflicts(
  actions: AvailabilityAction[], blocks: AvailabilityPeriod[], now = -Infinity,
): AvailabilityConflict[] {
  const result: AvailabilityConflict[] = [];
  const covered = coveredPairs(actions, blocks);
  for (const [a, action] of actions.entries()) {
    if (!Number.isFinite(+action.at)) continue;
    const hasSpan = action.end != null && Number.isFinite(+action.end) && +action.end > +action.at;
    if (hasSpan ? +action.end! <= now : +action.at < now) continue;
    for (const [b, block] of blocks.entries()) {
      if (!(+block.from < +block.to)) continue;
      if (isFridgeRemovalCovered(action, block)) continue;
      if (action.id.startsWith('starter-') && isOtherBakeBlock(block)) continue;
      if (covered?.has(`${a}:${b}`)) continue;
      // Rule E1 (busyHit): a span overlaps (its end exclusive, the part already past ignored); a quick point step may
      // sit on either edge; a long point step at the start is inside.
      const hit = hasSpan
        ? busyHit({ id: action.id, at: new Date(Math.max(+action.at, now)), end: action.end }, +block.from, +block.to)
        : busyHit(action, +block.from, +block.to);
      if (hit) result.push({ action, block });
    }
  }
  return result;
}

/** Explicit lot identity for shared event lists and conflict diagnostics. */
export function foldActionLabel(id: string, locale: string, mixingBatches = 1): string | null {
  const match = /^fold-(\d+)(?:-batch-(\d+))?$/.exec(id);
  if (!match) return null;
  const fr = locale === 'fr';
  const fold = `${fr ? 'Rabat' : 'Fold'} ${match[1]}`;
  return mixingBatches > 1 ? `${fr ? 'Pétrissée' : 'Batch'} ${match[2] ?? '1'} · ${fold}` : fold;
}


/** Recurring work and sleep count once each, regardless of the bake's horizon. */
export function selectedAvailabilityCount(blocks:readonly {label?:string}[]):number {
  const sleep = blocks.some(block=>block.label?.endsWith(' night'));
  const work = blocks.some(block=>block.label?.startsWith('Work · '));
  return Number(sleep) + Number(work) + blocks.filter(block=>!block.label?.endsWith(' night')&&!block.label?.startsWith('Work · ')).length;
}

type RecurringPreset = { enabled:boolean; from:string; to:string };
type PresetName = 'sleep'|'work';

export function blockClock(day: Date, time: string): Date {
  const value=new Date(day);
  const [hour,minute]=time.split(':').map(Number);
  value.setHours(hour,minute,0,0);
  return value;
}

export function chronologicalBlocks<T extends AvailabilityPeriod>(blocks:T[]):T[] {
  return [...blocks].sort((a,b)=>+a.from-+b.from || +a.to-+b.to || (a.label??'').localeCompare(b.label??''));
}

/** Where a bake's busy times begin (round 49, item 1): the whole plan window, from now to the bake. Until round 48
 * the presets, the baker's own busy times and other bakes' blocks started six days before the bake
 * (max(now, bake − 6 days), four copies), so a week-ahead sourdough feed was never checked against them. One helper
 * for every reader; a plan of six days or less gets exactly the blocks it had. */
export function busyWindowStart(now:Date|number,target:Date|number):number {
  void target;
  return +now;
}

/** Expand recurring local-clock rules over the plan window (now → bake, `busyWindowStart`) for the initial bake,
 * toggles and later-bake searches. The target is a hands-on instant, so a block beginning exactly then must be
 * included. Sleep labels are "Monday night"; when a window of more than six days holds the same weekday twice, every
 * night carries its date, "Monday, Dec 7 night" (round 49), so labels stay unique and keep the ' night' suffix
 * the engine reads (`isNightBlock`). */
export function recurringBlockEntries(kind:PresetName,preset:RecurringPreset,now:Date,target:Date) {
  const entries:Array<{key:string;label:string;blockStart:Date;blockEnd:Date}>=[];
  if(!Number.isFinite(+now)||!Number.isFinite(+target)||+target<+now)return entries;
  const start=new Date(busyWindowStart(now,target));
  const cursor=new Date(start);cursor.setHours(0,0,0,0);
  cursor.setDate(cursor.getDate()-1);
  while(cursor<=target){
    const weekday=cursor.getDay();
    if(kind==='sleep'||(weekday>=1&&weekday<=5)){
      const blockStart=blockClock(cursor,preset.from),blockEnd=blockClock(cursor,preset.to);
      if(blockEnd<=blockStart)blockEnd.setDate(blockEnd.getDate()+1);
      if(blockStart<=target&&blockEnd>start){
        // Labels are persisted IDs; UI labels use the baker's locale.
        const label=kind==='sleep'
          ?blockStart.toLocaleDateString('en-US',{weekday:'long'})+' night'
          :'Work · '+blockStart.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
        const key=[cursor.getFullYear(),cursor.getMonth()+1,cursor.getDate()].join('-');
        entries.push({key,label,blockStart,blockEnd});
      }
    }
    cursor.setDate(cursor.getDate()+1);
  }
  // Beyond six days only (a six-day window can hold one weekday twice, last night and the bake's: kept as before).
  if(kind==='sleep'&&+target-+start>6*86400000&&new Set(entries.map(e=>e.label)).size<entries.length)
    for(const entry of entries)entry.label=entry.blockStart.toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric'})+' night';
  return entries;
}

export function profileBlocksForBake(now:Date,target:Date,presets:Record<PresetName,RecurringPreset>) {
  return chronologicalBlocks((['sleep','work'] as const).flatMap(kind=>presets[kind].enabled?
    recurringBlockEntries(kind,presets[kind],now,target).map(entry=>({from:entry.blockStart,to:entry.blockEnd,label:entry.label})):[]));
}

/** The baker's busy times for a later bake (round 9, bug G): the blocks they have, with the recurring nights and
 * work days they use (by label) carried up to that bake from their saved hours. */
export function blocksForLaterBake<T extends AvailabilityPeriod>(blocks:T[],now:Date,bake:Date,presets:Record<PresetName,RecurringPreset>):Array<T|{from:Date;to:Date;label:string}> {
  const sleep=blocks.some(block=>block.label?.endsWith(' night')), work=blocks.some(block=>block.label?.startsWith('Work · '));
  if(!sleep&&!work)return blocks;
  const carried=profileBlocksForBake(now,bake,{sleep:{...presets.sleep,enabled:sleep},work:{...presets.work,enabled:work}});
  return [...blocks,...carried.filter(extra=>!blocks.some(block=>+block.from===+extra.from&&+block.to===+extra.to))];
}

/** One of the baker's own busy times (profile.customBusy, round 27 H4/H7), structurally. */
export interface PersonBusyTime { id: string; label: string; repeat: 'once' | 'daily' | 'weekdays'; from: string; to: string; days?: number[] }

/** The labels of the baker's repeating busy times: their blocks are re-made for each bake window, like the presets. */
export function repeatingBusyLabels(custom: readonly PersonBusyTime[]): Set<string> {
  return new Set(custom.filter(c => c.repeat !== 'once').map(c => c.label));
}

/** The baker's own busy times over a bake's window (now → bake, as the presets): one-off ones that overlap it, and
 *  repeating ones expanded day by day under their own name. */
export function customBlocksForBake(now: Date, target: Date, custom: readonly PersonBusyTime[]): Array<{from: Date; to: Date; label: string}> {
  const out: Array<{from: Date; to: Date; label: string}> = [];
  if (!Number.isFinite(+now) || !Number.isFinite(+target) || +target < +now) return out;
  const start = busyWindowStart(now, target);
  for (const c of custom) {
    if (c.repeat === 'once') {
      const from = new Date(c.from), to = new Date(c.to);
      if (Number.isFinite(+from) && Number.isFinite(+to) && +from < +to && +from <= +target && +to > start) out.push({ from, to, label: c.label });
      continue;
    }
    if (!/^\d\d:\d\d$/.test(c.from) || !/^\d\d:\d\d$/.test(c.to) || c.from === c.to) continue;
    const cursor = new Date(start); cursor.setHours(0, 0, 0, 0); cursor.setDate(cursor.getDate() - 1);
    while (+cursor <= +target) {
      const weekday = cursor.getDay();
      if (c.days?.length ? c.days.includes(weekday) : c.repeat === 'daily' || (weekday >= 1 && weekday <= 5)) {
        const from = blockClock(cursor, c.from), to = blockClock(cursor, c.to);
        if (+to <= +from) to.setDate(to.getDate() + 1);
        if (+from <= +target && +to > start) out.push({ from, to, label: c.label });
      }
      cursor.setDate(cursor.getDate() + 1);
    }
  }
  return out;
}

/** Every busy time a new bake starts with (round 27, H4): the presets, the baker's own busy times and other live
 *  bakes' hands-on steps. With no own busy time and no other bake, exactly the presets (owner's rule B). */
export function personBlocksForBake<T extends AvailabilityPeriod>(now: Date, target: Date, presets: Record<PresetName, RecurringPreset>,
  custom: readonly PersonBusyTime[] = [], otherBakes: readonly T[] = []): Array<T | {from: Date; to: Date; label: string}> {
  const base = profileBlocksForBake(now, target, presets);
  if (!custom.length && !otherBakes.length) return base;
  const start = busyWindowStart(now, target);
  const others = otherBakes.filter(b => +b.from <= +target && +b.to > start);
  return chronologicalBlocks([...base, ...customBlocksForBake(now, target, custom), ...others] as Array<{from: Date; to: Date; label: string}>) as Array<T | {from: Date; to: Date; label: string}>;
}

/** Minutes a saved plan step keeps the baker's hands busy (another live bake's, round 27 H4). Planning allowances:
 *  the bulk holds its folds until the next step (at most 3 h); the bake holds the oven window. */
const HANDS_ON_MIN: Record<string, number> = { mixing: 45, make_preferment: 15, feed_starter: 10, divide: 30, divide_ball: 30, roll: 20, poach: 20,
  preheat: 5, final_proof: 10, 'preferment-cold-in': 5, remove_pref_fridge: 5, autolyse: 15, 'pre-mix-autolyse': 15, cold: 5, cold_1: 5, cold_2: 5 };

/** Round 66 (T2, one jar): for a sourdough bake, another live bake's hands-on time from its own plan's steps
 *  (`computedRecipe.handsOn`, the schedule's availabilityActions as saved): its long steps (mixing, its finish, the
 *  autolyse, shaping, the bake) are busy for their own minutes, as this plan's steps are, on the quarter hour; its quick
 *  touches (folds, into or out of the fridge, the preheat) are not (round 28). The timeline's allowances (45 minutes of
 *  mixing, the bulk held three hours) made a whole evening busy, so two levain doughs fed from one jar could never be
 *  mixed the same evening. Overlapping spans join, named after that bake. */
export function otherBakeHandsOnBlocks(actions: ReadonlyArray<{ id: string; at: number; end?: number }>, bakeAt: number, bakeEnd: number, label: string, now: number): Array<{from: Date; to: Date; label: string}> {
  const q = 15 * 60000;
  const spans: Array<[number, number]> = [];
  for (const action of actions) {
    if (!Number.isFinite(action.at) || isQuickAction(action.id)) continue;
    const to = action.id === 'bake' ? Math.max(bakeEnd, action.at + q)
      : action.end != null && action.end > action.at ? action.end : action.at + q;
    spans.push([Math.floor(action.at / q) * q, Math.ceil(to / q) * q]);
  }
  if (!actions.some(a => a.id === 'bake') && Number.isFinite(bakeAt)) spans.push([Math.floor(bakeAt / q) * q, Math.ceil(Math.max(bakeEnd, bakeAt + q) / q) * q]);
  spans.sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [];
  for (const span of spans) {
    const last = merged.at(-1);
    if (last && span[0] <= last[1]) last[1] = Math.max(last[1], span[1]);
    else merged.push([...span]);
  }
  return merged.filter(([, to]) => to > now).map(([from, to]) => ({ from: new Date(from), to: new Date(to), label }));
}

/** Another live bake's hands-on time as busy blocks for a new bake (round 27, H4: the levain's mix and folds sat on
 *  the baker's own pizza night). Steps closer than 30 minutes join into one block, named after that bake. */
export function otherBakeBusyBlocks(steps: ReadonlyArray<{ id: string; time: number }>, bakeAt: number, bakeEnd: number, label: string, now: number): Array<{from: Date; to: Date; label: string}> {
  const sorted = steps.filter(s => Number.isFinite(s.time)).slice().sort((a, b) => a.time - b.time);
  const spans: Array<[number, number]> = [];
  sorted.forEach((step, i) => {
    let to: number;
    if (step.id === 'eat') to = Math.max(bakeEnd, step.time + 15 * 60000);
    else if (step.id === 'bulk_ferm') to = Math.min(sorted[i + 1]?.time ?? step.time + 3 * 3600000, step.time + 3 * 3600000);
    // A starter feed of the other bake is not a clash: one jar, its feed can be shared (round 8 S6, round 23).
    else if (step.id === 'rest' || step.id === 'feed_starter') return;
    else to = step.time + (HANDS_ON_MIN[step.id] ?? 15) * 60000;
    spans.push([step.time, to]);
  });
  if (!sorted.some(s => s.id === 'eat') && Number.isFinite(bakeAt)) spans.push([bakeAt, Math.max(bakeEnd, bakeAt + 15 * 60000)]);
  spans.sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [];
  for (const span of spans) {
    const last = merged.at(-1);
    if (last && span[0] <= last[1] + 30 * 60000) last[1] = Math.max(last[1], span[1]);
    else merged.push([...span]);
  }
  // Round 65: on the quarter hour, as every shown time (Dana read "Fri 6:43–11:05pm"): the start floors, the end rounds up.
  const q = 15 * 60000;
  return merged.filter(([, to]) => to > now).map(([from, to]) => ({ from: new Date(Math.floor(from / q) * q), to: new Date(Math.ceil(to / q) * q), label }));
}
