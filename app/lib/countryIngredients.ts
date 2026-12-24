/** Round 96 (owner, 22 Dec 2026: "make database of country ingredient exhaustive and useful"): one table of what each
 *  shopping item is called on the shelf and where to look for it, per country.
 *
 *  Rules (owner):
 *  - Every chain named here was checked on the retailer's own online shop for that kind of product (product pages listed
 *    in the round's sources file); a kind with no checked chain names the shop type only ("Any supermarket", "Italian
 *    deli"), never a guessed chain.
 *  - Where to look leads with the chains found across the whole country (national); a regional, city-centre or trade-only
 *    shop is an extra, after them, labelled where it matters ("Metro (trade only)").
 *  - No prices. Data only: quantities, recipes and plans do not read this file.
 */
import type { ShoppingContext } from './toppingTypes';

export type Place = ShoppingContext;
type L = { en: string; fr: string };
/** French typography for every French string (round 95's rule): a narrow no-break space before « : ; ! ? » and « % »,
 *  no-break spaces inside guillemets. */
const frType = (text: string) => text.replace(/ ([:;!?%])/g, '\u202f$1').replace(/« /g, '«\u00a0').replace(/ »/g, '\u00a0»');
const t = (en: string, fr: string): L => ({ en, fr: frType(fr) });
/** The countries with their own names and shops (Vietnam since round 97, Thailand since 24 Dec 2026); International is
 *  the generic entry. */
export const COUNTRIES: Place[] = ['singapore', 'france', 'uk', 'us', 'australia', 'canada', 'vietnam', 'thailand'];

// ── Shop types ─────────────────────────────────────────────────────────────────────────────────────────────────────
export type ShopType = 'supermarket' | 'supermarket_deli' | 'greengrocer' | 'wet_market' | 'italian_deli' | 'cheese_counter'
  | 'cheese_shop' | 'butcher' | 'halal_butcher' | 'fishmonger' | 'asian_grocer' | 'japanese_grocer' | 'middle_eastern_grocer'
  | 'spanish_deli' | 'charcuterie' | 'delicatessen' | 'world_foods' | 'baking_supplier' | 'bakery_ask' | 'organic_shop' | 'online'
  | 'imported_foods';
export const SHOP_TYPE_LABEL: Record<ShopType, L> = {
  supermarket: t('Any supermarket', 'Tout supermarché'),
  supermarket_deli: t('Supermarket deli counter', 'Rayon charcuterie des supermarchés'),
  greengrocer: t('Greengrocer or market', 'Primeur ou marché'),
  wet_market: t('Wet market', 'Marché (wet market)'),
  italian_deli: t('Italian deli', 'Épicerie italienne'),
  cheese_counter: t('Supermarket cheese counter', 'Rayon fromage à la coupe'),
  cheese_shop: t('Cheese shop', 'Fromagerie'),
  butcher: t('Butcher', 'Boucherie'),
  halal_butcher: t('Halal butcher', 'Boucherie halal'),
  fishmonger: t('Fishmonger', 'Poissonnerie'),
  asian_grocer: t('Asian grocer', 'Épicerie asiatique'),
  japanese_grocer: t('Japanese or Korean grocer', 'Épicerie japonaise ou coréenne'),
  middle_eastern_grocer: t('Middle Eastern grocer', 'Épicerie orientale'),
  spanish_deli: t('Spanish deli', 'Épicerie espagnole'),
  charcuterie: t('Charcuterie', 'Charcuterie'),
  delicatessen: t('Delicatessen', 'Épicerie fine'),
  world_foods: t('World-foods aisle', 'Rayon produits du monde'),
  baking_supplier: t('Baking supplier', 'Magasin de fournitures de pâtisserie'),
  bakery_ask: t('Ask a bakery', 'Demandez à une boulangerie'),
  organic_shop: t('Organic shop', 'Magasin bio'),
  online: t('Online', 'En ligne'),
  imported_foods: t('Imported-food shop', 'Épicerie de produits importés'),
};

// ── Chains ─────────────────────────────────────────────────────────────────────────────────────────────────────────
/** national: stores across the whole country · regional: some regions only · urban: mostly city centres · trade: a trade
 *  card is needed · specialist: a specialist shop or supplier · online: delivery only. */
export type Scope = 'national' | 'regional' | 'urban' | 'trade' | 'specialist' | 'online';
export const CHAINS: Record<string, { name: L; place: Place; scope: Scope }> = {
  fairprice: { name: t('FairPrice', 'FairPrice'), place: 'singapore', scope: 'national' },
  cold_storage: { name: t('Cold Storage', 'Cold Storage'), place: 'singapore', scope: 'national' },
  sheng_siong: { name: t('Sheng Siong', 'Sheng Siong'), place: 'singapore', scope: 'national' },
  phoon_huat: { name: t('Phoon Huat (baking supplier)', 'Phoon Huat (fournitures de pâtisserie)'), place: 'singapore', scope: 'specialist' },
  leclerc: { name: t('E.Leclerc', 'E.Leclerc'), place: 'france', scope: 'national' },
  carrefour: { name: t('Carrefour', 'Carrefour'), place: 'france', scope: 'national' },
  intermarche: { name: t('Intermarché', 'Intermarché'), place: 'france', scope: 'national' },
  super_u: { name: t('Super U / Hyper U', 'Super U / Hyper U'), place: 'france', scope: 'national' },
  auchan: { name: t('Auchan', 'Auchan'), place: 'france', scope: 'national' },
  lidl_fr: { name: t('Lidl', 'Lidl'), place: 'france', scope: 'national' },
  tesco: { name: t('Tesco', 'Tesco'), place: 'uk', scope: 'national' },
  sainsburys: { name: t('Sainsbury’s', 'Sainsbury’s'), place: 'uk', scope: 'national' },
  asda: { name: t('Asda', 'Asda'), place: 'uk', scope: 'national' },
  morrisons: { name: t('Morrisons', 'Morrisons'), place: 'uk', scope: 'national' },
  aldi_uk: { name: t('Aldi', 'Aldi'), place: 'uk', scope: 'national' },
  lidl_uk: { name: t('Lidl', 'Lidl'), place: 'uk', scope: 'national' },
  walmart: { name: t('Walmart', 'Walmart'), place: 'us', scope: 'national' },
  kroger: { name: t('Kroger (and its banners)', 'Kroger (et ses enseignes)'), place: 'us', scope: 'national' },
  target: { name: t('Target', 'Target'), place: 'us', scope: 'national' },
  costco: { name: t('Costco (members)', 'Costco (adhérents)'), place: 'us', scope: 'national' },
  coles: { name: t('Coles', 'Coles'), place: 'australia', scope: 'national' },
  woolworths: { name: t('Woolworths', 'Woolworths'), place: 'australia', scope: 'national' },
  aldi_au: { name: t('ALDI', 'ALDI'), place: 'australia', scope: 'national' },
  loblaws: { name: t('Loblaws stores (Superstore, No Frills…)', 'Magasins Loblaw (Maxi, Provigo, Superstore…)'), place: 'canada', scope: 'national' },
  sobeys: { name: t('Sobeys (Safeway, IGA…)', 'Sobeys (IGA, Safeway…)'), place: 'canada', scope: 'national' },
  walmart_ca: { name: t('Walmart', 'Walmart'), place: 'canada', scope: 'national' },
  // Round 97, Vietnam (sources file of the round): WinMart (Masan's WinCommerce, about 4,600 outlets) and Bách Hóa Xanh
  // (about 2,000) are national; LOTTE Mart (16 stores) and AEON (malls and supermarkets) are in the large cities; MM Mega
  // Market (formerly Metro) asks for a free member card; Annam Gourmet is an imported-food shop in Ho Chi Minh City and
  // Hanoi; Lazada and Tiki deliver only. GO! / Big C: no product page found for any kind, so never named.
  winmart: { name: t('WinMart', 'WinMart'), place: 'vietnam', scope: 'national' },
  bhx: { name: t('Bách Hóa Xanh', 'Bách Hóa Xanh'), place: 'vietnam', scope: 'national' },
  lotte_vn: { name: t('LOTTE Mart', 'LOTTE Mart'), place: 'vietnam', scope: 'urban' },
  aeon_vn: { name: t('AEON', 'AEON'), place: 'vietnam', scope: 'urban' },
  mm_vn: { name: t('MM Mega Market (member card)', 'MM Mega Market (carte de membre)'), place: 'vietnam', scope: 'trade' },
  annam: { name: t('Annam Gourmet (Ho Chi Minh City, Hanoi)', 'Annam Gourmet (Hô Chi Minh-Ville, Hanoï)'), place: 'vietnam', scope: 'specialist' },
  lazada_vn: { name: t('Lazada (online)', 'Lazada (en ligne)'), place: 'vietnam', scope: 'online' },
  tiki: { name: t('Tiki (online)', 'Tiki (en ligne)'), place: 'vietnam', scope: 'online' },
  // Thailand (owner, 24 Dec 2026; sources file of the round): Big C (about 1,950 outlets), Lotus's and Tops (over 700
  // outlets) are found across the country; Villa Market, Gourmet Market and Foodland are mostly in Bangkok, with a few
  // stores in other cities; Makro (over 170 stores) sells to trade in large packs and anyone may shop there; Lazada
  // delivers only. MaxValu: no product page found for any kind, so never named.
  bigc: { name: t('Big C', 'Big C'), place: 'thailand', scope: 'national' },
  lotuss: { name: t('Lotus’s', 'Lotus’s'), place: 'thailand', scope: 'national' },
  tops_th: { name: t('Tops', 'Tops'), place: 'thailand', scope: 'national' },
  villa: { name: t('Villa Market (mostly Bangkok)', 'Villa Market (surtout Bangkok)'), place: 'thailand', scope: 'urban' },
  gourmet_th: { name: t('Gourmet Market (mostly Bangkok)', 'Gourmet Market (surtout Bangkok)'), place: 'thailand', scope: 'urban' },
  foodland: { name: t('Foodland (Bangkok, Pattaya)', 'Foodland (Bangkok, Pattaya)'), place: 'thailand', scope: 'urban' },
  makro_th: { name: t('Makro (wholesale packs)', 'Makro (conditionnements de gros)'), place: 'thailand', scope: 'trade' },
  lazada_th: { name: t('Lazada (online)', 'Lazada (en ligne)'), place: 'thailand', scope: 'online' },
};

