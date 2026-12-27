'use client';
import { useMemo, useState, useEffect, useRef } from 'react';
import { enDateTag } from '../utils/units';
import { createPortal } from 'react-dom';
import { useLocale, useTranslations } from 'next-intl';
import {
  ALL_STYLES, OVEN_TYPES, BREAD_OVEN_TYPES, computeBlendProfile,
  type MixerType, type StyleKey, type AnyOvenType,
  type FlourBlend, type PrefermentType, type YeastType,
} from '@/app/data';
import { buildSchedule, calculateRecipe } from '@/app/utils';
import {
  fetchPizzaPartySlots, fetchPhotosForEvents, fetchBakedQtys,
  bakeEventTitle, bakeEventDoughSpec,
  type BakeEvent, type PizzaPartySlot, type BakePhoto,
} from '@/app/lib/supabase/fetchBakeEvents';
import { saveComment, uploadBakePhoto, deleteBakePhoto, updateSessionName } from '@/app/lib/supabase/saveBakeEvent';
import { PIZZAS, DESSERT_PIZZAS } from '@/app/lib/toppingDatabase';
import { normalizeSandwichSnapshot, getSandwichRecipe, estimatedSandwichKcal, effectiveIngredients } from '@/app/lib/sandwich';
import { SANDWICH_INGREDIENTS } from '@/app/lib/sandwichCatalog';
import ShareCard from '@/app/components/ShareCard';
import { ringPhases } from '@/app/utils/bakeRing';

interface SessionViewerProps {
  event: BakeEvent | null;
  onClose: () => void;
  onResume: (event: BakeEvent) => void;
  onDelete?: (id: string) => void;
  onRename?: (id: string, newName: string) => void;
  slots?: PizzaPartySlot[];
  defaultShowShare?: boolean;
}

function formatHours(h: number): string {
  const snapped = Math.round(h * 4) / 4;
  const whole = Math.floor(snapped);
  const mins = Math.round((snapped - whole) * 60);
  // One duration style (round 32, item 10): "4 h 30".
  if (mins === 0) return `${whole} h`;
  return `${whole} h ${String(mins).padStart(2, '0')}`;
}

const OVEN_LABEL: Record<string, string> = Object.fromEntries([
  ...Object.entries(OVEN_TYPES).map(([k, v]) => [k, v.name]),
  ...Object.entries(BREAD_OVEN_TYPES).map(([k, v]) => [k, v.name]),
]);
const MIXER_LABEL: Record<string, string> = {
  hand: 'Hand kneaded', stand: 'Stand mixer',
  no_knead: 'No-knead', spiral: 'Spiral mixer',
};
const YEAST_LABEL: Record<string, string> = {
  instant: 'Instant dry yeast',
  active_dry: 'Active dry yeast',
  fresh: 'Fresh yeast',
  sourdough: 'Sourdough',
};
const YEAST_SHORT: Record<string, string> = {
  instant: 'IDY',
  active_dry: 'ADY',
  fresh: 'Fresh yeast',
  sourdough: 'Levain',
};

