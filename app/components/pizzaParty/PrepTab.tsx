'use client';
import { useState, useEffect } from 'react';
import { PIZZAS, DESSERT_PIZZAS, getCustomPizzaList, toppingMultiplier } from '../../lib/toppingDatabase';
import { usEnglish, storedUnits, weightUnits } from '../../utils/units';
import { toppingBuyName } from '../ToppingSelector';
import { stylePrepNote, type Ingredient, type IngredientUnit } from '../../lib/toppingTypes';
import BottomActions from '../BottomActions';
import { BackLabel } from '../BackLabel';
import { NEXT_CTA, oneLineCta } from '../../lib/navButtons';
import { shopQty } from '../../utils/shopAmount';
import ShopRow from '../ShopRow';
import { readerText } from '../../utils/readerText';
import { PREP_GROUPS, prepGroup } from '../../utils/prepGroup';

function formatQty(amount: number, unit: string, locale: string): string {
  // Round 144 (Nok, twice: 125 g to prepare, 104 g on the pizza's card): what the pizzas use, as their cards say; only the list
  // rounds up to what is bought.
  if ((unit === 'g' || unit === 'ml') && !(locale !== 'fr' && weightUnits(storedUnits()) === 'imperial')) return `${Math.max(1, Math.round(amount))}\u00a0${unit}`;
  return shopQty(amount, unit, locale);
}

interface Props {
  /** Round 114: the page's own bar (back where the baker came from, on to the step due). */
  bar?: React.ReactNode;
  continueLabel?:string;
  onProgress?:(progress:{done:number;total:number})=>void;
  storagePrefix?:string;
  bakeTime: Date;
  locale: string;
  selectedPizzas: Record<string, number>;
  onGoToBake: () => void;
  onGoToShopping: () => void;
  onGoToPizzas?: () => void;
  styleKey?: string;
}

const STYLE_PREP_NOTES: Partial<Record<string, { en: string; fr: string }[]>> = {
  roman: [
    { en: 'Oil the tray to help release the dough and crisp the base.', fr: 'Huilez la plaque pour faciliter le démoulage et rendre le dessous croustillant.' },
    { en: 'Follow the baking steps for your oven. Add each topping before or after baking as indicated for the selected pizza.', fr: 'Suivez les étapes de cuisson adaptées à votre four. Ajoutez chaque garniture avant ou après cuisson selon la pizza choisie.' },
    { en: 'Dimple the dough gently with oiled fingers before baking.', fr: 'Marquez doucement la pâte du bout des doigts huilés avant la cuisson.' },
  ],
  pan: [
    { en: 'Oil the pan, including the corners, to help release the pizza.', fr: 'Huilez le moule, y compris les coins, pour faciliter le démoulage.' },
    { en: 'Follow the topping order for the selected pizza; not every pan pizza uses cheese or sauce.', fr: 'Suivez l’ordre des garnitures de la pizza choisie ; une pizza en moule ne contient pas toujours du fromage ou de la sauce.' },
    { en: 'Use the baking steps for your oven. Check that the base is cooked as well as the edges.', fr: 'Suivez les étapes de cuisson adaptées à votre four. Vérifiez la cuisson du dessous, pas seulement celle des bords.' },
  ],
};

interface PrepTask {
  id: string;
  ingredientName: string;
  text: string;
  textFr: string;
  timing: number;
  category: string;
  totalAmount?: number;
  unit?: IngredientUnit;
}

