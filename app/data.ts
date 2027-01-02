import { BREAD_STYLE_DEFINITIONS, getBreadProtocol } from './utils/breadProfiles';
import { pathHeq, thermalTauH, doseForHeq, heqForDose, type PathResult } from './utils/yeastModel';
import { flourWaterTerm } from './utils/flourWater';
// ══════════════════════════════════════════
// BAKER HUB — Master Data File
// Single source of truth for all recipe data
// ══════════════════════════════════════════

// ── PIZZA STYLES ──────────────────────────
export const PIZZA_STYLES = {
  neapolitan: {
    name: 'Classic Neapolitan',
    nameFr: 'Napolitaine classique',
    emoji: '🔥',
    image: '/images/approved/pizza-style/margherita-fresh-basil-v2.webp',
    desc: 'Light, airy, charred cornicione.',
    descFr: 'Légère, aérienne, cornicione grillé.',
    hydration: 62, salt: 2.8, yeast: 0.08,
    oil: 0, sugar: 0,
    pref: 'none', bulkH: 3, ballW: 270,
    ovenNote: 'No oil or sugar — these burn at 450°C+.',
    flourNote: 'Caputo 00 Pizzeria or equivalent.',
  },
  // Round 59 (owner, 13 Dec 2026): the contemporary Neapolitan (canotto): a tall, open rim from a wetter, longer-fermented
  // dough. Values from the round's research (claude/contemporary-neapolitan-research-2026-12-09.md): hydration median 70
  // of 12 professional and mill recipes (canotto manifesto 65–78, Scatti di Gusto 2019); salt median 2.5 (2.0–3.0); no oil
  // or sugar at high heat; ball 260 g (championship 250–270); direct in Simple (most recipes, the manifesto allows both).
  contemporary: {
    name: 'Contemporary Neapolitan',
    nameFr: 'Napolitaine contemporaine',
    emoji: '🔥',
    // Round 114: the tallest, airiest rim of the approved contemporary photos (beside the Classic the Margherita looked the same).
    image: '/pizzas/cosacca--contemporary.webp',
    desc: 'Tall, airy, open-crumb rim (canotto).',
    descFr: 'Cornicione haut et alvéolé (canotto).',
    hydration: 70, salt: 2.5, yeast: 0.08,
    oil: 0, sugar: 0,
    pref: 'none', bulkH: 2, ballW: 260,
    ovenNote: 'A slightly cooler, longer bake than the classic: about 430–450°C for 60–90 s in a pizza oven.',
    flourNote: 'Type 0 or 00 of medium–high strength (W 250–340, e.g. Caputo Nuvola).',
  },
  newyork: {
    name: 'New York pizza',
    nameFr: 'Pizza new-yorkaise',
    emoji: '🗽',
    // The journey prototype uses the foldable slice to communicate the
    // defining New York cue. Keep the same asset in the migrated app rather
    // than the generic round pepperoni image.
    image: '/images/approved/pizza-style/new-york-whole-v3.webp',
    desc: 'Foldable, crispy-edged big slices.',
    descFr: 'Grandes parts pliables, bords croustillants.',
    hydration: 62, salt: 2.5, yeast: 0.3,
    oil: 2, sugar: 0.8,
    pref: 'poolish', bulkH: 3.5, ballW: 300,
    ovenNote: 'Oil and sugar help browning at lower home oven temps.',
    flourNote: 'High-gluten bread flour (13%+ protein).',
  },
  pizza_romana: {
    name: 'Thin Roman pizza',
    nameFr: 'Romaine fine',
    emoji: '🫓',
    image: '/images/approved/pizza-style/carciofi-romana.webp',
    desc: 'Ultra-thin, cracker-crisp, rolled with a pin.',
    descFr: 'Ultra-fine, croustillante, étalée au rouleau.',
    hydration: 57, salt: 2.5, yeast: 0.3,
    oil: 2, sugar: 0,
    pref: 'none', bulkH: 2, ballW: 165,
    ovenNote: 'Roll very thin with a rolling pin — do NOT hand-stretch.',
    ovenNoteFr: 'Étaler très finement au rouleau — ne pas étirer à la main.',
    flourNote: 'Medium-strong flour W250-280. Low hydration = easy to handle.',
    flourNoteFr: 'Farine mi-forte W250-280. Faible hydratation = facile à étaler.',
  },
  roman: {
    name: 'Roman tray pizza',
    nameFr: 'Romaine sur plaque',
    emoji: '🏛️',
    image: '/images/approved/pizza-style/roman-teglia-potato.webp',
    desc: 'High-hydration, ultra-crispy rectangular.',
    descFr: 'Haute hydratation, rectangulaire ultra-croustillante.',
    hydration: 78, salt: 2.5, yeast: 0.2,
    oil: 3, sugar: 0,
    pref: 'biga', bulkH: 4, ballW: 700,
    ovenNote: 'Oil is essential for the crispy base.',
    flourNote: 'Strong flour W300+ for high hydration.',
  },
  pan: {
    name: 'Pan pizza',
    nameFr: 'Pizza en moule',
    emoji: '🍞',
    image: '/images/approved/pizza-style/detroit-red-top.webp',
    desc: 'Thick, fluffy, crispy-bottomed.',
    descFr: 'Épaisse, moelleuse, base croustillante.',
    hydration: 70, salt: 2.5, yeast: 0.5,
    oil: 4, sugar: 0.5,
    pref: 'none', bulkH: 3, ballW: 600,
    ovenNote: 'High oil content — effectively fried in the pan.',
    flourNote: 'Bread flour for strong gluten structure.',
  },
  sourdough: {
    name: 'Sourdough pizza',
    nameFr: 'Pizza au levain',
    emoji: '🌾',
    image: '/images/approved/pizza-style/sourdough-margherita.webp',
    desc: 'Complex, tangy, naturally leavened.',
    descFr: 'Complexe, acidulée, au levain naturel.',
    hydration: 72, salt: 2.5, yeast: 0,
    oil: 0, sugar: 0,
    pref: 'levain', bulkH: 5, ballW: 280,
    ovenNote: 'No commercial yeast — starter only.',
    flourNote: 'Strong 00 or bread flour for long ferment.',
  },
} as const;

