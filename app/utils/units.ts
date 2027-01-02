export type UnitSystem = 'metric' | 'imperial';

// ── Temperature ──────────────────────────────────
export function cToF(c: number): number {
  return Math.round(c * 9 / 5 + 32);
}
export function fToC(f: number): number {
  return Math.round((f - 32) * 5 / 9);
}
// Display a stored °C value in the baker's system.
// Rounds: stored °C can be a solver float (the enthalpy DDT model returns
// e.g. 10.350770172523642) and a baker sets water by thermometer, not by
// twelve decimal places. cToF already rounds, so imperial never showed it.
/** "22°C"; in French « 22 °C » (a no-break space before the unit, round 20) when a locale is given. */
export function displayTemp(c: number, units: UnitSystem, locale?: string): string {
  const gap = locale?.startsWith('fr') ? '\u00a0' : '';
  return units === 'imperial' ? `${cToF(c)}${gap}°F` : `${Math.round(c)}${gap}°C`;
}
export function tempUnit(units: UnitSystem): string {
  return units === 'imperial' ? '°F' : '°C';
}
// Convert a typed display value back to °C for storage
export function inputTempToC(val: number, units: UnitSystem): number {
  return units === 'imperial' ? fToC(val) : val;
}
// Get display value from stored °C — same rounding rule as displayTemp,
// so a float can never reach a number input or a bare {value}{unit} render.
export function cToDisplay(c: number, units: UnitSystem): number {
  return units === 'imperial' ? cToF(c) : Math.round(c);
}
/** The gap French puts before a unit (round 21: « 22 °C », « 65 % »): a no-break space before °C/°F, a narrow
 * no-break space before %, as displayTemp and formatPercent write them; none in English. */
export const unitGap = (locale?: string, unit: '°' | '%' = '°'): string => locale?.startsWith('fr') ? (unit === '%' ? '\u202f' : '\u00a0') : '';
// Hardcoded single °C reference → display string
export function tempC(celsius: number, units: UnitSystem, locale?: string): string {
  const gap = unitGap(locale);
  return units === 'imperial' ? `${cToF(celsius)}${gap}°F` : `${celsius.toLocaleString(locale?.startsWith('fr') ? 'fr-FR' : 'en-US', {maximumFractionDigits:1})}${gap}°C`;
}
// Hardcoded °C range → display string
export function tempRange(low: number, high: number, units: UnitSystem, locale?: string): string {
  const gap = unitGap(locale);
  return units === 'imperial'
    ? `${cToF(low)}–${cToF(high)}${gap}°F`
    : `${low}–${high}${gap}°C`;
}
/** A percentage range in the locale's writing: "40–65%" / « 40–65 % ». */
export function percentRange(low: number, high: number, locale: string): string {
  const fr = locale.startsWith('fr'), n = (v: number) => v.toLocaleString(fr ? 'fr-FR' : 'en-US', {maximumFractionDigits:1});
  return `${n(low)}–${n(high)}${unitGap(locale, '%')}%`;
}

// ── Weight ───────────────────────────────────────
export function gToOz(g: number): number {
  return Math.round(g / 28.3495 * 10) / 10;
}
export function ozToG(oz: number): number {
  return Math.round(oz * 28.3495);
}
// Display a stored gram value in the baker's system
export function formatClock(date: Date, locale: string): string {
  if (!Number.isFinite(+date)) return '—';
  const h = date.getHours(), m = String(date.getMinutes()).padStart(2,'0');
  // Round 48 (4): "12:00am" reads as noon to many; 00:00 is "midnight" / « minuit ».
  if (h === 0 && m === '00') return locale.startsWith('fr') ? 'minuit' : 'midnight';
  return locale.startsWith('fr') ? `${h}h${m}` : `${h % 12 || 12}:${m}${h < 12 ? 'am' : 'pm'}`;
}

// Planned steps are shown on the plan's 15-minute grid. The engine keeps exact minutes; every
// screen that shows a planned time rounds the same way, so the Recipe, the curve and Preparation
// agree (14 Nov 2026 audit: 7:44 in one place, 7:45 in another).
export function roundToQuarter(date: Date): Date {
  if (!Number.isFinite(+date)) return date;
  return new Date(Math.round(+date / 900000) * 900000);
}
export function formatPlanClock(date: Date, locale: string): string {
  return formatClock(roundToQuarter(date), locale);
}

