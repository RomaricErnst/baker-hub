// Round 63 (item 1): what a plan asks of the baker, read from the plan itself, for one line under the bake time:
// "Start Fri 8:00pm · 7 hands-on moments, 40 min · none at night". Nothing here plans: the steps are the schedule's
// own hands-on actions (and the preferment's or the starter's), the same list the Recipe's plan and the clash checks read.
import { formatClock, roundToQuarter, enDateTag } from './units';
import { dayClock } from './startNotice';

export interface HandsOnStep { id: string; at: Date; end?: Date }

/** Steps this close together are one moment at the dough (shaping, then the balls into the fridge). */
const SAME_MOMENT_MS = 5 * 60_000;
/** Weighing the ingredients before the first mix (the plan's mix step is the mixing alone). */
const WEIGH_MIN = 5;
/** Rough minutes for a quick step, by its id; long steps carry their own length in the plan. */
function quickMinutes(id: string): number {
  if (/^fold/.test(id)) return 2;
  if (id === 'preferment') return 10;
  if (id === 'starter-feed') return 5;
  if (id === 'preheat') return 2;
  return 1; // into or out of the fridge
}

export interface HandsOnSummary {
  /** Times the baker is at the dough before the bake. */
  moments: number;
  /** Active minutes, on the 5-minute grid. */
  minutes: number;
  first: Date | null;
}

/** Hands-on moments and active minutes of a plan. The bake itself is not counted (it is the time the baker chose). */
export function handsOnSummary(steps: readonly HandsOnStep[]): HandsOnSummary {
  const list = steps.filter(step => step.id !== 'bake' && Number.isFinite(+step.at)).sort((a, b) => +a.at - +b.at);
  let moments = 0, minutes = 0, lastEnd = -Infinity, weighed = false;
  for (const step of list) {
    const end = step.end && +step.end > +step.at ? +step.end : +step.at;
    if (+step.at - lastEnd > SAME_MOMENT_MS) moments += 1;
    lastEnd = Math.max(lastEnd, end);
    minutes += end > +step.at ? (end - +step.at) / 60_000 : quickMinutes(step.id.replace(/-batch-\d+$/, ''));
    if (!weighed && /^(?:autolyse|mix)(?:-batch-\d+)?$/.test(step.id)) { weighed = true; minutes += WEIGH_MIN; }
  }
  return { moments, minutes: Math.max(5, Math.round(minutes / 5) * 5), first: list.length ? list[0].at : null };
}

export interface HandsOnLine {
  /** "Start Fri 8:00pm" / « Début ven. 20h00 »; absent when another line already says when the plan starts. */
  start: string | null;
  /** "7 hands-on moments" / « 7 gestes ». */
  moments: string;
  /** "40 min"; the part a narrow screen drops first. */
  minutes: string;
  /** "none at night" / « rien la nuit », only when true. */
  night: string | null;
  /** The whole sentence, for a screen reader. */
  spoken: string;
  /** The line from its fullest wording to its shortest; the screen shows the first that fits one line. */
  variants: string[];
}

/** The line's parts. `first` is the plan's first action; the day is always said (round 71). `nightFree`: no hands-on
 *  step in the night (nightHandsOn, the app's one definition). */
export function handsOnLine(summary: HandsOnSummary, o: { first: Date; now: number; locale: string; nightFree: boolean; showStart?: boolean; latestEvening?: Date | null;
  /** Hands-on steps between 11pm and 6am, in order: said before the recipe is made (round 130). */ deepNight?: readonly Date[] }): HandsOnLine {
  const fr = o.locale.startsWith('fr');
  const at = roundToQuarter(o.first);
  // Round 71 (owner): the day always, today included ("Start Thu 4:30pm" / « Début jeu. 16h30 »).
  const when = dayClock(at, o.locale);
  const start = o.showStart === false ? null : (fr ? `Début ${when}` : `Start ${when}`);
  const n = summary.moments;
  const moments = fr ? `${n} geste${n > 1 ? 's' : ''}` : `${n} hands-on moment${n > 1 ? 's' : ''}`;
  const minutes = `${summary.minutes} min`;
  const night = o.nightFree ? (fr ? 'rien la nuit' : 'none at night') : null;
  const spoken = fr
    ? `${start ? `${start}. ` : ''}${n} geste${n > 1 ? 's' : ''} à faire, environ ${summary.minutes} minutes en tout${night ? ', rien la nuit' : ''}.`
    : `${start ? `${start}. ` : ''}${n} hands-on moment${n > 1 ? 's' : ''}, about ${summary.minutes} minutes in all${night ? ', none at night' : ''}.`;
  const spokenLate = o.latestEvening ? (fr ? ` Le soir le plus long se termine ${formatClock(roundToQuarter(o.latestEvening), o.locale)}.` : ` The latest evening ends at ${formatClock(roundToQuarter(o.latestEvening), o.locale)}.`) : '';
  // Round 65 (review 04): the latest step of the busiest evening, "Fri until 11pm" / « ven. jusqu’à 23h ».
  // Round 130 (Camille, Nadia: their Night chip tapped off by mistake, "tonight until 10:45pm" for a plan with a step at
  // 4:00am, first seen on the recipe): the night's own steps come before the evening's.
  const deep = o.deepNight?.length ? (() => {
    const c = formatClock(roundToQuarter(o.deepNight[0]), o.locale).replace(/:00(?=[ap]m)/, '').replace(/h00$/, 'h'), k = o.deepNight.length;
    return fr ? (k === 1 ? `un la nuit, à ${c}` : `${k} la nuit, dès ${c}`) : k === 1 ? `one at night, ${c}` : `${k} at night, from ${c}`; })() : null;
  const lateAt = o.latestEvening ? roundToQuarter(o.latestEvening) : null;
  const late = deep ?? (lateAt ? (() => {
    const d = lateAt.toDateString() === new Date(o.now).toDateString() ? (fr ? 'ce soir' : 'tonight') : lateAt.toLocaleDateString(fr ? 'fr-FR' : enDateTag(), { weekday: 'short' });
    const c = formatClock(lateAt, o.locale).replace(/:00(?=[ap]m)/, '').replace(/h00$/, 'h');
    return fr ? `${d} jusqu’à ${c}` : `${d} until ${c}`;
  })() : null);
  const line = (count: string, withLate = true, withNight = true) => [start, count, withLate ? late : null, withNight ? night : null].filter(Boolean).join(' · ');
  const variants = late
    ? [...new Set([line(`${moments}, ${minutes}`), line(moments), line(moments, true, false), line(moments, false), ...(fr ? [] : [line(`${n} moment${n > 1 ? 's' : ''}`, true, false), line(`${n} moment${n > 1 ? 's' : ''}`, false)])])]
    : [line(`${moments}, ${minutes}`), line(moments), ...(fr ? [] : [line(`${n} moment${n > 1 ? 's' : ''}`)])];
  return { start, moments, minutes, night, spoken: spoken + (deep ? ` ${deep.charAt(0).toUpperCase()}${deep.slice(1)}.` : spokenLate), variants };
}