// ── Kinds: what a shop has to stock ────────────────────────────────────────────────────────────────────────────────
export type Kind = 'produce' | 'herb' | 'pantry' | 'dairy' | 'cheese_common' | 'fresh_mozzarella' | 'pizza_mozzarella' | 'burrata'
  | 'italian_fresh_specialty' | 'italian_hard_cheese' | 'ricotta_mascarpone' | 'cheese_specialty' | 'french_cheese' | 'cured_italian'
  | 'nduja' | 'cured_specialty' | 'spanish_cured' | 'french_charcuterie' | 'meat' | 'sausage_specialty' | 'seafood' | 'canned_fish'
  | 'smoked_fish' | 'canned_tomatoes' | 'asian' | 'japanese_korean' | 'se_asian' | 'middle_eastern' | 'sweet' | 'nuts' | 'luxury'
  | 'homemade' | 'flour_00' | 'flour_bread' | 'flour_plain' | 'flour_wholemeal' | 'flour_rye' | 'flour_semolina' | 'flour_rice'
  | 'yeast_dry' | 'yeast_fresh' | 'cream';

/** Chains checked for each kind, in the order shown (national first). Only what the sources file backs. */
const KIND_CHAINS: Partial<Record<Kind, Partial<Record<Place, string[]>>>> = {
  fresh_mozzarella: { singapore: ['fairprice', 'cold_storage'], france: ['carrefour', 'intermarche', 'super_u', 'auchan'], uk: ['tesco', 'asda', 'morrisons', 'aldi_uk', 'lidl_uk'], us: ['kroger', 'costco'], australia: ['coles', 'woolworths'], canada: ['loblaws'], thailand: ['tops_th', 'villa', 'gourmet_th', 'makro_th'] },
  burrata: { singapore: ['fairprice', 'cold_storage'], france: ['carrefour', 'intermarche', 'super_u', 'auchan', 'lidl_fr'], uk: ['tesco', 'sainsburys', 'asda', 'lidl_uk'], us: ['kroger', 'costco'], australia: ['coles', 'woolworths', 'aldi_au'], canada: ['loblaws', 'sobeys'], thailand: ['tops_th', 'villa'] },
  pizza_mozzarella: { france: ['leclerc', 'lidl_fr'], uk: ['tesco', 'asda'], us: ['walmart'], australia: ['aldi_au'], vietnam: ['bhx', 'lotte_vn', 'aeon_vn'], thailand: ['bigc', 'lotuss', 'tops_th', 'villa', 'gourmet_th', 'makro_th'] },
  italian_hard_cheese: { france: ['carrefour'], uk: ['tesco', 'morrisons'], vietnam: ['lotte_vn'], thailand: ['bigc', 'lotuss', 'tops_th', 'villa', 'makro_th'] },
  ricotta_mascarpone: { singapore: ['cold_storage'], uk: ['tesco', 'sainsburys', 'morrisons'], vietnam: ['lotte_vn', 'aeon_vn', 'mm_vn'], thailand: ['lotuss', 'tops_th', 'villa', 'gourmet_th', 'makro_th'] },
  cured_italian: { france: ['carrefour', 'intermarche', 'auchan'], uk: ['tesco', 'sainsburys', 'asda', 'morrisons'], australia: ['coles', 'woolworths', 'aldi_au'], canada: ['walmart_ca'], vietnam: ['lotte_vn', 'aeon_vn'], thailand: ['tops_th', 'villa'] },
  nduja: { uk: ['tesco', 'sainsburys'] },
  canned_tomatoes: { singapore: ['fairprice'], uk: ['tesco'], us: ['walmart', 'kroger'], australia: ['woolworths', 'aldi_au'], vietnam: ['bhx', 'lotte_vn', 'aeon_vn'], thailand: ['bigc', 'lotuss', 'tops_th', 'villa', 'makro_th'] },
  flour_00: { france: ['carrefour', 'intermarche', 'auchan'], uk: ['tesco', 'sainsburys', 'morrisons'], australia: ['coles', 'woolworths'], thailand: ['tops_th'] },
  flour_bread: { singapore: ['fairprice', 'cold_storage'], france: ['leclerc', 'carrefour', 'super_u'], uk: ['tesco', 'sainsburys', 'asda', 'aldi_uk'], us: ['walmart', 'kroger'], australia: ['coles', 'woolworths'], canada: ['sobeys'], vietnam: ['winmart', 'bhx', 'lotte_vn', 'aeon_vn', 'mm_vn'], thailand: ['bigc', 'lotuss', 'tops_th', 'villa'] },
  flour_plain: { singapore: ['fairprice', 'sheng_siong'], france: ['leclerc', 'carrefour'], uk: ['lidl_uk'], us: ['target'], australia: ['aldi_au'], canada: ['loblaws'], vietnam: ['winmart', 'bhx', 'lotte_vn', 'aeon_vn'], thailand: ['bigc', 'lotuss', 'tops_th', 'villa', 'gourmet_th', 'foodland'] },
  yeast_dry: { singapore: ['fairprice', 'cold_storage'], france: ['leclerc', 'intermarche', 'super_u', 'auchan'], uk: ['tesco', 'sainsburys', 'asda', 'morrisons', 'aldi_uk'], us: ['walmart', 'kroger', 'target'], australia: ['coles', 'woolworths'], canada: ['walmart_ca'], vietnam: ['lotte_vn', 'aeon_vn'], thailand: ['bigc', 'lotuss', 'tops_th', 'gourmet_th', 'foodland', 'makro_th'] },
  yeast_fresh: { france: ['intermarche'] },
  cream: { singapore: ['fairprice'], australia: ['woolworths'], vietnam: ['winmart', 'bhx', 'lotte_vn'], thailand: ['bigc', 'lotuss', 'tops_th', 'foodland', 'makro_th'] },
  cheese_common: { vietnam: ['lotte_vn'], thailand: ['bigc', 'lotuss', 'tops_th', 'gourmet_th'] },
  japanese_korean: { vietnam: ['lotte_vn'] },
  flour_wholemeal: { thailand: ['tops_th', 'villa'] }, flour_rye: { thailand: ['tops_th'] }, flour_semolina: { thailand: ['tops_th', 'villa'] },
};
/** Specialists and online shops named after the chains (checked: Phoon Huat's flour catalogue; round 97, Vietnam: Annam
 *  Gourmet's shop, Lazada and Tiki product pages; Thailand: a Lazada page for Caputo 00 flour). */
const KIND_EXTRAS: Partial<Record<Kind, Partial<Record<Place, string[]>>>> = {
  flour_00: { singapore: ['phoon_huat'], vietnam: ['annam'], thailand: ['lazada_th'] }, flour_bread: { singapore: ['phoon_huat'], vietnam: ['lazada_vn', 'tiki'] },
  flour_plain: { singapore: ['phoon_huat'] }, flour_wholemeal: { singapore: ['phoon_huat'] }, flour_rye: { singapore: ['phoon_huat'] },
  fresh_mozzarella: { vietnam: ['annam'] }, burrata: { vietnam: ['annam'] },
  yeast_dry: { vietnam: ['annam'] },
};

