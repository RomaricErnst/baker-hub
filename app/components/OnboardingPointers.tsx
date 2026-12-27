'use client';
// Round 61h (owner, 14 Dec, option B): one-time pointers anchored on the real controls (see app/utils/pointers.ts).
// A small callout with an arrow and one sentence, "Got it" / « Compris ». It never takes a tap but its own button
// (pointer-events), never takes focus, waits while a sheet or dialog is open or the keyboard is up, and is announced
// through a polite live region that is always on the page.
import { useEffect, useRef, useState } from 'react';
import { LEGACY_CONTROLS_HINT_KEY, POINTERS_KEY, POINTER_ORDER, POINTER_SUBJECT, POINTER_TEXT, nextPointer, placePointer, readSeenPointers, writeSeenPointers, type PointerId, type PointerPlace, type Rect } from '../utils/pointers';

const visible = (el: Element | null): el is HTMLElement => !!el && el.getClientRects().length > 0 && (el as HTMLElement).getBoundingClientRect().width > 0;
const firstVisible = (selector: string) => Array.from(document.querySelectorAll(selector)).find(visible) ?? null;

/** The control a pointer aims at: the rect the callout keeps clear of, and the x it points to. */
function anchorFor(id: PointerId): { rect: Rect; aimX: number } | null {
  const box = (el: Element) => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; };
  if (id === 'bar') {
    const trigger = firstVisible('.bh-bake-navigator-trigger'); if (!trigger) return null;
    const bar = trigger.closest('.bh-bake-navigator') ?? trigger;
    const t = box(trigger); return { rect: box(bar), aimX: t.left + Math.min(t.width / 2, 64) };
  }
  if (id === 'button') {
    const button = firstVisible('.bh-step-actions [data-prep-next]:not([data-preview-next]), .bh-step-actions [data-to-oven], .bh-step-actions [data-prep-fillings], .bh-step-actions [data-step-done-bar]');
    if (!button) return null; const r = box(button); return { rect: r, aimX: r.left + r.width / 2 };
  }
  const tick = firstVisible('section[data-direct-step] [data-strip-now]:not([data-strip-now-before])') /* round 114: the strip is on the step's page */; if (!tick) return null;
  const strip = tick.closest('[data-bake-strip]') ?? tick; const k = box(tick);
  return { rect: box(strip), aimX: k.left + k.width / 2 };
}
// Round 108: what a callout never lies over: a title or anything that takes a tap.
const KEEP_CLEAR = 'h1, h2, button, a[href], input, select, textarea, summary, label, [role="button"], [role="checkbox"], [role="tab"]';
function coversControl(place: PointerPlace, height: number): boolean {
  const top = place.side === 'below' ? place.top! : window.innerHeight - place.bottom! - height;
  const box = { left: place.left, right: place.left + place.width, top, bottom: top + height };
  return Array.from(document.querySelectorAll(KEEP_CLEAR)).some(el => {
    if (el.closest('[data-pointer]') || !visible(el)) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) return false; // visually hidden text
    return r.left < box.right && r.right > box.left && r.top < box.bottom && r.bottom > box.top;
  });
}
/** Its place clear of titles and controls: the usual side, else the other one (round 114: a step's strip has its title right
 *  under it and the photo, which takes no tap, above). Null when neither is clear. */
function clearPlace(a: { rect: Rect; aimX: number }, height: number): PointerPlace | null {
  const usual = placePointer(a.rect, window.innerWidth, window.innerHeight, { aimX: a.aimX });
  if (!coversControl(usual, height)) return usual;
  const other = placePointer(a.rect, window.innerWidth, window.innerHeight, { aimX: a.aimX, side: usual.side === 'below' ? 'above' : 'below' });
  return coversControl(other, height) ? null : other;
}
const ASKING_CARD = '.bh-start-status, [data-rescue], [data-late-done]';
const inView = (r: Rect) => r.width > 0 && r.top >= 0 && r.top + r.height <= window.innerHeight;
function pageBusy(keyboardOpen: boolean) {
  if (keyboardOpen) return true;
  const vv = window.visualViewport; if (vv && vv.height < window.innerHeight - 120) return true;
  const a = document.activeElement as HTMLElement | null;
  if (a && (a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || (a.tagName === 'INPUT' && !['checkbox', 'radio', 'button', 'submit'].includes((a as HTMLInputElement).type)) || a.isContentEditable)) return true;
  if (Array.from(document.querySelectorAll('[role="dialog"], [role="alertdialog"], [aria-modal="true"]')).some(visible)) return true;
  // Round 110 (1.4): nor while a card that asks or offers something is on screen (the late-step question, the rescue
  // card: its first sentence is plain text, so `coversControl` let the callout lie over it).
  return Array.from(document.querySelectorAll(ASKING_CARD)).some(el => { if (!visible(el)) return false; const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight; });
}

