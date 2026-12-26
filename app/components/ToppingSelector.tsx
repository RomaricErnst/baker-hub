'use client';
import Chevron from './Chevron';
import { YeastTypeButton } from './YeastChoice';
import { toppingMultiplier } from '../lib/toppingDatabase';
import { initialShoppingLocation, shoppingPlace, usEnglish, storedUnits, weightUnits } from '../utils/units';
import { countryWhere, localIngredientName, shopName } from '../lib/countryIngredients';
import { pizzaStory } from '../lib/toppingDatabase';
import { BackLabel } from './BackLabel';
import { pizzaShoppingWeightNote } from '../lib/ingredientWeights';
import { readerText } from '../utils/readerText';
import { useState, useMemo, useEffect, useRef } from 'react';
import { NEXT_CTA, SECONDARY_CTA, SHEET_CLOSE, SHEET_TITLE, oneLineCta } from '../lib/navButtons';
import { createClient } from '@/app/lib/supabase/client';
import {
  PIZZAS, CATALOGUE_PIZZAS, DESSERT_PIZZAS, getPizzaById, getCustomPizzaList,
  BASE_LABELS, OCCASION_LABELS, SEASON_LABELS,
  WINE_CATEGORY_LABELS, WINE_EXAMPLES,
  BUDGET_LABELS, COMPLEXITY_LABELS,
  INGREDIENT_CATEGORY_LABELS,
  filterPizzas, getFilterCounts, DEFAULT_FILTER, getCurrentSeason,
  type Pizza, type FilterState, type WineCategory, type BaseType,
  type OccasionTag, type DietaryTag, type Season, type BudgetTier,
  type ComplexityTier, type RegionTag, type IngredientCategory,
} from '../lib/toppingDatabase';
import { approvedPizzaImage } from '../lib/approvedPizzaImage';
import CreatePizzaSheet from './CreatePizzaSheet';
import { loadCustomPizzas, type CustomPizzaDef } from '../lib/profile';
import PizzaPlaceholder from './PizzaPlaceholder';
import { SHOPPING_NOTE_FR } from '../lib/shoppingNoteTranslations';
import { shoppingAmount } from '../lib/doughShopping';
import { pizzaQty, shopQty, toppingOilNote, shopMeasure, amountMeasure, growthMark, shopGrams, boughtAmount } from '../utils/shopAmount';
import { HONEY_G_PER_TBSP } from '../utils/kitchenMeasures';
import { boughtWords, noteBought, shoppingSignature } from '../utils/shoppingBought';
import FitLine from './FitLine';
import { filterPizzasByCourse, stylePrepNote, pizzaCardLead, type Locale, type FlavorChip } from '../lib/toppingTypes';
import SelectionCoverage, { trimPicks } from './pizzaParty/SelectionCoverage';
import BottomActions from './BottomActions';

// ─── Ingredient chips ─────────────────────────────────────────

const INGREDIENT_CHIPS: {
  category: { en: string; fr: string };
  items: { en: string; fr: string; search: string }[];
}[] = [
  {
    category: { en: 'Cheese & Dairy', fr: 'Fromage & Produits laitiers' },
    items: [
      { en: 'Mozzarella',     fr: 'Mozzarella',       search: 'mozzarella' },
      { en: 'Burrata',        fr: 'Burrata',           search: 'burrata' },
      { en: 'Stracciatella',  fr: 'Stracciatella',     search: 'stracciatella' },
      { en: 'Gorgonzola',     fr: 'Gorgonzola',        search: 'gorgonzola' },
      { en: 'Ricotta',        fr: 'Ricotta',           search: 'ricotta' },
      { en: 'Pecorino',       fr: 'Pecorino',          search: 'pecorino' },
      { en: 'Parmesan',       fr: 'Parmesan',          search: 'parmesan' },
      { en: 'Brie',           fr: 'Brie',              search: 'brie' },
      { en: 'Camembert',      fr: 'Camembert',         search: 'camembert' },
      { en: 'Raclette',       fr: 'Raclette',          search: 'raclette' },
      { en: 'Goat cheese',    fr: 'Chèvre',            search: 'goat' },
      { en: 'Taleggio',       fr: 'Taleggio',          search: 'taleggio' },
      { en: 'Reblochon',      fr: 'Reblochon',         search: 'reblochon' },
      { en: 'Smoked cheese',  fr: 'Fromage fumé',      search: 'provola' },
      { en: 'Stracchino',     fr: 'Stracchino',        search: 'stracchino' },
      { en: 'Labneh',         fr: 'Labneh',            search: 'labneh' },
      { en: 'Cream',          fr: 'Crème',             search: 'cream' },
      { en: 'Pistachio cream',fr: 'Crème de pistache', search: 'pistachio' },
    ],
  },
  {
    category: { en: 'Meat & Deli', fr: 'Viande & Charcuterie' },
    items: [
      { en: 'Parma ham',      fr: 'Jambon de Parme',   search: 'prosciutto' },
      { en: 'Pepperoni',      fr: 'Pepperoni',         search: 'pepperoni' },
      { en: 'Spicy salami',   fr: 'Salami épicé',      search: 'salami' },
      { en: 'Guanciale',      fr: 'Guanciale',         search: 'guanciale' },
      { en: 'Speck',          fr: 'Speck',             search: 'speck' },
      { en: 'Chorizo',        fr: 'Chorizo',           search: 'chorizo' },
      { en: 'Merguez',        fr: 'Merguez',           search: 'merguez' },
      { en: 'Sausage',        fr: 'Saucisse',          search: 'salsiccia' },
      { en: 'Ham',            fr: 'Jambon',            search: 'ham' },
      { en: 'Bacon',          fr: 'Lardons',           search: 'lardons' },
      { en: 'Mortadella',     fr: 'Mortadelle',        search: 'mortadella' },
      { en: 'Bresaola',       fr: 'Bresaola',          search: 'bresaola' },
      { en: 'Chicken',        fr: 'Poulet',            search: 'chicken' },
      { en: 'Duck',           fr: 'Canard',            search: 'duck' },
      { en: 'Beef',           fr: 'Bœuf',              search: 'beef' },
      { en: 'Char siu',       fr: 'Char siu',          search: 'char siu' },
      { en: 'Foie gras',      fr: 'Foie gras',         search: 'foie gras' },
      { en: 'Andouille',      fr: 'Andouille',         search: 'andouille' },
    ],
  },
  {
    category: { en: 'Fish & Seafood', fr: 'Poisson & mer' },
    items: [
      { en: 'Salmon',         fr: 'Saumon',            search: 'salmon' },
      { en: 'Anchovy',        fr: 'Anchois',           search: 'anchovy' },
      { en: 'Tuna',           fr: 'Thon',              search: 'tuna' },
      { en: 'Prawns',         fr: 'Crevettes',         search: 'prawn' },
      { en: 'Octopus',        fr: 'Poulpe',            search: 'octopus' },
      { en: 'Clams',          fr: 'Palourdes',         search: 'clam' },
    ],
  },
  {
    category: { en: 'Produce & Herbs', fr: 'Légumes & Herbes' },
    items: [
      { en: 'Mushrooms',      fr: 'Champignons',       search: 'mushroom' },
      { en: 'Porcini',        fr: 'Cèpes',             search: 'porcini' },
      { en: 'Artichoke',      fr: 'Artichaut',         search: 'artichoke' },
      { en: 'Courgette',      fr: 'Courgette',         search: 'courgette' },
      { en: 'Aubergine',      fr: 'Aubergine',         search: 'aubergine' },
      { en: 'Potato',         fr: 'Pomme de terre',    search: 'potato' },
      { en: 'Olive',          fr: 'Olive',             search: 'olive' },
      { en: 'Capers',         fr: 'Câpres',            search: 'caper' },
      { en: 'Spinach',        fr: 'Épinards',          search: 'spinach' },
      { en: 'Peppers',        fr: 'Poivrons',          search: 'pepper' },
      { en: 'Red onion',      fr: 'Oignon rouge',      search: 'onion' },
      { en: 'Sweetcorn',      fr: 'Maïs',              search: 'sweetcorn' },
      { en: 'Rocket',         fr: 'Roquette',          search: 'rocket' },
      { en: 'Basil',          fr: 'Basilic',           search: 'basil' },
      { en: 'Rosemary',       fr: 'Romarin',           search: 'rosemary' },
      { en: 'Truffle',        fr: 'Truffe',            search: 'truffle' },
      { en: 'Fig',            fr: 'Figue',             search: 'fig' },
      { en: 'Pear',           fr: 'Poire',             search: 'pear' },
      { en: 'Chilli',         fr: 'Piment',            search: 'chilli' },
      { en: 'Pineapple',      fr: 'Ananas',            search: 'pineapple' },
      { en: 'Kimchi',         fr: 'Kimchi',            search: 'kimchi' },
      { en: 'Spring onion',   fr: 'Ciboule',           search: 'spring onion' },
      { en: 'Pickled daikon', fr: 'Daïkon mariné',     search: 'daikon' },
      { en: 'Bean sprouts',   fr: 'Germes de soja',    search: 'bean sprout' },
      { en: 'Asparagus',      fr: 'Asperges',          search: 'asparagus' },
      { en: 'Strawberries',   fr: 'Fraises',           search: 'strawberr' },
      { en: 'Apple',          fr: 'Pomme',             search: 'apple' },
      { en: 'Walnuts',        fr: 'Noix',              search: 'walnut' },
    ],
  },
  {
    category: { en: 'Sauces & Finish', fr: 'Sauces & Finitions' },
    items: [
      { en: 'Egg',            fr: 'Œuf',               search: 'egg' },
      { en: 'Truffle oil',    fr: 'Huile de truffe',   search: 'truffle oil' },
      { en: 'Honey',          fr: 'Miel',              search: 'honey' },
      { en: 'Hot honey',      fr: 'Miel pimenté',      search: 'hot honey' },
      { en: 'Pesto',          fr: 'Pesto',             search: 'pesto' },
      { en: 'BBQ sauce',      fr: 'Sauce BBQ',         search: 'bbq' },
      { en: 'Harissa',        fr: 'Harissa',           search: 'harissa' },
      { en: 'Miso',           fr: 'Miso',              search: 'miso' },
      { en: 'Hoisin',         fr: 'Sauce hoisin',      search: 'hoisin' },
      { en: 'Peanut sauce',   fr: 'Sauce cacahuète',   search: 'peanut' },
      { en: 'Gochujang',      fr: 'Gochujang',         search: 'gochujang' },
      { en: 'Laksa',          fr: 'Laksa',             search: 'laksa' },
      { en: 'Tom yam',        fr: 'Tom yam',           search: 'tom yam' },
      { en: 'Teriyaki',       fr: 'Teriyaki',          search: 'teriyaki' },
      { en: 'Sesame oil',     fr: 'Huile de sésame',   search: 'sesame' },
      { en: 'Mustard',        fr: 'Moutarde',          search: 'mustard' },
      { en: 'Nutella',        fr: 'Nutella',           search: 'nutella' },
      { en: 'Chocolate',      fr: 'Chocolat',          search: 'chocolat' },
      { en: 'Cinnamon',       fr: 'Cannelle',          search: 'cinnamon' },
      { en: 'Almond flakes',  fr: 'Amandes effilées',  search: 'almond' },
      { en: 'Nori',           fr: 'Nori',              search: 'nori' },
      { en: 'Lemongrass',     fr: 'Citronnelle',       search: 'lemongrass' },
      { en: 'Kaffir lime',    fr: 'Citron kaffir',     search: 'kaffir' },
    ],
  },
];

// ─── Style names ──────────────────────────────────────────────

const STYLE_NAMES: Record<string, string> = {
  neapolitan:   'Neapolitan',
  contemporary: 'Contemporary',
  sourdough:    'Sourdough',
  // The names setup uses (14 Nov 2026 audit), short enough for a chip.
  pizza_romana: 'Thin Roman',
  roman:        'Roman tray',
  newyork:      'New York',
  pan:          'Pan pizza',
};
const STYLE_NAMES_FR: Record<string, string> = {
  neapolitan:   'Napolitaine',
  contemporary: 'Contemporaine',
  sourdough:    'Au levain',
  pizza_romana: 'Romaine fine',
  roman:        'Romaine sur plaque',
  newyork:      'New-yorkaise',
  pan:          'En moule',
};

// ─── Types ───────────────────────────────────────────────────

type Qty = Record<string, number>;

interface Props {
  locale: string;
  styleKey?: string;
  /** Round 79: the plan's preheat lead in minutes (bake time minus preheat start), for the cards' lead-time badge. */
  preheatLeadMin?: number;
  numItems: number;
  activePill: 'pizzas' | 'shopping' | 'party';
  onPillChange: (pill: 'pizzas' | 'shopping' | 'party') => void;
  t: (key: string) => string;
  controlledQtys?: Qty;
  onQtysChange?: (qtys: Qty) => void;
  hidePillBar?: boolean;
  onStyleChange?: (style: string) => void;
  activeStyleKey?: string;
  onStyleKeyChange?: (key: string) => void;
  doughConfigured?: boolean;
  onGoToMyDough?: () => void;
  /** Dough ingredients from the generated recipe — shown as a
      "For your dough" section so the baker shops once. */
  recipeIngredients?: Array<{ name: string; amount: string; tickKey?: string; hint?: string; kind?: string }>;
  onSelectionBack?:()=>void;
  onBackToRecipe?:()=>void;
  forward?: React.ReactNode; shoppingBackLabel?:string;
  onSelectionDone?:()=>void;
  selectionDoneLabel?:string;
  /** In the journey (Recipe → Toppings → Shopping), the bar's left link goes back to the Recipe. */
  selectionBackLabel?:string;
  /** Late toppings from Preparation or Baking & serving: the bar goes back there on the left and on to the shopping list on the right. */
  selectionForward?:{label:string;onClick:()=>void};
  /** Nothing chosen yet in the journey: one full-width row at the top goes straight on to the shopping list. */
  skipLabel?:string;
  /** False until the baker has set how many (16 Nov 2026 review: "2 dough balls" before Quantity said 4). */
  countKnown?:boolean;
  /** Main journey: the tally sits in the Your bake bar, so the line under the title stays the instruction. */
  tallyInBar?:boolean;
  /** Over-picked: one tap sets the dough balls to the pizzas chosen (round 26, H6). */
  onAddBalls?: (count: number) => void;
  /** Round 72 (5): another page's "Remove 1 pizza" with different pizzas picked (the tap's time): open the choice here. */
  removeRequest?: number;
  directSelectionReturn?:boolean;
  active?:boolean;
  baseReady?:boolean;
  storagePrefix?:string;
}

// ─── Sub-region maps ─────────────────────────────────────────

const ITALY_REGIONS: RegionTag[] = ['neapolitan','roman','sicilian','ligurian','venetian','calabrian','italian'];
const FRANCE_REGIONS: RegionTag[] = ['alsace','savoie','provence','bretagne','normandie','basque','lyonnais','nord','french'];
const ASIA_REGIONS: RegionTag[]   = ['japanese','korean','asian'];

const REGION_GROUP_MAP: Record<string, RegionTag[]> = {
  italy:  ['neapolitan','roman','calabrian','sicilian','ligurian','venetian','italian'],
  france: ['alsace','savoie','normandie','provence','bretagne','basque','lyonnais','nord','french'],
  asia:   ['japanese','korean','chinese','singaporean','thai','vietnamese','indonesian','asian'],
  fusion: ['american','spanish','middle_eastern','north_african','fusion'],
};

const REGION_NAMES: Record<RegionTag, { en: string; fr: string }> = {
  neapolitan: { en: 'Naples',   fr: 'Naples' },
  roman:      { en: 'Rome',     fr: 'Rome' },
  sicilian:   { en: 'Sicily',   fr: 'Sicile' },
  ligurian:   { en: 'Liguria',  fr: 'Ligurie' },
  venetian:   { en: 'Venice',   fr: 'Venise' },
  calabrian:  { en: 'Calabria', fr: 'Calabre' },
  italian:    { en: 'Italian',  fr: 'Italienne' },
  alsace:     { en: 'Alsace',   fr: 'Alsace' },
  savoie:     { en: 'Savoie',   fr: 'Savoie' },
  provence:   { en: 'Provence', fr: 'Provence' },
  bretagne:   { en: 'Brittany', fr: 'Bretagne' },
  normandie:  { en: 'Normandy', fr: 'Normandie' },
  basque:     { en: 'Basque',   fr: 'Pays Basque' },
  lyonnais:   { en: 'Lyon',     fr: 'Lyonnais' },
  nord:       { en: 'Nord',     fr: 'Nord' },
  french:     { en: 'French',   fr: 'Française' },
  american:         { en: 'American',       fr: 'Américaine' },
  asian:            { en: 'Asian',          fr: 'Asiatique' },
  fusion:           { en: 'Fusion',         fr: 'Fusion' },
  spanish:          { en: 'Spanish',        fr: 'Espagnole' },
  middle_eastern:   { en: 'Middle Eastern', fr: 'Moyen-Orient' },
  north_african:    { en: 'North African',  fr: 'Afrique du Nord' },
  japanese:         { en: 'Japanese',       fr: 'Japonaise' },
  korean:           { en: 'Korean',         fr: 'Coréenne' },
  chinese:          { en: 'Chinese',        fr: 'Chinoise' },
  singaporean:      { en: 'Singaporean',    fr: 'Singapourienne' },
  thai:             { en: 'Thai',           fr: 'Thaïlandaise' },
  vietnamese:       { en: 'Vietnamese',     fr: 'Vietnamienne' },
  indonesian:       { en: 'Indonesian',     fr: 'Indonésienne' },
  northern_italian: { en: 'Northern Italy', fr: 'Italie du Nord' },
};

// ─── Inline styles ────────────────────────────────────────────