type Types = { all: ShopType[] } & Partial<Record<Place, ShopType[]>>;
const produceTypes: Types = { all: ['supermarket', 'greengrocer'], singapore: ['supermarket', 'wet_market'] };
const asianHome: ShopType[] = ['supermarket', 'wet_market'];
const KIND_TYPES: Record<Kind, Types> = {
  produce: produceTypes, herb: produceTypes,
  pantry: { all: ['supermarket'] }, dairy: { all: ['supermarket'] }, cream: { all: ['supermarket'] }, cheese_common: { all: ['supermarket'] },
  sweet: { all: ['supermarket'] }, nuts: { all: ['supermarket'] }, canned_fish: { all: ['supermarket'] }, smoked_fish: { all: ['supermarket'] },
  homemade: { all: ['supermarket'] }, canned_tomatoes: { all: ['supermarket', 'italian_deli'] },
  fresh_mozzarella: { all: ['supermarket', 'italian_deli'] }, burrata: { all: ['supermarket', 'italian_deli'] },
  pizza_mozzarella: { all: ['supermarket'] }, italian_hard_cheese: { all: ['supermarket', 'italian_deli'] }, ricotta_mascarpone: { all: ['supermarket'] },
  italian_fresh_specialty: { all: ['italian_deli', 'cheese_shop'], france: ['italian_deli', 'cheese_shop'] },
  cheese_specialty: { all: ['cheese_counter', 'cheese_shop', 'italian_deli'] },
  french_cheese: { all: ['cheese_counter', 'cheese_shop'], france: ['supermarket', 'cheese_shop'] },
  cured_italian: { all: ['supermarket_deli', 'italian_deli'] }, nduja: { all: ['italian_deli', 'delicatessen', 'online'] },
  cured_specialty: { all: ['italian_deli', 'delicatessen', 'online'] },
  spanish_cured: { all: ['spanish_deli', 'delicatessen', 'online'], france: ['supermarket_deli', 'spanish_deli'] },
  french_charcuterie: { all: ['delicatessen', 'online'], france: ['supermarket', 'charcuterie'] },
  meat: { all: ['supermarket', 'butcher'] }, sausage_specialty: { all: ['butcher', 'halal_butcher', 'supermarket'], france: ['supermarket', 'butcher'] },
  seafood: { all: ['supermarket', 'fishmonger'], singapore: ['supermarket', 'wet_market'] },
  asian: { all: ['asian_grocer', 'world_foods'], singapore: asianHome },
  japanese_korean: { all: ['japanese_grocer', 'asian_grocer'], singapore: ['supermarket', 'japanese_grocer'] },
  se_asian: { all: ['asian_grocer', 'world_foods'], singapore: asianHome },
  middle_eastern: { all: ['middle_eastern_grocer', 'world_foods'], france: ['supermarket', 'middle_eastern_grocer'] },
  luxury: { all: ['delicatessen', 'online'] },
  flour_00: { all: ['supermarket', 'italian_deli', 'online'], singapore: ['baking_supplier', 'online'] },
  flour_bread: { all: ['supermarket', 'baking_supplier'] }, flour_plain: { all: ['supermarket'] },
  flour_wholemeal: { all: ['supermarket', 'organic_shop'] }, flour_rye: { all: ['supermarket', 'organic_shop'] },
  flour_semolina: { all: ['supermarket', 'italian_deli'] }, flour_rice: { all: ['supermarket', 'asian_grocer'] },
  yeast_dry: { all: ['supermarket'] }, yeast_fresh: { all: ['bakery_ask'], france: ['supermarket', 'bakery_ask'] },
};

/** Round 97: Vietnam's shop types. Produce, meat, seafood and Asian groceries are in every supermarket and wet market (chợ);
 *  Italian, French and Spanish specialities, and most cheeses beyond mozzarella, come through imported-food shops and online
 *  sellers; a bakery-supply shop sells flours and yeast. */
const VIETNAM_TYPES: Record<Kind, ShopType[]> = {
  produce: ['supermarket', 'wet_market'], herb: ['supermarket', 'wet_market'], meat: ['supermarket', 'wet_market'],
  seafood: ['supermarket', 'wet_market'], asian: ['supermarket', 'wet_market'], se_asian: ['supermarket', 'wet_market'],
  japanese_korean: ['supermarket', 'japanese_grocer'], pantry: ['supermarket'], dairy: ['supermarket'], cream: ['supermarket', 'baking_supplier'],
  sweet: ['supermarket'], nuts: ['supermarket', 'wet_market'], canned_fish: ['supermarket'], smoked_fish: ['supermarket', 'imported_foods'],
  homemade: ['supermarket'], canned_tomatoes: ['supermarket', 'imported_foods'], cheese_common: ['supermarket', 'imported_foods'],
  pizza_mozzarella: ['supermarket', 'baking_supplier'], fresh_mozzarella: ['imported_foods', 'online'], burrata: ['imported_foods', 'online'],
  italian_fresh_specialty: ['imported_foods', 'online'], italian_hard_cheese: ['supermarket', 'imported_foods'],
  ricotta_mascarpone: ['supermarket', 'baking_supplier'], cheese_specialty: ['imported_foods', 'online'], french_cheese: ['imported_foods', 'online'],
  cured_italian: ['supermarket_deli', 'imported_foods'], nduja: ['imported_foods', 'online'], cured_specialty: ['imported_foods', 'online'],
  spanish_cured: ['imported_foods', 'online'], french_charcuterie: ['imported_foods', 'online'], sausage_specialty: ['imported_foods', 'online'],
  middle_eastern: ['imported_foods', 'online'], luxury: ['imported_foods', 'online'],
  flour_00: ['baking_supplier', 'imported_foods', 'online'], flour_bread: ['supermarket', 'baking_supplier'], flour_plain: ['supermarket'],
  flour_wholemeal: ['baking_supplier', 'imported_foods', 'online'], flour_rye: ['baking_supplier', 'imported_foods', 'online'],
  flour_semolina: ['imported_foods', 'online'], flour_rice: ['supermarket', 'wet_market'], yeast_dry: ['supermarket', 'baking_supplier'],
  yeast_fresh: ['baking_supplier', 'bakery_ask'],
};

/** Thailand's shop types (owner, 24 Dec 2026). Produce, meat, seafood and Asian groceries are in every supermarket and
 *  fresh market (talat); Italian, French and Spanish specialities come through the larger supermarkets' imported ranges,
 *  imported-food shops and online sellers; a bakery-supply shop sells flours and yeast. */
const THAILAND_TYPES: Record<Kind, ShopType[]> = {
  ...VIETNAM_TYPES,
  cream: ['supermarket', 'baking_supplier'], pizza_mozzarella: ['supermarket', 'baking_supplier'],
  flour_wholemeal: ['supermarket', 'baking_supplier', 'online'], flour_rye: ['baking_supplier', 'imported_foods', 'online'],
  flour_semolina: ['imported_foods', 'online'],
};
const PLACE_TYPES: Partial<Record<Place, Record<Kind, ShopType[]>>> = { vietnam: VIETNAM_TYPES, thailand: THAILAND_TYPES };

/** Label words for a baker shopping anywhere (the International entry). */
const KIND_LOOK: Partial<Record<Kind, L>> = {
  fresh_mozzarella: t('Look for “fior di latte” or fresh mozzarella sold in its liquid, not the firm block.', 'Cherchez « fior di latte » ou une mozzarella fraîche vendue dans son liquide, pas en bloc.'),
  pizza_mozzarella: t('Look for “low-moisture” mozzarella or mozzarella “for pizza”, as a block or grated.', 'Cherchez une mozzarella « spéciale pizza » ou « à cuire », en bloc ou râpée.'),
  burrata: t('Sold chilled beside fresh mozzarella; buy it close to the bake.', 'Vendue au frais près de la mozzarella ; achetez-la peu avant la cuisson.'),
  canned_tomatoes: t('Look for whole peeled or crushed tomatoes, or passata (sieved tomatoes).', 'Cherchez des tomates pelées entières ou concassées, ou une passata (coulis de tomates tamisées).'),
  cured_italian: t('Look at the deli counter or in the packaged continental meats.', 'Regardez au rayon charcuterie à la coupe ou parmi la charcuterie italienne en barquette.'),
  asian: t('Look in an Asian grocer or the supermarket’s world-foods aisle.', 'Regardez dans une épicerie asiatique ou au rayon produits du monde.'),
  se_asian: t('Look in an Asian grocer, often near the curry pastes.', 'Regardez dans une épicerie asiatique, souvent près des pâtes de curry.'),
  middle_eastern: t('Look in a Middle Eastern grocer or the world-foods aisle.', 'Regardez dans une épicerie orientale ou au rayon produits du monde.'),
  flour_00: t('Look for “00” or “tipo 00” flour sold for pizza, about 12–13 % protein.', 'Cherchez une farine « 00 » ou « tipo 00 » vendue pour la pizza, environ 12–13 % de protéines.'),
  flour_bread: t('Look for “bread flour” or “strong flour”, about 12–14 % protein.', 'Cherchez une farine « à pain » ou « de force », environ 12–14 % de protéines.'),
  flour_plain: t('Look for “plain” or “all-purpose” flour, not self-raising.', 'Cherchez une farine de blé ordinaire, sans levure incorporée.'),
  yeast_dry: t('Look for “instant”, “fast-action” or “easy-bake” dried yeast, in sachets.', 'Cherchez une levure de boulanger sèche « instantanée » ou « active », en sachets.'),
  yeast_fresh: t('Sold in small chilled cubes; a bakery will often sell you a little.', 'Vendue en petits cubes au frais ; une boulangerie vous en vend souvent un peu.'),
};