/** "7:30–9:00pm", "19h30–21h00". */
export function clockRange(from: Date, to: Date, locale: string): string {
  const a = formatClock(from, locale), b = formatClock(to, locale);
  const suffix = /(am|pm)$/.exec(a)?.[1];
  return `${suffix && b.endsWith(suffix) ? a.slice(0, -suffix.length) : a}–${b}`;
}

export function formatBakeDateTime(date: Date, locale: string): string {
  if (!Number.isFinite(+date)) return '—';
  return `${dayMonth(date, locale)} · ${formatClock(date,locale)}`;
}
/** "Sun 13 Dec" / « dim. 13 déc. »; for an American reader "Sun Dec 13" (round 48, 4). */
export function dayMonth(date: Date, locale: string): string {
  const fr = locale.startsWith('fr');
  const lang = fr ? 'fr-FR' : 'en-GB';
  const weekday = date.toLocaleDateString(lang, {weekday:'short'});
  const month = date.toLocaleDateString(lang, {month:'short'});
  return !fr && usReader() ? `${weekday} ${month} ${date.getDate()}` : `${weekday} ${date.getDate()} ${month}`;
}

export function formatLongDay(date: Date, locale: string): string {
  const fr=locale.startsWith('fr');
  const formatter=new Intl.DateTimeFormat(fr?'fr-FR':enDateTag(),{weekday:'long',day:'numeric',month:'long'});
  return formatter.formatToParts(date).map(part=>fr&&part.type==='day'&&part.value==='1'?'1er':part.value).join('');
}

export function formatPercent(value: number, locale: string): string {
  const fr = locale.startsWith('fr');
  return value.toLocaleString(fr ? 'fr-FR' : 'en-US', {maximumFractionDigits:1}) + (fr ? '\u202f%' : '%');
}

/** Kept for the guide text's salt test (an ounce of salt): see displaySaltWeight for what is shown. */
export const SALT_OZ_FROM_G = 28.3495;
/** Table salt per level teaspoon (King Arthur's conversion chart and Wild Yeast: 1 tsp table salt = 6 g). */
export const TABLE_SALT_G_PER_TSP = 6;
/** A teaspoon count on the ⅛ grid, with the measuring-spoon glyphs the yeast line uses: "1 ¼", "⅜", "2". */
export function eighthSpoons(tsp: number): string {
  const eighths = Math.max(1, Math.round(tsp * 8));
  const whole = Math.floor(eighths / 8), rest = eighths % 8;
  const glyph = ['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞'][rest];
  return whole ? (glyph ? `${whole} ${glyph}` : String(whole)) : glyph;
}
/** Salt as US bakers measure it (round 29 H1, owner after a best-practice check): in imperial, table-salt teaspoons first
 *  with grams beside them, as the yeast is ("1 ¼ tsp table salt · 7 g" / « 1 ¼ c. à café de sel fin · 7 g »), never
 *  ounces. King Arthur gives volume beside weight and does not recommend weighing salt on a home scale (±5 g); Wild
 *  Yeast: measure salt and yeast by volume unless the scale reads 0.1 g. Metric is unchanged. */
export function displaySaltWeight(g: number, units: UnitSystem, locale='en'): string {
  if (weightUnits(units) !== 'imperial' || !(g > 0)) return displayWeight(g, 'metric', locale);
  const fr = locale.startsWith('fr');
  const spoons = eighthSpoons(g / TABLE_SALT_G_PER_TSP);
  return fr ? `${spoons}\u00a0c. à café de sel fin · ${displayWeight(Math.round(g), 'metric', locale)}`
    : `${spoons} tsp table salt · ${displayWeight(Math.round(g), 'metric', locale)}`;
}
/** The ingredient names a baker starts with before choosing (round 28, H6: en-US read "International" names): the
 *  browser's region where the app has names for it, else International. */