export default function SessionViewer({
  event, onClose, onResume, onDelete, onRename, slots, defaultShowShare,
}: SessionViewerProps) {
  const locale = useLocale();
  const l = locale === 'fr' ? 'fr' : 'en';
  const tRoot = useTranslations();

  const [localSlots, setLocalSlots] = useState<PizzaPartySlot[]>([]);
  const [photos, setPhotos] = useState<BakePhoto[]>([]);
  const [comment, setComment] = useState('');
  const [editingComment, setEditingComment] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [bakedQtys, setBakedQtys] = useState<Record<string, number> | null>(null);
  const [editingTitle, setEditingTitle] = useState(false);
  const [sessionTitle, setSessionTitle] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!event?.id) { setLocalSlots([]); return; }
    if (slots && slots.length > 0) { setLocalSlots(slots); return; }
    fetchPizzaPartySlots([event.id]).then(map => {
      setLocalSlots(map[event.id] ?? []);
    });
  }, [event?.id, slots, event?.pizza_party_id, event?.status]);

  useEffect(() => {
    if (!event?.id) return;
    fetchPhotosForEvents([event.id]).then(map => {
      const all = map[event.id] ?? [];
      setPhotos(all.filter(p => p.slot_index === null));
    });
  }, [event?.id]);

  useEffect(() => {
    setComment(event?.comment ?? '');
    setConfirmDelete(false);
  }, [event?.id]);

  useEffect(() => {
    if (!event) return;
    setSessionTitle(event.notes ?? bakeEventTitle(event));
  }, [event?.id]);

  useEffect(() => {
    if (defaultShowShare && event) setShowShareModal(true);
  }, [defaultShowShare, event?.id]);

  useEffect(() => {
    if (!event?.id) { setBakedQtys(null); return; }
    fetchBakedQtys(event.id).then(setBakedQtys);
  }, [event?.id]);

  const snap = event?.dough_snapshot ?? null;
  const cr = snap?.computedRecipe ?? null;
  const sandwichPlan = useMemo(()=>normalizeSandwichSnapshot(snap?.sandwichParty),[snap?.sandwichParty]);
  const selectedSandwiches = Object.entries(sandwichPlan.qtys).flatMap(([id,qty])=>{const recipe=getSandwichRecipe(id);return recipe ? [{recipe,qty}] : [];});

  const schedule = useMemo(() => {
    if (cr) return null;
    if (!snap?.eatTime) return null;
    try {
      const eat = new Date(snap.eatTime);
      const start = new Date(snap.eatTime - 24 * 3600000);
      return buildSchedule(
        start, eat, [],
        snap.kitchenTemp ?? 22, 30,
        (snap.mixerType ?? 'hand') as MixerType,
        (snap.styleKey ?? 'neapolitan') as StyleKey,
        snap.numItems, snap.mixingBatches ?? 1, snap.yeastType === 'sourdough', 1, undefined,
        snap.tab === 'simple' || !snap.prefermentType || snap.prefermentType === 'none' || snap.prefermentType === 'levain' ? 'all' : 'hot',
      );
    } catch { return null; }
  }, [snap, cr]);

  const recipe = useMemo(() => {
    if (cr) return null;
    if (!snap?.styleKey || !snap.ovenType || !snap.yeastType || !schedule) return null;
    try {
      return calculateRecipe(
        snap.styleKey as StyleKey,
        snap.ovenType as AnyOvenType,
        snap.numItems,
        snap.itemWeight,
        snap.kitchenTemp ?? 22,
        snap.humidity ?? 'normal',
        schedule,
        snap.fridgeTemp ?? 4,
        snap.yeastType as YeastType,
        snap.tab === 'custom' ? 'custom' : 'simple',
        (snap.mixerType ?? 'hand') as MixerType,
        snap.manualHydration,
        snap.manualOil,
        snap.manualSugar,
        snap.flourBlend as FlourBlend | undefined,
        snap.prefermentType as PrefermentType,
        snap.priorityOverride ?? undefined,
        snap.prefermentFlourPct,
        snap.manualSalt,
        snap.targetDoughTemp,
        snap.flourInFridge,
        snap.wastePct,
      );
    } catch { return null; }
  }, [snap, schedule, cr]);

  const displayFlour = cr?.flour ?? recipe?.flour ?? null;
  const displayFlourParts = cr?.flourParts ?? recipe?.flourParts;
  const flourPartsText = displayFlourParts?.map(part=>`${part.grams}g ${l==='fr'?part.nameFr:part.name}`).join(' + ');
  const displayEnrichment = cr?.enrichment ?? recipe?.enrichment ?? null;
  const enrichmentParts = displayEnrichment ? (['milk','eggs','butter'] as const).filter(k => displayEnrichment[k] > 0).map(k => `${displayEnrichment[k]}g ${({milk:l === 'fr' ? 'lait' : 'milk',eggs:l === 'fr' ? 'œufs sans coquille' : 'eggs, without shells',butter:l === 'fr' ? 'beurre' : 'butter'})[k]}`) : [];
  const displayWater = cr?.water ?? recipe?.water ?? null;
  const displaySalt = cr?.salt ?? recipe?.salt ?? null;
  const displayHydration = cr?.hydration
    ?? (snap?.manualHydration != null ? snap.manualHydration : null)
    ?? (recipe ? Math.round((recipe.water / recipe.flour) * 100) : null);
  const yeastGrams = snap?.computedRecipe?.totalIngredients?.yeast ?? snap?.computedRecipe?.yeastGrams ?? recipe?.yeast?.convertedGrams ?? null;
  const yeastRounded = yeastGrams != null
    ? Math.round(yeastGrams * 10) / 10
    : null;

  const styleName = (ALL_STYLES as Record<string, { name: string }>)[snap?.styleKey ?? '']?.name ?? snap?.styleKey ?? '';
  const prefLabel = snap?.prefermentType &&
      snap.prefermentType !== 'none' && snap.prefermentType !== 'direct'
    ? snap.prefermentType.charAt(0).toUpperCase() + snap.prefermentType.slice(1)
    : null;
  const flourBlendName = snap && snap.tab === 'custom' && snap.flourBlend
    ? (() => {
        try {
          const blend = snap.flourBlend as FlourBlend;
          const raw = blend as unknown as Record<string, unknown>;
          const brandProduct = raw.brandProduct as string | undefined;
          const ratio1 = typeof raw.ratio1 === 'number' ? raw.ratio1 : 100;
          const profile = computeBlendProfile(blend);
          const isBlend = blend.flour2 && ratio1 < 100;
          if (isBlend) {
            const raw2 = profile.displayName?.split(' + ')[1]?.trim() ?? '';
            const flour2Name = raw2.replace(/^\d+%\s*/, '');
            const flour2Part = `${100 - ratio1}% ${flour2Name}`.trim();
            return brandProduct
              ? `${ratio1}% ${brandProduct} + ${flour2Part}`
              : profile.displayName ?? null;
          } else {
            return brandProduct ?? profile.displayName ?? null;
          }
        } catch { return null; }
      })()
    : null;

  // protocolLines must be declared before any conditional returns (Rules of Hooks)
  const protocolLines: string[] | null = useMemo(() => {
    if (!snap?.eatTime || !event) return null;

    // Format times snapped to 15min
    const snap15 = (d: Date): Date => {
      const r = new Date(d);
      r.setMinutes(Math.round(r.getMinutes() / 15) * 15, 0, 0);
      if (r.getMinutes() === 60) { r.setMinutes(0); r.setHours(r.getHours() + 1); }
      return r;
    };
    const fmt = (d: Date) => {
      const s = snap15(d);
      const day = s.toLocaleDateString(enDateTag(), { weekday: 'short' });
      const hh  = String(s.getHours()).padStart(2, '0');
      const mm  = String(s.getMinutes()).padStart(2, '0');
      return `${day} ${hh}:${mm}`;
    };

    const lines: string[] = [];

    // Header: spec · hydration · pref
    const specParts = [
      styleName,
      snap?.numItems && snap?.itemWeight
        ? `${snap.numItems} × ${snap.itemWeight}g` : null,
      displayHydration != null ? `${displayHydration}%` : null,
      prefLabel,
    ].filter((x): x is string => x != null && x !== '');
    lines.push(specParts.join(' · '));
    if (flourBlendName) lines.push(`  ${flourBlendName}`);
    if (displayFlour && (displayWater || displayEnrichment) && displaySalt) {
      const yeastPart = snap?.yeastType !== 'sourdough' && yeastRounded != null
        ? ` · ${yeastRounded}g ${YEAST_SHORT[snap?.yeastType ?? ''] ?? 'yeast'}` : '';
      lines.push(`${flourPartsText || `${displayFlour}g ${l === 'fr' ? 'farine' : 'flour'}`} · ${[displayWater ? `${displayWater}g ${l === 'fr' ? 'eau' : 'water'}` : '', ...enrichmentParts].filter(Boolean).join(' · ')}${yeastPart} · ${displaySalt}g ${l === 'fr' ? 'sel' : 'salt'}`);
    }
    lines.push('');

    // Use saved timelineSteps — exact steps the baker saw, no reconstruction
    const savedSteps = cr?.timelineSteps;
    if (savedSteps?.length) {
      for (const step of savedSteps) {
        const isSubStep = step.id === 'remove_pref_fridge';
        // Legacy sessions serialized raw i18n keys (timeline.steps.mixing…)
        // because buildItems was called without a translator — translate them
        // here so old sessions still share a readable protocol.
        const rawLabel = /^timeline\.[\w.]+$/.test(step.label)
          ? (() => { try { return tRoot(step.label); } catch { return step.label; } })()
          : step.label;
        // Strip emoji/pictographs only — keep accented characters (French labels).
        const label = rawLabel
          .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{2190}-\u{21FF}]/gu, '')
          .trim();
        lines.push(`${isSubStep ? '  ' : ''}${fmt(new Date(step.time))}  ${label}`);
      }
    }

    // Gear — derived from data.ts, no dead brand keys
    const gearParts = [
      snap?.ovenType ? (OVEN_LABEL[snap.ovenType] ?? snap.ovenType.replace(/_/g, ' ')) : null,
      snap?.mixerType ? (MIXER_LABEL[snap.mixerType] ?? snap.mixerType) : null,
    ].filter((x): x is string => x != null && x !== '');
    if (gearParts.length > 0) {
      lines.push('');
      lines.push(`  ${gearParts.join(' · ')}`);
    }

    // Pizza selections
    const allPizzasForProtocol = [...PIZZAS, ...DESSERT_PIZZAS];
    const resolvePizzaName = (id: string) => {
      const p = allPizzasForProtocol.find(x => x.id === id);
      return p ? ((p.name as Record<string, string>).en ?? id) : id;
    };
    const pizzaSource: Array<[string, number]> = (() => {
      if (bakedQtys && Object.keys(bakedQtys).length > 0)
        return Object.entries(bakedQtys)
          .filter(([, qty]) => (qty as number) > 0)
          .map(([id, qty]) => [resolvePizzaName(id), qty as number] as [string, number]);
      if (localSlots?.length) {
        const counts: Record<string, number> = {};
        for (const s of localSlots) {
          const name = resolvePizzaName(s.preset_id);
          counts[name] = (counts[name] ?? 0) + 1;
        }
        return Object.entries(counts) as Array<[string, number]>;
      }
      return [];
    })();
    if (pizzaSource.length > 0) {
      lines.push('');
      lines.push('  Pizzas:');
      for (const [name, qty] of pizzaSource)
        lines.push(`    ${name}${qty > 1 ? ` ×${qty}` : ''}`);
    }

    if (selectedSandwiches.length) {
      lines.push('', '  Sandwiches:');
      for (const {recipe,qty} of selectedSandwiches) {
        const overrides=sandwichPlan.ingredientOverrides?.[recipe.id];
        lines.push(`    ${qty} × ${recipe.name[l === 'fr' ? 'fr' : 'en']} · ≈${estimatedSandwichKcal(recipe,overrides)} kcal / ${l === 'fr' ? 'sandwich' : 'sandwich'}`);
        lines.push(`      ${recipe.breadGrams}g ${l === 'fr' ? 'pain cuit par portion' : 'baked bread per portion'}`);
        for (const part of effectiveIngredients(recipe,overrides)) lines.push(`      ${part.grams * qty}g ${SANDWICH_INGREDIENTS[part.ingredientId].name[l === 'fr' ? 'fr' : 'en']}`);
      }
    }

    return lines;
  }, [sandwichPlan, flourPartsText, l, cr, snap, styleName, flourBlendName, displayFlour, displayWater, displayEnrichment,
      displaySalt, displayHydration, yeastRounded, prefLabel,
      bakedQtys, localSlots, tRoot]);

  // Escape closes, matching every other sheet. Declared above the early
  // returns below — a hook after them runs in a different order per render.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!event || !snap) return null;
  if (typeof document === 'undefined') return null;

  const hasPref = snap.prefermentType && snap.prefermentType !== 'none';
  const coldH = cr?.coldH ?? schedule?.totalColdHours ?? 0;
  const rtH = cr?.rtH ?? schedule?.totalRTHours ?? 0;
  const title = bakeEventTitle(event);
  const doughBallSpec = snap.numItems && snap.itemWeight
    ? `${snap.numItems} × ${snap.itemWeight}g`
    : null;

  const monoSm: React.CSSProperties = {
    fontFamily: 'var(--font-ui)', fontSize: '12px', color: 'var(--smoke)',
  };
  const sectionLabel: React.CSSProperties = {
    fontFamily: 'var(--font-ui)', fontSize: '11px', color: 'var(--smoke)',
    textTransform: 'uppercase', letterSpacing: '.08em', marginBottom: '12px',
  };
  const divider = { height: '1px', background: 'var(--border)', margin: '16px 20px 0' };

  const handlePhotoUpload = async (file: File) => {
    if (!event?.id || photos.length >= 6) return;
    setUploading(true);
    const supabase = (await import('@/app/lib/supabase/client')).createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setUploading(false); return; }
    const result = await uploadBakePhoto(event.id, user.id, file);
    if (result) {
      setPhotos(prev => [...prev, {
        id: result.id,
        slot_index: null,
        photo_url: result.url,
        taken_at: new Date().toISOString(),
      }]);
    }
    setUploading(false);
  };

  return createPortal(
    <>
      {/* Scrim */}
      <div onClick={onClose} style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 299,
      }} />

      {/* Sheet */}
      <div role="dialog" aria-modal="true" aria-label={l === 'fr' ? 'Fournée enregistrée' : 'Saved bake'} style={{
        position: 'fixed', bottom: 0, left: 0, right: 0,
        // dvh, not vh: in browser-mode Safari, vh includes the area behind
        // the collapsed toolbar, so a bottom-anchored 92vh sheet pushed its
        // header (and the ✕) above the visible viewport — the baker could
        // not scroll up to close. dvh tracks the real visible height.
        maxHeight: '92dvh', overflowY: 'hidden',
        display: 'flex', flexDirection: 'column',
        background: 'var(--warm)', borderRadius: '20px 20px 0 0',
        zIndex: 300, animation: 'slideUpSheet 0.3s ease',
        maxWidth: '680px', margin: '0 auto',
      }}>

        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,padding:'10px 20px',flexShrink:0,borderBottom:'1px solid var(--border)'}}>
          <strong style={{fontFamily:'var(--font-ui)',fontSize:14}}>{l === 'fr' ? 'Fournée enregistrée' : 'Saved bake'}</strong>
          <button onClick={onClose} style={{minHeight:44,padding:'8px 12px',border:'1px solid var(--border)',borderRadius:10,background:'var(--cream)',color:'var(--terra)',font:'inherit',cursor:'pointer'}}>{l === 'fr' ? 'Fermer' : 'Close'}</button>
        </div>

        {/* Scrollable content */}
        <div style={{ overflowY: 'auto', flex: 1 }}>

          {/* Drag handle */}
          <div style={{
            width: '36px', height: '4px', background: 'rgba(0,0,0,0.15)',
            borderRadius: '2px', margin: '14px auto 10px',
          }} />

          {/* Title + pills */}
          <div style={{ padding: '0 20px 16px' }}>
            {editingTitle ? (
              <input
                autoFocus
                value={sessionTitle}
                onChange={e => setSessionTitle(e.target.value)}
                onBlur={async () => {
                  setEditingTitle(false);
                  if (event?.id && sessionTitle !== (event.notes ?? bakeEventTitle(event))) {
                    await updateSessionName(event.id, sessionTitle);
                    onRename?.(event.id, sessionTitle);
                  }
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter') e.currentTarget.blur();
                  if (e.key === 'Escape') {
                    setSessionTitle(event?.notes ?? bakeEventTitle(event!));
                    setEditingTitle(false);
                  }
                }}
                style={{
                  fontFamily: 'var(--font-ui)', fontSize: '20px',
                  fontWeight: 700, color: 'var(--char)',
                  border: 'none', borderBottom: '1px solid var(--border)',
                  background: 'transparent', outline: 'none',
                  width: '100%', paddingRight: '32px', paddingBottom: '2px',
                  margin: '0 0 8px',
                }}
              />
            ) : (
              <div
                onClick={() => setEditingTitle(true)}
                style={{
                  cursor: 'text', display: 'flex', alignItems: 'flex-start',
                  gap: '8px', marginBottom: '8px', paddingRight: '32px',
                }}
              >
                <p style={{
                  fontFamily: 'var(--font-ui)', fontSize: '20px',
                  fontWeight: 700, color: 'var(--char)', margin: 0,
                  borderBottom: '1px dashed rgba(0,0,0,0.15)',
                  paddingBottom: '1px',
                }}>
                  {sessionTitle || title}
                </p>

              </div>
            )}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{
                fontFamily: 'var(--font-ui)', fontSize: '11px',
                padding: '3px 12px', borderRadius: '20px',
                background: 'rgba(107,122,90,0.15)', color: 'var(--sage)',
              }}>Dough</span>
              {(event.pizza_party_id || event.status === 'pizza_planned') && (
                <span style={{
                  fontFamily: 'var(--font-ui)', fontSize: '11px',
                  padding: '3px 12px', borderRadius: '20px',
                  background: 'rgba(156, 130, 72,0.15)', color: 'var(--gold-text)',
                }}>Pizza</span>
              )}
              {event.status === 'baked' && (
                <span style={{
                  fontFamily: 'var(--font-ui)', fontSize: '11px',
                  padding: '3px 12px', borderRadius: '20px',
                  background: 'rgba(107, 68, 35,0.15)', color: 'var(--terra)',
                }}>Baked</span>
              )}
            </div>
          </div>

          <div style={divider} />

          {/* ── DOUGH SECTION ── */}
          <div style={{ padding: '16px 20px 0' }}>
            <div style={sectionLabel}>{l === 'fr' ? 'Pâte' : 'Dough'}</div>

            <div style={{ ...monoSm, marginBottom: '4px' }}>
              {[
                styleName,
                doughBallSpec,
                displayHydration != null ? `${displayHydration}%` : null,
                prefLabel,
              ].filter(Boolean).join(' · ')}
            </div>

            {flourBlendName && (
              <div style={{ ...monoSm, marginBottom: '4px', opacity: 0.8 }}>
                {flourBlendName}
              </div>
            )}

            <div style={{ ...monoSm, marginBottom: '4px' }}>
              {displayFlour && (displayWater || displayEnrichment) && displaySalt
                ? [
                    flourPartsText || `${displayFlour}g ${l === 'fr' ? 'farine' : 'flour'}`,
                    displayWater ? `${displayWater}g ${l === 'fr' ? 'eau' : 'water'}` : null,
                    ...enrichmentParts,
                    snap.yeastType === 'sourdough'
                      ? 'Levain'
                      : snap.yeastType && yeastRounded
                        ? `${yeastRounded}g ${YEAST_SHORT[snap.yeastType] ?? snap.yeastType}`
                        : null,
                    `${displaySalt}g ${l === 'fr' ? 'sel' : 'salt'}`,
                  ].filter(Boolean).join(' · ')
                : `${snap.numItems} × ${snap.itemWeight}g`}
            </div>

            <div style={{ ...monoSm, marginBottom: '4px' }}>
              {[
                OVEN_LABEL[snap.ovenType ?? ''] ?? (snap.ovenType ?? '').replace(/_/g, ' '),
                MIXER_LABEL[snap.mixerType ?? ''] ?? snap.mixerType,
              ].filter(Boolean).join(' · ')}
            </div>

            {(coldH > 0 || rtH > 0) && (
              <div style={{ ...monoSm }}>
                {coldH > 0 && rtH > 0
                  ? `Cold ${formatHours(coldH)} · RT ${formatHours(rtH)}`
                  : coldH > 0
                  ? `Cold ${formatHours(coldH)}`
                  : `RT ${formatHours(rtH)}`}
              </div>
            )}
          </div>

          {selectedSandwiches.length > 0 && <>
            <div style={divider} />
            <section aria-label={l==='fr'?'Sandwichs enregistrés':'Saved sandwiches'} style={{padding:'16px 20px 0'}}>
              <div style={sectionLabel}>Sandwiches</div>
              {selectedSandwiches.map(({recipe,qty})=><div key={recipe.id} style={{marginBottom:12}}>
                <strong>{qty} × {recipe.name[l==='fr'?'fr':'en']}</strong>
                <div style={monoSm}>{recipe.breadGrams} g {l==='fr'?'de pain cuit par sandwich':'baked bread per sandwich'} · ≈{estimatedSandwichKcal(recipe,sandwichPlan.ingredientOverrides?.[recipe.id])} kcal</div>
                <div style={monoSm}>{sandwichPlan.completed[recipe.id] ?? 0}/{qty} {l==='fr'?'assemblés':'assembled'}</div>
              </div>)}
              <p style={monoSm}>{l==='fr'?'Calories indicatives, pain et garnitures compris.':'Estimated calories include bread and fillings.'}</p>
            </section>
          </>}

          {/* ── PIZZA PLAN SECTION ── */}
          {(localSlots.length > 0 || event.pizza_party_id || event.status === 'pizza_planned') && (<>
            <div style={divider} />
            <div style={{ padding: '16px 20px 0' }}>
              <div style={sectionLabel}>{l === 'fr' ? 'Plan Pizza' : 'Pizza Plan'}</div>
              {localSlots.length === 0 ? (
                <div style={{ ...monoSm, fontStyle: 'italic' }}>
                  {l === 'fr' ? 'Sélections non disponibles' : 'Selections not available'}
                </div>
              ) : localSlots.map((slot, i) => {
                const allPizzas = [...PIZZAS, ...DESSERT_PIZZAS];
                const pizza = allPizzas.find(p => p.id === slot.preset_id);
                const name = pizza
                  ? ((pizza.name as Record<string, string>)[l] ?? (pizza.name as Record<string, string>).en ?? slot.preset_id)
                  : slot.preset_id;
                return (
                  <div key={slot.id ?? i} style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '3px 0',
                  }}>
                    <span style={{ ...monoSm }}>{name}</span>
                    {slot.qty && slot.qty > 1 && (
                      <span style={{ ...monoSm }}>×{slot.qty}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </>)}

          {/* ── PIZZAS BAKED SECTION ── */}
          {bakedQtys && Object.values(bakedQtys).some(v => v > 0) && (<>
            <div style={divider} />
            <div style={{ padding: '16px 20px 0' }}>
              <div style={sectionLabel}>{l === 'fr' ? 'Pizzas cuites' : 'Pizzas Baked'}</div>
              {Object.entries(bakedQtys)
                .filter(([, qty]) => qty > 0)
                .map(([presetId, qty], i) => {
                  const allPizzas = [...PIZZAS, ...DESSERT_PIZZAS];
                  const pizza = allPizzas.find(p => p.id === presetId);
                  const name = pizza
                    ? ((pizza.name as Record<string, string>)[l] ?? (pizza.name as Record<string, string>).en ?? presetId)
                    : presetId;
                  return (
                    <div key={presetId} style={{
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      padding: '3px 0',
                    }}>
                      <span style={{ ...monoSm }}>{name}</span>
                      <span style={{ ...monoSm, color: 'var(--sage)' }}>×{qty}</span>
                    </div>
                  );
                })}
            </div>
          </>)}

          {/* ── PHOTOS SECTION ── */}
          <div style={divider} />
          <div style={{ padding: '16px 20px 0' }}>
            <div style={sectionLabel}>{l === 'fr' ? 'Photos' : 'Photos'}</div>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>

              {photos.map(photo => (
                <div key={photo.id} style={{ position: 'relative', width: '80px', height: '80px', flexShrink: 0 }}>
                  <img
                    src={photo.photo_url}
                    alt="bake photo"
                    style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '16px', display: 'block' }}
                  />
                  <button
                    onClick={async () => {
                      await deleteBakePhoto(photo.id, photo.photo_url);
                      setPhotos(prev => prev.filter(p => p.id !== photo.id));
                    }}
                    style={{
                      position: 'absolute', top: '-6px', right: '-6px',
                      width: '20px', height: '20px', borderRadius: '50%',
                      background: 'var(--terra)', border: 'none', cursor: 'pointer',
                      color: 'white', fontSize: '11px',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                  >✕</button>
                </div>
              ))}

              {photos.length < 6 && (
                <label style={{
                  width: '80px', height: '80px', borderRadius: '12px',
                  border: '1.5px dashed var(--border)',
                  display: 'flex', flexDirection: 'column',
                  alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', gap: '4px', flexShrink: 0,
                }}>
                  <span style={{ fontSize: '20px', opacity: 0.35, lineHeight: 1 }}>+</span>
                  <span style={{
                    fontFamily: 'var(--font-ui)', fontSize: '11px',
                    color: 'var(--smoke)', textAlign: 'center', lineHeight: 1.3,
                  }}>
                    {uploading ? '...' : (l === 'fr' ? 'Ajouter' : 'Add photo')}
                  </span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    style={{ display: 'none' }}
                    onChange={async (e) => {
                      // Bakers shoot several photos — accept them all in one pick,
                      // capped at the 6-photo session limit.
                      const files = Array.from(e.target.files ?? []).slice(0, Math.max(0, 6 - photos.length));
                      for (const file of files) await handlePhotoUpload(file);
                      e.target.value = '';
                    }}
                  />
                </label>
              )}
            </div>
            <p style={{
              fontFamily: 'var(--font-ui)', fontSize: '11px',
              color: 'var(--smoke)', opacity: 0.6, marginTop: '8px',
            }}>
              {photos.length}/6 photos
            </p>
          </div>

          {/* ── COMMENT SECTION ── */}
          <div style={divider} />
          <div style={{ padding: '16px 20px 24px' }}>
            <div style={sectionLabel}>{l === 'fr' ? 'Note' : 'Note'}</div>
            {editingComment ? (
              <div>
                <textarea
                  aria-label={l === 'fr' ? 'Note' : 'Note'}
                  value={comment}
                  onChange={e => setComment(e.target.value)}
                  autoFocus
                  rows={3}
                  placeholder={l === 'fr' ? 'Ajouter une note...' : 'Add a note...'}
                  style={{
                    width: '100%', padding: '12px', borderRadius: '8px',
                    border: '1px solid var(--border)',
                    fontFamily: 'var(--font-ui)', fontSize: '13px',
                    color: 'var(--char)', background: 'var(--cream)',
                    resize: 'none', boxSizing: 'border-box', outline: 'none',
                  }}
                />
                <button
                  onClick={async () => {
                    if (event?.id) await saveComment(event.id, comment);
                    setEditingComment(false);
                  }}
                  style={{
                    marginTop: '8px', padding: '8px 16px', borderRadius: '12px',
                    background: 'var(--terra)', color: 'white', border: 'none',
                    fontFamily: 'var(--font-ui)', fontSize: '12px', cursor: 'pointer',
                  }}
                >
                  {l === 'fr' ? 'Sauvegarder' : 'Save'}
                </button>
              </div>
            ) : (
              <div
                onClick={() => setEditingComment(true)}
                style={{
                  fontFamily: 'var(--font-ui)', fontSize: '13px',
                  color: comment ? 'var(--char)' : 'var(--smoke)',
                  fontStyle: comment ? 'normal' : 'italic',
                  cursor: 'pointer', minHeight: '36px', lineHeight: 1.5,
                }}
              >
                {comment || (l === 'fr' ? 'Ajouter une note...' : 'Tap to add a note...')}
              </div>
            )}
          </div>

        </div>{/* end scrollable content */}

        {/* Action bar */}
        <div style={{
          background: 'var(--warm)',
          borderTop: '1px solid var(--border)',
          padding: '12px 20px',
          paddingBottom: 'calc(12px + env(safe-area-inset-bottom, 0px))',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
        }}>

          {/* PRIMARY: Resume */}
          <button
            onClick={() => { onResume(event); onClose(); }}
            style={{
              width: '100%', padding: '16px',
              background: 'var(--terra)', color: 'white',
              fontFamily: 'var(--font-ui)', fontSize: '17px', fontWeight: 700,
              borderRadius: '12px', border: 'none', cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(107, 68, 35,0.25)',
              letterSpacing: '.01em',
            }}
          >
            {l === 'fr' ? 'Ouvrir la fournée' : 'Open saved bake'}
          </button>

          {/* SECONDARY: Share */}
          <button
            onClick={() => setShowShareModal(true)}
            style={{
              width: '100%', padding: '12px',
              background: 'transparent',
              border: '1px solid rgba(156, 130, 72,0.5)',
              color: 'var(--gold-text)',
              fontFamily: 'var(--font-ui)', fontSize: '13px',
              borderRadius: '12px', cursor: 'pointer',
              letterSpacing: '.06em',
            }}
          >
            {l === 'fr' ? 'Partager' : 'Share this bake'}
          </button>

          {/* DESTRUCTIVE: Delete — low prominence, confirmed in the page (window.confirm blocks automation and reads as a frozen app). */}
          {confirmDelete && (
            <div role="group" aria-label={l === 'fr' ? 'Supprimer cette fournée ?' : 'Delete this saved bake?'}>
              <p style={{ margin: '0 0 8px', fontFamily: 'var(--font-ui)', fontSize: '14px', color: 'var(--char)' }}>
                {l === 'fr' ? 'Supprimer cette fournée de votre compte ? Elle ne pourra pas être récupérée.' : 'Delete this saved bake from your account? It cannot be recovered.'}
              </p>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button type="button" onClick={async () => {
                  setConfirmDelete(false);
                  const { deleteBakeEvent } = await import('@/app/lib/supabase/fetchBakeEvents');
                  await deleteBakeEvent(event.id);
                  onDelete?.(event.id);
                  onClose();
                }} style={{ flex: 1, minHeight: '44px', borderRadius: '12px', border: '1px solid var(--char)', background: 'var(--char)', color: 'white', fontFamily: 'var(--font-ui)', fontSize: '14px', cursor: 'pointer' }}>
                  {l === 'fr' ? 'Supprimer' : 'Delete'}
                </button>
                <button type="button" autoFocus onClick={() => setConfirmDelete(false)} style={{ flex: 1, minHeight: '44px', borderRadius: '12px', border: '1px solid var(--border)', background: 'var(--cream)', color: 'var(--char)', fontFamily: 'var(--font-ui)', fontSize: '14px', cursor: 'pointer' }}>
                  {l === 'fr' ? 'La garder' : 'Keep it'}
                </button>
              </div>
            </div>
          )}
          {!confirmDelete && <button
            onClick={() => setConfirmDelete(true)}
            style={{
              width: '100%', padding: '8px',
              background: 'none', border: 'none', cursor: 'pointer',
              fontFamily: 'var(--font-ui)', fontSize: '11px',
              color: 'var(--smoke)', opacity: 0.5,
              textDecoration: 'underline', textUnderlineOffset: '2px',
            }}
          >
            {l === 'fr' ? 'Supprimer la fournée' : 'Delete saved bake'}
          </button>}

        </div>

        {showShareModal && (
          <ShareCard
            styleName={styleName}
            sessionName={sessionTitle || event?.notes || null}
            numItems={snap.numItems}
            itemWeight={snap.itemWeight}
            hydration={displayHydration}
            prefLabel={prefLabel}
            flourLine={flourBlendName}
            recipeFlour={displayFlour}
            recipeWater={displayWater}
            enrichment={displayEnrichment}
            recipeSalt={displaySalt}
            coldH={coldH}
            rtH={rtH}
            bakedQtys={bakedQtys}
            localSlots={localSlots}
            sessionPhotos={photos}
            locale={l}
            status={event.status}
            bakeType={snap?.bakeType ?? 'pizza'}
            ovenType={snap?.ovenType ?? null}
            mixerType={snap?.mixerType ?? null}
            manualOil={cr?.oil ?? recipe?.oil ?? null}
            manualSugar={cr?.sugar ?? recipe?.sugar ?? null}
            yeastType={snap?.yeastType ?? null}
            yeastGrams={yeastRounded}
            bakeDate={snap?.eatTime
              ? new Date(snap.eatTime).toLocaleDateString(enDateTag(), {
                  weekday: 'short', day: 'numeric', month: 'long', year: 'numeric',
                })
              : null}
            protocolLines={protocolLines} phases={ringPhases(snap)}
            onClose={() => setShowShareModal(false)}
          />
        )}

      </div>
    </>,
    document.body,
  );
}