// ── Items ──────────────────────────────────────────────────────────────────────────────────────────────────────────
type Names = Partial<Record<Place, L>>;
type Alt = { name: L; note: L };
export interface CountryItem {
  kind: Kind;
  /** The shelf name per country where it differs from the app's own name. */
  names?: Names;
  /** True when the app's name is what every country's shelf says. */
  same?: true;
  /** A substitute where the item is hard to find there, with its honest trade-off. */
  alt?: Partial<Record<Place, Alt>>;
  /** A note for one country (what to look for on that shelf). */
  note?: Partial<Record<Place, L>>;
}
const same = (kind: Kind, extra: Omit<CountryItem, 'kind' | 'same' | 'names'> = {}): CountryItem => ({ kind, same: true, ...extra });
const named = (kind: Kind, names: Names, extra: Omit<CountryItem, 'kind' | 'same' | 'names'> = {}): CountryItem => ({ kind, names, ...extra });

// Round 97, Vietnam: fresh mozzarella and burrata are found at imported-food shops in the large cities, shredded mozzarella
// in supermarkets across the country; bread flour (bột mì số 13) is the strong flour on every shelf.
const VN_SHREDDED: Alt = { name: t('Shredded mozzarella (phô mai mozzarella bào)', 'Mozzarella râpée (phô mai mozzarella bào)'),
  note: t('In supermarkets across the country; it melts well but tastes less milky and browns faster.', 'Dans les supermarchés de tout le pays ; elle fond bien mais a moins le goût du lait et dore plus vite.') };

// Thailand (24 Dec 2026): fresh mozzarella and burrata are in the larger supermarkets' cheese chillers (Tops, Villa Market,
// Gourmet Market, Makro); block or shredded mozzarella (มอสซาเรลล่าชีส) is in every hypermarket; bread flour is แป้งขนมปัง.
const TH_SHREDDED: Alt = { name: t('Mozzarella block or shredded (มอสซาเรลล่าชีส)', 'Mozzarella en bloc ou râpée (มอสซาเรลล่าชีส)'),
  note: t('In hypermarkets across the country; it melts well but tastes less milky and browns faster.', 'Dans les hypermarchés de tout le pays ; elle fond bien mais a moins le goût du lait et dore plus vite.') };
const BURRATA_ALT: Alt = { name: t('Fresh mozzarella, torn, with a spoon of whipping cream', 'Mozzarella fraîche déchirée, avec une cuillerée de crème liquide'), note: t('Close to burrata’s creamy centre, without its soft shell.', 'Proche du cœur crémeux de la burrata, sans son enveloppe.') };

// Shared shelf names.
const ARUGULA: Names = { us: t('Arugula', 'Roquette (arugula)'), canada: t('Arugula', 'Roquette') , singapore: t('Rocket (arugula)', 'Roquette (rocket)') };
const CILANTRO: Names = { us: t('Fresh cilantro', 'Coriandre fraîche (cilantro)'), canada: t('Fresh cilantro (coriander)', 'Coriandre fraîche'), singapore: t('Fresh coriander (cilantro)', 'Coriandre fraîche') };
const SCALLION: Names = { us: t('Scallions (green onions)', 'Oignons verts (scallions)'), canada: t('Green onions', 'Oignons verts'), france: t('Oignon nouveau ou cébette', 'Oignon nouveau ou cébette') };
const EGGPLANT: Names = { us: t('Eggplant', 'Aubergine (eggplant)'), canada: t('Eggplant', 'Aubergine'), australia: t('Eggplant', 'Aubergine (eggplant)'), singapore: t('Eggplant (brinjal)', 'Aubergine (brinjal)'), vietnam: t('Eggplant (cà tím)', 'Aubergine (cà tím)'), thailand: t('Eggplant (มะเขือม่วง)', 'Aubergine (มะเขือม่วง)') };
const ZUCCHINI: Names = { us: t('Zucchini', 'Courgette (zucchini)'), canada: t('Zucchini', 'Courgette (zucchini)'), australia: t('Zucchini', 'Courgette (zucchini)'), singapore: t('Zucchini', 'Courgette (zucchini)') };
const CAPSICUM = (what: string, quoi: string): Names => ({ us: t(`${what} bell pepper`, `${quoi} (bell pepper)`), canada: t(`${what} sweet pepper`, quoi), australia: t(`${what} capsicum`, `${quoi} (capsicum)`), singapore: t(`${what} capsicum (bell pepper)`, `${quoi} (capsicum)`), vietnam: t(`${what} bell pepper (ớt chuông)`, `${quoi} (ớt chuông)`), thailand: t(`${what} bell pepper (พริกหวาน)`, `${quoi} (พริกหวาน)`) });
const SHRIMP: Names = { us: t('Raw shrimp, peeled', 'Crevettes crues décortiquées (shrimp)'), canada: t('Raw shrimp, peeled', 'Crevettes crues décortiquées') };
const MINCE: Names = { uk: t('Beef mince', 'Bœuf haché (beef mince)'), australia: t('Beef mince', 'Bœuf haché (beef mince)'), singapore: t('Minced beef', 'Bœuf haché'), us: t('Ground beef', 'Bœuf haché (ground beef)'), canada: t('Lean ground beef', 'Bœuf haché maigre') };
const DELI_HAM: Names = { us: t('Deli ham, sliced', 'Jambon cuit en tranches (deli ham)'), canada: t('Black Forest or cooked ham, sliced', 'Jambon cuit tranché'), france: t('Jambon blanc (jambon de Paris)', 'Jambon blanc (jambon de Paris)'), uk: t('Cooked ham, sliced', 'Jambon cuit en tranches (cooked ham)') };
const PICKLES: Names = { uk: t('Gherkins (dill)', 'Cornichons à l’aneth (gherkins)'), us: t('Dill pickles', 'Cornichons à l’aneth (dill pickles)'), canada: t('Dill pickles', 'Cornichons à l’aneth'), australia: t('Dill pickles or gherkins', 'Cornichons à l’aneth (dill pickles)') };
const TINNED: Names = {
  us: t('Canned whole peeled tomatoes', 'Tomates pelées en conserve (canned whole peeled)'), canada: t('Canned whole tomatoes', 'Tomates entières en conserve'),
  uk: t('Tinned plum tomatoes (whole or chopped)', 'Tomates pelées en boîte (tinned plum tomatoes)'), australia: t('Canned whole peeled tomatoes', 'Tomates pelées en boîte (canned)'),
  singapore: t('Canned whole peeled tomatoes', 'Tomates pelées en boîte (canned)'), france: t('Tomates pelées en conserve', 'Tomates pelées en conserve'),
  vietnam: t('Canned whole peeled tomatoes (cà chua lột vỏ)', 'Tomates pelées en boîte (cà chua lột vỏ)'),
  thailand: t('Canned whole peeled tomatoes (มะเขือเทศปอกเปลือก)', 'Tomates pelées en boîte (มะเขือเทศปอกเปลือก)'),
};
const CREAM35: Names = {
  us: t('Heavy cream (36 %+ fat)', 'Crème liquide entière (heavy cream)'), canada: t('35 % whipping cream', 'Crème 35 % à fouetter'),
  uk: t('Whipping cream or double cream', 'Crème liquide (whipping ou double cream)'), australia: t('Thickened cream (35 %)', 'Crème liquide (thickened cream)'),
  singapore: t('Whipping cream', 'Crème liquide (whipping cream)'), france: t('Crème liquide entière 30–35 %', 'Crème liquide entière 30–35 %'),
  vietnam: t('Whipping cream (kem tươi)', 'Crème liquide (kem tươi, whipping cream)'),
  thailand: t('Whipping cream (วิปปิ้งครีม)', 'Crème liquide (วิปปิ้งครีม, whipping cream)'),
};