// ── BREAD STYLES ──────────────────────────
export const BREAD_STYLES = {
  pain_campagne: {
    name: 'Country bread',
    nameFr: 'Pain de campagne',
    emoji: '🍞',
    image: '/images/approved/bread/campagne-rustic.webp',
    desc: 'Rustic, with a little rye. Wheat and rye blend, thick crust.',
    descFr: 'Rustique, un peu de seigle. Blé et seigle, croûte épaisse.',
    hydration: 72,
    salt: 2.0,
    yeast: 0.15,
    oil: 0,
    sugar: 0,
    pref: 'none',
    bulkH: 4,
    ballW: 800,
    ovenNote: 'Dutch oven: 240°C lid on 20min, lid off 20min.',
    flourNote: 'Blend: 85% T65 bread flour + 15% T130 rye.',
  },
  pain_levain: {
    // Round 31 (design D): the English name says what it is; French keeps « Pain au levain ».
    name: 'Sourdough loaf',
    nameFr: 'Pain au levain',
    emoji: '🫙',
    image: '/images/approved/bread/levain-rustic.webp',
    desc: 'Wild yeast sourdough. Deep flavour, open crumb.',
    descFr: 'Levain naturel. Saveur profonde, mie ouverte.',
    hydration: 75,
    salt: 2.0,
    yeast: 0,
    oil: 0,
    sugar: 0,
    pref: 'levain',
    bulkH: 5,
    ballW: 900,
    ovenNote: 'Dutch oven: 250°C lid on 20min, lid off 25min.',
    flourNote: 'Strong T65 or bread flour.',
  },
  baguette: {
    name: 'Baguette',
    nameFr: 'Baguette',
    emoji: '🥖',
    image: '/images/approved/bread/baguette-rustic.webp',
    desc: 'Crispy crust, airy crumb. The French classic.',
    descFr: 'Croûte croustillante, mie aérée. Le classique français.',
    hydration: 68,
    salt: 2.2,
    yeast: 0.3,
    oil: 0,
    sugar: 0,
    pref: 'poolish',
    bulkH: 3,
    ballW: 320,
    ovenNote: 'Steam essential — add ice cubes to oven tray.',
    flourNote: 'T55 or plain bread flour.',
  },
  pain_complet: {
    name: 'Wholemeal bread',
    nameFr: 'Pain complet',
    emoji: '🌾',
    image: '/images/approved/bread/complet-rustic.webp',
    desc: 'All wholemeal flour. Nutty, dense, nutritious.',
    descFr: 'Tout en farine complète. Goût de noisette, dense, nutritif.',
    hydration: 70,
    salt: 2.0,
    yeast: 0.4,
    oil: 1,
    sugar: 0,
    pref: 'none',
    bulkH: 3,
    ballW: 750,
    ovenNote: 'Score deeply — wholemeal dough is denser.',
    flourNote: 'T110 or T150 wholemeal flour.',
  },
  pain_seigle: {
    name: 'Rye bread',
    nameFr: 'Pain de seigle',
    emoji: '🌑',
    image: '/images/approved/bread/seigle-rustic.webp',
    desc: 'Sourdough rye loaf, about two-thirds rye. Dense, earthy, long-lasting.',
    descFr: 'Au levain, aux deux tiers de seigle. Dense, terreux, longue conservation.',
    hydration: 78,
    salt: 2.2,
    yeast: 0,
    oil: 0,
    sugar: 0,
    pref: 'levain',
    bulkH: 2,
    ballW: 700,
    ovenNote: 'Bake in a loaf tin. Rye spreads without support.',
    flourNote: 'Blend: 70% T130/T170 rye + 30% T65 bread flour, raised with levain.',
  },
  pain_au_seigle: {
    name: 'Light rye bread',
    // Round 31, item 10: « Pain de seigle » and « Pain au seigle » side by side read as one bread.
    nameFr: 'Pain bis au seigle (30 %)',
    emoji: '🍞',
    // Closest approved photo: a floured, crackled rye-wheat bâtard.
    image: '/images/approved/bread/seigle.webp',
    desc: 'Rye and wheat, soft crumb. About 30% rye, shaped as a bâtard.',
    descFr: 'Seigle et blé, mie souple. Environ 30 % de seigle, façonné en bâtard.',
    hydration: 66,
    salt: 2.0,
    yeast: 0.2,
    oil: 0,
    sugar: 0,
    pref: 'none',
    bulkH: 3,
    ballW: 800,
    ovenNote: 'Bâtard or boule, baked like pain de campagne.',
    flourNote: 'Blend: 70% T65 bread flour + 30% T130 rye.',
  },
  fougasse: {
    name: 'Fougasse',
    nameFr: 'Fougasse',
    emoji: '🌿',
    image: '/images/approved/bread/fougasse-rustic.webp',
    desc: 'Provençal flatbread. Olive oil, scored leaf pattern.',
    descFr: 'Fougasse provençale. Huile d\u2019olive, motif de feuille incisé.',
    hydration: 70,
    salt: 2.2,
    yeast: 0.5,
    oil: 4,
    sugar: 0,
    pref: 'none',
    bulkH: 2,
    ballW: 400,
    ovenNote: 'Flatten, cut leaf pattern, bake 220°C 15–18min.',
    flourNote: 'T55 or T65.',
  },
  brioche: {
    name: 'Brioche',
    nameFr: 'Brioche',
    emoji: '🥐',
    image: '/images/approved/bread/brioche-loaf-v1.webp',
    desc: 'Enriched, buttery, pillowy soft.',
    descFr: 'Enrichie, beurrée, moelleuse comme un nuage.',
    hydration: 54.5,
    salt: 2.5,
    yeast: 0.8,
    oil: 0,
    sugar: 12,
    pref: 'none',
    bulkH: 3,
    ballW: 500,
    ovenNote: '190°C conventional / 170°C fan. Protect the top if it colours too quickly.',
    flourNote: 'Strong all-purpose flour suitable for enriched dough; weigh eggs without shells.',
  },
  pain_mie: {
    name: 'Pain de mie',
    nameFr: 'Pain de mie',
    emoji: '🍞',
    image: '/images/approved/bread/mie-rustic.webp',
    desc: 'Soft sandwich loaf with milk and butter. Fine crumb, thin crust.',
    descFr: 'Moelleux, au lait et au beurre. Mie fine, croûte fine.',
    hydration: 63,
    salt: 1.8,
    yeast: 0.6,
    oil: 0,
    sugar: 5,
    pref: 'none',
    bulkH: 2,
    ballW: 600,
    ovenNote: 'Bake in a Pullman tin with lid for square slices.',
    flourNote: 'T55 or plain flour.',
  },
  pain_viennois: {
    name: 'Pain viennois',
    nameFr: 'Pain viennois',
    emoji: '🥐',
    image: '/images/approved/bread/viennois-rustic.webp',
    desc: 'Viennese soft roll. Slightly sweet, milk-enriched.',
    descFr: 'Viennoiserie moelleuse, légèrement sucrée, enrichie au lait.',
    hydration: 54.6,
    salt: 1.8,
    yeast: 0.7,
    oil: 0,
    sugar: 8,
    pref: 'none',
    bulkH: 2,
    // Four short baguettes of 200 g, as the protocol's portions and shaping say.
    ballW: 200,
    ovenNote: 'Egg wash. Score with scissors for classic look.',
    flourNote: 'T45 or T55.',
  },
  ...BREAD_STYLE_DEFINITIONS,
} as const;

// ── OVEN TYPES ────────────────────────────
export const OVEN_TYPES = {
  pizza_oven: {
    name: 'Pizza oven',
    nameFr: 'Four à pizza',
    emoji: '🔥',
    image: '/images/approved/equipment-v2/portable-gas-oven.webp',
    desc: 'Leopard spotting, authentic cornicione, 90 sec.',
    descFr: 'Léopardage et cornicione en 90 sec.',
    hydrationDelta: -2,
    forceOil: 0,
    forceSugar: 0,
    preheatMin: 45,
  },
  home_oven_steel: {
    name: 'Home oven + stone or steel', // round 50 (10): the oven chosen was "stone or steel"
    nameFr: 'Four + pierre ou acier',
    emoji: '🪨',
    image: '/images/approved/equipment-v2/home-oven-steel.webp',
    desc: 'Crispy base, 5-7 min.',
    descFr: 'Base croustillante, 5-7 min.',
    hydrationDelta: 3,
    forceOil: null,
    forceSugar: null,
    preheatMin: 60,
  },
  home_oven_standard: {
    name: 'Home oven (standard)',
    nameFr: 'Four de cuisine', // round 60 (f): « domestique standard » read as any home oven, the pizza oven's « traditionnel » as this one
    emoji: '🏠',
    image: '/images/approved/equipment-v2/home-oven-standard.webp',
    desc: 'Best for thicker styles.',
    descFr: 'Idéal pour pizzas généreuses.',
    hydrationDelta: 4,
    forceOil: null,
    forceSugar: null,
    // 45 min (20 Nov 2026, retention round 5): a tray at the oven's maximum took the first bake's
    // 30 min and gave pale bases; the oven reaches temperature in ~15–20 min, the tray and the
    // oven walls need longer to hold heat through a launch.
    preheatMin: 45,
  },
  electric_pizza: {
    name: 'Electric pizza oven',
    nameFr: 'Four électrique à pizza',
    emoji: '⚡',
    image: '/images/approved/equipment-v2/electric-pizza-oven-v3.webp',
    desc: '400°C, easy to control.',
    descFr: '400 °C, facile à contrôler.',
    hydrationDelta: -1,
    forceOil: 0,
    forceSugar: 0,
    preheatMin: 30,
  },
} as const;

// ── BREAD OVEN TYPES ──────────────────────
export const BREAD_OVEN_TYPES = {
  griddle: {
    name: 'Heavy pan / griddle', nameFr: 'Poêle épaisse / plancha', emoji: '🍳',
    desc: 'For soft flatbreads cooked on the hob.', descFr: 'Pour les pains plats cuits sur le feu.',
    hydrationDelta: 0, forceOil: null, forceSugar: null, preheatMin: 5,
    image: '/images/approved/equipment-v2/griddle.webp',
  },
  wood_fired: {
    name: 'Wood-fired oven',
    nameFr: 'Four à bois',
    emoji: '🔥',
    desc: 'Exceptional crust, natural steam.',
    descFr: 'Croûte exceptionnelle, vapeur naturelle.',
    hydrationDelta: 0,
    forceOil: null,
    forceSugar: null,
    preheatMin: 45,
    image: '/images/approved/equipment-v2/masonry-oven.webp',
  },
  dutch_oven: {
    name: 'Dutch oven / Combo cooker',
    nameFr: 'Cocotte en fonte',
    emoji: '🫕',
    desc: 'Perfect steam, open crumb.',
    descFr: 'Vapeur parfaite, mie ouverte.',
    hydrationDelta: 2,
    forceOil: null,
    forceSugar: null,
    preheatMin: 45,
    image: '/images/approved/equipment-v2/dutch-oven.webp',
  },
  home_oven_stone_bread: {
    name: 'Home oven + stone/steel',
    nameFr: 'Four + pierre ou acier',
    emoji: '🪨',
    desc: 'Great for baguettes and batards.',
    descFr: 'Idéal baguettes et bâtards.',
    hydrationDelta: 2,
    forceOil: null,
    forceSugar: null,
    preheatMin: 45,
    image: '/images/approved/equipment-v2/home-oven-stone.webp',
  },
  steam_oven: {
    name: 'Steam oven',
    nameFr: 'Four vapeur',
    emoji: '💨',
    desc: 'Professional results every time.',
    descFr: 'Résultats professionnels garantis.',
    hydrationDelta: 3,
    forceOil: null,
    forceSugar: null,
    preheatMin: 30,
    image: '/images/approved/equipment-v2/steam-oven.webp',
  },
  standard_bread: {
    name: 'Standard home oven',
    nameFr: 'Four de cuisine', // round 60 (f): « domestique standard » read as any home oven, the pizza oven's « traditionnel » as this one
    emoji: '🏠',
    desc: 'Best for enriched breads.',
    descFr: 'Idéal pour pains enrichis.',
    hydrationDelta: 3,
    forceOil: null,
    forceSugar: null,
    preheatMin: 20,
    image: '/images/approved/equipment-v2/home-oven-standard.webp',
  },
} as const;