export default function OnboardingPointers({ fr, keyboardOpen, wanted }: { fr: boolean; keyboardOpen: boolean; wanted: Partial<Record<PointerId, boolean>> }) {
  const [current, setCurrent] = useState<PointerId | null>(null);
  const [place, setPlace] = useState<PointerPlace | null>(null);
  const seen = useRef<Set<PointerId> | null>(null);
  const since = useRef<Partial<Record<PointerId, number>>>({});
  const lastEnd = useRef(0);
  const shownThisVisit = useRef(false); // round 108: one pointer per visit
  const node = useRef<HTMLDivElement>(null);
  const live = useRef({ wanted, keyboardOpen, current });
  live.current = { wanted, keyboardOpen, current };

  useEffect(() => {
    if (!seen.current) { let raw: string | null = null, legacy: string | null = null; try { raw = localStorage.getItem(POINTERS_KEY); legacy = localStorage.getItem(LEGACY_CONTROLS_HINT_KEY); } catch {} seen.current = readSeenPointers(raw, legacy); }
    const tick = () => {
      const { wanted: w, keyboardOpen: kb, current: cur } = live.current;
      const all = seen.current!;
      const now = Date.now();
      if (cur) {
        if (!w[cur]) { setCurrent(null); setPlace(null); lastEnd.current = now; return; }
        const a = anchorFor(cur);
        if (!a || !inView(a.rect) || pageBusy(kb)) { setPlace(p => p ? null : p); return; }
        const next = clearPlace(a, node.current?.offsetHeight || 64);
        if (!next) { setPlace(p => p ? null : p); return; }
        setPlace(p => p && p.left === next.left && p.top === next.top && p.bottom === next.bottom && p.arrowX === next.arrowX && p.width === next.width ? p : next);
        return;
      }
      if (shownThisVisit.current || POINTER_ORDER.every(id => all.has(id))) return;
      // A pointer waits until its control has been on screen, still, for a moment (never during a page change).
      const ready: Partial<Record<PointerId, boolean>> = {};
      for (const id of POINTER_ORDER) {
        const a = w[id] && !all.has(id) ? anchorFor(id) : null;
        if (a && inView(a.rect) && !!clearPlace(a, 64)) { since.current[id] ??= now; ready[id] = now - since.current[id]! >= 700; } else delete since.current[id];
      }
      if (now - lastEnd.current < 600 || pageBusy(kb)) return;
      const id = nextPointer(ready, all);
      if (!id) return;
      all.add(id); shownThisVisit.current = true;
      try { localStorage.setItem(POINTERS_KEY, writeSeenPointers(all)); } catch {}
      setCurrent(id);
    };
    tick();
    const timer = window.setInterval(tick, 250);
    window.addEventListener('scroll', tick, { passive: true });
    window.addEventListener('resize', tick);
    return () => { window.clearInterval(timer); window.removeEventListener('scroll', tick); window.removeEventListener('resize', tick); };
  }, []);

  const dismiss = () => { setCurrent(null); setPlace(null); lastEnd.current = Date.now(); };
  const shown = current && place;
  const text = current ? POINTER_TEXT[current][fr ? 'fr' : 'en'] : '';
  const textId = current ? `bh-pointer-text-${current}` : undefined;
  // Owner, 14 Dec: dark so it is not missed: char ground and arrow, cream text (12.8:1), the button in --terra-on-dark
  // (5.2:1 on --char; dark surfaces only), a text button.
  const edge = '1px solid var(--char)';
  return <div data-pointer-live aria-live="polite">
    {shown && <div ref={node} data-pointer={current} role="note" aria-labelledby={textId} aria-roledescription={fr ? 'astuce' : 'tip'} className="bh-pointer"
      style={{ position: 'fixed', zIndex: 900, left: place.left, width: place.width, ...(place.side === 'below' ? { top: place.top } : { bottom: place.bottom }), boxSizing: 'border-box',
        pointerEvents: 'none', display: 'flex', alignItems: 'center', gap: 8, padding: '4px 4px 4px 12px', background: 'var(--char)', border: edge, borderRadius: 12, boxShadow: '0 4px 16px rgba(43,36,32,0.24)',
        fontSize: 14, lineHeight: 1.35, color: 'var(--cream)' }}>
      <span aria-hidden="true" style={{ position: 'absolute', left: place.arrowX - 6, width: 12, height: 12, background: 'var(--char)', transform: 'rotate(45deg)',
        ...(place.side === 'below' ? { top: -7, borderTop: edge, borderLeft: edge } : { bottom: -7, borderBottom: edge, borderRight: edge }) }} />
      <p id={textId} style={{ margin: 0, flex: '1 1 auto', minWidth: 0 }}><span className="bh-visually-hidden">{POINTER_SUBJECT[current][fr ? 'fr' : 'en']}: </span>{text}</p>
      <button type="button" data-pointer-ok onClick={dismiss}
        style={{ pointerEvents: 'auto', flex: '0 0 auto', minHeight: 44, minWidth: 44, padding: '0 10px', border: 0, background: 'transparent', font: 'inherit', fontSize: 14, fontWeight: 600, color: 'var(--terra-on-dark)', cursor: 'pointer', whiteSpace: 'nowrap' }}>{fr ? 'Compris' : 'Got it'}</button>
    </div>}
  </div>;
}
