'use client';
import { useState, useEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter, usePathname } from '../navigation';
import { createClient } from '@/app/lib/supabase/client';
import { fetchRecipes, recipeSubtitle, type SavedRecipe } from '@/app/lib/supabase/fetchRecipes';
import { updateRecipe, deleteRecipe } from '@/app/lib/supabase/saveRecipe';
import { fetchBakeEvents, deleteBakeEvent, bakeEventTitle, bakeEventDoughSpec, fetchPhotosForEvents, fetchPizzaPartySlots, type BakeEvent, type BakePhoto, type PizzaPartySlot } from '@/app/lib/supabase/fetchBakeEvents';
import type { User } from '@supabase/supabase-js';
import Link from 'next/link';
import { SITE_GUIDES, guideHref } from '../lib/siteMeta';

// Back from a public page (round 74: the helpers live in app/lib/pageBack.ts, re-exported for existing callers).
export { markPageBack, pageBackClick } from '../lib/pageBack';
import { markPageBack, pageBackClick } from '../lib/pageBack';
import { type UnitSystem, displayWeight, formatBakeDateTime, initialShoppingLocation, readerUnits } from '../utils/units';
import { ALL_STYLES } from '@/app/data';
import SessionViewer from './SessionViewer';
import {listedLocalBakes, type LocalBake, type SessionData, readAuthIntent, clearAuthIntent, type AuthIntent} from '../lib/session';
import { PIZZAS, DESSERT_PIZZAS } from '@/app/lib/toppingDatabase';
import { JournalEntrySheet } from './BakeJournal';
import MyBakes from './MyBakes';
import { noteJournalNavigation, pendingJournalRemoval, subscribeJournalRemoval } from '../lib/journalRemoval';
import { listJournal, currentJournalId, journalBakeInProgress, type JournalEntry } from '../lib/localJournal';

