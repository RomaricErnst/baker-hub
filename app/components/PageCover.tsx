'use client';
// Round 145 (owner, 1 Jan 2027: "big change if this is the only way"): the photo is the top of the page and the title sits
// on it. One component for the guide's steps, the Recipe and the questions of the setup; a page without an exact photo
// (stepPhotos.ts) keeps its plain title.
import { useLayoutEffect, useRef, type ReactNode } from 'react';

const shown = (el: Element) => el.getClientRects().length > 0;
/** Anything a reader sees between the header and the photo (a notice, a card): the photo then stays under it. */
function covered(el: HTMLElement): boolean {
  for (let node: HTMLElement | null = el; node && !node.hasAttribute('data-navigation-page'); node = node.parentElement) {
    for (let before = node.previousElementSibling as HTMLElement | null; before; before = before.previousElementSibling as HTMLElement | null) {
      if (before.classList.contains('bh-header-stack') || before.classList.contains('bh-visually-hidden') || !shown(before)) continue;
      if (before.offsetHeight > 1 && getComputedStyle(before).position !== 'fixed' && before.innerText?.trim()) return true;
    }
  }
  return false;
}
/** Where the photo and the header stand: under a see-through header at the top, a plain one once the title reaches it. */
export function syncCover() {
  const root = document.documentElement;
  const el = [...document.querySelectorAll<HTMLElement>('.bh-cover')].find(shown);
  const header = document.querySelector<HTMLElement>('.bh-header-stack');
  if (!el || !header || window.innerWidth >= 768 || covered(el)) { if (el) { el.style.marginTop = ''; el.style.removeProperty('--bh-cover-head'); } delete root.dataset.cover; return; }
  const top = el.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(el).marginTop) || 0);
  const margin = `${-Math.round(top)}px`;
  if (el.style.marginTop !== margin) el.style.marginTop = margin;
  // Round 158 (the owner's iPhone): an installed app's header is taller than 92 px with the status bar above it, and covered the
  // title's first line. The words start under the header's own height, whatever it is.
  const room = `${header.offsetHeight}px`;
  if (el.style.getPropertyValue('--bh-cover-head') !== room) el.style.setProperty('--bh-cover-head', room);
  const title = (el.querySelector('.bh-page-title') ?? el).getBoundingClientRect().top;
  root.dataset.cover = el.hasAttribute('data-cover-plain') ? 'plain' : title < header.offsetHeight + 4 ? 'past' : 'top';
}

export default function PageCover({ src, kind, children }: { /** None: a plain sand band with the title, so the page keeps the family look. */ src: string | null; kind: 'step' | 'recipe' | 'ask' | 'time'; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { syncCover(); });
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    // On the next frame: a photo sized inside the observer's own turn is a page error in Safari (round 95's lesson).
    let frame = 0;
    const fit = () => {
      frame = 0; syncCover();
      // Round 134: on a short page the photo takes the room left above the bottom bar; set once, so opening Tips never resizes it.
      if (!src || el.style.minHeight || !el.offsetHeight || window.innerWidth >= 768 || (kind !== 'step' && kind !== 'ask')) return;
      const bar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bh-bottom-bar')) || 88;
      const parts = kind === 'step' ? [...document.querySelectorAll('section[data-guide-step]')] : [...(el.parentElement?.children ?? [])].filter(c => !c.classList.contains('bh-step-action-slot'));
      const end = Math.max(0, ...parts.filter(shown).map(p => p.getBoundingClientRect().bottom)) + window.scrollY;
      const free = window.innerHeight - bar - end - 16;
      el.style.minHeight = `${Math.round(free > 16 ? Math.min(el.offsetHeight + free, window.innerHeight * (kind === 'ask' ? .5 : .44)) : el.offsetHeight)}px`;
    };
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => { frame ||= requestAnimationFrame(fit); });
    watch?.observe(el);
    window.addEventListener('scroll', syncCover, { passive: true });
    window.addEventListener('resize', syncCover, { passive: true });
    return () => { cancelAnimationFrame(frame); watch?.disconnect(); window.removeEventListener('scroll', syncCover); window.removeEventListener('resize', syncCover); delete document.documentElement.dataset.cover; };
  }, [src, kind]);
  return <div ref={box} className="bh-cover" data-cover-kind={kind} data-cover-plain={src ? undefined : ''} data-step-photo={src && kind === 'step' ? '' : undefined} data-recipe-photo={kind === 'recipe' ? '' : undefined}>
    {src && <img key={src} src={src} alt="" decoding="async" />}<div className="bh-cover-words">{children}</div></div>;
}
