/** Shaping, preheat and bake cards for pizzas that bake in their pan:
 * Pan / Detroit (`pan`) and Roman teglia (`roman`). No round-ball steps.
 * Instructions only; nothing here feeds the schedule or fermentation engines.
 */
import { displayWeight, type UnitSystem } from './units';

export type GuideStep = { bold: string; note: string };
type Lang = 'en' | 'fr';
type Both<T> = Record<Lang, T>;

export function isPanPizzaStyle(styleKey: string): boolean {
  return styleKey === 'pan' || styleKey === 'roman';
}

/** Dough loading the style assumes, in grams per cm² of pan.
 * Detroit-type pans run about 0.6–0.7 g/cm²; a Roman teglia is a little thinner.
 * The styles carry no pan dimensions, so the size is an estimate ("about").
 */
const LOADING: Readonly<Record<string, { gPerCm2: number; ratio: number }>> = {
  pan: { gPerCm2: 0.68, ratio: 7 / 5 },    // 600 g → about 25 × 35 cm
  roman: { gPerCm2: 0.58, ratio: 4 / 3 },  // 700 g → about 30 × 40 cm
};

/** Approximate rectangular pan, in cm, for one piece of dough. */
export function panSizeCm(styleKey: string, pieceWeightG: number): [number, number] | null {
  const loading = LOADING[styleKey];
  if (!loading || !Number.isFinite(pieceWeightG) || pieceWeightG <= 0) return null;
  const area = pieceWeightG / loading.gPerCm2;
  const short = Math.sqrt(area / loading.ratio);
  return [Math.round(short), Math.round(short * loading.ratio)];
}

export function panSizeLabel(styleKey: string, pieceWeightG: number, units: UnitSystem): string | null {
  const size = panSizeCm(styleKey, pieceWeightG);
  if (!size) return null;
  return units === 'imperial'
    ? `${Math.round(size[0] / 2.54)} × ${Math.round(size[1] / 2.54)} in`
    : `${size[0]} × ${size[1]} cm`;
}

// ── Round 63 (item 5): dough from the tray's own size ────────────────────────────────────────────────────────────────
/** The style's reference tray (inside, cm) and its dough: the area rule's one figure per style. Roman tray 700 g in
 *  30 × 40 cm; pan / Detroit 600 g in 25 × 35 cm (the sizes `LOADING` rounds to). */
export const TRAY_REFERENCE: Readonly<Record<string, { grams: number; cm: readonly [number, number] }>> = {
  roman: { grams: 700, cm: [30, 40] },
  pan: { grams: 600, cm: [25, 35] },
};
export const TRAY_SIDE_CM = { min: 10, max: 100 } as const;
/** Dough for one tray of the given inside size, by area from the style's reference, at full precision
 *  (700 g for 30 × 40 cm → 25 × 30 cm = 437.5 g); the caller rounds per tray only where it shows the weight. */
export function trayDoughG(styleKey: string, cm: readonly [number, number]): number | null {
  const ref = TRAY_REFERENCE[styleKey];
  if (!ref || !(cm[0] > 0) || !(cm[1] > 0)) return null;
  return ref.grams * (cm[0] * cm[1]) / (ref.cm[0] * ref.cm[1]);
}
/** The tray size a piece of dough was sized from: the given size while the weight is still its own (to the gram),
 *  else the reference size at the reference weight, else null (the baker's own weight). */
export function traySizeInUse(styleKey: string, pieceWeightG: number, cm?: readonly [number, number] | null): readonly [number, number] | null {
  const ref = TRAY_REFERENCE[styleKey];
  if (!ref) return null;
  if (cm) { const g = trayDoughG(styleKey, cm); if (g !== null && Math.abs(g - pieceWeightG) < 0.51) return cm; }
  return Math.abs(pieceWeightG - ref.grams) < 0.51 ? ref.cm : null;
}
/** Dough per person for a tray or pan pizza served as the meal (owner, 15 Dec 2026): 200 g, the middle of the published
 *  range of about 130–250 g. Italian pizza-in-teglia guides put a 30 × 40 cm tray at about 600 g of dough (0.5 g/cm²)
 *  and a full tray as about 4 people (Alice Pizza via areasosta); GialloZafferano: two 30 × 40 trays for 6 people;
 *  a 40 × 30 pinsa tray feeds 2–3 (Nom Nom Malta); a Detroit 10 × 14 in pan (about 525 g of dough) serves 4 (America's
 *  Test Kitchen; Food Network: 4–6). The app's 700 g 30 × 40 reference is thus about 3–4 people. */