const S = {
  pill: (active: boolean, variant: 'terra' | 'sage' | 'default' = 'default'): React.CSSProperties => ({
    fontSize: '13px', padding: '8px 16px', borderRadius: '20px', cursor: 'pointer',
    border: active
      ? (variant === 'terra' ? '1px solid #6B4423' : variant === 'sage' ? '1px solid #6B7A5A' : '1px solid #2B2420')
      : '1px solid #E0D8CF',
    background: active
      ? (variant === 'terra' ? '#6B4423' : variant === 'sage' ? '#6B7A5A' : '#2B2420')
      : '#FDFBF7',
    color: active ? 'white' : '#3D3530',
    whiteSpace: 'nowrap' as const,
    transition: 'all 0.12s',
    userSelect: 'none' as const,
    flexShrink: 0,
  }),
  winePill: (active: boolean): React.CSSProperties => ({
    fontSize: '11px', padding: '4px 12px', borderRadius: '20px', cursor: 'pointer',
    border: active ? '1px solid #7A4A8A' : '1px solid #DBC8E8',
    background: active ? '#7A4A8A' : '#FDFBF7',
    color: active ? 'white' : '#7A4A8A',
    whiteSpace: 'nowrap' as const,
    transition: 'all 0.12s',
    userSelect: 'none' as const,
    flexShrink: 0,
    minWidth: '80px',
  }),
  navPill: (active: boolean): React.CSSProperties => ({
    flex: 1, textAlign: 'center' as const, padding: '8px 4px',
    borderRadius: '16px', fontSize: '11px', cursor: 'pointer',
    border: '1px solid #E0D8CF',
    background: active ? '#2B2420' : 'transparent',
    color: active ? '#F0EBE0' : '#8A7F78',
    fontWeight: active ? 500 : 400,
    transition: 'all 0.12s',
  }),
  secHdr: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    cursor: 'pointer', padding: '8px 16px 4px',
  } as React.CSSProperties,
  secTitle: {
    fontSize: '11px', color: '#3D3530', textTransform: 'uppercase' as const,
    letterSpacing: '0.08em', fontWeight: 500,
    display: 'flex', alignItems: 'center', gap: '4px',
  } as React.CSSProperties,
  secBadge: (show: boolean): React.CSSProperties => ({
    fontSize: '11px', background: '#6B4423', color: 'white',
    borderRadius: '16px', padding: '1px 4px', display: show ? 'inline' : 'none',
  }),
  secBody: (open: boolean): React.CSSProperties => ({
    display: open ? 'flex' : 'none', flexDirection: 'column', gap: '8px',
    padding: '0 12px 8px',
  }),
  subSec: {
    background: '#F0EBE0', borderRadius: '8px', padding: '8px 8px',
  } as React.CSSProperties,
  subLbl: {
    fontSize: '11px', color: 'var(--smoke)', textTransform: 'uppercase' as const,
    letterSpacing: '0.06em', marginBottom: '4px', fontWeight: 500, display: 'block',
  } as React.CSSProperties,
  pillRow: {
    display: 'flex', flexWrap: 'wrap' as const, gap: '4px',
  } as React.CSSProperties,
  card: (selected: boolean): React.CSSProperties => ({
    background: selected ? 'var(--cream)' : '#FDFBF7',
    borderRadius: '16px',
    border: selected ? '1.5px solid #6B4423' : '1.5px solid #E0D8CF',
    overflow: 'hidden', cursor: 'pointer', transition: 'all 0.12s',
  }),
  cardEmoji: {
    fontSize: '17px', flexShrink: 0, width: '32px', height: '32px',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: '#F0EBE3', borderRadius: '8px',
  } as React.CSSProperties,
  tag: (type: 'default' | 'spicy' | 'season' | 'special'): React.CSSProperties => ({
    fontSize: '11px', padding: '2px 8px', borderRadius: '16px',
    ...(type === 'spicy'   ? { background: '#FFF0EC', color: '#6B4423', border: '0.5px solid #F5C4B3' }
      : type === 'season'  ? { background: '#EFF5E8', color: '#3B6D11', border: '0.5px solid #C0DD97' }
      : type === 'special' ? { background: '#FEF9EC', color: '#9A7020', border: '0.5px solid #FAC775' }
      :                      { background: '#F0EBE3', color: '#6B7A5A', border: '0.5px solid #E0D8CF' }),
  }),
  qtyBtn: {
    width: '44px', height: '44px', borderRadius: '12px',
    border: '1.5px solid #C8C0B8', background: 'var(--card)',
    fontSize: '15px', cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: '#2B2420', fontWeight: 500, flexShrink: 0,
  } as React.CSSProperties,
  addBtn: {
    height: '26px', padding: '0 12px', borderRadius: '8px',
    border: 'none', background: '#6B4423',
    fontSize: '11px', cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: 'white', fontWeight: 500, flexShrink: 0, whiteSpace: 'nowrap' as const,
    letterSpacing: '0.02em',
  } as React.CSSProperties,
  ingBadge: {
    fontSize: '11px', padding: '1px 8px', borderRadius: '16px',
    background: '#F0EBE3', color: 'var(--smoke)',
    marginLeft: '6px', whiteSpace: 'nowrap' as const,
    flexShrink: 0, marginTop: '2px',
  } as React.CSSProperties,
};

// ─── Filter section ───────────────────────────────────────────

function FilterSection({ title, badge, open, onToggle, children }: {
  title: string; badge?: string; open: boolean;
  onToggle: () => void; children: React.ReactNode;
}) {
  return (
    <div style={{ borderBottom: '0.5px solid #F0EBE3' }}>
      <div style={S.secHdr} onClick={onToggle}>
        <span style={S.secTitle}>
          {title}
          {badge && <span style={S.secBadge(true)}>{badge}</span>}
        </span>
        <span style={{
          fontSize: '11px', color: 'var(--smoke)',
          transform: open ? 'rotate(180deg)' : 'none',
          transition: 'transform 0.15s', display: 'inline-block',
        }}><Chevron/></span>
      </div>
      <div style={S.secBody(open)}>{children}</div>
    </div>
  );
}

// ─── Pizza card ───────────────────────────────────────────────

