/*
 * Key times on the Recipe (round 64, owner 15 Dec 2026). The Recipe shows the plan's key times only, by method:
 *  - sourdough: the starter's first planned step (its take-out or a feed; the plan's own first row) and the pre-mix
 *    feed when it is another step;
 *  - poolish / biga: Make Poolish / Make Biga;
 *  - every plan: Start Dough, the fridge take-out when there is one (the last take-out of the dough) and Bake.
 * A row the baker acts on from the Recipe stays too: a time they can change (Start Dough, Make Poolish in Custom, a
 * tappable Preheat) and a row with its editor or note open. The hands-on steps between two key times are one quiet
 * line under the key time they follow ("2 folds, then shape · fridge at 9:00pm"). Preparation keeps the full list.
 * Display only: rows come from the plan's own events (`lineRows`), never from a plan of their own.
 */

/** A plan row as the Recipe groups them (`lineRows`): steps at the same shown time share a row. */
export type PlanRowIn = { key: string; keys: string[]; at: Date; labels: string[]; bake: boolean; own: boolean; busy?: boolean };

/** Keys that are key times wherever they sit: Make Poolish/Biga, the pre-mix levain feed, Start Dough, Bake. */
export function isKeyStageKey(key: string): boolean {
  return key === 'preferment' || key === 'mix' || key === 'bake' || key.startsWith('starter-pre_mix');
}

const TAKE_OUT = new Set(['cold-out', 'cold-out-2']);

export type KeyTimeRow = PlanRowIn & {
  /** The hands-on rows after this key time and before the next one. */
  between: PlanRowIn[];
};

/**
 * The key rows of a plan, each with the hands-on rows that follow it before the next key row. The plan's own first
 * row is always a key time (for a levain, the starter's first planned step; else the preferment or the mix).
 * `editable`: keys the baker changes from the plan. `pinned`: keys with an editor or a note open under them.
 */
export function keyTimeRows(rows: PlanRowIn[], opts: { editable?: string[]; pinned?: (string | null | undefined)[]; nightStarts?: number[] } = {}): KeyTimeRow[] {
  const lastTakeOut = [...rows].reverse().find(r => r.keys.some(k => TAKE_OUT.has(k)));
  // Round 65 (review 05): the last hands-on step before a night busy time, after the mix, is its own key time
  // ("11:00pm Dough into the fridge"): the bedtime boundary reads as a scheduled action, not a word in a line.
  const mixAt = rows.find(r => r.keys.includes('mix'))?.at;
  const beforeNight = new Set<PlanRowIn>();
  if (mixAt) for (const start of opts.nightStarts ?? []) {
    const i = rows.findIndex(r => +r.at > start);
    const last = i > 0 ? rows[i - 1] : null;
    if (last && !last.bake && +last.at > +mixAt && start - +last.at < 6 * 3600000) beforeNight.add(last);
  }
  // Round 65: a step in a busy time (kept with Keep) is a key time too, tagged with that busy time.
  const isKey = (r: PlanRowIn) => r.own || r.bake || r === lastTakeOut || !!r.busy || beforeNight.has(r) || r.keys.some(isKeyStageKey)
    || !!opts.editable?.some(k => r.keys.includes(k)) || !!opts.pinned?.some(k => !!k && r.keys.includes(k));
  const out: KeyTimeRow[] = [];
  for (const r of rows) {
    if (isKey(r) || !out.length) out.push({ ...r, between: [] });
    else out[out.length - 1].between.push(r);
  }
  return out;
}

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
const shortDay = (d: Date, fr: boolean, enTag: string) => d.toLocaleDateString(fr ? 'fr-FR' : enTag, { weekday: 'short' });

type Piece = { words: string; time?: Date; count: number };

