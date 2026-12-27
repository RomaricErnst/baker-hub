'use client';
import { ovenTopWord } from '../../utils/ovenWords';
import { BAKED_COUNTS_FROM_MS } from '../../utils/pizzaPicks';
import JourneyCompletion, { type CompletionActions } from '../JourneyCompletion';
import { toppingPhoto } from '../../utils/stepPhotos';
import { approvedPizzaImage } from '../../lib/approvedPizzaImage';
import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { PIZZAS, DESSERT_PIZZAS, getCustomPizzaList, toppingMultiplier, pizzaStory, type Pizza } from '../../lib/toppingDatabase';
import { usEnglish, formatClock } from '../../utils/units';
import { spoonTotalNote, countHolds, noteWithoutCount, toppingBuyName } from '../ToppingSelector';
import { readerText } from '../../utils/readerText';
import { pizzaQty } from '../../utils/shopAmount';
import { storedUnits, weightUnits } from '../../utils/units';
import type { StyleKey, IngredientCategory, Ingredient } from '../../lib/toppingTypes';
import { createClient } from '@/app/lib/supabase/client';
import { uploadPhoto, ALLOWED_MIME_TYPES } from '@/app/lib/photoUpload';
import type { User } from '@supabase/supabase-js';
import { useRef } from 'react';
import BottomActions from '../BottomActions';
import { BackLabel } from '../BackLabel';
import { NEXT_CTA, oneLineCta } from '../../lib/navButtons';
import PizzaPlaceholder from '../PizzaPlaceholder';
import { AskMaestro } from '../BakeGuide';
import SelectionCoverage from './SelectionCoverage';
import { partyPacing, pacingLine, pacingHours, longServiceTip, lastPizzaOut, lastOutLine } from '../../utils/partyPacing';
import { formatDuration } from '../../utils/duration';
import { bakedCountLabel, partialMenuLine, chooseRestLabel } from '../../utils/bakeCards';

// Word units need a space and a FR translation — raw join produced "5leaves".
const UNIT_LABELS: Record<string, { en: string; fr: string }> = {
  g: { en: ' g', fr: ' g' },
  ml: { en: ' ml', fr: ' ml' },
  leaves: { en: ' leaves', fr: ' feuilles' },
  pcs: { en: '', fr: '' },
  pinch: { en: ' pinch', fr: ' pincée' },
  sprigs: { en: ' sprigs', fr: ' brins' },
  tbsp: { en: ' tbsp', fr: ' c.à.s.' },
  slices: { en: ' slices', fr: ' tranches' },
  drizzle: { en: ' drizzle', fr: ' filet' },
};
function fmtQtyUnit(amount: number | string, unit: string, fr: boolean): string {
  const u = UNIT_LABELS[unit] ? UNIT_LABELS[unit][fr ? 'fr' : 'en'] : ' ' + unit;
  return `${amount}${u}`;
}

// ── AU FOUR / IN THE OVEN guidance ───────────────────────────────────────────
// Oven-aware bake guidance: session ovenType × the pizza's ovenTemp tag.
// Observations, never alarms. One or two short lines.
type OvenTempKey = 'high' | 'mid' | 'low';
type OvenGuideLines = { en: string[]; fr: string[] };
type OvenGuide = Record<OvenTempKey, OvenGuideLines>;

const PIZZA_OVEN_GUIDE: OvenGuide = {
  high: {
    en: ['≈ 60–90 s — quarter-turn every 20–30 s.', 'Leoparding comes fast: ready once the cornicione is puffed and spotted.'],
    fr: ["≈ 60–90 s — tourner d'un quart toutes les 20–30 s.", 'Le léopardage vient vite : prête dès que le cornicione est gonflé et tacheté.'],
  },
  mid: {
    en: ['Let the flame settle a little: ≈ 90–120 s, quarter-turn every 30 s.', 'Delicate toppings prefer this gentler heat.'],
    fr: ['Flamme un peu retombée : ≈ 90–120 s, un quart de tour toutes les 30 s.', 'Les garnitures délicates préfèrent cette chaleur plus douce.'],
  },
  low: {
    en: ['Oven mouth, gentle heat: ≈ 2–3 min, turning regularly.', 'A golden base is enough — sweet toppings colour quickly.'],
    fr: ['En bouche de four, chaleur douce : ≈ 2–3 min en tournant régulièrement.', 'Une base dorée suffit — les garnitures sucrées colorent vite.'],
  },
};

// Round 110 (3.3): the rack is the guide's (the stone or steel stays where the preheat put it: a card said "one rack
// lower" and "middle rack" against the guide's top rack), and the surface is named as the oven choice names it.
const STONE_GUIDE: OvenGuide = {
  high: {
    en: ['≈ 5–7 min on a well-preheated stone or steel — rotate halfway.', 'It gives its best after 45–60 min of preheating.'],
    fr: ['≈ 5–7 min sur pierre ou acier bien préchauffé — tourner à mi-cuisson.', 'Le meilleur vient après 45–60 min de préchauffage.'],
  },
  mid: {
    en: ['≈ 6–8 min on the stone or steel — rotate halfway.', 'A little longer than a plain pizza: the toppings need the time.'],
    fr: ['≈ 6–8 min sur pierre ou acier — tourner à mi-cuisson.', 'Un peu plus longtemps qu’une pizza nature : les garnitures en ont besoin.'],
  },
  low: {
    en: ['≈ 7–9 min on the stone or steel.', 'Colour is a better guide than the clock — sugar browns quickly.'],
    fr: ['≈ 7–9 min sur pierre ou acier.', 'La couleur guide mieux que le chrono — le sucre dore vite.'],
  },
};

// Round 61 (owner decision A, 14 Dec): Simple asks no oven, so the standard oven's words suit any home oven: a baking
// sheet works just fine, a stone or steel is a light invitation, never a correction.
const STANDARD_GUIDE: OvenGuide = {
  high: {
    en: ['≈ 8–10 min, upper-middle rack. If pale, paper out, finish briefly under the broiler, watching.', 'A well-preheated baking sheet works just fine; a stone or steel, if you have one, browns the base a little faster.'],
    fr: ['≈ 8–10 min, grille médiane-haute. Si elle reste pâle, papier retiré, finir brièvement sous le gril en surveillant.', "Une plaque bien préchauffée convient très bien ; une pierre ou un acier, si vous en avez un, dore le dessous un peu plus vite."],
  },
  mid: {
    en: ['≈ 9–11 min, upper-middle rack.', 'A short broil at the very end, paper out, brings back colour.'],
    fr: ['≈ 9–11 min, grille médiane-haute.', 'Un passage court sous le gril en fin, papier retiré, redonne de la couleur.'],
  },
  low: {
    en: ['≈ 10–12 min, middle rack.', 'The base is ready when it lifts in one piece without folding.'],
    fr: ['≈ 10–12 min, grille médiane.', "La base est prête quand elle se soulève d'un seul geste sans plier."],
  },
};

const ELECTRIC_GUIDE: OvenGuide = {
  high: {
    en: ['≈ 2–3 min — keep an eye on the underside.', 'The base element marks quickly: a quarter-turn halfway evens it out.'],
    fr: ['≈ 2–3 min — surveiller le dessous.', 'La sole marque vite : un quart de tour à mi-cuisson égalise la couleur.'],
  },
  mid: {
    en: ['One notch lower: ≈ 3–4 min.', 'Delicate toppings appreciate the slightly longer bake.'],
    fr: ['Thermostat un cran plus bas : ≈ 3–4 min.', 'Les garnitures délicates apprécient cette cuisson un peu plus longue.'],
  },
  low: {
    en: ['Reduced power: ≈ 4–5 min.', 'The underside colours before the top — a peek around 3 min tells you where it is.'],
    fr: ['Puissance réduite : ≈ 4–5 min.', "Le dessous colore avant le dessus — un coup d'œil vers 3 min situe la cuisson."],
  },
};

const STEAM_GUIDE: OvenGuide = {
  high: {
    en: ['Steam off for pizza: ≈ 6–8 min on a well-preheated stone or tray.', "Steam serves bread — pizza crust prefers dry heat."],
    fr: ['Sans vapeur pour la pizza : ≈ 6–8 min sur pierre ou plaque bien préchauffée.', 'La vapeur sert le pain — la croûte de pizza préfère la chaleur sèche.'],
  },
  mid: {
    en: ['Steam off: ≈ 7–9 min, upper-middle rack.', 'Delicate toppings settle in nicely at this pace.'],
    fr: ['Sans vapeur : ≈ 7–9 min, grille médiane-haute.', 'Les garnitures délicates apprécient ce rythme.'],
  },
  low: {
    en: ['Steam off, moderate heat: ≈ 8–10 min.', 'Colour is a better guide than the clock — sugar browns quickly.'],
    fr: ['Sans vapeur, chaleur modérée : ≈ 8–10 min.', 'La couleur guide mieux que le chrono — le sucre dore vite.'],
  },
};