export function defaultShoppingLocation(language?: string): string {
  const tag = (language ?? '').toLowerCase();
  if (/^en-us\b/.test(tag)) return 'us';
  if (/^en-gb\b/.test(tag)) return 'uk';
  if (/^en-au\b/.test(tag)) return 'australia';
  if (/^(en|zh|ms)-sg\b/.test(tag)) return 'singapore';
  if (/^fr-fr\b/.test(tag)) return 'france';
  // Round 56 (owner, Montréal): Canadian names for en-CA and fr-CA.
  if (/^(en|fr)-ca\b/.test(tag)) return 'canada';
  // Round 97: Vietnamese shelves for a browser in Vietnam (vi-VN, en-VN, fr-VN) or set to Vietnamese alone.
  if (/^[a-z]{2,3}-vn\b/.test(tag) || /^vi$/.test(tag)) return 'vietnam';
  // Thailand (owner, 24 Dec 2026): a browser in Thailand (th-TH, en-TH, fr-TH) or set to Thai alone.
  if (/^[a-z]{2,3}-th\b/.test(tag) || /^th$/.test(tag)) return 'thailand';
  return 'international';
}
// Round 107, then batch D (owner, 24 Dec 2026: "language based on phone setting, location for shopping based on phone
// location (Vietnam if in Vietnam)"): before a choice, the shopping country is where the device is, read from its time
// zone (no location permission is asked); the language decides only when the zone lies in no country the app can shop
// in, then International. Only zones that lie in one such country are listed.
const ZONE_PLACE: [RegExp, string][] = [
  [/^Asia\/Singapore$/, 'singapore'], [/^Europe\/Paris$/, 'france'], [/^Europe\/London$/, 'uk'], [/^Australia\//, 'australia'],
  [/^Asia\/(Ho_Chi_Minh|Saigon)$/, 'vietnam'],
  [/^Asia\/Bangkok$/, 'thailand'],
  [/^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Indiana\/.+|Kentucky\/.+|North_Dakota\/.+)$|^Pacific\/Honolulu$/, 'us'],
  [/^America\/(Toronto|Vancouver|Montreal|Edmonton|Winnipeg|Halifax|Regina|St_Johns|Moncton)$/, 'canada'],
];
const ZONE_PLACES_KNOWN = ['singapore', 'france', 'uk', 'us', 'australia', 'canada', 'vietnam', 'thailand'];
/** The shopping country a time zone names, if the app offers it. */
export function placeFromTimeZone(zone: string | undefined, known: readonly string[] = ZONE_PLACES_KNOWN): string | undefined {
  const place = zone ? ZONE_PLACE.find(([re]) => re.test(zone))?.[1] : undefined;
  return place && known.includes(place) ? place : undefined;
}
/** The device's time zone, read safely. */
export function deviceTimeZone(): string | undefined {
  if (typeof window === 'undefined') return undefined; // the browser's zone only: a server or a test has none to shop in
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return undefined; }
}
/** Before a choice: the time zone's country, else the language's, else International. A choice always wins (shoppingPlace). */
export function initialShoppingLocation(language = browserLanguage(), zone = deviceTimeZone(), known?: readonly string[]): string {
  return placeFromTimeZone(zone, known) ?? defaultShoppingLocation(language);
}
/** The ingredient names the baker reads: the place chosen in the menu, else the device's time zone's country, else the
 *  browser language's (batch D). */
export function shoppingPlace(): string {
  try { const place = typeof localStorage !== 'undefined' ? localStorage.getItem('bh_shopping_location') : null; if (place) return place; } catch {}
  return initialShoppingLocation();
}
/** True when the baker reads Canadian names (round 56: « farine tout usage », « farine à pain », Robin Hood, Five Roses). */
export function canadaReader(): boolean { return typeof window !== 'undefined' && shoppingPlace() === 'canada'; }
/** The browser's language, read safely. */
export function browserLanguage(): string | undefined {
  try { return typeof navigator !== 'undefined' ? navigator.languages?.[0] ?? navigator.language : undefined; } catch { return undefined; }
}
/** The units a baker starts with before choosing (round 27, H5): imperial for en-US, metric elsewhere. */
export function defaultUnits(language?: string): UnitSystem {
  return /^en-US\b/i.test(language ?? '') ? 'imperial' : 'metric';
}

