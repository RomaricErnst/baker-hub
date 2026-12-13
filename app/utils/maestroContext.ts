// The bake's own numbers for Maestro (round 20): one builder for the guide's steps and Pizza Party's
// question box, so both ask with the same facts. Only computed values, rounded the way the recipe shows
// them: a raw float ("0.7451489999999998g") would be repeated back to the baker as fact.
import { waterFeelWords } from './waterFeel';
import type { RecipeResult, ScheduleResult } from '../utils';
import { pieceWeightG } from './doughAllowance';
import { kitchenMeasures, type KitchenMeasure, type MeasureMode } from './kitchenMeasures';
import { yeastSpoonMeasure } from './yeastMeasure';
import { prefermentFlourByPart } from './recipeStages';
import type { UnitSystem } from './units';
import * as flourCatalogueModule from '../../lib/flourCatalogue.json';

/** A moment for Maestro, in the baker's local time and in English (round 31, item 1: Maestro said "tonight" for a feed
 *  nine days away): "Thursday 10 December 2026, 7:00pm". */
export function maestroWhen(d: Date): string {
  const day = d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).replace(',', '');
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(/\s/g, '').toLowerCase();
  return `${day}, ${time}`;
}
/** The step's planned moment with how far it is, by calendar day: "… (today)", "(tomorrow)", "(in 9 days)", "(2 days ago)". */
export function maestroStepWhen(at: Date, now: Date): string {
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
  const n = day(at) - day(now);
  const rel = n === 0 ? 'today' : n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : n > 1 ? `in ${n} days` : `${-n} days ago`;
  return `${maestroWhen(at)} (${rel})`;
}

/** The MEASURES line of the context: the app's own spoon and cup values, each tagged with its ingredient so the route
 *  can check the answer against them (`contextMeasures`). */
export function measuresLine(measures: KitchenMeasure[]): string {
  if (!measures.length) return '';
  return `\nMEASURES (the app's own spoon and cup values, in the baker's language; the only volumes you may give): ${measures.map(m => `[${m.key}] ${m.line}`).join('; ')}.`;
}
/** The measures back out of a context string (the route's side of `measuresLine`). */
export function contextMeasures(context: string, parseTsp: (line: string) => number | undefined): KitchenMeasure[] {
  const line = context.split('\n').find(l => l.startsWith('MEASURES'));
  if (!line) return [];
  const out: KitchenMeasure[] = [];
  for (const m of line.matchAll(/\[(salt|yeast|oil|sugar|honey|flour|starter|water)\] ([^;]+?)(?=;|\.$|$)/g)) {
    const tsp = parseTsp(m[2]);
    if (tsp && tsp > 0) out.push({ key: m[1] as KitchenMeasure['key'], tsp, line: m[2].trim() });
  }
  return out;
}

/** Grams the way the recipe card writes them: two significant figures under 10 g, whole grams above. */
export function maestroGrams(g: number): string {
  if (!Number.isFinite(g)) return '0';
  if (g >= 10) return String(Math.round(g));
  if (g <= 0) return '0';
  const digits = Math.max(1, 1 - Math.floor(Math.log10(g)));
  return String(parseFloat(g.toFixed(Math.min(3, digits))));
}

/** Hours to a quarter, without a float tail: 16.25 → "16.25", 16 → "16". */
function maestroHours(h: number): string {
  return String(Math.round(h * 4) / 4);
}

type ScheduleTimes = Pick<ScheduleResult, 'totalColdHours' | 'totalRTHours'> & Partial<Pick<ScheduleResult,
  'bulkFermStart' | 'bakeStart' | 'coldRetardStart' | 'coldRetardEnd' | 'coldRetard1Start' | 'coldRetard1End' | 'coldRetard2Start' | 'coldRetard2End'>>;

/** "2 h 45 min", "16 h 30 min", "4 h": a span to the quarter hour. */
function span(ms: number): string {
  const q = Math.max(0, Math.round(ms / 900000)), h = Math.floor(q / 4), m = (q % 4) * 15;
  return h && m ? `${h} h ${m} min` : h ? `${h} h` : `${m} min`;
}

/** The dough's phases from the mix to the bake, in the order they happen, with their real lengths (round 23,
 *  item 6: "17h cold; 6h room-temp" was read back as "17 hours cold first, then 6 hours at room temperature",
 *  for a plan of 2 h 45 at room temperature, 16 h 30 in the fridge, then 4 h out before the bake). */