// ── MIXER TYPES ───────────────────────────
export const MIXER_TYPES = {
  stand: {
    name: 'Stand Mixer',
    nameFr: 'Robot pâtissier',
    emoji: '⚙️',
    image: '/images/approved/equipment-v2/stand-mixer.webp',
    desc: 'KitchenAid, Kenwood, Bosch',
    descFr: 'KitchenAid, Kenwood, Bosch',
    maxHydration: 72,
    kneadMin: 8,
    // Mixing heat, as a RATE in °C of dough temperature per minute of mixing.
    // The rise is this times kneadMin, so the app's own mixing instruction is
    // what sets it — mixing time is the dominant variable, and a rate cannot
    // be mistaken for a "friction factor" the way a bare number could.
    //
    // Rates triangulated across sources, all converted to a true rise first
    // (published FF is stated for the classic formula, where FF / N is the
    // real rise):
    //   King Arthur   stand 7 min, FF 22-24°F -> 0.58-0.63    hand 8 min, FF 6-8°F -> 0.14-0.19
    //   Hamelman      most mixers, FF 24-28°F -> 0.63-0.74
    //   Modernist     6-9°C over a ~10 min mix -> 0.60-0.90
    //   henzwell      planetary 0.69-1.04, spiral 0.42-0.63 (spiral is gentler per minute)
    //   Perfect Loaf  Ooni spiral -> 0.65-0.74
    // Migoya's 2°C/min is excluded as an outlier against six other sources.
    //
    // Spiral reads hotter than stand overall only because we prescribe a
    // 14-minute spiral mix against 8 minutes for a stand mixer.
    //
    // ── Checked against the industrial literature, Aug 2026. No change. ──
    // The field measures mixing work as SPECIFIC MECHANICAL ENERGY in kJ/kg,
    // and since heat capacity is also per kg, the temperature rise is
    // INDEPENDENT OF BATCH MASS. A rate x minutes model is therefore the right
    // shape; scaling the rise by dough weight would be wrong. Under 3% of the
    // work goes into gluten, the rest becomes heat, so friction really is
    // nearly all of it.
    //
    // Converting the rates below at 62% hydration (dough cp 2711 J/kg.K,
    // against 2750 published) gives:
    //   hand      4.3 kJ/kg   4 folds
    //   stand    13.0 kJ/kg   2 folds
    //   spiral   20.9 kJ/kg   1 fold
    //   no-knead  0           4 folds
    // Monotonic: the more work the machine does, the fewer folds finish the
    // job. Spiral at 20.9 sits on the published threshold for full development
    // of a standard flour (18 kJ/kg) and is the one that needs a single fold.
    // Modernist's only measured point — Neapolitan, stand, 21C water, stated
    // 27C final dough temperature — is 16.3 kJ/kg, between our stand and
    // spiral. Independent check: the Tweedy industrial mixer's published
    // 1.22e7 J into 300 kg predicts 14.8C against a reported 15-16C.
    //
    // So "stand looks low against 18 kJ/kg" is not a fault: our mixers stop
    // short of full development ON PURPOSE and the folds field finishes it.
    //
    // What is genuinely missing is a STYLE axis. kneadMin is flat per mixer,
    // and Modernist publishes times per style: stand wants 10 min thin-crust,
    // 11 Neapolitan, 15 New York, ~20 al taglio against our 8. Those differ
    // because the development ENDPOINT differs — al taglio leaves the mixer at
    // medium development and finishes with folds during bulk, which is why its
    // rise is half Neapolitan's. Fixing that means SME per style, and it moves
    // kneadMin, which also sets fermStart and the Timeline. Not a constant tweak.
    //
    // Hydration enters only through cp and is small: 80% hydration lowers the
    // rise about 5% against 62%. Real, but below the noise in these rates.
    frictionRiseCPerMin: 0.60,
    folds: 2,
    maxDoughG: 1500,
    instructions: 'Speed 1 for 2 min to combine, Speed 2 for 6–8 min until dough clears the bowl.',
  },
  hand: {
    name: 'By Hand',
    nameFr: 'À la main',
    emoji: '🤲',
    image: '/images/approved/equipment-v2/hand-kneading.webp',
    desc: 'Classic technique',
    descFr: 'Technique classique',
    maxHydration: 70,
    kneadMin: 10,
    frictionRiseCPerMin: 0.16,   // King Arthur, 8 min hand knead
    folds: 4,
    maxDoughG: 1500,
    instructions: 'Mix until shaggy, rest 20 min (autolyse), then knead 8–10 min until smooth and elastic. Dough passes windowpane test.',
  },
  no_knead: {
    name: 'No-Knead',
    nameFr: 'Sans pétrissage',
    emoji: '⏰',
    image: '/images/approved/equipment-v2/no-knead.webp',
    // Round 63 (item 7): the description names its folds ("Time does the work" read as no work at all).
    desc: 'A short mix, then time and a few folds',
    descFr: 'Mélange bref, puis du temps et quelques rabats',
    maxHydration: 100,
    kneadMin: 0,
    frictionRiseCPerMin: 0,      // a brief stir develops nothing and heats nothing
    folds: 4,
    maxDoughG: 3000,
    instructions: 'Mix just until no dry flour remains (~2 min). Time and stretch & folds develop the gluten.',
  },
  spiral: {
    name: 'Spiral Mixer',
    nameFr: 'Pétrin spirale',
    emoji: '🌀',
    image: '/images/approved/equipment-v2/spiral-mixer-v3.webp',
    desc: 'Ooni Halo, Famag, Sunmix',
    descFr: 'Ooni Halo, Famag, Sunmix',
    maxHydration: 100,
    kneadMin: 14,
    frictionRiseCPerMin: 0.55,   // gentler per minute than a planetary
    folds: 1,
    maxDoughG: 5000,
    instructions: '1st speed 3 min, 2nd speed 5–7 min. Handles high hydration effortlessly. In hot kitchens (≥26°C): add ice cubes directly into the mixing bowl with the water — the breaker bar will break them down as mixing progresses. This is the professional technique used in pizzerias in warm climates. Aim for roughly 20–30% ice by weight of your total water. For other mixers use ice-cold water only — ice cubes can damage stand mixer hooks.',
  },
} as const;

// ── MIXING TIME BY STYLE ──────────────────
// kneadMin in MIXER_TYPES is flat per mixer. Modernist Pizza publishes mixing
// times PER STYLE, and the spread is large — a stand mixer's total, read off
// the Machine Mixing Options pages:
//
//   Detroit-style (our `pan`)      6 min   p84
//   Thin-crust                    10 min   p35
//   Neapolitan                    11 min   p47
//   New York                      15 min   p54
//   High-hydration al taglio     ~20 min   p77  (+ a 30 min autolyse mid-mix)
//
// against our flat 8 for everything. So bulk fermentation currently starts up
// to twelve minutes early on a New York dough and two minutes late on a pan.
//
// ONLY the stand-mixer column transfers. Every spiral, fork and diving-arm
// time in the book assumes at least 8 kg of dough — five times our spiral cap
// and eight times our stand cap — and the book states plainly that a larger
// yield takes longer to mix. For the other mixers we keep their own character
// and carry across only the RELATIVE difference between styles, normalised to
// Neapolitan, which is the one style whose temperature rise is also published.
//
// Deliberately NOT used for friction. See mixerFrictionRiseC in utils.ts.
const STAND_MIX_REFERENCE_MIN = 11;   // Neapolitan, p47

//
// Bread comes from Modernist Bread Vol. 6, same method — stand-mixer column
// only, active mixing minutes, autolyse excluded:
//
//   Country-Style Bread (our pain_campagne)   7 min   p105
//   Sourdough master    (our pain_levain)     7 min   p80
//   French Lean Bread   (our baguette)       14 min   p61
//
// The lean bread is double the other two because its final mix carries a long
// 8-minute low-speed phase after the autolyse, where the country and sourdough
// doughs go straight to 4-5 min on medium. Both books repeat the same warning
// about the big machines — "larger quantities of dough will take longer to
// mix", spiral multiplied by at least 8 — which is why only this column is
// used.
//
// NOT LISTED, and deliberately so: pain_complet, pain_seigle, fougasse,
// brioche, pain_mie, pain_viennois. Rye wants less mixing than wheat and the
// enriched doughs want considerably more to take the butter, so guessing a
// number from the wheat breads would be wrong in both directions. They fall
// through to the mixer's base until their pages are read.
export const STYLE_STAND_MIX_MIN: Record<string, number> = {
  // Pizza — Modernist Pizza Vol. 4
  pan:           6,
  neapolitan:   11,
  sourdough:    11,   // no separate table; the closest published dough
  pizza_romana: 20,
  roman:        20,
  newyork:      15,
  // Bread — Modernist Bread Vol. 6
  pain_campagne: 7,
  pain_levain:   7,
  baguette:     14,
};

