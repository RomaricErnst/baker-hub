'use client';
import { setPizzaSizeFactor, toppingSizeFactor } from '../lib/toppingDatabase';
import { useState, useEffect, useRef } from 'react';
import { PizzaPartyTab } from './PizzaPartyTabBar';
import ToppingSelector from './ToppingSelector';
import PrepTab from './pizzaParty/PrepTab';
import BakeTab from './pizzaParty/BakeTab';
import type { CompletionActions } from './JourneyCompletion';
import SelectionCoverage, { trimPicks } from './pizzaParty/SelectionCoverage';

type Tab = PizzaPartyTab;
type Pill = 'pizzas' | 'shopping' | 'party';

interface PizzaPartyProps extends CompletionActions {
  locale: string;
  /** The bake's own numbers for Maestro's box on the bake tab (round 20, `buildMaestroContext`). */
  maestroContext?: string;
  kitchenTemp?: number;
  prefermentType?: string;
  bakeTime: Date;
  /** Round 79: the plan's preheat lead in minutes, for the pizza cards' lead-time badge. */
  preheatLeadMin?: number;
  numItems: number;
  styleKey?: string;
  t: (key: string) => string;
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
  doughConfigured?: boolean;
  onHasSelection?: (hasSelection: boolean) => void;
  bakeEventId?: string | null;
  initialQtys?: Record<string, number>;
  restoreToken?: number;
  onQtysSnapshot?: (qtys: Record<string, number>) => void;
  getQtysRef?: React.MutableRefObject<() => Record<string, number>>;
  onGoToMyDough?: () => void;
  ovenType?: string;
  onSave?: () => unknown | Promise<unknown>;
  onEnsureBakeEvent?: () => Promise<string | null>;
  onShare?: () => Promise<void> | void;
  sessionSaved?: boolean;
  onBakedQtysChange?: (qtys: Record<string, number>) => void;
  onFinishBake?: () => void;
  bakedQtys?: Record<string, number>;
  /** The cooking screen's way back, in the standard bottom bar (round 23). */
  onCookBack?: () => void;
  cookBackLabel?: string;
  /** Round 95: the cooking cards' quiet links, the bake's day and the way to choose the rest of a partial menu. */
  cookCards?: { onCookingGuide?: () => void; onPrepareFillings?: () => void; prepareLabel?: string; onChoosePizzas?: () => void; whenLabel?: string; onRate?: () => void };
  recipeIngredients?: Array<{ name: string; amount: string }>;
  onSelectionBack?:()=>void;
  onBackToRecipe?:()=>void;
  /** The shopping bar's back label when back leads to the toppings choice. */
  shoppingBackLabel?:string;
  onSelectionDone?:()=>void;
  selectionDoneLabel?:string;
  selectionBackLabel?:string;
  /** Late toppings from Preparation or Baking & serving: the bar goes back there on the left and on to the shopping list on the right. */
  selectionForward?:{label:string;onClick:()=>void};
  /** In the journey with nothing chosen yet: the top-of-page way on to the shopping list. */
  skipLabel?:string;
  directSelectionReturn?:boolean;
  prepContinueLabel?:string;
  /** Round 114: the Shopping list's forward button and the toppings' whole bar, from the page (it knows the step due). */
  forward?:React.ReactNode; prepBar?:React.ReactNode;
  /** Round 114: the shopping list's line under its title; and whether the dough is already mixed (more pizzas need another). */
  bakeLine?:string; doughMixed?:boolean; calmForward?:boolean;
  onPrepProgress?:(progress:{done:number;total:number})=>void;
  active?:boolean;
  storagePrefix?:string;
  baseReady?:boolean;
  /** False until the baker has set how many: the Pizzas page then names no count. */
  countKnown?:boolean;
  /** Main journey: the "N of M chosen" tally is in the Your bake bar; the page keeps the instruction. */
  tallyInBar?:boolean;
  /** Over-picked pizzas: set the dough balls to the pizzas chosen (round 26). */
  onAddBalls?:(count:number)=>void;
  /** Round 128: the size a round pizza opens to; toppings follow its area. */
  pizzaCm?:number;
  trayCm?:readonly [number,number]|null;
}

function tabToPill(tab: Tab): Pill {
  if (tab === 'shop') return 'shopping';
  return 'pizzas';
}