export default function PrepTab({ bar, locale, selectedPizzas, onGoToBake, onGoToShopping, styleKey, storagePrefix="bh", onProgress, continueLabel }: Props) {
  const l = locale as 'en' | 'fr';
  // Persisted so ticks survive leaving/reopening the app (cleared on Start Over)
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const ticksHydrated = useState(() => ({ done: false }))[0];

  useEffect(() => {
    try {
      const raw = localStorage.getItem(`${storagePrefix}_prep_ticks_v1`);
      if (raw) setCompleted(new Set(JSON.parse(raw) as string[]));
    } catch {}
    ticksHydrated.done = true;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!ticksHydrated.done) return;
    try { localStorage.setItem(`${storagePrefix}_prep_ticks_v1`, JSON.stringify([...completed])); } catch {}
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [completed]);

  function toggle(id: string) {
    setCompleted(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  // Collect tasks from selected pizzas — accumulate quantities across multiple pizzas
  const taskMap: Record<string, PrepTask> = {};
  // Round 125 (Mei): a topping with nothing to prepare says which pizzas it is for, not "Keep it ready to top.".
  const stop = (text: string) => /[.!?]$/.test(text.trim()) ? text.trim() : `${text.trim()}.`;
  const forPizzas: Record<string, { en: string[]; fr: string[] }> = {};
  const allPizzas = [...PIZZAS, ...DESSERT_PIZZAS, ...getCustomPizzaList()];

  // Tomatoes once (round 28): with San Marzano and a cooked marinara both picked, the sauce is one task, made the
  // San Marzano's way for the style (the tester's Fillings listed tomatoes twice with two simmer times).
  const pickedIngredients = Object.entries(selectedPizzas).filter(([, q]) => q > 0).flatMap(([id]) => allPizzas.find(p => p.id === id)?.ingredients ?? []);
  const sanMarzano = pickedIngredients.find(i => i.id === 'san_marzano');
  const oneTomato = !!sanMarzano && pickedIngredients.some(i => i.id === 'marinara_sauce');
  Object.entries(selectedPizzas).forEach(([pizzaId, qty]) => {
    if (!qty) return;
    const pizza = allPizzas.find(p => p.id === pizzaId);
    if (!pizza) return;
    pizza.ingredients.forEach((picked: Ingredient) => {
      const ing: Ingredient = oneTomato && picked.id === 'marinara_sauce' ? { ...sanMarzano!, qtyPerPizza: picked.qtyPerPizza ?? sanMarzano!.qtyPerPizza } : picked;
      const styleNote = stylePrepNote(ing, styleKey);
      // Every topping the shopping list has (round 20, item 8: salami, garlic, chilli and oregano were missing because
      // they carry no preparation note): one without a note is simply kept ready to top.
      const note = styleNote ?? ing.prepNote ?? { en: 'Keep it ready to top.', fr: 'À garder prêt pour garnir.', timing: 0 };
      // A shared ingredient can require different preparations (e.g. laksa vs rendang).
      // Aggregate only the same instruction and unit, never whichever recipe came first.
      const taskKey = JSON.stringify([ing.id, note.en, note.fr, note.timing ?? 0, ing.qtyPerPizza?.unit]);
      let signature = 2166136261;
      for (let index = 0; index < taskKey.length; index++) signature = Math.imul(signature ^ taskKey.charCodeAt(index), 16777619);
      if (!taskMap[taskKey]) {
        const timing = note.timing ?? 0;
        taskMap[taskKey] = {
          id: `ing_${ing.id}_${signature >>> 0}`,
          ingredientName: toppingBuyName(ing, l),
          text: note.en,
          textFr: note.fr,
          timing,
          category: ing.category,
          totalAmount: undefined,
          unit: undefined,
        };
      }
      { const names = forPizzas[taskKey] ??= { en: [], fr: [] }, bare = !styleNote && !ing.prepNote;
        if (!names.en.includes(pizza.name.en)) { names.en.push(pizza.name.en); names.fr.push(pizza.name.fr); }
        // With a preparation, the pizzas are named while they are one or two (Mei: 26 rows, never which pizza).
        const say = bare || names.en.length <= 2;
        taskMap[taskKey].text = `${bare ? '' : `${stop(note.en)} `}${say ? `For ${names.en.join(', ')}.` : ''}`.trim(); taskMap[taskKey].textFr = `${bare ? '' : `${stop(note.fr)} `}${say ? `Pour ${names.fr.join(', ')}.` : ''}`.trim(); }
      if (ing.qtyPerPizza) {
        const multiplier = toppingMultiplier(ing, styleKey);
        taskMap[taskKey].totalAmount = (taskMap[taskKey].totalAmount ?? 0) + ing.qtyPerPizza.amount * qty * multiplier;
        taskMap[taskKey].unit = ing.qtyPerPizza.unit;
      }
    });
  });

  const tasks = Object.values(taskMap).map(task => ({...task, id: `${task.id}:${task.totalAmount ?? 0}:${task.unit ?? ""}`}));
  const taskTotal=tasks.length;
  const taskDone=tasks.filter(task=>completed.has(task.id)).length;
  useEffect(()=>{onProgress?.({done:taskDone,total:taskTotal});},[taskDone,taskTotal,onProgress]);

  // Round 113 (p1 F2, p4 F2): the groups are the work each topping asks for (`prepGroup`), never its minutes; what has to
  // cook (and cool) first, then the rest in working order.

  const byStation: Record<string, PrepTask[]> = {};
  tasks.forEach(task => {
    const station = prepGroup(task.text);
    if (!byStation[station]) byStation[station] = [];
    byStation[station].push(task);
  });

  // Round 141 (Hana: 30 min of draining under "Whenever you're ready"): a long draining is started early too.
  const longDrain = (byStation.drain ?? []).some(task => task.timing >= 20);
  const earlyStations = longDrain ? ['cook', 'drain'] : ['cook'];
  const flexStations = longDrain ? ['cut', 'open'] : ['cut', 'drain', 'open'];

  // Sort within each station by timing desc
  Object.values(byStation).forEach(arr => arr.sort((a, b) => b.timing - a.timing));

  const hasEarly = earlyStations.some(s => byStation[s]?.length > 0);
  const hasFlex = flexStations.some(s => byStation[s]?.length > 0);
  const hasAny = hasEarly || hasFlex;

  // Round 114: the shopping list's row: the tick, the topping with what to do under it, its amount at the right.
  function renderTask(task: PrepTask) {
    const text = l === 'fr' ? task.textFr : readerText(task.text, l);
    return <ShopRow key={task.id} name={task.ingredientName} on={completed.has(task.id)} onToggle={() => toggle(task.id)}
      detail={task.timing > 5 && !text.includes(String(task.timing)) ? `${text.replace(/\.$/, '')} · ${task.timing} min` : text}
      amount={task.totalAmount != null && task.unit ? formatQty(task.totalAmount, task.id.startsWith('ing_garlic_') ? 'cloves' : task.unit, l) : ''} />;
  }

  function renderStationBlock(stationId: string) {
    const stationTasks = byStation[stationId];
    if (!stationTasks?.length) return null;
    const station = PREP_GROUPS.find(s => s.id === stationId)!;
    return <div key={stationId} style={{ marginBottom: 16 }}>
      <h3 className="bh-shop-aisle">{l === 'fr' ? station.fr : station.en}</h3>
      {stationTasks.map(renderTask)}
    </div>;
  }

  return (
    <div style={{ padding: '0 0 24px' }}>
      {allPizzas.filter(p => (selectedPizzas[p.id] ?? 0) > 0 && p.preparationSequence).map(p => <details key={p.id} style={{ marginBottom: 12 }}>
        <summary>{usEnglish(p.name[l], l)} · {l === 'fr' ? 'Ordre de préparation' : 'Preparation order'}</summary>
        <p style={{ fontSize: 13, lineHeight: 1.5 }}>{p.preparationSequence?.[l]}</p>
      </details>)}

      {/* Style-specific notes */}
      {styleKey && STYLE_PREP_NOTES[styleKey] && (
        <div style={{ margin: '0 0 16px' }}>
          <div className="bh-shop-heading">
            {styleKey === 'pan' ? (l === 'fr' ? 'Pizza en moule' : 'Pan pizza') : (l === 'fr' ? 'Pizza sur plaque' : 'Tray pizza')}
          </div>
          {STYLE_PREP_NOTES[styleKey]!.map((note, i) => (
            <div key={i} style={{ padding: '6px 0', fontSize: '15px', color: '#3D3530', fontFamily: 'var(--font-ui)', lineHeight: 1.5 }}>
              {l === 'fr' ? note.fr : note.en}
            </div>
          ))}
        </div>
      )}

      {!hasAny ? (
        <div style={{ fontFamily: 'var(--font-ui)', fontSize: '14px', color: 'var(--smoke)', textAlign: 'center', padding: '32px 0' }}>
          {l === 'fr' ? 'Aucune préparation nécessaire — vous êtes prêt.' : 'No prep needed — you\'re good to go.'}
        </div>
      ) : (
        <>
          {/* Phase 1 — Get ahead */}
          {hasEarly && (
            <div style={{ marginBottom: '20px' }}>
              <h2 className="bh-shop-heading">{l === 'fr' ? 'Commencez par là' : 'Get ahead'}</h2>
              <div style={{ fontFamily: 'var(--font-ui)', fontSize: '14px', color: 'var(--smoke)', marginBottom: '12px' }}>
                {l === 'fr'
                  ? 'Ces préparations demandent du temps. Gardez les ingrédients périssables au froid jusqu’à leur utilisation.'
                  : 'These preparations need time. Keep perishable ingredients chilled until needed.'}
              </div>
              {earlyStations.map(s => renderStationBlock(s))}
            </div>
          )}

          {hasEarly && hasFlex && <h2 className="bh-shop-heading">{l === 'fr' ? 'Quand vous voulez' : 'Whenever you’re ready'}</h2>}

          {/* Phase 2 — Flexible */}
          {hasFlex && (
            <div>
              {!hasEarly && (
                <div style={{ fontFamily: 'var(--font-ui)', fontSize: '14px', color: 'var(--smoke)', marginBottom: '12px' }}>
                  {l === 'fr' ? 'Préparez ces ingrédients pendant le préchauffage ou juste avant de garnir.' : 'Prepare these ingredients during preheating or just before topping.'}
                </div>
              )}
              {flexStations.map(s => renderStationBlock(s))}
            </div>
          )}
        </>
      )}

      {/* The standard bottom bar (round 20, item 8): back to the shopping list, on to Baking & serving. */}
      {bar ? <BottomActions>{bar}</BottomActions> : (() => { const next = oneLineCta(continueLabel ?? (l === 'fr' ? 'Cuisson & service' : 'Baking & serving')); return <BottomActions>
        <button type="button" className="bh-back-action" onClick={onGoToShopping}><BackLabel text={l === 'fr' ? 'Retour aux courses' : 'Back to Shopping list'}/></button>
        <button type="button" data-prep-to-oven className={next.className} aria-label={next['aria-label']} onClick={onGoToBake} style={{ ...NEXT_CTA, minHeight: 48 }}>{next.children}</button>
      </BottomActions>; })()}
    </div>
  );
}