const DUTCH_GUIDE: OvenGuide = {
  high: {
    en: ['≈ 8–10 min, top rack, oven at max.', 'The Dutch oven shines for bread — for pizza, a well-preheated tray takes over.'],
    fr: ['≈ 8–10 min, grille haute, four au maximum.', 'La cocotte brille pour le pain — pour la pizza, une plaque bien préchauffée prend le relais.'],
  },
  mid: {
    en: ['≈ 9–11 min, upper-middle rack on a preheated tray.', 'A short broil at the very end brings back colour if needed.'],
    fr: ['≈ 9–11 min, grille médiane-haute sur plaque préchauffée.', 'Un passage court sous le gril en toute fin redonne de la couleur si besoin.'],
  },
  low: {
    en: ['≈ 10–12 min, middle rack on a preheated tray.', 'The base is ready when it lifts in one piece without folding.'],
    fr: ['≈ 10–12 min, grille médiane sur plaque préchauffée.', "La base est prête quand elle se soulève d'un seul geste sans plier."],
  },
};

const FALLBACK_GUIDE: OvenGuide = {
  high: {
    en: ['Oven at max on a well-preheated surface: ≈ 5–8 min depending on power.', 'Rotate halfway for even colour.'],
    fr: ['Four au maximum sur support bien préchauffé : ≈ 5–8 min selon la puissance.', 'Tourner à mi-cuisson pour une couleur régulière.'],
  },
  mid: {
    en: ['Slightly gentler heat: ≈ 7–9 min.', 'Delicate toppings prefer this pace.'],
    fr: ['Chaleur un peu plus douce : ≈ 7–9 min.', 'Les garnitures délicates préfèrent ce rythme.'],
  },
  low: {
    en: ['Moderate heat: ≈ 8–10 min.', 'Colour is a better guide than the clock — sugar browns quickly.'],
    fr: ['Chaleur modérée : ≈ 8–10 min.', 'La couleur guide mieux que le chrono — le sucre dore vite.'],
  },
};

// All 9 oven types (4 pizza + 5 bread) — bread ovens map to their closest
// pizza behaviour so the section stays useful whatever the session carries.
const OVEN_GUIDANCE: Record<string, OvenGuide> = {
  pizza_oven: PIZZA_OVEN_GUIDE,
  wood_fired: PIZZA_OVEN_GUIDE,
  home_oven_steel: STONE_GUIDE,
  home_oven_stone_bread: STONE_GUIDE,
  home_oven_standard: STANDARD_GUIDE,
  standard_bread: STANDARD_GUIDE,
  electric_pizza: ELECTRIC_GUIDE,
  steam_oven: STEAM_GUIDE,
  dutch_oven: DUTCH_GUIDE,
};

function getOvenGuidance(ovenType: string | undefined, ovenTemp: OvenTempKey, l: 'en' | 'fr'): string[] {
  const guide = (ovenType && OVEN_GUIDANCE[ovenType]) || FALLBACK_GUIDE;
  const lines = (guide[ovenTemp] ?? guide.high)[l];
  return l === 'en' ? lines.map(line => ovenTopWord(line)) : lines;
}


interface BakeTabProps extends CompletionActions {
  selectedPizzas: Record<string, number>;
  plannedPizzaCount?: number;
  /** Round 63 (item 6): the bake time, for "last one out about…". */
  bakeTime?: Date;
  /** Round 70 (9): every pick marked baked before the bake time: the baker says the bake is finished. */
  onFinishBake?: () => void;
  /** Picks beyond the dough balls: "Remove 2 pizzas" (round 28, H2). */
  onTrimPicks?: () => void;
  locale: string;
  styleKey?: string;
  kitchenTemp?: number;
  prefermentType?: string;
  bakeEventId?: string | null;
  ovenType?: string;
  maestroContext?: string;
  onSave?: () => unknown | Promise<unknown>;
  onEnsureBakeEvent?: () => Promise<string | null>;
  onShare?: () => void;
  sessionSaved?: boolean;
  onBakedQtysChange?: (qtys: Record<string, number>) => void;
  initialDoneCounts?: Record<string, number>;
  /** Round 101 (7): the pizza path ends as the bread path does, with "Rate this bake →" on the bar's right, once every
   *  chosen pizza is marked baked or the bake time has passed. Opens the bake's rating sheet; records nothing. */
  onRate?: () => void;
  /** The standard bottom bar's way back (round 23, item 12: the cooking screen was the only one without it). */
  onBack?: () => void;
  backLabel?: string;
  /** Round 95 (C): the page's quiet links on the cards page, the bake's day under the title, and the way to the pizza
   *  selection for a partial menu. Absent: not shown. */
  onCookingGuide?: () => void;
  onPrepareFillings?: () => void;
  prepareLabel?: string;
  onChoosePizzas?: () => void;
  whenLabel?: string;
}

/** Round 95 (round 80's rule: pictures take spare height): the cards' photos share what the first view leaves, two rows
 *  of them, between these bounds. */
const CARD_GAP = 12;
const PHOTO_MIN = 96;
const PHOTO_MAX = 200;

const DESSERT_IDS: ReadonlySet<string> = new Set(DESSERT_PIZZAS.map(p => p.id));

function getAllPizzas(): Pizza[] {
  return [...PIZZAS, ...DESSERT_PIZZAS, ...getCustomPizzaList()];
}

const ORDER_MAP: Record<IngredientCategory, number> = {
  sauce: 1, base: 1,
  cheese: 2,
  meat: 3, seafood: 3,
  veg: 4,
  spice: 5,
  finish: 6,
};

// ── Bake-stage FAQ — the six questions bakers actually ask mid-service ───────
const BAKE_FAQ: Array<{ q: { en: string; fr: string }; a: { en: string; fr: string } }> = [
  {
    q: { en: 'The dough sticks to the peel', fr: 'La pâte colle à la pelle' },
    a: { en: 'Flour the peel generously (semolina slides best), build the pizza on it, and give it a small shake test before launching — if it slides, it launches. Speed matters more than force: wet toppings soak through in about a minute.', fr: "Farinez généreusement la pelle (la semoule glisse le mieux), montez la pizza dessus et faites un petit test de glisse avant d'enfourner — si elle glisse, elle part. La vitesse compte plus que la force : les garnitures humides traversent en une minute environ." },
  },
  {
    q: { en: 'The dough springs back when I stretch it', fr: "La pâte se rétracte quand je l'étire" },
    a: { en: "That's cold, tight gluten — not a fault. Let the ball sit 15–20 min at room temperature and it will relax. Stretching straight from the fridge is the usual cause.", fr: "C'est un gluten froid et tendu — pas un défaut. Laissez le pâton 15–20 min à température ambiante et il se détendra. L'étirage direct sortie du frigo est la cause habituelle." },
  },
  {
    q: { en: 'Cheese browns before the base is done', fr: 'Le fromage colore avant que la base soit cuite' },
    a: { en: 'The heat balance is tilted to the top. Move one rack lower, slice the mozzarella thicker, or add the cheese halfway through the bake. A hotter stone (longer preheat) also lets the base catch up.', fr: "L'équilibre de chaleur penche vers le haut. Descendez d'une grille, tranchez la mozzarella plus épais, ou ajoutez le fromage à mi-cuisson. Une pierre plus chaude (préchauffage plus long) aide aussi la base à suivre." },
  },
  {
    q: { en: 'The centre comes out soggy', fr: 'Le centre ressort détrempé' },
    a: { en: 'Usually a moisture story: a thinner sauce layer, well-drained mozzarella, and wet toppings added after the bake all help. So does launching onto a fully preheated surface.', fr: "Souvent une histoire d'humidité : une couche de sauce plus fine, une mozzarella bien égouttée et les garnitures humides ajoutées après cuisson aident. Enfourner sur une surface bien préchauffée aussi." },
  },
  {
    q: { en: 'The crust stays pale', fr: 'La croûte reste pâle' },
    a: { en: 'More preheat, higher rack, or a 60-second broiler finish. Pale can also mean the dough used up its sugars — a slightly shorter fermentation next time gives more browning.', fr: "Plus de préchauffage, une grille plus haute, ou 60 s sous le gril en fin de cuisson. Une pâte pâle peut aussi avoir épuisé ses sucres — une fermentation un peu plus courte la prochaine fois redonnera de la couleur." },
  },
  {
    q: { en: 'Giant bubbles puff up in the oven', fr: 'De grosses bulles gonflent au four' },
    a: { en: "A sign of lively dough. Pop them with a knife tip mid-bake if they bother you, or press the centre a touch flatter before topping. Many pizzaioli leave them — they char beautifully.", fr: "Signe d'une pâte vivante. Percez-les d'une pointe de couteau en cours de cuisson si elles vous gênent, ou aplatissez un peu plus le centre avant de garnir. Beaucoup de pizzaïolos les laissent — elles grillent magnifiquement." },
  },
];