export const TRAY_DOUGH_PER_PERSON_G = 200;
/** "about 2 for 4 people": how many trays of this weight feed four. */
export function traysForFour(pieceWeightG: number): number {
  return Number.isFinite(pieceWeightG) && pieceWeightG > 0 ? Math.max(1, Math.round(4 * TRAY_DOUGH_PER_PERSON_G / pieceWeightG)) : 2;
}
/** Round 142 (Nok: 4 Neapolitan pizzas became 4 trays, 2.8 kg of dough): a count the baker gave, in the new style's pieces,
 *  when a round pizza (one each) becomes a tray or the reverse; the same count between two of a kind. */
export function countForStyle(count: number, from: string | null | undefined, to: string, trayWeightG: number): number {
  const a = isPanPizzaStyle(from ?? ''), b = isPanPizzaStyle(to);
  if (!from || a === b || !(trayWeightG > 0)) return count;
  const people = TRAY_DOUGH_PER_PERSON_G / trayWeightG;
  return Math.max(1, Math.round(b ? count * people : count / people));
}
/** "1 tray instead of 4 pizzas" / « 1 plaque au lieu de 4 pizzas », on the option that changes the style. */
export function countChangeWords(count: number, to: string, next: number, fr: boolean): string {
  const s = next > 1 ? 's' : '', piece = to === 'pan' ? (fr ? 'moule' : 'pan') : (fr ? 'plaque' : 'tray'), p = `${count} pizza${count > 1 ? 's' : ''}`;
  return fr ? `${next} ${piece}${s} au lieu de ${p}` : `${next} ${piece}${s} instead of ${p}`;
}
/** One side in the reader's unit: whole centimetres, or inches to the half ("12", "15.5"). */
export function traySide(cm: number, units: UnitSystem): number {
  return units === 'imperial' ? Math.round(cm / 2.54 * 2) / 2 : Math.round(cm * 10) / 10;
}
/** "25 × 30 cm" / "10 × 12 in" for a size the baker gave. */
export function traySizeText(cm: readonly [number, number], units: UnitSystem, locale = 'en'): string {
  const n = (v: number) => traySide(v, units).toLocaleString(locale.startsWith('fr') ? 'fr-FR' : 'en-US', { maximumFractionDigits: 1 });
  return `${n(cm[0])} × ${n(cm[1])}${locale.startsWith('fr') ? '\u00a0' : ' '}${units === 'imperial' ? 'in' : 'cm'}`;
}
/** The quantity step's words for a tray style (one place, so the unit test reads what the page shows). */
export function trayWords(styleKey: string, fr: boolean) {
  const detroit = styleKey === 'pan';
  return {
    count: fr ? (detroit ? 'Nombre de moules' : 'Nombre de plaques') : (detroit ? 'Number of pans' : 'Number of trays'),
    countShort: fr ? (detroit ? 'Moules' : 'Plaques') : (detroit ? 'Pans' : 'Trays'),
    people: (n: number) => fr ? `environ ${n} pour 4 personnes` : `about ${n} for 4 people`,
    peopleShort: (n: number) => fr ? `env. ${n} pour 4` : `about ${n} for 4`,
    size: (unit: string) => fr ? `${detroit ? 'Moule' : 'Plaque'}, intérieur (${unit})` : `${detroit ? 'Pan' : 'Tray'}, inside (${unit})`,
    short: fr ? 'Petit côté' : 'Short side', long: fr ? 'Grand côté' : 'Long side',
    perTray: (weight: string) => fr ? `${weight} de pâte par ${detroit ? 'moule' : 'plaque'}` : `${weight} of dough per ${detroit ? 'pan' : 'tray'}`,
    // Round 67 (11): short, so it never spills past the margin at 320 px beside "24.7 oz per tray".
    ownWeight: fr ? 'Ajuster' : 'Set weight',
    weightLabel: fr ? `Pâte par ${detroit ? 'moule' : 'plaque'}` : `Dough per ${detroit ? 'pan' : 'tray'}`,
    backToSize: fr ? 'Revenir aux dimensions' : 'Use the size instead',
    /** One line at 320 px: the size the baker gave, or (their own weight) the thickness. */
    bakeTime: (ownWeight: boolean) => ownWeight
      ? (fr ? 'Autre épaisseur : la cuisson peut changer.' : 'Another thickness can change the bake time.')
      : (fr ? 'Autre taille : la cuisson peut changer.' : 'Another size can change the bake time.'),
  };
}