export function maestroPhases(schedule: ScheduleTimes | null | undefined): string | null {
  const start = schedule?.bulkFermStart ? +schedule.bulkFermStart : NaN, end = schedule?.bakeStart ? +schedule.bakeStart : NaN;
  if (!Number.isFinite(start) || !Number.isFinite(end) || !(end > start)) return null;
  const pairs: [Date | null | undefined, Date | null | undefined][] = [[schedule!.coldRetard1Start, schedule!.coldRetard1End], [schedule!.coldRetard2Start, schedule!.coldRetard2End]];
  if (!pairs.some(([a, b]) => a && b)) pairs.push([schedule!.coldRetardStart, schedule!.coldRetardEnd]);
  const spells = pairs.filter((p): p is [Date, Date] => !!p[0] && !!p[1] && +p[1] > +p[0]).map(([a, b]) => [Math.max(start, +a), Math.min(end, +b)] as const)
    .filter(([a, b]) => b > a).sort((x, y) => x[0] - y[0]);
  const parts: string[] = [];
  let at = start;
  for (const [a, b] of spells) {
    if (a > at) parts.push(`room temperature ${span(a - at)}`);
    parts.push(`fridge ${span(b - Math.max(a, at))}`);
    at = Math.max(at, b);
  }
  if (end > at) parts.push(spells.length ? `room temperature ${span(end - at)} before the bake` : `room temperature ${span(end - at)}`);
  return `from mixing to baking, in this order: ${parts.join(', then ')}`;
}

export interface MaestroContextInput {
  recipe: RecipeResult | null | undefined;
  schedule?: ScheduleTimes | null;
  styleKey?: string | null;
  numItems: number;
  hydration: number;
  kitchenTemp: number;
  prefermentType?: string | null;
  ovenType?: string | null;
  /** The baker's language, units and way of measuring, for the MEASURES line (round 31, item 1). */
  locale?: string;
  units?: UnitSystem;
  measure?: MeasureMode;
  /** The plan's starter steps (round 32, item 4: on the Mix step "When is my next feed?" was answered "the plan doesn't
   *  schedule a feed" while the plan had "Last feed before mixing Fri 7:45am"; only the feed step's own text carried it). */
  starterSteps?: ReadonlyArray<{ kind: string; time: Date | string | number; feedingRatio?: number }>;
  /** The moment of the question, for the steps' "(today)"/"(in 2 days)". */
  now?: Date;
}

/** The app's spoon values for this recipe: salt, the final dough's yeast (none beside a preferment, whose own yeast is
 *  another amount), oil, sugar; flour and starter in cups only in the no-scale mode. */
export function maestroMeasures({ recipe, prefermentType, locale = 'en', units = 'metric', measure = 'scale' }: Pick<MaestroContextInput, 'recipe' | 'prefermentType' | 'locale' | 'units' | 'measure'>): KitchenMeasure[] {
  if (!recipe) return [];
  const loc = locale.startsWith('fr') ? 'fr' : 'en';
  const y = recipe.yeast && !(prefermentType && prefermentType !== 'none') ? recipe.yeast : null;
  const spoon = y ? yeastSpoonMeasure(y.convertedGrams, y.yeastType ?? 'instant', loc) : '';
  const starter = recipe.sourdough ? recipe.sourdough.starterGramsMid : undefined;
  return kitchenMeasures({ salt: recipe.salt, oil: recipe.oil, sugar: recipe.sugar, flour: recipe.flour, starter, yeast: y && spoon ? { grams: y.convertedGrams, spoon } : null, units, measure, locale: loc });
}