export default function BakeTab({ onBack, backLabel, onCookingGuide, onPrepareFillings, prepareLabel, onChoosePizzas, whenLabel, maestroContext, selectedPizzas, plannedPizzaCount, bakeTime, onTrimPicks, locale, styleKey, kitchenTemp, prefermentType, bakeEventId, ovenType, onEnsureBakeEvent, onSave, onShare, sessionSaved, onRepeat, resultNotes, onResultNotesChange, saveKind, onBakedQtysChange, initialDoneCounts, onFinishBake, onRate }: BakeTabProps) {
  const t = useTranslations('bake');
  const l = locale as 'en' | 'fr';
  const [sheetPizzaId, setSheetPizzaId] = useState<string | null>(null);
  const sheetScrollRef = useRef<HTMLDivElement>(null);
  // The handle was decorative — a grab bar that accepted no grab, which is a
  // sheet promising a gesture it does not honour. Same mechanic as the setup
  // summary sheet: the drag lives on the handle only, so the scrolling body
  // below it is never fighting the finger.
  const [sheetDragY, setSheetDragY] = useState(0);
  const [sheetDragging, setSheetDragging] = useState(false);
  const sheetDragFrom = useRef<number | null>(null);
  const closeSheet = () => { setSheetPizzaId(null); setSheetDragY(0); };
  const [photos, setPhotos] = useState<Record<string, string>>({});
  // Seeded from the parent, not from {}. BakeTab is mounted conditionally, so
  // tapping Shopping unmounts it and every baked pizza was lost on the way
  // back. The count already travels up through onBakedQtysChange; it just had
  // no way home. Same shape as ToppingSelector's controlledQtys.
  const [doneCounts, setDoneCounts] = useState<Record<string, number>>(
    () => initialDoneCounts ?? {}
  );

  useEffect(() => {
    if (Object.values(doneCounts).every(v => v === 0)) return;
    const save = async () => {
      let id = bakeEventId;
      if (!id && onEnsureBakeEvent) id = await onEnsureBakeEvent();
      if (!id) return;
      const { saveBakedQtys } = await import('@/app/lib/supabase/saveBakeEvent');
      await saveBakedQtys(id, doneCounts);
    };
    save();
  }, [doneCounts, bakeEventId, onEnsureBakeEvent]);

  // Round 101 (1): the counts travel up when the baker changes them, never on mount: a tab mounted before the bake was
  // restored reported its empty start and the next save erased the stored counts.
  const countsReported = useRef(doneCounts);
  useEffect(() => {
    if (countsReported.current === doneCounts) return;
    countsReported.current = doneCounts;
    onBakedQtysChange?.(doneCounts);
  }, [doneCounts, onBakedQtysChange]);

  const [user, setUser] = useState<User | null>(null);
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [photoWarn, setPhotoWarn] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
  }, []);

  const allPizzas = getAllPizzas();

  const selectedEntries = Object.entries(selectedPizzas)
    .filter(([, qty]) => qty > 0)
    .map(([id, qty]) => {
      const pizza = allPizzas.find(p => p.id === id);
      return pizza ? { pizza, qty } : null;
    })
    .filter((e): e is { pizza: Pizza; qty: number } => e !== null);

  const totalOrdered = selectedEntries.reduce((acc, e) => acc + e.qty, 0);
  const totalDone = selectedEntries.reduce((sum, {pizza, qty}) => sum + Math.min(qty, Math.max(0, doneCounts[pizza.id] ?? 0)), 0);
  const extraDone = selectedEntries.reduce((sum, {pizza, qty}) => sum + Math.max(0, (doneCounts[pizza.id] ?? 0) - qty), 0);
  const allSelectedDone = selectedEntries.length > 0 && selectedEntries.every(({pizza, qty}) => (doneCounts[pizza.id] ?? 0) >= qty);
  // Round 70 (9): a count made more than an hour before the bake time is a preview, not the bake (BAKED_COUNTS_FROM_MS).
  const bakedEarly = !!bakeTime && Number.isFinite(+bakeTime) && Date.now() < +bakeTime - BAKED_COUNTS_FROM_MS;
  // Round 101 (7): the bake's last thing to do, as on the bread path.
  const bakeTimePassed = !!bakeTime && Number.isFinite(+bakeTime) && Date.now() >= +bakeTime;
  const [, setRateTick] = useState(0);
  useEffect(() => {
    if (!onRate || !bakeTime || !Number.isFinite(+bakeTime)) return;
    const wait = +bakeTime - Date.now();
    if (wait <= 0 || wait > 12 * 3600000) return;
    const timer = window.setTimeout(() => setRateTick(n => n + 1), wait + 500);
    return () => window.clearTimeout(timer);
  }, [bakeTime, onRate]);
  // Round 110 (3.2): with pizzas chosen, the rating is offered once the last one is marked baked ("Rate this bake →" was
  // the screen's one brown button from the bake time on, with 0 of 10 baked); a baker who marks none still gets it once
  // the bake is over by the journal's own rule (two hours past the bake time).
  const bakeOver = bakeTimePassed && (selectedEntries.length === 0 || Date.now() >= +bakeTime! + 2 * 3600000);
  const rateOffered = !!onRate && !!onBack && (bakeOver || (allSelectedDone && !bakedEarly));
  const servedDone = allSelectedDone && !bakedEarly;
  // The dough balls bound the service (round 28, H2: 12 picks for 10 balls read "12 pizzas, about 3h").
  const pacing = partyPacing(selectedEntries, ovenType, DESSERT_IDS, plannedPizzaCount);
  // Round 61 (item 11): the tiles follow the bake order; the next pizza is the first in that order not all baked.
  const bakeOrderIds = pacing ? pacing.order.map(entry => entry.pizza.id) : [];
  const orderedEntries = pacing ? [...selectedEntries].sort((a, b) => bakeOrderIds.indexOf(a.pizza.id) - bakeOrderIds.indexOf(b.pizza.id)) : selectedEntries;
  const nextToBake = pacing ? (() => { const e = orderedEntries.find(({ pizza, qty }) => (doneCounts[pizza.id] ?? 0) < qty); return e ? { pizza: e.pizza, qty: e.qty, n: (doneCounts[e.pizza.id] ?? 0) + 1 } : null; })() : null;

  // Round 95: the photos take the first view's spare height (two rows), measured on a phone like home's strips
  // (round 80): the viewport less the grid's top, the bottom bar and the name rows. Wider screens keep 160 px.
  const gridRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const [photoH, setPhotoH] = useState<number | null>(null);
  const cardCount = selectedEntries.length;
  useEffect(() => {
    const fit = () => {
      const grid = gridRef.current;
      if (!grid || window.innerWidth > 767) { setPhotoH(null); return; }
      if (!grid.offsetParent) return; // in a hidden panel: measured when it shows (the observer below)
      const viewH = window.visualViewport?.height ?? window.innerHeight;
      const top = grid.getBoundingClientRect().top + window.scrollY + 12; // the grid's own top padding
      // The fixed bottom bar on screen, as BottomActions measures it (its variable can lag this first measurement).
      const bar = Math.max(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bh-bottom-bar')) || 0,
        ...Array.from(document.querySelectorAll<HTMLElement>('.bh-step-actions')).filter(el => getComputedStyle(el).position === 'fixed').map(el => Math.ceil(el.getBoundingClientRect().height)));
      const rows = Math.min(2, Math.ceil(cardCount / 2));
      const names = Array.from(grid.querySelectorAll<HTMLElement>('[data-card-name]')).slice(0, rows * 2);
      const rowName = (r: number) => Math.max(44, ...names.slice(r * 2, r * 2 + 2).map(n => n.offsetHeight));
      const nameH = Array.from({ length: rows }, (_, r) => rowName(r)).reduce((a, b) => a + b, 0);
      const free = viewH - top - bar - 12 - nameH - (rows - 1) * CARD_GAP - rows * 2;
      // When the first view cannot hold the rows at a readable size (a long party with its bake order above, a small
      // phone), the page scrolls anyway: the photos keep a size from the card's width instead of shrinking to a strip.
      const cardW = (grid.clientWidth - CARD_GAP) / 2;
      const h = free / rows >= cardW * 0.6 ? free / rows : cardW * 0.8;
      setPhotoH(Math.round(Math.max(PHOTO_MIN, Math.min(PHOTO_MAX, h))));
    };
    fit();
    let width = window.innerWidth;
    const onResize = () => { if (window.innerWidth !== width) { width = window.innerWidth; fit(); } };
    window.addEventListener('resize', onResize);
    const t1 = window.setTimeout(fit, 250);
    document.fonts?.ready.then(fit).catch(() => {});
    // The panel showing, or what sits above the grid changing size. Only the block above the grid is observed, and the
    // fit runs on the next frame: the photos it sizes never resize what is observed (observing the body, they did, and
    // WebKit reported "ResizeObserver loop completed with undelivered notifications").
    let frame = 0;
    const later = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(fit); };
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(later) : null;
    if (observer && headRef.current) observer.observe(headRef.current);
    return () => { window.removeEventListener('resize', onResize); window.clearTimeout(t1); cancelAnimationFrame(frame); observer?.disconnect(); };
  }, [cardCount, totalDone > 0, !!pacing]); // eslint-disable-line react-hooks/exhaustive-deps

  function changeDoneCount(pizzaId: string, delta: number) {
    setDoneCounts(prev => {
      const current = prev[pizzaId] ?? 0;
      const next = Math.max(0, current + delta);
      return { ...prev, [pizzaId]: next };
    });
  }

  async function handlePhotoCapture(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !sheetPizzaId) return;

    if (!ALLOWED_MIME_TYPES.includes(file.type)) return;


    if (!user) {
      const url = URL.createObjectURL(file);
      setPhotos(prev => ({ ...prev, [sheetPizzaId]: url }));
      return;
    }

    setUploadingSlot(sheetPizzaId);
    try {
      const slotIndex = selectedEntries.findIndex(e => e.pizza.id === sheetPizzaId);
      const evId = bakeEventId ?? (onEnsureBakeEvent ? await onEnsureBakeEvent() : null);
      const result = await uploadPhoto(file, user.id, evId, slotIndex >= 0 ? slotIndex : null);
      setPhotos(prev => ({ ...prev, [sheetPizzaId]: result.url }));
      if (result.warned) setPhotoWarn(true);
    } catch (err) {
      console.error('Photo upload failed:', err);
      const url = URL.createObjectURL(file);
      setPhotos(prev => ({ ...prev, [sheetPizzaId]: url }));
    } finally {
      setUploadingSlot(null);
    }
  }

  function getEffectiveBakeOrder(ing: Ingredient): 'before' | 'after' {
    if (styleKey) return ing.bakeOrderByStyle?.[styleKey as StyleKey] ?? ing.bakeOrder;
    return ing.bakeOrder;
  }

  const getImageSrc = (pizzaId: string) => approvedPizzaImage(pizzaId, styleKey);
  // Round 61 (item 3): one pizza's amounts at the style's size, as Shopping bought them (a New York pie is ×1.35 of the
  // 30 cm amounts: 135 g of mozzarella, not 100 g); a spoon or slice note follows the grams.
  // Round 107 (Camille: "Sauce marinara cuite" at the oven, on no list): with tinned tomatoes also picked, the list buys
  // and Fillings prepares one tomato line (rounds 6, 28); the card names the cooked sauce by that line.
  const oneTomato = selectedEntries.flatMap(e => e.pizza.ingredients).find(i => i.id === 'san_marzano');
  const cardName = (ing: Ingredient) => toppingBuyName(oneTomato && ing.id === 'marinara_sauce' ? oneTomato : ing, l);
  const sheetQty = (ing: Ingredient) => {
    const q = ing.qtyPerPizza!;
    const m = toppingMultiplier(ing, styleKey);
    const said = l === 'fr' ? q.noteFR : readerText(q.noteEN, l);
    // Round 113 (p5): a spoon count the weights do not support leaves the card; its advice stays.
    const holds = countHolds(said, q.amount), raw = holds ? said : noteWithoutCount(said);
    if (!holds) return { amount: l === 'en' && (q.unit === 'g' || q.unit === 'ml') && weightUnits(storedUnits()) === 'imperial' ? pizzaQty(q.amount * m, q.unit, l) : fmtQtyUnit(m === 1 ? q.amount : Math.round(q.amount * m), q.unit, l === 'fr'), note: raw };
    // Round 107: an imperial reader's card in ounces and spoons, as the shopping list ("108 g per pizza" in Columbus).
    const imperial = l === 'en' && (q.unit === 'g' || q.unit === 'ml') && weightUnits(storedUnits()) === 'imperial';
    if (imperial) return { amount: pizzaQty(q.amount * m, q.unit, l), note: m === 1 ? raw : readerText(spoonTotalNote(q.noteEN, q.amount, q.amount * m, q.unit, false) ?? q.noteEN, l) };
    if (m === 1) return { amount: fmtQtyUnit(q.amount, q.unit, l === 'fr'), note: raw };
    const scaled = q.amount * m;
    const amount = q.unit === 'g' || q.unit === 'ml' ? fmtQtyUnit(Math.round(scaled), q.unit, l === 'fr') : fmtQtyUnit(Math.round(scaled * 2) / 2, q.unit, l === 'fr');
    return { amount, note: spoonTotalNote(raw, q.amount, scaled, q.unit, l === 'fr') ?? raw };
  };

  function handleImageError(e: React.SyntheticEvent<HTMLImageElement>, _pizzaId: string) {
    e.currentTarget.style.display = 'none';
  }

  function getBeforeLabel(): string {
    if (styleKey === 'roman') return t('section.before_roman');
    if (styleKey === 'pan') return t('section.before_pan');
    return t('section.before');
  }

  function getAfterLabel(): string {
    if (styleKey === 'pan') return t('section.after_pan');
    return t('section.after');
  }

  const sheetEntry = sheetPizzaId ? selectedEntries.find(e => e.pizza.id === sheetPizzaId) : null;

  // ── GRID VIEW (always rendered) ──────────────────────────────────────────────
  return (
    <div>
      <style>{`
        @keyframes bh-spin { to { transform: rotate(360deg); } }
        @keyframes slideUpSheet { from { transform: translateY(100%); } to { transform: translateY(0); } }
        @keyframes bhPopIn { 0% { transform: scale(0.4); opacity: 0; } 60% { transform: scale(1.25); } 100% { transform: scale(1); opacity: 1; } }
        @keyframes bhChipIn { from { transform: translateY(6px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
      `}</style>

      {/* Round 95 (C, review page 6): "My pizzas", the baked count on the title's line, the bake's day, the two quiet
          links on one row, one hint, then the photo cards. A tap opens the pizza's own card (it never marks anything
          baked and sets no order); the pizzas' long descriptions are on those cards. */}
      <div ref={headRef} data-cards-head style={{ padding: '4px 0 0' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <h1 className="bh-page-title" style={{ margin: 0 }}>{l === 'fr' ? 'Mes pizzas' : 'My pizzas'}</h1>
          {totalOrdered > 0 && <span data-baked-count style={{ fontFamily: 'var(--font-ui)', fontSize: 15, fontWeight: 700, color: 'var(--sage-text)', whiteSpace: 'nowrap' }}>{bakedCountLabel(totalDone, totalOrdered, l === 'fr')}</span>}
        </div>
        {whenLabel && <p data-cards-when style={{ margin: '2px 0 0', fontSize: 14, color: 'var(--ash)' }}>{whenLabel}</p>}
        {(onCookingGuide || onPrepareFillings) && <div data-cards-links style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', margin: '6px 0 0', borderBottom: '1px solid var(--border)' }}>
          {onCookingGuide ? <button type="button" className="bh-back-action" data-cooking-guide onClick={onCookingGuide} style={{ minHeight: 44, paddingLeft: 0, paddingRight: 0, whiteSpace: 'nowrap' }}><span aria-hidden="true">‹ </span>{l === 'fr' ? 'Guide de cuisson' : 'Cooking guide'}</button> : <span />}
          {onPrepareFillings && prepareLabel && <button type="button" className="bh-back-action" data-cards-prepare onClick={onPrepareFillings} style={{ minHeight: 44, paddingLeft: 0, paddingRight: 0, whiteSpace: 'nowrap', marginLeft: 'auto' }}>{prepareLabel}<span aria-hidden="true"> ›</span></button>}
        </div>}
        {plannedPizzaCount != null && totalOrdered > plannedPizzaCount && <SelectionCoverage selected={totalOrdered} planned={plannedPizzaCount} locale={l} onRemoveExtra={onTrimPicks} />}
        {/* A partial menu: what is chosen of the dough balls, and the way to choose the rest (round 95). */}
        {plannedPizzaCount != null && totalOrdered > 0 && totalOrdered < plannedPizzaCount && <p data-cards-partial style={{ fontFamily: 'var(--font-ui)', fontSize: 14, lineHeight: 1.5, color: 'var(--ash)', margin: '12px 0 0' }}>
          {partialMenuLine(totalOrdered, plannedPizzaCount, l === 'fr')}
          {onChoosePizzas && <>{' · '}<button type="button" data-choose-pizzas onClick={onChoosePizzas} style={{ font: 'inherit', color: 'var(--terra)', background: 'none', border: 0, padding: '12px 0', margin: '-12px 0', minHeight: 44, textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer' }}>{chooseRestLabel(plannedPizzaCount - totalOrdered, l === 'fr')}</button></>}
        </p>}
        {/* Party quantities (round 27): the order to bake them in and the pace, in one block. */}
        {pacing && !servedDone && <section data-party-pacing aria-label={l === 'fr' ? 'Ordre de cuisson' : 'Bake order'} style={{ margin: '12px 0 0', padding: '12px 14px', border: '1px solid var(--border)', borderRadius: 12, background: 'var(--warm)' }}>
          <p style={{ margin: '0 0 6px', fontSize: 15, fontWeight: 700, color: 'var(--char)' }}>{l === 'fr' ? 'Ordre de cuisson' : 'Bake order'}</p>
          <p data-party-pace style={{ margin: '0 0 8px', fontSize: 14, color: 'var(--ash)' }}>{pacingLine(pacing, l === 'fr', ovenType)} · {/* Round 63 (item 6): with a bake time, when the last pizza comes out (it replaces the total: the host reads a clock). */}
            {bakeTime && Number.isFinite(+bakeTime)
              ? <span data-party-last-out>{lastOutLine(pacing, formatClock(lastPizzaOut(pacing, bakeTime, Date.now(), Object.values(doneCounts).reduce((sum, n) => sum + Math.max(0, n), 0)), l), l === 'fr')}</span>
              : l === 'fr' ? `${pacing.waves} ${pacing.wave > 1 ? 'vagues' : 'pizzas'}, environ ${formatDuration(pacingHours(pacing.totalMin), 'fr')} en tout` : `${pacing.waves} ${pacing.wave > 1 ? 'waves' : 'pizzas'}, about ${formatDuration(pacingHours(pacing.totalMin), 'en')} in all`}</p>
          {longServiceTip(pacing, l === 'fr') && <p data-party-tip style={{ margin: '0 0 8px', fontSize: 14, color: 'var(--ash)' }}>{longServiceTip(pacing, l === 'fr')}</p>}
          {/* Round 61 (item 11, Sam: the list and the tiles below were in two orders): the tiles are the bake order; this
              block names the next pizza, "Next: Margherita (2 of 3)". */}
          {nextToBake && <p data-party-next style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--char)' }}>{l === 'fr' ? `Ensuite : ${nextToBake.pizza.name.fr} (${nextToBake.n} sur ${nextToBake.qty})` : `Next: ${nextToBake.pizza.name.en} (${nextToBake.n} of ${nextToBake.qty})`}</p>}
        </section>}
        {totalDone > 0 && (
          <div style={{ margin: '12px 0 0' }}>
            {/* The count is on the title's line (round 95); this says only what the count cannot: all done, or done early. */}
            {(allSelectedDone || extraDone > 0) && <div style={{
              fontFamily: 'var(--font-ui)', fontSize: '13px',
              color: allSelectedDone ? 'var(--sage-text)' : 'var(--smoke)',
              marginBottom: '8px',
            }}>
              {allSelectedDone && bakedEarly
                // Round 70 (9): counted hours before the bake time: the count never ends the bake by itself; the baker says so.
                ? <span data-baked-early>{l === 'fr' ? 'Cuites avant l’heure prévue ? ' : 'Baked before the planned time? '}
                    <button type="button" data-finish-bake onClick={() => onFinishBake?.()} style={{minHeight:44,padding:'0 6px',border:0,background:'transparent',font:'inherit',color:'var(--terra)',textDecoration:'underline',cursor:'pointer'}}>{l === 'fr' ? 'Terminer la fournée' : 'Finish bake'}</button>
                    {' · '}<button type="button" data-undo-baked onClick={() => setDoneCounts({})} style={{minHeight:44,padding:'0 6px',border:0,background:'transparent',font:'inherit',color:'var(--terra)',textDecoration:'underline',cursor:'pointer'}}>{l === 'fr' ? 'Annuler' : 'Undo'}</button></span>
                : allSelectedDone
                ? (l === 'fr' ? 'Toutes les pizzas sélectionnées sont cuites !' : 'All selected pizzas baked!')
                : null}
              {extraDone > 0 && <span style={{display:'block',fontSize:12,color:'var(--smoke)',marginTop:allSelectedDone?4:0}}>{l === 'fr' ? `+ ${extraDone} hors quantité prévue` : `+ ${extraDone} beyond planned quantity`}</span>}
            </div>}
            <div style={{ height: '4px', borderRadius: '2px', background: 'var(--border)' }}>
              <div style={{
                height: '100%', borderRadius: '2px',
                background: allSelectedDone ? '#6B7A5A' : 'var(--terra)',
                width: `${Math.min(100, (totalDone / totalOrdered) * 100)}%`,
                transition: 'width 0.3s ease',
              }} />
            </div>
          </div>
        )}
        {selectedEntries.length > 0 && <p data-cards-hint style={{ fontFamily: 'var(--font-ui)', fontSize: 14, color: 'var(--ash)', margin: '12px 0 0' }}>{l === 'fr' ? 'Touchez une pizza pour voir sa fiche.' : 'Tap a pizza to see its card.'}</p>}
      </div>

      {selectedEntries.length === 0 ? (
        <div style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--smoke)', fontFamily: 'var(--font-ui)', fontSize: '15px' }}>
          {l === 'fr' ? "Sélectionnez des pizzas dans l'onglet Choisir" : 'Select pizzas in the Pick tab'}
        </div>
      ) : (
        <div ref={gridRef} data-cards-grid data-photo-h={photoH ?? undefined} style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: `${CARD_GAP}px`, padding: '12px 0 16px' }}>
          {orderedEntries.map(({ pizza, qty }) => {
            const bakedCount = doneCounts[pizza.id] ?? 0;
            // Lightly muted when done — still clearly visible, since real
            // parties rebake favourites beyond the plan.
            const cardDone = qty > 0 && bakedCount >= qty;
            const name = usEnglish(pizza.name[l], l);
            return (
              <div
                key={pizza.id}
                role="button"
                tabIndex={0}
                data-pizza-card={pizza.id}
                aria-label={qty > 1 ? `${name} ×${qty}` : name}
                onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSheetPizzaId(pizza.id); } }}
                onClick={() => setSheetPizzaId(pizza.id)}
                style={{
                  border: cardDone ? '1px solid rgba(107,122,90,0.45)' : '1px solid var(--border)',
                  borderRadius: '16px',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  background: 'var(--card)',
                  boxShadow: '0 2px 8px rgba(43, 36, 32,0.06)',
                  display: 'flex', flexDirection: 'column',
                }}
              >
                <div style={{ height: `${photoH ?? 160}px`, background: '#2B2420', overflow: 'hidden', position: 'relative', flexShrink: 0 }}>
                  {pizza.id.startsWith('custom_') ? (
                    pizza.photoUrl
                      ? <img src={pizza.photoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                      : <PizzaPlaceholder name={name} size="card" />
                  ) : (
                  <img
                    src={getImageSrc(pizza.id)}
                    loading="lazy" decoding="async"
                    alt=""
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block',
                      filter: cardDone ? 'saturate(0.72) brightness(0.94)' : 'none',
                      opacity: cardDone ? 0.92 : 1,
                      transition: 'filter 0.25s ease, opacity 0.25s ease' }}
                    onError={e => handleImageError(e, pizza.id)}
                  />
                  )}
                  {(() => {
                    const baked = bakedCount;
                    if (baked === 0) return null;
                    const allDone = baked >= qty;
                    return (
                      <div aria-hidden="true" style={{
                        position: 'absolute', top: '8px', right: '8px',
                        background: baked > qty ? '#9C8248' : '#6B7A5A', borderRadius: '8px',
                        padding: '3px 8px',
                        display: 'flex', alignItems: 'center', gap: '4px',
                      }}>
                        {allDone && (
                          <svg viewBox="0 0 10 10" width={10} height={10} fill="none"
                            stroke="white" strokeWidth="2.2"
                            strokeLinecap="round" strokeLinejoin="round">
                            <path d="M1.5 5l2.5 2.5 4.5-4.5"/>
                          </svg>
                        )}
                        <span style={{
                          fontFamily: 'var(--font-ui)', fontSize: '11px',
                          color: 'white', fontWeight: 700, lineHeight: 1,
                        }}>
                          {l === 'fr' ? `${baked} sur ${qty}` : `${baked} of ${qty}`}
                        </span>
                      </div>
                    );
                  })()}
                </div>
                <div data-card-name style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, padding: '10px 12px', minHeight: 44, flex: 1 }}>
                  <span style={{ fontFamily: 'var(--font-ui)', fontSize: '15px', fontWeight: 700, color: 'var(--char)', lineHeight: 1.25, minWidth: 0, overflowWrap: 'anywhere' }}>
                    {name}
                    {qty > 1 && <span style={{ fontSize: '13px', fontWeight: 400, color: 'var(--smoke)', marginLeft: '6px', whiteSpace: 'nowrap' }}>&times;{qty}</span>}
                  </span>
                  <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1, color: 'var(--char)', flexShrink: 0 }}>›</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Save and Share sit at the end of the phase, in the shared button
          shapes, not tucked under the progress bar in a gold outline at 11px
          that matched nothing else in either flow. Save leads while there is
          something to save; once the session is saved it steps back and Share
          takes the lead, because that is the only action left. Both are
          offered from the first baked pizza — real parties change plans, and a
          half-baked evening is still worth keeping. */}
      {/* Round 108 (Sofia, Megan: "three Enregistrer", "two Save buttons on one screen", both to sign-in): Save is the
          header's alone here (a downloaded recipe, which has no header Save, keeps its button); the end of the evening keeps the message, Share, the notes and Make this again. */}
      {selectedEntries.length > 0 && totalDone > 0 && (onShare || onSave || onEnsureBakeEvent) && (
        <JourneyCompletion isFr={l==='fr'} sectionLabel={l==='fr'?'Fin du service des pizzas sélectionnées':'Finish serving selected pizzas'} completionMessage={l==='fr'?'Votre sélection est cuite. Bon appétit !':'Your selected pizzas are baked. Enjoy!'} complete={allSelectedDone} quiet={rateOffered} onSave={saveKind==='download'?onSave:undefined} onShare={onShare} sessionSaved={sessionSaved} onRepeat={onRepeat} resultNotes={resultNotes} onResultNotesChange={onResultNotesChange} saveKind={saveKind}/>
      )}
      {sheetPizzaId && sheetEntry && (() => {
        const { pizza, qty } = sheetEntry;
        const beforeIngredients = pizza.ingredients
          .filter(i => getEffectiveBakeOrder(i) === 'before')
          .sort((a, b) => (ORDER_MAP[a.category] ?? 5) - (ORDER_MAP[b.category] ?? 5));
        const afterIngredients = pizza.ingredients
          .filter(i => getEffectiveBakeOrder(i) === 'after');
        const assemblyNote = (styleKey === 'roman' || styleKey === 'pan')
          ? t(`assembly.${styleKey}`)
          : null;
        const baked = doneCounts[sheetPizzaId] ?? 0;

        return (
          <>
            {/* Scrim */}
            <div
              onClick={closeSheet}
              style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 190 }}
            />

            {/* Sheet */}
            <div ref={sheetScrollRef} style={{
              position: 'fixed', bottom: 0, left: 0, right: 0,
              background: 'var(--warm)',
              borderRadius: '20px 20px 0 0',
              zIndex: 200,
              maxHeight: 'calc(100dvh - 60px)',
              overflowY: 'auto',
              animation: 'slideUpSheet 0.3s ease',
              transform: `translateY(${sheetDragY}px)`,
              transition: sheetDragging ? 'none' : 'transform .22s ease',
            }}>
              {/* Drag handle — now a real one. 44px of grab zone around a 5px
                  bar, because the visible mark and the target are different
                  things. Past a quarter of the way down it closes; short of
                  that it springs back, so a hesitant pull is not a decision. */}
              <div
                onPointerDown={e => {
                  sheetDragFrom.current = e.clientY;
                  setSheetDragging(true);
                  (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                }}
                onPointerMove={e => {
                  if (sheetDragFrom.current !== null) {
                    setSheetDragY(Math.max(0, e.clientY - sheetDragFrom.current));
                  }
                }}
                onPointerUp={() => {
                  const shouldClose = sheetDragY > 120;
                  sheetDragFrom.current = null;
                  setSheetDragging(false);
                  setSheetDragY(0);
                  if (shouldClose) closeSheet();
                }}
                style={{ padding: '14px 0 10px', touchAction: 'none', cursor: 'grab' }}
              >
                <div style={{
                  width: 44, height: 5,
                  background: '#DED5C7',
                  borderRadius: 3,
                  margin: '0 auto',
                }} />
              </div>

              {/* Sheet header */}
              <div style={{
                display: 'flex', justifyContent: 'space-between',
                alignItems: 'center', padding: '0 16px 12px',
                borderBottom: '1px solid var(--border)',
              }}>
                <div>
                  <span style={{
                    fontFamily: 'var(--font-ui)',
                    fontSize: '17px', fontWeight: 700,
                    color: 'var(--char)',
                  }}>
                    {usEnglish(pizza.name[l], l)}
                  </span>
                  {qty > 1 && (
                    <span style={{ fontFamily: 'var(--font-ui)', fontSize: '13px', color: 'var(--smoke)', marginLeft: '6px' }}>
                      &times;{qty}
                    </span>
                  )}
                </div>
                <button
                  onClick={closeSheet}
                  aria-label={l === 'fr' ? 'Fermer' : 'Close'}
                  style={{
                    // 32px of paint inside a 44px reach — the mark and the
                    // target are different sizes, and only one of them has to
                    // be big enough for a thumb.
                    width: 32, height: 32, borderRadius: '50%',
                    border: '1px solid var(--border)',
                    background: 'var(--cream)',
                    cursor: 'pointer', fontSize: 16, lineHeight: 1,
                    color: 'var(--smoke)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0,
                    boxSizing: 'content-box', padding: '6px', margin: '-6px',
                  }}
                >×</button>
              </div>

              {/* Hero image */}
              <div style={{ width: '100%', height: '180px', background: '#2B2420', overflow: 'hidden' }}>
                {pizza.id.startsWith('custom_') ? (
                  pizza.photoUrl
                    ? <img src={pizza.photoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    : <PizzaPlaceholder name={usEnglish(pizza.name[l], l)} size="hero" />
                ) : (
                <img
                  src={toppingPhoto(styleKey ?? '', pizza.id) ?? getImageSrc(pizza.id)}
                  alt=""
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  onError={e => handleImageError(e, pizza.id)}
                />
                )}
              </div>

              {/* Round 95: the pizza's description lives here, off the cards. */}
              {pizza.story && <p data-sheet-story style={{ margin: '12px 16px 0', fontFamily: 'var(--font-ui)', fontSize: 14, lineHeight: 1.5, color: 'var(--ash)' }}>{pizzaStory(pizza, l, styleKey)}</p>}

              {/* Assembly note */}
              {assemblyNote && (
                <div style={{
                  margin: '12px 16px',
                  padding: '12px 12px',
                  background: 'rgba(107, 68, 35,0.06)',
                  border: '1px solid rgba(107, 68, 35,0.2)',
                  borderRadius: '16px',
                  fontSize: '12px', color: 'var(--ash)',
                  fontFamily: 'var(--font-ui)', lineHeight: 1.5,
                }}>
                  {assemblyNote}
                </div>
              )}

              {pizza.preparationSequence && <section style={{ margin: '12px 16px', padding: 12, background: 'var(--warm)', borderRadius: 12 }}>
                <h3 style={{ fontSize: 14 }}>{l === 'fr' ? 'Ordre de préparation' : 'Preparation order'}</h3>
                <p style={{ fontSize: 13, lineHeight: 1.5 }}>{pizza.preparationSequence[l]}</p>
              </section>}
              {/* BEFORE section */}
              {beforeIngredients.length > 0 && (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '16px 16px 4px' }}>
                    <div style={{ width: '3px', height: '16px', borderRadius: '2px', background: 'var(--terra)', flexShrink: 0 }} />
                    <span style={{ fontFamily: 'var(--font-ui)', fontSize: '11px', color: 'var(--terra)', textTransform: 'uppercase', letterSpacing: '1.5px', fontWeight: 700 }}>
                      {getBeforeLabel()}
                    </span>
                  </div>
                  {beforeIngredients.map((ing, i) => (
                    <div key={ing.id} style={{
                      display: 'flex', flexDirection: 'column',
                      padding: '12px 16px',
                      borderBottom: i < beforeIngredients.length - 1
                        ? '1px solid var(--border)' : undefined,
                      gap: '2px',
                    }}>
                      {/* Ingredient name — full width, no competition */}
                      <span style={{
                        fontFamily: 'var(--font-ui)',
                        fontSize: '15px', fontWeight: 600,
                        color: 'var(--char)',
                      }}>
                        {cardName(ing)}
                      </span>
                      {/* Qty + hint — right-aligned below name */}
                      {ing.qtyPerPizza && (
                        <div style={{
                          display: 'flex', flexDirection: 'column',
                          alignItems: 'flex-end', gap: '1px',
                        }}>
                          <span style={{
                            fontFamily: 'var(--font-ui)',
                            fontSize: '12px', color: 'var(--smoke)',
                          }}>
                            {sheetQty(ing).amount} {t('perPizza')}
                          </span>
                          {sheetQty(ing).note && (
                            <span style={{
                              fontFamily: 'var(--font-ui)',
                              fontSize: '11px', color: 'var(--smoke)',
                              opacity: 0.70, fontStyle: 'italic',
                            }}>
                              {sheetQty(ing).note}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </>
              )}

              {/* AU FOUR / IN THE OVEN section */}
              {(() => {
                const lines = getOvenGuidance(ovenType, pizza.ovenTemp, l);
                return (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '16px 16px 4px' }}>
                      <div style={{ width: '3px', height: '16px', borderRadius: '2px', background: 'var(--bread)', flexShrink: 0 }} />
                      <span style={{ fontFamily: 'var(--font-ui)', fontSize: '11px', color: 'var(--bread)', textTransform: 'uppercase', letterSpacing: '1.5px', fontWeight: 700 }}>
                        {t('section.oven')}
                      </span>
                    </div>
                    <div style={{ padding: '8px 16px 2px' }}>
                      <div style={{ fontFamily: 'var(--font-ui)', fontSize: '13px', color: 'var(--ash)', lineHeight: 1.6 }}>
                        {lines[0]}
                      </div>
                      {lines[1] && (
                        <div style={{ fontFamily: 'var(--font-ui)', fontSize: '12px', color: 'var(--smoke)', lineHeight: 1.55, marginTop: '3px' }}>
                          {lines[1]}
                        </div>
                      )}
                    </div>
                  </>
                );
              })()}

              {/* AFTER section */}
              {afterIngredients.length > 0 && (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '16px 16px 4px' }}>
                    <div style={{ width: '3px', height: '16px', borderRadius: '2px', background: 'var(--gold)', flexShrink: 0 }} />
                    <span style={{ fontFamily: 'var(--font-ui)', fontSize: '11px', color: 'var(--gold-text)', textTransform: 'uppercase', letterSpacing: '1.5px', fontWeight: 700 }}>
                      {getAfterLabel()}
                    </span>
                  </div>
                  {afterIngredients.map((ing, i) => (
                    <div key={ing.id} style={{
                      display: 'flex', flexDirection: 'column',
                      padding: '12px 16px',
                      borderBottom: i < afterIngredients.length - 1
                        ? '1px solid var(--border)' : undefined,
                      gap: '2px',
                    }}>
                      {/* Ingredient name — full width, no competition */}
                      <span style={{
                        fontFamily: 'var(--font-ui)',
                        fontSize: '15px', fontWeight: 600,
                        color: 'var(--char)',
                      }}>
                        {cardName(ing)}
                      </span>
                      {/* Qty + hint — right-aligned below name */}
                      {ing.qtyPerPizza && (
                        <div style={{
                          display: 'flex', flexDirection: 'column',
                          alignItems: 'flex-end', gap: '1px',
                        }}>
                          <span style={{
                            fontFamily: 'var(--font-ui)',
                            fontSize: '12px', color: 'var(--smoke)',
                          }}>
                            {sheetQty(ing).amount} {t('perPizza')}
                          </span>
                          {sheetQty(ing).note && (
                            <span style={{
                              fontFamily: 'var(--font-ui)',
                              fontSize: '11px', color: 'var(--smoke)',
                              opacity: 0.70, fontStyle: 'italic',
                            }}>
                              {sheetQty(ing).note}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </>
              )}

              <details key={sheetPizzaId} style={{margin:'16px',borderTop:'1px solid var(--border)'}}>
                <summary style={{minHeight:44,padding:'12px 0',cursor:'pointer',fontSize:16}}>{l === 'fr' ? 'Conseils pour garnir et cuire' : 'Topping and baking tips'}</summary>
                      {([
                        {
                          key: 'STRETCH',
                          fr: 'ÉTIREMENT',
                          body: {
                            en: 'Use knuckles and gravity — no rolling pin. Start from the centre, let the weight do the work. Keep the cornicione ring intact. Work quickly once the dough is out of the fridge.',
                            fr: "Utilisez les articulations et la gravité — pas de rouleau. Partez du centre, laissez le poids travailler. Gardez le cornicione intact. Travaillez rapidement une fois la pâte sortie du froid.",
                          },
                        },
                        {
                          key: 'TOP',
                          fr: 'GARNITURE',
                          body: {
                            en: 'Sauce first, then cheese, then toppings. Wet toppings go last or they make the base soggy. Top quickly — exposed dough dries fast.',
                            fr: "Sauce en premier, puis fromage, puis garnitures. Les garnitures humides vont en dernier sinon elles détremperont la base. Garnissez rapidement — la pâte exposée sèche vite.",
                          },
                        },
                        {
                          key: 'LAUNCH',
                          fr: 'ENFOURNEMENT',
                          // A tray in a home oven, no peel: the baking-paper way (20 Nov 2026 round 6, Wei Ling); round 70: the paper comes out
                          // after 2 min (it is rated about 220 °C, never under the grill).
                          body: ovenType === 'home_oven_standard' ? {
                            en: 'No peel needed: top the pizza on baking paper (only paper rated for this heat; otherwise on a well-floured board or upside-down tray), slide it onto the hot tray, and pull the paper out after 2 min, once the base has set.',
                            fr: 'Pas besoin de pelle : garnissez la pizza sur du papier cuisson (seulement s’il supporte cette chaleur ; sinon, sur une planche ou une plaque retournée, bien farinée), glissez-la sur la plaque chaude et retirez le papier après 2 min, quand la base a pris.',
                          } : {
                            en: 'Flour the peel well. Build the pizza on the peel, not on the counter. Launch with one confident forward push — hesitation causes sticking.',
                            fr: "Farinez bien la pelle. Montez la pizza sur la pelle, pas sur le plan de travail. Enfournez d'un seul geste confiant vers l'avant — l'hésitation colle.",
                          },
                        },
                        {
                          key: 'WATCH FOR',
                          fr: 'À SURVEILLER',
                          body: {
                            en: 'Leoparding on the cornicione (dark spots) = correct fermentation and heat. Cheese melted and slightly golden = done.',
                            fr: "Léopardage sur le cornicione (taches sombres) = fermentation et chaleur correctes. Fromage fondu et légèrement doré = cuit.",
                          },
                        },
                      ] as const).map(({ key, fr: frKey, body }) => (
                        <div key={key} style={{ padding: '16px 16px 0' }}>
                          <div style={{ fontFamily: 'var(--font-ui)', fontSize: '11px', color: 'var(--terra)', textTransform: 'uppercase', letterSpacing: '1.5px', fontWeight: 700, marginBottom: '8px' }}>
                            {l === 'fr' ? frKey : key}
                          </div>
                          <div style={{ fontFamily: 'var(--font-ui)', fontSize: '13px', color: 'var(--ash)', lineHeight: 1.6 }}>
                            {body[l]}
                          </div>
                        </div>
                      ))}

                <div style={{padding:'20px 16px 0'}}>
                  <h3 style={{fontSize:16,margin:'0 0 12px'}}>{l === 'fr' ? 'Questions fréquentes' : 'Common questions'}</h3>
                  {BAKE_FAQ.map((f,i)=><div key={i} style={{marginBottom:16}}>
                    <h4 style={{fontSize:14,margin:'0 0 4px'}}>{l === 'en' ? ovenTopWord(f.q[l]) : f.q[l]}</h4>
                    <p style={{fontSize:14,lineHeight:1.6,margin:0,color:'var(--ash)'}}>{l === 'en' ? ovenTopWord(f.a[l]) : f.a[l]}</p>
                  </div>)}
                </div>
                <div style={{padding:'12px 16px'}}>
                        <AskMaestro
                          stepId="pizza_maestro"
                          stepTitle={l === 'fr' ? 'Étirement & Cuisson' : 'Stretch & Bake'}
                          styleKey={styleKey ?? 'neapolitan'}
                          kitchenTemp={kitchenTemp ?? 22}
                          prefermentType={prefermentType}
                          locale={l}
                          ovenType={ovenType}
                          recipeContext={maestroContext}
                        />
                </div>
              </details>

              {/* Photo soft-warn banner */}
              {photoWarn && (
                <div style={{
                  margin: '8px 16px',
                  padding: '8px 12px',
                  background: 'rgba(156, 130, 72,0.1)',
                  border: '1px solid rgba(156, 130, 72,0.3)',
                  borderRadius: '16px', fontSize: '12px', color: 'var(--ash)',
                  fontFamily: 'var(--font-ui)',
                  display: 'flex', alignItems: 'flex-start',
                  justifyContent: 'space-between', gap: '8px', lineHeight: 1.4,
                }}>
                  <span>
                    {l === 'fr'
                      ? 'Vous avez 40+ photos. Les plus anciennes sont supprimees apres 50.'
                      : 'You have 40+ photos saved. Oldest are removed automatically after 50.'}
                  </span>
                  <button
                    onClick={() => setPhotoWarn(false)}
                    aria-label={l === 'fr' ? 'Fermer' : 'Close'}
                    style={{
                      background: 'none', border: 'none', cursor: 'pointer',
                      color: 'var(--smoke)', fontSize: '17px', lineHeight: 1,
                      width: '44px', height: '44px', flexShrink: 0,
                      margin: '-11px -11px -11px 0',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                  >✕</button>
                </div>
              )}

              {/* Sticky footer: completion chip + photo + baked stepper */}
              {(() => {
                const isComplete = qty > 0 && baked >= qty;
                const nextEntry = isComplete // in the bake order, as the board's "Next" (round 117)
                  ? orderedEntries.find(e =>
                      e.pizza.id !== sheetPizzaId && (doneCounts[e.pizza.id] ?? 0) < e.qty
                    ) ?? null
                  : null;
                return (
              <div style={{
                position: 'sticky', bottom: 0,
                background: 'var(--warm)',
                borderTop: '1px solid var(--border)',
                paddingBottom: 'calc(10px + env(safe-area-inset-bottom, 0px))',
              }}>
                {/* Completion chip — additive, never blocks rebaking */}
                {isComplete && nextEntry && (
                  <button
                    onClick={() => {
                      setSheetPizzaId(nextEntry.pizza.id);

                      // Instant scroll only — smooth scrolling moves targets under fingers
                      if (sheetScrollRef.current) sheetScrollRef.current.scrollTop = 0;
                    }}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      width: 'calc(100% - 32px)', margin: '10px 16px 0',
                      padding: '12px 16px',
                      background: 'rgba(107,122,90,0.10)',
                      border: '1px solid rgba(107,122,90,0.4)',
                      borderRadius: '12px', cursor: 'pointer',
                      animation: 'bhChipIn 0.25s ease',
                    }}
                  >
                    <span style={{ fontFamily: 'var(--font-ui)', fontSize: '14px', fontWeight: 600, color: '#6B7A5A' }}>
                      {l === 'fr' ? `Suivante : ${nextEntry.pizza.name.fr}` : `Next: ${nextEntry.pizza.name.en}`}
                    </span>
                    <span style={{ fontFamily: 'var(--font-ui)', fontSize: '15px', color: '#6B7A5A', lineHeight: 1 }}>→</span>
                  </button>
                )}
                {isComplete && !nextEntry && !bakedEarly && (
                  <button
                    onClick={() => { setSheetPizzaId(null);  }}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      width: 'calc(100% - 32px)', margin: '10px 16px 0',
                      padding: '12px 16px', gap: '12px',
                      background: 'rgba(107,122,90,0.10)',
                      border: '1px solid rgba(107,122,90,0.4)',
                      borderRadius: '12px', cursor: 'pointer',
                      animation: 'bhChipIn 0.25s ease', textAlign: 'left',
                    }}
                  >
                    <span style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}>
                      <span style={{ fontFamily: 'var(--font-ui)', fontSize: '14px', fontWeight: 600, color: '#6B7A5A' }}>
                        {l === 'fr' ? 'Toutes les pizzas sélectionnées sont cuites' : 'All selected pizzas baked'}
                      </span>
                      <span style={{ fontFamily: 'var(--font-ui)', fontSize: '12px', fontStyle: 'italic', color: 'var(--smoke)' }}>
                        {l === 'fr' ? 'Belle fournée.' : 'A beautiful bake.'}
                      </span>
                    </span>
                    <span style={{ fontFamily: 'var(--font-ui)', fontSize: '12px', color: 'var(--smoke)', textDecoration: 'underline', flexShrink: 0 }}>
                      {l === 'fr' ? 'Fermer' : 'Close'}
                    </span>
                  </button>
                )}
              <div style={{
                padding: '12px 16px 0',
                display: 'flex', gap: 10, alignItems: 'center',
              }}>
                {/* Hidden photo input */}
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  id={`photo-${sheetPizzaId}`}
                  onChange={handlePhotoCapture}
                />

                {/* Photo button */}
                <button
                  onClick={() => document.getElementById(`photo-${sheetPizzaId}`)?.click()}
                  disabled={uploadingSlot === sheetPizzaId}
                  title={l === 'fr' ? 'Prendre une photo' : 'Take a photo'}
                  style={{
                    width: 44, height: 44, flexShrink: 0,
                    background: photos[sheetPizzaId] ? 'transparent' : '#F0EAE3',
                    border: photos[sheetPizzaId] ? '1.5px solid #6B7A5A' : '1px solid var(--border)',
                    borderRadius: '12px',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: uploadingSlot === sheetPizzaId ? 'default' : 'pointer',
                    overflow: 'hidden', padding: 0,
                  }}
                >
                  {uploadingSlot === sheetPizzaId ? (
                    <span style={{
                      display: 'block', width: '18px', height: '18px',
                      border: '2px solid var(--border)', borderTop: '2px solid var(--smoke)',
                      borderRadius: '50%', animation: 'bh-spin 0.8s linear infinite',
                    }} />
                  ) : photos[sheetPizzaId] ? (
                    <img src={photos[sheetPizzaId]}
                      style={{ width: 44, height: 44, objectFit: 'cover' }} alt="" />
                  ) : (
                    <svg viewBox="0 0 20 20" width={18} height={18} fill="none"
                      stroke="var(--smoke)" strokeWidth="1.5"
                      strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1 7.5A1.5 1.5 0 012.5 6h.879a2 2 0 001.664-.89l.812-1.22A2 2 0 017.519 3h4.962a2 2 0 011.664.89l.812 1.22A2 2 0 0016.62 6H17.5A1.5 1.5 0 0119 7.5v8A1.5 1.5 0 0117.5 17h-15A1.5 1.5 0 011 15.5v-8z"/>
                      <circle cx="10" cy="11" r="3"/>
                    </svg>
                  )}
                </button>

                {/* Baked stepper */}
                <div style={{
                  flex: 1, height: '44px',
                  display: 'flex', alignItems: 'center',
                  background: '#F0EBE0',
                  borderRadius: '16px',
                  border: '1px solid var(--border)',
                  overflow: 'hidden',
                }}>
                  <button type="button" aria-label={l === 'fr' ? 'Une pizza cuite de moins' : 'One fewer baked'}
                    onClick={() => changeDoneCount(sheetPizzaId, -1)}
                    disabled={baked === 0}
                    style={{
                      width: '48px', height: '44px', flexShrink: 0,
                      background: 'transparent', border: 'none',
                      fontSize: '20px', lineHeight: 1,
                      color: baked === 0 ? '#C8C0B8' : '#6B7A5A',
                      cursor: baked === 0 ? 'default' : 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                  >−</button>
                  <div style={{ flex: 1, textAlign: 'center', fontFamily: 'var(--font-ui)', lineHeight: 1.2 }}>
                    <div style={{
                      fontWeight: 700, fontSize: '15px',
                      color: baked > qty ? '#9C8248' : isComplete ? '#6B7A5A' : 'var(--char)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px',
                      transition: 'color 0.2s ease',
                    }}>
                      {baked > qty ? baked : l === 'fr' ? `${baked} sur ${qty}` : `${baked} of ${qty}`}
                      {isComplete && baked <= qty && (
                        <svg key={`bh-done-${sheetPizzaId}`} viewBox="0 0 12 12" width={12} height={12}
                          fill="none" stroke="#6B7A5A" strokeWidth="2.4"
                          strokeLinecap="round" strokeLinejoin="round"
                          style={{ animation: 'bhPopIn 0.45s ease', flexShrink: 0 }}>
                          <path d="M2 6.2l2.8 2.8L10 3.5"/>
                        </svg>
                      )}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--smoke)', marginTop: '1px' }}>
                      {l === 'fr' ? 'cuites' : 'baked'}
                    </div>
                  </div>
                  <button type="button" aria-label={l === 'fr' ? 'Une pizza cuite de plus' : 'One more baked'}
                    onClick={() => changeDoneCount(sheetPizzaId, 1)}
                    style={{
                      width: '48px', height: '44px', flexShrink: 0,
                      background: baked >= qty ? '#9C8248' : '#6B7A5A',
                      border: 'none', fontSize: '20px', lineHeight: 1,
                      color: 'white', cursor: 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      transition: 'background 0.15s ease',
                    }}
                  >+</button>
                </div>
              </div>
              </div>
                );
              })()}

              {/* Sign-in nudge — persistent inline, not a toast */}
              {!user && photos[sheetPizzaId] && (
                <div style={{
                  margin: '4px 16px 12px',
                  padding: '12px 16px',
                  background: 'rgba(43, 36, 32,0.04)',
                  border: '1px solid var(--border)',
                  borderRadius: '16px',
                  fontSize: '12px',
                  color: 'var(--smoke)',
                  fontFamily: 'var(--font-ui)',
                  lineHeight: 1.5,
                }}>
                  {l === 'fr'
                    ? 'Connectez-vous pour sauvegarder cette photo — retrouvez-la dans Mes fournées enregistrées.'
                    : 'Sign in to save this photo — find it in My saved bakes.'}
                </div>
              )}
            </div>
          </>
        );
      })()}
      {onBack && backLabel && <BottomActions>
        <button type="button" className="bh-back-action" data-cook-back onClick={onBack}><BackLabel text={backLabel}/></button>
        {rateOffered && (() => { const rate = oneLineCta(l === 'fr' ? 'Noter cette fournée' : 'Rate this bake');
          return <button type="button" data-guide-rate className={rate.className} aria-label={rate['aria-label']} onClick={onRate} style={{ ...NEXT_CTA, minHeight: 48 }}>{rate.children}</button>; })()}
      </BottomActions>}
    </div>
  );
}