function PizzaCard({ pizza, qty, locale, onQtyChange, onTap, styleKey, preheatLeadMin }: {
  pizza: Pizza; qty: number; locale: string; styleKey?: string; preheatLeadMin?: number;
  onQtyChange: (delta: number, e: React.MouseEvent) => void;
  onTap: () => void;
}) {
  const l = locale as 'en' | 'fr';
  const name = usEnglish(pizza.name[l] ?? pizza.name.en, l);
  // Round 79: the lead only when it starts before the preheat visit (`pizzaCardLead`).
  const advance = pizzaCardLead(pizza, styleKey, l, preheatLeadMin);
  const active = l === 'fr' ? `${pizza.prepMinutes} min de travail` : `${pizza.prepMinutes} min active`;

  return (
    // Round 31, item 6 (screen reader: the card was a button holding the "+ Margherita" button): the card is a plain
    // box a finger can tap anywhere; its name is the button that opens the details, the stepper stays apart.
    <div
      data-pizza-card
      role="group"
      aria-label={`${name}${qty > 0 ? ` · ${qty}` : ''}`}
      style={S.card(qty > 0)}
      onClick={onTap}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '12px' }}>
        {/* Round 68 (06): the pizza's name above its photo, so the first result is named as soon as it shows. */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
            <button type="button" data-pizza-open onClick={e => { e.stopPropagation(); onTap(); }} style={{ color: '#2B2420', flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', padding: 0, border: 0, background: 'transparent', font: 'inherit', fontSize: '16px', fontWeight: 700, textAlign: 'left', cursor: 'pointer', minHeight: 24 }}>
              {name}
            </button>

          </div>
        <div style={{ width: '100%', aspectRatio: '2 / 1', maxHeight:120, borderRadius: '8px', overflow: 'hidden', flexShrink: 0, background: '#2B2420' }}>
          {pizza.id.startsWith('custom_') ? (
            pizza.photoUrl
              ? <img src={pizza.photoUrl} alt={name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              : <PizzaPlaceholder name={name} size="thumb" />
          ) : (
          <img
            src={approvedPizzaImage(pizza.id, styleKey)}
            alt={name}
            loading="lazy" decoding="async" width={640} height={320}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            onError={e => {
              const img = e.target as HTMLImageElement;
              img.style.display = 'none';
            }}
          />
          )}
        </div>
        {/* Right: 3 rows */}
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '2px' }}>
          {/* Row 2: story tagline — 2 line max */}
          {pizza.story && (
            <div style={{ fontSize: '14px', color: '#6b6058', lineHeight: 1.45, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' as const, overflow: 'hidden' }}>
              {pizzaStory(pizza, l, styleKey)}
            </div>
          )}
          {/* Row 3: occasion tags · wine pairing · time · qty controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            {/* left group shrinks + clips so the qty stepper always stays fully visible */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flex: 1, minWidth: 0, overflow: 'hidden' }}>
            {/* Round 69 (05): the hands-on time ("10 min active") and the one step ahead of the bake that decides whether
                the pizza can still be made ("· drain 30 min ahead"), one line, its narrow form "· 30 min ahead". */}
            <FitLine as="span" data-pizza-prep="" style={{ fontSize: '12px', color: 'var(--smoke)', minWidth: 0, flex: '1 1 auto' }}
              variants={advance ? [`${active} · ${advance.full}`, `${active} · ${advance.short}`, `${pizza.prepMinutes} min · ${advance.short}`] : [active]}
              spoken={advance ? `${active} · ${advance.full}` : undefined} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0, marginLeft: 'auto' }} onClick={e => e.stopPropagation()}>
              {/* Round 69 (05): no room held for "−" and the count before a pizza is chosen, so the prep badge keeps its words. */}
              <button type="button" aria-label={`− ${name}`} aria-hidden={qty > 0 ? undefined : true} tabIndex={qty > 0 ? undefined : -1} style={{ ...S.qtyBtn, display: qty > 0 ? undefined : 'none' }} onClick={e => onQtyChange(-1, e)}>−</button>
              <span style={{ fontSize: '15px', fontWeight: 600, color: 'var(--char)', minWidth: '20px', textAlign: 'center', display: qty > 0 ? undefined : 'none' }}>{qty}</span>
              <button type="button" aria-label={`+ ${name}`} style={S.qtyBtn} onClick={e => onQtyChange(1, e)}>+</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PizzaIngredientDetails({pizza,locale,styleKey}: {pizza: Pizza; locale: string; styleKey?: string}) {
  const l = locale === 'fr' ? 'fr' : 'en';
  const style = styleKey as import('../lib/toppingTypes').StyleKey | undefined;
  return <div>
    <p style={{fontSize:13,color:'var(--smoke)'}}>{l === 'fr' ? 'Quantités pour une pizza' : 'Amounts for one pizza'}</p>
    {(['before','after'] as const).map(order => {
      const ingredients = pizza.ingredients.filter(ingredient => (style && ingredient.bakeOrderByStyle?.[style] || ingredient.bakeOrder) === order);
      if (!ingredients.length) return null;
      return <section key={order}>
        <h3 style={{fontSize:16,fontWeight:600,margin:'16px 0 8px'}}>{order === 'before' ? (l === 'fr' ? 'Avant cuisson' : 'Before baking') : (l === 'fr' ? 'Après cuisson' : 'After baking')}</h3>
        {ingredients.map(ingredient => {
          const note = stylePrepNote(ingredient, style) || ingredient.prepNote;
          const quantity = ingredient.qtyPerPizza;
          const multiplier = toppingMultiplier(ingredient, style);
          return <div key={ingredient.id} style={{padding:'8px 0',borderBottom:'1px solid var(--border)'}}>
            <div style={{display:'flex',justifyContent:'space-between',gap:12,fontSize:14}}><strong>{usEnglish(ingredient.name[l], l)}</strong><span style={{whiteSpace:'nowrap',flexShrink:0}}>{quantity ? pizzaQty(quantity.amount * multiplier,quantity.unit,locale) : ''}</span></div>
            {note && <p style={{fontSize:13,lineHeight:1.5,margin:'4px 0'}}>{readerText(note[l], l)}</p>}
          </div>;
        })}
      </section>;
    })}
  </div>;
}

// ─── Pizza sheet ──────────────────────────────────────────────

export function PizzaSheet({ pizza, qty, locale, styleKey, onQtyChange, onClose }: {
  pizza: Pizza; qty: number; locale: string; styleKey?: string;
  onQtyChange: (delta: number) => void;
  onClose: () => void;
}) {
  const l = locale as 'en' | 'fr';

  const dialogRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, []);

  const hasCustomPhoto = pizza.id.startsWith('custom_') && !!pizza.photoUrl;
  const imgSrc = hasCustomPhoto ? pizza.photoUrl! : approvedPizzaImage(pizza.id, styleKey);

  // Drag-to-dismiss. A sheet that only closes via the ✕ reads as a page on a
  // phone; following the thumb and falling away past a threshold is what makes
  // it feel like a sheet. Pointer events cover touch and mouse alike, and the
  // drag only arms from the handle so the quantity controls stay tappable.
  const [dragY, setDragY] = useState(0);
  const dragFrom = useRef<number | null>(null);

  function onDragStart(e: React.PointerEvent) {
    dragFrom.current = e.clientY;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function onDragMove(e: React.PointerEvent) {
    if (dragFrom.current === null) return;
    setDragY(Math.max(0, e.clientY - dragFrom.current));
  }
  function onDragEnd() {
    if (dragFrom.current === null) return;
    dragFrom.current = null;
    setDragY(y => { if (y > 110) onClose(); return 0; });
  }

  return (
    <div
      style={{
        position: 'fixed', inset: 0,
        background: 'rgba(43, 36, 32,0.5)',
        zIndex: 200,
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        paddingTop: 'calc(12px + env(safe-area-inset-top, 0px))',
      }}
      onClick={onClose}
    >
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={pizza.name[l] ?? pizza.name.en}
        onKeyDown={e => {
          if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
          if (e.key !== 'Tab') return;
          const focusable = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter(element => element.getClientRects().length > 0);
          const first = focusable[0], last = focusable[focusable.length - 1];
          if (!first) { e.preventDefault(); e.currentTarget.focus(); }
          else if (e.shiftKey && (document.activeElement === first || document.activeElement === e.currentTarget)) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }}
        style={{
          width: '100%',
          maxHeight: 'calc(100dvh - 12px - env(safe-area-inset-top, 0px))',
          background: '#FDFBF7',
          borderRadius: '20px 20px 0 0',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          transform: `translateY(${dragY}px)`,
          transition: dragFrom.current === null ? 'transform 0.22s ease' : 'none',
          touchAction: 'pan-y',
        }}
        onClick={e => e.stopPropagation()}
      >
        <div
          onPointerDown={onDragStart}
          onPointerMove={onDragMove}
          onPointerUp={onDragEnd}
          onPointerCancel={onDragEnd}
          style={{
            minHeight: 64, touchAction: 'none', padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid var(--border)',
            cursor: 'grab', flexShrink: 0, background: '#FDFBF7',
            position: 'relative', zIndex: 2,
          }}
        >
          {/* The visible handle says the header drags down to close, as on Bake's sheet. */}
          <span data-sheet-handle aria-hidden="true" style={{position:'absolute',top:6,left:'50%',transform:'translateX(-50%)',width:38,height:4,borderRadius:2,background:'#E0D8CC'}} />
          <strong style={{...SHEET_TITLE,flex:1,minWidth:0}}>{usEnglish(pizza.name[l] ?? pizza.name.en, l)}</strong>
          <button
            type="button"
            onPointerDown={e => e.stopPropagation()}
            onClick={onClose}
            aria-label={l === 'fr' ? 'Fermer les détails de la pizza' : 'Close pizza details'}
            style={SHEET_CLOSE}
          >✕</button>
        </div>

        <div data-pizza-detail-scroll style={{flex:'1 1 auto',minHeight:0,overflowY:'auto',overscrollBehavior:'contain',touchAction:'pan-y'}}>
        {/* Image and ingredient details share the scrollable body. */}
        <div style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '1 / 1',
          maxHeight: '28dvh',
          flexShrink: 0,
          background: '#2B2420',
          borderRadius: '20px 20px 0 0',
          overflow: 'hidden',
        }}>
          {pizza.id.startsWith('custom_') && !pizza.photoUrl ? (
            <PizzaPlaceholder name={pizza.name[l] ?? pizza.name.en} size="hero" />
          ) : (
            <img
              src={imgSrc} loading="lazy" decoding="async"
              alt={pizza.name[l] ?? pizza.name.en}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: 'center center',
                display: 'block',
              }}
              onError={e => {
                const img = e.target as HTMLImageElement;
                img.style.display = 'none';
              }}
            />
          )}

        </div>

        {/* Info — title, ingredients, wine — fixed height, never compressed */}
        <div style={{
          flexShrink: 0,
          padding: '12px 16px 8px',
          background: '#FDFBF7',
        }}>
          <p style={{fontSize:13,color:'var(--smoke)',margin:'8px 0'}}>{(pizza.occasion ?? []).map(tag=>OCCASION_LABELS[tag]?.[l] ?? tag).join(' · ')}{pizza.budget?' · '+'€'.repeat(pizza.budget):''}</p>
          <PizzaIngredientDetails pizza={pizza} locale={locale} styleKey={styleKey} />

          {pizza.preparationSequence && <p style={{ fontSize: 13, lineHeight: 1.5 }}>{pizza.preparationSequence[l]}</p>}
          {pizza.wineNote && (
            <div style={{
              fontSize: '11px', color: '#7A4A8A',
              background: '#F5EDF8', borderRadius: '16px',
              padding: '4px 12px', lineHeight: 1.5,
            }}>
              <span style={{ fontWeight: 600, marginRight: '4px' }}>
                {l === 'fr' ? 'Accord vin :' : 'Wine pairing:'}
              </span>
              {pizza.wineNote[l] ?? pizza.wineNote.en}
            </div>
          )}

          {pizza.funNote && (
            <div style={{
              fontSize: '11px', color: '#6B7A5A',
              fontStyle: 'italic',
              marginTop: '4px',
              paddingLeft: '2px',
            }}>
              {pizza.funNote[l] ?? pizza.funNote.en}
            </div>
          )}
        </div>

        </div>

        {/* Footer — qty controls, always visible */}
        <div style={{
          flexShrink: 0,
          borderTop: '1px solid #E0D8CF',
          padding: '12px 16px 0',
          paddingBottom: 'calc(20px + env(safe-area-inset-bottom))',
          background: '#FDFBF7',
        }}>
          <div style={{
            display: 'flex', alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <span style={{
              fontSize: '13px', color: 'var(--smoke)',
              fontFamily: 'var(--font-ui)',
            }}>
              {l === 'fr' ? 'Combien ?' : 'How many?'}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <button type="button" aria-label={l === 'fr' ? `Une ${pizza.name.fr} de moins` : `One fewer ${pizza.name.en}`}
                onClick={e => { e.stopPropagation(); onQtyChange(-1); }}
                style={{
                  width: '44px', height: '44px', borderRadius: '50%',
                  border: '1.5px solid #E0D8CF', background: '#FDFBF7',
                  cursor: 'pointer', fontSize: '20px', color: '#2B2420',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  lineHeight: 1,
                }}
              >&#x2212;</button>
              <input type="number" min={0} max={999} step={1} inputMode="numeric"
                aria-label={l === 'fr' ? `Quantité · ${pizza.name.fr}` : `Quantity · ${pizza.name.en}`}
                value={qty} onChange={event => {
                  const next = Number(event.target.value);
                  if (Number.isFinite(next)) onQtyChange(Math.max(0, Math.min(999, Math.floor(next))) - qty);
                }}
                style={{fontSize:20,fontWeight:700,color:'#2B2420',fontFamily:'var(--font-ui)',width:70,minHeight:44,textAlign:'center',border:'1px solid #E0D8CF',borderRadius:8,background:'#FDFBF7'}}
              />
              <button type="button" aria-label={l === 'fr' ? `Une ${pizza.name.fr} de plus` : `One more ${pizza.name.en}`}
                onClick={e => { e.stopPropagation(); onQtyChange(1); }}
                style={{
                  width: '44px', height: '44px', borderRadius: '50%',
                  border: 'none', background: '#6B4423',
                  cursor: 'pointer', fontSize: '20px', color: 'white',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  lineHeight: 1,
                }}
              >&#x2B;</button>
            </div>
          </div>
          {qty > 0 && (
            <div style={{
              marginTop: '8px', fontSize: '11px',
              color: '#6B7A5A', fontFamily: 'var(--font-ui)',
              textAlign: 'center',
            }}>
              {qty === 1
                ? (l === 'fr' ? '1 ajouté — continuer' : '1 added — keep browsing')
                : (l === 'fr'
                    ? `${qty} ajoutés — continuer`
                    : `${qty} added — keep browsing`)}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

// ─── Shopping List ────────────────────────────────────────────────

const SECTION_ORDER: IngredientCategory[] = ['veg', 'cheese', 'base', 'meat', 'seafood', 'sauce', 'finish', 'spice'];

const SECTION_LABELS: Record<IngredientCategory, Locale> = {
  veg:     { en: 'Produce',         fr: 'Fruits & Légumes' },
  cheese:  { en: 'Dairy & Chilled', fr: 'Crèmerie & Frais' },
  base:    { en: 'Dairy & Chilled', fr: 'Crèmerie & Frais' },
  meat:    { en: 'Deli & Meat',     fr: 'Charcuterie & Viande' },
  seafood: { en: 'Fish & Seafood',  fr: 'Poisson & Fruits de mer' },
  sauce:   { en: 'Sauce & Pantry',  fr: 'Sauces & Épicerie' },
  finish:  { en: 'Sauce & Pantry',  fr: 'Sauces & Épicerie' },
  spice:   { en: 'Sauce & Pantry',  fr: 'Sauces & Épicerie' },
};


export function shoppingNoteText(note: string | Locale | undefined, locale: string): string {
  if (!note) return '';
  const text = typeof note !== 'string' ? note[locale === 'fr' ? 'fr' : 'en'] || note.en || '' : locale === 'fr' ? (SHOPPING_NOTE_FR[note] ?? note) : note;
  return /^(Product references; check your store for availability|Références produits)/i.test(text) ? '' : text;
}

function formatQty(total: number, unit: string, locale: string): string {
  return shopQty(total, unit, locale);
}

interface ShoppingItem {
  id: string;
  name: Locale;
  category: IngredientCategory;
  totalAmount?: number;
  unit?: string;
  qtyNote?: string;
  isCommonPantry?: boolean;
  hardToFind?: boolean;
  goodEnough?: { name: Locale; note?: Locale };
  compromise?: { name: Locale; note?: Locale };
  localSwap?: Partial<Record<string, { name: Locale; note?: Locale }>>;
  whereToFind?: import('../lib/toppingTypes').WhereToFind;
  forPizzas: string[];
}

/** One product per thing bought (20 Nov 2026 round 6, Wei Ling and Maya): San Marzano tomatoes and a cooked
 *  marinara were two tomato lines, and three olive oils (base, finish, drizzle) three lines. The tomato sauces
 *  become one tomato line (the sauce is cooked from it), the olive oils one line ("30 ml" plus "+ 2 drizzles"). */
const TOMATO_PRODUCTS = ['san_marzano', 'marinara_sauce', 'tomato_sauce_cooked'];
const OLIVE_OILS = ['evo_oil', 'evo_oil_finish', 'olio_base', 'evo_oil_base'];
type MapItem = ShoppingItem & { pizzaCount: Record<string, number> };
function mergeInto(map: Record<string, MapItem>, ids: string[], primary: MapItem): MapItem[] {
  const merged = ids.map(id => map[id]).filter((item): item is MapItem => !!item && item !== primary);
  for (const item of merged) {
    for (const [name, count] of Object.entries(item.pizzaCount)) primary.pizzaCount[name] = (primary.pizzaCount[name] ?? 0) + count;
    primary.isCommonPantry = primary.isCommonPantry && item.isCommonPantry;
    delete map[item.id];
  }
  return merged;
}
export function mergeShoppingProducts(map: Record<string, MapItem>, l: 'en' | 'fr'): void {
  const tomatoes = TOMATO_PRODUCTS.map(id => map[id]).filter(Boolean);
  if (tomatoes.length > 1) {
    const primary = tomatoes[0];
    const grams = tomatoes.reduce((sum, item) => sum + (item.unit === 'g' ? item.totalAmount ?? 0 : 0), 0);
    const cooked = tomatoes.some(item => item.id !== 'san_marzano');
    mergeInto(map, TOMATO_PRODUCTS, primary);
    primary.totalAmount = grams; primary.unit = 'g';
    // Round 65 (P10): Fillings makes one sauce the San Marzano's way (round 28), so the list no longer says to simmer part.
    if (cooked && primary.id === 'san_marzano') primary.qtyNote = l === 'fr' ? 'pour toutes les pizzas à la tomate' : 'for every pizza with tomato';
  }
  const oils = OLIVE_OILS.map(id => map[id]).filter(Boolean);
  if (oils.length > 1) {
    const primary = map.evo_oil ?? oils[0];
    const ml = oils.reduce((sum, item) => sum + (item.unit === 'ml' ? item.totalAmount ?? 0 : 0), 0);
    const drizzles = oils.reduce((sum, item) => sum + (item.unit === 'drizzle' ? item.totalAmount ?? 0 : 0), 0);
    mergeInto(map, OLIVE_OILS, primary);
    if (ml > 0) {
      primary.totalAmount = ml; primary.unit = 'ml';
      primary.qtyNote = drizzles > 0 ? (l === 'fr' ? '+ quelques filets pour finir' : '+ a few drizzles to finish') : undefined;
    } else { primary.totalAmount = drizzles; primary.unit = 'drizzle'; }
  }
}

/** The toppings' olive oil said on the dough's olive oil row, so the list buys oil once (round 31, item 2: "Olive oil
 *  23 g" for the dough and "Extra virgin olive oil 4.05 drizzles" for the toppings). */
export function withOneOliveOil<S extends { items: ShoppingItem[] }>(sections: S[], dough: Array<{ name: string; amount: string; tickKey?: string; hint?: string; kind?: string; extraMl?: number; helpId?: string }> | undefined, locale: string) {
  const oilRow = dough?.find(item => item.kind === 'oil');
  if (!oilRow) return { sections, recipeIngredients: dough };
  let ml = 0, drizzles = 0, found = false;
  const kept = sections.map(section => ({ ...section, items: section.items.filter(item => {
    if (!OLIVE_OILS.includes(item.id)) return true;
    found = true;
    if (item.unit === 'ml') ml += item.totalAmount ?? 0; else if (item.unit === 'drizzle') drizzles += item.totalAmount ?? 0;
    if (item.qtyNote && /drizzle|filet/.test(item.qtyNote)) drizzles = Math.max(drizzles, 2);
    return false;
  }) })).filter(section => section.items.length > 0);
  if (!found) return { sections, recipeIngredients: dough };
  const note = toppingOilNote(ml, drizzles, locale);
  // Round 83: the toppings' millilitres ride on the row (`extraMl`), so a tick knows when more oil is to buy.
  return { sections: kept, recipeIngredients: dough!.map(item => item === oilRow ? { ...item, hint: [item.hint, note].filter(Boolean).join(' · '), extraMl: ml } : item) };
}

/** The cheaper default where the recipe allows it (round 31, item 2): tinned tomatoes, San Marzano as the alternative. */
const CHEAPER_DEFAULT: Record<string, { name: Locale; was: Locale }> = {
  san_marzano: { name: { en: 'Tinned tomatoes (whole or crushed)', fr: 'Tomates pelées en boîte' }, was: { en: 'The classic for Neapolitan pizza: sweeter, less acidic', fr: 'La classique de la napolitaine : plus douce, moins acide' } },
};

/** A topping's name as the shopping list buys it (round 61, item 20: Shopping bought "Tinned tomatoes" and the oven sheet
 *  and Fillings asked for "San Marzano DOP tomatoes"): the cheaper default's name where there is one; American words. */
export function toppingBuyName(ing: { id: string; name: Locale }, l: 'en' | 'fr'): string {
  // Round 107: the shelf name of the baker's country first, as the list (the list said "Fresh cilantro", Fillings "Fresh coriander").
  return localIngredientName(ing.id, shoppingPlace(), l) ?? usEnglish(CHEAPER_DEFAULT[ing.id]?.name[l] ?? ing.name[l] ?? ing.name.en, l);
}

export function buildShoppingList(
  qtys: Record<string, number>,
  locale: string,
  styleKey?: string,
): { sections: Array<{ category: IngredientCategory; label: string; items: ShoppingItem[] }> } {
  const l = locale as 'en' | 'fr';
  const allPizzas = [...PIZZAS, ...DESSERT_PIZZAS, ...getCustomPizzaList()];
  const ingredientMap: Record<string, ShoppingItem & { pizzaCount: Record<string, number> }> = {};

  Object.entries(qtys).forEach(([pizzaId, qty]) => {
    if (qty <= 0) return;
    const pizza = allPizzas.find(p => p.id === pizzaId);
    if (!pizza) return;

    pizza.ingredients.forEach((ing) => {
      if (!ingredientMap[ing.id]) {
        ingredientMap[ing.id] = {
          id: ing.id,
          name: ing.name,
          category: ['fresh_basil','dill','lemon_wedge','rocket','fresh_coriander','fresh_chives','spring_onion','cucumber_fresh','red_onion_raw','kaffir_lime_leaves','lime_fresh','jalapeno_sliced','black_truffle_shavings','mixed_berries'].includes(ing.id) ? 'veg' : ['egg','whole_egg','poached_egg','mascarpone','ricotta','cream_cheese','cream_35','creme_fraiche','fromage_blanc','vanilla_cream','dark_choc_cream'].includes(ing.id) ? 'cheese' : ing.category === 'base' ? 'sauce' : ing.category,
          totalAmount: undefined,
          unit: undefined,
          qtyNote: undefined,
          isCommonPantry: ing.isCommonPantry,
          hardToFind: ing.hardToFind,
          goodEnough: ing.goodEnough,
          whereToFind: ing.whereToFind,
          compromise: ing.compromise,
          localSwap: ing.localSwap as Partial<Record<string, { name: Locale }>> | undefined,
          forPizzas: [],
          pizzaCount: {},
        };
      }
      const item = ingredientMap[ing.id];
      if (ing.qtyPerPizza) {
        const multiplier = toppingMultiplier(ing as import('../lib/toppingTypes').Ingredient, styleKey);
        const prev = item.totalAmount ?? 0;
        item.totalAmount = prev + ing.qtyPerPizza.amount * qty * multiplier;
        // A counted piece with its own noun reads as one amount: "2 cloves", not "2 pcs" over "cloves".
        const counted = ing.qtyPerPizza.unit === 'pcs' && ing.qtyPerPizza.noteEN === 'cloves';
        item.unit = counted ? 'cloves' : ing.qtyPerPizza.unit;
        item.qtyNote = counted ? undefined : spoonTotalNote(l === 'fr' ? ing.qtyPerPizza.noteFR : ing.qtyPerPizza.noteEN, ing.qtyPerPizza.amount, boughtAmount(item.totalAmount, ing.qtyPerPizza.unit, l), ing.qtyPerPizza.unit, l === 'fr')
          ?? shoppingSpoonNote(l === 'fr' ? ing.qtyPerPizza.noteFR : ing.qtyPerPizza.noteEN, l === 'fr');
      }
      const pizzaName = usEnglish(pizza.name[l] ?? pizza.name.en, l);
      if (!item.pizzaCount[pizzaName]) item.pizzaCount[pizzaName] = 0;
      item.pizzaCount[pizzaName] += qty;
    });
  });

  mergeShoppingProducts(ingredientMap, l);
  for (const [id, cheaper] of Object.entries(CHEAPER_DEFAULT)) {
    const item = ingredientMap[id];
    if (!item) continue;
    item.goodEnough = { name: item.name, note: cheaper.was };
    item.compromise = undefined;
    item.name = cheaper.name;
    item.hardToFind = false;
  }

  Object.values(ingredientMap).forEach(item => {
    item.qtyNote = readerText(pizzaShoppingWeightNote(item.id,item.totalAmount,item.unit,locale,l==='en'&&weightUnits(storedUnits())==='imperial') || item.qtyNote, l) || undefined;
    item.forPizzas = Object.entries(item.pizzaCount).map(([name, count]) =>
      count > 1 ? `${name} ×${count}` : name
    );
  });

  const sectionMap: Record<string, ShoppingItem[]> = {};
  const processedSections = new Set<string>();

  SECTION_ORDER.forEach(cat => {
    const label = SECTION_LABELS[cat][l];
    if (processedSections.has(label)) return;
    processedSections.add(label);
    const items = Object.values(ingredientMap).filter(item => {
      const itemLabel = SECTION_LABELS[item.category]?.[l];
      return itemLabel === label;
    });
    if (items.length > 0) sectionMap[label] = items;
  });

  const sections = Object.entries(sectionMap).map(([label, items]) => ({
    category: items[0].category,
    label,
    items: [...items].sort((a, b) => {
      if (a.isCommonPantry && !b.isCommonPantry) return 1;
      if (!a.isCommonPantry && b.isCommonPantry) return -1;
      return 0;
    }),
  }));

  return { sections };
}

/** U+202F, the narrow no-break space French puts before « : ; ! ? » (round 95). */
const NNBSP = '\u202f';
const LOCATIONS = [
  { key: 'singapore',    label: 'Singapore', labelFr: 'Singapour' },
  { key: 'france',       label: 'France', labelFr: 'France' },
  { key: 'uk',           label: 'UK', labelFr: 'Royaume-Uni' },
  { key: 'us',           label: 'US', labelFr: 'États-Unis' },
  { key: 'australia',    label: 'Australia', labelFr: 'Australie' },
  { key: 'canada',       label: 'Canada', labelFr: 'Canada' },
  // Round 97 (owner, 22 Dec 2026): Vietnam; « Vietnam » is the usual French spelling.
  { key: 'vietnam',      label: 'Vietnam', labelFr: 'Vietnam' },
  // Owner, 24 Dec 2026 ("Do add Thailand.").
  { key: 'thailand',     label: 'Thailand', labelFr: 'Thaïlande' },
  { key: 'international',label: 'International', labelFr: 'International' },
];

/** Round 96: a list item's name as the shelf in the chosen country says it ("Arugula", "Tinned plum tomatoes"), else the
 *  app's own name (American spelling for a US reader, as before). */
export function shopItemName(item: { id: string; name: Locale }, location: string, l: 'en' | 'fr'): string {
  return localIngredientName(item.id, location, l) ?? usEnglish(item.name[l] ?? item.name.en, l);
}

export function ingredientHelpData(item: Pick<ShoppingItem, 'goodEnough' | 'compromise' | 'localSwap' | 'whereToFind'> & { id?: string }, location: string, locale: string) {
  const l = locale === 'fr' ? 'fr' : 'en';
  const seen = new Set<string>();
  // Round 96: the country table (countryIngredients.ts) adds its own alternative for a country where the item is hard to find.
  const country = item.id ? countryWhere(item.id, location, l) : undefined;
  const alternatives = [item.goodEnough, item.compromise, item.localSwap?.[location],
    country?.alternative ? { name: { en: country.alternative.name, fr: country.alternative.name }, note: { en: country.alternative.note, fr: country.alternative.note } } : undefined].flatMap(option => {
    const name = (option?.name[l] || option?.name.en || '').trim();
    if (!name || seen.has(name.toLowerCase())) return [];
    seen.add(name.toLowerCase());
    return [{name: usEnglish(name, l), note: usEnglish(option?.note?.[l] || option?.note?.en || '', l)}];
  });
  const where = item.whereToFind?.[location as import('../lib/toppingTypes').ShoppingContext];
  const placeLabel = (value: string) => l === 'fr' ? value.replace(/\bItalian delis\b/gi, 'Épiceries italiennes') : value;
  // Round 96 (owner): the chains found across the whole country lead (checked for this kind of product), then the shop
  // types, then the item's own older list (specialists, regional shops), renamed where a shop changed name or closed.
  const listed = new Set<string>();
  const once = (values: string[]) => values.filter(value => {
    // One entry per shop: "Italian deli" and the older "Italian delis" are one (plurals and a bracketed qualifier ignored).
    const key = value.toLowerCase().replace(/\s*\(.*\)$/, '').replace(/s\b/g, '').trim();
    if (!value.trim() || listed.has(key) || [...listed].some(name => key.startsWith(name + ' ') || key.endsWith(' ' + name))) return false;
    listed.add(key); return true;
  });
  const inherited = (where?.shops ?? []).flatMap(value => { const name = shopName(value, l); return name ? [placeLabel(name)] : []; });
  const shops = once([...(country?.chains ?? []), ...(country?.types ?? []), ...inherited]);
  const online = once((where?.online ?? []).flatMap(value => { const name = shopName(value, l); return name ? [placeLabel(name)] : []; }));
  const links = ((where as (typeof where & {links?: Array<{label:string | Locale;url:string}>}))?.links ?? [])
    .map(link => ({...link,label:typeof link.label === 'string' ? link.label : link.label?.[l] || link.label?.en || ''}))
    .filter(link => link.label.trim() && /^https:\/\//.test(link.url));
  const hasWhere = shops.length + online.length + links.length > 0;
  const oldNote = shoppingNoteText(where?.note,l);
  const note = country?.note || (oldNote ? oldNote.replace(/\bMarketplace\b/g, 'CS Fresh') : '');
  return {alternatives, shops, online, links, note: usEnglish(note, l), hasWhere,
    available:alternatives.length > 0 || hasWhere,
    // Round 110 (4): one name for one link (a list showed "Alternatives" and "Where to find it" for the same page).
    label:l === 'fr' ? 'Où le trouver' : 'Where to find it'};
}

const HELP_H2 = {margin:'18px 0 6px',fontFamily:'var(--font-ui)',fontSize:16,fontWeight:700,color:'var(--char)'} as const;
export function IngredientShoppingHelp({item,location,locale,onLocationChange,onBack}: {
  item: ShoppingItem; location:string; locale:string; onLocationChange:(value:string)=>void; onBack:()=>void;
}) {
  const l = locale === 'fr' ? 'fr' : 'en';
  const help = ingredientHelpData(item,location,l);
  // Round 108 (Camille, Sofia, Thomas: "a thin serif title unlike every other heading, a full-width outlined back box on
  // top, no bottom bar"): the page title's type, the way back in the bottom bar on the left, as every other page.
  return <section data-shop-help aria-label={shopItemName(item, location, l)} style={{margin:'8px 0 0',fontFamily:'var(--font-ui)',fontSize:15,lineHeight:1.5,color:'var(--char)'}}>
    <h1 className="bh-page-title" style={{margin:'0 0 14px'}}>{shopItemName(item, location, l)}</h1>
    <label style={{display:'grid',gap:8,marginBottom:24,fontSize:14,color:'var(--ash)'}}>{l === 'fr' ? 'Pays des courses\u00a0:' : 'Where you shop:'}
      <select value={location} onChange={event=>onLocationChange(event.target.value)} style={{minHeight:44,padding:10,border:'1px solid var(--border)',borderRadius:10,background:'var(--cream)'}}>
        {LOCATIONS.map(loc=><option key={loc.key} value={loc.key}>{l === 'fr' ? loc.labelFr : loc.label}</option>)}
      </select>
    </label>
    {help.alternatives.length > 0 && <><h2 style={HELP_H2}>Alternatives</h2>
      <p style={{fontSize:13,color:'var(--smoke)'}}>{l === 'fr' ? 'Suggestions uniquement : votre liste de courses reste inchangée.' : 'Suggestions only — your shopping list stays unchanged.'}</p>
      {help.alternatives.map(option=><div key={option.name} style={{padding:'14px 0',borderBottom:'1px solid var(--border)'}}><strong>{option.name}</strong>{option.note && <p>{option.note}</p>}</div>)}
    </>}
    {help.hasWhere && <><h2 style={HELP_H2}>{l === 'fr' ? 'Où chercher' : 'Where to look'}</h2>
      {help.shops.length > 0 && <p>{help.shops.join(' · ')}</p>}
      {help.online.length > 0 && <p>{help.online.join(' · ')}</p>}
      {help.links.map(link=><p key={link.url}><a href={link.url} target="_blank" rel="noopener noreferrer">{link.label} ↗</a></p>)}
      {help.note && <p>{help.note}</p>}
    </>}
    {!help.available && <p>{l === 'fr' ? 'Pas encore de suggestion pour ce pays.' : 'No suggestions for this location yet.'}</p>}
    <BottomActions><button type="button" className="bh-back-action" data-shop-help-back onClick={onBack}><BackLabel text={l === 'fr' ? 'Retour aux courses' : 'Back to Shopping list'}/></button></BottomActions>
  </section>;
}

function ShoppingList({ forward, qtys, locale, numItems, styleKey, recipeIngredients: recipeIngredientsIn, onGoPrep, onGoPizzas, onBackToRecipe, backLabel, active=true, storagePrefix="bh", baseReady=false, onTrimPicks }: {
  /** Round 45 (10): more pizzas than balls: the list says so where the baker shops, with the one-tap fix. */
  onTrimPicks?: () => void;
  qtys: Record<string, number>;
  locale: string;
  numItems: number;
  styleKey?: string;
  recipeIngredients?: Array<{ name: string; amount: string; tickKey?: string; hint?: string; kind?: string; helpId?: string }>;
  storagePrefix?:string;
  baseReady?:boolean;
  forward?: React.ReactNode;
  onGoPrep?: () => void;
  onGoPizzas?: () => void;
  onBackToRecipe?:()=>void;
  backLabel?:string;
  active?:boolean;
}) {
  const l = locale as 'en' | 'fr';
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  // Round 83 (owner, 20 Dec): what each ticked line read when it was ticked (its amount in the line's own unit). A line whose
  // amount has gone up since (a pizza added) is shown unticked with a quiet "+100 g" until it is ticked again; a line that
  // did not change, or went down, stays ticked. Ticks from before this record keep their tick as they were.
  const [tickAmounts, setTickAmounts] = useState<Record<string, number>>({});
  const [helpIngredientId, setHelpIngredientId] = useState<string | null>(null);
  const [shoppingLocation, setShoppingLocation] = useState<string>('international');
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  useEffect(() => { const sync = (event: Event) => setShoppingLocation((event as CustomEvent<string>).detail); window.addEventListener('bh-shopping-location',sync); return () => window.removeEventListener('bh-shopping-location',sync); }, []);
  // Persisted so ticks survive leaving/reopening the app (cleared on Start Over)
  const shopTicksHydrated = useState(() => ({ done: false }))[0];

  useEffect(() => {
    try {
      const saved = localStorage.getItem('bh_shopping_location');
      // Before a choice, the browser's region (round 28, H6).
      setShoppingLocation(saved || initialShoppingLocation());
    } catch {}
    try {
      const rawTicks = localStorage.getItem(`${storagePrefix}_shop_ticks_v1`);
      if (rawTicks) {
        const restored = JSON.parse(rawTicks) as Record<string, boolean>;
        setTicked(prev => ({ ...restored, ...prev }));
      }
      const rawAmounts = localStorage.getItem(`${storagePrefix}_shop_tick_amounts_v1`);
      if (rawAmounts) {
        const restored = JSON.parse(rawAmounts) as Record<string, unknown>;
        const clean = Object.fromEntries(Object.entries(restored).filter(([, v]) => typeof v === 'number' && Number.isFinite(v))) as Record<string, number>;
        setTickAmounts(prev => ({ ...clean, ...prev }));
      }
    } catch {}
    shopTicksHydrated.done = true;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!shopTicksHydrated.done) return;
    try { localStorage.setItem(`${storagePrefix}_shop_ticks_v1`, JSON.stringify(ticked)); } catch {}
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticked]);
  useEffect(() => {
    if (!shopTicksHydrated.done) return;
    try { localStorage.setItem(`${storagePrefix}_shop_tick_amounts_v1`, JSON.stringify(tickAmounts)); } catch {}
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tickAmounts]);

  const built = buildShoppingList(qtys, locale, styleKey);
  // Olive oil on one line (round 31, item 2): the toppings' oil joins the dough's olive oil row.
  const { sections, recipeIngredients } = withOneOliveOil(built.sections, recipeIngredientsIn, locale);
  const totalSelected = Object.values(qtys).reduce((sum, qty) => sum + Math.max(0,qty), 0);

  /** How much a ticked line has grown since its tick (0 when it has not, or nothing was recorded). */
  function grewBy(id: string, amount: number | undefined): number {
    const at = tickAmounts[id];
    return ticked[id] && amount !== undefined && at !== undefined && amount > at + 1e-9 ? amount - at : 0;
  }
  const shownTicked = (id: string, amount: number | undefined) => !!ticked[id] && grewBy(id, amount) === 0;
  const itemMeasure = (item: { totalAmount?: number; unit?: string }) => item.totalAmount && item.unit ? shopMeasure(item.totalAmount, item.unit) : undefined;
  const doughMeasure = (ing: { amount: string; extraMl?: number }) => { const m = amountMeasure(ing.amount, locale); return m && m.unit === 'ml' && ing.extraMl ? { ...m, value: m.value + shopGrams(ing.extraMl) } : m; };
  // Round 113 (p4 F3): the end of the list: every line to buy ticked (what the kitchen may already have aside).
  const allBought = [...(recipeIngredients ?? []).map((ing, i) => shownTicked(ing.tickKey ?? ('dough_' + i), doughMeasure(ing)?.value)),
    ...sections.flatMap(section => section.items.filter(item => !item.isCommonPantry).map(item => shownTicked(item.id, itemMeasure(item))))];
  const everythingBought = allBought.length > 0 && allBought.every(Boolean);
  const boughtSignature = shoppingSignature(qtys, recipeIngredientsIn);
  // Declared after the effect that stores the ticks, which it is read with.
  useEffect(() => { if (shopTicksHydrated.done) noteBought(storagePrefix, everythingBought, boughtSignature); },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [everythingBought, boughtSignature, ticked]);
  /** The whole row ticks (p1 F3: only the box did), except its own links. */
  const rowTap = (event: { target: EventTarget }, tick: () => void) => { if (!(event.target as HTMLElement).closest('button, a')) tick(); };
  function toggleTick(id: string, amount?: number) {
    // A grown line reads unticked: a tap ticks it again at its new amount.
    if (grewBy(id, amount) > 0) { setTickAmounts(prev => ({ ...prev, [id]: amount! })); return; }
    const next = !ticked[id];
    setTicked(prev => ({ ...prev, [id]: next }));
    setTickAmounts(prev => { const copy = { ...prev }; if (next && amount !== undefined) copy[id] = amount; else delete copy[id]; return copy; });
  }

  function setLocation(loc: string) {
    setShoppingLocation(loc);
    try { localStorage.setItem('bh_shopping_location', loc); } catch {}
    window.dispatchEvent(new CustomEvent('bh-shopping-location',{detail:loc}));
    setShowLocationPicker(false);
  }

  function buildShareText(): string {
    const allPizzas = [...PIZZAS, ...DESSERT_PIZZAS, ...getCustomPizzaList()];
    const pizzaLines = Object.entries(qtys)
      .filter(([, q]) => q > 0)
      .map(([id, q]) => {
        const p = allPizzas.find(x => x.id === id);
        return p ? (p.name[l] ?? p.name.en) + (q > 1 ? ` ×${q}` : '') : id;
      }).join(', ');

    let text = `Baker Hub — ${l === 'fr' ? 'Liste de courses Pizza Party' : 'Pizza Party Shopping List'}\n`;
    text += `${pizzaLines}\n\n`;

    if (recipeIngredients?.length) {
      text += `${l === 'fr' ? 'POUR VOTRE PÂTE' : 'FOR YOUR DOUGH'}\n`;
      recipeIngredients.forEach(i => { text += `${i.name}  —  ${shoppingAmount(i.amount)}${i.hint ? ` (${i.hint})` : ''}\n`; });
      text += '\n';
    }

    sections.forEach(section => {
      text += `${section.label.toUpperCase()}\n`;
      section.items.forEach(item => {
        const tick = shownTicked(item.id, itemMeasure(item)) ? '✓' : '';
        const name = shopItemName(item, shoppingLocation, l);
        const qty = item.totalAmount && item.unit ? formatQty(item.totalAmount, item.unit, locale) : '';
        text += `${tick} ${name}${qty ? '  —  ' + qty : ''}${item.qtyNote?' · '+item.qtyNote:''}\n`;
      });
      text += '\n';
    });

    text += `bakerhub.app`;
    return text;
  }

  function handleShare() {
    const text = buildShareText();
    if (navigator.share) {
      navigator.share({ text }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(text);
    }
  }

  const [shareOpen, setShareOpen] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);

  async function handleShareLink() {
    if (linkBusy) return;
    setLinkBusy(true);
    setLinkError(null);
    try {
      const supabase = createClient();
      const items = sections.flatMap(section => section.items.map(item => ({
        id: item.id,
        name: item.name,
        category: item.category,
        totalAmount: item.totalAmount,
        unit: item.unit,
      })));
      const doughItems = (recipeIngredients ?? []).map(item => ({ ...item, amount: shoppingAmount(item.amount) }));
      const title = Object.entries(qtys)
        .filter(([, q]) => q > 0)
        .map(([id, q]) => {
          const allPizzas = [...PIZZAS, ...DESSERT_PIZZAS, ...getCustomPizzaList()];
          const p = allPizzas.find(x => x.id === id);
          return p ? (p.name[l] ?? p.name.en) + (q > 1 ? ` ×${q}` : '') : null;
        }).filter(Boolean).join(', ');

      // Keep one editable link per selected menu. A single global id caused a
      // new party to silently overwrite the previous party's shared list.
      const shareStorageKey = `bh_shopping_share_id:${title}`;
      let shareId: string | null = null;
      try { shareId = localStorage.getItem(shareStorageKey); } catch {}

      if (shareId) {
        const { error } = await supabase
          .from('shopping_list_shares')
          .update({ title, items, dough_items: doughItems, checked: ticked })
          .eq('id', shareId);
        if (error) shareId = null; // row may have been removed — fall through to create
      }

      if (!shareId) {
        const { data, error } = await supabase
          .from('shopping_list_shares')
          .insert({ title, items, dough_items: doughItems, checked: ticked })
          .select('id')
          .single();
        if (error || !data) {
          console.error('shopping_list_shares insert error:', error);
          setLinkError(error?.message ?? (l === 'fr' ? 'Erreur inconnue' : 'Unknown error'));
          setLinkBusy(false);
          return;
        }
        shareId = data.id;
        if (shareId) { try { localStorage.setItem(shareStorageKey, shareId); } catch {} }
      }

      const url = `${window.location.origin}/${locale}/list/${shareId}`;
      if (navigator.share) {
        await navigator.share({ url, title: l === 'fr' ? 'Liste de courses Pizza Party' : 'Pizza Party Shopping List' }).catch(() => {});
      } else {
        await navigator.clipboard?.writeText(url);
        setLinkCopied(true);
        setTimeout(() => setLinkCopied(false), 2000);
      }
    } catch (e) {
      console.error('handleShareLink exception:', e);
      setLinkError(e instanceof Error ? e.message : (l === 'fr' ? 'Erreur inconnue' : 'Unknown error'));
    } finally {
      setLinkBusy(false);
    }
  }


  // Round 96: the dough's flour and yeast rows open the same sheet (their country data is keyed `dough:<kind>`).
  const doughHelp = recipeIngredients?.find(ing => ing.helpId && ing.helpId === helpIngredientId);
  const helpIngredient: ShoppingItem | undefined = sections.flatMap(section => section.items).find(item => item.id === helpIngredientId)
    ?? (doughHelp ? { id: doughHelp.helpId!, name: { en: doughHelp.name, fr: doughHelp.name }, category: 'base', forPizzas: [] } : undefined);
  if (helpIngredient) return <IngredientShoppingHelp item={helpIngredient} location={shoppingLocation} locale={l} onLocationChange={setLocation} onBack={() => setHelpIngredientId(null)} />;

  const currentLocation = LOCATIONS.find(loc => loc.key === shoppingLocation);
  const currentLocationLabel = (l === 'fr' ? currentLocation?.labelFr : currentLocation?.label) ?? 'International';
  // Round 83: a quiet "+100 g" beside a ticked line that grew since its tick; it reads unticked until ticked again.
  const growMarkNode = (delta: number, unit: string) => delta > 0 ? <span data-shop-grew style={{ marginLeft: 6, fontSize: 13, fontWeight: 500, color: 'var(--smoke)', whiteSpace: 'nowrap' }}>{growthMark(delta, unit, locale)}</span> : null;
  const renderShopItem = (item: (typeof sections)[number]['items'][number]) => {
              const name = shopItemName(item, shoppingLocation, l);
              const measure = itemMeasure(item);
              const grew = grewBy(item.id, measure);
              const isTicked = shownTicked(item.id, measure);
              const help = ingredientHelpData(item, shoppingLocation, l);

              return (
                <div key={item.id} style={{ borderBottom: '0.5px solid #F0EBE3', background: isTicked ? '#FAFAF8' : '#FDFBF7' }}>
                  <div data-shop-row onClick={event => rowTap(event, () => toggleTick(item.id, measure))} style={{ display: 'flex', alignItems: 'flex-start', padding: '8px 12px', gap: '12px', minHeight: 60, cursor: 'pointer' }}>
                    <button
                      onClick={() => toggleTick(item.id, measure)}
                      className="bh-shopping-check" role="checkbox" aria-checked={isTicked} aria-label={name}
                      style={{
                        width: '24px', height: '24px', borderRadius: '4px', flexShrink: 0,
                        border: isTicked ? 'none' : '1.5px solid #C8C0B8',
                        background: isTicked ? (item.isCommonPantry ? '#C8C0B8' : '#6B7A5A') : 'transparent',
                        cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        marginTop: '1px',
                      }}
                    >
                      {isTicked && (
                        <svg viewBox="0 0 12 12" width={10} height={10} fill="none" stroke="white" strokeWidth="2" strokeLinecap="round">
                          <path d="M2 6l3 3 5-5"/>
                        </svg>
                      )}
                    </button>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '8px' }}>
                        <span
                          style={{
                            fontSize: '15px',
                            color: isTicked ? '#B0A89E' : '#2B2420',
                            textDecoration: 'none',
                            fontFamily: 'var(--font-ui)',
                          }}
                        >
                          {name}

                        </span>
                        <span style={{ fontSize: '16px', fontWeight: 700, color: isTicked ? '#B0A89E' : 'var(--char)', fontFamily: 'var(--font-ui)', flexShrink: 0 }}>
                          {item.totalAmount && item.unit ? formatQty(item.totalAmount, item.unit, locale) : ''}
                          {item.unit && growMarkNode(grew, item.unit)}
                        </span>
                      </div>

                      {item.qtyNote && (
                        <div style={{ fontSize: '14px', color: 'var(--smoke)', marginTop: '4px', lineHeight: 1.4 }}>{item.qtyNote}</div>
                      )}

                      {/* Round 108 (Sofia: a link under garlic and black pepper, 17 rows 2,900 px tall): none on what the kitchen already has. */}
                      {help.available && !item.isCommonPantry && <button type="button" data-topping-help onClick={() => setHelpIngredientId(item.id)}
                        aria-label={`${help.label} · ${name}`}
                        style={{ background: 'none', border: 0, color:'var(--terra)',textDecoration:'underline',textUnderlineOffset:2, fontSize:13, minHeight:44, padding: '2px 0', marginTop: 0, cursor: 'pointer' }}>
                        {help.label}
                      </button>}
                    </div>
                  </div>
                </div>
              );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Same left edge as every other page title (14 Nov 2026 audit). */}
      <div style={{margin:'8px 0 0',display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:8}}>
        <h1 className="bh-page-title" style={{margin:0}}>{l === 'fr' ? 'Liste de courses' : 'Shopping list'}</h1>
        {/* Round 42 (8): the ingredient names are a header control. */}
        <button type="button" data-names-control aria-expanded={showLocationPicker} aria-label={l === 'fr' ? `Pays des courses${NNBSP}: ${currentLocationLabel}` : `Where you shop: ${currentLocationLabel}`} onClick={() => setShowLocationPicker(v => !v)}
          style={{ marginLeft: 'auto', fontSize: 14, minHeight: 44, color: 'var(--char)', background: showLocationPicker ? 'var(--cream)' : 'transparent', border: showLocationPicker ? '1.5px solid var(--terra)' : '1px solid var(--border)', borderRadius: 20, padding: '0 10px', cursor: 'pointer', whiteSpace: 'nowrap' }}>
          {/* Round 95 (10 px sides: « Pays des courses : International ▾ » stays one line at 320 px with WebKit's margin) */}
          {/* Round 95: the label names what it sets ("Noms : Singapour" left its purpose unclear). */}
          {l === 'fr' ? `Pays des courses${NNBSP}: ${currentLocationLabel}` : `Where you shop: ${currentLocationLabel}`}{' '}<Chevron/>
        </button>
      </div>
      {showLocationPicker && (
        <div data-names-options style={{ marginTop: '8px', display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          <p data-names-help style={{ flexBasis: '100%', margin: '0 0 2px', fontSize: 14, color: 'var(--ash)' }}>{l === 'fr' ? 'Adapte les noms, marques et magasins à ce pays.' : 'Matches product names, brands and shops to this country.'}</p>
          {LOCATIONS.map(loc => (
            <button key={loc.key} type="button" aria-pressed={shoppingLocation === loc.key} onClick={() => setLocation(loc.key)}
              style={{ fontSize: 14, minHeight: 44, padding: '0 14px', borderRadius: 20, cursor: 'pointer', whiteSpace: 'nowrap',
                border: shoppingLocation === loc.key ? '1.5px solid var(--terra)' : '1px solid var(--border)',
                background: shoppingLocation === loc.key ? 'var(--cream)' : 'transparent', color: 'var(--char)' }}>
              {l === 'fr' ? loc.labelFr : loc.label}
            </button>
          ))}
        </div>
      )}
      <div>{baseReady && totalSelected===0
        ? <p style={{fontSize:14,color:'var(--ash)',margin:'4px 0 12px'}}>{l==='fr'?'Aucune garniture sélectionnée':'No toppings selected'}{onGoPizzas&&<> · <button type="button" data-choose-pizzas onClick={onGoPizzas} style={{font:'inherit',color:'var(--terra)',background:'none',border:0,padding:'12px 0',margin:'-12px 0',textDecoration:'underline',textUnderlineOffset:3,cursor:'pointer'}}>{l==='fr'?'Ajouter des garnitures':'Add toppings'}</button></>}</p>
        : <SelectionCoverage selected={totalSelected} planned={numItems} locale={locale} onChoose={onGoPizzas} onRemoveExtra={onTrimPicks} />}
        {everythingBought && <p data-shop-bought role="status" style={{ margin: '0 0 12px', fontSize: 14, fontWeight: 600, color: 'var(--sage-text)' }}>{boughtWords(l === 'fr')}</p>}</div>
      {/* List */}
      <div style={{ flex: 1, overflowY: 'auto', paddingBottom: '16px' }}>
        {/* Dough is the first thing to buy. Keeping it above the toppings
            mirrors the recipe and prevents the same flour/water being hidden
            after a long topping catalogue. */}
        {recipeIngredients && recipeIngredients.length > 0 && (
          <div style={{ marginBottom: '20px' }}>
            {/* Sentence-case group headings, no rule (16 Nov 2026 design review). */}
            <div style={{ padding: '10px 12px 8px', background: '#F0EBE0' }}>
              <span style={{ fontSize: '15px', fontWeight: 600, color: 'var(--char)', fontFamily: 'var(--font-ui)' }}>
                {l === 'fr' ? 'Pour votre pâte' : 'For your dough'}
              </span>
            </div>
            {recipeIngredients.map((ing, i) => { const key = ing.tickKey ?? ('dough_' + i); const m = doughMeasure(ing); const grew = grewBy(key, m?.value); const on = shownTicked(key, m?.value); return (
              <div key={i} data-shop-row onClick={event => rowTap(event, () => toggleTick(key, m?.value))} style={{ display: 'flex', alignItems: 'center', padding: '8px 12px', gap: '12px', borderBottom: '0.5px solid #F0EBE3', cursor: 'pointer' }}>
                <button
                  type="button"
                  className="bh-shopping-check" role="checkbox"
                  aria-checked={on}
                  onClick={() => toggleTick(key, m?.value)}
                  aria-label={ing.name}
                  style={{
                    width: '44px', height: '44px', borderRadius: '4px', flexShrink: 0,
                    border: on ? 'none' : '1.5px solid #C8C0B8',
                    background: on ? '#6B7A5A' : 'transparent',
                    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}
                >
                  {on && (
                    <svg viewBox="0 0 12 12" width={10} height={10} fill="none" stroke="white" strokeWidth="2" strokeLinecap="round">
                      <path d="M2 6l3 3 5-5"/>
                    </svg>
                  )}
                </button>
                {/* Round 65 (review 28): what to buy beside the checkbox, then the name; the use line in normal size. */}
                <span data-shop-buy style={{ fontSize: '15px', fontWeight: 700, color: 'var(--char)', fontFamily: 'var(--font-ui)', minWidth: 64, maxWidth: '40%', flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>{shoppingAmount(ing.amount)}{m && growMarkNode(grew, m.unit)}</span>
                <span style={{ fontSize: '15px', color: on ? '#B0A89E' : '#2B2420', flex: 1, textDecoration: 'none' }}>
                  {/* Round 71 (owner): the yeast's name opens the yeast sheet, as on the Recipe. */}
                  {ing.kind === 'yeast' ? <YeastTypeButton name={ing.name} fr={l === 'fr'} /> : ing.name}
                  {ing.hint && <span data-shop-use style={{ display: 'block', fontSize: '15px', color: 'var(--ash)' }}>{ing.hint.charAt(0).toUpperCase() + ing.hint.slice(1)}</span>}
                  {ing.helpId && (() => { const help = ingredientHelpData({ id: ing.helpId }, shoppingLocation, l); return help.available && <button type="button" data-dough-help onClick={() => setHelpIngredientId(ing.helpId!)}
                    aria-label={`${help.label} · ${ing.name}`}
                    style={{ display: 'block', background: 'none', border: 0, color:'var(--terra)',textDecoration:'underline',textUnderlineOffset:2, fontSize:13, minHeight:44, padding: '2px 0', cursor: 'pointer' }}>
                    {help.label}
                  </button>; })()}
                </span>
              </div>
            ); })}
          </div>
        )}

        {sections.map(section => section.items.some(item => !item.isCommonPantry) && (
          <div key={section.label} style={{ marginBottom: '20px' }}>
            <div style={{ padding: '10px 12px 8px', background: '#F0EBE0', marginTop: '8px' }}>
              <span style={{ fontSize: '15px', fontWeight: 600, color: 'var(--char)', fontFamily: 'var(--font-ui)' }}>
                {section.label}
              </span>
            </div>
            {section.items.filter(item => !item.isCommonPantry).map(renderShopItem)}
          </div>
        ))}
        {/* Round 42 (8): what the baker may already have, one collapsed group under the buy list; the count stays in view. */}
        {(() => { const pantry = sections.flatMap(section => section.items.filter(item => item.isCommonPantry)); return pantry.length > 0 && (
          <details data-pantry-group style={{ marginBottom: '20px' }}>
            <summary className="bh-chevron" style={{ minHeight: 44, padding: '10px 12px', background: '#F0EBE0', cursor: 'pointer', fontSize: 15, fontWeight: 600, color: 'var(--char)', display: 'flex', alignItems: 'center', gap: 4 }}>
              {l === 'fr' ? `Vous les avez peut-être (${pantry.length})` : `You may have these (${pantry.length})`}
            </summary>
            {pantry.map(renderShopItem)}
          </details>
        ); })()}

      </div>

      {/* Footer: primary = onward journey (prep), share is secondary */}
      <div style={{ padding: '12px 0 16px', borderTop: '1px solid #E0D8CF', background: '#FDFBF7' }}>
        {!onBackToRecipe && <button
          onClick={() => onGoPrep?.()}
          style={{ ...NEXT_CTA, marginBottom: '8px' }}
        >
          {baseReady?(l==='fr'?'Préparer les garnitures →':'Prepare the toppings →'):(l==='fr'?'Commencer la préparation →':'Start the dough preparation →')}
        </button>}
        {/* One share button; the two ways to share open under it (14 Nov 2026 audit). */}
        <button type="button" data-share-list aria-expanded={shareOpen} onClick={() => setShareOpen(v => !v)} style={SECONDARY_CTA}>
          <svg viewBox="0 0 20 20" width={15} height={15} fill="none" stroke="#3D3530" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 3v10M6 7l4-4 4 4"/>
            <path d="M4 14v2a1 1 0 001 1h10a1 1 0 001-1v-2"/>
          </svg>
          {l === 'fr' ? 'Partager la liste' : 'Share list'}
        </button>
        {shareOpen && <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
          <button type="button" onClick={handleShare} style={{ minHeight: 44, padding: '10px 12px', border: '1px solid #E0D8CF', borderRadius: 12, background: 'transparent', color: '#3D3530', fontSize: 14, cursor: 'pointer' }}>
            {l === 'fr' ? 'En texte' : 'As text'}
          </button>
          <button type="button" onClick={handleShareLink} disabled={linkBusy} style={{ minHeight: 44, padding: '10px 12px', border: `1px solid ${linkCopied ? '#6B7A5A' : '#E0D8CF'}`, borderRadius: 12, background: 'transparent', color: linkCopied ? '#6B7A5A' : '#3D3530', fontSize: 14, cursor: linkBusy ? 'default' : 'pointer', opacity: linkBusy ? 0.6 : 1 }}>
            {linkCopied ? (l === 'fr' ? 'Lien copié ✓' : 'Link copied ✓') : (l === 'fr' ? 'En lien à cocher' : 'As a checklist link')}
          </button>
        </div>}
        {linkError && (
          // Round 37 (D.md): a calm line, never the raw error ("TypeError: Failed to fetch") and never red.
          <div data-link-error style={{ fontSize: '13px', color: 'var(--ash)', marginTop: '8px', textAlign: 'center' }}>
            {l === 'fr' ? 'Pas de connexion. Réessayez, ou partagez en texte.' : 'No connection. Try again, or share as text.'}
          </div>
        )}
      </div>
      {active && onBackToRecipe && <BottomActions>
        <button type="button" className="bh-back-action" onClick={onBackToRecipe}><BackLabel text={backLabel??(l==='fr'?'Retour à la recette':'Back to Recipe')}/></button>
        {/* Round 30: one line at 320 px, naming the destination ("Go to preparation →" wrapped to two lines). */}
        {forward??(()=>{const cta=oneLineCta(l==='fr'?'Préparation':'Preparation');return <button type="button" data-shopping-next className={cta.className} aria-label={cta['aria-label']} onClick={()=>onGoPrep?.()} style={{...NEXT_CTA,flex:1,width:'auto',margin:0}}>{cta.children}</button>;})()}
      </BottomActions>}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────

// On a shopping list a spoon measure is per pizza; the spreading advice belongs to the prep.
/** Spoons for the whole amount bought, from its grams (round 28: "Tomatoes 240 g · about 5 tbsp" was one pizza's
 *  spoons beside three pizzas' grams): the note's spoons per pizza give the grams in a spoon. Null when the note
 *  has no spoon count or the amount is not in grams or millilitres. */
/** Round 113 (p5: "2.9 oz · about 3 tbsp" of BBQ sauce, 27 g a spoon): a spoon count holds only while its spoon is no
 *  heavier than honey's, the heaviest the app has a figure for (HONEY_G_PER_TBSP); else the weight stands alone. */
export function countHolds(note: string | undefined, perPizza: number): boolean {
  const m = note?.match(/^(?:about |environ )?(\d+)(?:[–-](\d+))?\s*(?:tbsp|c\.à\.s\.)/);
  return !m || perPizza / ((Number(m[1]) + Number(m[2] ?? m[1])) / 2) <= HONEY_G_PER_TBSP;
}
/** The note without a count that does not hold ("spread to 1cm from edge"). */
export function noteWithoutCount(note: string | undefined): string {
  return (note ?? '').replace(/^[^·]*(?:tbsp|c\.à\.s\.)[^·]*(?:· )?/, '');
}
export function spoonTotalNote(note: string | undefined, perPizza: number, total: number | undefined, unit: string, fr: boolean): string | null {
  const m = note?.match(/^(?:about |environ )?(\d+)(?:[–-](\d+))?\s*(tbsp|c\.à\.s\.|slices|tranches)/);
  if (!m || !total || !(perPizza > 0) || (unit !== 'g' && unit !== 'ml')) return null;
  if (!countHolds(note, perPizza)) return '';
  const low = Number(m[1]), high = Number(m[2] ?? m[1]);
  // Slices (pepperoni) keep their range, scaled to the grams bought.
  if (m[3] === 'slices' || m[3] === 'tranches') {
    const a = Math.max(1, Math.round(low * total / perPizza)), b = Math.max(a, Math.round(high * total / perPizza));
    return `${a === b ? a : `${a}–${b}`} ${fr ? 'tranches' : 'slices'}`;
  }
  const spoons = (low + high) / 2;
  if (!(spoons > 0)) return null;
  const count = Math.max(1, Math.round(total / (perPizza / spoons)));
  return fr ? `environ ${count} c.à.s.` : `about ${count} tbsp`;
}

export function shoppingSpoonNote(note: string | undefined, fr: boolean): string | undefined {
  const spoon = note?.match(/^(\d+(?:[–-]\d+)?\s*(?:tbsp|c\.à\.s\.))/);
  return spoon ? `${spoon[1]} ${fr ? 'par pizza' : 'per pizza'}` : note;
}

export default function ToppingSelector({ forward, locale, preheatLeadMin, numItems, activePill, onPillChange, t, styleKey, controlledQtys, onQtysChange, hidePillBar, onStyleChange, activeStyleKey, onStyleKeyChange, doughConfigured, onGoToMyDough, recipeIngredients,onSelectionBack,onBackToRecipe, shoppingBackLabel,onSelectionDone,selectionDoneLabel, selectionBackLabel,selectionForward,skipLabel,countKnown=true,tallyInBar=false,directSelectionReturn=false,active=true,storagePrefix="bh",baseReady=false,onAddBalls,removeRequest }: Props) {
  const l = locale as 'en' | 'fr';

  // On-screen keyboard detection — position:fixed bottom bars anchor to the
  // shrunken visual viewport when the mobile keyboard opens (e.g. tapping the
  // ingredient search), leaving the summary bar "stuck" mid-screen. Hide it
  // while the keyboard is up; the resize event on close restores it.
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  useEffect(() => {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    if (!vv) return;
    const onResize = () => {
      // Keyboard = viewport shrank AND a text field is focused. The ratio
      // alone also fires while mobile-browser chrome (URL bar) collapses on
      // scroll, which hid the bar in browser mode (never in standalone).
      const typing = !!document.activeElement
        && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
      setKeyboardOpen(typing && vv.height < window.innerHeight * 0.8);
    };
    vv.addEventListener('resize', onResize);
    vv.addEventListener('scroll', onResize);
    return () => {
      vv.removeEventListener('resize', onResize);
      vv.removeEventListener('scroll', onResize);
    };
  }, []);

  // Filter state
  const [filter, setFilter] = useState<FilterState>({
    ...DEFAULT_FILTER,
    styleKey: styleKey as import('../lib/toppingTypes').StyleKey | undefined,
  });

  // Section open/closed — Occasion open by default, all others closed
  const [open, setOpen] = useState<Record<string, boolean>>({
    occasion: false, base: false, region: false, season: false,
    diet: false, wine: false, budget: false, budget_complexity: false,
    flavour: false, ingredient: false,
  });

  const FILTER_GROUPS: Record<string, string[]> = {
    basics:     ['occasion', 'base', 'region'],
    refine:     ['season', 'diet', 'wine'],
    deeper:     ['budget', 'budget_complexity', 'flavour'],
    ingredient: ['ingredient'],
  };

  function togOpen(key: string) {
    setOpen(prev => {
      const next = { ...prev };
      const group = Object.values(FILTER_GROUPS).find(g => g.includes(key));
      if (group) {
        group.forEach(k => { next[k] = false; });
      }
      next[key] = !prev[key];
      return next;
    });
  }

  // Region parent selection
  const [regionParent, setRegionParent] = useState<'all' | 'italy' | 'france' | 'asia' | 'fusion'>('all');

  // Quantities — controlled from parent when controlledQtys provided, otherwise internal
  const [internalQtys, setInternalQtys] = useState<Qty>({});
  const qtys: Qty = controlledQtys ?? internalQtys;
  const getQty = (id: string) => qtys[id] ?? 0;
  const totalQty = Object.values(qtys).reduce((a, b) => a + b, 0);
  // Removing the last optional topping must not trap an origin-aware edit.
  // Initial existing-base selection still requires a pizza before proceeding.
  const selectionActionDisabled = totalQty === 0 && (!onSelectionDone || (baseReady && !directSelectionReturn));
  // Round 37 (C.md 3.6): a polite announcement for screen readers ("Margherita added, 1 of 4 chosen").
  const [pickAnnounce, setPickAnnounce] = useState('');
  const changeQty = (id: string, delta: number) => {
    const next = { ...qtys, [id]: Math.max(0, (qtys[id] ?? 0) + delta) };
    if (!next[id]) delete next[id];
    if (delta !== 0) {
      const pizzaName = getPizzaById(id)?.name[locale === 'fr' ? 'fr' : 'en'] ?? '';
      const total = Object.values(next).reduce((a, b) => a + b, 0);
      const fr = locale === 'fr';
      setPickAnnounce(fr ? `${pizzaName} ${delta > 0 ? 'ajoutée' : 'retirée'}, ${total} sur ${numItems} choisie${total > 1 ? 's' : ''}` : `${pizzaName} ${delta > 0 ? 'added' : 'removed'}, ${total} of ${numItems} chosen`);
    }
    if (controlledQtys !== undefined) {
      onQtysChange?.(next);
    } else {
      setInternalQtys(next);
    }
  };

  // A whole selection set at once leaves no "Marinara added, 2 of 1" behind (round 72 (5)).
  const setAllQtys = (next: Qty) => { setPickAnnounce(''); if (controlledQtys !== undefined) onQtysChange?.(next); else setInternalQtys(next); };

  // Summary open
  const [sumOpen, setSumOpen] = useState(false);

  // Sheet
  const [sheetId, setSheetId] = useState<string | null>(null);
  const sheetPizza = sheetId ? (getPizzaById(sheetId) ?? null) : null;

  // Custom pizzas — baker's own creations from the profile
  const [customVersion, setCustomVersion] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [editDef, setEditDef] = useState<CustomPizzaDef | null>(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const customPizzas = useMemo(() => getCustomPizzaList(), [customVersion]);

  // Dessert expanded
  const [dessertOpen, setDessertOpen] = useState(false);

  // Filter sheet + ingredient sheet state
  const [filterSheetKey, setFilterSheetKey] = useState<string | null>(null);
  const [ingTab, setIngTab] = useState<string>('Cheese & Dairy');
  const [ingSearch, setIngSearch] = useState('');
  const [ingredientSections, setIngredientSections] = useState<Record<string, boolean>>({});
  const [pizzaCourse, setPizzaCourse] = useState<'savoury' | 'sweet'>('savoury');
  const [summarySheetOpen, setSummarySheetOpen] = useState(false);
  // Round 72 (5): over-picked with different pizzas, the baker chooses which to remove in the selection sheet ("Choose which
  // pizza to remove", − 1 + per pizza); the same pizza picked twice is trimmed at once (the last chosen first).
  const [removeChoice, setRemoveChoice] = useState(false);
  const dietMisses = filter.dietary.length ? Object.entries(qtys).filter(([id, q]) => q > 0 && (() => { const p = getPizzaById(id); return !!p && !filter.dietary.every(d => p.dietary.includes(d)); })()).reduce((a, [, q]) => a + q, 0) : 0;
  const removeExtra = () => { if (Object.values(qtys).filter(q => q > 0).length > 1) { setRemoveChoice(true); setSummarySheetOpen(true); } else setAllQtys(trimPicks(qtys, numItems)); };
  const overBy = Math.max(0, Object.values(qtys).reduce((a, b) => a + b, 0) - numItems);
  /** Round 95 (3): every dough ball has its pizza: the heading says so ("Your 4 pizzas") and stops asking. */
  const menuComplete = countKnown && numItems > 0 && Object.values(qtys).reduce((a, b) => a + b, 0) === numItems;
  const summaryTitle = removeChoice && overBy > 0 ? (l === 'fr' ? (overBy > 1 ? `Choisissez les ${overBy} pizzas à retirer` : 'Choisissez la pizza à retirer') : (overBy > 1 ? `Choose which ${overBy} pizzas to remove` : 'Choose which pizza to remove')) : (l === 'fr' ? 'Ma sélection' : 'My selection');
  // The request is the tap's time: a selector mounted by that tap opens the choice; one mounted later does not.
  const seenRemoveRequest = useRef(0);
  useEffect(() => { if (!removeRequest || removeRequest === seenRemoveRequest.current || Date.now() - removeRequest > 5000) return; seenRemoveRequest.current = removeRequest; setRemoveChoice(true); setSummarySheetOpen(true); }, [removeRequest]);
  const summaryDialogRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!summarySheetOpen) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    summaryDialogRef.current?.focus({preventScroll:true});
    return () => {
      document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected) previousFocus.focus({preventScroll:true});
    };
  }, [summarySheetOpen]);

  // Style picker popup
  const [showStylePicker, setShowStylePicker] = useState(false);

  // ── Sheet drag ────────────────────────────
  // These three sheets drew a grab bar and accepted no grab — a sheet
  // promising a gesture it does not honour. Same mechanic BakeTab shipped in
  // 3ae7abd: pointer capture on the HANDLE only, so the scrolling body below
  // never fights the finger, and a 120px threshold so a hesitant pull springs
  // back rather than counting as a decision.
  //
  // One offset per sheet, because two can be open at once (the style picker
  // sits above the selector) and a shared number would drag both.
  const [dragY, setDragY] = useState<Record<string, number>>({});
  const [draggingKey, setDraggingKey] = useState<string | null>(null);
  const dragFrom = useRef<number | null>(null);

  const closeSummary = () => {
    setSummarySheetOpen(false); setRemoveChoice(false);
    setDragY(d => ({ ...d, summary: 0 }));
  };
  const closeFilterSheet = () => {
    setFilterSheetKey(null);
    setDragY(d => ({ ...d, filter: 0 }));
  };
  useEffect(() => {
    if (filterSheetKey === null) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setFilterSheetKey(null); setDragY(d => ({ ...d, filter: 0 })); } };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [filterSheetKey]);
  const closeStylePicker = () => {
    setShowStylePicker(false);
    setDragY(d => ({ ...d, style: 0 }));
  };

  // The visible bar is 44x5 to match Bake, inside its own padding — paint and
  // reach are different sizes.
  function sheetHandle(key: string, onClose: () => void) {
    return (
      <div
        onPointerDown={e => {
          dragFrom.current = e.clientY;
          setDraggingKey(key);
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={e => {
          if (dragFrom.current === null || draggingKey !== key) return;
          setDragY(d => ({ ...d, [key]: Math.max(0, e.clientY - dragFrom.current!) }));
        }}
        onPointerUp={() => {
          const shouldClose = (dragY[key] ?? 0) > 120;
          dragFrom.current = null;
          setDraggingKey(null);
          setDragY(d => ({ ...d, [key]: 0 }));
          if (shouldClose) onClose();
        }}
        style={{ padding: '14px 0 10px', touchAction: 'none', cursor: 'grab', flexShrink: 0 }}
      >
        <div style={{ width: 44, height: 5, background: '#DED5C7', borderRadius: 3, margin: '0 auto' }} />
      </div>
    );
  }
  const sheetTransform = (key: string) => ({
    transform: `translateY(${dragY[key] ?? 0}px)`,
    transition: draggingKey === key ? 'none' : 'transform .22s ease',
  });


  // Name search across the pizza list
  const [nameSearch, setNameSearch] = useState('');
  // Keep the catalogue scannable on a phone. The prototype presents twelve
  // results at a time; without a page boundary a broad search rendered the
  // whole catalogue and pushed the selected-pizza actions far below the fold.
  const [pizzaPage, setPizzaPage] = useState(0);
  const PIZZAS_PER_PAGE = 12;

  // Name-search predicate — shared by the curated list and Mes pizzas
  const matchesSearch = useMemo(() => {
    const q = nameSearch.trim().toLowerCase();
    if (!q) return null;
    return (p: Pizza) =>
      (p.name.en ?? '').toLowerCase().includes(q) ||
      (p.name.fr ?? '').toLowerCase().includes(q) ||
      p.ingredients.some(ing => (ing.name.en ?? '').toLowerCase().includes(q) || (ing.name.fr ?? '').toLowerCase().includes(q));
  }, [nameSearch]);

  // Filtered pizzas
  const filtered = useMemo(() => {
    const base = filterPizzas(pizzaCourse === 'sweet' ? DESSERT_PIZZAS : CATALOGUE_PIZZAS, { ...(pizzaCourse === 'sweet' ? DEFAULT_FILTER : filter), styleKey: (styleKey as import('../lib/toppingTypes').StyleKey) ?? undefined });
    return matchesSearch ? base.filter(matchesSearch) : base;
  }, [filter, styleKey, matchesSearch, pizzaCourse]);

  // The size of the list before any chip or search: named once, in the search field.
  const stylePoolCount = useMemo(() => filterPizzas(pizzaCourse === 'sweet' ? DESSERT_PIZZAS : CATALOGUE_PIZZAS, { ...DEFAULT_FILTER, styleKey: (styleKey as import('../lib/toppingTypes').StyleKey) ?? undefined } as Parameters<typeof filterPizzas>[1]).length, [styleKey, pizzaCourse]);
  const pizzaPageCount = Math.max(1, Math.ceil(filtered.length / PIZZAS_PER_PAGE));
  const visibleFiltered = filtered.slice(
    pizzaPage * PIZZAS_PER_PAGE,
    (pizzaPage + 1) * PIZZAS_PER_PAGE,
  );

  // A new search, filter, style, or savoury/dessert catalogue always starts
  // at the first page. Clamp as a safety net when a filter removes the page
  // that was visible before it changed.
  useEffect(() => {
    setPizzaPage(0);
  }, [nameSearch, filter, styleKey, pizzaCourse]);
  useEffect(() => {
    setPizzaPage(page => Math.min(page, pizzaPageCount - 1));
  }, [pizzaPageCount]);

  // Mes pizzas go through the exact same pipeline — a base or ingredient
  // filter (or the search) applies to the baker's creations too.
  const filteredCustom = useMemo(() => {
    const base = filterPizzasByCourse(customPizzas, pizzaCourse, filter, (styleKey as import('../lib/toppingTypes').StyleKey) ?? undefined);
    return matchesSearch ? base.filter(matchesSearch) : base;
  }, [customPizzas, filter, styleKey, matchesSearch, pizzaCourse]);

  // Perceived-speed: pre-warm the first screenful-and-a-half of card images
  // during idle time so scrolling meets a full cache, re-armed per filter.
  useEffect(() => {
    const w = window as unknown as { requestIdleCallback?: (cb: () => void) => number; cancelIdleCallback?: (id: number) => void };
    let timer: ReturnType<typeof setTimeout> | null = null;
    let idleId: number | null = null;
    const warm = () => {
      [...customPizzas.slice(0, 4), ...filtered.slice(0, 14)].forEach(pz => {
        if (pz.id.startsWith('custom_')) return;
        const img = new Image();
        img.src = approvedPizzaImage(pz.id, styleKey);
      });
    };
    if (w.requestIdleCallback) idleId = w.requestIdleCallback(warm);
    else timer = setTimeout(warm, 800);
    return () => { if (idleId !== null && w.cancelIdleCallback) w.cancelIdleCallback(idleId); if (timer) clearTimeout(timer); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtered, styleKey]);

  // Current season for auto-detect label
  const currentSeason = getCurrentSeason();

  // unused import guard
  void getFilterCounts;

  // Per-option counts for smart filter hiding
  const filterCounts = useMemo(() => {
    const base = { ...filter, styleKey: styleKey ?? undefined } as import('../lib/toppingTypes').FilterState;
    const countFor = (overrides: Partial<import('../lib/toppingTypes').FilterState>) =>
      filterPizzas(CATALOGUE_PIZZAS, { ...base, ...overrides }).length;
    return {
      occasion: Object.fromEntries(
        (['classic','kids','party','impress','quick'] as const)
          .map(v => [v, countFor({ occasion: [v] })])
      ) as Record<string, number>,
      base: Object.fromEntries(
        (['tomato_raw','tomato_cooked','tomato_concentrate',
          'bianca_cream','bianca_oil','bianca_ricotta',
          'pesto','nduja','truffle_cream','bbq','miso',
          'harissa','zaatar','vodka_cream','other'] as const)
          .map(v => [v, countFor({ base: v })])
      ) as Record<string, number>,
      region: Object.fromEntries(
        (['neapolitan','roman','sicilian','ligurian','venetian',
          'calabrian','italian','alsace','bretagne','savoie','provence',
          'basque','lyonnais','nord','normandie','french','american',
          'asian','fusion','spanish','middle_eastern',
          'north_african','japanese','korean','northern_italian'] as const)
          .map(v => [v, countFor({ region: v })])
      ) as Record<string, number>,
      budget: Object.fromEntries(
        ([1,2,3] as const).map(v => [v, countFor({ budget: v })])
      ) as Record<string, number>,
      complexity: Object.fromEntries(
        ([1,2,3] as const).map(v => [v, countFor({ complexity: v })])
      ) as Record<string, number>,
    };
  }, [styleKey, filter]);

  useEffect(() => {
    setFilter(prev => ({
      ...prev,
      styleKey: styleKey as import('../lib/toppingTypes').StyleKey | undefined,
    }));
  }, [styleKey]);

  // ── Filter helpers ──────────────────────────────────────────

  const setBase = (v: BaseType | null) =>
    setFilter((p: FilterState) => ({ ...p, base: v }));

  const setRegion = (v: RegionTag | null) =>
    setFilter((p: FilterState) => ({ ...p, region: v }));
  const setRegions = (v: RegionTag[] | null) =>
    setFilter((p: FilterState) => ({ ...p, regions: v }));

  const toggleOccasion = (v: OccasionTag) =>
    setFilter((p: FilterState) => ({
      ...p,
      occasion: p.occasion.includes(v) ? p.occasion.filter(o => o !== v) : [...p.occasion, v],
    }));

  const toggleDietary = (v: DietaryTag) =>
    setFilter((p: FilterState) => ({
      ...p,
      dietary: p.dietary.includes(v) ? p.dietary.filter(d => d !== v) : [...p.dietary, v],
    }));

  const setSeason = (v: Season) =>
    setFilter((p: FilterState) => ({ ...p, season: v }));

  const toggleWine = (v: WineCategory) =>
    setFilter((p: FilterState) => ({
      ...p,
      wine: p.wine.includes(v) ? p.wine.filter(w => w !== v) : [...p.wine, v],
    }));

  const setBudget = (v: BudgetTier | null) =>
    setFilter((p: FilterState) => ({ ...p, budget: v }));

  const setComplexity = (v: ComplexityTier | null) =>
    setFilter((p: FilterState) => ({ ...p, complexity: v }));

  const [showAllActive, setShowAllActive] = useState(false);
  // Round 68 (06): one Filters sheet shows every group under its name; a single group keeps its own sheet.
  const showSec = (k: string) => filterSheetKey === k || (filterSheetKey === 'all' && k !== 'complexity');
  const secHead = (k: string) => filterSheetKey === 'all' ? <h3 data-filter-group={k} style={{ margin: '14px 16px 4px', fontSize: 14, fontWeight: 600, color: 'var(--char)' }}>{({ ingredient: l === 'fr' ? 'Ingrédients' : 'Ingredients', base: 'Base', diet: l === 'fr' ? 'Préférences' : 'Dietary', occasion: 'Occasion', more: l === 'fr' ? 'Plus' : 'More' } as Record<string, string>)[k]}</h3> : null;
  const hasActiveFilters = nameSearch.trim().length > 0 || pizzaCourse !== 'savoury' || Object.keys(DEFAULT_FILTER).some(key => JSON.stringify(filter[key as keyof FilterState]) !== JSON.stringify(DEFAULT_FILTER[key as keyof FilterState]));

  const clearAll = () => {
    setFilter({ ...DEFAULT_FILTER });
    setRegionParent('all');
    setNameSearch('');
    setIngSearch('');
    setPizzaCourse('savoury');
  };

  // ── Render ──────────────────────────────────────────────────

  return (
    <div style={{ display: 'flex', flexDirection: 'column', position: 'relative', paddingBottom: '80px' }}>

      {/* ══════════════════════════════════════
          PIZZAS pill
      ══════════════════════════════════════ */}
      {/* Context line: style name + count */}

      {/* The style the list is suited to is the first filter chip below ("Neapolitan ▾"). */}

      {activePill === 'pizzas' && (
        <>
          {/* Round 68 (06): the task is the heading ("Choose 2 pizzas"), with "+ Create" beside it (it replaces the instruction
              line and the dashed "Create my own pizza" row), so the first pizza comes into view sooner. */}
          <div data-pizzas-head style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,marginBottom:4}}>
            <h1 className="bh-page-title" style={{margin:0}}>{countKnown ? (menuComplete ? (l === 'fr' ? (numItems > 1 ? `Vos ${numItems} pizzas` : 'Votre pizza') : (numItems > 1 ? `Your ${numItems} pizzas` : 'Your pizza')) : l === 'fr' ? `Choisissez ${numItems} pizza${numItems > 1 ? 's' : ''}` : `Choose ${numItems} pizza${numItems === 1 ? '' : 's'}`) : (l === 'fr' ? 'Quelles pizzas ?' : 'Which pizzas?')}</h1>
            <button type="button" data-create-pizza aria-label={l === 'fr' ? 'Créer ma pizza' : 'Create my own pizza'} onClick={() => setCreateOpen(true)} style={{flexShrink:0,minHeight:44,minWidth:44,padding:'0 4px',border:0,background:'transparent',color:'var(--terra)',font:'inherit',fontSize:15,fontWeight:600,cursor:'pointer',whiteSpace:'nowrap'}}>{l === 'fr' ? '+ Créer' : '+ Create'}</button>
          </div>
          {/* One line under the title once pizzas are picked: a short tally (the full list is in the selection sheet). */}
          {!(countKnown&&totalQty===0)&&<p data-pizza-count style={{margin:'0 0 12px',fontSize:14,lineHeight:1.45,color:'var(--ash)'}}>
            {/* Round 72 (5): a dietary filter never removes a pizza already picked; one picked that the filter excludes is said
                in the selection's place, with the way to review it. */}
            {dietMisses>0 ? <><strong style={{color:'var(--char)'}}>{l==='fr'?(dietMisses>1?`${dietMisses} pizzas choisies ne correspondent pas à ce filtre`:'1 pizza choisie ne correspond pas à ce filtre'):(dietMisses>1?`${dietMisses} selected pizzas don’t match this filter`:'1 selected pizza doesn’t match this filter')}</strong>{' · '}<button type="button" data-diet-review onClick={()=>setSummarySheetOpen(true)} style={{minHeight:44,margin:'-12px 0',verticalAlign:'baseline',border:0,background:'none',color:'var(--terra)',textDecoration:'underline',textUnderlineOffset:2,padding:0,font:'inherit',cursor:'pointer'}}>{l==='fr'?'Revoir':'Review'}</button></>
            : totalQty===0||(tallyInBar&&countKnown&&totalQty<=numItems)
              ? (!countKnown ? (l === 'fr' ? 'Choisissez vos pizzas : vous fixerez la quantité ensuite.' : 'Pick your pizzas; you’ll set how many next.')
                : <>{!menuComplete&&(l === 'fr' ? `Choisissez une pizza pour chacun de vos ${numItems} pâton${numItems > 1 ? 's' : ''}.` : `Pick one for each of your ${numItems} dough ball${numItems === 1 ? '' : 's'}.`)}{totalQty>0&&<>{menuComplete?'':' '}<button type="button" data-see-selection onClick={()=>setSummarySheetOpen(true)} style={{minHeight:44,margin:'-12px 0',verticalAlign:'baseline',border:0,background:'none',color:'var(--terra)',textDecoration:'underline',textUnderlineOffset:2,padding:0,font:'inherit',cursor:'pointer'}}>{l === 'fr' ? 'Voir ma sélection' : 'See my selection'}</button></>}</>)
              : <><strong style={{color:'var(--char)'}}>{!countKnown ? (l === 'fr' ? `${totalQty} choisie${totalQty > 1 ? 's' : ''}` : `${totalQty} chosen`) : totalQty > numItems
                ? (()=>{
                    // Round 26 (H6): "9 pizzas for 8 balls: add a ball or remove a pizza", and "add a ball" does it.
                    const extra=totalQty-numItems;
                    const addText=l==='fr'?(extra===1?'ajoutez un pâton':`ajoutez ${extra} pâtons`):(extra===1?'add a ball':`add ${extra} balls`);
                    const removeText=l==='fr'?(extra===1?'retirez une pizza':`retirez ${extra} pizzas`):(extra===1?'remove a pizza':`remove ${extra} pizzas`);
                    const lead=l==='fr'?`${totalQty} pizzas pour ${numItems} pâton${numItems>1?'s':''} : `:`${totalQty} pizzas for ${numItems} ball${numItems>1?'s':''}: `;
                    // Round 45 (10): both ways are one tap here; the bar keeps its usual way on (inform, never force).
                    const link={minHeight:44,margin:'-12px 0',verticalAlign:'baseline',border:0,background:'none',color:'var(--terra)',textDecoration:'underline',textUnderlineOffset:2,padding:0,font:'inherit',fontWeight:'inherit',cursor:'pointer'} as const;
                    const trim=removeExtra;
                    return <span data-over-pick>{lead}{onAddBalls?<button type="button" data-add-balls onClick={()=>onAddBalls(totalQty)} style={link}>{addText}</button>:addText}{l==='fr'?' ou ':' or '}<button type="button" data-remove-extra onClick={trim} style={link}>{removeText}</button></span>;
                  })()
                : l === 'fr' ? `${totalQty} sur ${numItems} choisie${totalQty > 1 ? 's' : ''}` : `${totalQty} of ${numItems} chosen`}</strong>{' · '}<button type="button" data-see-selection onClick={()=>setSummarySheetOpen(true)} style={{minHeight:44,margin:'-12px 0',verticalAlign:'baseline',border:0,background:'none',color:'var(--terra)',textDecoration:'underline',textUnderlineOffset:2,padding:0,font:'inherit',cursor:'pointer'}}>{l === 'fr' ? 'Voir ma sélection' : 'See my selection'}</button></>}
          </p>}
          {/* Dough only: skipping should not mean scrolling past the whole catalogue (16 Nov 2026 review). */}
          {skipLabel && totalQty === 0 && onSelectionDone && <button type="button" data-skip-fillings onClick={onSelectionDone} className="bh-skip-row">{skipLabel}<span aria-hidden="true">{'\u00a0→'}</span></button>}
          {/* ── Results strip ── */}
          <div style={{ padding: '0 0 6px', background: '#FDFBF7', borderBottom: '1px solid #E0D8CF', flexShrink: 0 }}>
            <input
              type="search"
              value={nameSearch}
              onChange={e => setNameSearch(e.target.value)}
              placeholder={l === 'fr' ? `Rechercher parmi ${stylePoolCount} pizzas ou un ingrédient…` : `Search ${stylePoolCount} pizzas or an ingredient…`}
              style={{
                width: '100%', boxSizing: 'border-box',
                padding: '8px 12px',
                border: '1px solid #E0D8CF', borderRadius: '8px',
                background: 'var(--cream)', color: '#2B2420',
                fontSize: '16px', minHeight:44, fontFamily: 'var(--font-ui)',
                outline: 'none',
              }}
            />
          </div>
          {/* ── Style and Filters ── Round 68 (06): two fixed controls side by side (the sideways strip slid the style off the
              left edge at 320 px and repeated the active diet). Filters opens every choice in one sheet; the active ones are
              named in the row under it. */}
          {(() => {
            const moreCnt = (filter.complexity !== null ? 1 : 0) + (filter.region !== null || (filter.regions ?? []).length > 0 ? 1 : 0) + (filter.season !== 'all' ? 1 : 0) + filter.wine.length + (filter.budget !== null ? 1 : 0);
            const active = (filter.ingredientChips ?? []).length + (filter.base !== null ? 1 : 0) + filter.dietary.length + filter.occasion.length + moreCnt;
            const ctl = (on: boolean): React.CSSProperties => ({ flex: '1 1 0', minWidth: 0, minHeight: 44, padding: '4px 10px', borderRadius: 20, border: on ? '1px solid var(--terra)' : '1px solid var(--border)', background: on ? 'var(--cream)' : '#FDFBF7', color: 'var(--char)', fontSize: 14, fontWeight: on ? 600 : 500, cursor: 'pointer', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontFamily: 'var(--font-ui)' });
            return <div data-filter-controls style={{ display: 'flex', gap: 8, padding: '4px 0 8px', borderBottom: '1px solid #E0D8CF', background: '#FDFBF7' }}>
              {!baseReady && <button type="button" data-style-chip onClick={() => setShowStylePicker(true)} style={ctl(!!styleKey)}>
                {styleKey ? (l === 'fr' ? (STYLE_NAMES_FR[styleKey] ?? styleKey) : (STYLE_NAMES[styleKey] ?? styleKey)) : (l === 'fr' ? 'Tous les styles' : 'All styles')}{' '}<Chevron/>
              </button>}
              <button type="button" data-filters-open onClick={() => setFilterSheetKey('all')} style={ctl(active > 0)}>
                {(l === 'fr' ? 'Filtres' : 'Filters') + (active ? ` · ${active}` : '')}{' '}<Chevron/>
              </button>
            </div>;
          })()}

          {/* ── Filter bottom sheet ── */}
          {filterSheetKey !== null && (
            <>
              <div
                onClick={closeFilterSheet}
                style={{ position: 'fixed', inset: 0, background: 'rgba(43, 36, 32,0.5)', zIndex: 150 }}
              />
              <div
                role="dialog" aria-modal="true" data-filter-sheet
                aria-label={filterSheetKey === 'all' ? (l === 'fr' ? 'Filtres' : 'Filters') : filterSheetKey === 'occasion' ? 'Occasion' : filterSheetKey === 'diet' ? (l === 'fr' ? 'Préférences' : 'Dietary') : filterSheetKey === 'base' ? 'Base' : filterSheetKey === 'complexity' ? (l === 'fr' ? 'Complexité' : 'Complexity') : filterSheetKey === 'ingredient' ? (l === 'fr' ? 'Ingrédients' : 'Ingredients') : (l === 'fr' ? 'Plus de filtres' : 'More filters')}
                // Round 31, item 6: Escape closes the filter sheet, as every other sheet.
                onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); closeFilterSheet(); } }}
                onClick={e => e.stopPropagation()}
                style={{
                  position: 'fixed', bottom: 0, left: 0, right: 0,
                  background: '#FDFBF7',
                  borderRadius: '20px 20px 0 0',
                  maxHeight: filterSheetKey === 'more' || filterSheetKey === 'all' ? '80dvh' : '65dvh',
                  zIndex: 151,
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'hidden',
                  ...sheetTransform('filter'),
                }}
              >
                {sheetHandle('filter', closeFilterSheet)}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px 12px', flexShrink: 0, borderBottom: '1px solid #F0EAE3' }}>
                  <span style={SHEET_TITLE}>
                    {filterSheetKey === 'all' ? (l === 'fr' ? 'Filtres' : 'Filters')
                    : filterSheetKey === 'occasion'   ? (l === 'fr' ? 'Occasion' : 'Occasion')
                    : filterSheetKey === 'diet'       ? (l === 'fr' ? 'Préférences' : 'Dietary')
                    : filterSheetKey === 'base'       ? 'Base'
                    : filterSheetKey === 'complexity' ? (l === 'fr' ? 'Complexité' : 'Complexity')
                    : filterSheetKey === 'ingredient' ? (l === 'fr' ? 'Ingrédients' : 'Ingredients')
                    : (l === 'fr' ? 'Plus de filtres' : 'More filters')}
                  </span>
                  <button
                    onClick={closeFilterSheet} aria-label={l === 'fr' ? 'Fermer' : 'Close'}
                    style={SHEET_CLOSE}
                  >✕</button>
                </div>
                <div style={{ overflowY: 'auto', flex: 1, paddingBottom: 'calc(24px + env(safe-area-inset-bottom, 0px))' }}>

                  {showSec('occasion') && secHead('occasion')}
                  {showSec('occasion') && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', padding: '12px 16px' }}>
                      {(['classic','kids','party','impress','quick'] as OccasionTag[]).map(o => {
                        if (filterCounts.occasion[o] === 0 && !filter.occasion.includes(o)) return null;
                        const active = filter.occasion.includes(o);
                        return (
                          <button type="button" key={o} aria-pressed={active} onClick={() => toggleOccasion(o)} style={{ ...S.pill(active, 'terra'), font: 'inherit', fontSize: 13 }}>
                            {OCCASION_LABELS[o][l]}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {showSec('diet') && secHead('diet')}
                  {showSec('diet') && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', padding: '12px 16px' }}>
                      {([
                        ['veg', l === 'fr' ? 'Végétarien' : 'Vegetarian'],
                        ['vegan', 'Vegan'],
                        ['pescatarian', l === 'fr' ? 'Pescatarien' : 'Pescatarian'],
                        ['dairy_free', l === 'fr' ? 'Sans lactose' : 'Dairy-free'],
                      ] as [DietaryTag, string][]).map(([d, label]) => {
                        const active = filter.dietary.includes(d);
                        return (
                          <button type="button" key={d} aria-pressed={active} onClick={() => toggleDietary(d)} style={{ ...S.pill(active, 'terra'), font: 'inherit', fontSize: 13 }}>
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {showSec('base') && secHead('base')}
                  {showSec('base') && (
                    <div style={{ margin: '12px 14px' }}>
                      <div style={S.pillRow}>
                        <button type="button" aria-pressed={filter.base === null} style={{ ...S.pill(filter.base === null, 'terra'), font: 'inherit', fontSize: 13 }} onClick={() => setBase(null)}>
                          {l === 'fr' ? 'Toutes' : 'All'}
                        </button>
                        {(['tomato_raw','tomato_cooked','bianca_cream','bianca_oil','bianca_ricotta','pesto','nduja','bbq'] as BaseType[]).map(b => {
                          if (filterCounts.base[b] === 0 && filter.base !== b) return null;
                          return (
                            <button type="button" key={b} aria-pressed={filter.base === b} style={{ ...S.pill(filter.base === b, 'terra'), font: 'inherit', fontSize: 13 }}
                              onClick={() => setBase(filter.base === b ? null : b)}>
                              {BASE_LABELS[b][l]}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {showSec('complexity') && secHead('complexity')}
                  {showSec('complexity') && (
                    <div style={{ margin: '12px 14px' }}>
                      <div style={{ display: 'flex', border: '1px solid #E0D8CF', borderRadius: '16px', overflow: 'hidden' }}>
                        {([
                          [null,  l === 'fr' ? 'Tous' : 'All'],
                          [1,     l === 'fr' ? 'Sans prépa' : 'No cook'],
                          [2,     l === 'fr' ? 'Prépa rapide' : 'Light prep'],
                          [3,     l === 'fr' ? 'À cuisiner' : 'Cooked'],
                        ] as [ComplexityTier | null, string][]).map(([v, label]) => {
                          const active = filter.complexity === v;
                          return (
                            <button type="button"
                              key={String(v)}
                              aria-pressed={active}
                              onClick={() => setComplexity(v)}
                              style={{
                                border: 0, minHeight: 44,
                                flex: 1, padding: '8px 4px', textAlign: 'center', fontSize: '11px',
                                background: active ? '#6B4423' : '#FDFBF7',
                                color: active ? '#fff' : '#8A7F78',
                                fontWeight: active ? 600 : 400,
                                cursor: 'pointer', transition: 'all 0.1s',
                                fontFamily: 'var(--font-ui)',
                                borderRight: '1px solid #E0D8CF',
                              }}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {showSec('ingredient') && secHead('ingredient')}
                  {showSec('ingredient') && (
                    <>
                      <div style={{ padding: '8px 16px 4px' }}>
                        <input
                          type="text"
                          placeholder={l === 'fr' ? 'Rechercher un ingrédient...' : 'Search ingredients...'}
                          value={ingSearch}
                          onChange={e => setIngSearch(e.target.value)}
                          style={{
                            width: '100%', padding: '8px 12px',
                            border: '1px solid #E0D8CF', borderRadius: '8px',
                            fontSize: '13px', color: '#2B2420',
                            background: '#FDFBF7', fontFamily: 'var(--font-ui)',
                            boxSizing: 'border-box',
                          }}
                        />
                      </div>
                      <fieldset style={{ margin: '8px 16px', border: 0, padding: 0 }}>
                        <legend>{l === 'fr' ? 'Correspondance' : 'Match ingredients'}</legend>
                        {(['any', 'all'] as const).map(mode => <label key={mode} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44, marginRight: 20, fontSize: 15 }}>
                          <input type="radio" name="ingredient-match" checked={(filter.ingredientMatchMode ?? 'any') === mode}
                            onChange={() => setFilter(p => ({ ...p, ingredientMatchMode: mode }))} style={{ accentColor: 'var(--terra)', width: 18, height: 18, margin: 0 }} />
                          {mode === 'any' ? (l === 'fr' ? 'Au moins un' : 'At least one') : (l === 'fr' ? 'Tous les ingrédients' : 'All selected')}
                        </label>)}
                      </fieldset>
                      {INGREDIENT_CHIPS.map(group => {
                        const items = group.items.filter(item => !ingSearch || `${item.en} ${item.fr}`.toLowerCase().includes(ingSearch.toLowerCase()));
                        if (!items.length) return null;
                        return <details key={group.category.en} open={!!ingSearch || !!ingredientSections[group.category.en]}
                          onToggle={e => { const value=e.currentTarget.open; setIngredientSections(p => p[group.category.en] === value ? p : ({ ...p, [group.category.en]: value })); }}
                          style={{ padding: '10px 16px', borderBottom: '1px solid #E0D8CF' }}>
                          <summary className="bh-chevron" style={{ cursor: 'pointer' }}>{group.category[l]}</summary>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingTop: 10 }}>
                            {items.map(item => { const active=(filter.ingredientChips ?? []).includes(item.search); return <button type="button" key={item.search} aria-pressed={active}
                              onClick={() => setFilter(p => ({ ...p, ingredientChips: active ? (p.ingredientChips ?? []).filter(x => x !== item.search) : [...(p.ingredientChips ?? []), item.search] }))}
                              style={S.pill(active, 'terra')}>{item[l]}</button>; })}
                          </div>
                        </details>;
                      })}
                    </>
                  )}

                  {showSec('more') && secHead('more')}
                  {showSec('more') && (
                    <>
          <fieldset className="bh-course-choice" style={{ padding: '0 16px' }}><legend className="bh-visually-hidden">{l==='fr'?'Salée ou dessert':'Savoury or dessert'}</legend>{(['savoury','sweet'] as const).map(course=><label key={course} data-selected={pizzaCourse===course}><input type="radio" name="pizza-course" checked={pizzaCourse===course} onChange={()=>setPizzaCourse(course)}/>{course==='sweet'?(l==='fr'?'Dessert':'Dessert'):(l==='fr'?'Salée':'Savoury')}</label>)}</fieldset>
                      {/* Dietary has its own chip; More does not repeat it (14 Nov 2026 audit). */}

                      <FilterSection
                        title={l === 'fr' ? 'Complexité' : 'Complexity'}
                        badge={filter.complexity !== null ? '1' : undefined}
                        open={open.base}
                        onToggle={() => togOpen('base')}
                      >
                        <div style={S.pillRow}>
                          {([
                            [null,  l === 'fr' ? 'Tous' : 'All'],
                            [1,     l === 'fr' ? 'Sans prépa' : 'No cook'],
                            [2,     l === 'fr' ? 'Prépa rapide' : 'Light prep'],
                            [3,     l === 'fr' ? 'À cuisiner' : 'Cooked'],
                          ] as [ComplexityTier | null, string][]).map(([v, label]) => (
                            <span key={String(v)} style={S.pill(filter.complexity === v, 'terra')}
                              onClick={() => setComplexity(v)}>
                              {label}
                            </span>
                          ))}
                        </div>
                      </FilterSection>

                      <FilterSection
                        title={l === 'fr' ? 'Région' : 'Region'}
                        badge={regionParent !== 'all' ? (regionParent === 'italy' ? '' : regionParent === 'france' ? '' : regionParent === 'asia' ? '' : '') : undefined}
                        open={open.region}
                        onToggle={() => togOpen('region')}
                      >
                        <div style={S.pillRow}>
                          {(['all','italy','france','asia','fusion'] as const).map(r => (
                            <span key={r} style={S.pill(regionParent === r, 'terra')}
                              onClick={() => { setRegionParent(r); setRegion(null); setRegions(r === 'all' ? null : REGION_GROUP_MAP[r] ?? null); }}>
                              {r === 'all'    ? (l === 'fr' ? 'Toutes' : 'All')
                              : r === 'italy'  ? (l === 'fr' ? 'Italie' : 'Italy')
                              : r === 'france' ? 'France'
                              : r === 'asia'   ? 'Asia'
                              : 'Fusion'}
                            </span>
                          ))}
                        </div>
                        {(regionParent === 'italy' || regionParent === 'france' || regionParent === 'asia') && (
                          <div style={{ ...S.subSec, marginTop: '8px' }}>
                            <span style={S.subLbl}>
                              {regionParent === 'italy'
                                ? (l === 'fr' ? 'Régions italiennes' : 'Italian regions')
                                : regionParent === 'france'
                                ? (l === 'fr' ? 'Régions françaises' : 'French regions')
                                : (l === 'fr' ? 'Cuisine asiatique' : 'Asian cuisine')}
                            </span>
                            <div style={S.pillRow}>
                              {(regionParent === 'italy' ? ITALY_REGIONS : regionParent === 'france' ? FRANCE_REGIONS : ASIA_REGIONS).map(r => {
                                if (filterCounts.region[r] === 0 && filter.region !== r) return null;
                                return (
                                  <span key={r} style={S.pill(filter.region === r)}
                                    onClick={() => setRegion(filter.region === r ? null : r)}>
                                    {REGION_NAMES[r][l]}
                                  </span>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </FilterSection>

                      <FilterSection
                        title={l === 'fr' ? 'Saison' : 'Season'}
                        badge={filter.season !== 'all' ? SEASON_LABELS[filter.season][l] : undefined}
                        open={open.season}
                        onToggle={() => togOpen('season')}
                      >
                        <div style={S.pillRow}>
                          {(['all','spring','summer','autumn','winter'] as Season[]).map(s => (
                            <span key={s}
                              style={S.pill(filter.season === s, filter.season === s && s === 'all' ? 'terra' : 'sage')}
                              onClick={() => setSeason(s)}>
                              {SEASON_LABELS[s][l]}{s === currentSeason && s !== 'all' ? (l === 'fr' ? ' · maintenant' : ' · now') : ''}
                            </span>
                          ))}
                        </div>
                      </FilterSection>

                      <FilterSection
                        title={l === 'fr' ? 'Accord vin' : 'Wine pairing'}
                        badge={filter.wine.length > 0 ? `${filter.wine.length}` : undefined}
                        open={open.wine}
                        onToggle={() => togOpen('wine')}
                      >
                        <div style={S.pillRow}>
                          {(Object.keys(WINE_CATEGORY_LABELS) as WineCategory[]).map(w => {
                            const active = filter.wine.includes(w);
                            return (
                              <span key={w} style={S.winePill(active)} onClick={() => toggleWine(w)}>
                                {WINE_CATEGORY_LABELS[w][l]}
                              </span>
                            );
                          })}
                        </div>
                      </FilterSection>

                      <FilterSection
                        title={l === 'fr' ? 'Budget' : 'Budget'}
                        badge={filter.budget !== null ? BUDGET_LABELS[filter.budget][l] : undefined}
                        open={open.budget}
                        onToggle={() => togOpen('budget')}
                      >
                        <div style={S.pillRow}>
                          <span style={S.pill(filter.budget === null, 'terra')} onClick={() => setBudget(null)}>
                            {l === 'fr' ? 'Tous' : 'All'}
                          </span>
                          {([1, 2, 3] as BudgetTier[]).map(b => {
                            if (filterCounts.budget[b] === 0 && filter.budget !== b) return null;
                            return (
                              <span key={b} style={S.pill(filter.budget === b, 'terra')}
                                onClick={() => setBudget(filter.budget === b ? null : b)}>
                                {BUDGET_LABELS[b][l]}
                              </span>
                            );
                          })}
                        </div>
                      </FilterSection>

                      {(() => {
                        const FLAVOR_CHIPS: { key: FlavorChip; en: string; fr: string }[] = [
                          { key: 'light',    en: 'Light',    fr: 'Léger' },
                          { key: 'rich',     en: 'Rich',     fr: 'Riche' },
                          { key: 'mild',     en: 'Mild',     fr: 'Doux' },
                          { key: 'bold',     en: 'Bold',     fr: 'Puissant' },
                          { key: 'creative', en: 'Creative', fr: 'Créatif' },
                          { key: 'spicy',    en: 'Spicy',    fr: 'Épicé' },
                        ];
                        return (
                          <FilterSection
                            title={l === 'fr' ? 'Saveurs' : 'Flavour'}
                            badge={filter.flavour.length > 0 ? `${filter.flavour.length}` : undefined}
                            open={open.flavour}
                            onToggle={() => togOpen('flavour')}
                          >
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', padding: '4px 0 8px' }}>
                              {FLAVOR_CHIPS.map(chip => {
                                const active = filter.flavour.includes(chip.key);
                                return (
                                  <button
                                    key={chip.key}
                                    onClick={() => {
                                      const next = active
                                        ? filter.flavour.filter(c => c !== chip.key)
                                        : [...filter.flavour, chip.key];
                                      setFilter(p => ({ ...p, flavour: next }));
                                    }}
                                    style={{
                                      padding: '4px 16px',
                                      borderRadius: '20px',
                                      border: active ? '1.5px solid var(--terra)' : '1px solid var(--border)',
                                      background: active ? 'rgba(107, 68, 35,0.1)' : 'var(--cream)',
                                      color: active ? 'var(--terra)' : 'var(--ash)',
                                      fontFamily: 'var(--font-ui)',
                                      fontSize: '13px',
                                      cursor: 'pointer',
                                      transition: 'all .15s',
                                    }}
                                  >
                                    {l === 'fr' ? chip.fr : chip.en}
                                  </button>
                                );
                              })}
                            </div>
                          </FilterSection>
                        );
                      })()}
                    </>
                  )}

                </div>

                {(filterSheetKey === 'more' || filterSheetKey === 'all') && (
                  <div style={{ padding: '12px 16px', borderTop: '1px solid #F0EAE3', display: 'flex', gap: '8px', flexShrink: 0 }}>
                    {hasActiveFilters && <button
                      onClick={() => { clearAll(); }}
                      style={{
                        flex: 1, padding: '12px', border: '1px solid #E0D8CF',
                        borderRadius: '12px', background: '#FDFBF7',
                        fontSize: '12px', color: 'var(--smoke)', cursor: 'pointer',
                        fontFamily: 'var(--font-ui)',
                      }}
                    >
                      {l === 'fr' ? 'Réinitialiser' : 'Reset'}
                    </button>}
                    <button
                      onClick={() => setFilterSheetKey(null)}
                      style={{
                        flex: 2, padding: '12px', border: 'none',
                        borderRadius: '12px', background: '#6B4423',
                        fontSize: '13px', fontWeight: 600, color: '#fff',
                        cursor: 'pointer', fontFamily: 'var(--font-ui)',
                      }}
                    >
                      {l === 'fr'
                        ? `Voir ${filtered.length} pizza${filtered.length !== 1 ? 's' : ''}`
                        : `Show ${filtered.length} pizza${filtered.length !== 1 ? 's' : ''}`}
                    </button>
                  </div>
                )}
              </div>
            </>
          )}

          {/* The number of results is said only while it differs from the pool named in the search field.
              Round 67 (10): one row, the first active filter by name with its ×, "+1" for the others (tap: all of them, each
              with its own ×), the count and Clear ("Vegetarian × · 5 pizzas · Clear"); a filter goes only by its own tap. */}
          {hasActiveFilters && (() => {
            const activeChips: { label: string; onRemove: () => void }[] = [];
            filter.occasion.forEach(o => activeChips.push({
              label: OCCASION_LABELS[o][l],
              onRemove: () => toggleOccasion(o),
            }));
            filter.dietary.forEach(d => activeChips.push({
              label: ({veg:l==='fr'?'Végétarien':'Vegetarian',vegan:'Vegan',pescatarian:l==='fr'?'Pescatarien':'Pescatarian',dairy_free:l==='fr'?'Sans lactose':'Dairy-free'} as Record<string,string>)[d] ?? d,
              onRemove: () => toggleDietary(d),
            }));
            if (filter.complexity !== null) {
              const cLabels: Record<number, string> = { 1: l === 'fr' ? 'Sans prépa' : 'No cook', 2: l === 'fr' ? 'Prépa rapide' : 'Light prep', 3: l === 'fr' ? 'À cuisiner' : 'Cooked' };
              activeChips.push({ label: cLabels[filter.complexity] ?? String(filter.complexity), onRemove: () => setComplexity(null) });
            }
            (filter.ingredientChips ?? []).forEach(ic => activeChips.push({
              label: INGREDIENT_CHIPS.flatMap(group => group.items).find(item => item.search === ic)?.[l] ?? ic,
              onRemove: () => setFilter((p: FilterState) => ({ ...p, ingredientChips: (p.ingredientChips ?? []).filter(c => c !== ic) })),
            }));
            if (filter.base !== null) activeChips.push({ label: BASE_LABELS[filter.base][l], onRemove: () => setBase(null) });
            if (filter.region !== null) {
              activeChips.push({ label: REGION_NAMES[filter.region][l], onRemove: () => setRegion(null) });
            } else if ((filter.regions ?? []).length > 0) {
              const groupLabel = regionParent === 'italy' ? (l === 'fr' ? 'Italie' : 'Italy')
                : regionParent === 'france' ? 'France'
                : regionParent === 'asia' ? 'Asia'
                : (l === 'fr' ? 'Fusion' : 'Fusion');
              activeChips.push({ label: groupLabel, onRemove: () => { setRegions(null); setRegionParent('all'); } });
            }
            if (filter.season !== 'all') activeChips.push({ label: SEASON_LABELS[filter.season][l], onRemove: () => setSeason('all') });
            filter.wine.forEach(w => activeChips.push({ label: WINE_CATEGORY_LABELS[w][l], onRemove: () => toggleWine(w) }));
            if (filter.budget !== null) activeChips.push({ label: BUDGET_LABELS[filter.budget][l], onRemove: () => setBudget(null) });
            const [first, ...others] = activeChips;
            const chip = (c: { label: string; onRemove: () => void }, i: number) => <button key={i} type="button" data-active-filter onClick={c.onRemove} aria-label={l === 'fr' ? `Retirer le filtre ${c.label}` : `Remove the ${c.label} filter`} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, minHeight: 44, padding: '0 4px', border: 0, background: 'transparent', font: 'inherit', fontSize: 14, fontWeight: 600, color: 'var(--terra)', cursor: 'pointer', whiteSpace: 'nowrap' }}>{c.label}<span aria-hidden="true" style={{ fontWeight: 400 }}>×</span></button>;
            return <div data-results-count style={{ flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                {first && chip(first, 0)}
                {others.length > 0 && <button type="button" data-active-more aria-expanded={showAllActive} onClick={() => setShowAllActive(v => !v)} style={{ minHeight: 44, minWidth: 44, padding: '0 4px', border: 0, background: 'transparent', font: 'inherit', fontSize: 14, fontWeight: 600, color: 'var(--terra)', cursor: 'pointer' }}>{`+${others.length}`}</button>}
                <span style={{ fontSize: 14, color: 'var(--ash)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }}>
                  {`${filtered.length} pizza${filtered.length !== 1 ? 's' : ''}`}
                </span>
                <button type="button" onClick={clearAll} style={{ marginLeft: 'auto', fontSize: 14, color: 'var(--terra)', background: 'none', border: 'none', cursor: 'pointer', padding: '0 4px', minHeight: 44, font: 'inherit', whiteSpace: 'nowrap' }}>
                  {l === 'fr' ? 'Effacer' : 'Clear'}
                </button>
              </div>
              {showAllActive && others.length > 0 && <div data-active-all style={{ display: 'flex', flexWrap: 'wrap', columnGap: 8 }}>{others.map((c, i) => chip(c, i + 1))}</div>}
            </div>;
          })()}

          {/* ── Cards + dessert + summary ── */}
          <div>

            <div>

              {/* No creations yet: the way to make one sits above the first pizza, not beside a counter. */}
              {/* Round 68 (06): "+ Create" sits in the heading row. */}
              {/* Mes pizzas — only once the baker has creations; the menu
                  always comes before the invitation to leave it */}
              {customPizzas.some(p => pizzaCourse === 'sweet' ? p.category === 'dessert' : p.category !== 'dessert') && (
              <div style={{ padding: '8px 12px 0', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '4px 2px 0' }}>
                  <span style={{ fontFamily: 'var(--font-ui)', fontSize: '11px', color: 'var(--smoke)', textTransform: 'uppercase', letterSpacing: '1.5px' }}>
                    {/* Round 95: "My pizzas" is the cooking cards' title; the baker's own pizzas are their creations. */}
                    {l === 'fr' ? 'Mes créations' : 'My creations'}
                  </span>
                  <button
                    onClick={() => setCreateOpen(true)}
                    style={{
                      border: '1px dashed rgba(107, 68, 35,0.45)', borderRadius: '12px',
                      background: 'rgba(107, 68, 35,0.04)', padding: '4px 12px', cursor: 'pointer',
                      fontFamily: 'var(--font-ui)', fontSize: '11px', color: '#6B4423',
                    }}
                  >
                    {l === 'fr' ? '+ Nouvelle' : '+ New'}
                  </button>
                </div>
                {filteredCustom.length === 0 && (
                  <div style={{ fontSize: '11px', color: 'var(--smoke)', fontFamily: 'var(--font-ui)', padding: '2px 2px 4px' }}>
                    {l === 'fr' ? 'Aucune de vos pizzas ne correspond aux filtres actifs.' : 'None of your pizzas match the active filters.'}
                  </div>
                )}
                {filteredCustom.map(pizza => (
                  <div key={pizza.id} style={{ position: 'relative' }}>
                    <PizzaCard
                      pizza={pizza}
                      qty={getQty(pizza.id)}
                      locale={locale}
                      styleKey={styleKey}
                      preheatLeadMin={preheatLeadMin}
                      onQtyChange={(delta, e) => { e.stopPropagation(); changeQty(pizza.id, delta); }}
                      onTap={() => setSheetId(pizza.id)}
                    />
                    <button
                      onClick={e => { e.stopPropagation(); const d = loadCustomPizzas().find(x => x.id === pizza.id); if (d) setEditDef(d); }}
                      title={l === 'fr' ? 'Modifier' : 'Edit'}
                      style={{
                        position: 'absolute', top: '6px', right: '6px',
                        border: '1px solid #E8E0D5', borderRadius: '12px', padding: '3px 8px',
                        background: 'rgba(253,251,247,0.92)', cursor: 'pointer',
                        fontFamily: 'var(--font-ui)', fontSize: '11px', color: '#6B4423',
                      }}
                    ></button>
                  </div>
                ))}
              </div>
              )}

              {/* Pizza cards */}
              <div style={{ padding: '8px 0', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {visibleFiltered.map(pizza => (
                  <PizzaCard
                    key={pizza.id}
                    pizza={pizza}
                    qty={getQty(pizza.id)}
                    locale={locale}
                    styleKey={styleKey}
                    preheatLeadMin={preheatLeadMin}
                    onQtyChange={(delta, e) => { e.stopPropagation(); changeQty(pizza.id, delta); }}
                    onTap={() => setSheetId(pizza.id)}
                  />
                ))}
                {filtered.length === 0 && (
                  <div style={{ textAlign: 'center', padding: '24px 16px 8px', color: 'var(--smoke)', fontSize: '13px' }}>
                    {l === 'fr'
                      ? 'Aucune pizza ne correspond — essayez d\'effacer les filtres'
                      : 'No pizzas match — try clearing some filters'}
                  </div>
                )}
                {pizzaPageCount > 1 && (
                  <nav
                    aria-label={l === 'fr' ? 'Pages de pizzas' : 'Pizza pages'}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      gap: '8px', padding: '12px 0 4px',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setPizzaPage(page => Math.max(0, page - 1))}
                      disabled={pizzaPage === 0}
                      style={{
                        ...SECONDARY_CTA, flex: 1, minHeight: '44px', padding: '10px 12px',
                        opacity: pizzaPage === 0 ? 0.45 : 1,
                        cursor: pizzaPage === 0 ? 'default' : 'pointer',
                      }}
                    >
                      {l === 'fr' ? '← Précédent' : '← Previous'}
                    </button>
                    <span style={{ minWidth: '76px', textAlign: 'center', fontSize: '12px', color: 'var(--smoke)' }}>
                      {/* Round 65 (P6): "1 / 10" read as "1 of 10 pizzas". */}
                      {l === 'fr' ? `Page ${pizzaPage + 1} sur ${pizzaPageCount}` : `Page ${pizzaPage + 1} of ${pizzaPageCount}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPizzaPage(page => Math.min(pizzaPageCount - 1, page + 1))}
                      disabled={pizzaPage >= pizzaPageCount - 1}
                      style={{
                        ...SECONDARY_CTA, flex: 1, minHeight: '44px', padding: '10px 12px',
                        opacity: pizzaPage >= pizzaPageCount - 1 ? 0.45 : 1,
                        cursor: pizzaPage >= pizzaPageCount - 1 ? 'default' : 'pointer',
                      }}
                    >
                      {l === 'fr' ? 'Suivant →' : 'Next →'}
                    </button>
                  </nav>
                )}
              </div>

            </div>

            {(createOpen || editDef) && (
              <CreatePizzaSheet
                locale={locale}
                initial={editDef ?? undefined}
                onClose={() => { setCreateOpen(false); setEditDef(null); }}
                onCreated={() => setCustomVersion(v => v + 1)}
              />
            )}

            <p data-pick-announce aria-live="polite" className="bh-visually-hidden">{pickAnnounce}</p>
            {/* ── Sheet overlay ── */}
            {sheetPizza && (
              <PizzaSheet
                pizza={sheetPizza}
                qty={getQty(sheetPizza.id)}
                locale={locale}
                styleKey={styleKey}
                onQtyChange={delta => changeQty(sheetPizza.id, delta)}
                onClose={() => setSheetId(null)}
              />
            )}
          </div>
        </>
      )}

      {/* ══════════════════════════════════════
          SHOPPING pill — placeholder for Prompt 8
      ══════════════════════════════════════ */}
      {activePill === 'shopping' && (
        <>
        <ShoppingList forward={forward}
          baseReady={baseReady}
          storagePrefix={storagePrefix}
          qtys={qtys}
          locale={locale}
          numItems={numItems}
          styleKey={styleKey}
          recipeIngredients={recipeIngredients}
          onGoPrep={() => onPillChange('party')}
          onGoPizzas={() => onPillChange('pizzas')}
          onBackToRecipe={onBackToRecipe}
          backLabel={shoppingBackLabel}
          active={active}
          onTrimPicks={removeExtra}
        />

        </>
      )}

      {/* ══════════════════════════════════════
          PARTY TIME pill — placeholder for Prompt 9
      ══════════════════════════════════════ */}
      {activePill === 'party' && (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px', color: 'var(--smoke)', fontSize: '13px', textAlign: 'center' }}>
          {l === 'fr' ? 'Au four ! — bientôt disponible' : 'Let\'s cook — coming soon'}
        </div>
      )}

      {/* ── Summary sheet ── */}
      {summarySheetOpen && (
        <>
          <div
            onClick={closeSummary}
            style={{ position: 'fixed', inset: 0, background: 'rgba(43, 36, 32,0.52)', zIndex: 160 }}
          />
          <div
            role="dialog" aria-modal="true" aria-label={summaryTitle}
            ref={summaryDialogRef} tabIndex={-1}
            onKeyDown={e => {
              if (e.key === 'Escape') { e.stopPropagation(); closeSummary(); }
              if (e.key !== 'Tab') return;
              const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter(el=>el.getClientRects().length>0);
              const first=items[0],last=items[items.length-1];
              if (!first) { e.preventDefault(); e.currentTarget.focus(); }
              else if (e.shiftKey&&(document.activeElement===first||document.activeElement===e.currentTarget)) { e.preventDefault(); last.focus(); }
              else if (!e.shiftKey&&document.activeElement===last) { e.preventDefault(); first.focus(); }
            }}
            onClick={e => e.stopPropagation()}
            style={{
              position: 'fixed', bottom: 0, left: 0, right: 0,
              background: '#FDFBF7', borderRadius: '20px 20px 0 0',
              maxHeight: '75dvh', zIndex: 161, display: 'flex', flexDirection: 'column', overflow: 'hidden',
              ...sheetTransform('summary'),
            }}
          >
            {sheetHandle('summary', closeSummary)}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px 12px', flexShrink: 0, borderBottom: '1px solid #F0EAE3' }}>
              <span style={SHEET_TITLE}>
                {summaryTitle}
              </span>
              <button onClick={closeSummary}
                aria-label={l === 'fr' ? 'Fermer' : 'Close'}
                style={SHEET_CLOSE}>✕</button>
            </div>
            <div style={{ overflowY: 'auto', flex: 1, paddingBottom: 'calc(24px + env(safe-area-inset-bottom, 0px))' }}>

                <>
                  {Object.entries(qtys).filter(([, q]) => (q as number) > 0).map(([pizzaId, qty]) => {
                    const pizza = getPizzaById(pizzaId);
                    if (!pizza) return null;
                    return (
                      <div key={pizzaId} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderBottom: '0.5px solid #F0EAE3' }}>
                        <span style={{ fontSize: '15px', color: 'var(--char)', fontFamily: 'var(--font-ui)', flex: 1 }}>
                          {usEnglish(pizza.name[l] ?? pizza.name.en, l)}
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <button aria-label={`− ${pizza.name[l] ?? pizza.name.en}`} onClick={() => changeQty(pizzaId, -1)} style={{ width: '44px', height: '44px', flexShrink: 0, borderRadius: '50%', border: '1px solid #E0D8CF', background: '#FDFBF7', cursor: 'pointer', fontSize: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center', lineHeight: 1 }}>−</button>
                          <span style={{ fontSize: '15px', fontWeight: 600, minWidth: '20px', textAlign: 'center', fontFamily: 'var(--font-ui)', color: 'var(--char)' }}>{qty as number}</span>
                          <button aria-label={`+ ${pizza.name[l] ?? pizza.name.en}`} onClick={() => changeQty(pizzaId, 1)} style={{ width: '44px', height: '44px', flexShrink: 0, borderRadius: '50%', border: '1px solid var(--border)', background: 'var(--warm)', cursor: 'pointer', fontSize: '15px', color: 'var(--char)', display: 'flex', alignItems: 'center', justifyContent: 'center', lineHeight: 1 }}>+</button>
                        </div>
                      </div>
                    );
                  })}
                  {/* Dough awareness */}
                  {(() => {
                    if (totalQty <= numItems) return null;
                    if (!doughConfigured) return (
                      <div
                        onClick={() => { closeSummary(); onGoToMyDough?.(); }}
                        style={{
                          margin: '8px 14px 0',
                          padding: '12px 12px',
                          background: 'rgba(107, 68, 35,0.06)',
                          border: '1px solid rgba(107, 68, 35,0.15)',
                          borderRadius: '16px',
                          cursor: onGoToMyDough ? 'pointer' : 'default',
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        }}
                      >
                        <span style={{ fontSize: '12px', color: 'var(--smoke)', fontFamily: 'var(--font-ui)' }}>
                          {l === 'fr'
                            ? 'Définissez vos quantités dans Mes choix'
                            : 'Set your dough quantities in My choices'}
                        </span>
                        <span style={{ fontSize: '12px', color: '#6B4423', fontFamily: 'var(--font-ui)' }}>→</span>
                      </div>
                    );
                    return (
                      <div
                        onClick={() => { closeSummary(); onGoToMyDough?.(); }}
                        style={{
                          margin: '8px 14px 0',
                          padding: '12px 12px',
                          background: 'rgba(156, 130, 72,0.08)',
                          border: '1px solid rgba(156, 130, 72,0.3)',
                          borderRadius: '16px',
                          cursor: onGoToMyDough ? 'pointer' : 'default',
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        }}
                      >
                        <span style={{ fontSize: '12px', color: 'var(--smoke)', fontFamily: 'var(--font-ui)' }}>
                          {l === 'fr'
                            ? (baseReady?'Prévoyez plus de pâte ou réduisez votre sélection.':'Vous aurez peut-être besoin de plus de pâte — ajustez dans Mes choix')
                            : (baseReady?'Allow more dough or reduce your selection.':'You may need more dough — adjust in My choices')}
                        </span>
                        <span style={{ fontSize: '12px', color: 'var(--gold-text)', fontFamily: 'var(--font-ui)' }}>→</span>
                      </div>
                    );
                  })()}
                </>

            </div>
            <div style={{padding:'12px 16px',display:'grid',gap:8,borderTop:'1px solid var(--border)'}}>
              <button type="button" onClick={()=>{closeSummary();if(directSelectionReturn&&onSelectionDone)onSelectionDone();else if(baseReady)onPillChange('party');else if(onSelectionDone)onSelectionDone();else onPillChange('shopping');}} style={NEXT_CTA}>{directSelectionReturn?selectionDoneLabel:baseReady?(l==='fr'?'Préparer les garnitures':'Prepare toppings'):selectionDoneLabel??(l==='fr'?'Voir les courses':'View shopping')}</button>
              {(baseReady||!doughConfigured)&&!selectionBackLabel&&<button type="button" onClick={()=>{closeSummary();onPillChange(baseReady?'shopping':'party');}} style={SECONDARY_CTA}>{baseReady?(l==='fr'?'Voir les courses':'View shopping'):(l==='fr'?'Préparer les garnitures':'Prepare toppings')}</button>}
            </div>
          </div>
        </>
      )}

      {/* ── Style picker bottom sheet ── */}
      {showStylePicker && (
        <>
          <div
            onClick={closeStylePicker}
            style={{
              position: 'fixed', inset: 0,
              background: 'rgba(43, 36, 32,0.5)',
              zIndex: 200,
            }}
          />
          <div
            onClick={e => e.stopPropagation()}
            style={{
              position: 'fixed', bottom: 0, left: 0, right: 0,
              background: '#FDFBF7',
              borderRadius: '20px 20px 0 0',
              maxHeight: '70dvh',
              zIndex: 201,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              ...sheetTransform('style'),
            }}
          >
            {sheetHandle('style', closeStylePicker)}
            <div style={{
              ...SHEET_TITLE,
              padding: '12px 16px 8px',
              flexShrink: 0,
            }}>
              {l === 'fr' ? 'Choisir un style de pizza' : 'Choose a pizza style'}
            </div>
            <div style={{ overflowY: 'auto', flex: 1, paddingBottom: 'calc(24px + env(safe-area-inset-bottom, 0px))' }}>
              {[
                { key: 'neapolitan' },
                { key: 'contemporary' },
                { key: 'sourdough'  },
                { key: 'pizza_romana' },
                { key: 'roman'      },
                { key: 'newyork'    },
                { key: 'pan'        },
              ].map(({ key }, idx, arr) => {
                const isSelected = styleKey === key;
                const isDoughStyle = key === activeStyleKey;
                const name = l === 'fr'
                  ? (STYLE_NAMES_FR[key] ?? key)
                  : (STYLE_NAMES[key] ?? key);
                return (
                  <div
                    key={key}
                    onClick={() => {
                      closeStylePicker();
                      onStyleKeyChange?.(key);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      padding: '16px 16px',
                      borderBottom: idx < arr.length - 1
                        ? '1px solid var(--border)' : 'none',
                      cursor: 'pointer',
                      background: isSelected
                        ? 'rgba(107, 68, 35,0.06)' : 'transparent',
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <div style={{
                        fontFamily: 'var(--font-ui)',
                        fontSize: '15px', fontWeight: 600,
                        color: 'var(--char)',
                      }}>
                        {name}
                      </div>
                    </div>
                    {isDoughStyle && (
                      <span style={{
                        fontFamily: 'var(--font-ui)',
                        fontSize: '11px',
                        color: 'var(--gold-text)',
                        background: 'rgba(156, 130, 72,0.15)',
                        borderRadius: '8px',
                        padding: '2px 8px',
                        marginRight: '8px',
                        flexShrink: 0,
                      }}>
                        {l === 'fr' ? 'Votre pâte' : 'Your dough'}
                      </span>
                    )}
                    {isSelected && (
                      <span style={{
                        fontFamily: 'var(--font-ui)',
                        fontSize: '14px',
                        color: 'var(--terra)',
                        flexShrink: 0,
                      }}>
                        ✓
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
            <div style={{
              padding: '12px 16px 20px',
              fontSize: '11px',
              color: 'var(--smoke)',
              fontFamily: 'var(--font-ui)',
              fontStyle: 'italic',
              borderTop: '1px solid var(--border)',
              flexShrink: 0,
            }}>
              {l === 'fr'
                ? 'Changer le style ici ne modifie pas votre recette de pâte.'
                : 'Changing style here does not change your dough recipe.'}
            </div>
          </div>
        </>
      )}

      {/* ── Sticky bar — always visible when pizzas pill active ──
           Hidden while the mobile keyboard is open: fixed bars anchor to the
           visual viewport and would float mid-screen above the keyboard. */}
      {active && activePill === 'pizzas' && (totalQty > 0 || !!onSelectionDone) && !keyboardOpen && !sheetId && !filterSheetKey && !summarySheetOpen && !createOpen && !showStylePicker && (
        <div data-companion-action style={{
          // The bar sits ON the home indicator, so it pins to bottom 0 and
          // carries the safe-area inset as padding instead. Offsetting by
          // bottomNavH AND padding by the inset counted the same gap twice,
          // and on a rounded screen the second line still landed in the curve.
          position: 'fixed', bottom: 0, left: 0, right: 0,
          // The only dark surface below the header, which is why this bar read
          // as belonging to a different product. Sticky is right — you need
          // the count and the way out while browsing — the costume was not.
          // Warm surface, hairline top, and the shadow doing the lifting.
          background: 'var(--warm)',
          borderTop: '1px solid var(--border)',
          boxShadow: '0 -4px 14px -10px rgba(26,22,18,0.5)',
          // 18px -> 24px. The inset was already here (and must not be paired
          // with a bottomNavH offset — see the comment on the scroll container,
          // that double-counted the same gap). What was too small is the
          // additive constant against the bar's recast surface. Matched by the
          // three sheet bodies above, whose last row used to sit under the
          // home indicator with no inset at all.
          padding: '10px 16px calc(10px + env(safe-area-inset-bottom, 0px))',
          display: 'flex', alignItems: 'center', gap: '12px',
          justifyContent: 'space-between',
          zIndex: 90,
        }} className="bh-pizza-bar">
          {/* The bar goes back and forward only; the tally under the title opens the selection (14 Nov 2026 audit). */}
          {(!directSelectionReturn||selectionBackLabel)&&onSelectionBack&&<button type="button" className="bh-back-action" onClick={onSelectionBack}><BackLabel text={directSelectionReturn?selectionBackLabel:(l==='fr'?'Étape précédente':'Previous step')}/></button>}
          {/* Late toppings: the return is the back control, the shopping list the way on (16 Nov 2026 design review). */}
          {/* Round 45 (10): more pizzas than balls no longer turns the bar into "Remove 2 pizzas": the line under the title
              says it with both ways, the shopping list says it again, and the baker goes on (inform, don't force). */}
          {selectionForward&&directSelectionReturn&&!selectionBackLabel&&onSelectionDone&&<button type="button" className="bh-back-action" onClick={onSelectionDone}><BackLabel text={selectionDoneLabel}/></button>}
          {/* Round 70 (10, owner): over-picked, the one brown button is the fix ("Remove 1 pizza"); the line under the
              title keeps "add a ball", and Shopping stays one tap away in the bar's "Your bake". */}
          {countKnown&&totalQty>numItems ? (()=>{
            const extra=totalQty-numItems;
            const cta=oneLineCta(l==='fr'?`Retirer ${extra} pizza${extra>1?'s':''}`:`Remove ${extra} pizza${extra>1?'s':''}`);
            return <button type="button" data-fix-over-pick className={cta.className} aria-label={cta['aria-label']} onClick={removeExtra} style={{...NEXT_CTA,width:'100%',minHeight:44}}>{cta.children}</button>;
          })() : selectionForward&&directSelectionReturn&&!selectionBackLabel ? (()=>{
            const cta=oneLineCta(selectionForward.label);
            return <button type="button" className={cta.className} aria-label={cta['aria-label']} onClick={selectionForward.onClick} style={{...NEXT_CTA,width:'100%',minHeight:44}}>{cta.children}</button>;
          })() : (()=>{
            const label=directSelectionReturn&&onSelectionDone ? selectionDoneLabel : totalQty === 0 ? (onSelectionDone&&!baseReady?(selectionDoneLabel??(l==='fr'?'Définir ma recette':'Set up my recipe')):(l === 'fr' ? 'Choisissez vos pizzas' : 'Choose your pizzas')) : (l === 'fr' ? `Voir ma sélection · ${totalQty} pizza${totalQty > 1 ? 's' : ''}` : `Review selection · ${totalQty} pizza${totalQty > 1 ? 's' : ''}`);
            const oneLine=label&&/ →$/.test(label)?oneLineCta(label):null;
            return <button type="button" disabled={selectionActionDisabled} className={oneLine?.className} aria-label={oneLine?.['aria-label']} onClick={() => (totalQty===0||directSelectionReturn)?onSelectionDone?.():setSummarySheetOpen(true)} style={{...NEXT_CTA,width:'100%',minHeight:44,opacity:selectionActionDisabled ? .65 : 1}}>
              {oneLine?oneLine.children:label}
            </button>;
          })()}

        </div>
      )}

    </div>
  );
}