// ── AUTOLYSE ──────────────────────────────
// A rest between the initial and final mix, so the flour hydrates and the
// gluten begins to organise without work. Its published purpose is to REDUCE
// mixing time, which is why the Bake Guide has always prescribed one for hand
// mixing: less kneading for the same development.
//
// ONE number, 30 min. The literature is a plateau, not a peak — 20-30 min for
// refined flour, "more time won't hurt the dough" (Modernist Bread), "it
// doesn't really matter as long as it is more than 20". A per-style table
// would be false precision, and 30 sits on the scheduler's 15-minute grid.
//
// WHO GETS ONE, and why the list is short:
//  - The three bread styles whose Modernist mixing times we adopted. Those
//    times (7 min country and sourdough, 14 min lean) are measured WITH an
//    autolyse in the method — without the rest the dough is not hydrated and
//    those minutes do not develop it. The rest is not optional garnish, it is
//    what makes the number true.
//  - Hand mixing of any style, which is the rule the Bake Guide already had.
//
// EXCLUDED, each for a reason rather than for lack of data:
//  - Rye (pain_seigle). Autolyse above ~30% rye degrades the dough; the rye
//    should go in after. This is a no, not an omission.
//  - Whole grain (pain_complet). Bran and germ want up to two hours, so the
//    flat 30 would be wrong in the other direction.
//  - Enriched (brioche, pain_mie, pain_viennois) — pages not read.
//  - Machine-mixed pizza. A short autolyse "has virtually no impact on the
//    final characteristics of the pizza" (PizzaBlab), and Modernist Pizza
//    prescribes one for al taglio alone.
//  - No-knead, which develops by time already.
export const AUTOLYSE_MIN = 30;

/** Wheat sourdough: flour/water rest BEFORE the canonical starter/mixing time.
 * Two minutes to combine, then 30 passive minutes. Do not move the levain peak.
 * Reference: kingarthurbaking.com/blog/2017/09/29/autolyse-sourdough
 * Rye bread and no-knead retain their own protocols. */
export function preMixAutolyseMinFor(mixerType: keyof typeof MIXER_TYPES, styleKey?: string): number {
  return styleKey === 'pain_levain' && mixerType !== 'no_knead' ? AUTOLYSE_MIN : 0;
}

const AUTOLYSE_STYLES = new Set(['pain_campagne', 'pain_levain', 'baguette']);
// Never, on any mixer. Rye degrades with a rest; the flour goes in after.
// Pain au seigle (30 % rye) sits at the edge of that range: no rest either.
const AUTOLYSE_NEVER = new Set(['pain_seigle', 'pain_au_seigle']);

/** Minutes of autolyse between the initial and final mix. 0 when there is none. */
export function autolyseMinFor(mixerType: keyof typeof MIXER_TYPES, styleKey?: string): number {
  if (styleKey && getBreadProtocol(styleKey) && !['focaccia', 'ciabatta'].includes(styleKey)) return 0;
  if (mixerType === 'no_knead') return 0;
  // Rye first, and before the hand-mixing rule: an autolyse in a rye dough is
  // harmful, not merely unhelpful, so it must not arrive through a mixer path.
  if (styleKey && AUTOLYSE_NEVER.has(styleKey)) return 0;
  if (styleKey && AUTOLYSE_STYLES.has(styleKey)) return AUTOLYSE_MIN;
  return mixerType === 'hand' ? AUTOLYSE_MIN : 0;
}

/** Round 70 (2): minutes between two mixer batches (scrape the bowl, weigh and load the next): two batches of
 *  8 min kneading were given 15 min. One batch has none, so one-batch plans are unchanged. */
export const BATCH_CHANGEOVER_MIN = 5;
/** A machine's bowl is emptied and reloaded between batches; hand halves need no such turnover. */
const changeover = (mixerType: keyof typeof MIXER_TYPES) => mixerType === 'stand' || mixerType === 'spiral';
/** One batch's slot in the mixing window: its kneading, its rest and, with several batches, the changeover. */
export function batchSlotMin(mixerType: keyof typeof MIXER_TYPES, styleKey: string | undefined, batches: number): number {
  return kneadMinFor(mixerType, styleKey) + autolyseMinFor(mixerType, styleKey) + (batches > 1 && changeover(mixerType) ? BATCH_CHANGEOVER_MIN : 0);
}
/** The whole mixing window: every batch's slot, the last without a changeover (the rise starts as it ends). */
export function mixWindowMinFor(mixerType: keyof typeof MIXER_TYPES, styleKey: string | undefined, batches: number): number {
  return batchSlotMin(mixerType, styleKey, batches) * batches - (batches > 1 && changeover(mixerType) ? BATCH_CHANGEOVER_MIN : 0);
}

/** Hand kneading for butter-enriched doughs: brioche (50 % butter, added in
 * stages) about 25 min, pain de mie (8 % butter) about 15 min. */
const HAND_KNEAD_ENRICHED_MIN: Record<string, number> = { brioche: 25, pain_mie: 15, pain_viennois: 15 };

/**
 * Elapsed mixing minutes for a style on a given mixer.
 *
 * Stand mixer with a published time uses it directly. Every other mixer keeps
 * its own base and is scaled by the style's ratio to Neapolitan, because the
 * book's times for those machines are at batch sizes we do not support.
 *
 * Bread styles have no published table and fall through to the mixer's base —
 * the honest answer until a bread source exists. Do not guess one in.
 */
export function kneadMinFor(mixerType: keyof typeof MIXER_TYPES, styleKey?: string): number {
  if (styleKey === 'piadina') return mixerType === 'hand' ? 5 : 3;
  // Butter goes into these doughs in stages, after the dough has gained
  // strength: by hand that takes far longer than a lean dough's 10 minutes.
  if (mixerType === 'hand' && styleKey && HAND_KNEAD_ENRICHED_MIN[styleKey]) return HAND_KNEAD_ENRICHED_MIN[styleKey];
  // Round 131 (Paul: 15 min on the plan for weighing, developing and 226 g of butter): Joy of Baking 20–25 min in a stand
  // mixer, King Arthur 7–10 min before the butter, then each piece worked in, RecipeTin Eats 35 min.
  if (styleKey === 'brioche' && mixerType === 'stand') return 20;
  if (styleKey === 'brioche' && mixerType === 'spiral') return 15;
  const base = MIXER_TYPES[mixerType]?.kneadMin ?? 10;
  if (base === 0) return 0;                       // no-knead stays no-knead
  const published = styleKey ? STYLE_STAND_MIX_MIN[styleKey] : undefined;
  if (published === undefined) return base;
  if (mixerType === 'stand') return published;
  return Math.round(base * (published / STAND_MIX_REFERENCE_MIN));
}

// ── YEAST TYPES ───────────────────────────
export const YEAST_TYPES = {
  instant: {
    name: 'Instant Dry',
    nameFr: 'Levure Sèche Instantanée',
    shortName: 'IDY',
    shortNameFr: 'LSI',
    emoji: '🟡',
    image: '/images/approved/leavening-v2/instant.webp',
    also: 'Rapid rise, Fast action, Easy bake',
    form: 'Fine powder or tiny granules',
    color: 'Light beige/cream',
    usage: 'Add directly to flour — no proofing needed',
    shelfLife: '1–2 years sealed',
    conversion: 1.00,
    commonIn: 'Europe, professional baking',
  },
  active_dry: {
    name: 'Active Dry',
    nameFr: 'Levure Sèche Active',
    shortName: 'ADY',
    shortNameFr: 'LSA',
    emoji: '🟤',
    image: '/images/approved/leavening-v2/active-dry.webp',
    also: 'Traditional yeast, Dry yeast',
    form: 'Larger brown granules',
    color: 'Tan/brown',
    usage: 'Dissolve in warm water (38–43°C) for 5–10 min before adding to flour',
    shelfLife: '1 year sealed',
    conversion: 1.33,
    commonIn: 'USA, widely available',
  },
  fresh: {
    name: 'Fresh Yeast',
    nameFr: 'Levure Fraîche',
    shortName: 'Fresh',
    shortNameFr: 'Fraîche',
    emoji: '🧱',
    image: '/images/approved/leavening-v2/fresh.webp',
    also: 'Cake yeast, Compressed yeast',
    form: 'Soft block, crumbly',
    color: 'Beige/grey, slightly moist',
    usage: 'Crumble directly into dough or dissolve in water',
    shelfLife: '1–2 weeks refrigerated',
    conversion: 3.00,
    commonIn: 'Professional bakeries, Europe',
  },
  sourdough: {
    name: 'Sourdough Starter',
    nameFr: 'Levain',
    shortName: 'Starter',
    shortNameFr: 'Levain',
    emoji: '🫙',
    image: '/images/approved/leavening-v2/starter.webp',
    also: 'Levain, Wild yeast',
    form: 'Thick paste or liquid',
    color: 'Off-white to grey',
    usage: 'Feed 4–12h before use. Use at peak activity.',
    shelfLife: 'Indefinite if maintained',
    conversion: 0,
    commonIn: 'Artisan baking worldwide',
  },
} as const;

