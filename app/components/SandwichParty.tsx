'use client';
import { YeastTypeButton } from './YeastChoice';
import { BackLabel } from './BackLabel';
import { oneLineCta } from '../lib/navButtons';
import { breadNoun } from '../utils/breadNames';
import { drainedWeightShoppingNote } from '../lib/ingredientWeights';

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { SANDWICH_FAMILIES, SANDWICH_RECIPES, SANDWICH_INGREDIENTS, estimateRawChickenPurchase, partitionSandwichSteps } from '../lib/sandwichCatalog';
import { boughtWords } from '../utils/shoppingBought';
import { type SandwichSnapshot, sandwichFamilyForStyle, bakeSandwichFamily, effectiveIngredients, estimatedSandwichKcal, aggregateSandwichShopping, breadListBought, sandwichPrepKey, updateSandwichRecipe, effectiveSandwichSteps, isLighterSandwich } from '../lib/sandwich';
import styles from './sandwichParty/SandwichParty.module.css';
import JourneyCompletion, { type CompletionActions } from './JourneyCompletion';
import CompanionSteps from './CompanionSteps';
import BottomActions from './BottomActions';
import { breadCompanionLabel } from '../lib/companionLabels';
import { BREAD_STYLES } from '../data';
import { displayWeight, displaySaltWeight, weightUnits, shoppingPlace, type UnitSystem } from '../utils/units';
import { readerText } from '../utils/readerText';
import { localIngredientName } from '../lib/countryIngredients';

type Recipe = typeof SANDWICH_RECIPES[number];
type Translation = {fr:string; en:string};
type Filter = 'all' | 'classic' | 'light' | 'vegetarian';
export interface SandwichPartyProps extends CompletionActions {
  isFr: boolean;
  styleKey: string | null;
  /** Round 56: a bake of a bread with no fillings (breadNavigation's FILLINGS_BREADS) offers none here. */
  bakeFillingsOnly?: boolean;
  snapshot: SandwichSnapshot;
  onChange: (snapshot: SandwichSnapshot) => void;
  /** Whole bread recipe, already calculated by the dough engine. */
  breadIngredients?: Array<{id:string; name:string; grams:number; vol?:string; note?:string; helpId?:string}>;
  /** Round 107: the country page of a dough row (the pizza list's own), given by the page so the bread code does not load the pizza catalogue. */
  doughHelp?: {label:(helpId:string,place:string)=>string|null; page:(helpId:string,name:string,place:string,onPlace:(place:string)=>void,onBack:()=>void)=>ReactNode};
  /** Round 50 (11): the bread list in the baker's units (an American list reads ounces and pounds first; salt keeps its
   *  grams with the table-salt spoons beside them, round 29 H1). */
  units?: UnitSystem;
  availableDoughWeight?: number;
  numItems?: number;
  onAdjustBread?: () => void;
  onMatchBreadCount?:(count:number)=>void;
  hideNavigation?: boolean;
  onRevealNavigation?: () => void;
  doughConfigured?: boolean;
  phase?:SandwichSnapshot['tab'];
  onPhaseChange?:(phase:SandwichSnapshot['tab'])=>void;
  onSelectionBack?:()=>void;
  onBackToRecipe?:()=>void;
  /** The shopping bar's back label when back leads to the fillings choice. */
  backLabel?:string;
  onSelectionDone?:()=>void;
  selectionDoneLabel?:string;
  selectionBackLabel?:string;
  /** Late toppings from Preparation or Baking & serving: the bar goes back there on the left and on to the shopping list on the right. */
  selectionForward?:{label:string;onClick:()=>void};
  /** In the journey with nothing chosen yet: the top-of-page way on to the shopping list. */
  skipLabel?:string;
  directSelectionReturn?:boolean;
  forward?: React.ReactNode; prepBar?: React.ReactNode; prepContinueLabel?:string;
  onPrepProgress?:(progress:{done:number;total:number})=>void;
  active?:boolean;
  baseReady?:boolean;
  deferBreadSteps?:boolean;
}

const count = (value: number) => Number.isFinite(value) ? Math.max(0,Math.min(99,Math.floor(value))) : 0;