// ── Round 63 (item 4): weights apart from temperatures ───────────────────────────────────────────────────────────
// The units setting (`UnitSystem`) is the reader's temperatures and lengths (°F and inches for imperial). An imperial
// reader who weighs in grams (Denver: "°F and grams") turns the weights alone to grams: `bh_weights` = 'g', read here
// so every weight written through this file follows without a second prop on every component.
let gramsView: boolean | null = null;
/** True when an imperial reader asked for weights in grams. */
export function gramsShown(): boolean {
  if (gramsView === null) {
    try { gramsView = typeof localStorage !== 'undefined' && localStorage.getItem('bh_weights') === 'g'; } catch { gramsView = false; }
  }
  return gramsView;
}
/** Sets the weights view for this page (the page calls it while rendering, so every child reads the same value). */
export function setGramsShown(on: boolean): void { gramsView = on; }
/** The system the WEIGHTS are written in: the setting's, or metric for an imperial reader who asked for grams. */
export function weightUnits(units: UnitSystem): UnitSystem { return units === 'imperial' && gramsShown() ? 'metric' : units; }
/** The units as one word for Maestro: 'imperial-g' is °F with grams. */
export function readerUnits(units: UnitSystem): 'metric' | 'imperial' | 'imperial-g' { return units === 'imperial' && gramsShown() ? 'imperial-g' : units; }

export function displayWeight(g: number, units: UnitSystem, locale='en'): string {
  const oz = weightUnits(units) === 'imperial' && (g <= 0 || g >= 10); // under 10 g an ounce reads too coarsely (0.3 oz salt) — 14 Nov 2026
  const value = oz ? gToOz(g) : g > 0 && g < 1 ? Math.max(0.1,g) : Math.max(0,g);
  const fr = locale.startsWith('fr');
  return value.toLocaleString(fr ? 'fr-FR' : 'en-US', {maximumFractionDigits:oz || g < 10 ? 1 : 0}) + (fr ? '\u202f' : ' ') + (oz ? 'oz' : 'g');
}

/** Round 67 (12): a weight split in two parts that add up as shown. The total is rounded once, in its own unit; the
 *  `part` is shown rounded in that unit and the other part is the total minus it ("21.9 oz" = "7.1 oz" + "14.8 oz", where
 *  each part rounded alone read 7.1 + 14.9). Returns [part, rest]. The grams behind them are unchanged. */
export function displayWeightSplit(totalG: number, partG: number, units: UnitSystem, locale = 'en'): [string, string] {
  const oz = weightUnits(units) === 'imperial' && (totalG <= 0 || totalG >= 10);
  const step = oz || totalG < 10 ? 10 : 1;
  const shown = (g: number) => Math.round((oz ? g / 28.3495 : g) * step);
  const total = shown(totalG), part = Math.min(total, Math.max(0, shown(partG)));
  const fr = locale.startsWith('fr');
  const fmt = (n: number) => (n / step).toLocaleString(fr ? 'fr-FR' : 'en-US', { maximumFractionDigits: step === 10 ? 1 : 0 }) + (fr ? '\u202f' : ' ') + (oz ? 'oz' : 'g');
  return [fmt(part), fmt(total - part)];
}

// ── Round 48 (4): the reader's own conventions ──────────────────────────────────────────────────────────────────
/** True for an American reader (the browser's language en-US): month before day ("Sun, Dec 13"), °F first. */
export function usReader(): boolean { return typeof window !== 'undefined' && /^en-US\b/i.test(browserLanguage() ?? ''); }
/** True for a British reader (en-GB): fan and gas marks beside an oven's °C. */
export function ukReader(): boolean { return typeof window !== 'undefined' && /^en-GB\b/i.test(browserLanguage() ?? ''); }
/** The English date locale for this reader: en-US for an American reader, else en-GB ("Sun 13 Dec"). */
export function enDateTag(): 'en-US' | 'en-GB' { return usReader() ? 'en-US' : 'en-GB'; }
/** Gas mark for an oven temperature in °C (UK cookery tables: 140 °C mark 1 … 240 °C mark 9). */
export function gasMark(c: number): number {
  const marks: [number, number][] = [[140, 1], [150, 2], [170, 3], [180, 4], [190, 5], [200, 6], [220, 7], [230, 8], [240, 9]];
  return marks.reduce((best, m) => Math.abs(m[0] - c) < Math.abs(best[0] - c) ? m : best)[1];
}
/** A single oven temperature written in a step ("230 °C"), for a British reader: "230 °C (210 °C fan, gas mark 8)";
 *  ranges, values under 140 °C and temperatures already followed by a bracket or "fan" are left as written. */