export function buildMaestroContext(input: MaestroContextInput): string | undefined {
  const { recipe, schedule, styleKey, numItems, hydration, kitchenTemp, prefermentType, ovenType, locale, units, measure } = input;
  if (!recipe) return undefined;
  const totalFlour = Math.round(recipe.flour);
  const coldH = Math.round(schedule?.totalColdHours ?? 0);
  const rtH = Math.round(schedule?.totalRTHours ?? 0);

  const dough: string[] = [];
  dough.push(`style ${styleKey ?? 'unknown'}`);
  dough.push(`${numItems} × ${Math.round(pieceWeightG(recipe.totalDough ?? 0, numItems, recipe.wastePct))}g pieces`);
  dough.push(`total flour ${totalFlour}g`);
  dough.push(`hydration ${Math.round(hydration)}%`);
  if (recipe.salt != null && totalFlour > 0) dough.push(`salt ${Math.round(recipe.salt)}g (${(recipe.salt / totalFlour * 100).toFixed(1)}%)`);
  if (recipe.oil && recipe.oil > 0) dough.push(`oil ${Math.round(recipe.oil)}g`);
  if (recipe.sugar && recipe.sugar > 0) dough.push(`sugar ${Math.round(recipe.sugar)}g`);
  if (recipe.enrichment) for (const key of ['milk', 'eggs', 'butter'] as const) if (recipe.enrichment[key] > 0) dough.push(`${key} ${Math.round(recipe.enrichment[key])}g`);
  if (recipe.blendProfile?.displayName) dough.push(`flour: ${recipe.blendProfile.displayName}`);

  const sched: string[] = [];
  const phases = maestroPhases(schedule);
  if (phases) sched.push(phases);
  else {
    if (rtH > 0) sched.push(`${rtH}h at room temperature in all`);
    if (coldH > 0) sched.push(`${coldH}h in the fridge in all`);
  }
  sched.push(`kitchen ${Math.round(kitchenTemp)}°C`);
  if (recipe.waterTemp != null) sched.push(`target water temp ${Math.round(recipe.waterTemp)}°C (${waterFeelWords(recipe.waterTemp, false, kitchenTemp)})`);

  const leaven: string[] = [];
  if (recipe.sourdough) {
    leaven.push('leavened with a sourdough starter (levain), no commercial yeast');
  } else if (recipe.yeast && totalFlour > 0) {
    const g = recipe.yeast.convertedGrams;
    const pct = g / totalFlour * 100;
    const yp = pct >= 1 ? pct.toFixed(1) : pct > 0 ? pct.toFixed(Math.max(2, 1 - Math.floor(Math.log10(pct)))) : '0';
    leaven.push(`final-dough yeast ${maestroGrams(g)}g ${recipe.yeast.yeastType ?? 'IDY'} (${yp}% of total flour)`);
  }
  if (recipe.preferment && prefermentType && prefermentType !== 'none' && totalFlour > 0) {
    const p = recipe.preferment;
    const pf = Math.round((p.prefFlour / totalFlour) * 100);
    // Where the preferment ferments, as the plan says it: fridge, a cool spot (a biga kept out of the
    // fridge, 16–18 °C) or the room. Same hours as the recipe's own line.
    const where = p.cold ? 'in the fridge' : prefermentType === 'biga' ? 'in a cool spot (about 16–18°C)' : 'at room temp';
    const hours = p.fermentHoursMin === p.fermentHoursMax ? maestroHours(p.fermentHoursMin) : `${maestroHours(p.fermentHoursMin)}–${maestroHours(p.fermentHoursMax)}`;
    // Round 52 (A): with a blend, the flours in it by name (the strongest first), as the Recipe's stage lists them.
    const parts = recipe.flourParts && recipe.flourParts.length > 1 ? prefermentFlourByPart(recipe).map((g, i) => ({ g, name: recipe.flourParts![i].name })).filter(x => x.g > 0).sort((x, y) => y.g - x.g) : null;
    const flourWords = parts ? parts.map(x => `${Math.round(x.g)}g ${x.name}`).join(' + ') : `${Math.round(p.prefFlour)}g flour`;
    leaven.push(`${prefermentType}: ${pf}% of the flour (${flourWords} + ${Math.round(p.prefWater)}g water), ${maestroGrams(p.prefYeastGrams)}g yeast${p.finalYeastGrams ? ` (+ ${maestroGrams(p.finalYeastGrams)}g yeast in the final dough)` : ''}, ferments about ${hours}h ${where}`);
    // Round 55 (Montréal: Maestro said putting the bread flour in the poolish would break the 70/30 blend): each stage's
    // flours, and the rule that keeps the blend whichever flour the preferment takes.
    if (parts && recipe.flourParts) {
      const byPart = prefermentFlourByPart(recipe);
      const whole = recipe.flourParts.map(f => `${Math.round(f.grams)}g ${f.name} (${Math.round(f.pct)}%)`).join(' + ');
      const pref = recipe.flourParts.map((f, i) => ({ g: byPart[i] ?? 0, name: f.name })).filter(x => x.g > 0).sort((x, y) => y.g - x.g).map(x => `${Math.round(x.g)}g ${x.name}`).join(' + ');
      const fin = recipe.flourParts.map((f, i) => ({ g: f.grams - (byPart[i] ?? 0), name: f.name })).filter(x => x.g > 0).map(x => `${Math.round(x.g)}g ${x.name}`).join(' + ');
      leaven.push(`FLOUR BY STAGE: whole dough ${whole}; ${prefermentType} ${pref}; final dough ${fin}. Rule: the whole dough keeps the baker's chosen blend; the ${prefermentType} takes the strongest flour first and the final dough takes the rest of each flour, so the blend of the whole dough is the same whichever flour goes into the ${prefermentType}`);
    }
  }

  // How the plan puts the pizza in the oven: a tray in a home oven is the baking-paper way, no peel.
  const method = ovenType === 'home_oven_standard'
    ? '\nOVEN METHOD: the plan tops each pizza on baking paper and slides it onto the hot tray, paper and all; there is no peel or stone. Advise with that method.'
    : '';

  // Round 59: the contemporary Neapolitan's own handling, and the balls' time out of the fridge (ballTimeOut in utils.ts).
  const ballN = styleKey === 'contemporary' ? 3 : styleKey === 'neapolitan' ? 2 : 0;
  const styleLine = (styleKey === 'contemporary'
    ? '\nSTYLE: contemporary Neapolitan (canotto): a tall, airy, open rim from a wetter dough and a long cold rise; open the ball from the centre outwards and leave the rim untouched so its air stays; a slightly cooler, longer bake than the classic (about 430–450°C, 60–90 s in a pizza oven).'
    : '') + (ballN && schedule?.coldRetard2Start
    ? `\nBALLS OUT OF THE FRIDGE: the plan's last room-temperature spell above, set to the fermentation of ${ballN} h out of the fridge in a 24°C kitchen (longer in a cooler kitchen, shorter in a warmer one); the balls stretch once their core has warmed to about 13°C.`
    : '');

  const starterWords: Record<string, string> = { refresh: 'feed', intermediate_refresh: 'feed', pre_mix: 'last feed before mixing', fridge_in: 'starter into the fridge', fridge_out: 'starter out of the fridge' };
  const now = input.now ?? new Date();
  const steps = (input.starterSteps ?? []).filter(e => starterWords[e.kind] && Number.isFinite(+new Date(e.time)))
    .sort((a, b) => +new Date(a.time) - +new Date(b.time))
    .map(e => `${starterWords[e.kind]}${e.feedingRatio && e.kind !== 'fridge_in' && e.kind !== 'fridge_out' ? ` 1:${e.feedingRatio}:${e.feedingRatio}` : ''} ${maestroStepWhen(new Date(e.time), now)}${+new Date(e.time) < +now ? ' (done or past)' : ''}`);
  const starterLine = recipe.sourdough && steps.length ? `\nSTARTER STEPS (the plan's own, in order; the next feed is the first one not past): ${steps.join('; ')}.` : '';

  return `Computed recipe estimates and settings, not measurements or proof of correctness.
DOUGH: ${dough.join('; ')}.
SCHEDULE: ${sched.join('; ')}.
LEAVENING: ${leaven.join('; ')}.${starterLine}${method}${styleLine}${measuresLine(maestroMeasures({ recipe, prefermentType, locale, units, measure }))}
Actual dough condition and equipment may differ from these estimates.`;
}