// ── FLOUR DATA ────────────────────────────
export const FLOUR_DATA = {
  pizza00: {
    name: 'Pizza flour 00',
    nameFr: 'Farine à pizza 00',
    w: 250,
    protein: 12.5,
    hydrationBase: 62,
    hydrationDelta: 0,
    fermTolerance: 1.0,
    absorbency: 1.0,
  },
  strong00: {
    name: 'Strong 00 W270+',
    nameFr: 'Farine 00 forte W270+',
    w: 300,
    protein: 13.5,
    hydrationBase: 65,
    hydrationDelta: +2,
    fermTolerance: 1.2,
    absorbency: 1.05,
  },
  bread: {
    // Round 48 (10): English readers know "bread flour"; T65 is the French type (kept in French).
    name: 'Bread flour',
    nameFr: 'Farine à pain / T65',
    w: 200,
    protein: 11.5,
    hydrationBase: 65,
    hydrationDelta: +1,
    fermTolerance: 0.9,
    absorbency: 1.02,
  },
  allpurpose: {
    name: 'All-purpose / T55',
    nameFr: 'Farine tout usage / T55',
    w: 130,
    protein: 10.0,
    hydrationBase: 60,
    hydrationDelta: -2,
    fermTolerance: 0.75,
    absorbency: 0.97,
  },
  semolina: {
    name: 'Semolina / Semola rimacinata',
    nameFr: 'Semoule fine / Semola',
    w: 180,
    protein: 12.0,
    hydrationBase: 60,
    hydrationDelta: -1,
    fermTolerance: 0.85,
    absorbency: 0.95,
  },
  wholemeal: {
    name: 'Wholemeal / T110',
    nameFr: 'Farine complète / T110',
    w: 160,
    protein: 13.0,
    hydrationBase: 72,
    hydrationDelta: +4,
    fermTolerance: 0.8,
    absorbency: 1.10,
  },
  rye: {
    name: 'Rye / T130',
    nameFr: 'Seigle / T130',
    w: 120,
    protein: 8.0,
    hydrationBase: 75,
    hydrationDelta: +6,
    fermTolerance: 0.7,
    absorbency: 1.15,
  },
  manitoba: {
    name: 'Manitoba',
    nameFr: 'Manitoba',
    w: 360,
    protein: 14.0,
    hydrationBase: 68,
    hydrationDelta: +3,
    fermTolerance: 1.35,
    absorbency: 1.12,
  },
} as const;

export type FlourKey = keyof typeof FLOUR_DATA;

// ── FLOUR BRANDS ──────────────────────────
const FLOUR_BRANDS = {
  caputo: {
    name: 'Caputo',
    logo: '🔵',
    products: [
      { name: 'Pizzeria', w: 260, protein: 12.5, desc: 'Blue bag — most common, 24-48h' },
      { name: 'Cuoco', w: 300, protein: 13.0, desc: 'Red bag — strong, 48-72h' },
      { name: 'Nuvola', w: 270, protein: 12.5, desc: 'Light airy cornicione' },
      { name: 'Saccorosso', w: 330, protein: 13.5, desc: 'Professional, 72h+' },
    ],
  },
  stagioni: {
    name: '5 Stagioni',
    logo: '⭐',
    products: [
      { name: 'Pizza', w: 270, protein: 12.5, desc: 'Classic — 24-48h' },
      { name: 'Napoletana', w: 290, protein: 13.0, desc: 'Long ferment — 48-72h' },
      { name: 'Gold', w: 380, protein: 14.0, desc: 'Professional — 72h+' },
    ],
  },
} as const;

type BrandKey = keyof typeof FLOUR_BRANDS;

// ── PREFERMENT TYPES ──────────────────────
export const PREFERMENT_TYPES = {
  none: {
    name: 'Direct',
    nameFr: 'Direct',
    emoji: '⚡',
    image: '/preferment-direct.webp',
    desc: 'No preferment — mix everything together.',
    descFr: 'Sans pré-ferment — tout mélanger directement.',
    flourPct: 0,
    hydration: 0,
    yeastPct: 0,
    fermentHours: 0,
    fermentTemp: 0,
    cold: false,
    yeastReduction: 0,
    flavourNote: '',
    bestFor: [] as string[],
    flourPctMin: 0, flourPctMax: 0, flourPctStep: 0,
  },
  poolish: {
    name: 'Poolish',
    nameFr: 'Poolish',
    emoji: '🏺',
    image: '/preferment-poolish.webp',
    desc: 'Extensible dough; mix it the evening before.',
    descFr: 'Pâte plus extensible ; à préparer la veille au soir.',
    flourPct: 50,
    hydration: 100,
    yeastPct: 0.2,
    fermentHoursMin: 8,
    fermentHoursMax: 16,
    fermentTemp: 20,
    cold: false,
    yeastReduction: 0.30,
    flavourNote: 'Extensible, open crumb, mild tang.',
    flavourNoteFr: 'Pâte extensible, mie ouverte, légèrement acidulé.',
    bestFor: ['baguette', 'newyork', 'roman', 'contemporary'] as string[],
    flourPctMin: 30, flourPctMax: 70, flourPctStep: 10,
  },
  biga: {
    name: 'Biga',
    nameFr: 'Biga',
    emoji: '🧱',
    image: '/preferment-biga.webp',
    desc: 'Structure; holds at its peak longer.',
    descFr: 'De la structure, et elle tient plus longtemps à son pic.',
    flourPct: 45,
    hydration: 45,
    yeastPct: 0.5,
    fermentHoursMin: 16,
    fermentHoursMax: 48,
    fermentTemp: 4,
    cold: true,
    yeastReduction: 0.40,
    flavourNote: 'Strong structure, complex flavour, ideal for high hydration.',
    flavourNoteFr: 'Structure forte, saveur complexe, idéal pour haute hydratation.',
    bestFor: ['roman', 'newyork', 'pain_campagne'] as string[],
    flourPctMin: 25, flourPctMax: 60, flourPctStep: 5,
  },
  levain: {
    name: 'Levain / Sourdough',
    nameFr: 'Levain',
    emoji: '🫙',
    image: '',
    desc: 'Wild yeast preferment. Deep flavour, better digestibility.',
    descFr: 'Pré-ferment au levain naturel. Saveur profonde, meilleure digestibilité.',
    flourPct: 20,
    hydration: 100,
    yeastPct: 0,
    fermentHoursMin: 4,
    fermentHoursMax: 12,
    fermentTemp: 24,
    cold: false,
    yeastReduction: 1.0,
    flavourNote: 'Tangy, digestible, unique wild yeast character.',
    flavourNoteFr: 'Acidulé, digestible, caractère unique du levain naturel.',
    bestFor: ['neapolitan', 'pain_levain', 'pain_seigle', 'baguette'] as string[],
    flourPctMin: 15, flourPctMax: 30, flourPctStep: 5,
  },
} as const;

export type PrefermentType = keyof typeof PREFERMENT_TYPES;

/** The share of the flour a poolish or biga takes by default, and the range the baker may set (Custom). Round 59
 *  (owner): the contemporary Neapolitan's poolish starts at 30 % within 10–50 % (Dissapore citing Giorilli: about a
 *  third of the flour; Forkish via Ooni: 30–50 %; Gozney's canotto 10 %); every other dough 20 % within 10–60 %. */
export function prefermentFlourPctFor(styleKey: string | null | undefined, type: PrefermentType): { suggested: number; min: number; max: number } {
  if (styleKey === 'contemporary' && type === 'poolish') return { suggested: 30, min: 10, max: 50 };
  return { suggested: 20, min: 10, max: 60 };
}

/** Round 159 (owner, 3 Jan 2027; the 2 Jan audit: 60 % poolish in a 55 % dough left −5 % water for the final mix): a poolish
 *  holds its flour's weight in water and a biga 45 %, out of the dough's own water. At least this much (% of the whole flour)
 *  stays for the final mix, so that its salt dissolves: water takes about 36 g of salt per 100 g, so 2.5–3 % salt needs 7–8 %. */
export const FINAL_MIX_WATER_PCT = 8;
/** The largest share of the flour a poolish or biga can take in a dough of this hydration, in whole points. */
export function maxPrefermentPct(type: PrefermentType, hydrationPct: number): number {
  const own = PREFERMENT_TYPES[type].hydration;
  return own > 0 && Number.isFinite(hydrationPct) ? Math.max(0, Math.min(100, Math.floor((hydrationPct - FINAL_MIX_WATER_PCT) / own * 100 + 1e-6))) : 100;
}

// ── Preferment yeast (the engine's one yeast model, app/utils/yeastModel.ts) ─────
const YEAST_MIN_PCT_PREF = 0.05;
/** Same product ceiling as a direct dough (utils.ts): a short fridge biga would otherwise ask for 2–3 %. */
const YEAST_MAX_PCT_PREF = 1.5;

// ── Biga storage (21 Nov 2026, owner decision D1) ─────────────────────────────
// A biga ripens either in the fridge (the planner's long biga) or at a cool room
// temperature: Giorilli's classic biga, codified in Italian professional teaching —
// 16 h at 18–20 °C with ~1 % fresh yeast on the biga flour and 44–45 % water
// (dissapore.com "Cos'è la biga", citing Giorilli; Zaghini, scattidigusto.it
// "Le 10 regole per preparare la biga vincente": short biga 16 h, ideal maturation
// 18–19 °C, long biga 24 h at 4 °C + 24 h at 18–20 °C with the same 1 % yeast).
// The app models the cool spot at 18 °C (or the kitchen when it is cooler) and
// allows 12–20 h around the classic 16 h; the yeast model doses it with the biga
// medium M on that path. One window per storage, used by the planner, an entered
// biga yeast, the recipe and every text (S5): fridge 24–58 h aimed at 48 (the
// planner's band since the fridge biga was introduced: Modernist Pizza's 24–48 h
// standard + its 10 h plateau), cool spot 12–20 h aimed at 16.
export type BigaStorage = 'auto' | 'fridge' | 'cool';
export const BIGA_COOL_C = 18;
/** In 'auto', the cool spot is considered only in a kitchen this cool or cooler (°C). */
export const BIGA_COOL_OFFER_MAX_KITCHEN_C = 20;
export const BIGA_WINDOWS = {
  fridge: { min: 24, max: 58, aim: 48 },
  cool: { min: 12, max: 20, aim: 16 },
} as const;
export function bigaWindow(inFridge: boolean): { min: number; max: number; aim: number } {
  return inFridge ? BIGA_WINDOWS.fridge : BIGA_WINDOWS.cool;
}
/** The temperature a cool-spot biga sits at: 18 °C, or the kitchen when it is cooler. */
export function bigaCoolTempC(kitchenTemp: number): number {
  return Math.min(kitchenTemp, BIGA_COOL_C);
}
/** Whether the planner may put the biga in a cool spot: the baker chose it, or 'auto' in a cool kitchen. */
export function bigaCoolOffered(storage: BigaStorage | undefined, kitchenTemp: number): boolean {
  return storage === 'cool' || ((storage ?? 'auto') === 'auto' && kitchenTemp <= BIGA_COOL_OFFER_MAX_KITCHEN_C);
}
/** The professional bigas (Giorilli, Zaghini, Modernist) carry about twice the yeast the fitted biga
 * medium asks for a ripe biga at the mix (docs/YEAST-MODEL.md §8.5: professional-only M_b 3.2 against
 * the fitted 1.55), and Zaghini uses the same 1 % for a 16 h and a 48 h biga: a stiff biga holds.
 * An entered cool-spot biga yeast is therefore ready from the window where it ripens to the one where
 * it is 3.2 / 1.55 of the model's need. */