/** Round 49 (3): the olive oil a tray or pan takes, in tablespoons, for one piece of dough. An estimate ("about"):
 *  King Arthur's Weeknight Detroit Pizza oils a 9 × 13 in pan with 1 tbsp; Ooni's Roman-style pizza brushes a
 *  9 × 13 in sheet pan with 2 tbsp; focaccia by its tray (round 48, `focacciaTray`: 1 tbsp to 20 × 30 cm, 2 to
 *  25 × 38 cm, 3 above). Styles whose steps oil no tray or pan: null. */
export function trayOilTbsp(styleKey: string, pieceWeightG: number): number | null {
  if (!Number.isFinite(pieceWeightG) || pieceWeightG <= 0) return null;
  if (styleKey === 'focaccia') return pieceWeightG <= 714 ? 1 : pieceWeightG <= 1428 ? 2 : 3;
  const size = panSizeCm(styleKey, pieceWeightG);
  if (!size) return null;
  const area = size[0] * size[1];
  // Detroit-type pans are oiled generously but small; a teglia is long and brushed all over.
  return styleKey === 'pan' ? (area <= 800 ? 1 : 2) : (area <= 800 ? 2 : 3);
}
/** "1 tbsp" / « 1 c. à soupe ». */
export const tbspText = (tbsp: number, fr: boolean) => fr ? `${tbsp} c. à soupe` : `${tbsp} tbsp`;

/** The shaping step's name, shared by the guide card and the calendar event. */
export function panShapingTitle(styleKey: string, count: number, lang: Lang): string {
  const detroit = styleKey === 'pan';
  return count > 1
    ? (lang === 'fr' ? (detroit ? 'Diviser et étaler en moule' : 'Diviser et étaler sur plaque') : 'Divide and press into the pans')
    : (lang === 'fr' ? (detroit ? 'Étaler la pâte dans le moule' : 'Étaler la pâte sur la plaque') : 'Press the dough into the pan');
}

export interface PanPizzaGuide {
  title: Both<string>;
  shaping: Both<GuideStep[]>;
  shapingWatchFor: Both<string[]>;
  shapingPitfalls: Both<string[]>;
  preheat: Both<GuideStep[]>;
  bake: Both<GuideStep[]>;
  bakeWatchFor: Both<string[]>;
  bakePitfalls: Both<string[]>;
}

const s = (bold: string, note = ''): GuideStep => ({ bold, note });
const both = <T,>(build: (lang: Lang) => T): Both<T> => ({ en: build('en'), fr: build('fr') });

/** Round 129 (Élise: "low rack, 12–15 min" in the guide, "8–10 min, upper-middle rack, paper off" on the pizza's card): the
 *  one pan bake, as the card says it. */