function RecipeCard({ r, onUpdate, onLoad, onDelete }: {
  r: SavedRecipe;
  onUpdate: (id: string, field: 'recipe_name' | 'notes', value: string) => void;
  onLoad?: (r: SavedRecipe) => void;
  onDelete?: (id: string) => void;
}) {
  const [editing, setEditing]             = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [name, setName]   = useState(r.recipe_name ?? '');
  const [notes, setNotes] = useState(r.notes ?? '');

  useEffect(() => { setName(r.recipe_name ?? ''); },  [r.recipe_name]);
  useEffect(() => { setNotes(r.notes ?? ''); }, [r.notes]);

  const sub = recipeSubtitle(r);

  function saveAll() {
    setEditing(false);
    onUpdate(r.id, 'recipe_name', name);
    onUpdate(r.id, 'notes', notes);
  }

  if (confirmDelete) {
    return (
      <div style={{
        padding: '8px 12px', borderRadius: '8px',
        background: 'rgba(107, 68, 35,0.15)',
        border: '1px solid rgba(107, 68, 35,0.4)',
      }}>
        <div style={{
          fontSize: '12px', color: '#E8785A',
          fontFamily: 'var(--font-ui)', marginBottom: '8px',
        }}>
          Delete <strong>{name || 'this recipe'}</strong>?
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => { onDelete?.(r.id); setConfirmDelete(false); }}
            style={{
              flex: 1, padding: '4px', borderRadius: '8px',
              background: 'var(--terra)', border: 'none',
              color: '#fff', fontSize: '12px', cursor: 'pointer',
              fontFamily: 'var(--font-ui)', fontWeight: 600,
            }}>Yes, delete</button>
          <button
            onClick={() => setConfirmDelete(false)}
            style={{
              flex: 1, padding: '4px', borderRadius: '12px',
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.15)',
              color: 'var(--smoke)', fontSize: '12px', cursor: 'pointer',
              fontFamily: 'var(--font-ui)',
            }}>Cancel</button>
        </div>
      </div>
    );
  }

  if (editing) {
    return (
      <div style={{
        borderRadius: '16px',
        background: 'rgba(255,255,255,0.07)',
        border: '1px solid rgba(255,255,255,0.2)',
        overflow: 'hidden',
      }}>
        <div style={{ padding: '8px 12px 8px' }}>
          <div style={{
            fontSize: '11px', color: 'rgba(255,255,255,0.38)',
            fontFamily: 'var(--font-ui)',
          }}>{sub.line1}</div>
          <div style={{
            fontSize: '11px', color: 'rgba(255,255,255,0.25)',
            fontFamily: 'var(--font-ui)', marginTop: '1px',
          }}>{sub.line2}</div>
        </div>
        <div style={{ padding: '0 12px 12px' }}>
          <input
            autoFocus
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Recipe name..."
            style={{
              display: 'block', width: '100%', boxSizing: 'border-box',
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: '8px', padding: '4px 8px',
              color: 'var(--cream)', fontSize: '12px',
              fontFamily: 'var(--font-ui)', fontWeight: 600,
              outline: 'none', marginBottom: '8px',
            }}
          />
          <textarea
            aria-label="Notes"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Notes..."
            rows={2}
            style={{
              display: 'block', width: '100%', boxSizing: 'border-box',
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: '8px', padding: '4px 8px',
              color: 'rgba(255,255,255,0.7)', fontSize: '12px',
              fontFamily: 'var(--font-ui)',
              outline: 'none', resize: 'none', lineHeight: 1.5,
              marginBottom: '8px',
            }}
          />
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={saveAll}
              style={{
                flex: 1, padding: '4px', minHeight: '44px', borderRadius: '8px',
                background: 'var(--terra)', border: 'none',
                color: '#fff', fontSize: '12px', cursor: 'pointer',
                fontFamily: 'var(--font-ui)', fontWeight: 600,
              }}>Save</button>
            <button
              onClick={() => { setEditing(false); setName(r.recipe_name ?? ''); setNotes(r.notes ?? ''); }}
              style={{
                flex: 1, padding: '4px', borderRadius: '12px',
                background: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(255,255,255,0.15)',
                color: 'rgba(255,255,255,0.6)', fontSize: '12px', cursor: 'pointer',
                fontFamily: 'var(--font-ui)',
              }}>Cancel</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      borderRadius: '12px',
      background: 'rgba(255,255,255,0.05)',
      border: '1px solid rgba(255,255,255,0.08)',
      overflow: 'hidden',
    }}>
      <div
        onClick={() => setEditing(true)}
        style={{ padding: '8px 12px 8px', cursor: 'pointer' }}
      >
        <div style={{
          fontSize: '11px', color: 'rgba(255,255,255,0.38)',
          fontFamily: 'var(--font-ui)',
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>{sub.line1}</div>
        <div style={{
          fontSize: '11px', color: 'rgba(255,255,255,0.25)',
          fontFamily: 'var(--font-ui)', marginTop: '1px',
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>{sub.line2}</div>
        <div style={{
          marginTop: '4px',
          fontSize: '12px', fontFamily: 'var(--font-ui)',
          fontWeight: name ? 600 : 400,
          color: name ? 'var(--cream)' : 'rgba(255,255,255,0.22)',
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>{name || 'Untitled recipe'}</div>
        {notes && (
          <div style={{
            marginTop: '3px',
            fontSize: '12px', color: 'rgba(255,255,255,0.42)',
            fontFamily: 'var(--font-ui)', lineHeight: 1.45,
            overflow: 'hidden', display: '-webkit-box',
            WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
          } as React.CSSProperties}>{notes}</div>
        )}
      </div>

      <div style={{
        display: 'flex', borderTop: '1px solid rgba(255,255,255,0.06)',
      }}>
        <button
          onClick={() => setEditing(true)}
          style={{
            flex: 1, padding: '4px 0', background: 'none', border: 'none',
            borderRight: '1px solid rgba(255,255,255,0.06)',
            color: 'rgba(255,255,255,0.5)', fontSize: '11px',
            fontFamily: 'var(--font-ui)', cursor: 'pointer',
          }}>Edit</button>
        <button
          onClick={() => setConfirmDelete(true)}
          style={{
            flex: 1, padding: '4px 0', background: 'none', border: 'none',
            borderRight: '1px solid rgba(255,255,255,0.06)',
            color: 'rgba(255,255,255,0.5)', fontSize: '11px',
            fontFamily: 'var(--font-ui)', cursor: 'pointer',
          }}>Delete</button>
        <button
          onClick={() => onLoad?.(r)}
          style={{
            flex: 1, padding: '4px 0', background: 'none', border: 'none',
            color: '#E8785A', fontSize: '11px',
            fontFamily: 'var(--font-ui)', fontWeight: 600, cursor: 'pointer',
          }}>Resume</button>
      </div>
    </div>
  );
}

/** "Already on this phone · Keep in my account": the one line for a copy in the account, in the menu, at the foot of the
 *  Recipe, in My bakes and under a rating (round 114; the header's Save button read as "my work is not saved yet"). */
export function KeepInAccount({ fr, saving, saved, onKeep }: { fr: boolean; saving?: boolean; saved: boolean; onKeep: () => void }) {
  return <div className="bh-keep" data-keep-account={saved ? 'saved' : ''}>
    <span>{saved ? (fr ? 'Dans votre compte' : 'Saved to your account') : (fr ? 'Déjà sur ce téléphone' : 'Already on this phone')}</span>
    {!saved && <button type="button" className="bh-act" disabled={saving} aria-busy={saving} onClick={onKeep}>{saving ? (fr ? 'Enregistrement…' : 'Saving…') : fr ? 'Garder dans mon compte' : 'Keep in my account'}</button>}
  </div>;
}

export default function Header({
  units = 'metric',
  onUnitsChange,
  measure = 'scale',
  onMeasureChange,
  onBeforeLocaleChange,
  onLoadRecipe,
  recipeGenerated,
  sessionSaved,
  saving = false,
  sessionRestored,
  hideActionBar,
  backHref,
  sessionSummary,
  sessionDoughSpec,
  onSaveSession,
  onNewSession,
  onRestorePreviousBake,
  onOpenLocalBake, onContinueBake, hasCurrentBake, homeDraft, onContinueDraft, onDeleteDraft, center,
  onBack,
  onReviewPlan,
  onOpenPizzas,
  onOpenSandwiches,
  onSharePlan,
  onOpenProfile,
  onLoadBakeEvent,
  onResumeBakeEvent,
  onRebakeBakeEvent,
  openSessionId,
  onShareSessionClose,
  onResumeJournalEntry,
  onResumeToppings,
  onRebakeJournalEntry, openCurrentJournalRequest, openJournalEntryRequest, openLibraryRequest, onJournalEntryRemoved, onUndoJournalRemoval,
  currentBakeActive = false,
  onLogo,
}: {
  /** Round 52 (P2, Edinburgh): the wordmark goes home (the bake is saved and waits behind Resume). */
  onLogo?: () => void;
  units?: UnitSystem;
  /** Cups and spoons instead of a scale (round 31, design pass B (ii)). */
  measure?: 'scale' | 'noScale';
  onMeasureChange?: (m: 'scale' | 'noScale') => void;
  /** `grams` (round 63, item 4): an imperial reader's weights in grams. */
  onUnitsChange?: (u: UnitSystem, grams?: boolean) => void;
  onBeforeLocaleChange?: () => void;
  onLoadRecipe?: (r: SavedRecipe) => void;
  recipeGenerated?: boolean;
  sessionSaved?: boolean;
  saving?: boolean;
  sessionRestored?: boolean;
  hideActionBar?: boolean;
  // Renders a persistent back chip instead of the action pill (About page)
  backHref?: string;
  sessionSummary?: string;
  sessionDoughSpec?: string;
  onSaveSession?: () => void;
  onNewSession?: () => void;
  onRestorePreviousBake?: () => void;
  onOpenLocalBake?: (session: SessionData) => void;
  onContinueBake?: () => void;
  hasCurrentBake?: boolean;
  /** Round 94: the draft waiting on home (setup not finished): My bakes can hide it from home and show it again. */
  homeDraft?: { name: string; styleKey?: string | null } | null;
  /** Deletes the draft; returns what puts it back. */
  onDeleteDraft?: () => (() => void) | null;
  onContinueDraft?: () => void;
  /** Round 114: the bake's own button, between Home and Menu. */
  center?: React.ReactNode;
  onBack?: () => void;
  onReviewPlan?: () => void;
  onOpenPizzas?: () => void;
  onOpenSandwiches?: () => void;
  onSharePlan?: () => void;
  onOpenProfile?: () => void;
  onLoadBakeEvent?: (event: BakeEvent) => void;
  onResumeBakeEvent?: (event: BakeEvent) => void;
  onRebakeBakeEvent?: (event: BakeEvent) => void;
  openSessionId?: string | null;
  onShareSessionClose?: () => void;
  onResumeJournalEntry?: (entry: JournalEntry) => void;
  /** Round 68 (02): a pizza bake's ⋯ sheet goes back to its toppings (the home row opens its step instead). */
  onResumeToppings?: (entry: JournalEntry) => void;
  onRebakeJournalEntry?: (entry: JournalEntry) => void;
  /** Increments to open the current bake's journal entry from elsewhere in the page. */
  openCurrentJournalRequest?: number;
  /** A home "Rate" row: opens that bake's entry (20 Nov 2026 round 6). */
  openJournalEntryRequest?: { id: string; n: number } | null;
  /** Increments to open Menu → My bakes (home's "2 more planned · My bakes", round 18). */
  openLibraryRequest?: number;
  /** A bake was removed from its sheet (round 18, H3); Undo goes through the page. */
  onJournalEntryRemoved?: (id: string) => void;
  onUndoJournalRemoval?: () => void;
  /** A bake is open in the page (not only waiting to be resumed). */
  currentBakeActive?: boolean;
}) {
  const t = useTranslations('header');
  const tS = useTranslations('session');
  const tAuth = useTranslations('auth');
  const tJ = useTranslations('journal');
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const supabase = createClient();

  const [deviceBakes, setDeviceBakes] = useState<LocalBake[]>([]);
  const [journal, setJournal] = useState<JournalEntry[]>([]);
  const [journalCurrent, setJournalCurrent] = useState<string | null>(null);
  const [viewingJournal, setViewingJournal] = useState<JournalEntry | null>(null);
  // Opened from My bakes: a removal returns there, with Undo in the list (round 18, H3).
  const [journalFromLibrary, setJournalFromLibrary] = useState(false);
  const removal = useSyncExternalStore(subscribeJournalRemoval, pendingJournalRemoval, () => null);
  const [confirmDeleteEventId, setConfirmDeleteEventId] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [shoppingLocation, setShoppingLocation] = useState('international');
  useEffect(() => { const sync = () => { try { setShoppingLocation(localStorage.getItem('bh_shopping_location') || initialShoppingLocation()); } catch {} }; sync(); window.addEventListener('bh-shopping-location',sync); return () => window.removeEventListener('bh-shopping-location',sync); }, []);
  const [menuPage, setMenuPage] = useState<'main' | 'settings' | 'library' | 'account'>('main');
  const menuButton: React.CSSProperties = { width: '100%', textAlign: 'left', minHeight: 44, padding: '10px 14px', border: '1px solid var(--border)', borderRadius: 10, background: 'white', color: 'var(--char)', font: 'inherit', cursor: 'pointer', textDecoration: 'none', boxSizing: 'border-box' };
  const menuGroup: React.CSSProperties = { fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--smoke)', margin: '12px 0 4px' };
  useEffect(() => { if (!menuOpen) setMenuPage('main'); }, [menuOpen]);
  useEffect(() => { noteJournalNavigation('menu', menuOpen ? `open:${menuPage}` : 'closed'); }, [menuOpen, menuPage]);
  useEffect(() => { setJournal(listJournal()); }, [removal]);
  useEffect(() => { if (openLibraryRequest) { setMenuOpen(true); setMenuPage('library'); } }, [openLibraryRequest]);
  useEffect(() => { drawerRef.current?.scrollTo(0, 0); drawerRef.current?.focus({preventScroll:true}); }, [menuPage]);
  const drawerRef = useRef<HTMLDivElement>(null);
  // Keep keyboard navigation inside the open menu and restore the trigger.
  useEffect(() => {
    if (!menuOpen) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    drawerRef.current?.focus({preventScroll:true});
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
      if (e.key !== 'Tab') return;
      const items = Array.from(drawerRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), [tabindex="0"]') ?? []).filter(el => el.offsetParent !== null);
      const first = items[0], last = items[items.length - 1];
      if (!first) { e.preventDefault(); return; }
      if (e.shiftKey && (document.activeElement === first || document.activeElement === drawerRef.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || document.activeElement === drawerRef.current)) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = previousOverflow; if (previousFocus?.isConnected) previousFocus.focus({preventScroll:true}); };
  }, [menuOpen]);
  // Share (and future actions) can request the sign-in home: anonymous
  // bakers tapping "Save & Share" get the drawer with the auth block
  // spotlighted and a contextual line — no hunting for where to sign in.
  const [authSpotlight, setAuthSpotlight] = useState(false);
  const [authReason, setAuthReason] = useState<AuthIntent | null>(null);
  // Round 101 (2): closing the sign-in sheet without signing in (✕, Escape, the backdrop, a link in it) ends the
  // intent. Left in place, every later load took "back from sign-in" and reopened the bake: Home, the logo and the
  // rating sheet were out of reach until the tab was closed. Leaving for Google keeps it (the menu is still open, and
  // `oauthLeaving` covers the unload); any other unload with the sheet open ends it too.
  const authSheetWasOpen = useRef(false);
  const oauthLeaving = useRef(false);
  useEffect(() => {
    if (menuOpen) { authSheetWasOpen.current = true; return; }
    setAuthReason(null);
    if (authSheetWasOpen.current && !user && !oauthLeaving.current) clearAuthIntent();
    authSheetWasOpen.current = false;
  }, [menuOpen]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const leaving = () => { if (authSheetWasOpen.current && !oauthLeaving.current && !user) clearAuthIntent(); };
    window.addEventListener('pagehide', leaving);
    return () => window.removeEventListener('pagehide', leaving);
  }, [user]);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const open = () => {
      setMenuOpen(true);
      setMenuPage('account');
      setAuthReason(readAuthIntent());
      setAuthSpotlight(true);
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setAuthSpotlight(false), 4000);
    };
    window.addEventListener('bh-open-auth', open);
    return () => { window.removeEventListener('bh-open-auth', open); if (timer) clearTimeout(timer); };
  }, []);
  const [recipes, setRecipes] = useState<SavedRecipe[]>([]);
  const [bakeEvents, setBakeEvents] = useState<BakeEvent[]>([]);
  const [eventPhotos, setEventPhotos] = useState<Record<string, BakePhoto[]>>({});
  const [loadingRecipes, setLoadingRecipes] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [emailSent, setEmailSent] = useState(false);
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authNote, setAuthNote] = useState<'sendFailed' | 'codeRejected' | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [viewingEvent, setViewingEvent] = useState<BakeEvent | null>(null);
  const [viewingEventShowShare, setViewingEventShowShare] = useState(false);
  const [eventSlots, setEventSlots] = useState<Record<string, PizzaPartySlot[]>>({});

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if(menuOpen) { setDeviceBakes(listedLocalBakes()); setJournal(listJournal()); setJournalCurrent(currentJournalId()); setConfirmDeleteEventId(null); }
    if (menuOpen && user) {
      setLoadingRecipes(true);
      Promise.all([fetchRecipes(), fetchBakeEvents()]).then(([recipeData, eventData]) => {
        setRecipes(recipeData);
        const filtered = eventData.filter(e => e.notes !== '__autosave__');
        setBakeEvents(filtered);
        setLoadingRecipes(false);
        const ids = filtered.map(e => e.id);
        if (ids.length > 0) {
          fetchPhotosForEvents(ids).then(photos => setEventPhotos(photos));
          fetchPizzaPartySlots(ids).then(slots => setEventSlots(slots));
        }
      });
    }
  }, [menuOpen, user]);
  // "How did it turn out?" at the end of the guide opens this bake's entry.
  useEffect(() => {
    if (!openCurrentJournalRequest) return;
    const id = currentJournalId();
    const entry = id ? listJournal().find(row => row.id === id) : undefined;
    if (entry) { setJournal(listJournal()); setViewingJournal(entry); }
  }, [openCurrentJournalRequest]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!openJournalEntryRequest) return;
    const entry = listJournal().find(row => row.id === openJournalEntryRequest.id);
    if (entry) { setJournal(listJournal()); setJournalFromLibrary(false); setViewingJournal(entry); }
  }, [openJournalEntryRequest]);

  useEffect(() => {
    if (!sessionSaved || !user) return;
    fetchBakeEvents().then(events => {
      const filtered = events.filter(e => e.notes !== '__autosave__');
      setBakeEvents(filtered);
      const withPizza = filtered.filter(e => e.pizza_party_id);
      if (withPizza.length > 0) {
        fetchPizzaPartySlots(withPizza.map(e => e.id))
          .then(map => setEventSlots(prev => ({ ...prev, ...map })));
      }
    });
  }, [sessionSaved, user]);

  useEffect(() => {
    if (!openSessionId) return;
    fetchBakeEvents().then(events => {
      const ev = events.find(e => e.id === openSessionId);
      if (ev) {
        setViewingEvent(ev);
        setViewingEventShowShare(true);
      }
    });
  }, [openSessionId]);

  async function signInWithGoogle() {
    const redirectTo = typeof window !== 'undefined'
      ? window.location.hostname === 'localhost'
        ? 'http://localhost:3000/auth/callback'
        : 'https://www.bakerhub.app/auth/callback'
      : 'https://www.bakerhub.app/auth/callback';
    oauthLeaving.current = true;
    await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
    // Still here a moment later: the redirect did not happen (an error, a blocked pop-up).
    window.setTimeout(() => { oauthLeaving.current = false; }, 4000);
  }

  async function signOut() {
    await supabase.auth.signOut();
    setUser(null);
    setMenuOpen(false);
  }

  // A one-time code, not a link. The PKCE verifier behind a magic link lives
  // only in the browser that asked for it, so opening the mail in a webview or
  // on another device left the baker back on the site, silently signed out.
  async function signInWithEmail() {
    const email = emailInput.trim();
    if (!email || authBusy) return;
    setAuthBusy(true);
    setAuthNote(null);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true },
    });
    setAuthBusy(false);
    if (error) { setAuthNote('sendFailed'); return; }
    setEmailSent(true);
  }

  async function verifyEmailCode() {
    const token = codeInput.replace(/\D/g, '');
    if (token.length !== 6 || authBusy) return;
    setAuthBusy(true);
    setAuthNote(null);
    // 'email' covers both signup and sign-in — never branch on which.
    const { error } = await supabase.auth.verifyOtp({
      email: emailInput.trim(),
      token,
      type: 'email',
    });
    setAuthBusy(false);
    if (error) { setAuthNote('codeRejected'); setCodeInput(''); return; }
    // onAuthStateChange sets the user.
    setEmailSent(false);
    setCodeInput('');
    setShowEmailForm(false);
    setEmailInput('');
  }

  function useAnotherEmail() {
    setEmailSent(false);
    setCodeInput('');
    setAuthNote(null);
  }

  function handleFieldBlur(id: string, field: 'recipe_name' | 'notes', value: string) {
    const trimmed = value.trim();
    setRecipes(prev => prev.map(r => r.id === id ? { ...r, [field]: trimmed || null } : r));
    updateRecipe(id, { [field]: trimmed || null });
  }

  function handleDeleteRecipe(id: string) {
    setRecipes(prev => prev.filter(r => r.id !== id));
    deleteRecipe(id);
  }

  // Existing account flow only: the session snapshot becomes a bake_event, the
  // note its comment, the photos its photos. The rating has no account column.
  async function saveJournalEntryToAccount(entry: JournalEntry, photos: Blob[]): Promise<string | null> {
    try {
      const { saveNamedSession, saveComment, uploadBakePhoto } = await import('@/app/lib/supabase/saveBakeEvent');
      const id = await saveNamedSession(entry.session);
      if (!id) return null;
      if (entry.note.trim()) await saveComment(id, entry.note.trim());
      if (user) for (const [index, blob] of photos.entries()) await uploadBakePhoto(id, user.id, new File([blob], `journal-${index + 1}.jpg`, { type: 'image/jpeg' }));
      fetchBakeEvents().then(events => setBakeEvents(events.filter(e => e.notes !== '__autosave__'))).catch(() => {});
      return id;
    } catch { return null; }
  }

  const monoLabel: React.CSSProperties = {
    fontSize: '11px', color: 'var(--smoke)', fontFamily: 'var(--font-ui)',
    textTransform: 'uppercase', letterSpacing: '.06em',
  };

  return (
    <>
    <header className={`bh-header${center ? ' has-center' : ''}`}>
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          aria-label={locale === 'fr' ? 'Retour' : 'Back'}
          style={{ border: 'none', background: 'transparent', color: 'var(--char)', width: '44px', minHeight: '44px', padding: 0, fontSize: '24px', lineHeight: 1, cursor: 'pointer', flexShrink: 0 }}
        >‹</button>
      )}
      {/* Round 114: inside a bake the bar reads Home · the bake · Menu; the wordmark is Home's. */}
      <div ref={menuRef} className="bh-header-home">
        {onLogo
          ? <a href={locale === 'fr' ? '/fr' : '/'} data-logo-home className="bh-home-link" onClick={e => { e.preventDefault(); onLogo(); }}>{locale === 'fr' ? 'Accueil' : 'Home'}</a>
          : <div className="bh-wordmark">bakerhub.</div>}
      </div>
      {center && <div className="bh-header-center">{center}</div>}
      <button className="bh-header-menu" onClick={() => setMenuOpen(v => !v)} aria-expanded={menuOpen} aria-controls="bakerhub-menu" aria-haspopup="dialog">
        Menu
      </button>

      {/* Back — pages outside the session flow (About, Privacy, Terms) get a way back in the sticky
          header, first in reading order, named by its destination for assistive tech. */}
      {backHref && (
        <a
          href={backHref}
          className="bh-page-back"
          aria-label={locale === 'fr' ? 'Retour à Baker Hub' : 'Back to Baker Hub'}
          onClick={pageBackClick}
          style={{
            order: -1, flexShrink: 0, marginRight: '8px',
            display: 'inline-flex', alignItems: 'center', gap: '4px',
            padding: '8px 10px 8px 4px', minHeight: '44px', minWidth: '44px',
            color: 'var(--char)',
            fontSize: '16px', fontWeight: 500,
            fontFamily: 'var(--font-ui)',
            textDecoration: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          <span aria-hidden="true" style={{ fontSize: '24px', lineHeight: 1 }}>‹</span>
          {locale === 'fr' ? 'Retour' : 'Back'}
        </a>
      )}

    </header>

    {/* Drawer rendered via portal — outside header stacking context */}
    {menuOpen && typeof document !== 'undefined' && createPortal(
      <>
        {/* Scrim */}
        <div
          onClick={() => setMenuOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 199 }}
        />
        {/* Drawer panel */}
        <div id="bakerhub-menu" ref={drawerRef} role="dialog" aria-modal="true" aria-label="Menu" tabIndex={-1} className="bh-menu" data-page={menuPage === 'library' || undefined}>
          {/* Drawer header */}
          <div className="bh-menu-head">
            <h2 className={menuPage === 'library' ? 'bh-page-title' : 'bh-section-title'} style={{ margin: 0 }}>{menuPage === 'main' ? 'Menu' : menuPage === 'settings' ? (locale === 'fr' ? 'Langue et unités' : 'Language & units') : menuPage === 'library' ? (locale === 'fr' ? 'Mes fournées' : 'My bakes') : (locale === 'fr' ? 'Compte' : 'Account')}</h2>
            <button type="button" className="bh-act" onClick={() => setMenuOpen(false)}>{locale === 'fr' ? 'Fermer' : 'Close'}</button>
          </div>
          {(menuPage === 'settings' || menuPage === 'account') && <button type="button" className="bh-act" onClick={() => setMenuPage('main')} style={{ marginBottom: 8 }}>{locale === 'fr' ? '‹ Retour au menu' : '‹ Back to menu'}</button>}
          {menuPage === 'main' && <nav aria-label="Menu" className="bh-menu-rows">
            {/* Round 114: the bake is on this phone already; the account keeps a copy. */}
            {recipeGenerated && onSaveSession && <KeepInAccount fr={locale === 'fr'} saving={!!saving} saved={!!sessionSaved && !!user} onKeep={() => { setMenuOpen(false); onSaveSession(); }} />}
            {onNewSession && <>
                            {/* My choices and Pizzas live in the bar's "Your bake" sheet only (16 Nov 2026). */}
              {onOpenSandwiches && <button onClick={() => { setMenuOpen(false); onOpenSandwiches(); }}>{locale === 'fr' ? 'Sandwichs et garnitures' : 'Sandwiches & fillings'}</button>}
              {onSaveSession && !recipeGenerated && <button onClick={() => { setMenuOpen(false); onSaveSession(); }}>{locale === 'fr' ? (recipeGenerated ? 'Enregistrer la recette' : 'Enregistrer mes choix') : (recipeGenerated ? 'Save recipe' : 'Save draft')}</button>}
              {recipeGenerated && onSharePlan && <button onClick={() => { setMenuOpen(false); onSharePlan(); }}>{locale === 'fr' ? 'Partager la recette' : 'Share recipe'}</button>}
              <button onClick={() => { setMenuOpen(false); onNewSession(); }}>{locale === 'fr' ? 'Commencer une nouvelle fournée' : 'Start a new bake'}</button>
            </>}
            <hr/>

            <button onClick={() => setMenuPage('library')}>{locale === 'fr' ? 'Mes fournées' : 'My bakes'}</button>
            <button onClick={() => setMenuPage('account')}>{locale === 'fr' ? 'Compte' : 'Account'}</button>
            {onOpenProfile && <button onClick={() => { setMenuOpen(false); onOpenProfile(); }}>{locale === 'fr' ? 'Préférences de cuisine' : 'Kitchen preferences'}</button>}
            <button onClick={() => setMenuPage('settings')}>{locale === 'fr' ? 'Langue et unités' : 'Language & units'}</button>
            {/* Round 74: the public guides, each a server-rendered page; Back returns here (markPageBack). */}
            <h3 data-menu-guides>Guides</h3>
            {SITE_GUIDES.map(g => <Link key={g.slug} href={guideHref(locale, g.slug)} onClick={() => { markPageBack(); setMenuOpen(false); }}>{locale === 'fr' ? g.fr : g.en}</Link>)}
            <h3>{locale === 'fr' ? 'À propos' : 'About'}</h3>
            <Link href={locale === 'fr' ? '/fr/about' : '/about'} onClick={() => { markPageBack(); setMenuOpen(false); }}>{locale === 'fr' ? 'À propos de Baker Hub' : 'About Baker Hub'}</Link>
            <Link href={locale === 'fr' ? '/fr/privacy' : '/privacy'} onClick={() => { markPageBack(); setMenuOpen(false); }}>{locale === 'fr' ? 'Confidentialité' : 'Privacy'}</Link>
            <Link href={locale === 'fr' ? '/fr/terms' : '/terms'} onClick={() => { markPageBack(); setMenuOpen(false); }}>{locale === 'fr' ? 'Conditions d’utilisation' : 'Terms of service'}</Link>
          </nav>}

          {menuPage === 'settings' && <div style={{display:'grid',gap:18}}>
            <label>{locale === 'fr' ? 'Langue' : 'Language'}<select value={locale} onChange={e=>{onBeforeLocaleChange?.();router.replace(pathname,{locale:e.target.value});setMenuOpen(false);}} style={{...menuButton,width:'100%',marginTop:6}}><option value="en">English</option><option value="fr">Français</option></select></label>
            <label>{locale === 'fr' ? 'Unités' : 'Units'}<select data-units-setting value={readerUnits(units)} onChange={e=>{const v=e.target.value;onUnitsChange?.(v==='metric'?'metric':'imperial',v==='imperial-g');}} style={{...menuButton,width:'100%',marginTop:6}}><option value="metric">{locale === 'fr' ? 'Métriques · g, °C' : 'Metric · g, °C'}</option><option value="imperial">{locale === 'fr' ? 'Impériales · oz, °F' : 'Imperial · oz, °F'}</option>{/* Round 63 (item 4): weights apart from temperatures. */}<option value="imperial-g">{locale === 'fr' ? 'Grammes et °F · g, °F' : 'Grams and °F · g, °F'}</option></select></label>
            {onMeasureChange && <label data-measure-setting style={{display:'flex',alignItems:'center',gap:10,minHeight:44}}><input type="checkbox" checked={measure === 'noScale'} onChange={e=>onMeasureChange(e.target.checked ? 'noScale' : 'scale')} style={{width:22,height:22,margin:0,accentColor:'var(--terra)'}}/>{locale === 'fr' ? 'Tasses et cuillères (sans balance)' : 'Cups & spoons (no scale)'}</label>}
            <label>{locale === 'fr' ? 'Pays des courses :' : 'Where you shop:'}<select value={shoppingLocation} onChange={e=>{const location=e.target.value;setShoppingLocation(location);try{localStorage.setItem('bh_shopping_location',location);}catch{}window.dispatchEvent(new CustomEvent('bh-shopping-location',{detail:location}));}} style={{...menuButton,width:'100%',marginTop:6}}>
              {[['singapore',locale==='fr'?'Singapour':'Singapore'],['france','France'],['uk',locale==='fr'?'Royaume-Uni':'UK'],['us',locale==='fr'?'États-Unis':'US'],['canada','Canada'],['australia',locale==='fr'?'Australie':'Australia'],['vietnam','Vietnam'],['thailand',locale==='fr'?'Thaïlande':'Thailand'],['international','International']].map(([value,label])=><option key={value} value={value}>{label}</option>)}
            </select></label>
            {/* Back to menu and Close are enough (14 Nov 2026 audit). */}
          </div>}
          {menuPage === 'library' && <MyBakes units={units} journal={journal} removal={removal} currentId={currentBakeActive ? journalCurrent : null} onUndoRemoval={() => onUndoJournalRemoval?.()}
            onOpenEntry={row => { setMenuOpen(false); setJournalFromLibrary(true); setViewingJournal(row); }} onResumeEntry={row => { setMenuOpen(false); onResumeJournalEntry?.(row); }}
            deviceBakes={deviceBakes} onOpenLocalBake={session => { setMenuOpen(false); onOpenLocalBake?.(session); }}
            draft={onContinueDraft && homeDraft ? homeDraft : null} onContinueDraft={() => { setMenuOpen(false); onContinueDraft?.(); }} onDeleteDraft={onDeleteDraft}
            signedIn={!!user} loading={!!user && loadingRecipes} events={bakeEvents} eventPhotos={eventPhotos} eventSlots={eventSlots} onOpenEvent={event => { setViewingEvent(event); setMenuOpen(false); }}
            onRebakeEvent={onRebakeBakeEvent ? event => { onRebakeBakeEvent(event); setMenuOpen(false); } : undefined} onDeleteEvent={async event => { await deleteBakeEvent(event.id); setBakeEvents(prev => prev.filter(ev => ev.id !== event.id)); }}
            onSignIn={() => setMenuPage('account')} />}
          {menuPage === 'account' && <>
          {/* ── Auth — pinned footer ── */}
          <div style={{
            padding: '12px 16px',
            borderTop: '1px solid var(--border)',
            flexShrink: 0,
            ...(authSpotlight && !user ? {
              boxShadow: 'inset 0 0 0 1.5px var(--gold)',
              borderRadius: '16px',
              background: 'rgba(156, 130, 72,0.08)',
              transition: 'box-shadow .3s, background .3s',
            } : { transition: 'box-shadow .3s, background .3s' }),
          }}>
            {authReason && !user && (
              <div style={{
                fontSize: '14px', color: 'var(--char)',
                fontFamily: 'var(--font-ui)', marginBottom: '8px',
                lineHeight: 1.45,
              }}>
                {locale === 'fr'
                  ? (authReason === 'share' ? 'Connectez-vous pour partager cette recette.' : 'Connectez-vous pour enregistrer cette recette dans votre compte et la retrouver sur vos autres appareils.')
                  : (authReason === 'share' ? 'Sign in to share this recipe.' : 'Sign in to save this recipe to your account and access it on your other devices.')}
              </div>
            )}
            {user ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <span style={{
                  fontSize: '11px', color: 'var(--smoke)', fontFamily: 'var(--font-ui)',
                  overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1,
                }}>{user.email}</span>
                <button onClick={signOut} style={{
                  padding: '4px 12px', minHeight: '44px', borderRadius: '8px', flexShrink: 0,
                  border: '1.5px solid var(--border)', background: 'transparent',
                  color: 'var(--smoke)', fontSize: '11px', cursor: 'pointer',
                  fontFamily: 'var(--font-ui)',
                }}>{tAuth('signOut')}</button>
              </div>
            ) : emailSent ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{
                  fontSize: '12px', color: 'var(--smoke)',
                  fontFamily: 'var(--font-ui)', fontStyle: 'italic',
                  textAlign: 'center', padding: '2px 0', lineHeight: 1.45,
                }}>
                  {tAuth('codeSent', { email: emailInput.trim() })}
                </div>
                <input
                  aria-label={tAuth('codePlaceholder')}
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  autoFocus
                  placeholder={tAuth('codePlaceholder')}
                  value={codeInput}
                  onChange={e => setCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  onKeyDown={e => e.key === 'Enter' && verifyEmailCode()}
                  style={{
                    width: '100%', padding: '8px', minHeight: '44px', borderRadius: '8px',
                    border: '1px solid var(--border)',
                    background: 'var(--cream)', color: 'var(--char)',
                    fontSize: '16px', fontFamily: 'var(--font-ui)', outline: 'none',
                    textAlign: 'center', letterSpacing: '0.3em',
                    fontVariantNumeric: 'tabular-nums', boxSizing: 'border-box',
                  }}
                />
                <button
                  onClick={verifyEmailCode}
                  disabled={authBusy || codeInput.length !== 6}
                  style={{
                    width: '100%', padding: '8px', minHeight: '44px', borderRadius: '8px',
                    background: 'var(--terra)', border: 'none',
                    color: '#fff', fontSize: '13px',
                    cursor: authBusy || codeInput.length !== 6 ? 'default' : 'pointer',
                    opacity: authBusy || codeInput.length !== 6 ? 0.45 : 1,
                    fontFamily: 'var(--font-ui)', fontWeight: 500,
                    transition: 'opacity .2s',
                  }}
                >{tAuth('verify')}</button>
                {authNote && (
                  <div style={{
                    fontSize: '11px', color: 'var(--smoke)',
                    fontFamily: 'var(--font-ui)', fontStyle: 'italic',
                    textAlign: 'center', lineHeight: 1.45,
                  }}>{tAuth(authNote)}</div>
                )}
                <button onClick={useAnotherEmail} style={{
                  width: '100%', padding: '4px', minHeight: '44px', borderRadius: '12px',
                  border: 'none', background: 'transparent',
                  color: 'var(--smoke)', fontSize: '12px',
                  cursor: 'pointer', fontFamily: 'var(--font-ui)', textAlign: 'center',
                }}>{tAuth('useAnotherEmail')}</button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <button onClick={signInWithGoogle} style={{
                  width: '100%', padding: '8px', minHeight: '44px', borderRadius: '12px',
                  border: '1.5px solid var(--border)',
                  background: 'var(--cream)', color: 'var(--char)',
                  fontSize: '13px', cursor: 'pointer', fontFamily: 'var(--font-ui)',
                  fontWeight: 500, textAlign: 'center',
                }}>{tAuth('google')}</button>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ flex: 1, height: '1px', background: 'var(--cream)' }} />
                  <span style={{ fontSize: '11px', color: 'var(--smoke)', fontFamily: 'var(--font-ui)' }}>{tAuth('or')}</span>
                  <div style={{ flex: 1, height: '1px', background: 'var(--cream)' }} />
                </div>
                {showEmailForm ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        type="email" aria-label={tAuth('emailPlaceholder')} placeholder={tAuth('emailPlaceholder')}
                        value={emailInput} onChange={e => setEmailInput(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && signInWithEmail()}
                        style={{
                          flex: 1, padding: '8px 8px', minHeight: '44px', borderRadius: '8px',
                          border: '1px solid var(--border)',
                          background: 'var(--cream)', color: 'var(--char)',
                          fontSize: '16px', fontFamily: 'var(--font-ui)', outline: 'none',
                          boxSizing: 'border-box', minWidth: 0,
                        }}
                      />
                      <button onClick={signInWithEmail} disabled={authBusy} style={{
                        padding: '8px 12px', minHeight: '44px', borderRadius: '8px', flexShrink: 0,
                        background: 'var(--terra)', border: 'none',
                        color: '#fff', fontSize: '12px',
                        cursor: authBusy ? 'default' : 'pointer',
                        opacity: authBusy ? 0.45 : 1,
                        fontFamily: 'var(--font-ui)', fontWeight: 500,
                        transition: 'opacity .2s',
                      }}>{tAuth('sendCode')}</button>
                      </div>
                    {authNote && (
                      <div style={{
                        fontSize: '11px', color: 'var(--smoke)',
                        fontFamily: 'var(--font-ui)', fontStyle: 'italic',
                        textAlign: 'center', lineHeight: 1.45,
                      }}>{tAuth(authNote)}</div>
                    )}
                  </div>
                ) : (
                  <button onClick={() => setShowEmailForm(true)} style={{
                    width: '100%', padding: '8px', minHeight: '44px', borderRadius: '12px',
                    border: '1.5px solid var(--border)',
                    background: 'transparent', color: 'var(--smoke)',
                    fontSize: '13px', cursor: 'pointer', fontFamily: 'var(--font-ui)',
                    textAlign: 'center',
                  }}>{tAuth('emailEntry')}</button>
                )}
              </div>
            )}
          </div>
          {/* The policies sit next to the place where an account is created. */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, paddingTop: 4, fontSize: 13 }}>
            <Link href={locale === 'fr' ? '/fr/privacy' : '/privacy'} onClick={() => { markPageBack(); setMenuOpen(false); }} style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, padding: '0 8px', color: 'var(--ash)', textDecoration: 'underline' }}>{locale === 'fr' ? 'Confidentialité' : 'Privacy'}</Link>
            <Link href={locale === 'fr' ? '/fr/terms' : '/terms'} onClick={() => { markPageBack(); setMenuOpen(false); }} style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, padding: '0 8px', color: 'var(--ash)', textDecoration: 'underline' }}>{locale === 'fr' ? 'Conditions d’utilisation' : 'Terms of service'}</Link>
          </div>

          </>}

        </div>
      </>,
      document.body
    )}

    <JournalEntrySheet
      key={viewingJournal?.id ?? 'none'}
      entry={viewingJournal}
      units={units}
      signedIn={!!user}
      onClose={() => setViewingJournal(null)}
      onBack={() => { setViewingJournal(null); if (journalFromLibrary) { setMenuOpen(true); setMenuPage('library'); } }}
      onChange={(id, next) => {
        setJournal(prev => next ? prev.map(row => row.id === id ? next : row) : prev.filter(row => row.id !== id));
        if (next) return;
        onJournalEntryRemoved?.(id);
        if (journalFromLibrary) { setMenuOpen(true); setMenuPage('library'); }
      }}
      removeAt={journalFromLibrary ? { menu: 'open:library' } : undefined}
      onResume={entry => onResumeJournalEntry?.(entry)}
      onResumeToppings={onResumeToppings}
      onRebake={entry => onRebakeJournalEntry?.(entry)}
      onSaveToAccount={user ? saveJournalEntryToAccount : undefined}
    />

    <SessionViewer
      event={viewingEvent}
      onClose={() => { setViewingEvent(null); setViewingEventShowShare(false); onShareSessionClose?.(); }}
      onResume={(ev) => { onResumeBakeEvent?.(ev); setViewingEvent(null); setViewingEventShowShare(false); }}
      onDelete={(id) => { setBakeEvents(prev => prev.filter(e => e.id !== id)); setViewingEvent(null); setViewingEventShowShare(false); }}
      onRename={(id, name) => {
        setBakeEvents(prev => prev.map(e => e.id === id ? { ...e, notes: name } : e));
      }}
      slots={eventSlots[viewingEvent?.id ?? ''] ?? []}
      defaultShowShare={viewingEventShowShare}
    />
    </>
  );
}