export const BIGA_COOL_HOLD = 3.2 / 1.55;

/** A preferment's temperature path: made at the kitchen temperature, then either
 * at room temperature (chilled for `cooldownH` before the mix in a warm kitchen)
 * or in the fridge (out for `warmupH` before the mix). */
export function prefermentPath(hours: number, inFridge: boolean, kitchenTemp: number, fridgeTemp: number,
  massG: number, hydrationPct: number, conditioning: { warmupH?: number; cooldownH?: number } = {}): PathResult {
  const tauH = thermalTauH(massG, hydrationPct);
  const H = Math.max(0, hours);
  if (inFridge) {
    const warm = Math.min(H, Math.max(0, conditioning.warmupH ?? 0));
    return pathHeq(kitchenTemp, [{ hours: H - warm, envC: fridgeTemp, tauH }, { hours: warm, envC: kitchenTemp, tauH }]);
  }
  const chill = Math.min(H, Math.max(0, conditioning.cooldownH ?? 0));
  return pathHeq(kitchenTemp, [{ hours: H - chill, envC: kitchenTemp, tauH }, { hours: chill, envC: fridgeTemp, tauH }]);
}

/** What is weighed into the final dough (rounds 151 and 153, owner, 2 Jan 2027: "biga yeast should be part of the total",
 *  then the poolish's). The preferment's yeast is part of the dough's whole need: the final dough gets the rest, and nothing
 *  when the rest is inside the 10 % readiness band. Both amounts keep their own path (kitchen, fridge, hours), so the split
 *  follows the style, the climate and the plan. Until 19 Nov 2026 it was so; the yeast model of 20 Nov added the whole need
 *  on top, read from Modernist's poolish doughs, whose poolish holds only about 3 % of the yeast (docs/YEAST-MODEL.md §6). */
export function finalDoughYeast(needG: number, prefG: number): number {
  const rest = needG - prefG;
  return rest < needG * 0.1 ? 0 : rest;
}
/** A preferment already made: what was weighed stays, and the final dough is dosed beside it. */
export function withMadeYeast<T extends { prefYeastGrams: number; prefYeastGramsIDY: number; finalYeastGrams?: number; finalYeastGramsIDY?: number }>(next: T, made: { prefYeastGrams: number; prefYeastGramsIDY: number }, need: { grams: number; convertedGrams: number } | null | undefined): T {
  const kept = { ...next, prefYeastGrams: made.prefYeastGrams, prefYeastGramsIDY: made.prefYeastGramsIDY };
  return need && next.finalYeastGrams !== undefined
    ? { ...kept, finalYeastGrams: finalDoughYeast(need.convertedGrams, made.prefYeastGrams), finalYeastGramsIDY: finalDoughYeast(need.grams, made.prefYeastGramsIDY) } : kept;
}

export function computePrefermentRecipe(
  prefermentType: PrefermentType,
  totalFlourGrams: number,
  totalWaterGrams: number,
  kitchenTemp?: number,       // default 22 (standard temperate)
  fridgeTemp?: number,        // default 4
  prefGoesInFridge?: boolean, // default false for poolish, true for biga
  flourPctOverride?: number,
  yeastType?: string,         // for output conversion (default 'instant' = IDY)
  actualFermentH?: number,    // baker's REAL planned window (from scheduler) — yeast calibrated to it
  nTargetGramsIDY?: number,   // the final dough's own yeast: the direct-dough need of the dough's path (IDY grams)
  conditioning?: { warmupH?: number; cooldownH?: number }, // warm-up after the fridge / chill before the mix (h)
  idyPctOverride?: number,    // baker-entered preferment yeast, IDY % of the preferment flour (Custom, round 7); the plan is timed by it
): {
  prefFlour: number;
  prefWater: number;
  prefYeastGrams: number;
  prefYeastGramsIDY: number;
  prefYeastType: string;
  finalFlour: number;
  finalWater: number;
  fermentHoursMin: number;
  fermentHoursMax: number;
  cold: boolean;
  schedule: string;
  scheduleFr: string;
  finalYeastGrams?: number;
  finalYeastGramsIDY?: number;
  pastPeak?: boolean;
} | null {
  if (prefermentType === 'none') return null;
  const p = PREFERMENT_TYPES[prefermentType];

  const flourPct = Math.min(flourPctOverride ?? p.flourPct, prefermentType === 'levain' || totalFlourGrams <= 0 ? 100 : maxPrefermentPct(prefermentType, totalWaterGrams / totalFlourGrams * 100));
  const prefFlour = Math.round(totalFlourGrams * flourPct / 100);
  const prefWater = Math.round(prefFlour * p.hydration / 100);
  const finalFlour = totalFlourGrams - prefFlour;

  // Climate-aware preferment yeast calibrated to the preferment's own fermentation window
  const effectiveKT = kitchenTemp ?? 22;
  const effectiveFT = fridgeTemp ?? 4;
  // A biga is in the fridge unless the plan put it in a cool spot (prefGoesInFridge false, D1).
  const isInFridge = prefermentType === 'biga' ? (prefGoesInFridge ?? true) : (prefGoesInFridge ?? false);

  // Calibrate yeast to the baker's ACTUAL planned window when the scheduler
  // provides it — a 20h biga needs more yeast than a 48h one. Falls back to
  // the scientific optimum per type. Clamped to each type's viable range so a
  // dragged/degenerate offset can't produce absurd yeast amounts.
  let prefFermentH: number;
  if (prefermentType === 'biga') {
    const w = bigaWindow(isInFridge);
    prefFermentH = actualFermentH !== undefined && actualFermentH > 0
      ? Math.max(w.min, Math.min(w.max, actualFermentH))
      : w.aim;
  } else if (isInFridge) {
    prefFermentH = actualFermentH !== undefined && actualFermentH > 0
      ? Math.max(6, Math.min(24, actualFermentH))
      : 18; // fridge poolish optimal peak
  } else if (actualFermentH !== undefined && actualFermentH > 0) {
    // RT poolish: calibrate to the real planned window (clamped to viable RT range)
    prefFermentH = Math.max(2, Math.min(16, actualFermentH));
  } else {
    // RT poolish peak hours, temp-dependent
    if (effectiveKT >= 32)      prefFermentH = 3;
    else if (effectiveKT >= 30) prefFermentH = 4;
    else if (effectiveKT >= 28) prefFermentH = 5;
    else if (effectiveKT >= 26) prefFermentH = 7;
    else if (effectiveKT >= 24) prefFermentH = 9;
    else if (effectiveKT >= 22) prefFermentH = 11;
    else                        prefFermentH = 14;
  }

  // ── Peak-ripening dose (yeast model, ripe endpoint) ───────────────────
  // dose = A · M · Heq^(−b) of the preferment's own flour over its own
  // temperature path; M is the poolish or biga medium factor fitted to
  // MP4 KM p. 2, MB6 KM pp. 19–22 and the other preferment tables
  // (docs/YEAST-MODEL.md). It replaced ÷3.1 / ×1.65 / ×2.2 on Craig's laws.
  const medium = prefermentType === 'biga' ? 'biga' as const : 'poolish' as const;
  const prefHydPct = p.hydration;
  // A cool-spot biga sits at bigaCoolTempC (D1); every other room preferment at the kitchen temperature.
  const pathKT = prefermentType === 'biga' && !isInFridge ? bigaCoolTempC(effectiveKT) : effectiveKT;
  const path = prefermentPath(prefFermentH, isInFridge, pathKT, effectiveFT, prefFlour + prefWater, prefHydPct, prefermentType === 'biga' && !isInFridge ? {} : conditioning);
  // A baker-entered amount is shown as entered: the planner timed the window by it (prefermentYeast.ts).
  const idyPct = idyPctOverride !== undefined && idyPctOverride > 0 ? idyPctOverride
    : Math.min(YEAST_MAX_PCT_PREF, Math.max(YEAST_MIN_PCT_PREF, doseForHeq(path.heq, medium)));
  const peakDoseIDY = prefFlour * idyPct / 100;

  // ── The final dough's own yeast ───────────────────────────────────────
  // Every Modernist poolish dough adds instant yeast to the final dough, and
  // its total is about the direct-dough need of the dough's own schedule
  // (0.4–1.9×, geometric mean 1.16, MP4 pp. 25–71, MB6), as Suas and Hamelman
  // do. So the preferment holds its peak dose and the final dough the rest of
  // the need of the path from the mix to the bake (round 153); it replaced the leavening top-up (a
  // seed sized to carry the whole dough, which over-ripened room-temperature
  // poolishes, 18–19 Nov 2026).
  const prefYeastGramsIDY = peakDoseIDY;
  const finalYeastGramsIDY = nTargetGramsIDY !== undefined && nTargetGramsIDY > 0 ? finalDoughYeast(nTargetGramsIDY, prefYeastGramsIDY) : undefined;
  // Past its peak at the mix: only when the dose is held at the product floor or
  // the window is longer than the dosed one (the levers in poolishRipeness.ts).
  const pastPeak = prefermentType === 'poolish' && prefFlour > 0
    && !poolishPeakAtMix(idyPct, actualFermentH !== undefined && actualFermentH > 0 ? actualFermentH : prefFermentH, isInFridge, effectiveKT, effectiveFT,
      { massG: prefFlour + prefWater, ...conditioning });
  // Preserve the model dose through conversion; round only for display.

  // Convert to baker's selected yeast type
  const yeastConversion = yeastType === 'active_dry' ? 1.33
    : yeastType === 'fresh' ? 3.00
    : 1.00;
  const prefYeastGrams = prefYeastGramsIDY * yeastConversion;

  const finalWater = totalWaterGrams - prefWater;

  const cold = isInFridge;
  const fermentHoursMin = prefFermentH;
  const fermentHoursMax = prefFermentH;

  const coolBiga = prefermentType === 'biga' && !cold;
  const schedule = cold
    ? `Ferment for ${prefFermentH}h in the fridge at ${effectiveFT}°C before mixing the final dough.`
    : coolBiga ? `Ferment for ${prefFermentH}h in a cool spot at about ${pathKT}°C before mixing the final dough.`
    : `Ferment for ${prefFermentH}h at room temperature before mixing the final dough.`;

  const scheduleFr = cold
    ? `Laissez fermenter ${prefFermentH}h au réfrigérateur à ${effectiveFT}\u00a0°C avant de pétrir la pâte finale.`
    : coolBiga ? `Laissez fermenter ${prefFermentH}h dans un endroit frais, vers ${pathKT}\u00a0°C, avant de pétrir la pâte finale.`
    : `Laissez fermenter ${prefFermentH}h à température ambiante avant de pétrir la pâte finale.`;

  return {
    prefFlour,
    prefWater,
    prefYeastGrams,
    prefYeastGramsIDY,
    prefYeastType: yeastType ?? 'instant',
    finalFlour,
    finalWater,
    fermentHoursMin,
    fermentHoursMax,
    cold,
    schedule,
    scheduleFr,
    // The final dough's own yeast, in the selected yeast and in IDY.
    ...(finalYeastGramsIDY !== undefined ? {
      finalYeastGrams: finalYeastGramsIDY * yeastConversion,
      finalYeastGramsIDY,
    } : {}),
    ...(pastPeak ? { pastPeak: true } : {}),
  };
}