// ── Round 60 (d, FB gap 1: "my bake went wrong, why?") ──────────────────────────────────────────────
type CatalogueRow = { brand: string; name: string; hydration?: [number, number] | null };
const FLOUR_ROWS: CatalogueRow[] = (((flourCatalogueModule as unknown as { default?: unknown }).default ?? flourCatalogueModule) as unknown as CatalogueRow[]);

/** The indicative water range a named catalogue flour carries ("Caputo Nuvola" → [62, 68]), else null. */
export function catalogueWaterRange(name: string | null | undefined): [number, number] | null {
  if (!name) return null;
  const plain = (s: string) => s.replace(/[’‘]/g, "'").trim().toLowerCase();
  const n = plain(name);
  const row = FLOUR_ROWS.find(f => plain(`${f.brand} ${f.name}`) === n);
  return row?.hydration && row.hydration.length === 2 ? row.hydration : null;
}

/** Facts Maestro needs to explain a result: the flour's own water range against the recipe's water, and a yeast amount
 *  the baker typed against the one calculated for the plan (applied, or not applied because no plan holds it). */
export function maestroBakerFacts(input: {
  flourName?: string | null; hydrationPct?: number | null;
  yeast?: { typedPct: number; calculatedPct: number | null; applied: boolean; name: string } | null;
}): string {
  const lines: string[] = [];
  const range = catalogueWaterRange(input.flourName);
  if (range && input.hydrationPct != null) lines.push(`FLOUR WATER: ${input.flourName} is listed at ${range[0]}–${range[1]}% water (indicative, not a mill measurement); this recipe uses ${Math.round(input.hydrationPct)}%.`);
  const y = input.yeast;
  if (y) lines.push(`YEAST THE BAKER TYPED: ${y.typedPct}% ${y.name}${y.calculatedPct != null ? `; calculated for this plan: ${Math.round(y.calculatedPct * 1000) / 1000}%` : ''}; ${y.applied ? 'the plan was re-timed for the typed amount' : 'no plan held the typed amount, so the recipe uses the calculated amount'}.`);
  return lines.join('\n');
}