/** Toppings, keyed by the pizza database's ingredient id. */
const TOPPINGS: Record<string, CountryItem> = {
  mozzarella_lm: named('pizza_mozzarella', {
    us: t('Low-moisture mozzarella (whole milk)', 'Mozzarella à faible humidité (low-moisture)'), canada: t('Mozzarella (block or shredded)', 'Mozzarella (bloc ou râpée)'),
    uk: t('Grated mozzarella or a mozzarella block for cooking', 'Mozzarella râpée ou en bloc à cuire'), australia: t('Shredded mozzarella', 'Mozzarella râpée (shredded)'),
    singapore: t('Shredded mozzarella', 'Mozzarella râpée (shredded)'), france: t('Mozzarella râpée ou spéciale cuisson', 'Mozzarella râpée ou spéciale cuisson'),
    vietnam: t('Shredded mozzarella (phô mai mozzarella bào)', 'Mozzarella râpée (phô mai mozzarella bào)'),
    thailand: t('Shredded mozzarella (มอสซาเรลล่าชีส)', 'Mozzarella râpée (มอสซาเรลล่าชีส)'),
  }, {
    note: { australia: t('“Pizza cheese” packs are often a blend with cheddar: pick one labelled mozzarella.', 'Les sachets « pizza cheese » mélangent souvent cheddar et mozzarella : prenez-en un marqué mozzarella.') },
    alt: { france: { name: t('Firm mozzarella block, grated at home', 'Mozzarella en bloc, râpée à la maison'), note: t('Melts like the grated bags, without their anti-caking starch.', 'Fond comme la râpée en sachet, sans l’amidon anti-agglomérant.') } },
  }),
  fior_di_latte: named('fresh_mozzarella', {
    us: t('Fresh mozzarella (ball)', 'Mozzarella fraîche (fresh mozzarella)'), canada: t('Fresh mozzarella or bocconcini', 'Mozzarella fraîche ou bocconcini'),
    uk: t('Italian mozzarella ball', 'Boule de mozzarella italienne'), australia: t('Fresh mozzarella or bocconcini', 'Mozzarella fraîche ou bocconcini'),
    singapore: t('Fresh mozzarella ball', 'Boule de mozzarella fraîche'), france: t('Mozzarella au lait de vache (boule)', 'Mozzarella au lait de vache (boule)'),
    vietnam: t('Fresh mozzarella ball', 'Boule de mozzarella fraîche'), thailand: t('Fresh mozzarella ball', 'Boule de mozzarella fraîche'),
  }, { note: { vietnam: t('Sold chilled in its liquid at imported-food shops; buy it close to the bake.', 'Vendue au frais dans son liquide dans les épiceries de produits importés ; achetez-la peu avant la cuisson.'),
    thailand: t('Sold chilled in its liquid in the cheese chiller of the larger supermarkets; buy it close to the bake.', 'Vendue au frais dans son liquide au rayon fromages des grands supermarchés ; achetez-la peu avant la cuisson.') }, alt: {
    vietnam: VN_SHREDDED, thailand: TH_SHREDDED,
    australia: { name: t('Bocconcini', 'Bocconcini'), note: t('The same fresh cheese in small balls: tear and drain it the same way.', 'Le même fromage frais en petites boules : déchirez-le et égouttez-le de la même façon.') },
    canada: { name: t('Bocconcini', 'Bocconcini'), note: t('The same fresh cheese in small balls: tear and drain it the same way.', 'Le même fromage frais en petites boules : déchirez-le et égouttez-le de la même façon.') },
  } }),
  buffalo_mozzarella: named('fresh_mozzarella', { france: t('Mozzarella di bufala', 'Mozzarella di bufala') , us: t('Buffalo mozzarella (mozzarella di bufala)', 'Mozzarella di bufala'), uk: t('Buffalo mozzarella', 'Mozzarella di bufala (buffalo)') }, { alt: { vietnam: VN_SHREDDED, thailand: TH_SHREDDED } }),
  burrata: same('burrata', { alt: { vietnam: BURRATA_ALT, thailand: BURRATA_ALT } }),
  stracciatella: same('italian_fresh_specialty'),
  stracchino: same('italian_fresh_specialty'),
  ricotta: same('ricotta_mascarpone'), mascarpone: same('ricotta_mascarpone'), ricotta_salata: same('italian_fresh_specialty'),
  parmigiano_shavings: named('italian_hard_cheese', { us: t('Parmigiano Reggiano (a wedge to shave)', 'Parmigiano Reggiano (un morceau à raboter)'), uk: t('Parmigiano Reggiano (a wedge to shave)', 'Parmigiano Reggiano (un morceau à raboter)') }),
  parmigiano: same('italian_hard_cheese'), parmesan: same('italian_hard_cheese'), pecorino_romano: same('italian_hard_cheese'),
  gorgonzola: same('cheese_specialty'), taleggio: same('cheese_specialty'), smoked_provola: same('cheese_specialty'), brick_cheese: same('cheese_specialty'),
  manchego: same('cheese_specialty'), halloumi: same('cheese_common'), feta: same('cheese_common'),
  brie: same('cheese_common'), camembert: same('cheese_common'), emmental: named('cheese_common', { us: t('Emmentaler (Swiss cheese)', 'Emmental (Swiss cheese)') }),
  cheddar_cheese: same('cheese_common'), mozzarella_low_moisture: named('pizza_mozzarella', { us: t('Low-moisture mozzarella, shredded', 'Mozzarella à faible humidité, râpée'), australia: t('Shredded mozzarella', 'Mozzarella râpée (shredded)'), uk: t('Grated mozzarella', 'Mozzarella râpée (grated)'), vietnam: t('Shredded mozzarella (phô mai mozzarella bào)', 'Mozzarella râpée (phô mai mozzarella bào)'), thailand: t('Shredded mozzarella (มอสซาเรลล่าชีส)', 'Mozzarella râpée (มอสซาเรลล่าชีส)') }),
  raclette: same('french_cheese'), reblochon: same('french_cheese'), maroilles: same('french_cheese'), munster: same('french_cheese'),
  ossau_iraty: same('french_cheese'), chevre_frais: named('french_cheese', { us: t('Fresh goat cheese (chèvre log)', 'Chèvre frais (bûche)'), uk: t('Soft goat’s cheese', 'Chèvre frais (soft goat’s cheese)') }),
  cream_cheese: named('dairy', { uk: t('Soft cheese (cream cheese)', 'Fromage frais à tartiner (soft cheese)') }),
  creme_fraiche: same('dairy', { alt: {
    us: { name: t('Sour cream', 'Crème aigre (sour cream)'), note: t('Tangier and less rich; it can split in a very hot oven, so add it in small dollops.', 'Plus acide et moins riche ; elle peut trancher dans un four très chaud : ajoutez-la en petites touches.') },
    singapore: { name: t('Sour cream', 'Crème aigre (sour cream)'), note: t('Tangier and less rich; it can split in a very hot oven, so add it in small dollops.', 'Plus acide et moins riche ; elle peut trancher dans un four très chaud : ajoutez-la en petites touches.') },
  } }),
  fromage_blanc: same('dairy', { alt: { us: { name: t('Plain Greek yogurt mixed with sour cream', 'Yaourt grec nature mêlé de crème aigre'), note: t('Close in texture; a little more sour.', 'Texture proche ; un peu plus acide.') } } }),
  labneh: same('middle_eastern'),
  cream_35: named('cream', CREAM35, { alt: { uk: { name: t('Double cream', 'Double cream'), note: t('Richer (about 48 % fat); it whips faster.', 'Plus riche (environ 48 % de matière grasse) ; elle monte plus vite.') } } }),
  butter: named('dairy', { us: t('Unsalted butter (sweet cream)', 'Beurre doux (unsalted)') }),
  egg: same('dairy'), whole_egg: same('dairy'), poached_egg: same('dairy'),
  // Tomatoes and sauces (the list buys tinned tomatoes for San Marzano: round 31's cheaper default).
  san_marzano: named('canned_tomatoes', TINNED),
  marinara_sauce: same('canned_tomatoes'), tomato_sauce_cooked: same('canned_tomatoes'), vodka_cream: same('homemade'),
  pesto: same('pantry'), pistachios_pesto: same('pantry'), pistachio_cream: same('pantry'), truffle_cream: same('luxury'),
  bbq_sauce: same('pantry'), burger_sauce: same('homemade'), dijon_mustard: same('pantry'), harissa_base: same('middle_eastern'),
  coconut_milk: same('se_asian'), wasabi_cream: same('japanese_korean'), teriyaki_sauce: same('asian'), hoisin_sauce: same('asian'),
  miso_paste: same('japanese_korean'), mentaiko: same('japanese_korean'), laksa_paste: same('se_asian'), rendang_paste: same('se_asian'),
  tom_yam_paste: same('se_asian'), satay_sauce: same('se_asian'), chicken_liver_pate: same('french_charcuterie'),
  // Oils, spices, pantry.
  evo_oil: same('pantry'), evo_oil_finish: same('pantry'), evo_oil_base: same('pantry'), olio_base: same('pantry'), truffle_oil: same('luxury'),
  sesame_oil: same('asian'), honey: same('pantry'), hot_honey: same('pantry'), chestnut_honey: same('pantry'), black_pepper: same('pantry'),
  sea_salt: same('pantry'), oregano: same('pantry'), cinnamon: same('pantry'), smoked_paprika: same('pantry'), ground_cumin: same('pantry'),
  espelette_pepper: same('pantry'), zaatar_mix: same('middle_eastern'), capers: same('pantry'), black_olives: same('pantry'),
  cornichons: same('pantry'), dill_pickles: named('pantry', PICKLES), artichoke: same('pantry'), roasted_pepper: named('pantry', CAPSICUM('Roasted red', 'Poivron rouge rôti')),
  tuna: named('canned_fish', { us: t('Canned tuna in olive oil', 'Thon à l’huile d’olive en conserve'), uk: t('Tinned tuna in olive oil', 'Thon à l’huile d’olive en boîte') }),
  anchovies: same('canned_fish'), sambal: same('se_asian'), tahini: same('middle_eastern'), cider_reduction: same('homemade'),
  nori: same('japanese_korean'), kimchi: same('japanese_korean'), pickled_daikon_carrot: same('se_asian'), tofu_puffs: same('se_asian'),
  sweetcorn: named('pantry', { us: t('Corn kernels (canned or frozen)', 'Maïs doux (corn)'), canada: t('Corn kernels (canned or frozen)', 'Maïs en grains') }),
  cooked_chickpeas: named('pantry', { us: t('Canned chickpeas (garbanzo beans)', 'Pois chiches en conserve') }),
  // Sweet.
  icing_sugar: named('sweet', { us: t('Powdered sugar (confectioners’)', 'Sucre glace (powdered sugar)') }),
  sugar_crust: named('sweet', { us: t('Superfine sugar', 'Sucre semoule fin (superfine)'), canada: t('Superfine (berry) sugar', 'Sucre à fruits (très fin)'), france: t('Sucre en poudre', 'Sucre en poudre') }),
  nutella: same('sweet'), speculoos_spread: named('sweet', { us: t('Speculoos cookie butter', 'Pâte de spéculoos (cookie butter)') }),
  dark_choc_cream: same('homemade'), vanilla_cream: same('homemade'), caramel_drizzle: same('sweet'),
  // Nuts.
  walnuts: same('nuts'), pistachios_topped: same('nuts'), crushed_pistachios: same('nuts'), crushed_peanuts: same('nuts'), roasted_hazelnuts: same('nuts'),
  almond_flakes: named('nuts', { us: t('Sliced almonds', 'Amandes effilées (sliced)'), canada: t('Sliced almonds', 'Amandes tranchées'), uk: t('Flaked almonds', 'Amandes effilées (flaked)'), australia: t('Flaked almonds', 'Amandes effilées (flaked)') }),
  // Fresh produce and herbs.
  fresh_basil: same('herb'), fresh_thyme: same('herb'), rosemary: same('herb'), dill: same('herb'), fresh_chives: same('herb'),
  fresh_coriander: named('herb', CILANTRO), kaffir_lime_leaves: named('se_asian', { singapore: t('Kaffir lime leaves (daun limau purut)', 'Feuilles de combava (daun limau purut)'), france: t('Feuilles de combava', 'Feuilles de combava'), us: t('Makrut lime leaves', 'Feuilles de combava (makrut lime)') }),
  rocket: named('produce', ARUGULA), spring_onion: named('produce', SCALLION), aubergine: named('produce', EGGPLANT), courgette: named('produce', ZUCCHINI),
  mixed_peppers: named('produce', CAPSICUM('Mixed', 'Poivrons mélangés')), chilli: named('produce', { us: t('Fresh chile (Fresno or jalapeño)', 'Piment frais') }),
  courgette_flower: named('produce', { us: t('Squash blossoms', 'Fleurs de courgette (squash blossoms)'), canada: t('Zucchini blossoms', 'Fleurs de courgette'), australia: t('Zucchini flowers', 'Fleurs de courgette') }),
  endive: named('produce', { uk: t('Chicory (endive)', 'Endive (chicory)'), australia: t('Witlof (endive)', 'Endive (witlof)'), us: t('Belgian endive', 'Endive (Belgian endive)') }),
  mushrooms: same('produce'), red_onion: same('produce'), red_onion_raw: same('produce'), thin_potato: same('produce'), garlic: same('produce'),
  caramelised_onion: same('homemade'), caramelised_apple: same('homemade'), spinach: same('produce'), pear: same('produce'), pear_slices: same('produce'),
  cherry_tomatoes: same('produce'), roasted_pumpkin: named('produce', { us: t('Pumpkin or butternut squash', 'Potiron ou courge butternut') }),
  piennolo_tomatoes: same('italian_fresh_specialty'), datterini_tomatoes: same('produce'), green_beans: same('produce'), fig: same('produce'),
  strawberries: same('produce'), banana: same('produce'), apricots: same('produce'), mixed_berries: same('produce'), pineapple: same('produce'),
  lemon_wedge: same('produce'), lime_fresh: same('produce'), cucumber_fresh: same('produce'), jalapeno_sliced: same('produce'),
  padron_peppers: same('produce'), sauerkraut: same('pantry'), porcini: same('produce'), friarielli: named('italian_fresh_specialty', { us: t('Broccoli rabe (rapini)', 'Brocoli-rave (rapini)'), canada: t('Rapini', 'Rapini'), australia: t('Broccoli rabe (cime di rapa)', 'Cime di rapa'), uk: t('Cime di rapa (turnip tops)', 'Cime di rapa') }, {
    alt: { singapore: { name: t('Kai lan (Chinese broccoli)', 'Kai lan (brocoli chinois)'), note: t('Milder and less bitter; blanch and sauté it the same way.', 'Plus doux, moins amer ; blanchissez-le et faites-le sauter de la même façon.') } } }),
  bean_sprouts: named('se_asian', { us: t('Mung bean sprouts', 'Germes de haricot mungo') , singapore: t('Bean sprouts (taugeh)', 'Germes de soja (taugeh)') }),
  straw_mushrooms: same('se_asian'),
  // Meat, charcuterie, seafood.
  cooked_ham: named('meat', DELI_HAM), prosciutto: same('cured_italian'), prosciutto_crudo: same('cured_italian'), speck: same('cured_italian'),
  mortadella: same('cured_italian'), bresaola: same('cured_italian'), soppressata: same('cured_italian'), spicy_salami: same('cured_italian'),
  pepperoni: same('cured_italian'), nduja: same('nduja'), guanciale: same('cured_specialty'), lardo: same('cured_specialty'),
  salsiccia: named('meat', { us: t('Italian sausage (sweet or hot)', 'Saucisse italienne (douce ou piquante)'), uk: t('Italian sausages (salsiccia)', 'Saucisses italiennes (salsiccia)') }),
  italian_sausage: named('meat', { us: t('Italian sausage (bulk or links)', 'Saucisse italienne (chair ou en boyau)') }),
  smoked_lardons: named('meat', { us: t('Thick-cut smoked bacon, diced', 'Bacon fumé épais, en dés'), canada: t('Smoked bacon lardons', 'Lardons fumés'), uk: t('Smoked bacon lardons', 'Lardons fumés'), australia: t('Diced smoked bacon', 'Bacon fumé en dés'), singapore: t('Smoked bacon, diced', 'Bacon fumé, en dés') }),
  bacon_rashers: named('meat', { uk: t('Smoked bacon rashers', 'Tranches de bacon fumé'), us: t('Bacon (sliced)', 'Bacon en tranches') }),
  ground_beef: named('meat', MINCE), cooked_meatballs: same('homemade'), grilled_chicken: same('meat'), chicken_thigh_grilled: same('meat'),
  wagyu_beef: same('luxury'), bulgogi: same('japanese_korean'), char_siu_pork: same('asian'), peking_duck_meat: same('asian'),
  beef_short_rib_cooked: same('meat'), merguez: same('sausage_specialty'), chorizo: same('spanish_cured'), sobrasada: same('spanish_cured'),
  jamon: same('spanish_cured'), bayonne_ham: same('french_charcuterie'), andouille: same('french_charcuterie'), duck_confit: same('french_charcuterie'),
  foie_gras: same('french_charcuterie'), black_truffle_shavings: same('luxury'),
  prawns_fresh: named('seafood', SHRIMP), octopus: same('seafood'), cooked_clams: same('seafood'), smoked_salmon: same('smoked_fish'),
};

