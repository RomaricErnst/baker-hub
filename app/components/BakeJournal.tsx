'use client';
// Bake journal kept on this device: list rows for the "My bakes" menu page and
// the entry sheet (rating, note, photos, resume, bake again, delete).
// Same sheet shape as SessionViewer, without the account calls.
import { nextRebakeAt, rebakeLeadMs } from '../utils/rebakeDate';
import { Fragment, useEffect, useRef, useState } from 'react';
import { enDateTag } from '../utils/units';
import { createPortal } from 'react-dom';
import dynamic from 'next/dynamic';
import { journalMaestroContext } from '@/app/utils/maestroContext';
// Round 60 (d): the guide's question box, loaded only when a baker opens it on a finished bake.
const AskMaestro = dynamic(() => import('./BakeGuide').then(m => m.AskMaestro), { ssr: false });
import { NEXT_CTA } from '@/app/lib/navButtons';
const JournalShare = dynamic(() => import('./JournalShare'), { ssr: false });
import { useLocale, useTranslations } from 'next-intl';
import { ALL_STYLES } from '@/app/data';
import { bakeTitleName } from '@/app/utils/bakeTitle';
import { displaySaltWeight, displayTemp, displayWeight, formatBakeDateTime, dayMonth, formatClock, roundToQuarter, type UnitSystem } from '@/app/utils/units';
import { withStarterTakeOut } from '@/app/utils/sharedStarter';
import { getStarterFridgeWarmupH } from '@/app/utils/starterPeak';
import { starterFeedRoleLabel } from '@/app/utils/starterBuild';
import { formatYeastDose } from '@/app/utils/prefermentDose';
import { bakeWhat, bakeCount } from '@/app/utils/bakeHeadline';
import { formatSpell } from '@/app/utils/duration';
import { dayClock } from '@/app/utils/startNotice';
import Chevron, { MoreDots } from './Chevron';
import {
  JOURNAL_NOTE_LIMIT, JOURNAL_PHOTO_LIMIT, journalBakeInProgress, updateJournalEntry, journalDueStep,
  type JournalEntry,
  ratingClosed,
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

/** One bake in My bakes (round 114). Still to come: the dish, the name, the day and how many, the next step; the row opens
 *  the bake and "···" its options. Baked: the baker's own photo, large, else the dish small (a style photo never passes for
 *  theirs), with the day, the rating and the note; the row opens the rating page. */
type FirstStepSession = { startTime?: number; starterEvents?: { kind: string; time: number; isPast?: boolean; historicalStorage?: boolean }[]; starterLocation?: string; starterFeedRecords?: unknown[]; kitchenTemp?: number; prefermentType?: string; yeastType?: string };
/** The first thing to do for a planned bake, starter and preferment included: the bake's page and its row in My bakes
 *  (round 117: the row said "Starts Sat 12:15pm", the mix, for a loaf whose starter comes out on Friday). */
function firstStepOf(entry: JournalEntry, openedAt: number, fr: boolean): { at: number; what: string } | null {
  const ses = entry.session as unknown as FirstStepSession;
  const prefLead = entry.session?.prefermentType && entry.session.prefermentType !== 'none' && entry.session.prefermentType !== 'levain' && typeof entry.session.prefOffsetH === 'number' ? entry.session.prefOffsetH * 3600000 : 0;
  const starterSteps = withStarterTakeOut((ses?.starterEvents ?? []).filter(e => e && !e.isPast && !e.historicalStorage && Number.isFinite(+new Date(e.time as unknown as number)))
    .map(e => ({ ...e, time: new Date(e.time as unknown as number) })), ses?.yeastType === 'sourdough' && ses?.starterLocation === 'fridge' && !(ses?.starterFeedRecords?.length), getStarterFridgeWarmupH(typeof ses?.kitchenTemp === 'number' ? ses.kitchenTemp : 22), openedAt, fr)
    .filter(e => e.kind !== 'last_fed' && e.kind !== 'known_peak');
  return typeof ses?.startTime === 'number' ? [
    { at: ses.startTime - prefLead, what: prefLead ? (ses.prefermentType === 'biga' ? (fr ? 'Préparer la biga' : 'Make Biga') : (fr ? 'Préparer le poolish' : 'Make Poolish')) : (fr ? 'Pétrir la pâte' : 'Start Dough') },
    ...starterSteps.map(e => ({ at: +e.time, what: e.kind === 'fridge_out' ? (fr ? 'Sortir le levain' : 'Take the starter out') : e.kind === 'fridge_in' ? (fr ? 'Mettre le levain au frais' : 'Refrigerate starter') : starterFeedRoleLabel(e.kind, fr) ?? (fr ? 'Rafraîchir le levain' : 'Feed the starter') })),
  ].sort((x, y) => x.at - y.at)[0] : null;
}
const YEAST_WORDS: Record<string, [string, string]> = { instant: ['Instant dry yeast', 'Levure sèche instantanée'], active_dry: ['Active dry yeast', 'Levure sèche active'], fresh: ['Fresh yeast', 'Levure fraîche'] };
/** Round 117: what went into a finished bake, as its recipe gave it (three bakers wanted last week's amounts back). */
export function bakedAmounts(entry: JournalEntry, units: UnitSystem, locale: string): [string, string][] {
  const r = entry.session?.computedRecipe, fr = locale === 'fr';
  if (!r || !(r.flour > 0)) return [];
  const w = (g: number) => displayWeight(Math.round(g), units, locale);
  const levain = entry.session?.yeastType === 'sourdough', starter = levain ? entry.session?.levainNeed?.mid : undefined;
  const yeast = YEAST_WORDS[entry.session?.yeastType ?? ''], pct = `${r.hydration.toLocaleString(fr ? 'fr-FR' : 'en-GB', { maximumFractionDigits: 1 })}${fr ? '\u00a0' : ''}%`;
  const rows: ([string, string] | null)[] = [
    [fr ? 'Farine' : 'Flour', w(r.flour)], [fr ? 'Eau' : 'Water', `${w(r.water)} · ${pct}`],
    starter ? [fr ? 'dont levain' : 'of which starter', w(starter)] : null,
    r.yeastGrams && yeast && !levain ? [yeast[fr ? 1 : 0], formatYeastDose(r.yeastGrams, locale)] : null,
    r.salt > 0 ? [fr ? 'Sel' : 'Salt', displaySaltWeight(r.salt, units, locale)] : null,
    r.sugar > 0 ? [fr ? 'Sucre' : 'Sugar', w(r.sugar)] : null, r.oil > 0 ? [fr ? 'Huile' : 'Oil', w(r.oil)] : null,
    r.coldH > 0 ? [fr ? 'Au frigo' : 'In the fridge', formatSpell(r.coldH, locale)] : null,
  ];
  return rows.filter((row): row is [string, string] => !!row);
}

export function JournalCard({ entry, units, current, onOpen, onResume, all }: {
  entry: JournalEntry; units: UnitSystem; current: boolean; onOpen: (entry: JournalEntry) => void; onResume?: (entry: JournalEntry) => void;
  /** The list's bakes, to tell apart two the app named alike (round 63, item 7). */
  all?: readonly JournalEntry[];
}) {
  const t = useTranslations('journal');
  const locale = useLocale(), fr = locale === 'fr';
  const [openedAt] = useState(() => Date.now());
  const planned = bakeAhead(entry, openedAt);
  const photo = useOwnPhoto(planned ? null : entry.photoIds[0] ?? null);
  const dish = (ALL_STYLES as Record<string, { image?: string }>)[entry.styleKey ?? '']?.image;
  const name = entry.bakeName.trim() || journalStyleName(entry, locale) || journalTitle(entry, locale);
  const when = entry.eatTime != null ? new Date(entry.eatTime) : null;
  // Two bakes alike on one day are told apart by the oven's time (round 63, item 7).
  const twin = !!when && !!all?.some(other => other.id !== entry.id && other.styleKey === entry.styleKey && other.eatTime != null && new Date(other.eatTime).toDateString() === when.toDateString());
  const day = when ? `${dayMonth(when, locale)}${twin ? ` · ${formatClock(when, locale)}` : ''}` : null;
  const count = bakeCount(entry.bakeType, entry.styleKey, entry.numItems, fr);
  const due = planned ? journalDueStep(entry.id, locale, entry.eatTime, openedAt) : null;
  const start = planned ? firstStepOf(entry, openedAt, fr)?.at ?? null : null;
  const step = !planned ? null : due ? `${due.kind === 'now' ? (fr ? 'Maintenant\u00a0: ' : 'Now: ') : (fr ? 'Ensuite\u00a0: ' : 'Next: ')}${due.title} ${dayClock(roundToQuarter(new Date(due.at)), locale)}`
    : start && start > openedAt ? `${fr ? 'Début' : 'Starts'} ${dayClock(roundToQuarter(new Date(start)), locale)}` : null;
  const facts = [day, planned ? count : entry.rating ? `${entry.rating}/5` : count].filter(Boolean).join(' · ');
  const text = <span className="bh-bake-row-text">
    <span data-journal-title className="bh-bake-row-name">{name}</span>
    <span data-journal-when className="bh-bake-row-facts">{facts}</span>
    {step && <span className="bh-bake-row-step" data-due={due?.kind === 'now' || undefined}>{step}</span>}
    {!planned && entry.note && <span className="bh-bake-row-facts bh-bake-row-note">{entry.note}</span>}
  </span>;
  void units; void current; void t;
  if (!planned) return <button type="button" data-journal-entry={entry.id} className={photo ? 'bh-baked-photo' : 'bh-bake-row-main'} onClick={() => onOpen(entry)}>
    {photo ? <img src={photo} alt="" decoding="async"/> : dish && <img src={dish} alt="" width={72} height={72} loading="lazy" decoding="async"/>}{text}</button>;
  return <div className="bh-bake-row">
    <button type="button" data-journal-open={entry.id} onClick={() => (onResume ?? onOpen)(entry)}>{dish && <img src={dish} alt="" width={72} height={72} loading="lazy" decoding="async"/>}{text}</button>
    <button type="button" className="bh-more" data-journal-entry={entry.id} aria-label={`${fr ? 'Options pour' : 'Options for'} ${name}`} onClick={() => onOpen(entry)}><MoreDots/></button>
  </div>;
}

/** Still to come, or under way. */
export const bakeAhead = (entry: JournalEntry, now: number) => entry.eatTime != null && journalBakeInProgress(entry, now) && !entry.session?.bakedDone
  && !(ratingClosed(entry) && entry.eatTime <= now); // a bake rated is over, however recent

/** The baker's first photo of a bake, from this device. */
function useOwnPhoto(id: string | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let made: string | null = null, gone = false;
    if (id) void readJournalPhotos([id]).then(rows => { if (gone || !rows[0]) return; try { made = URL.createObjectURL(rows[0].blob); setUrl(made); } catch {} });
    return () => { gone = true; setUrl(null); if (made) try { URL.revokeObjectURL(made); } catch {} };
  }, [id]);
  return url;
}