export function panBakeLines(ovenType: string | null | undefined, fr: boolean): string[] {
  const oven = ovenType === 'pizza_oven', stone = ovenType === 'home_oven_steel', range = oven ? [8, 12] : [12, 15];
  return fr ? [`Dans son moule, ${range[0]} à ${range[1]} min, ${oven ? 'loin de la flamme' : stone ? 'sur la pierre chaude, en bas du four' : 'grille basse'}`, 'Cuit quand les bords sont brun foncé et le dessous doré.']
    : [`In its pan, ${range[0]}–${range[1]} min, ${oven ? 'away from the flame' : stone ? 'on the hot stone, low in the oven' : 'on the lowest rack'}`, 'Ready when the edges are deep brown and the base is golden.'];
}
export function panPizzaGuide(input: {
  styleKey: string; pieceWeightG: number; count: number; ovenType?: string;
  units: UnitSystem; chilledAfterShaping?: boolean;
  /** Round 63 (item 5): the tray's inside size the dough was sized from (cm), named instead of the estimate. */
  trayCm?: readonly [number, number] | null;
  /** Round 47 (4): no scale: the dough is divided by eye, never "weighed". */
  noScale?: boolean;
}): PanPizzaGuide | null {
  const { styleKey, pieceWeightG, count, ovenType, units, chilledAfterShaping = false, noScale = false, trayCm } = input;
  if (!isPanPizzaStyle(styleKey)) return null;
  const detroit = styleKey === 'pan';
  const many = count > 1;
  const known = Number.isFinite(pieceWeightG) && pieceWeightG > 0;
  const weight = (lang: Lang) => displayWeight(Math.round(pieceWeightG), units, lang);
  // The caller passes a size only while the dough is still sized from it (`traySizeInUse` on the baker's own weight).
  const size = trayCm ? traySizeText(trayCm, units) : panSizeLabel(styleKey, pieceWeightG, units);
  const oilTbsp = trayOilTbsp(styleKey, pieceWeightG);
  // French names the two vessels differently: a deep "moule" for pan / Detroit,
  // a flat "plaque" for teglia. English says "pan" for both.
  const pan = (lang: Lang) => lang === 'fr' ? (detroit ? 'le moule' : 'la plaque') : 'the pan';
  const inPan = (lang: Lang) => lang === 'fr' ? (detroit ? 'dans le moule' : 'sur la plaque') : 'in the pan';
  const C = (lang: Lang, degrees: number) => lang === 'fr' ? `${degrees} °C` : `${degrees}°C`;
  const maxNote = (lang: Lang) => lang === 'fr' ? 'ou au maximum de votre four s’il est plus bas' : 'or your oven’s maximum if it is lower';

  const shaping = both(lang => [
    ...(many ? [lang === 'fr'
      ? s(`${noScale ? 'Divisez la pâte' : 'Pesez la pâte et divisez-la'} en ${count} pâtons de même poids${known ? ` (environ ${weight(lang)} chacun ; le reste reste dans le bol)` : ''}`, detroit ? 'un pâton par moule' : 'un pâton par plaque')
      : s(`${noScale ? 'Divide the dough' : 'Weigh the dough and divide it'} into ${count} equal pieces${known ? ` (about ${weight(lang)} each; the rest stays in the bowl)` : ''}`, 'one piece per pan')] : []),
    // Round 49 (3): the step says how much oil, as the shopping list buys it (`trayOilTbsp`).
    lang === 'fr'
      ? s(`Huilez généreusement ${pan(lang)}, jusque dans les coins${oilTbsp ? ` : environ ${tbspText(oilTbsp, true)} d’huile d’olive` : ''}`, size ? `cette recette prévoit ${detroit ? 'un moule' : 'une plaque'} d’environ ${size} pour ${weight(lang)} de pâte` : '')
      : s(`Oil ${pan(lang)} generously, corners included${oilTbsp ? `: about ${tbspText(oilTbsp, false)} olive oil` : ''}`, size ? `this recipe assumes a pan of about ${size} for ${weight(lang)} of dough` : ''),
    lang === 'fr'
      ? s(`Déposez la pâte ${inPan(lang)} et étalez-la vers les bords du bout des doigts huilés`, 'sans la forcer ni la déchirer')
      : s(`Place the dough ${inPan(lang)} and press it out towards the edges with oiled fingertips`, 'without forcing or tearing it'),
    lang === 'fr'
      ? s('Si la pâte se rétracte, couvrez, laissez-la reposer 10 min, puis étalez de nouveau jusqu’aux coins', 'le repos détend la pâte : elle s’étire ensuite sans résister')
      : s('If the dough springs back, cover it, rest 10 min, then press again until it reaches the corners', 'the rest relaxes the dough: it then stretches without resisting'),
    chilledAfterShaping
      // Round 26 (H6 rewrite table): the time shown, not "the planned cold-rest duration".
      ? (lang === 'fr' ? s(`Couvrez ${pan(lang)} et mettez au frigo jusqu’à l’heure indiquée`, '')
        : s(`Cover ${pan(lang)} and put in the fridge until the time shown`, ''))
      : (lang === 'fr' ? s(`Couvrez et laissez la pâte lever ${inPan(lang)} jusqu’à ce qu’elle soit bien gonflée`, 'suivez la durée d’apprêt prévue')
        : s(`Cover and let the dough rise ${inPan(lang)} until puffy`, 'follow the planned proof time')),
  ]);

  const homeOven = (lang: Lang) => lang === 'fr'
    ? s(`Préchauffez le four à environ ${C(lang, 250)}`, maxNote(lang))
    : s(`Heat the oven to about ${C(lang, 250)}`, maxNote(lang));
  const preheat = both(lang => ovenType === 'pizza_oven' ? (lang === 'fr' ? [
    s(`Chauffez le four, puis laissez-le redescendre vers 250–${C(lang, 300)} avec une flamme basse`, 'une pizza en moule demande un four plus doux qu’une pizza ronde : elle y reste plus de 10 min'),
    s('Contrôlez la température de la sole avant d’enfourner', 'un thermomètre infrarouge donne la mesure la plus fiable'),
  ] : [
    s(`Heat the oven, then let it settle to about 250–${C(lang, 300)} with a low flame`, 'a pan pizza needs a gentler oven than a round pizza: it stays in for more than 10 min'),
    s('Check the floor temperature before the pan goes in', 'an infrared thermometer is the reliable check'),
  ]) : ovenType === 'electric_pizza' ? (lang === 'fr' ? [
    s(`Réglez le four à environ ${C(lang, 250)}`, 'vérifiez d’abord que le moule entre dans le four, porte fermée'),
    s('Laissez le four atteindre sa température', '15 à 20 min pour la plupart des modèles'),
  ] : [
    s(`Set the oven to about ${C(lang, 250)}`, 'first check that the pan fits inside with the door closed'),
    s('Let the oven reach temperature', '15–20 min for most models'),
  ]) : ovenType === 'home_oven_steel' ? [
    lang === 'fr' ? s('Placez la pierre ou l’acier sur la grille la plus basse', 'le moule sera posé directement dessus : le dessous croustille mieux')
      : s('Place the stone or steel on the lowest rack', 'the pan will sit directly on it: the base crisps better'),
    homeOven(lang),
    lang === 'fr' ? s('Comptez 45 min de préchauffage', 'la pierre ou l’acier doit chauffer à cœur') : s('Allow 45 min of preheating', 'the stone or steel has to heat through'),
  ] : [
    lang === 'fr' ? s('Placez une grille en position basse', 'la chaleur du bas saisit le dessous de la pizza') : s('Set a rack in the lowest position', 'bottom heat is what crisps the base'),
    homeOven(lang),
    lang === 'fr' ? s('Laissez le four atteindre sa température', 'rien d’autre à préchauffer : la pâte cuit dans son moule') : s('Let the oven reach temperature', 'nothing else to preheat: the dough bakes in its own pan'),
  ]);

  const minutes = ovenType === 'pizza_oven' ? [8, 12] : [12, 15];
  const range = (lang: Lang) => lang === 'fr' ? `${minutes[0]} à ${minutes[1]} min` : `${minutes[0]}–${minutes[1]} min`;
  const where = (lang: Lang) => ovenType === 'pizza_oven'
    ? (lang === 'fr' ? `Enfournez ${pan(lang)}, loin de la flamme, et cuisez ${range(lang)} en le tournant à mi-cuisson` : `Slide ${pan(lang)} in, away from the flame, and bake ${range(lang)}, turning it halfway`)
    : ovenType === 'home_oven_steel'
    ? (lang === 'fr' ? `Posez ${pan(lang)} sur la pierre chaude, en bas du four, et cuisez ${range(lang)}` : `Set ${pan(lang)} on the hot stone, low in the oven, and bake ${range(lang)}`)
    : ovenType === 'electric_pizza'
    ? (lang === 'fr' ? `Enfournez ${pan(lang)} et cuisez ${range(lang)}` : `Slide ${pan(lang)} in and bake ${range(lang)}`)
    : (lang === 'fr' ? `Enfournez ${pan(lang)} sur la grille basse et cuisez ${range(lang)}` : `Place ${pan(lang)} on the lowest rack and bake ${range(lang)}`);
  const bake = both(lang => [
    detroit
      ? (lang === 'fr' ? s('Garnissez la pâte dans son moule, le fromage jusqu’aux bords', 'il caramélise contre les parois ; la sauce se pose en bandes dessus, ou après la cuisson')
        : s('Top the dough in its pan, with the cheese right to the edges', 'it caramelises against the sides; the sauce goes on in stripes, or after baking'))
      : (lang === 'fr' ? s('Garnissez légèrement la pâte sur sa plaque', 'les ingrédients fragiles s’ajoutent à la sortie du four')
        : s('Top the dough lightly in its pan', 'delicate toppings go on after baking')),
    s(where(lang) + (many ? (ovenType === 'home_oven_standard' || !ovenType
      ? (lang === 'fr' ? ` ; ${detroit ? 'les moules côte à côte s’ils tiennent sur la grille, sinon l’un après l’autre' : 'les plaques côte à côte si elles tiennent sur la grille, sinon l’une après l’autre'}` : '; the pans side by side if they fit on the rack, else one after the other')
      : (lang === 'fr' ? ` ; ${detroit ? 'un moule' : 'une plaque'} à la fois` : '; one pan at a time')) : ''), lang === 'fr' ? 'c’est cuit quand les bords sont brun foncé ; une pâte épaisse peut demander quelques minutes de plus'
      : 'ready when the edges are deep brown; a thick dough may need a few minutes more'),
    lang === 'fr' ? s('Soulevez un coin avec une spatule pour contrôler le dessous', 'il doit être doré et croustillant ; encore pâle, poursuivez 2 à 3 min')
      : s('Lift a corner with a spatula to check the base', 'it should be golden brown and crisp; if it is still pale, give it 2–3 min more'),
    lang === 'fr' ? s(`Laissez reposer 2 min, puis faites glisser la pizza hors ${detroit ? 'du moule' : 'de la plaque'}`, 'passez d’abord la spatule le long des bords ; découpez sur une planche ou une grille')
      : s('Rest 2 min, then slide the pizza out of the pan', 'run the spatula around the edges first; cut it on a board or a rack'),
  ]);

  return {
    title: both(lang => panShapingTitle(styleKey, count, lang)),
    shaping,
    // Round 84: what the pan steps already say (corners, resting a springy dough, oiling, edges, base, the 2 min rest) is
    // not repeated in the tips.
    shapingWatchFor: both(lang => lang === 'fr' ? [
      'Épaisseur régulière : les zones fines colorent en premier',
    ] : [
      'Even thickness across the pan: thin spots brown first',
    ]),
    shapingPitfalls: both(lang => lang === 'fr' ? [
    ] : [
    ]),
    preheat,
    bake,
    bakeWatchFor: both(lang => lang === 'fr' ? [
      'Fromage : fondu, avec des bulles dorées',
    ] : [
      'Cheese: melted, with golden bubbles',
    ]),
    bakePitfalls: both(lang => lang === 'fr' ? [
      'Un dessous pâle manque de chaleur par le bas : descendez la pizza d’un cran ou prolongez de quelques minutes',
      'Une garniture trop humide détrempe la mie : égouttez les ingrédients',
    ] : [
      'A pale base needs more bottom heat: move the pizza down a rack or bake a few minutes longer',
      'Wet toppings make the crumb soggy: drain them first',
    ]),
  };
}