/** Bread meals (the sandwich catalogue), keyed `meal:<ingredient id>`. */
const MEALS: Record<string, CountryItem> = {
  tomato: same('produce'), lettuce: same('produce'), rocket: named('produce', ARUGULA), cucumber: same('produce'), carrot: same('produce'),
  cabbage: same('produce'), onion: same('produce'), pepper: named('produce', CAPSICUM('Red', 'Poivron rouge')), courgette: named('produce', ZUCCHINI),
  aubergine: named('produce', EGGPLANT), mushroom: same('produce'), spinach: same('produce'), avocado: same('produce'), radish: same('produce'),
  fennel: same('produce'), basil: same('herb'), parsley: same('herb'), mint: same('herb'), garlic: same('produce'), lemon: same('produce'),
  olive_oil: same('pantry'), butter: same('dairy'), bacon_cooked: same('meat'),
  milk: named('dairy', { us: t('2 % milk', 'Lait demi-écrémé (2 %)'), canada: t('2 % milk', 'Lait 2 %'), australia: t('Reduced-fat milk', 'Lait demi-écrémé (reduced-fat)') }),
  wheat_flour: named('flour_plain', { us: t('All-purpose flour', 'Farine tout usage (all-purpose)'), canada: t('All-purpose flour', 'Farine tout usage'), uk: t('Plain flour', 'Farine de blé (plain flour)'), australia: t('Plain flour', 'Farine de blé (plain flour)'), singapore: t('Plain flour (all-purpose)', 'Farine de blé (plain flour)'), france: t('Farine de blé T45 ou T55', 'Farine de blé T45 ou T55'), vietnam: t('All-purpose flour (bột mì đa dụng)', 'Farine tout usage (bột mì đa dụng)'), thailand: t('All-purpose flour (แป้งอเนกประสงค์)', 'Farine tout usage (แป้งอเนกประสงค์)') }),
  nutmeg: same('pantry'), ham: named('meat', DELI_HAM), chicken: same('meat'), chicken_raw: same('meat'), turkey: same('meat'), roast_beef: same('meat'),
  mortadella: same('cured_italian'), prosciutto: same('cured_italian'), salami: same('cured_italian'), porchetta: same('cured_specialty'),
  beef_kebab: same('meat'), lamb: same('meat'), sausage: same('meat'), pancetta: same('cured_italian'),
  tuna: named('canned_fish', { us: t('Canned tuna in water', 'Thon au naturel en conserve'), uk: t('Tinned tuna in spring water', 'Thon au naturel en boîte') }),
  smoked_salmon: same('smoked_fish'), sardine: same('canned_fish'), anchovy: same('canned_fish'), egg: same('dairy'), egg_to_poach: same('dairy'),
  chickpea: named('pantry', { us: t('Canned chickpeas (garbanzo beans)', 'Pois chiches en conserve') }), pomegranate: same('produce'), salt: same('pantry'),
  black_pepper: same('pantry'), white_bean: named('pantry', { us: t('Canned cannellini or navy beans', 'Haricots blancs en conserve'), uk: t('Tinned cannellini or butter beans', 'Haricots blancs en boîte') }),
  falafel: same('middle_eastern'), hummus: same('pantry'), tahini: same('middle_eastern'), mozzarella: named('fresh_mozzarella', { us: t('Fresh mozzarella', 'Mozzarella fraîche'), australia: t('Fresh mozzarella or bocconcini', 'Mozzarella fraîche ou bocconcini'), canada: t('Fresh mozzarella or bocconcini', 'Mozzarella fraîche ou bocconcini'), vietnam: t('Fresh mozzarella ball', 'Boule de mozzarella fraîche'), thailand: t('Fresh mozzarella ball', 'Boule de mozzarella fraîche') }, { alt: { vietnam: VN_SHREDDED, thailand: TH_SHREDDED } }),
  burrata: same('burrata'), cream_cheese: named('dairy', { uk: t('Soft cheese (cream cheese)', 'Fromage frais à tartiner (soft cheese)') }), ricotta: same('ricotta_mascarpone'),
  feta: same('cheese_common'), goat_cheese: named('cheese_common', { us: t('Goat cheese (chèvre)', 'Fromage de chèvre') }), emmental: named('cheese_common', { us: t('Emmentaler (Swiss cheese)', 'Emmental (Swiss cheese)') }),
  brie: same('cheese_common'), provolone: same('cheese_specialty'), squacquerone: same('italian_fresh_specialty'), yogurt: same('dairy'), tzatziki: same('dairy'),
  mustard: same('pantry'), mayonnaise: same('pantry'), pesto: same('pantry'), olive: same('pantry'), pickle: named('pantry', PICKLES), caper: same('pantry'),
  artichoke: same('pantry'), broad_bean: named('produce', { us: t('Fava beans, shelled', 'Fèves écossées (fava beans)'), canada: t('Fava beans, shelled', 'Gourganes (fèves) écossées') }),
  pistachio: same('nuts'), walnut: same('nuts'), honey: same('pantry'), fig: same('produce'), apple: same('produce'), cumin: same('pantry'),
  paprika: same('pantry'), oregano: same('pantry'), chili: same('middle_eastern'), tomato_sauce: same('canned_tomatoes'),
};

