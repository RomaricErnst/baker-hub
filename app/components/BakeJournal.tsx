'use client';
// Bake journal kept on this device: list rows for the "My bakes" menu page and
// the entry sheet (rating, note, photos, resume, bake again, delete).
// Same sheet shape as SessionViewer, without the account calls.
import { nextRebakeAt, rebakeLeadMs } from '../utils/rebakeDate';
import { useEffect, useRef, useState } from 'react';
import { enDateTag } from '../utils/units';
import { createPortal } from 'react-dom';
import dynamic from 'next/dynamic';
import { journalMaestroContext } from '@/app/utils/maestroContext';
// Round 60 (d): the guide's question box, loaded only when a baker opens it on a finished bake.
const AskMaestro = dynamic(() => import('./BakeGuide').then(m => m.AskMaestro), { ssr: false });
import { SHEET_CLOSE, SHEET_TITLE } from '@/app/lib/navButtons';
import { useLocale, useTranslations } from 'next-intl';
import { ALL_STYLES } from '@/app/data';
import { bakeTitleName } from '@/app/utils/bakeTitle';
import { displayTemp, displayWeight, formatBakeDateTime, dayMonth, formatClock, roundToQuarter, type UnitSystem } from '@/app/utils/units';
import { withStarterTakeOut } from '@/app/utils/sharedStarter';
import { getStarterFridgeWarmupH } from '@/app/utils/starterPeak';
import { starterFeedRoleLabel } from '@/app/utils/starterBuild';
import { bakeWhat } from '@/app/utils/bakeHeadline';
import {
  JOURNAL_NOTE_LIMIT, JOURNAL_PHOTO_LIMIT, journalBakeInProgress, updateJournalEntry, journalDueStep,
  type JournalEntry,
} from '@/app/lib/localJournal';
import { addJournalPhoto, deleteJournalPhotos, readJournalPhotos } from '@/app/lib/journalPhotos';
import { removeJournalBake } from '@/app/lib/journalRemoval';

/** The bake's own name: the one the baker gave, else the Recipe's automatic one ("Pizza night", "Baguettes"),
 *  so the rating sheet, the menu and home name a bake as its Recipe does (20 Nov 2026 round 6). */
export function journalTitle(entry: JournalEntry, locale: string): string {
  const name = entry.bakeName.trim();
  if (name) return name;
  if (!entry.bakeType) return locale === 'fr' ? 'Fournée' : 'Bake';
  return bakeTitleName(entry.bakeType, entry.styleKey, entry.numItems, typeof entry.session?.nameHour === 'number' ? entry.session.nameHour : entry.eatTime != null ? new Date(entry.eatTime).getHours() : undefined, locale === 'fr', journalStyleName(entry, locale) ?? '');
}

/** Round 63 (item 7): two bakes the app named alike ("Pizza night" twice) are listed by what they are and their day,
 *  "4 Neapolitan pizzas · Sat 19 Dec" / « 4 pizzas napolitaines · sam. 19 déc. »; a name the baker gave, or one no other
 *  bake shares, stays as it is. */
export function journalListTitle(entry: JournalEntry, all: readonly JournalEntry[], locale: string): { title: string; named: boolean } {
  const title = journalTitle(entry, locale);
  if (entry.bakeName.trim() || !entry.bakeType || !entry.styleKey) return { title, named: false };
  if (!all.some(other => other.id !== entry.id && !other.bakeName.trim() && journalTitle(other, locale) === title)) return { title, named: false };
  const what = bakeWhat(entry.bakeType, entry.styleKey, entry.numItems, locale === 'fr');
  return { title: entry.eatTime != null ? `${what} · ${dayMonth(new Date(entry.eatTime), locale)}` : what, named: true };
}

/** The style, as the subtitle when the title does not already say it. */
export function journalStyleName(entry: Pick<JournalEntry, 'styleKey'>, locale: string): string | null {
  const style = (ALL_STYLES as Record<string, { name: string; nameFr?: string }>)[entry.styleKey ?? ''];
  return style ? (locale === 'fr' ? style.nameFr ?? style.name : style.name) : null;
}

