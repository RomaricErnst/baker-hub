'use client';
// Round 114: the share card for a bake on this device, without an account: the bake as its entry keeps it, and the
// baker's own photos.
import ShareCard from './ShareCard';
import { ALL_STYLES } from '../data';
import type { JournalEntry } from '../lib/localJournal';
import type { BakePhoto } from '../lib/supabase/fetchBakeEvents';
import { ringPhases } from '../utils/bakeRing';
import { enDateTag } from '../utils/units';
import { computeBlendProfile, type FlourBlend } from '../data';

export default function JournalShare({ entry, title, photos, locale, onClose }: { entry: JournalEntry; title: string; photos: { id: string; url: string }[]; locale: string; onClose: () => void }) {
  const s = entry.session, cr = s.computedRecipe ?? null, fr = locale === 'fr';
  const style = (ALL_STYLES as Record<string, { name: string; nameFr?: string }>)[entry.styleKey ?? ''];
  const pref = s.prefermentType && s.prefermentType !== 'none' && s.prefermentType !== 'direct' ? s.prefermentType.charAt(0).toUpperCase() + s.prefermentType.slice(1) : null;
  const baked = s.pizzaParty?.bakedQtys, chosen = s.pizzaParty?.qtys;
  const flour = (() => { try { return s.tab === 'custom' && s.flourBlend ? computeBlendProfile(s.flourBlend as FlourBlend).displayName ?? null : null; } catch { return null; } })();
  return <div role="dialog" aria-modal="true" aria-label={fr ? 'Partager cette fournée' : 'Share this bake'} style={{ position: 'fixed', inset: 0, zIndex: 310 }}><ShareCard styleName={style ? (fr ? style.nameFr ?? style.name : style.name) : ''} sessionName={title} numItems={entry.numItems} itemWeight={entry.itemWeight}
    hydration={cr?.hydration ?? null} prefLabel={pref} flourLine={flour} recipeFlour={cr?.flour ?? null} recipeWater={cr?.water ?? null} enrichment={cr?.enrichment ?? null} recipeSalt={cr?.salt ?? null}
    coldH={cr?.coldH ?? 0} rtH={cr?.rtH ?? 0} phases={ringPhases(s)} bakedQtys={baked && Object.values(baked).some(n => n > 0) ? baked : chosen ?? null} localSlots={[]}
    sessionPhotos={photos.map(photo => ({ id: photo.id, photo_url: photo.url }) as unknown as BakePhoto)} locale={locale} status="baked" bakeType={entry.bakeType ?? 'pizza'}
    ovenType={s.ovenType ?? null} mixerType={s.mixerType ?? null} manualOil={cr?.oil ?? null} manualSugar={cr?.sugar ?? null} yeastType={s.yeastType ?? null} yeastGrams={cr?.totalIngredients?.yeast ?? cr?.yeastGrams ?? null}
    bakeDate={entry.eatTime != null ? new Date(entry.eatTime).toLocaleDateString(fr ? 'fr-FR' : enDateTag(), { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }) : null} protocolLines={null} onClose={onClose} /></div>;
}