/** How long a poolish stays usable after its peak, in hours (owner review, 19 Nov 2026;
 * sources in the PR / CLAUDE.md Preferments):
 * - room temperature: a third of its own time to peak (fond.kitchen, citing Weekend Bakery,
 *   BAKERpedia and Hamelman: a 12 h poolish is "past peak but usable" to 14–16 h and
 *   over-fermented from 20 h; Suas's 0.1 % fresh-yeast poolish spans 12–15 h), never less than
 *   the planner's own upper tolerance (prefZoneConstants rtTolUpper, 0.75–2 h);
 * - fridge: 12 h (The Dough Formula: a refrigerated poolish past its peak is usable within
 *   12 h of falling; fond.kitchen: a ripe poolish holds about 24 h in the fridge, the
 *   conservative of the two). The fridge poolish itself stays within its 24 h window. */
export function poolishPastPeakToleranceH(inFridge: boolean, kitchenTemp: number, peakH = 0): number {
  if (inFridge) return 12;
  const floor = kitchenTemp >= 30 ? 0.75 : kitchenTemp >= 28 ? 1.0 : kitchenTemp >= 24 ? 1.5 : 2.0;
  return Math.max(floor, peakH / 3);
}

/** Hours from making a poolish to its peak for a yeast dose (IDY % of the
 * poolish's own flour): the inverse of the peak dose computePrefermentRecipe
 * gives a window, on the same temperature path (yeast model, poolish medium).
 * Floors: 0.5 h at room temperature, 1 h in the fridge. */
export function poolishPeakHours(idyPctOfPrefFlour: number, inFridge: boolean, kitchenTemp: number, fridgeTemp: number,
  o: { massG?: number; warmupH?: number; cooldownH?: number } = {}): number {
  if (!(idyPctOfPrefFlour > 0)) return Infinity;
  const target = heqForDose(idyPctOfPrefFlour, 'poolish');
  const massG = o.massG ?? 600, hyd = PREFERMENT_TYPES.poolish.hydration;
  const reached = (hours: number) => prefermentPath(hours, inFridge, kitchenTemp, fridgeTemp, massG, hyd, o).heq;
  const floor = inFridge ? 1 : 0.5;
  if (reached(floor) >= target) return floor;
  let hi = 2 * floor;
  while (reached(hi) < target && hi < 2000) hi *= 2;
  if (reached(hi) < target) return Infinity;
  let lo = hi / 2;
  for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (reached(mid) < target) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

/** True when a poolish holding this dose is still near its peak after
 * `hours`: its peak is no more than the past-peak tolerance before the mix. */
export function poolishPeakAtMix(idyPctOfPrefFlour: number, hours: number, inFridge: boolean, kitchenTemp: number, fridgeTemp: number,
  o: { massG?: number; warmupH?: number; cooldownH?: number } = {}): boolean {
  const peak = poolishPeakHours(idyPctOfPrefFlour, inFridge, kitchenTemp, fridgeTemp, o);
  return hours - peak <= poolishPastPeakToleranceH(inFridge, kitchenTemp, peak) + 1e-9;
}

export interface FlourBlend {
  flour1: FlourKey;
  flour2: FlourKey | null;
  ratio1: number;           // 0-100, percentage of flour1
  flour3?: FlourKey | null; // optional third flour
  ratio2?: number;          // 0-100, percentage of flour2 (flour3 = remainder)
  wOverride?: number;       // manual W value override / blended W (legacy)
  w1?: number;              // true W of flour1 (per-component, avoids double-blend)
  w2?: number;              // true W of flour2
  w3?: number;              // true W of flour3
  brandKey?: BrandKey;      // selected brand
  brandProduct?: string;    // selected product name
  customFlour2Name?: string; // name of manually entered second flour
  customFlour3Name?: string; // name of manually entered third flour

  // How well each W is known. Every route into this page — scan, search,
  // shortlist, flour type, typed W — writes the same record; what separates
  // them is the quality of the W they produce, and that is worth carrying.
  //   'exact'   read off a specific product in the database
  //   'photo'   read off the bag's own label by the scanner
  //   'typical' a representative value for a flour type
  //   'manual'  the number the baker entered
  w1Source?: WSource;
  w2Source?: WSource;
  w3Source?: WSource;
}

export type WSource = 'exact' | 'photo' | 'typical' | 'manual';

// A blend is never better known than its least-known component: mixing a
// scanned Caputo with a "typical" rye gives an approximate W, and printing it
// without a tilde overstates what the app knows.
export function blendWIsApproximate(b: FlourBlend): boolean {
  // Only a positive 'typical' earns the tilde. undefined means the record
  // predates this field — a session saved before provenance existed — and
  // sprinkling tildes over old sessions would be noise, not honesty.
  const used: (WSource | undefined)[] = [b.w1Source];
  if (b.flour2) used.push(b.w2Source);
  if (b.flour3) used.push(b.w3Source);
  return used.some(s => s === 'typical');
}

/** Fermentation tolerance from a stated W (21 Nov 2026, owner): piecewise
 * linear through the flour types' own points — all-purpose W130 0.75, bread
 * W200 0.90, pizza 00 W250 1.00, strong 00 W300 1.20, Manitoba W360 1.35 —
 * and flat outside 130–360. Every mill and AVPN agree that a higher W holds a
 * longer fermentation (Grandi Molini, Zanichelli, 5 Stagioni, AVPN); the
 * magnitudes are the engine's own type values, so a flour at its type's
 * typical W gets exactly the type's tolerance. W does not set hydration: the
 * alveograph measures it at a fixed water content, and it does not predict
 * absorption (Pasini Verde W295 58.8 % vs Marrone W390 58.7 %). */
const FTM_FROM_W: readonly (readonly [number, number])[] = [[130, 0.75], [200, 0.90], [250, 1.00], [300, 1.20], [360, 1.35]];
export function ftmFromW(w: number): number {
  const pts = FTM_FROM_W;
  if (!(w > pts[0][0])) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    const [w1, t1] = pts[i];
    if (w <= w1) { const [w0, t0] = pts[i - 1]; return t0 + (t1 - t0) * (w - w0) / (w1 - w0); }
  }
  return pts[pts.length - 1][1];
}

/** White-wheat flour types whose tolerance a stated W replaces. Rye,
 * wholemeal and semolina keep their type's value: W is a white-wheat
 * measurement and says little about their bran or durum behaviour. */
