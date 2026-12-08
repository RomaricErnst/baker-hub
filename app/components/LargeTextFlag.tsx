'use client';
import { useEffect } from 'react';

// Round 55 (Sydney, text at 140 %): one flag for a reader's larger text (the system's text size, or the browser's), read
// from a 16 px probe as laid out. With it, labels that are one line at normal size may take a second line
// (`html.bh-large-text` in globals.css; FitCta allows one more line), so nothing is cut or pushed off screen.
export function largeTextNow(): boolean {
  if (typeof document === 'undefined' || !document.body) return false;
  const probe = document.createElement('span');
  probe.style.cssText = 'position:absolute;visibility:hidden;font-size:16px;line-height:1;pointer-events:none';
  probe.textContent = 'M';
  document.body.appendChild(probe);
  const px = parseFloat(getComputedStyle(probe).fontSize) || 16;
  probe.remove();
  return px > 17.5;
}
export default function LargeTextFlag() {
  useEffect(() => {
    const apply = () => document.documentElement.classList.toggle('bh-large-text', largeTextNow());
    apply();
    window.addEventListener('resize', apply);
    return () => window.removeEventListener('resize', apply);
  }, []);
  return null;
}