function pillToTab(pill: Pill): Tab {
  if (pill === 'shopping') return 'shop';
  if (pill === 'party') return 'prep';
  return 'pick';
}

export default function PizzaParty({ trayCm, calmForward, bakeLine, doughMixed,forward, prepBar, onCookBack, cookBackLabel, cookCards, countKnown=true, tallyInBar=false, pizzaCm, onAddBalls, locale, maestroContext, kitchenTemp, prefermentType, bakeTime, preheatLeadMin, numItems, styleKey: initialStyleKey, t, activeTab, onTabChange, doughConfigured, onHasSelection, bakeEventId, initialQtys, onQtysSnapshot, getQtysRef, onGoToMyDough, ovenType, onEnsureBakeEvent, onSave, onShare, sessionSaved, onRepeat, resultNotes, onResultNotesChange, saveKind, onBakedQtysChange, onFinishBake, bakedQtys, restoreToken, recipeIngredients,onSelectionBack,onBackToRecipe, shoppingBackLabel,onSelectionDone,selectionDoneLabel, selectionBackLabel,selectionForward,skipLabel,directSelectionReturn=false,prepContinueLabel,onPrepProgress,active=true,storagePrefix="bh",baseReady=false }: PizzaPartyProps) {
  // initialQtys ne sert qu'au tout premier montage : un useState ne relit pas
  // sa valeur initiale. A la reprise d'une session, les pizzas etaient bien
  // dans l'etat de la page — donc dans le resume — mais le selecteur gardait
  // son {} de depart. restoreToken est incremente a chaque restauration et
  // resynchronise, sans jamais ecraser une modification du baker.
  const [qtys, setQtys] = useState<Record<string, number>>(initialQtys ?? {});
  const seenRestore = useRef(restoreToken ?? 0);
  useEffect(() => {
    if (restoreToken === undefined || restoreToken === seenRestore.current) return;
    seenRestore.current = restoreToken;
    setQtys(initialQtys ?? {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restoreToken]);
  const [styleKey, setStyleKey] = useState<string | undefined>(initialStyleKey);
  setPizzaSizeFactor(toppingSizeFactor(pizzaCm, styleKey, trayCm)); // before its screens read an amount
  const [pickStyleKey, setPickStyleKey] = useState<string | undefined>(initialStyleKey);

  useEffect(() => {
    setPickStyleKey(initialStyleKey);
  }, [initialStyleKey]);

  useEffect(() => {
    const total = Object.values(qtys).reduce((s, v) => s + v, 0);
    onHasSelection?.(total > 0);
  }, [qtys, onHasSelection]);

  useEffect(() => {
    onQtysSnapshot?.(qtys);
  }, [qtys, onQtysSnapshot]);

  useEffect(() => {
    if (getQtysRef) getQtysRef.current = () => qtys;
  }, [qtys, getQtysRef]);

  // Nav #7 — changing dough quantity silently rewrites party slots;
  // whisper it so the change is never a surprise.
  const [slotNote, setSlotNote] = useState<string | null>(null);
  const prevNumItemsRef = useRef<number | null>(null);
  useEffect(() => {
    const prev = prevNumItemsRef.current;
    prevNumItemsRef.current = numItems;
    if (prev === null || prev === numItems) return;
    const hasSelection = Object.values(qtys).some(v => v > 0);
    if (!hasSelection) return;
    setSlotNote(locale === 'fr'
      ? `Quantité de pâte modifiée — ${numItems} pizza${numItems > 1 ? 's' : ''} à garnir`
      : `Dough quantity changed — ${numItems} pizza${numItems > 1 ? 's' : ''} to top`);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [numItems]);

  const showSelector = activeTab === 'pick' || activeTab === 'shop';
  // Round 72 (5): "Remove 1 pizza" with different pizzas picked opens the choice on Pizzas; the same pizza twice is trimmed.
  const [removeRequest, setRemoveRequest] = useState(0);
  const removeExtra = () => { if (Object.values(qtys).filter(q => q > 0).length > 1) { setRemoveRequest(Date.now()); onTabChange('pick'); } else setQtys(q => trimPicks(q, numItems)); };

  return (
    <div>
      {activeTab === 'prep' && <SelectionCoverage selected={Object.values(qtys).reduce((sum,n)=>sum+Math.max(0,n),0)} planned={numItems} locale={locale} onChoose={()=>onTabChange('pick')} onRemoveExtra={removeExtra} doughMixed={doughMixed} />}
      {slotNote && (
        <div style={{
          background: 'rgba(156, 130, 72,0.12)',
          border: '1px solid rgba(156, 130, 72,0.25)',
          borderRadius: '12px',
          padding: '8px 12px',
          marginBottom: '12px',
          fontFamily: 'var(--font-ui)',
          fontSize: '12px',
          color: 'var(--ash, #3D3530)',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}>
          <span style={{ flex: 1 }}>{slotNote}</span>
          <button
            type="button"
            onClick={() => setSlotNote(null)}
            aria-label={locale === 'fr' ? 'Fermer' : 'Dismiss'}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--smoke, #8A7F78)', fontSize: '13px',
              padding: 0, minWidth: 44, minHeight: 44, lineHeight: 1, flexShrink: 0,
            }}
          >✕</button>
        </div>
      )}
      {/* ToppingSelector stays mounted across pick/shop to preserve filter state */}
      <div style={{ display: showSelector ? 'block' : 'none' }}>
        <ToppingSelector
          preheatLeadMin={preheatLeadMin}
          baseReady={baseReady}
          countKnown={countKnown}
          tallyInBar={tallyInBar}
          onAddBalls={onAddBalls}
          removeRequest={removeRequest}
          storagePrefix={storagePrefix}
          locale={locale}
          numItems={numItems}
          activePill={tabToPill(activeTab)}
          onPillChange={(pill) => onTabChange(pillToTab(pill))}
          t={t}
          styleKey={pickStyleKey}
          activeStyleKey={styleKey}
          onStyleKeyChange={(newKey) => setPickStyleKey(newKey)}
          controlledQtys={qtys}
          onQtysChange={setQtys}
          hidePillBar={true}
          onStyleChange={setStyleKey}
          doughConfigured={doughConfigured}
          onGoToMyDough={onGoToMyDough}
          recipeIngredients={recipeIngredients}
          onSelectionBack={onSelectionBack}
          onBackToRecipe={onBackToRecipe}
          shoppingBackLabel={shoppingBackLabel} forward={forward} calmForward={calmForward} bakeLine={bakeLine} doughMixed={doughMixed}
          onSelectionDone={onSelectionDone}
          selectionDoneLabel={selectionDoneLabel}
          selectionBackLabel={selectionBackLabel}
          selectionForward={selectionForward}
          skipLabel={skipLabel}
          directSelectionReturn={directSelectionReturn}
          active={active}
        />
      </div>

      <div hidden={activeTab !== 'prep'}>
        <PrepTab
          key={`${storagePrefix}:${restoreToken??0}`}
          onProgress={onPrepProgress}
          continueLabel={prepContinueLabel} bar={prepBar}
          storagePrefix={storagePrefix}
          bakeTime={bakeTime}
          locale={locale}
          selectedPizzas={qtys}
          onGoToBake={() => onTabChange('bake')}
          onGoToShopping={() => onTabChange('shop')}
          onGoToPizzas={() => onTabChange('pick')}
          styleKey={pickStyleKey}
        />
      </div>

      {activeTab === 'bake' && (
        <BakeTab
          key={`cook:${restoreToken??0}`}
          plannedPizzaCount={numItems} bakeTime={bakeTime}
          selectedPizzas={qtys}
          onTrimPicks={removeExtra}
          locale={locale}
          styleKey={pickStyleKey}
          bakeEventId={bakeEventId}
          ovenType={ovenType}
          maestroContext={maestroContext} kitchenTemp={kitchenTemp} prefermentType={prefermentType}
          onEnsureBakeEvent={onEnsureBakeEvent}
          onSave={onSave}
          onShare={onShare}
          sessionSaved={sessionSaved}
          onRepeat={onRepeat} resultNotes={resultNotes} onResultNotesChange={onResultNotesChange} saveKind={saveKind}
          onBakedQtysChange={onBakedQtysChange} onFinishBake={onFinishBake}
          initialDoneCounts={bakedQtys}
          onBack={onCookBack} backLabel={cookBackLabel} {...cookCards}
        />
      )}
    </div>
  );
}
