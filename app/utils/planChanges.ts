// Round 47 (3): changes are named, never silent. After Update recipe, a sheet option or a recorded late mix, the
// update line lists what changed, each with before → after: the hands-on steps whose time moved, the yeast and the
// fridge length ("Start Dough Sat 8:15am (was 10:30am) · fridge 19 h 45 (was 21 h 45) · yeast 1.3 g (was 1.2 g)").
// Pure: the page passes the plan the baker had (frozen when the change began) and the plan on screen.
import { formatClock, enDateTag } from './units';
import { formatSpell } from './duration';
import { formatYeastDose } from './prefermentDose';

export interface PlanSnapshotStep { key: string; label: string; at: number }
export interface PlanSnapshot {
  steps: PlanSnapshotStep[];
  bake?: number;
  /** The yeast the baker weighs (all of it, with a preferment), in grams of the yeast shown. */
  yeastG?: number;
  /** Round 113: the flour's fermentation tolerance, and the other choices the start follows (one opaque key). A start that
   *  moves with the flour alone says so. */
  flourStrength?: number;
  basis?: string;
  /** With a preferment the yeast reads as the total. */
  yeastTotal?: boolean;
  /** Hours the dough spends in the fridge. */
  fridgeH?: number;
  /** Round 50 (8): with a poolish or biga, each stage's yeast as the Recipe shows it ("2.95 g"), so a change of either
   *  is named by itself ("yeast 2.95 g (was 2.9 g) · yeast in the biga 0.76 g (was 0.7 g)"). */
  yeastStages?: { pref: string; final: string; name: 'poolish' | 'biga' };
  /** Round 111: a mix the baker timed (its recorded start, and when it was finished: the one time its step shows). The
   *  line names the mix by that finish, to the minute ("Start Dough Sat 8:35am"; the grid read 8:30am beside it). */
  statedMix?: { from: number; to: number };
}
export interface PlanChange { kind: 'step' | 'bake' | 'fridge' | 'yeast'; key: string; text: string }

const KEY_FIRST = /^(preferment|pref|mix|start|autolyse)/;
const STARTER = /starter|levain|feed|rafra/i;
const QUARTER = 15 * 60000;
const q = (ms: number) => Math.round(ms / QUARTER) * QUARTER;

function when(at: number, ref: number | null, locale: string): string {
  const d = new Date(at);
  const day = d.toLocaleDateString(locale.startsWith('fr') ? 'fr-FR' : enDateTag(), { weekday: 'short' });
  const same = ref !== null && new Date(ref).toDateString() === d.toDateString();
  return same ? formatClock(d, locale) : `${day} ${formatClock(d, locale)}`;
}

/** The steps matched by key, else by label and occurrence (a plan rebuilt may number its folds anew). */
function matchSteps(before: PlanSnapshotStep[], after: PlanSnapshotStep[]): [PlanSnapshotStep, PlanSnapshotStep][] {
  const pairs: [PlanSnapshotStep, PlanSnapshotStep][] = [];
  const used = new Set<PlanSnapshotStep>();
  for (const b of before) {
    const a = after.find(x => !used.has(x) && x.key === b.key && x.label === b.label)
      ?? after.find(x => !used.has(x) && x.label === b.label);
    if (a) { used.add(a); pairs.push([b, a]); }
  }
  return pairs;
}