function journalFacts(entry: JournalEntry, locale: string, units: UnitSystem, t: ReturnType<typeof useTranslations>, styleInTitle = false): string {
  const style = journalStyleName(entry, locale);
  return [
    style && !styleInTitle && style !== journalTitle(entry, locale) ? style : null,
    entry.numItems && entry.itemWeight ? `${entry.numItems} × ${displayWeight(entry.itemWeight, units, locale)}` : null,
    entry.kitchenTemp != null ? t('kitchen', { temp: displayTemp(entry.kitchenTemp, units, locale) }) : null, // round 61 (20): « 22 °C »
  ].filter(Boolean).join(' · ');
}

export function JournalCard({ entry, units, current, onOpen, all }: {
  entry: JournalEntry; units: UnitSystem; current: boolean; onOpen: (entry: JournalEntry) => void;
  /** The list's bakes, to tell apart two the app named alike (round 63, item 7). */
  all?: readonly JournalEntry[];
}) {
  const t = useTranslations('journal');
  const locale = useLocale();
  const extras = [
    current ? t('currentBake') : null,
    entry.rating ? t('rated', { rating: entry.rating }) : null,
    entry.note ? t('hasNote') : null,
    entry.photoIds.length ? t('photoCount', { count: entry.photoIds.length }) : null,
    entry.accountEventId ? t('savedToAccount') : null,
  ].filter(Boolean);
  const listed = journalListTitle(entry, all ?? [], locale);
  const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
  const when = entry.eatTime != null ? (() => { const d = new Date(entry.eatTime); const fr = locale === 'fr';
    return { day: cap(d.toLocaleDateString(fr ? 'fr-FR' : enDateTag(), { weekday: 'short', day: 'numeric', month: 'short' }).replace(/,/g, '')), clock: formatClock(d, locale) }; })() : null;
  return (
    <button type="button" data-journal-entry={entry.id} onClick={() => onOpen(entry)} style={{
      display: 'block', width: '100%', textAlign: 'left', minHeight: 44, padding: '8px 14px', marginTop: 8,
      border: '1px solid var(--border)', borderRadius: 12, background: 'white', color: 'var(--char)',
      font: 'inherit', cursor: 'pointer', boxSizing: 'border-box',
    }}>
      {/* Round 68 (07): the oven's day and time first, the time aligned on its own ("Sun 20 Dec   9:00am"), then what it is
          (the baker's own name as typed, else "1 sourdough loaf"), then the weight and the kitchen. Order unchanged. */}
      {when && <span data-journal-when style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontWeight: 700 }}><span>{when.day}</span><span style={{ fontVariantNumeric: 'tabular-nums' }}>{when.clock}</span></span>}
      <span data-journal-title style={{ display: 'block', fontWeight: when ? 500 : 600 }}>{entry.bakeName.trim() || (entry.bakeType && entry.styleKey ? cap(bakeWhat(entry.bakeType, entry.styleKey, entry.numItems, locale === 'fr')) : listed.title)}</span>
      <span style={{ display: 'block', fontSize: 13, color: 'var(--ash)' }}>
        {[entry.numItems && entry.itemWeight ? (entry.numItems === 1 ? displayWeight(entry.itemWeight, units, locale) : `${entry.numItems} × ${displayWeight(entry.itemWeight, units, locale)}`) : null, entry.kitchenTemp != null ? t('kitchen', { temp: displayTemp(entry.kitchenTemp, units, locale) }) : null].filter(Boolean).join(' · ')}
      </span>
      {extras.length > 0 && <span style={{ display: 'block', fontSize: 12, color: 'var(--smoke)', marginTop: 2 }}>{extras.join(' · ')}</span>}
    </button>
  );
}