/** One finished bake, for the question box on its rating sheet: what was made, how, and how the baker rated it. */
export function journalMaestroContext(entry: {
  styleKey?: string | null; numItems?: number; itemWeight?: number; kitchenTemp?: number | null; eatTime?: number | null; rating?: number | null; note?: string;
  session?: { prefermentType?: string; fridgeTemp?: number; ovenType?: string | null; mixerType?: string | null; yeastType?: string | null; startTime?: number | null; flourBlend?: unknown; yeastPctOverride?: number;
    computedRecipe?: { flour: number; water: number; salt: number; hydration: number; yeastGrams: number | null; coldH: number; rtH: number; timelineSteps?: Array<{ time: number; label: string }> } | null } | null;
}): string {
  const s = entry.session ?? {};
  const r = s.computedRecipe;
  const brand = (s.flourBlend as { brandProduct?: string } | null | undefined)?.brandProduct;
  const dough: string[] = [`style ${entry.styleKey ?? 'unknown'}`];
  if (entry.numItems && entry.itemWeight) dough.push(`${entry.numItems} × ${Math.round(entry.itemWeight)}g pieces`);
  if (r) {
    dough.push(`flour ${Math.round(r.flour)}g`, `water ${Math.round(r.water)}g (hydration ${Math.round(r.hydration)}%)`, `salt ${Math.round(r.salt)}g`);
    if (r.yeastGrams) dough.push(`yeast ${Math.round(r.yeastGrams * 100) / 100}g ${s.yeastType ?? 'instant'} (${(r.yeastGrams / Math.max(1, r.flour) * 100).toFixed(2)}% of flour)`);
  }
  if (brand) dough.push(`flour: ${brand}`);
  const plan: string[] = [];
  if (r) plan.push(`about ${Math.round(r.rtH)}h at room temperature and ${Math.round(r.coldH)}h in the fridge`);
  if (entry.kitchenTemp != null) plan.push(`kitchen ${Math.round(entry.kitchenTemp)}°C`);
  if (s.fridgeTemp != null) plan.push(`fridge ${s.fridgeTemp}°C`);
  if (s.prefermentType && s.prefermentType !== 'none') plan.push(`preferment ${s.prefermentType}`);
  if (s.ovenType) plan.push(`oven ${s.ovenType}`);
  if (s.mixerType) plan.push(`kneading ${s.mixerType}`);
  const steps = (r?.timelineSteps ?? []).slice(0, 12).map(st => `${st.label} ${new Date(st.time).toISOString().slice(0, 16).replace('T', ' ')}`);
  const facts = maestroBakerFacts({ flourName: brand, hydrationPct: r?.hydration ?? null });
  return `THIS BAKE IS FINISHED; the baker asks about the result. Planned settings, not measurements.
DOUGH: ${dough.join('; ')}.
PLAN: ${plan.join('; ')}.${steps.length ? `\nSTEPS (planned): ${steps.join('; ')}.` : ''}${facts ? `\n${facts}` : ''}
BAKER'S RATING: ${entry.rating != null ? `${entry.rating}/5` : 'not rated'}.${entry.note ? `\nBAKER'S NOTE: ${entry.note.slice(0, 600)}` : ''}
Answer what most likely went wrong given these facts, and the one change to try next time.`;
}