const DRY_YEAST: Names = {
  uk: t('Fast action dried yeast', 'Levure sèche de boulanger (fast action)'), us: t('Instant yeast (RapidRise or bread machine)', 'Levure instantanée (instant yeast)'),
  canada: t('Instant yeast (Quick-Rise)', 'Levure instantanée (levée rapide)'), australia: t('Instant dried yeast', 'Levure sèche instantanée (instant dried)'),
  singapore: t('Instant dry yeast', 'Levure sèche instantanée'), vietnam: t('Instant dry yeast (men khô)', 'Levure sèche instantanée (men khô)'),
  thailand: t('Instant dry yeast (ยีสต์สำเร็จรูป)', 'Levure sèche instantanée (ยีสต์สำเร็จรูป)'),
};
/** The dough's own items, keyed `dough:<id>`. Flour names come from the flour guidance (per country); these carry the kind. */
const DOUGH: Record<string, CountryItem> = {
  flour_00: same('flour_00', { alt: {
    singapore: { name: t('Bread flour (high protein)', 'Farine à pain (riche en protéines)'), note: t('Works well in a home oven; the rim is chewier and browns faster.', 'Convient bien au four domestique ; la bordure est plus ferme et dore plus vite.') },
    us: { name: t('Bread flour', 'Farine à pain (bread flour)'), note: t('Works well in a home oven; the rim is chewier and browns faster.', 'Convient bien au four domestique ; la bordure est plus ferme et dore plus vite.') },
    canada: { name: t('Bread flour', 'Farine à pain'), note: t('Works well in a home oven; the rim is chewier and browns faster.', 'Convient bien au four domestique ; la bordure est plus ferme et dore plus vite.') },
    vietnam: { name: t('Bread flour (bột mì số 13)', 'Farine à pain (bột mì số 13)'), note: t('On every supermarket shelf; in a home oven the rim is chewier and browns faster.', 'Dans tous les supermarchés ; au four domestique, la bordure est plus ferme et dore plus vite.') },
    thailand: { name: t('Bread flour (แป้งขนมปัง)', 'Farine à pain (แป้งขนมปัง)'), note: t('In hypermarkets across the country; in a home oven the rim is chewier and browns faster.', 'Dans les hypermarchés de tout le pays ; au four domestique, la bordure est plus ferme et dore plus vite.') },
  } }),
  flour_bread: named('flour_bread', {
    uk: t('Strong white bread flour', 'Farine de force (strong white bread flour)'), us: t('Bread flour', 'Farine à pain (bread flour)'), canada: t('Bread flour', 'Farine à pain'),
    australia: t('Bread flour or baker’s flour', 'Farine à pain (bread ou baker’s flour)'), singapore: t('Bread flour (high protein)', 'Farine à pain (high protein)'), france: t('Farine de blé T65', 'Farine de blé T65'),
    vietnam: t('Bread flour (bột mì bánh mì or số 13)', 'Farine à pain (bột mì bánh mì ou số 13)'),
    thailand: t('Bread flour (แป้งขนมปัง)', 'Farine à pain (แป้งขนมปัง)'),
  }),
  flour_plain: named('flour_plain', {
    uk: t('Plain flour', 'Farine de blé (plain flour)'), us: t('All-purpose flour', 'Farine tout usage (all-purpose)'), canada: t('All-purpose flour', 'Farine tout usage'),
    australia: t('Plain flour', 'Farine de blé (plain flour)'), singapore: t('Plain flour (all-purpose)', 'Farine de blé (plain flour)'), france: t('Farine de blé T45 ou T55', 'Farine de blé T45 ou T55'),
    vietnam: t('All-purpose flour (bột mì đa dụng)', 'Farine tout usage (bột mì đa dụng)'),
    thailand: t('All-purpose flour (แป้งอเนกประสงค์)', 'Farine tout usage (แป้งอเนกประสงค์)'),
  }),
  flour_wholemeal: named('flour_wholemeal', { us: t('Whole wheat flour', 'Farine de blé complète (whole wheat)'), canada: t('Whole wheat flour', 'Farine de blé entier'), uk: t('Strong wholemeal bread flour', 'Farine complète de force (wholemeal)'), australia: t('Wholemeal plain flour', 'Farine complète (wholemeal)'), singapore: t('Wholemeal flour', 'Farine complète (wholemeal)'), france: t('Farine de blé complète T110 ou T150', 'Farine de blé complète T110 ou T150'), vietnam: t('Wholemeal flour (bột mì nguyên cám)', 'Farine complète (bột mì nguyên cám)'), thailand: t('Whole wheat flour (แป้งโฮลวีท)', 'Farine complète (แป้งโฮลวีท)') }),
  flour_rye: named('flour_rye', { france: t('Farine de seigle T130 ou T170', 'Farine de seigle T130 ou T170'), thailand: t('Rye flour (แป้งไรย์)', 'Farine de seigle (แป้งไรย์)') }),
  flour_semolina: named('flour_semolina', { us: t('Semolina flour', 'Semoule fine (semolina flour)'), uk: t('Semolina', 'Semoule fine (semolina)'), france: t('Semoule fine de blé dur', 'Semoule fine de blé dur') }),
  rice_flour: same('flour_rice'),
  yeast_instant: named('yeast_dry', DRY_YEAST),
  yeast_active_dry: named('yeast_dry', { uk: t('Dried active yeast', 'Levure sèche active (dried active)'), us: t('Active dry yeast', 'Levure sèche active (active dry)'), canada: t('Traditional active dry yeast', 'Levure sèche active traditionnelle'), australia: t('Active dry yeast', 'Levure sèche active'), singapore: t('Active dry yeast', 'Levure sèche active'), vietnam: t('Active dry yeast (men khô)', 'Levure sèche active (men khô)'), thailand: t('Active dry yeast (ยีสต์)', 'Levure sèche active (ยีสต์)') }),
  yeast_fresh: named('yeast_fresh', { canada: t('Fresh (cake) yeast', 'Levure fraîche'), us: t('Fresh (cake) yeast', 'Levure fraîche (cake yeast)') }, {
    alt: Object.fromEntries((['singapore', 'uk', 'us', 'australia', 'canada', 'vietnam', 'thailand'] as Place[]).map(p => [p, { name: t('Instant dried yeast, a third of the weight', 'Levure sèche instantanée, un tiers du poids'), note: t('The same rise; choose it in the yeast sheet and the recipe gives its amount.', 'La même levée ; choisissez-la dans la fiche levure et la recette donne sa quantité.') }])) as Partial<Record<Place, Alt>>,
  }),
  salt: same('pantry'), sugar: named('pantry', { us: t('Granulated sugar', 'Sucre en poudre (granulated)') }), olive_oil: same('pantry'),
  milk: same('dairy'), eggs: same('dairy'), butter: same('dairy'), fleur_de_sel: same('pantry'),
};