export const W_TOLERANCE_FLOURS: ReadonlySet<FlourKey> = new Set<FlourKey>(['pizza00', 'strong00', 'bread', 'allpurpose', 'manitoba']);

/** A W the baker or the bag states: typed, read off the label, or a product's
 * published value. A typical or estimated W ('typical') and a record without a
 * source say nothing beyond the flour type. */
export function wIsStated(source: WSource | undefined): boolean {
  return source === 'manual' || source === 'photo' || source === 'exact';
}

/** One flour's fermentation tolerance: from its stated W for a white-wheat
 * type (replacing, never multiplying, the type's value), else the type's. */
export function flourTolerance(key: FlourKey, w: number | undefined, source: WSource | undefined): number {
  if (wIsStated(source) && W_TOLERANCE_FLOURS.has(key) && typeof w === 'number' && Number.isFinite(w) && w > 0) {
    return Math.round(ftmFromW(w) * 100) / 100;
  }
  // Round 121 (p5): a product's estimated W lifts a weak type, never above pizza 00 and never down. A US bread flour at
  // 12.7 % protein (W about 260) read as a W 200 bread flour, and got less fridge time than the weaker 00 beside it.
  if (source === 'typical' && W_TOLERANCE_FLOURS.has(key) && typeof w === 'number' && w > FLOUR_DATA[key].w) {
    return Math.max(FLOUR_DATA[key].fermTolerance, Math.min(1, Math.round(ftmFromW(w) * 100) / 100));
  }
  return FLOUR_DATA[key].fermTolerance;
}

export interface BlendProfile {
  blendedW: number;
  hydrationDelta: number;
  fermToleranceMultiplier: number;
  displayName: string;
  displayNameFr: string;
}

/** Round 58 (2): the catalogue product each flour of a blend names (a flour entered by hand names none). */
export function blendFlourNames(blend: FlourBlend): [string | undefined, string | undefined, string | undefined] {
  const m = blend as FlourBlend & { manualFlour1?: unknown; manualFlour2?: unknown; manualFlour3?: unknown };
  return [m.manualFlour1 ? undefined : blend.brandProduct, m.manualFlour2 ? undefined : blend.customFlour2Name, m.manualFlour3 ? undefined : blend.customFlour3Name];
}
/** Round 58 (2): one flour's water, in points over the style's: its type's value, refined by its measured absorption
 *  against the reference flour of that type when its mill or a named laboratory publishes one (flourWaterTerm). */
export function flourWaterDelta(key: FlourKey, name?: string): number {
  return FLOUR_DATA[key].hydrationDelta + (flourWaterTerm(name, key)?.points ?? 0);
}

export function computeBlendProfile(blend: FlourBlend): BlendProfile {
  const f1 = FLOUR_DATA[blend.flour1];
  const [n1, n2, n3] = blendFlourNames(blend);
  // Per-component W when the picker stored it (w1); wOverride is the legacy
  // slot which — for saved 2-flour blends — already holds the BLENDED W, so
  // using it as flour1's W double-counted flour2. w1 fixes that; legacy
  // blends fall back to the old behaviour unchanged.
  const w1 = blend.w1 ?? blend.wOverride ?? f1.w;
  // Tolerance reads flour 1's own W (w1) only: a legacy wOverride may hold a
  // blended W and is never taken as flour 1's stated W.
  const t1 = flourTolerance(blend.flour1, blend.w1, blend.w1Source);
  if (!blend.flour2 || blend.ratio1 === 100) {
    return {
      blendedW: w1,
      hydrationDelta: flourWaterDelta(blend.flour1, n1),
      fermToleranceMultiplier: t1,
      displayName: f1.name,
      displayNameFr: f1.nameFr,
    };
  }
  const f2 = FLOUR_DATA[blend.flour2];
  const w2 = blend.w2 ?? f2.w;
  const hasF3 = !!blend.flour3 && blend.ratio2 !== undefined && (100 - blend.ratio1 - blend.ratio2) > 0;
  const f3 = hasF3 ? FLOUR_DATA[blend.flour3!] : null;
  const w3 = hasF3 ? (blend.w3 ?? f3!.w) : 0;
  const p1 = blend.ratio1;
  const p2 = hasF3 ? blend.ratio2! : 100 - blend.ratio1;
  const p3 = hasF3 ? 100 - p1 - p2 : 0;
  const r1 = p1 / 100, r2 = p2 / 100, r3 = p3 / 100;
  const two = (n: number) => Math.round(n * 100) / 100;
  const nameOf   = (f: typeof f1, custom?: string) => custom ?? f.name;
  const nameFrOf = (f: typeof f1, custom?: string) => custom ?? f.nameFr;
  const parts   = [`${p1}% ${f1.name}`, `${p2}% ${nameOf(f2, blend.customFlour2Name)}`];
  const partsFr = [`${p1}\u202f% ${f1.nameFr}`, `${p2}\u202f% ${nameFrOf(f2, blend.customFlour2Name)}`];
  if (hasF3 && f3) { parts.push(`${p3}% ${nameOf(f3, blend.customFlour3Name)}`); partsFr.push(`${p3}\u202f% ${nameFrOf(f3, blend.customFlour3Name)}`); }
  return {
    blendedW: Math.round(w1 * r1 + w2 * r2 + w3 * r3),
    hydrationDelta: Math.round((flourWaterDelta(blend.flour1, n1) * r1 + flourWaterDelta(blend.flour2, n2) * r2 + (f3 ? flourWaterDelta(blend.flour3!, n3) : 0) * r3) * 10) / 10,
    // Each component weighs in with its own tolerance (its stated W where it has one).
    fermToleranceMultiplier: two(t1 * r1 + flourTolerance(blend.flour2, blend.w2, blend.w2Source) * r2
      + (f3 ? flourTolerance(blend.flour3!, blend.w3, blend.w3Source) : 1) * r3),
    displayName: parts.join(' + '),
    displayNameFr: partsFr.join(' + '),
  };
}

// ── STYLE FLOUR BLENDS ────────────────────
// Styles whose name is a blend: the recipe lists each flour with its grams
// until the baker chooses another flour in Custom. The engine's existing
// per-flour hydration and fermentation-tolerance values then apply as they
// would to the same blend chosen by hand; no new coefficient is involved.
export const STYLE_DEFAULT_BLENDS: Readonly<Record<string, Readonly<FlourBlend>>> = {
  batbout: { flour1: 'bread', flour2: 'semolina', ratio1: 67 },
  // "Blé et seigle": 85 % T65 bread flour, 15 % rye.
  pain_campagne: { flour1: 'bread', flour2: 'rye', ratio1: 85 },
  // Pain au seigle: 70 % T65, 30 % rye.
  pain_au_seigle: { flour1: 'bread', flour2: 'rye', ratio1: 70 },
  // Pain de seigle: French usage reserves the name for 65 % rye or more. Rye
  // is 70 % of the flour added at the mix, so the loaf stays near two-thirds
  // rye whether the starter was refreshed with rye or with wheat.
  pain_seigle: { flour1: 'rye', flour2: 'bread', ratio1: 70 },
};

/** Styles raised with levain only: they follow the sourdough journey. */
export const LEVAIN_STYLES: ReadonlySet<string> = new Set(['sourdough', 'pain_levain', 'pain_seigle']);
export function isLevainStyle(styleKey: string | null | undefined): boolean {
  return !!styleKey && LEVAIN_STYLES.has(styleKey);
}

/** The blend calculateRecipe works with: the style's own blend in Simple, and
 * in Custom until the baker chooses a flour. Use it wherever the same blend's
 * strength has to agree with the recipe (schedule readiness, starter factor). */
export function recipeFlourBlend(styleKey: string, mode: 'simple' | 'custom', chosen?: FlourBlend): FlourBlend | undefined {
  const preset = STYLE_DEFAULT_BLENDS[styleKey];
  if (preset && (mode !== 'custom' || !chosen)) return { ...preset };
  return chosen;
}

/** Fermentation-tolerance multiplier of the blend the recipe uses (1 without one). */
export function recipeFlourStrength(styleKey: string, mode: 'simple' | 'custom', chosen?: FlourBlend): number {
  const blend = recipeFlourBlend(styleKey, mode, chosen);
  return blend ? computeBlendProfile(blend).fermToleranceMultiplier ?? 1 : 1;
}

/** True when the starting blend is still a style's own, untouched. */
export function isStyleDefaultBlend(blend: FlourBlend | undefined): boolean {
  if (!blend || blend.brandProduct || blend.flour3) return false;
  return Object.values(STYLE_DEFAULT_BLENDS).some(preset =>
    preset.flour1 === blend.flour1 && preset.flour2 === blend.flour2 && preset.ratio1 === blend.ratio1);
}

// ── TYPE EXPORTS ──────────────────────────
export type PizzaStyleKey = keyof typeof PIZZA_STYLES;
export type BreadStyleKey = keyof typeof BREAD_STYLES;
export type StyleKey = PizzaStyleKey | BreadStyleKey;
export type BakeType = 'pizza' | 'bread';
export type OvenType = keyof typeof OVEN_TYPES;
export type BreadOvenType = keyof typeof BREAD_OVEN_TYPES;
export type AnyOvenType = OvenType | BreadOvenType;
export type MixerType = keyof typeof MIXER_TYPES;
export type YeastType = keyof typeof YEAST_TYPES;

export const ALL_STYLES = { ...PIZZA_STYLES, ...BREAD_STYLES };