/** "Removed · Undo" where a removed bake's row was, until the next navigation (round 18, H3). */
export function RemovedUndo({ entry, onUndo }: { entry: JournalEntry; onUndo: () => void }) {
  const t = useTranslations('journal');
  const locale = useLocale();
  return (
    <div role="status" data-journal-removed={entry.id} style={{ display: 'flex', alignItems: 'center', gap: 6, minHeight: 48, padding: '0 4px 0 14px', border: '1px dashed var(--border)', borderRadius: 12, color: 'var(--smoke)', fontSize: 15 }}>
      <span>{t('removed', { name: journalTitle(entry, locale) })} ·</span>
      <button type="button" data-journal-undo onClick={onUndo} aria-label={t('undoLabel', { name: journalTitle(entry, locale) })}
        style={{ minHeight: 44, minWidth: 44, padding: '0 10px', border: 'none', background: 'transparent', color: 'var(--char)', font: 'inherit', fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer' }}>{t('undo')}</button>
    </div>
  );
}

type Status = 'noteSaved' | 'photoFailed' | 'storageFailed' | 'saveToAccountFailed' | null;

/** Render with key={entry.id}: the sheet keeps its own copy of the entry while open. */
export function JournalEntrySheet({ entry: initial, units, signedIn, onClose, onChange, onResume, onResumeToppings, onRebake, onSaveToAccount, removeAt }: {
  entry: JournalEntry | null;
  units: UnitSystem;
  signedIn: boolean;
  onClose: () => void;
  /** Called with the stored entry after each change, or null after delete. */
  onChange: (id: string, entry: JournalEntry | null) => void;
  onResume: (entry: JournalEntry) => void;
  onResumeToppings?: (entry: JournalEntry) => void;
  onRebake: (entry: JournalEntry) => void;
  /** Present only for signed-in bakers; resolves to the new bake_events id. */
  onSaveToAccount?: (entry: JournalEntry, photos: Blob[]) => Promise<string | null>;
  /** Where the app will be right after a removal (removeJournalBake's `at`). */
  removeAt?: Record<string, string>;
}) {
  const t = useTranslations('journal');
  const locale = useLocale();
  const [entry, setEntry] = useState<JournalEntry | null>(initial);
  const [note, setNote] = useState(initial?.note ?? '');
  const [photos, setPhotos] = useState<Array<{ id: string; url: string; blob: Blob }>>([]);
  const [adding, setAdding] = useState(false);
  const [rateNow, setRateNow] = useState(false);
  const [asking, setAsking] = useState(false);
  // The moment the sheet opened: whether the bake is still to come (round 20, item 7).
  const [openedAt] = useState(() => Date.now());
  const [savingAccount, setSavingAccount] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  const urlsRef = useRef<string[]>([]);

  const photoKey = entry?.photoIds.join('|') ?? '';
  useEffect(() => {
    let cancelled = false;
    const ids = photoKey ? photoKey.split('|') : [];
    readJournalPhotos(ids).then(rows => {
      if (cancelled) return;
      let next: Array<{ id: string; url: string; blob: Blob }> = [];
      try { next = rows.map(row => ({ id: row.id, blob: row.blob, url: URL.createObjectURL(row.blob) })); } catch {}
      urlsRef.current.forEach(url => { try { URL.revokeObjectURL(url); } catch {} });
      urlsRef.current = next.map(photo => photo.url);
      setPhotos(next);
    });
    return () => { cancelled = true; };
  }, [photoKey]);
  useEffect(() => () => { urlsRef.current.forEach(url => { try { URL.revokeObjectURL(url); } catch {} }); }, []);

  useEffect(() => {
    if (!entry) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [entry, onClose]);

  if (!entry || typeof document === 'undefined') return null;
  const current = entry;

  function commit(patch: Parameters<typeof updateJournalEntry>[1], success?: Status): boolean {
    const next = updateJournalEntry(current.id, patch);
    if (!next) { setStatus('storageFailed'); return false; }
    setEntry(next); onChange(next.id, next); setStatus(success ?? null);
    return true;
  }

  async function addPhotos(files: File[]) {
    setAdding(true); setStatus(null);
    let ids = [...current.photoIds];
    for (const file of files.slice(0, Math.max(0, JOURNAL_PHOTO_LIMIT - ids.length))) {
      const id = await addJournalPhoto(current.id, file);
      if (!id) { setStatus('photoFailed'); continue; }
      ids = [...ids, id];
      if (!commit({ photoIds: ids })) { void deleteJournalPhotos([id]); ids = ids.filter(value => value !== id); break; }
    }
    setAdding(false);
  }

  function removePhoto(id: string) {
    if (commit({ photoIds: current.photoIds.filter(value => value !== id) })) void deleteJournalPhotos([id]);
  }

  // Immediate, with Undo where the row was (round 18, H3): no question first; photos go once Undo is gone.
  function remove() {
    if (!removeJournalBake(current.id, removeAt)) { setStatus('storageFailed'); return; }
    onChange(current.id, null);
    onClose();
  }

  async function saveToAccount() {
    if (!onSaveToAccount || savingAccount) return;
    setSavingAccount(true); setStatus(null);
    const id = await onSaveToAccount({ ...current, note }, photos.map(photo => photo.blob)).catch(() => null);
    setSavingAccount(false);
    if (!id) { setStatus('saveToAccountFailed'); return; }
    commit({ accountEventId: id });
  }

  // Sentence-case labels, as everywhere else (16 Nov 2026 design review).
  const sectionLabel: React.CSSProperties = { fontSize: 15, fontWeight: 600, color: 'var(--char)', margin: '0 0 10px' };
  const secondary: React.CSSProperties = { width: '100%', minHeight: 44, padding: '10px 14px', borderRadius: 12, border: '1px solid var(--border)', background: 'var(--cream)', color: 'var(--char)', font: 'inherit', cursor: 'pointer' };
  const divider = { height: 1, background: 'var(--border)', margin: '16px 20px 0' };
  const inProgress = journalBakeInProgress(current);
  const beforeOven = inProgress && (current.eatTime == null || current.eatTime > Date.now());
  // Before the bake there is nothing to rate: the entry shows the plan instead.
  const beforeBake = !rateNow && current.eatTime != null && current.eatTime > Date.now() && current.rating == null && !current.note && current.photoIds.length === 0;
  // The first thing to do: a poolish or biga starts before the dough (17 Nov retention review).
  const prefLead = current.session?.prefermentType && current.session.prefermentType !== 'none' && current.session.prefermentType !== 'levain' && typeof current.session.prefOffsetH === 'number' ? current.session.prefOffsetH * 3600000 : 0;
  // Round 65 (Dana: "Start Fri 7:15pm" for a loaf whose first step is Wednesday's feed): a levain's starter steps count.
  // Round 68 (01): the start is the earliest thing to do, the starter's take-out included (the plan shows it,
  // withStarterTakeOut), named by its verb: "Fri 9:15pm  Take the starter out" / « ven. 21h15  Sortir le levain ».
  const fr = locale === 'fr';
  const ses = current.session as unknown as { startTime?: number; starterEvents?: { kind: string; time: number; isPast?: boolean; historicalStorage?: boolean }[]; starterLocation?: string; starterFeedRecords?: unknown[]; kitchenTemp?: number; prefermentType?: string; yeastType?: string };
  const starterSteps = withStarterTakeOut((ses?.starterEvents ?? []).filter(e => e && !e.isPast && !e.historicalStorage && Number.isFinite(+new Date(e.time as unknown as number)))
    .map(e => ({ ...e, time: new Date(e.time as unknown as number) })), ses?.yeastType === 'sourdough' && ses?.starterLocation === 'fridge' && !(ses?.starterFeedRecords?.length), getStarterFridgeWarmupH(typeof ses?.kitchenTemp === 'number' ? ses.kitchenTemp : 22), openedAt, fr)
    .filter(e => e.kind !== 'last_fed' && e.kind !== 'known_peak');
  const firstAction = typeof ses?.startTime === 'number' ? [
    { at: ses.startTime - prefLead, what: prefLead ? (ses.prefermentType === 'biga' ? (fr ? 'Préparer la biga' : 'Make Biga') : (fr ? 'Préparer le poolish' : 'Make Poolish')) : (fr ? 'Pétrir la pâte' : 'Start Dough') },
    ...starterSteps.map(e => ({ at: +e.time, what: e.kind === 'fridge_out' ? (fr ? 'Sortir le levain' : 'Take the starter out') : e.kind === 'fridge_in' ? (fr ? 'Mettre le levain au frais' : 'Refrigerate starter') : starterFeedRoleLabel(e.kind, fr) ?? (fr ? 'Rafraîchir le levain' : 'Feed the starter') })),
  ].sort((x, y) => x.at - y.at)[0] : null;
  const startAt = firstAction ? firstAction.at : null;
  // Once work has begun, the original start is said as such and the next unfinished step leads.
  const begun = startAt != null && startAt <= openedAt;
  const due = begun ? journalDueStep(current.id, locale, current.eatTime, openedAt) : null;
  const shortWhen = (at: number) => { const d = roundToQuarter(new Date(at)); const day = d.toLocaleDateString(fr ? 'fr-FR' : enDateTag(), { weekday: 'short' }); return `${day.charAt(0).toUpperCase()}${day.slice(1)} ${formatClock(d, locale)}`; };
  const timeRow = (at: number, what: string, attr: string, strong = true) => <p {...{ [attr]: '' }} aria-label={`${formatBakeDateTime(roundToQuarter(new Date(at)), locale)} · ${what}`} style={{ display: 'grid', gridTemplateColumns: '7.5em minmax(0,1fr)', columnGap: 8, margin: '0 0 4px', fontSize: 15 }}><span aria-hidden="true" style={{ fontWeight: strong ? 700 : 400, fontVariantNumeric: 'tabular-nums' }}>{shortWhen(at)}</span><span aria-hidden="true">{what}</span></p>;
  // Round 110 (3.2): the date Bake again opens on (it read last week's date + 7 days: today, or a day already past).
  const nextWeek = current.eatTime != null ? nextRebakeAt(current.eatTime, openedAt, rebakeLeadMs(ses)) : null;
  const nextWeekLabel = nextWeek ? nextWeek.toLocaleDateString(locale === 'fr' ? 'fr-FR' : enDateTag(), { weekday: 'short', day: 'numeric', month: 'short' }) : '';
  const noteChanged = note !== current.note;
  // A bake still to come offers neither the rating nor Bake again (round 20, item 7): both belong after the bake.
  const future = current.eatTime != null && current.eatTime > openedAt;

  return createPortal(
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 299 }} />
      <div role="dialog" aria-modal="true" aria-label={t('sheetLabel')} style={{
        position: 'fixed', bottom: 0, left: 0, right: 0, maxHeight: '92dvh', display: 'flex', flexDirection: 'column',
        background: 'var(--warm)', color: 'var(--char)', borderRadius: '20px 20px 0 0', zIndex: 300,
        maxWidth: 680, margin: '0 auto', fontFamily: 'var(--font-ui)', fontSize: 15, lineHeight: 1.5,
      }}>
        {/* The same header as the other sheets: a 17 px title and the cream ✕ (SHEET_TITLE / SHEET_CLOSE). */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '8px 16px 8px 20px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
          {/* One bake's sheet is titled with that bake, not "My bakes" (20 Nov 2026 retention round 5, Maya). */}
          <strong style={SHEET_TITLE}>{journalTitle(current, locale)}</strong>
          <button type="button" onClick={onClose} aria-label={t('close')} style={SHEET_CLOSE}><span aria-hidden="true">✕</span></button>
        </div>

        <div style={{ overflowY: 'auto', flex: 1 }}>
          <div style={{ padding: '16px 20px 0' }}>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--ash)' }}>{journalFacts(current, locale, units, t)}</p>
            {current.eatTime != null && !beforeBake && <p style={{ margin: 0, fontSize: 13, color: 'var(--ash)' }}>{t('bakeAt', { date: formatBakeDateTime(new Date(current.eatTime), locale) })}</p>}
            <p style={{ margin: '8px 0 0', fontSize: 12, color: 'var(--smoke)' }}>{current.accountEventId ? t('savedToAccount') : t('deviceOnly')}</p>
          </div>

          {beforeBake ? <>
          <div style={divider} />
          <div data-journal-plan style={{ padding: '16px 20px 0' }}>
            {firstAction && !begun && timeRow(firstAction.at, firstAction.what, 'data-journal-start')}
            {firstAction && begun && <p data-journal-began style={{ margin: '0 0 4px', fontSize: 13, color: 'var(--ash)' }}>{fr ? `Commencé ${shortWhen(firstAction.at)} · ${firstAction.what}` : `Started ${shortWhen(firstAction.at)} · ${firstAction.what}`}</p>}
            {due && timeRow(due.at, due.title, 'data-journal-next')}
            {current.eatTime != null && <div style={{ marginBottom: 8 }}>{timeRow(current.eatTime, fr ? 'Enfourner' : 'Bake', 'data-journal-bake', false)}</div>}
            <p style={{ margin: 0, fontSize: 13, color: 'var(--ash)' }}>{t('beforeBakeNote')}</p>
            {!future && <button type="button" data-rate-now onClick={() => setRateNow(true)} style={{ minHeight: 44, padding: 0, border: 'none', background: 'transparent', color: 'var(--terra)', font: 'inherit', fontSize: 14, textDecoration: 'underline', cursor: 'pointer' }}>{t('rateNow')}</button>}
          </div>
          </> : <>
          <div style={divider} />
          <fieldset style={{ border: 'none', margin: 0, padding: '16px 20px 0' }}>
            <legend style={{ ...sectionLabel, padding: 0, float: 'left', width: '100%' }}>{t('ratingQuestion')}</legend>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', clear: 'both' }}>
              {([1, 2, 3, 4, 5] as const).map(value => {
                const on = current.rating === value;
                return (
                  <button key={value} type="button" aria-pressed={on} aria-label={t('ratingOption', { rating: value })}
                    onClick={() => commit({ rating: value })}
                    style={{ minWidth: 44, minHeight: 44, borderRadius: 20, border: `1px solid ${on ? 'var(--terra)' : 'var(--border)'}`, background: on ? 'var(--terra)' : 'white', color: on ? 'white' : 'var(--char)', font: 'inherit', fontWeight: 600, cursor: 'pointer', fontVariantNumeric: 'tabular-nums' }}>
                    {value}
                  </button>
                );
              })}
              {current.rating != null && <button type="button" onClick={() => commit({ rating: null })} style={{ minHeight: 44, padding: '0 8px', border: 'none', background: 'transparent', color: 'var(--ash)', font: 'inherit', fontSize: 13, textDecoration: 'underline', cursor: 'pointer' }}>{t('clearRating')}</button>}
            </div>
          </fieldset>

          <div style={divider} />
          <div style={{ padding: '16px 20px 0' }}>
            <label htmlFor={`journal-note-${current.id}`} style={{ ...sectionLabel, display: 'block' }}>{t('noteLabel')}</label>
            <textarea id={`journal-note-${current.id}`} value={note} maxLength={JOURNAL_NOTE_LIMIT} rows={3}
              onChange={e => { setNote(e.target.value); if (status === 'noteSaved') setStatus(null); }}
              placeholder={t('notePlaceholder')}
              style={{ width: '100%', boxSizing: 'border-box', padding: 12, borderRadius: 8, border: '1px solid var(--border)', background: 'var(--paper)', color: 'var(--char)', font: 'inherit', fontSize: 16, resize: 'vertical' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
              <button type="button" disabled={!noteChanged} onClick={() => { if (commit({ note }, 'noteSaved')) try { window.dispatchEvent(new CustomEvent('bh-journal-note', { detail: { id: current.id, note } })); } catch {} }}
                style={{ ...secondary, width: 'auto', ...(noteChanged ? { background: 'var(--warm)', borderColor: 'var(--terra)', color: 'var(--terra)', fontWeight: 600 } : { opacity: 0.5, cursor: 'default' }) }}>{t('saveNote')}</button>
              {status === 'noteSaved' && <span role="status" style={{ fontSize: 13, color: 'var(--sage)' }}>{t('noteSaved')}</span>}
            </div>
          </div>

          {/* Round 60 (d, FB gap 1 "why did it fail?"): the question box on the bake itself, with its own details
              (what was made, the plan, the rating and the note), where a result is judged. */}
          <div style={divider} />
          <div data-journal-ask style={{ padding: '4px 20px 0' }}>
            {asking
              ? <AskMaestro stepId="after-bake" stepTitle={locale === 'fr' ? 'Après la cuisson' : 'After the bake'} label={locale === 'fr' ? 'Une question sur cette fournée ?' : 'A question about this bake?'}
                  styleKey={current.styleKey ?? ''} kitchenTemp={current.kitchenTemp ?? 20} prefermentType={current.session?.prefermentType} locale={locale}
                  ovenType={current.session?.ovenType ?? undefined} recipeContext={journalMaestroContext(current, locale, units)} units={units} autoFocus />
              : <button type="button" data-journal-ask-open onClick={() => setAsking(true)} style={{ minHeight: 44, padding: '10px 0', border: 'none', background: 'transparent', color: 'var(--terra)', font: 'inherit', fontSize: 15, textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer' }}>{locale === 'fr' ? 'Poser une question sur cette fournée' : 'Ask about this bake'}</button>}
          </div>

          <div style={divider} />
          <div style={{ padding: '16px 20px 0' }}>
            <div style={sectionLabel}>{t('photosLabel')}</div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              {photos.map(photo => (
                <div key={photo.id} style={{ position: 'relative', width: 88, height: 88 }}>
                  <img src={photo.url} alt="" style={{ width: 88, height: 88, objectFit: 'cover', borderRadius: 12, display: 'block' }} />
                  <button type="button" onClick={() => removePhoto(photo.id)} aria-label={t('removePhoto')}
                    style={{ position: 'absolute', top: -10, right: -10, width: 44, height: 44, padding: 0, border: 'none', background: 'transparent', cursor: 'pointer' }}>
                    <span aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 26, height: 26, borderRadius: '50%', background: 'var(--char)', color: 'white', fontSize: 14, lineHeight: 1 }}>×</span>
                  </button>
                </div>
              ))}
              {current.photoIds.length < JOURNAL_PHOTO_LIMIT && (
                <label style={{ position: 'relative', width: 88, height: 88, borderRadius: 12, border: '1.5px dashed var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontSize: 12, color: 'var(--ash)', cursor: 'pointer', padding: 6, boxSizing: 'border-box' }}>
                  {adding ? t('addingPhoto') : t('addPhoto')}
                  <input type="file" accept="image/*" multiple disabled={adding} style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }}
                    onChange={e => { const files = Array.from(e.target.files ?? []); e.target.value = ''; if (files.length) void addPhotos(files); }} />
                </label>
              )}
            </div>
            <p style={{ margin: '8px 0 0', fontSize: 12, color: 'var(--smoke)' }}>{t('photoLimit', { count: current.photoIds.length })}</p>
          </div>
          </>}

          {(status === 'photoFailed' || status === 'storageFailed' || status === 'saveToAccountFailed') && (
            <p role="status" style={{ margin: '12px 20px 0', fontSize: 13, color: 'var(--ash)' }}>{t(status)}</p>
          )}
          {/* Round 65 (review 30): Delete sits with the sheet's options at the end of its content, away from Bake again. */}
          <div style={{ ...divider, margin: '16px 20px 0' }} />
          <div style={{ padding: '4px 20px 0' }}>
            <button type="button" data-journal-delete onClick={remove} style={{ minHeight: 44, border: 'none', background: 'transparent', color: 'var(--ash)', font: 'inherit', fontSize: 13, textDecoration: 'underline', cursor: 'pointer', padding: 0 }}>{t('delete')}</button>
          </div>
          <div style={{ height: 16 }} />
        </div>

        <div style={{ borderTop: '1px solid var(--border)', padding: '12px 20px', paddingBottom: 'calc(12px + env(safe-area-inset-bottom, 0px))', display: 'grid', gap: 8, flexShrink: 0 }}>
          <>
            {/* Right after the bake, opening it again is not the next thing to do: Bake again leads (18 Nov 2026
                retention round 4). Delete is always there: it has an Undo (round 18). */}
            {inProgress && <button type="button" onClick={() => { onResume(current); onClose(); }} style={beforeOven ? { ...secondary, background: 'var(--terra)', color: 'white', borderColor: 'var(--terra)', fontWeight: 600 } : secondary}>{t('resume')}</button>}
            {inProgress && beforeOven && current.bakeType === 'pizza' && onResumeToppings && <button type="button" data-resume-toppings onClick={() => { onResumeToppings(current); onClose(); }} style={secondary}>{locale === 'fr' ? 'Reprendre les garnitures' : 'Resume toppings'}</button>}
            {/* Round 110 (3.2): while the bake is still to rate, Bake again is a quiet button (the sheet was opened to rate). */}
            {!future && <button type="button" data-journal-rebake onClick={() => { onRebake(current); onClose(); }} style={{ ...(beforeOven || current.rating == null ? secondary : { ...secondary, background: 'var(--terra)', color: 'white', borderColor: 'var(--terra)', fontWeight: 600 }), whiteSpace: 'nowrap' }} aria-label={t('rebake', { date: nextWeekLabel }).replace(/ \(\)$/, '')}>{/* Batch D (E3): one line at 320 px; the full phrase stays the accessible name (« Refaire la semaine suivante (sam. 2 janv.) → » wrapped). */}{nextWeekLabel ? (locale === 'fr' ? `Refaire ${nextWeekLabel}` : `Bake again ${nextWeekLabel}`) : t('rebake', { date: '' }).replace(/ \(\)$/, '')} →</button>}
            {signedIn && onSaveToAccount && !current.accountEventId && <>
              <button type="button" disabled={savingAccount} aria-busy={savingAccount} onClick={() => void saveToAccount()} style={secondary}>{savingAccount ? t('savingToAccount') : t('saveToAccount')}</button>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--smoke)' }}>{t('saveToAccountNote')}</p>
            </>}
          </>
        </div>
      </div>
    </>,
    document.body,
  );
}