export function ukOvenText(text: string): string {
  return text.replace(/(^|[^\d–-])(\d{3})([\s\u00a0\u202f]?)°C(?![\s\u00a0]*(?:\(|fan|conventional|\/|–|static))/g, (whole, pre: string, a: string, gap: string) => {
    const c = Number(a);
    if (c < 140 || c > 260) return whole;
    return `${pre}${a}${gap}°C (${c - 20}${gap}°C fan, gas mark ${gasMark(c)})`;
  });
}
/** "250–275 °C / 480–525 °F" for an American reader: °F first, "480–525 °F / 250–275 °C". */
export function fahrenheitFirst(text: string): string {
  return text.replace(/(\d+(?:–\d+)?)([\s\u00a0\u202f]?)°C[\s\u00a0]?\/[\s\u00a0]?(\d+(?:–\d+)?)([\s\u00a0\u202f]?)°F/g, '$3$4°F / $1$2°C');
}

// ── Round 61 (item 17): an American reader's words and an imperial reader's measures in running text ───────────────
/** True when the baker reads US ingredient names (the menu's choice, else the browser's en-US). */
export function usNamesReader(): boolean { return typeof window !== 'undefined' && shoppingPlace() === 'us'; }
const US_SPELLING: [RegExp, string][] = [
  [/\bcourgettes\b/g, 'zucchini'], [/\bCourgettes\b/g, 'Zucchini'], [/\bcourgette\b/g, 'zucchini'], [/\bCourgette\b/g, 'Zucchini'],
  [/\baubergines\b/g, 'eggplants'], [/\bAubergines\b/g, 'Eggplants'], [/\baubergine\b/g, 'eggplant'], [/\bAubergine\b/g, 'Eggplant'],
  [/\bchillies\b/g, 'chiles'], [/\bChillies\b/g, 'Chiles'], [/\bchilli\b/g, 'chili'], [/\bChilli\b/g, 'Chili'],
  [/\bcentre\b/g, 'center'], [/\bCentre\b/g, 'Center'], [/\bcentres\b/g, 'centers'],
  // Round 107 (Megan, Columbus): the Fillings tab and the cards said "tinned", "coriander", "sweetcorn" after the list's
  // "canned", "cilantro", "corn".
  [/\btinned\b/g, 'canned'], [/\bTinned\b/g, 'Canned'], [/\bfresh coriander\b/g, 'fresh cilantro'], [/\bFresh coriander\b/g, 'Fresh cilantro'],
  // Round 150 (Ken, Denver).
  [/\bcling film\b/g, 'plastic wrap'], [/\bwholemeal\b/g, 'whole wheat'], [/\bWholemeal\b/g, 'Whole wheat'], [/\bRye \/ T130\b/g, 'Rye flour'], [/\bstatic \/ ([\d–]+\s?°F) fan\b/g, 'conventional / $1 convection'],
  [/\bsweetcorn\b/g, 'corn'], [/\bSweetcorn\b/g, 'Corn'], [/\bcornicione\b/g, 'rim'], [/\bpalette knife or spatula\b/g, 'spatula'], [/\bpalette knife\b/g, 'spatula'],
  // Round 113 (p5): the menu's stories and the sandwiches (the shopping list already says arugula).
  [/\brocket\b/g, 'arugula'], [/\bRocket\b/g, 'Arugula'],
  // Round 110 (4): the flour list's title, the oven's top heat and a pizzaiolo's word, for an American reader.
  [/\bCatalogue\b/g, 'Catalog'], [/\bcatalogue\b/g, 'catalog'], [/\btop element\b/g, 'broiler'], [/\bleoparding\b/g, 'char spots'], [/\bcolours\b/g, 'colors'], [/\bColour/g, 'Color'],
  [/\bBaking paper\b/g, 'Parchment paper'], [/\bbaking paper\b/g, 'parchment paper'], [/\bfavourite\b/g, 'favorite'], [/\bFavourite\b/g, 'Favorite'], [/\bflavour/g, 'flavor'], [/\bFlavour/g, 'Flavor'], [/\bcolour/g, 'color'],
];
/** English text in American spelling and names (Dana, Chicago: "courgette, aubergine", "chilli", "centre",
 *  "America's favourite"). French text and other readers' English are returned as is. */
export function usEnglish(text: string, locale = 'en', us = usNamesReader()): string {
  if (!us || locale.startsWith('fr') || !text) return text;
  let out = text;
  for (const [re, to] of US_SPELLING) out = out.replace(re, to);
  return out;
}
const EIGHTHS = ['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞'];
function inches(cm: number): string {
  const e = Math.max(1, Math.round(cm / 2.54 * 8));
  const whole = Math.floor(e / 8), frac = EIGHTHS[e % 8];
  return whole ? `${whole}${frac ? ` ${frac}` : ''}` : frac;
}
/** Running text for an imperial reader (round 61, item 17: the Bake step read "about 1 cm deep", "reaches 96–98°C"): a
 *  lone °C value or range becomes °F (a "°F / °C" pair is left as it is), centimetres become inches on the ⅛ grid. */
export function imperialRunningText(text: string): string {
  // Round 63 (item 4): an oven's setting (120 °C and above) reads on the 5 °F grid ("below 535°F", not 536), as the
  // guide's own oven temperatures do (leanBreadBake `ovenTempF`); core and water temperatures keep the degree.
  const f = (c: string) => { const v = Number(c) * 9 / 5 + 32; return String(Number(c) >= 120 ? Math.round(v / 5) * 5 : Math.round(v)); };
  // A difference, not a reading ("every opening loses 20–30°C", "+3°C from the mixer"): nine fifths, no 32.
  const d = (c: string) => String(Math.max(1, Math.round(Number(c) * 9 / 5)));
  return text
    .replace(/((?:\bloses?|\blose|\bperd(?:re)?|\bdrops?(?: by)?)\s|\+)(\d+)(?:–(\d+))?[\s\u00a0\u202f]?°C/g, (_m, pre: string, a: string, b?: string) => b ? `${pre}${d(a)}–${d(b)}°F` : `${pre}${d(a)}°F`)
    .replace(/(?<![\/\d][\s  ]?)(?<!\/)(\d+)(?:–(\d+))?[\s  ]?°C(?![\s ]?\/)/g, (_m, a: string, b?: string) => b ? `${f(a)}–${f(b)}°F` : `${f(a)}°F`)
    .replace(/(\d+(?:[.,]\d+)?)(?:–(\d+(?:[.,]\d+)?))?[\s  ]?cm\b/g, (_m, a: string, b?: string) => {
      const n = (v: string) => Number(v.replace(',', '.'));
      return b ? `${inches(n(a))}–${inches(n(b))} in` : `${inches(n(a))} in`;
    })
    // Round 146 (Maya: "Slice 5 mm"): on the same ⅛ inch grid.
    .replace(/(\d+)(?:–(\d+))?[\s\u00a0\u202f]?mm\b/g, (_m, a: string, b?: string) => { const [x, y] = [inches(Number(a) / 10), b ? inches(Number(b) / 10) : '']; return y && y !== x ? `${x}–${y} in` : `${x} in`; });
}

/** A note written in °C and centimetres, for the reader's units (round 63, item 4: Fine-tune's sugar note read "below
 *  280°C" and the fridge line "6 °C" to an imperial reader). Metric readers get the text as written. */
export function unitText(text: string, units: UnitSystem): string {
  return units === 'imperial' && text ? imperialRunningText(text) : text;
}

/** The units setting as stored on this device (`bh_units`, else the browser's default), for the few components that
 *  carry no `units` prop (round 63, item 4: the profile's fridge pills and the calculation panel read °C in imperial). */
export function storedUnits(): UnitSystem {
  try { const v = typeof localStorage !== 'undefined' ? localStorage.getItem('bh_units') : null; if (v === 'metric' || v === 'imperial') return v; } catch {}
  return typeof window !== 'undefined' ? defaultUnits(browserLanguage()) : 'metric';
}