export function planChanges(before: PlanSnapshot | null | undefined, after: PlanSnapshot | null | undefined, locale: string): PlanChange[] {
  if (!before || !after) return [];
  const fr = locale.startsWith('fr');
  const was = fr ? 'au lieu de' : 'was';
  const out: PlanChange[] = [];
  if (before.bake !== undefined && after.bake !== undefined && q(before.bake) !== q(after.bake))
    out.push({ kind: 'bake', key: 'bake', text: `${fr ? 'Enfourner' : 'Bake'} ${when(q(after.bake), null, locale)} (${was} ${when(q(before.bake), q(after.bake), locale)})` });
  // Round 144 (Luca: a biga due in 16 minutes, never announced): a preferment the plan did not have comes before what moved.
  const newPref = after.steps.find(a => /^pref/.test(a.key) && !before.steps.some(b => /^pref/.test(b.key) && b.label === a.label));
  const prefChange: PlanChange | null = newPref ? { kind: 'step', key: newPref.key, text: `${newPref.label} ${when(q(newPref.at), null, locale)}` } : null;
  if (prefChange) out.push(prefChange);
  const moved = matchSteps(before.steps, after.steps).filter(([b, a]) => q(b.at) !== q(a.at)).sort((x, y) => x[1].at - y[1].at);
  // Round 50 (8): a small bake change that moves the starter by half a day says why, once, on the first starter step that
  // moved (Chicago: 7:30 → 8:30pm moved the take-out from 6:30am to 6:15pm).
  const bakeShift = before.bake !== undefined && after.bake !== undefined ? Math.abs(after.bake - before.bake) : 0;
  const reasonFor = bakeShift <= 2 * 3600000 ? moved.find(([b, a]) => STARTER.test(a.key + ' ' + a.label) && Math.abs(a.at - b.at) >= 6 * 3600000)?.[1] : undefined;
  const reasonText = fr ? ', pour que le levain soit prêt quand vous êtes libre' : ', so the starter is ready when you’re free';
  // Round 113 (p5): "Start Dough Sat 6:00pm (was 4:00pm), to suit your flour": the first moved mix, once, when the flour's
  // tolerance changed and nothing else the start follows did.
  const flourMoved = before.flourStrength !== undefined && after.flourStrength !== undefined && before.flourStrength !== after.flourStrength
    && before.basis === after.basis && before.bake === after.bake ? moved.find(([, a]) => KEY_FIRST.test(a.key))?.[1] : undefined;
  const flourText = fr ? ', pour convenir à votre farine' : ', to suit your flour';
  const sm = after.statedMix;
  const shown = (a: PlanSnapshotStep) => sm && /^(mix|start)/.test(a.key) && a.at >= sm.from - 60000 && a.at <= sm.to + 60000 ? sm.to : q(a.at);
  const stepText = ([b, a]: [PlanSnapshotStep, PlanSnapshotStep]): PlanChange =>
    // Round 121 (p3: "Start Dough 6:25pm" for a mix finished at 6:25, started at 5:45 in the plan): a finish is called one.
    sm && sm.to - sm.from > 5 * 60000 && shown(a) === sm.to ? { kind: 'step', key: a.key, text: `${fr ? 'Pâte pétrie' : 'Dough mixed'} ${when(sm.to, null, locale)}` }
    : ({ kind: 'step', key: a.key, text: `${a.label} ${when(shown(a), null, locale)} (${was} ${when(q(b.at), shown(a), locale)})${a === reasonFor ? reasonText : a === flourMoved ? flourText : ''}` });
  const first = moved.filter(([, a]) => KEY_FIRST.test(a.key));
  out.push(...first.map(stepText));
  // Round 146 (Wei: the shaping moved from 6:30am to tonight, behind "and 3 more"): a shaping on another day comes before the fridge's hours.
  const otherDay = moved.find(([b, a]) => /divide|shape|façonn/i.test(a.key + ' ' + a.label) && new Date(b.at).toDateString() !== new Date(a.at).toDateString());
  if (otherDay) out.push(stepText(otherDay));
  if (before.fridgeH !== undefined && after.fridgeH !== undefined && Math.abs(before.fridgeH - after.fridgeH) >= 0.25 && (before.fridgeH > 0 || after.fridgeH > 0)) {
    const h = (x: number) => formatSpell(Math.round(x * 4) / 4, locale);
    // A plan that drops (or gains) the fridge says so in words: "no fridge (was 17 h 30)", "fridge 17 h 30 (none before)".
    const text = after.fridgeH <= 0 ? `${fr ? 'sans frigo' : 'no fridge'} (${was} ${h(before.fridgeH)})`
      : before.fridgeH <= 0 ? `${fr ? 'frigo' : 'fridge'} ${h(after.fridgeH)} (${fr ? 'aucun avant' : 'none before'})`
      : `${fr ? 'frigo' : 'fridge'} ${h(after.fridgeH)} (${was} ${h(before.fridgeH)})`;
    // Round 144 (Luca: the lost fridge hidden in "and 4 more"): a fridge lost or gained is said before the times that follow it.
    if (h(before.fridgeH) !== h(after.fridgeH)) out.splice(after.fridgeH <= 0 || before.fridgeH <= 0 ? out.findIndex(c => c.kind === 'step' && c !== prefChange) >>> 0 : out.length, 0, { kind: 'fridge', key: 'fridge', text });
  }
  if (before.yeastStages && after.yeastStages && before.yeastStages.name === after.yeastStages.name) {
    const name = after.yeastStages.name;
    // Round 55 (Montréal: "levure 1,55 g" beside the whole dough's 1,8 g): with a preferment the line names the total,
    // the figure on the Recipe's whole-dough row (round 9 C), then the preferment's own when it changed.
    const total = (b: PlanSnapshot) => b.yeastG !== undefined && b.yeastG > 0 ? formatYeastDose(b.yeastG, fr ? 'fr' : 'en') : null;
    const tFrom = total(before), tTo = total(after);
    if (tFrom && tTo && tFrom !== tTo) out.push({ kind: 'yeast', key: 'yeast', text: `${fr ? 'levure au total' : 'total yeast'} ${tTo} (${was} ${tFrom})` });
    else if ((!tFrom || !tTo) && before.yeastStages.final !== after.yeastStages.final)
      out.push({ kind: 'yeast', key: 'yeast', text: `${fr ? 'levure' : 'yeast'} ${after.yeastStages.final} (${was} ${before.yeastStages.final})` });
    if (before.yeastStages.pref !== after.yeastStages.pref)
      out.push({ kind: 'yeast', key: 'yeast-pref', text: `${fr ? (name === 'biga' ? 'levure de la biga' : 'levure du poolish') : `yeast in the ${name}`} ${after.yeastStages.pref} (${was} ${before.yeastStages.pref})` });
  } else if (before.yeastG !== undefined && after.yeastG !== undefined && before.yeastG > 0 && after.yeastG > 0) {
    const from = formatYeastDose(before.yeastG, fr ? 'fr' : 'en'), to = formatYeastDose(after.yeastG, fr ? 'fr' : 'en');
    if (from !== to) out.push({ kind: 'yeast', key: 'yeast', text: `${after.yeastTotal ? (fr ? 'levure au total' : 'total yeast') : (fr ? 'levure' : 'yeast')} ${to} (${was} ${from})` });
  }
  out.push(...moved.filter(pair => !KEY_FIRST.test(pair[1].key) && pair !== otherDay).map(stepText));
  return out;
}

/** At most three changes shown; the rest behind "and 2 more ▾". */
export const PLAN_CHANGES_SHOWN = 2; // round 124 (p2, p7: four dense lines): the two that matter, the rest one tap away