/** Ounces, and pounds and ounces from a pound (round 50, 11: "1 lb 15 oz"); under 10 g stays grams, as everywhere. */
function imperialAmount(grams:number, fr:boolean):string {
  if (!(grams >= 10)) return displayWeight(grams,'imperial',fr?'fr':'en');
  const oz = grams / 28.3495;
  if (oz < 16) return displayWeight(grams,'imperial',fr?'fr':'en');
  // Round 65: a purchase never rounds below the need (17.9 oz read "1 lb"): the ounces round up.
  const lb = Math.floor(oz / 16), rest = Math.ceil(oz - lb * 16 - 0.05);
  return rest === 16 ? `${lb + 1} lb` : rest > 0 ? `${lb} lb ${rest} oz` : `${lb} lb`;
}
export default function SandwichParty({forward, prepBar, units='metric',onSave,onShare,sessionSaved,saveKind,onRepeat,resultNotes,onResultNotesChange,isFr,styleKey,snapshot,onChange,breadIngredients=[],doughHelp,availableDoughWeight,numItems,onAdjustBread,onMatchBreadCount,hideNavigation=false,doughConfigured=true,onRevealNavigation,phase,onPhaseChange,onSelectionBack,onBackToRecipe,backLabel,onSelectionDone,selectionDoneLabel,selectionBackLabel,selectionForward,skipLabel,directSelectionReturn=false,prepContinueLabel,onPrepProgress,active=true,baseReady=false,deferBreadSteps=!baseReady,bakeFillingsOnly=false}:SandwichPartyProps) {
  const tr = (value:Translation) => value[isFr ? 'fr' : 'en'];
  // Batch D (E3): a step's instruction for the baker reading it: °F, inches and American words for an imperial English
  // reader ("refrigerate at 4°C", "bake at 180°C" stood in an ounces list); French and metric as written.
  const instruction = (value:Translation) => readerText(tr(value), isFr ? 'fr' : 'en', units);
  const t = (fr:string,en:string) => isFr ? fr : en;
  const [search,setSearch] = useState('');
  const [reviewOpen,setReviewOpen] = useState(false);
  const [filter,setFilter] = useState<Filter>('all');
  const [detailId,setDetailId] = useState<string|null>(null);
  const detailHeading = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const configuredFamilyId = styleKey ? (bakeFillingsOnly ? bakeSandwichFamily(styleKey) : sandwichFamilyForStyle(styleKey)) : null;
  const legacyMieTartines = styleKey === 'pain_mie' && snapshot.familyId === 'tartine' && Object.values(snapshot.qtys).some(q=>q>0);
  const familyId = legacyMieTartines ? 'tartine' : configuredFamilyId;
  const family = SANDWICH_FAMILIES.find(item => item.id === familyId);
  const tartine = familyId === 'tartine';
  const individualBread = !!familyId && ['pita','greek_pita','batbout','laffa','piadina','pan_bagnat','bagel','kebab_bread'].includes(familyId);
  const selectedBread = styleKey ? (BREAD_STYLES as Record<string,{name:string;nameFr:string;image:string}>)[styleKey] : undefined;
  const breadName = selectedBread ? (isFr ? selectedBread.nameFr : selectedBread.name) : family ? tr(family.name) : '';
  const breadImage = selectedBread?.image ?? family?.image;
  const destinationName = breadCompanionLabel(family?.id,isFr);
  const portionNames: Record<string,[string,string,string,string]> = {
    tartine:['tartine','tartines','tartine','tartines'], pita:['pita','pitas','pita','pitas'],
    greek_pita:['pita','pitas','pita','pitas'], laffa:['wrap','wraps','wrap','wraps'],
    piadina:['piadina','piadinas','piadina','piadine'], bagel:['bagel','bagels','bagel','bagels'],
    kebab_bread:['kebab','kebabs','kebab','kebabs'], batbout:['batbout','batbouts','batbout','batbouts'],
    pan_bagnat:['pan bagnat','pans bagnats','pan bagnat','pans bagnats'], panuozzo:['panuozzo','panuozzi','panuozzo','panuozzi'],
  };
  const portionNamesForFamily=portionNames[familyId??'']??['sandwich','sandwichs','sandwich','sandwiches'];
  const portionName=(quantity:number)=>portionNamesForFamily[(isFr?0:2)+(quantity===1?0:1)];
  const portionPlural=portionName(2);
  const portionHeading=portionPlural.charAt(0).toUpperCase()+portionPlural.slice(1);
  const readyLabel=isFr ? `${tartine||familyId==='pita'||familyId==='greek_pita'||familyId==='piadina'?'Une':'Un'} ${portionName(1)} ${tartine||familyId==='pita'||familyId==='greek_pita'||familyId==='piadina'?'prête':'prêt'}` : `One ${portionName(1)} ready`;
  const heading = tabHeading();
  function tabHeading(){if((phase??snapshot.tab)==='shop')return t('Courses','Shopping');if(family&&(phase??snapshot.tab)==='pick'){const feminine=tartine||familyId==='pita'||familyId==='greek_pita'||familyId==='piadina';return isFr?`Quel${feminine?'les':'s'} ${portionPlural} ?`:`Which ${portionPlural}?`;}return family ? `${isFr?'Vos':'Your'} ${destinationName.toLocaleLowerCase(isFr?'fr':'en')}` : t('Garnitures','Fillings');}
  const familyRecipes = SANDWICH_RECIPES.filter(recipe => recipe.familyId === family?.id);
  const selected = familyRecipes.filter(recipe => count(snapshot.qtys[recipe.id]) > 0);
  const total = selected.reduce((sum,recipe) => sum+count(snapshot.qtys[recipe.id]),0);
  useEffect(()=>{if(total===0)setReviewOpen(false);},[total]);
  const completed = selected.reduce((sum,recipe) => sum+Math.min(count(snapshot.completed[recipe.id]),count(snapshot.qtys[recipe.id])),0);
  const detail = familyRecipes.find(recipe => recipe.id === detailId);
  useEffect(() => {
    if (detailId && !detail) setDetailId(null);
  }, [detailId, detail]);
  const tab = phase??snapshot.tab;
  const ingredientsFor = (recipe:Recipe) => effectiveIngredients(recipe,snapshot.ingredientOverrides?.[recipe.id]);
  const ingredient = (id:string) => SANDWICH_INGREDIENTS[id];
  const ingredientName = (id:string) => ingredient(id) ? tr(ingredient(id).name) : id;
  // Round 96: the shopping list names a filling as the chosen country's shelf does ("Arugula", "Eggplant").
  const [shopPlace,setShopPlace]=useState('international');
  useEffect(()=>{const sync=()=>setShopPlace(shoppingPlace());sync();window.addEventListener('bh-shopping-location',sync);return ()=>window.removeEventListener('bh-shopping-location',sync);},[]);
  // Round 107 (Thomas, Ho Chi Minh City: "the baguette list has no country and no help at all"): the dough's flour and
  // yeast open the country page the pizza list opens, with its country choice.
  const [helpId,setHelpId]=useState<string|null>(null);
  const setShopCountry=(place:string)=>{setShopPlace(place);try{localStorage.setItem('bh_shopping_location',place);}catch{}window.dispatchEvent(new CustomEvent('bh-shopping-location',{detail:place}));};
  const doughHelpLink=(item:{name:string;helpId?:string})=>{if(!item.helpId||!doughHelp)return null;const label=doughHelp.label(item.helpId,shopPlace);
    return label?<button type="button" data-dough-help aria-label={`${label} · ${item.name}`} onClick={event=>{event.preventDefault();setHelpId(item.helpId!);}} style={{display:'block',background:'none',border:0,color:'var(--terra)',textDecoration:'underline',textUnderlineOffset:2,font:'inherit',fontSize:13,minHeight:44,padding:'2px 0',cursor:'pointer'}}>{label}</button>:null;};
  const shopIngredientName = (id:string) => localIngredientName(`meal:${id}`,shopPlace,isFr?'fr':'en') ?? ingredientName(id);
  const kcal = (recipe:Recipe) => estimatedSandwichKcal(recipe,snapshot.ingredientOverrides?.[recipe.id]);
  const lighter = (recipe:Recipe) => isLighterSandwich(recipe,snapshot.ingredientOverrides?.[recipe.id]);
  const stepsFor = (recipe:Recipe) => effectiveSandwichSteps(recipe,snapshot.ingredientOverrides?.[recipe.id]);
  const stepTiming = (step:ReturnType<typeof effectiveSandwichSteps>[number]) => {
    if (!step.minutes) return '';
    const unit = /-(bread|toast|assemble)$/.test(step.id)
      ? t('par portion','per portion')
      : step.phase==='cook' ? t('par lot de cuisson','per cooking batch') : t('indicatif','estimate');
    return ` · ≈ ${step.minutes} min · ${unit}`;
  };
  const update = (patch:Partial<SandwichSnapshot>) => onChange({...snapshot,...patch,familyId:family?.id ?? snapshot.familyId});
  const go = (next:SandwichSnapshot['tab']) => { if(onPhaseChange)onPhaseChange(next);else {update({tab:next});headingRef.current?.scrollIntoView({block:'start'});} };
  const setQuantity = (recipe:Recipe,value:number) => {
    onRevealNavigation?.();
    onChange(updateSandwichRecipe({...snapshot,familyId:family?.id ?? null},recipe.id,count(value),snapshot.ingredientOverrides?.[recipe.id]));
  };
  useEffect(() => {
    if (!detailId && !reviewOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';closeRef.current?.focus();
    const onKey = (event:KeyboardEvent) => {
      if (event.key === 'Escape') {event.preventDefault();setDetailId(null);setReviewOpen(false);}
      if (event.key !== 'Tab') return;
      const controls = [...(dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled]),summary,[tabindex="0"]') ?? [])];
      const first=controls[0],last=controls[controls.length-1];
      if(event.shiftKey && document.activeElement===first){event.preventDefault();last?.focus();}
      else if(!event.shiftKey && document.activeElement===last){event.preventDefault();first?.focus();}
    };
    document.addEventListener('keydown',onKey);
    return () => {document.body.style.overflow=overflow;document.removeEventListener('keydown',onKey);previous?.focus({preventScroll:true});onRevealNavigation?.();};
  },[detailId,reviewOpen]);

  const quantityControls = (recipe:Recipe) => <div className={styles.quantity}>
    <span className={styles.quantityLabel}>{portionHeading}</span>
    <button className={styles.button} type="button" aria-label={`${t('Retirer','Remove one')} ${tr(recipe.name)}`} disabled={!count(snapshot.qtys[recipe.id])} onClick={()=>setQuantity(recipe,count(snapshot.qtys[recipe.id])-1)}>−</button>
    <input aria-label={`${t('Quantité','Quantity')} ${tr(recipe.name)}`} type="number" inputMode="numeric" min={0} max={99} value={count(snapshot.qtys[recipe.id])} onChange={event=>setQuantity(recipe,Number(event.target.value))}/>
    <button className={styles.button} type="button" aria-label={`${t('Ajouter','Add one')} ${tr(recipe.name)}`} disabled={count(snapshot.qtys[recipe.id])>=99} onClick={()=>setQuantity(recipe,count(snapshot.qtys[recipe.id])+1)}>+</button>
  </div>;
  const shopping = aggregateSandwichShopping(snapshot.qtys,snapshot.ingredientOverrides,family?.id);
  const breadSlices = selected.reduce((sum,recipe)=>sum+(recipe.breadSlices??0)*count(snapshot.qtys[recipe.id]),0);
  const breadGrams = selected.reduce((sum,recipe)=>sum+recipe.breadGrams*count(snapshot.qtys[recipe.id]),0);
  // Baked weight cannot be inferred precisely from raw dough. Exceeding the
  // raw amount is nevertheless a definite shortfall for these bread portions.
  const insufficientBread = Number.isFinite(availableDoughWeight) && availableDoughWeight! > 0 && breadGrams > availableDoughWeight!;
  const normalizeSearch = (value:string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const filtered = familyRecipes.filter(recipe=>normalizeSearch(tr(recipe.name)+' '+ingredientsFor(recipe).map(item=>ingredientName(item.ingredientId)).join(' ')).includes(normalizeSearch(search))).filter(recipe=>filter==='classic'?recipe.kind==='classic':filter==='light'?lighter(recipe):filter==='vegetarian'?recipe.vegetarian:true);
  const needsQuantityReview=insufficientBread||(individualBread&&numItems!==undefined&&total>numItems);
  const prepSteps = selected.flatMap(recipe=>partitionSandwichSteps(stepsFor(recipe),deferBreadSteps).prep.map(step=>({recipe,step,key:sandwichPrepKey(recipe,step.id,count(snapshot.qtys[recipe.id]),snapshot.ingredientOverrides?.[recipe.id])})));
  const readySteps = prepSteps.filter(item=>snapshot.prepTicks[item.key]).length;
  const prepTotal=prepSteps.length;
  // Order whole recipes, never reorder their dependent steps or merge unlike sauces.
  // Start the recipes that still require cooking/chilling, then the cold preparations.
  const preparationOrder=selected.map(recipe=>{
    const pending=prepSteps.filter(item=>item.recipe.id===recipe.id&&!snapshot.prepTicks[item.key]);
    return {recipe,next:pending[0]?.step,needsCooking:pending.some(item=>item.step.phase==='cook'||item.step.phase==='chill')};
  }).sort((a,b)=>Number(!!b.next)-Number(!!a.next)||Number(b.needsCooking)-Number(a.needsCooking));
  const preparationRef=useRef<Record<string,HTMLElement|null>>({});
  useEffect(()=>{onPrepProgress?.({done:readySteps,total:prepTotal});},[readySteps,prepTotal,onPrepProgress]);
  // Round 65: salt in imperial reads as the recipe does (table-salt teaspoons · grams); with Cups on its spoon is the line under it.
  const amountText = (grams:number, id?:string) => id==='salt' && weightUnits(units)==='imperial' ? displaySaltWeight(Math.round(grams),units,isFr?'fr':'en') : weightUnits(units)==='imperial' && id!=='salt-vol' ? imperialAmount(grams,isFr) : grams>=1000 ? `${(Math.round(grams/10)/100).toLocaleString(isFr?'fr-FR':'en-GB')} kg` : `${(grams<10?Math.round(grams*10)/10:Math.round(grams)).toLocaleString(isFr?'fr-FR':'en-GB')} g`;
  const button = `${styles.button} ${styles.primary}`;
  // Bottom-bar labels stay on one line; the full label is the accessible name (16 Nov 2026 design review).
  const barButton = (label:string|undefined, onClick:()=>void, style?:CSSProperties) => {
    const one = label && / →$/.test(label) ? oneLineCta(label) : null;
    return <button type="button" className={`${button} ${styles.wide}${one?` ${one.className}`:''}`} aria-label={one?.['aria-label']} style={style} onClick={onClick}>{one?one.children:label}</button>;
  };
  const lateForward = !!selectionForward && directSelectionReturn && !selectionBackLabel ? selectionForward : null;

  const helpRow = helpId ? breadIngredients.find(item=>item.helpId===helpId) : undefined;
  if (helpRow && doughHelp && (phase??snapshot.tab)==='shop') return <div className={styles.party}>{doughHelp.page(helpId!,helpRow.name.split(' · ')[0],shopPlace,setShopCountry,()=>setHelpId(null))}</div>;
  return <div className={styles.party}>
    {/* In Preparation and Baking & serving the page already has its title: the fillings head a
        section there (16 Nov 2026 design pass). */}
    <div className={`${styles.hero}${tab==='prep'||tab==='serve'?` ${styles.heroSection}`:''}`} style={tab==='shop'?{display:'flex',flexWrap:'wrap',justifyContent:'space-between',gap:8}:undefined}>
      {/* With no fillings the shopping list is the bread batch alone: one heading with the item count. */}
      <div><h2 className={tab==='prep'||tab==='serve'?'bh-section-title':styles.pageTitle} ref={headingRef} tabIndex={-1}>{tab==='shop'&&total===0&&breadIngredients.length>0?(()=>{const n=breadIngredients.filter(item=>item.id!=='water').length;return `${t('Liste de courses','Shopping list')} · ${n} ${n===1?t('article','item'):t('articles','items')}`;})():heading}</h2>
        {/* The bread is named in the section bar and the portion line; no subtitle (14 Nov 2026 audit). */}
      </div>
      {/* Round 50 (11): a plain loaf (tartine family) offers no fillings on its shopping list (the Recipe has no such row);
          round 56: nor does a bread without fillings (no family). */}
      {tab==='shop' ? (!backLabel&&!!familyId&&(familyId!=='tartine'||total>0)&&<button type="button" className={styles.button} onClick={()=>go('pick')}>{total>0?t('Modifier les garnitures','Edit fillings'):t('Ajouter des garnitures — facultatif','Add fillings — optional')}</button>) : family && <img src={breadImage} alt={breadName}/>}
    </div>
    {/* Under the title row, full width, as on Pizzas. */}
    {tab==='pick'&&skipLabel&&total===0&&onSelectionDone&&<button type="button" data-skip-fillings onClick={onSelectionDone} className="bh-skip-row">{skipLabel}<span aria-hidden="true">{'\u00a0→'}</span></button>}

    {(family||tab==='shop') && <>
      {legacyMieTartines&&tab==='pick'&&<div className={styles.card}><p>{t('Cette fournée conserve vos tartines choisies précédemment.','This bake keeps your previously selected tartines.')}</p><button type="button" className={styles.button} onClick={()=>onChange({...snapshot,familyId:'pain_mie',qtys:{},completed:{},prepTicks:{},ingredientOverrides:{}})}>{t('Remplacer par des clubs ou croques','Replace with clubs or croques')}</button></div>}
      {!hideNavigation && <CompanionSteps label={t('Étapes des garnitures','Filling steps')} active={tab} onChange={go}
        steps={[{key:'pick',label:t('Choisir','Choose')},{key:'shop',label:t('Courses','Shopping')},{key:'prep',label:t('Préparer','Prepare')},{key:'serve',label:t('Servir','Serve')}]} />}
      {/* One line, on the choosing page only (14 Nov 2026 audit: the same block sat on five screens). */}
      {total>0 && tab==='pick' && <div className={styles.summary} aria-live="polite" data-portion-summary>
        <strong>{total} {portionName(total)}</strong> · {breadSlices>0
          ? t(`${breadSlices} tranches de pain`,`${breadSlices} slices of bread`)
          : numItems && availableDoughWeight && breadGrams>0
          ? t(`vos ${numItems} ${breadNoun(styleKey,numItems,true)} en font environ ${Math.max(1,Math.floor(availableDoughWeight*total/breadGrams))}`,`your ${numItems} ${breadNoun(styleKey,numItems,false)} make about ${Math.max(1,Math.floor(availableDoughWeight*total/breadGrams))}`)
          : `${t('pain à prévoir','bread needed')} ≈ ${amountText(breadGrams)}`}
        {' · '}<button type="button" data-see-selection onClick={()=>setReviewOpen(true)} style={{font:'inherit',color:'var(--terra)',background:'none',border:0,padding:'12px 0',margin:'-12px 0',textDecoration:'underline',textUnderlineOffset:3,cursor:'pointer'}}>{t('Voir ma sélection','See my selection')}</button>
      </div>}
      {total>0 && insufficientBread && <div className={styles.card} role="status" style={{marginBottom:16}}>
        <strong>{t('Prévoyez davantage de pain','You will need more bread')}</strong>
        <p className={styles.muted}>{t('Cette sélection demande plus de pain cuit que le poids de pâte prévu. La cuisson fait aussi perdre de l’eau : augmentez la fournée ou réduisez les portions.','This selection needs more baked bread than your planned dough weight. Baking also removes water: increase the batch or reduce the portion count.')}</p>
        {onAdjustBread&&<button className={styles.button} type="button" onClick={onAdjustBread}>{t('Ajuster ma fournée','Adjust my bread batch')}</button>}
      </div>}
      {tab==='pick' && <>
        <input className={styles.search} type="search" aria-label={t('Rechercher une recette ou un ingrédient','Search recipes or ingredients')} placeholder={t('Une recette, un ingrédient…','A recipe, an ingredient…')} value={search} onChange={event=>setSearch(event.target.value)} />

        <div className={styles.filters} aria-label={t('Filtrer les recettes','Filter recipes')}>
          {(['all','classic','light','vegetarian'] as const).map((value,index)=><button key={value} className={`${styles.button} ${styles.filter}`} type="button" aria-pressed={filter===value} onClick={()=>setFilter(value)}>{[t('Tout','All'),t('Traditionnels','Traditional'),t('Plus légers','Lighter'),t('Végétariens','Vegetarian')][index]}</button>)}
        </div>
        {filter==='light' && <p className={styles.muted}>{t('Au moins 20 % de calories en moins que la moyenne des classiques de ce pain, aux portions indiquées. Pain inclus.','At least 20% fewer calories than the classics for this bread on average, at the listed portions. Bread included.')}</p>}
        <div className={styles.grid}>{filtered.map(recipe=><article key={recipe.id} className={`${styles.card} ${styles.recipeCard} ${count(snapshot.qtys[recipe.id])?styles.selected:''}`}>
          <button type="button" className={styles.photoButton} aria-label={`${t('Voir la recette','View recipe')} ${tr(recipe.name)}`} onClick={()=>setDetailId(recipe.id)}>
            <img className={styles.recipePhoto} src={recipe.image} alt={tr(recipe.name)} width={640} height={480} loading="lazy" decoding="async"/>
          </button>
          <button type="button" className={styles.detailButton} onClick={()=>setDetailId(recipe.id)}><h3>{tr(recipe.name)}</h3></button>
          <div className={styles.tags}><span className={styles.tag}>{Object.keys(snapshot.ingredientOverrides?.[recipe.id]??{}).length?t('Quantités ajustées','Adjusted quantities'):recipe.kind==='classic'?t('Traditionnel','Traditional'):t('Création','Inspired')}</span>{lighter(recipe)&&<span className={styles.tag}>{t('Plus léger','Lighter')}</span>}{recipe.vegetarian&&<span className={styles.tag}>{t('Végétarien','Vegetarian')}</span>}</div>
          <p className={styles.muted}>{ingredientsFor(recipe).map(item=>ingredientName(item.ingredientId)).join(' · ')}</p>
          <div className={styles.muted}>≈ {kcal(recipe)} kcal / {tartine ? t('portion, pain inclus','portion, bread included') : t('portion, pain inclus','portion, bread included')}</div>
          <div className={styles.muted}>{recipe.breadSlices?`${recipe.breadSlices} ${t('tranches','slices')} · `:''}{recipe.breadGrams} g {t('de pain cuit + garnitures','baked bread + fillings')}</div>
          {quantityControls(recipe)}
          <button className={`${styles.button} ${styles.wide}`} type="button" onClick={()=>setDetailId(recipe.id)}>{t('Recette et garnitures','Recipe and fillings')}</button>
        </article>)}</div>
        {!filtered.length&&<p className={styles.empty}>{t('Aucune recette dans ce filtre. Essayez « Tout ».','No recipes in this filter. Try “All”.')}</p>}
        {active&&total>0&&!reviewOpen&&<div data-companion-action className={styles.selectionBar} style={{bottom:0,paddingBottom:'calc(10px + env(safe-area-inset-bottom, 0px))'}}>{lateForward&&!needsQuantityReview&&onSelectionDone?<><button type="button" className="bh-back-action" onClick={onSelectionDone}><BackLabel text={selectionDoneLabel}/></button>{barButton(lateForward.label,lateForward.onClick)}</>:<>{onSelectionBack&&<button type="button" className="bh-back-action" onClick={onSelectionBack}><BackLabel text={directSelectionReturn&&selectionBackLabel?selectionBackLabel:t('Étape précédente','Previous step')}/></button>}{barButton(directSelectionReturn?(needsQuantityReview?t('Vérifier la quantité de pain','Check bread quantity'):selectionDoneLabel):`${t('Voir ma sélection','Review selection')} · ${total}`,()=>{if(directSelectionReturn&&onSelectionDone&&!needsQuantityReview)onSelectionDone();else setReviewOpen(true);})}</>}</div>}

        {active&&baseReady&&total===0&&onSelectionBack&&<div data-companion-action className={styles.selectionBar}>{directSelectionReturn&&selectionBackLabel?<><button type="button" className="bh-back-action" onClick={onSelectionBack}><BackLabel text={selectionBackLabel}/></button>{barButton(selectionDoneLabel,()=>onSelectionDone?.(),{margin:0,width:'auto',flex:1})}</>:lateForward?<><button type="button" className="bh-back-action" onClick={onSelectionBack}><BackLabel text={selectionDoneLabel}/></button>{barButton(lateForward.label,lateForward.onClick,{margin:0,width:'auto',flex:1})}</>:<button type="button" className="bh-back-action" onClick={onSelectionBack}><BackLabel text={directSelectionReturn?selectionDoneLabel:t('Étape précédente','Previous step')}/></button>}</div>}
        {active&&!baseReady&&total===0&&onSelectionDone&&<div data-companion-action className={styles.selectionBar} style={{bottom:0,paddingBottom:'calc(10px + env(safe-area-inset-bottom, 0px))'}}>{(!directSelectionReturn||selectionBackLabel)&&onSelectionBack&&<button type="button" className="bh-back-action" onClick={onSelectionBack}><BackLabel text={directSelectionReturn?selectionBackLabel:t('Étape précédente','Previous step')}/></button>}{barButton(selectionDoneLabel??t('Définir ma recette','Set up my recipe'),()=>onSelectionDone())}</div>}
      </>}
      {tab!=='pick'&&tab!=='shop'&&!total&&<div className={styles.empty}><p>{tartine ? t('Choisissez vos tartines et leurs quantités pour commencer.','Choose your tartines and quantities to begin.') : t(`Choisissez vos ${portionPlural} et leurs quantités pour commencer.`,`Choose your ${portionPlural} and quantities to begin.`)}</p><button className={button} type="button" onClick={()=>go('pick')}>{tartine ? t('Choisir mes tartines','Choose tartines') : t(`Choisir mes ${portionPlural}`,`Choose ${portionPlural}`)}</button></div>}
      {tab==='shop'&&<>
        {breadListBought(snapshot,breadIngredients)&&<p data-shop-bought role="status" style={{margin:'0 0 12px',fontSize:14,fontWeight:600,color:'var(--sage-text)'}}>{boughtWords(isFr)}</p>}
        {!doughConfigured && <div className={styles.card}><p>{t('Cette liste contient les garnitures. Complétez votre pâte pour ajouter les ingrédients du pain.','This list contains fillings. Finish your dough plan to include the bread ingredients.')}</p>{onAdjustBread&&<button className={styles.button} type="button" onClick={onAdjustBread}>{t('Compléter ma pâte','Finish my dough')}</button>}</div>}
        {breadIngredients.length>0&&total===0&&<div>
          {breadIngredients.filter(item=>item.id!=='water').map(item=><label key={item.id} className={styles.check}><input type="checkbox" checked={!!snapshot.shopTicks[`dough:${item.id}:${item.grams}`]} onChange={event=>update({shopTicks:{...snapshot.shopTicks,[`dough:${item.id}:${item.grams}`]:event.target.checked}})}/><span className={snapshot.shopTicks[`dough:${item.id}:${item.grams}`]?styles.checked:''}>{item.id==='yeast'?<DoughYeastName name={item.name} isFr={isFr}/>:item.name}{item.note&&<small data-shop-note style={{display:'block',fontSize:13,color:'var(--smoke)'}}>{item.note}</small>}{doughHelpLink(item)}</span><strong className={styles.checkAmount}>{amountText(item.grams,item.id==='salt'&&item.vol?'salt-vol':item.id)}{item.vol&&<span data-shop-vol style={{display:'block',fontSize:13,fontWeight:400,color:'var(--smoke)'}}>{item.vol}</span>}</strong></label>)}
        </div>}
        {breadIngredients.length>0&&total>0&&<div><div className={styles.panelHeading}><h3>{t('Pour la pâte','For the dough')}</h3></div>
          {breadIngredients.filter(item=>item.id!=='water').map(item=><label key={item.id} className={styles.check}><input type="checkbox" checked={!!snapshot.shopTicks[`dough:${item.id}:${item.grams}`]} onChange={event=>update({shopTicks:{...snapshot.shopTicks,[`dough:${item.id}:${item.grams}`]:event.target.checked}})}/><span className={snapshot.shopTicks[`dough:${item.id}:${item.grams}`]?styles.checked:''}>{item.id==='yeast'?<DoughYeastName name={item.name} isFr={isFr}/>:item.name}{item.note&&<small data-shop-note style={{display:'block',fontSize:13,color:'var(--smoke)'}}>{item.note}</small>}{doughHelpLink(item)}</span><strong className={styles.checkAmount}>{amountText(item.grams,item.id==='salt'&&item.vol?'salt-vol':item.id)}{item.vol&&<span data-shop-vol style={{display:'block',fontSize:13,fontWeight:400,color:'var(--smoke)'}}>{item.vol}</span>}</strong></label>)}
        </div>}
        {total>0&&<div className={styles.panelHeading}><h3>{t('Pour les garnitures','For the fillings')}</h3></div>}
        {shopping.map(({ingredientId:id,grams,key})=><label key={id} className={styles.check}><input type="checkbox" checked={!!snapshot.shopTicks[key]} onChange={event=>update({shopTicks:{...snapshot.shopTicks,[key]:event.target.checked}})}/><span className={snapshot.shopTicks[key]?styles.checked:''}>{id==='chicken'?shopIngredientName('chicken_raw'):shopIngredientName(id)}{id==='mozzarella'&&<small style={{display:'block',fontSize:13,lineHeight:1.4}}>{drainedWeightShoppingNote[isFr?'fr':'en']}</small>}{id==='chicken'&&<small style={{display:'block',fontSize:13,lineHeight:1.4}}>{t(`Achat estimé pour ${amountText(grams)} cuits. Le rendement varie. Ou achetez ${amountText(grams)} déjà cuits.`,`Estimated purchase for ${amountText(grams)} cooked. Yield varies. Or buy ${amountText(grams)} already cooked.`)}</small>}</span><strong className={styles.checkAmount}>{id==='chicken'?'≈ ':''}{amountText(id==='chicken'?estimateRawChickenPurchase(grams):grams)}</strong></label>)}
        {onBackToRecipe ? active&&<BottomActions>
          <button type="button" className="bh-back-action" onClick={onBackToRecipe}><BackLabel text={backLabel??t('Retour à la recette','Back to Recipe')}/></button>
          {forward??<button type="button" className={`${button} ${styles.wide}`} style={{margin:0,width:'auto',flex:1}} onClick={()=>go('prep')}>{doughConfigured?t('Préparation','Preparation'):t('Terminer mes choix','Finish my choices')} →</button>}
        </BottomActions> : <button type="button" className={`${button} ${styles.wide}`} onClick={()=>go('prep')}>{baseReady?t('Préparer les garnitures','Prepare the fillings'):doughConfigured?t('Commencer la préparation','Start the dough preparation'):t('Terminer mes choix','Finish my choices')} →</button>}
      </>}
      {tab==='prep'&&total>0&&<>
        <h3>{t('Préparez les garnitures','Prepare the fillings')}</h3>{prepSteps.length===0&&<p className={styles.muted}>{t('Aucune préparation à faire à l’avance. Vous pouvez passer à la suite.','No advance preparation is needed. You can continue.')}</p>}
        {selected.length>1&&prepTotal>0&&<nav aria-label={t('Ordre de préparation','Preparation order')} style={{margin:'12px 0 20px'}}>
          <h3>{t('Ordre de préparation','Preparation order')}</h3>
          <ol style={{paddingLeft:22,margin:'8px 0'}}>{preparationOrder.map(({recipe,next})=><li key={recipe.id}>
            <button type="button" onClick={()=>preparationRef.current[recipe.id]?.scrollIntoView({block:'start',behavior:'smooth'})} style={{minHeight:44,padding:'8px 0',border:0,background:'transparent',color:'var(--terra)',font:'inherit',textAlign:'left',cursor:'pointer'}}>{tr(recipe.name)}<span style={{display:'block',fontSize:14,color:'var(--smoke)'}}>{next?tr(next.title):t('Préparation terminée','Preparation complete')}</span></button>
          </li>)}</ol>
        </nav>}
        {preparationOrder.map(({recipe})=><section ref={element=>{preparationRef.current[recipe.id]=element;}} className={styles.card} key={recipe.id} style={{marginBottom:12,scrollMarginTop:'calc(var(--bh-header-height, 80px) + 100px)'}}><h3>{tr(recipe.name)} · {count(snapshot.qtys[recipe.id])}</h3>
          <p className={styles.muted}>{ingredientsFor(recipe).map(item=>`${ingredientName(item.ingredientId)} ${amountText(item.grams*count(snapshot.qtys[recipe.id]))}`).join(' · ')}</p>
          {partitionSandwichSteps(stepsFor(recipe),deferBreadSteps).prep.map(step=>{const key=sandwichPrepKey(recipe,step.id,count(snapshot.qtys[recipe.id]),snapshot.ingredientOverrides?.[recipe.id]);return <label key={key} className={styles.check}><input type="checkbox" checked={!!snapshot.prepTicks[key]} onChange={event=>update({prepTicks:{...snapshot.prepTicks,[key]:event.target.checked}})}/><span className={snapshot.prepTicks[key]?styles.checked:''}><strong>{tr(step.title)}</strong>{stepTiming(step)}<br/>{instruction(step.instruction)}</span></label>;})}
          <button className={`${styles.button} ${styles.wide}`} type="button" onClick={()=>setDetailId(recipe.id)}>{t('Voir la recette','View recipe')}</button>
        </section>)}
        {prepBar&&active?<BottomActions>{prepBar}</BottomActions>:<button type="button" className={`${button} ${styles.wide}`} onClick={()=>go('serve')}>{prepContinueLabel??(hideNavigation&&!baseReady?t('Cuisson & service','Baking & serving'):t('Passer à l’assemblage','Start assembly'))} →</button>}
      </>}
      {tab==='serve'&&total>0&&<>
        <div className={styles.panelHeading}><h3>{t('Assembler et servir','Assemble and serve')}</h3><span aria-live="polite">{completed}/{total}</span></div>
        <p className={styles.muted}>{t('Laissez refroidir le pain avant de le garnir, sauf indication contraire de la recette.','Let bread cool before filling, unless the recipe says otherwise.')}</p>
        {selected.map(recipe=>{const done=Math.min(count(snapshot.completed[recipe.id]),count(snapshot.qtys[recipe.id]));const qty=count(snapshot.qtys[recipe.id]);return <section key={recipe.id} className={styles.card} style={{marginBottom:12}}>
          <div className={styles.cardTop}><h3>{tr(recipe.name)}</h3><span>{done}/{qty}</span></div>
          <ol className={styles.steps}>{partitionSandwichSteps(stepsFor(recipe),deferBreadSteps).serve.map(step=><li key={step.id}><strong>{tr(step.title)}</strong>{instruction(step.instruction)}</li>)}</ol>
          <div className={styles.filters}><button type="button" className={button} disabled={done>=qty||stepsFor(recipe).some(step=>step.id.endsWith('-correct-before-serving'))} onClick={()=>update({completed:{...snapshot.completed,[recipe.id]:done+1}})}>{readyLabel}</button><button type="button" className={styles.button} disabled={!done} onClick={()=>update({completed:{...snapshot.completed,[recipe.id]:done-1}})}>{t('Annuler le dernier','Undo last')}</button></div>
        </section>;})}
        {completed>0&&<JourneyCompletion isFr={isFr} complete={completed===total} onSave={onSave} onShare={onShare} sessionSaved={sessionSaved} saveKind={saveKind} onRepeat={onRepeat} resultNotes={resultNotes} onResultNotesChange={onResultNotesChange}/>}
      </>}
    </>}
    {reviewOpen && total>0 && <div className={styles.backdrop} onClick={event=>{if(event.target===event.currentTarget)setReviewOpen(false);}}>
      <div className={styles.sheet} role="dialog" aria-modal="true" aria-label={t('Ma sélection','My selection')} ref={dialogRef}>
        <div className={styles.sheetHeader}><h2>{t('Ma sélection','My selection')}</h2><button ref={closeRef} type="button" className={`${styles.button} ${styles.sheetClose}`} aria-label={t('Fermer la sélection','Close selection')} onClick={()=>setReviewOpen(false)}>×</button></div>
        <div className={styles.sheetBody}>{insufficientBread&&!individualBread&&<div className={styles.card} role="status"><strong>{t('Prévoyez davantage de pain','You will need more bread')}</strong><p>{t(`Pain nécessaire : ${amountText(breadGrams)} ; pâte prévue avant cuisson : ${amountText(availableDoughWeight!)}.`,`Bread needed: ${amountText(breadGrams)}; planned dough before baking: ${amountText(availableDoughWeight!)}.`)}</p><p className={styles.muted}>{t('La cuisson fait aussi perdre de l’eau : augmentez la fournée ou réduisez les portions.','Baking also removes water: increase the batch or reduce the portion count.')}</p>{onAdjustBread&&<button type="button" className={styles.button} onClick={()=>{setReviewOpen(false);onAdjustBread();}}>{t('Ajuster ma fournée','Adjust my bread batch')}</button>}</div>}{individualBread&&onMatchBreadCount&&numItems!==total&&<div className={styles.card}><p>{t(`${total} ${portionName(total)} sélectionnés ; ${numItems??0} pains prévus.`,`${total} ${portionName(total)} selected; ${numItems??0} breads planned.`)}</p><button type="button" className={styles.button} onClick={()=>{setReviewOpen(false);onMatchBreadCount(total);}}>{t(`Prévoir ${total} pains pour ces portions`,`Make ${total} breads for these portions`)}</button><p className={styles.muted}>{t('Gardez la fournée actuelle si vous voulez du pain en plus.','Keep your current batch if you want extra bread.')}</p></div>}{selected.map(recipe=><div key={recipe.id} className={styles.card}><strong>{tr(recipe.name)}</strong>{quantityControls(recipe)}</div>)}</div>
        <div className={styles.sheetFooter}><button type="button" className={`${button} ${styles.wide}`} style={{marginTop:0}} onClick={()=>{setReviewOpen(false);if(directSelectionReturn&&onSelectionDone)onSelectionDone();else if(baseReady)go('prep');else if(onSelectionDone)onSelectionDone();else go('shop');}}>{(directSelectionReturn&&onSelectionDone?selectionDoneLabel??t('Valider ma sélection','Confirm selection'):baseReady?t('Préparer les garnitures','Prepare fillings'):selectionDoneLabel??t('Voir les courses','View shopping')).replace(/\s*→\s*$/,'')} →</button>{baseReady&&<button type="button" className={styles.button} onClick={()=>{setReviewOpen(false);go('shop');}}>{t('Voir les courses','View shopping')}</button>}</div>
      </div>
    </div>}
    {detail&&family&&<div className={styles.backdrop} onClick={event=>{if(event.target===event.currentTarget)setDetailId(null);setReviewOpen(false);}}>
      <div className={styles.sheet} role="dialog" aria-modal="true" aria-labelledby={detailHeading} ref={dialogRef}>
        <div className={styles.sheetHeader}><h2 id={detailHeading}>{tr(detail.name)}</h2><button type="button" ref={closeRef} className={`${styles.button} ${styles.sheetClose}`} aria-label={t('Fermer la recette','Close recipe')} onClick={()=>setDetailId(null)}>×</button></div>
        <div className={styles.sheetBody}>
          <img className={styles.recipePhoto} src={detail.image} alt={tr(detail.name)} width={640} height={480} decoding="async"/>
          {Object.keys(snapshot.ingredientOverrides?.[detail.id]??{}).length>0&&<p className={styles.muted}>{t('Photo de la recette de base ; vos garnitures ont été personnalisées.','Photo shows the original recipe; you have customized the fillings.')}</p>}
          {detail.ingredients.some(item=>item.optionalGrams)&&<p className={styles.muted}>{t('Photo avec les garnitures facultatives proposées ci-dessous.','Photo includes the optional toppings offered below.')}</p>}
          <p className={styles.muted}>{tartine ? t('Pour une tartine','For one tartine') : t(`Pour ${['pita','tartine','piadina'].includes(familyId??'')?'une':'un'} ${portionName(1)}`,`For one ${portionName(1)}`)} · ≈ {kcal(detail)} kcal · {t('pain inclus','bread included')}</p>
          <h3>{t('Pain','Bread')}</h3><p>{breadName} · {detail.breadSlices?`${detail.breadSlices} ${t('tranches','slices')} · `:''}≈ {detail.breadGrams} g</p>
          <p className={styles.muted}>{t('Calories estimées avec des aliments génériques ; le pain et les marques peuvent modifier le résultat.','Calories use generic food estimates; bread and brands can change the result.')}</p>
          <h3>{tartine ? t('Garnitures par portion','Toppings per portion') : t('Garnitures par portion','Fillings per portion')}</h3>
          <p className={styles.muted}>{t('Ajustez les quantités ; 0 retire un ingrédient.','Adjust quantities; 0 removes an ingredient.')}</p>
          {detail.ingredients.map(item=>{
            const grams=snapshot.ingredientOverrides?.[detail.id]?.[item.ingredientId]??item.grams;
            const setGrams=(value:number)=>onChange(updateSandwichRecipe({...snapshot,familyId:family.id},detail.id,count(snapshot.qtys[detail.id]),{...snapshot.ingredientOverrides?.[detail.id],[item.ingredientId]:Number.isFinite(value)?Math.max(0,Math.min(500,value)):item.grams}));
            return <div key={item.ingredientId}>
              {item.optionalGrams&&<label className={styles.check}><input type="checkbox" checked={grams>0} onChange={event=>setGrams(event.target.checked?item.optionalGrams!:0)}/><span>{t('Ajouter : ','Add: ')}{ingredientName(item.ingredientId)} {t('(facultatif)','(optional)')}</span></label>}
              {(!item.optionalGrams||grams>0)&&<div className={styles.ingredient}><label htmlFor={`${detailHeading}-${item.ingredientId}`}>{ingredientName(item.ingredientId)}</label><input id={`${detailHeading}-${item.ingredientId}`} type="number" inputMode="decimal" min={0} max={500} step={item.grams>0&&item.grams<5?0.1:5} value={grams} onChange={event=>setGrams(Number(event.target.value))}/><span>g</span></div>}
            </div>;
          })}
          {snapshot.ingredientOverrides?.[detail.id]&&<button type="button" className={`${styles.button} ${styles.wide}`} onClick={()=>{onChange(updateSandwichRecipe({...snapshot,familyId:family.id},detail.id,count(snapshot.qtys[detail.id]),{}));}}>{t('Rétablir les garnitures','Reset fillings')}</button>}
          <p className={styles.muted}>{t('Allergènes de la recette de base','Base recipe allergens')} : {detail.allergens.map(allergen=>({gluten:t('gluten','gluten'),milk:t('lait','milk'),egg:t('œuf','egg'),fish:t('poisson','fish'),sesame:t('sésame','sesame'),nuts:t('fruits à coque','nuts'),mustard:t('moutarde','mustard'),soy:t('soja','soy')}[allergen])).join(', ')}. {t('Vérifiez les étiquettes de vos produits.','Check your product labels.')}</p>
          <h3 style={{marginTop:22}}>{t('Préparation et cuisson','Preparation and cooking')}</h3><ol className={styles.steps}>{stepsFor(detail).map(step=><li key={step.id}><strong>{tr(step.title)}{stepTiming(step)}</strong>{instruction(step.instruction)}</li>)}</ol>
          {quantityControls(detail)}
        </div>
        <div className={styles.sheetFooter}><button type="button" className={`${button} ${styles.wide}`} style={{marginTop:0}} onClick={()=>setDetailId(null)}>{t('Terminé','Done')}</button></div>
      </div>
    </div>}
  </div>;
}

/** Round 71 (owner): the yeast's name opens the yeast sheet ("Instant dry yeast ▾ · 1 sachet"), as on the Recipe. */
function DoughYeastName({name,isFr}:{name:string;isFr:boolean}){
  const [head,...rest]=name.split(' · ');
  return <><YeastTypeButton name={head} fr={isFr}/>{rest.length?` · ${rest.join(' · ')}`:''}</>;
}