/** One row's words in the workload line, from its step key (and its label for the counts and the tray words). */
function piece(key: string, label: string, at: Date, fr: boolean): Piece {
  const base = key.replace(/-\d+$/, '');
  if (key === 'folds') {
    const n = Number(/\((\d+)/.exec(label)?.[1] ?? 1);
    return { words: fr ? `${n} ${n === 1 ? 'rabat' : 'rabats'}` : `${n} ${n === 1 ? 'fold' : 'folds'}`, count: n };
  }
  if (key === 'divide') {
    if (/tray|plaque/i.test(label)) return { words: fr ? 'mise en plaque' : 'into the tray', count: 1 };
    if (/pans|moules/i.test(label)) return { words: fr ? 'mise en moules' : 'into the pans', count: 1 };
    return { words: fr ? 'façonnage' : 'shape', count: 1 };
  }
  if (key === 'cold-in' || key === 'cold-in-2' || key === 'preferment-cold-in') return { words: fr ? 'au frigo' : 'fridge', time: at, count: 1 };
  if (key === 'cold-out' || key === 'cold-out-2' || key === 'preferment-cold-out') return { words: fr ? 'sortie' : 'out', time: at, count: 1 };
  if (key === 'preheat') return { words: fr ? 'préchauffage' : 'preheat', time: at, count: 1 };
  if (key === 'poach') return { words: fr ? 'pocher' : 'poach', count: 1 };
  if (key === 'roll') return { words: fr ? 'abaisser' : 'roll out', count: 1 };
  if (base === 'starter-fridge_in') return { words: fr ? 'levain au frigo' : 'starter in the fridge', time: at, count: 1 };
  if (base === 'starter-fridge_out') return { words: fr ? 'levain sorti' : 'starter out', time: at, count: 1 };
  if (key.startsWith('starter-')) return { words: fr ? 'rafraîchi' : 'feed', time: at, count: 1 };
  return { words: label.charAt(0).toLowerCase() + label.slice(1), count: 1 };
}

/**
 * The workload line under a key time: its wordings from the fullest to the shortest (the first that fits one line is
 * shown). "2 folds, then shape · fridge at 9:00pm" / « 2 rabats, puis façonnage · au frigo à 21h00 »; then without
 * "at" (« au frigo 21h00 »); then the count alone ("3 hands-on steps" / « 3 étapes »). A time on another day than the
 * key time it follows carries its day ("fridge at Fri 7:00am"). Null when nothing is hands-on in between.
 */
export function workloadLine(after: KeyTimeRow, opts: { locale: string; clock: (d: Date) => string; enTag?: string }): string[] | null {
  const fr = opts.locale.startsWith('fr');
  const pieces: Piece[] = after.between.flatMap(r => r.keys.map((k, i) => piece(k, r.labels[i] ?? r.labels[0] ?? '', r.at, fr)));
  if (!pieces.length) return null;
  const when = (d: Date) => sameDay(d, after.at) ? opts.clock(d) : `${shortDay(d, fr, opts.enTag ?? 'en-GB')} ${opts.clock(d)}`;
  const build = (withAt: boolean, list = pieces) => list.reduce((s, p, i) => {
    const text = p.time ? `${p.words}${withAt ? (fr ? ' à ' : ' at ') : ' '}${when(p.time)}` : p.words;
    if (!i) return text;
    const prev = list[i - 1];
    return s + (!p.time && !prev.time ? (fr ? ', puis ' : ', then ') : ' · ') + text;
  }, '');
  // Shorter: the words without times, then only the last timed step ("4 folds, then shape · fridge at Sat 6:15am").
  const lastTimed = [...pieces].reverse().find(p => p.time);
  const brief = [...pieces.filter(p => !p.time), ...(lastTimed ? [lastTimed] : [])];
  const n = pieces.reduce((s, p) => s + p.count, 0);
  const count = fr ? `${n} ${n === 1 ? 'étape' : 'étapes'}` : `${n} hands-on ${n === 1 ? 'step' : 'steps'}`;
  return [...new Set([build(true), build(false), build(true, brief), build(false, brief), count])];
}

/** Whether the plan spans more than one calendar day (its key times then carry their day: "Thu 7:00am"). */
export function planSpansDays(rows: { at: Date }[]): boolean {
  return rows.length > 1 && !sameDay(rows[0].at, rows[rows.length - 1].at);
}