/** "Removed · Undo" where a removed bake's row was, until the next navigation (round 18, H3). */
export function RemovedUndo({ entry, onUndo }: { entry: JournalEntry; onUndo: () => void }) {
  const t = useTranslations('journal');
  const locale = useLocale();
  return (
    <div role="status" data-journal-removed={entry.id} className="bh-removed">
      <span>{t('removed', { name: journalTitle(entry, locale) })}</span>
      <button type="button" data-journal-undo onClick={onUndo} aria-label={t('undoLabel', { name: journalTitle(entry, locale) })} className="bh-act">{t('undo')}</button>
    </div>
  );
}

/** The open bake's own copy of the note follows (the Recipe's result notes). */
function sayNote(id: string, note: string) { try { window.dispatchEvent(new CustomEvent('bh-journal-note', { detail: { id, note } })); } catch {} }

type Status = 'noteSaved' | 'photoFailed' | 'storageFailed' | 'saveToAccountFailed' | null;

/** Render with key={entry.id}: the sheet keeps its own copy of the entry while open. */
export function JournalEntrySheet({ entry: initial, units, signedIn, onClose, onChange, onResume, onResumeToppings, onRebake, onSaveToAccount, removeAt, onBack = onClose }: {
  entry: JournalEntry | null;
  units: UnitSystem;
  signedIn: boolean;
  onClose: () => void;
  /** The page's own way back (My bakes when it was opened there). */
  onBack?: () => void;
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
  const [sharing, setSharing] = useState(false);
  // Whether this bake was already rated when the page opened (then Bake again leads; else Done).
  const [ratedBefore] = useState(() => initial?.rating != null);
  const noteTimer = useRef<ReturnType<typeof setTimeout> | null>(null), notePending = useRef<string | null>(null);
  const [recipeOpen, setRecipeOpen] = useState(false);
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
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onBack(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [entry, onBack]);

  // Round 114: a note is kept as it is typed (no Save button), at the latest when the page closes.
  const entryId = entry?.id;
  useEffect(() => () => {
    if (noteTimer.current) clearTimeout(noteTimer.current);
    if (entryId && notePending.current !== null) { const kept = notePending.current; notePending.current = null; const next = updateJournalEntry(entryId, { note: kept }); if (next) { onChange(entryId, next); sayNote(entryId, kept); } }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entryId]);

  if (!entry || typeof document === 'undefined') return null;
  const current = entry;
  function keepNote() {
    if (noteTimer.current) { clearTimeout(noteTimer.current); noteTimer.current = null; }
    if (notePending.current === null) return;
    const kept = notePending.current; notePending.current = null;
    if (commit({ note: kept }, 'noteSaved')) sayNote(current.id, kept);
  }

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

  const inProgress = journalBakeInProgress(current);
  const beforeOven = inProgress && (current.eatTime == null || current.eatTime > Date.now());
  // Before the bake there is nothing to rate: the entry shows the plan instead.
  const beforeBake = !rateNow && current.eatTime != null && current.eatTime > Date.now() && current.rating == null && !current.note && current.photoIds.length === 0;
  // The first thing to do: a poolish or biga starts before the dough (17 Nov retention review).
  // Round 65 (Dana: "Start Fri 7:15pm" for a loaf whose first step is Wednesday's feed): a levain's starter steps count.
  // Round 68 (01): the start is the earliest thing to do, the starter's take-out included (the plan shows it,
  // withStarterTakeOut), named by its verb: "Fri 9:15pm  Take the starter out" / « ven. 21h15  Sortir le levain ».
  const fr = locale === 'fr';
  const ses = current.session as unknown as FirstStepSession;
  const firstAction = firstStepOf(current, openedAt, fr);
  const startAt = firstAction ? firstAction.at : null;
  // Once work has begun, the original start is said as such and the next unfinished step leads.
  const begun = startAt != null && startAt <= openedAt;
  const due = begun ? journalDueStep(current.id, locale, current.eatTime, openedAt) : null;
  const shortWhen = (at: number) => { const d = roundToQuarter(new Date(at)); const day = d.toLocaleDateString(fr ? 'fr-FR' : enDateTag(), { weekday: 'short' }); return `${day.charAt(0).toUpperCase()}${day.slice(1)} ${formatClock(d, locale)}`; };
  const timeRow = (at: number, what: string, attr: string, strong = true) => <p {...{ [attr]: '' }} aria-label={`${formatBakeDateTime(roundToQuarter(new Date(at)), locale)} · ${what}`} style={{ display: 'grid', gridTemplateColumns: '7.5em minmax(0,1fr)', columnGap: 8, margin: '0 0 4px', fontSize: 15 }}><span aria-hidden="true" style={{ fontWeight: strong ? 700 : 400, fontVariantNumeric: 'tabular-nums' }}>{shortWhen(at)}</span><span aria-hidden="true">{what}</span></p>;
  // Round 110 (3.2): the date Bake again opens on (it read last week's date + 7 days: today, or a day already past).
  const nextWeek = current.eatTime != null ? nextRebakeAt(current.eatTime, openedAt, rebakeLeadMs(ses)) : null;
  const nextWeekLabel = nextWeek ? nextWeek.toLocaleDateString(locale === 'fr' ? 'fr-FR' : enDateTag(), { weekday: 'short', day: 'numeric', month: 'short' }) : '';
  // A bake still to come offers neither the rating nor Bake again (round 20, item 7): both belong after the bake.
  const future = current.eatTime != null && current.eatTime > openedAt;

  const dish = (ALL_STYLES as Record<string, { image?: string }>)[current.styleKey ?? '']?.image;
  const lead = photos[0]?.url ?? dish;
  const name = journalTitle(current, locale);
  const day = current.eatTime != null ? dayMonth(new Date(current.eatTime), locale) : null;
  const askTitle = !beforeBake && !ratedBefore;
  // Round 137 (owner: a finished bake could only be deleted to stop being asked): leaving unrated ends the question.
  const skips = !beforeBake && !future && !ratingClosed(current);
  const again = nextWeekLabel ? (fr ? `Refaire ${nextWeekLabel}` : `Bake again ${nextWeekLabel}`) : t('rebake', { date: '' }).replace(/ \(\)$/, '');
  const amounts = beforeBake ? [] : bakedAmounts(current, units, locale);
  const act = { className: 'bh-act', type: 'button' as const };
  // One brown button: before the bake, the bake itself; a bake just rated, Done; one rated before, Bake again.
  const openBake = inProgress && beforeOven, againLeads = !openBake && !future && ratedBefore;
  const rebake = () => { onRebake(current); onClose(); };

  return createPortal(
    <>
      <div role="dialog" aria-modal="true" aria-label={t('sheetLabel')} className="bh-page-sheet" data-rating-page>
        <div className="bh-page-sheet-body">
          {lead && <div className="bh-photo bh-recipe-photo" data-rating-photo={photos[0] ? 'own' : 'dish'}><img src={lead} alt="" decoding="async"/></div>}
          {/* One bake's page is titled with that bake, or with the question it asks. */}
          <h2 id="bh-rating-title" className="bh-page-title" style={{ margin: lead ? '0' : '16px 0 0' }}>{askTitle ? t('ratingQuestion') : name}</h2>
          <p data-rating-facts style={{ margin: '2px 0 0', fontSize: 16, color: 'var(--ash)' }}>{[askTitle ? name : null, day].filter(Boolean).join(' · ')}</p>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--smoke)' }}>{journalFacts(current, locale, units, t)}</p>

          {beforeBake ? <div data-journal-plan style={{ paddingTop: 16 }}>
            {firstAction && !begun && timeRow(firstAction.at, firstAction.what, 'data-journal-start')}
            {firstAction && begun && <p data-journal-began style={{ margin: '0 0 4px', fontSize: 14, color: 'var(--ash)' }}>{fr ? `Commencé ${shortWhen(firstAction.at)} · ${firstAction.what}` : `Started ${shortWhen(firstAction.at)} · ${firstAction.what}`}</p>}
            {due && timeRow(due.at, due.title, 'data-journal-next')}
            {current.eatTime != null && <div style={{ marginBottom: 8 }}>{timeRow(current.eatTime, fr ? 'Enfourner' : 'Bake', 'data-journal-bake', false)}</div>}
            {!future && <button {...act} data-rate-now onClick={() => setRateNow(true)}>{t('rateNow')}</button>}
          </div> : <>
          {/* The question is said once: it is the title until the bake is rated, then the group's own name. */}
          <fieldset className="bh-rating" aria-labelledby={askTitle ? 'bh-rating-title' : undefined}>
            {!askTitle && <legend className="bh-visually-hidden">{t('ratingQuestion')}</legend>}
            <div className="bh-rating-row">
              {([1, 2, 3, 4, 5] as const).map(value => <button key={value} type="button" aria-pressed={current.rating === value} aria-label={t('ratingOption', { rating: value })} onClick={() => commit({ rating: value })}>{value}</button>)}
            </div>
            <div className="bh-rating-ends" aria-hidden="true"><span>{fr ? 'Décevant' : 'Disappointing'}</span><span>{fr ? 'Excellent' : 'Excellent'}</span></div>
          </fieldset>

          <textarea id={`journal-note-${current.id}`} aria-label={t('noteLabel')} value={note} maxLength={JOURNAL_NOTE_LIMIT} rows={3} placeholder={t('noteLabel')} className="bh-note"
            onChange={e => { const text = e.target.value; setNote(text); setStatus(null); notePending.current = text; if (noteTimer.current) clearTimeout(noteTimer.current); noteTimer.current = setTimeout(keepNote, 700); }} onBlur={keepNote} />
          {status === 'noteSaved' && <p role="status" data-note-kept style={{ margin: '4px 0 0', fontSize: 15, color: 'var(--sage-text)' }}>{t('noteSaved')}</p>}

          {photos.length > 0 && <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 14 }}>
            {photos.map(photo => (
              <div key={photo.id} style={{ position: 'relative', width: 88, height: 88 }}>
                <img src={photo.url} alt="" style={{ width: 88, height: 88, objectFit: 'cover', borderRadius: 12, display: 'block' }} />
                <button type="button" onClick={() => removePhoto(photo.id)} aria-label={t('removePhoto')}
                  style={{ position: 'absolute', top: -10, right: -10, width: 44, height: 44, padding: 0, border: 'none', background: 'transparent', cursor: 'pointer' }}>
                  <span aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 26, height: 26, borderRadius: '50%', background: 'var(--char)', color: 'white', fontSize: 14, lineHeight: 1 }}>×</span>
                </button>
              </div>
            ))}
          </div>}
          </>}

          {(status === 'photoFailed' || status === 'storageFailed' || status === 'saveToAccountFailed') && (
            <p role="status" style={{ margin: '12px 0 0', fontSize: 15, color: 'var(--ash)' }}>{t(status)}</p>
          )}
          <div className="bh-page-actions">
            {!beforeBake && <div>
              {current.photoIds.length < JOURNAL_PHOTO_LIMIT ? <label className="bh-act" style={{ position: 'relative' }}>{adding ? t('addingPhoto') : t('addPhoto')}
                <input type="file" accept="image/*" multiple disabled={adding} style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }}
                  onChange={e => { const files = Array.from(e.target.files ?? []); e.target.value = ''; if (files.length) void addPhotos(files); }} /></label>
                : <span style={{ fontSize: 14, color: 'var(--smoke)' }}>{t('photoLimit', { count: current.photoIds.length })}</span>}
              <button {...act} data-journal-share onClick={() => setSharing(true)}>{fr ? 'Partager' : 'Share'}</button>
            </div>}
            {inProgress && !openBake && <button {...act} onClick={() => { onResume(current); onClose(); }}>{t('resume')}</button>}
            {inProgress && beforeOven && current.bakeType === 'pizza' && onResumeToppings && <button {...act} data-resume-toppings onClick={() => { onResumeToppings(current); onClose(); }}>{fr ? 'Reprendre les garnitures' : 'Resume toppings'}</button>}
            {!future && !againLeads && <button {...act} data-journal-rebake onClick={rebake} aria-label={t('rebake', { date: nextWeekLabel }).replace(/ \(\)$/, '')}>{again}</button>}
            {!beforeBake && amounts.length > 0 && <div style={{ display: 'block' }}>
              <button {...act} data-journal-recipe aria-expanded={recipeOpen} onClick={() => setRecipeOpen(open => !open)}>{fr ? 'Recette' : 'Recipe'}<Chevron up={recipeOpen}/></button>
              {recipeOpen && <dl data-journal-amounts style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto', gap: '6px 16px', margin: '0 0 12px', fontSize: 15, color: 'var(--char)' }}>
                {amounts.map(([name, amount]) => <Fragment key={name}><dt>{name}</dt><dd style={{ margin: 0, fontWeight: 600, textAlign: 'right' }}>{amount}</dd></Fragment>)}</dl>}
            </div>}
            {/* Round 60 (d, FB gap 1 "why did it fail?"): the question box on the bake itself, with its own details. */}
            {!beforeBake && <div data-journal-ask style={{ display: 'block' }}>
              {asking
                ? <AskMaestro stepId="after-bake" stepTitle={fr ? 'Après la cuisson' : 'After the bake'} label={fr ? 'Une question sur cette fournée ?' : 'A question about this bake?'}
                    styleKey={current.styleKey ?? ''} kitchenTemp={current.kitchenTemp ?? 20} prefermentType={current.session?.prefermentType} locale={locale}
                    ovenType={current.session?.ovenType ?? undefined} recipeContext={journalMaestroContext(current, locale, units)} units={units} autoFocus />
                : <button {...act} data-journal-ask-open onClick={() => setAsking(true)}>{fr ? 'Poser une question sur cette fournée' : 'Ask about this bake'}</button>}
            </div>}
            {!beforeBake && current.rating != null && <button {...act} onClick={() => commit({ rating: null })}>{t('clearRating')}</button>}
            {signedIn && onSaveToAccount && !current.accountEventId && <>
              <button {...act} disabled={savingAccount} aria-busy={savingAccount} onClick={() => void saveToAccount()}>{savingAccount ? t('savingToAccount') : t('saveToAccount')}</button>
              <p style={{ margin: 0, fontSize: 14, color: 'var(--smoke)' }}>{t('saveToAccountNote')}</p>
            </>}
            <button {...act} data-journal-delete onClick={remove}>{t('delete')}</button>
            <p style={{ margin: '4px 0 0', fontSize: 14, color: 'var(--smoke)' }}>{current.accountEventId ? t('savedToAccount') : t('deviceOnly')}</p>
          </div>
        </div>

        <div className="bh-page-sheet-bar">
          <button type="button" className="bh-back-action" data-journal-close onClick={onBack} aria-label={removeAt ? (fr ? 'Retour à Mes fournées' : 'Back to My bakes') : t('close')}><span style={{ whiteSpace: 'nowrap' }}>{removeAt ? (fr ? '‹ Mes fournées' : '‹ My bakes') : t('close')}</span></button>
          {openBake ? <button type="button" style={NEXT_CTA} onClick={() => { onResume(current); onClose(); }}>{t('resume')}</button>
            : againLeads ? <button type="button" data-journal-rebake style={NEXT_CTA} onClick={rebake} aria-label={t('rebake', { date: nextWeekLabel }).replace(/ \(\)$/, '')}>{again}</button>
            : <button type="button" data-journal-done style={{ ...NEXT_CTA, ...(current.rating == null ? { background: 'var(--cream)', color: 'var(--char)', boxShadow: 'none' } : {}) }} onClick={() => { if (skips) commit({ ratingSkipped: true }); onBack(); }}>{skips && !note.trim() && !current.photoIds.length ? (fr ? 'Ne pas noter' : 'Skip rating') : (fr ? 'Terminé' : 'Done')}</button>}
        </div>
      </div>
      {sharing && <JournalShare entry={current} title={name} photos={photos} locale={locale} onClose={() => setSharing(false)} />}
    </>,
    document.body,
  );
}