export const COUNTRY_ITEMS: Record<string, CountryItem> = {
  ...TOPPINGS,
  ...Object.fromEntries(Object.entries(MEALS).map(([id, item]) => [`meal:${id}`, item])),
  ...Object.fromEntries(Object.entries(DOUGH).map(([id, item]) => [`dough:${id}`, item])),
};

// ── Reading it ─────────────────────────────────────────────────────────────────────────────────────────────────────
const lang = (locale: string): 'en' | 'fr' => locale.startsWith('fr') ? 'fr' : 'en';
const isPlace = (place: string): place is Place => place === 'international' || (COUNTRIES as string[]).includes(place);

/** The shelf name of an item in a country, in the reader's language; undefined where the app's own name is the one. */
export function localIngredientName(id: string, place: string, locale: string): string | undefined {
  if (!isPlace(place)) return undefined;
  return COUNTRY_ITEMS[id]?.names?.[place]?.[lang(locale)];
}

/** Names on old lists that no longer exist or need a word (sources file, "Stale names"): Market Place and Jasons are
 *  now Cold Storage Fresh (CS Fresh); Oriental City closed in 2008; Metro needs a trade card. */
const RENAMED: Record<string, L | null> = {
  'Marketplace': t('CS Fresh', 'CS Fresh'), 'Jason\'s': t('CS Fresh', 'CS Fresh'), 'Oriental City': null,
  'Metro': t('Metro (trade only)', 'Metro (réservé aux pros)'),
};
export function shopName(name: string, locale: string): string | null {
  const renamed = RENAMED[name.trim()];
  if (renamed === null) return null;
  const value = renamed ? renamed[lang(locale)] : name;
  return value.replace(/\bMarketplace\b/g, 'CS Fresh');
}

export interface CountryWhere { chains: string[]; types: string[]; note?: string; alternative?: { name: string; note: string } }
/** Where to look for an item in a country: the chains checked for its kind (national first), then its shop types, plus a
 *  country note, or label words for International. */
export function countryWhere(id: string, place: string, locale: string): CountryWhere | undefined {
  const item = COUNTRY_ITEMS[id];
  if (!item || !isPlace(place)) return undefined;
  const l = lang(locale);
  const chains = [...(KIND_CHAINS[item.kind]?.[place] ?? []), ...(KIND_EXTRAS[item.kind]?.[place] ?? [])].map(chain => CHAINS[chain].name[l]);
  const kindTypes = KIND_TYPES[item.kind];
  const types = (PLACE_TYPES[place]?.[item.kind] ?? kindTypes[place] ?? kindTypes.all).map(type => SHOP_TYPE_LABEL[type][l]);
  const note = (item.note?.[place] ?? (place === 'international' ? KIND_LOOK[item.kind] : undefined))?.[l];
  const alt = item.alt?.[place];
  return { chains, types, ...(note ? { note } : {}), ...(alt ? { alternative: { name: alt.name[l], note: alt.note[l] } } : {}) };
}

/** The flour kind a dough row buys: a blend part by its flour key, else the style's flour. */
export function flourKindFor(flourKey: string | null | undefined, styleKey: string | null | undefined): string {
  const byKey: Record<string, string> = { pizza00: 'flour_00', strong00: 'flour_00', bread: 'flour_bread', manitoba: 'flour_bread', allpurpose: 'flour_plain', wholemeal: 'flour_wholemeal', rye: 'flour_rye', semolina: 'flour_semolina' };
  const key = flourKey?.replace(/_\d+$/, '');
  if (key && byKey[key]) return byKey[key];
  const style = styleKey ?? '';
  if (['neapolitan', 'contemporary', 'pizza_romana', 'roman'].includes(style)) return 'flour_00';
  if (style === 'pain_complet') return 'flour_wholemeal';
  if (style === 'pain_seigle') return 'flour_rye';
  if (['pain_viennois', 'pain_mie', 'piadina'].includes(style)) return 'flour_plain';
  return 'flour_bread';
}
/** The yeast item for a yeast type. */
export function yeastItemFor(yeastType: string | null | undefined): string {
  return yeastType === 'fresh' ? 'yeast_fresh' : yeastType === 'active_dry' ? 'yeast_active_dry' : 'yeast_instant';
}

/** One cell of the coverage matrix: what an item has for a country. */
export function coverageCell(id: string, place: Place): { name: 'specific' | 'same' | 'empty'; where: 'specific' | 'generic' | 'empty'; alternative: boolean } {
  const item = COUNTRY_ITEMS[id];
  if (!item) return { name: 'empty', where: 'empty', alternative: false };
  const where = countryWhere(id, place, 'en');
  return {
    name: item.names?.[place] ? 'specific' : item.same || item.names ? 'same' : 'empty',
    where: where?.chains.length ? 'specific' : where?.types.length ? 'generic' : 'empty',
    alternative: !!item.alt?.[place],
  };
}
