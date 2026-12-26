'use client';
import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ALL_STYLES } from '../data';
import { PIZZAS, DESSERT_PIZZAS } from '../lib/toppingDatabase';
import { bakeEventDoughSpec, bakeEventTitle, type BakeEvent, type BakePhoto } from '../lib/supabase/fetchBakeEvents';
import type { PizzaPartySlot } from '../lib/supabase/fetchBakeEvents';
import type { JournalEntry } from '../lib/localJournal';
import type { LocalBake, SessionData } from '../lib/session';
import type { JournalRemoval } from '../lib/journalRemoval';
import { bakeCount } from '../utils/bakeHeadline';
import { dayMonth, type UnitSystem } from '../utils/units';
import { bakeAhead, JournalCard, RemovedUndo } from './BakeJournal';
import { Arrow, MoreDots } from './Chevron';

/** My bakes (round 114): one list, what is to come (the soonest first, then the draft), then what is baked (the latest
 *  first); a bake kept on this device and in the account is one row. */
export default function MyBakes({ units, journal, removal, currentId, onUndoRemoval, onOpenEntry, onResumeEntry, deviceBakes, onOpenLocalBake, draft, onContinueDraft, onDeleteDraft,
  signedIn, loading, events, eventPhotos, eventSlots, onOpenEvent, onRebakeEvent, onDeleteEvent, onSignIn }: {
  units: UnitSystem; journal: JournalEntry[]; removal: JournalRemoval | null; currentId: string | null; onUndoRemoval: () => void;
  onOpenEntry: (entry: JournalEntry) => void; onResumeEntry: (entry: JournalEntry) => void;
  deviceBakes: LocalBake[]; onOpenLocalBake: (session: SessionData) => void;
  draft: { name: string; styleKey?: string | null } | null; onContinueDraft: () => void;
  /** Deletes the draft; the function it returns puts it back. */
  onDeleteDraft?: () => (() => void) | null;
  signedIn: boolean; loading: boolean; events: BakeEvent[]; eventPhotos: Record<string, BakePhoto[]>; eventSlots: Record<string, PizzaPartySlot[]>;
  onOpenEvent: (event: BakeEvent) => void; onRebakeEvent?: (event: BakeEvent) => void; onDeleteEvent: (event: BakeEvent) => Promise<void> | void; onSignIn: () => void;
}) {
  const t = useTranslations('journal');
  const locale = useLocale(), fr = locale === 'fr';
  const [now] = useState(() => Date.now());
  const [options, setOptions] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [draftGone, setDraftGone] = useState<{ name: string; undo: () => void } | null>(null);
  const image = (key: string | null | undefined) => (ALL_STYLES as Record<string, { image?: string }>)[key ?? '']?.image;
  const styleName = (key: string | null | undefined) => { const s = (ALL_STYLES as Record<string, { name: string; nameFr?: string }>)[key ?? '']; return s ? (fr ? s.nameFr ?? s.name : s.name) : (fr ? 'Fournée' : 'Bake'); };

  const entries = [...journal.filter(entry => entry.id !== removal?.entry.id), ...(removal ? [removal.entry] : [])];
  // The account's copy of a bake kept here is the same bake.
  const here = new Set(entries.map(entry => entry.accountEventId).filter(Boolean));
  const accountOnly = events.filter(event => !here.has(event.id));
  type Row = { key: string; at: number; ahead: boolean; node: React.ReactNode };
  const rows: Row[] = [
    ...entries.map((entry): Row => ({ key: entry.id, at: entry.eatTime ?? entry.updatedAt, ahead: bakeAhead(entry, now),
      node: removal?.entry.id === entry.id ? <RemovedUndo entry={entry} onUndo={onUndoRemoval}/> : <JournalCard entry={entry} all={entries} units={units} current={entry.id === currentId} onOpen={onOpenEntry} onResume={onResumeEntry}/> })),
    ...accountOnly.map((event): Row => { const at = event.dough_snapshot?.eatTime ?? +new Date(event.bake_date); return { key: event.id, at, ahead: event.status !== 'baked' && at > now, node: accountRow(event, at) }; }),
  ];
  const ahead = rows.filter(row => row.ahead).sort((a, b) => a.at - b.at), baked = rows.filter(row => !row.ahead).sort((a, b) => b.at - a.at);

  function accountRow(event: BakeEvent, at: number) {
    const s = event.dough_snapshot, title = event.notes || bakeEventTitle(event), own = (eventPhotos[event.id] ?? [])[0]?.photo_url, dish = image(s?.styleKey);
    const all = [...PIZZAS, ...DESSERT_PIZZAS];
    const picks = (eventSlots[event.id] ?? []).map(slot => { const p = all.find(x => x.id === slot.preset_id); return p ? ((p.name as Record<string, string>)[locale] ?? p.name.en) : slot.preset_id; }).join(' · ');
    const facts = [event.notes ? dayMonth(new Date(at), locale) : null, event.notes && s?.numItems ? bakeCount(s.bakeType, s.styleKey, s.numItems, fr) : null, bakeEventDoughSpec(event)].filter(Boolean).join(' · ');
    const open = options === event.id;
    return <div data-account-bake={event.id}>
      <div className="bh-bake-row">
        <button type="button" onClick={() => onOpenEvent(event)}>{(own || dish) && <img src={own || dish} alt="" width={72} height={72} loading="lazy" decoding="async"/>}
          <span className="bh-bake-row-text"><span className="bh-bake-row-name">{title}</span>{facts && <span className="bh-bake-row-facts">{facts}</span>}{picks && <span className="bh-bake-row-facts bh-bake-row-note">{picks}</span>}</span></button>
        <button type="button" className="bh-more" aria-expanded={open} aria-label={`${fr ? 'Options pour' : 'Options for'} ${title}`} onClick={() => { setOptions(open ? null : event.id); setConfirm(false); }}><MoreDots/></button>
      </div>
      {open && (confirm
        ? <div role="group" aria-label={fr ? 'Supprimer cette fournée\u00a0?' : 'Delete this bake?'} className="bh-row-options"><span style={{ flexBasis: '100%', fontSize: 15 }}>{fr ? 'Supprimer cette fournée de votre compte\u00a0?' : 'Delete this bake from your account?'}</span>
            <button type="button" className="bh-act" onClick={() => { setOptions(null); void onDeleteEvent(event); }}>{t('deleteConfirm')}</button><button type="button" autoFocus className="bh-act" onClick={() => setOptions(null)}>{t('deleteKeep')}</button></div>
        : <div className="bh-row-options">{onRebakeEvent && s?.eatTime && <button type="button" className="bh-act" onClick={() => onRebakeEvent(event)}>{fr ? 'Refaire' : 'Bake again'}</button>}
            <button type="button" className="bh-act" onClick={() => setConfirm(true)}>{fr ? 'Supprimer cette fournée' : 'Delete this bake'}</button></div>)}
    </div>;
  }

  // Recovery copies kept when switching bakes. A generated bake that already has a journal entry is not listed twice.
  const key = (s: { bakeType: string | null; styleKey: string | null; numItems: number; itemWeight: number; eatTime: number | null }) => [s.bakeType, s.styleKey, s.numItems, s.itemWeight, s.eatTime].join('|');
  const inJournal = new Set(journal.map(entry => key(entry.session)));
  const plans = deviceBakes.filter(row => !(row.session.recipeGenerated && inJournal.has(key(row.session))));
  const removedDraft = (gone: { name: string; undo: () => void }) => <div role="status" className="bh-removed" data-draft-removed><span>{t('removed', { name: gone.name })}</span><button type="button" className="bh-act" aria-label={t('undoLabel', { name: gone.name })} onClick={() => { gone.undo(); setDraftGone(null); }}>{t('undo')}</button></div>;

  return <div className="bh-my-bakes">
    {ahead.map(row => <div key={row.key}>{row.node}</div>)}
    {draftGone ? removedDraft(draftGone) : draft && <div><div className="bh-bake-row">
      <button type="button" data-draft-home data-live-setup onClick={onContinueDraft}>{image(draft.styleKey) && <img src={image(draft.styleKey)} alt="" width={72} height={72} loading="lazy" decoding="async"/>}
        <span className="bh-bake-row-text"><span className="bh-bake-row-name">{draft.name}</span><span className="bh-bake-row-facts">{fr ? 'Brouillon' : 'Draft'}</span></span></button>
      {onDeleteDraft && <button type="button" className="bh-more" data-draft-options aria-expanded={options === 'draft'} aria-label={`${fr ? 'Options pour' : 'Options for'} ${draft.name}`} onClick={() => setOptions(options === 'draft' ? null : 'draft')}><MoreDots/></button>}
    </div>
    {options === 'draft' && <div className="bh-row-options"><button type="button" className="bh-act" data-draft-delete onClick={() => { const undo = onDeleteDraft?.(); setOptions(null); if (undo) setDraftGone({ name: draft.name, undo }); }}>{fr ? 'Supprimer ce brouillon' : 'Delete this draft'}</button></div>}</div>}
    {!rows.length && !draft && !draftGone && !plans.length && !loading && <p style={{ margin: 0, fontSize: 16, color: 'var(--ash)' }}>{t('empty')}</p>}
    {baked.length > 0 && <h2 className="bh-section-title" style={{ margin: '18px 0 0' }}>{fr ? 'Cuites' : 'Baked'}</h2>}
    {baked.map(row => <div key={row.key}>{row.node}</div>)}
    {plans.length > 0 && <h2 className="bh-section-title" style={{ margin: '18px 0 0' }}>{t('earlierPlans')}</h2>}
    {plans.map(row => { const s = row.session, facts = [s.eatTime ? dayMonth(new Date(s.eatTime), locale) : null, s.numItems ? bakeCount(s.bakeType, s.styleKey, s.numItems, fr) : null].filter(Boolean).join(' · ');
      return <div key={row.id} className="bh-bake-row" data-earlier-plan><button type="button" onClick={() => onOpenLocalBake(s)}>{image(s.styleKey) && <img src={image(s.styleKey)} alt="" width={72} height={72} loading="lazy" decoding="async"/>}
        <span className="bh-bake-row-text"><span className="bh-bake-row-name">{s.bakeName?.trim() || styleName(s.styleKey)}</span>{facts && <span className="bh-bake-row-facts">{facts}</span>}</span></button></div>; })}
    {loading && <p style={{ margin: 0, fontSize: 15, color: 'var(--smoke)' }}>{fr ? 'Chargement…' : 'Loading…'}</p>}
    {!signedIn && <button type="button" className="bh-act bh-coverage" style={{ marginTop: 14, borderBottom: 0, whiteSpace: 'normal' }} onClick={onSignIn}><span>{t('signInLine')}</span><Arrow/></button>}
  </div>;
}
