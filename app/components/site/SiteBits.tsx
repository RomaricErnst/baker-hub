// Public pages (round 74): About, How Baker Hub calculates and the five guides. Server-rendered: every word is in
// the HTML before any script runs, so a reader without JavaScript, a link preview and a search engine read the same
// page. The text pieces, with no hooks and no client code (tests render them in Node); the shell is SitePage.tsx.
// Present tense, no repository paths, every number the engines' own (tests/about-science.test.cjs,
// tests/round74.test.cjs).
import React from 'react';
import { SITE_GUIDES, guideHref, type GuideSlug } from '../../lib/siteMeta';

export const CHAR = '#2B2420';
export const ASH = '#3D3530';
export const SMOKE = '#6B635D';
export const TERRA = '#6B4423';
export const BORDER = '#E8E0D5';

export const bodyText: React.CSSProperties = { fontFamily: 'var(--font-ui)', fontSize: '15px', color: ASH, lineHeight: 1.65 };
export const small: React.CSSProperties = { fontFamily: 'var(--font-ui)', fontSize: '12px', color: SMOKE, letterSpacing: '.04em' };

export function P({ children }: { children: React.ReactNode }) {
  return <p style={{ margin: '0 0 12px', ...bodyText }}>{children}</p>;
}
export function B({ children }: { children: React.ReactNode }) {
  return <strong style={{ color: CHAR }}>{children}</strong>;
}
export function H2({ children, id }: { children: React.ReactNode; id?: string }) {
  return <h2 id={id} style={{ fontFamily: 'var(--font-ui)', fontSize: '18px', fontWeight: 650, color: CHAR, margin: '28px 0 10px', lineHeight: 1.3 }}>{children}</h2>;
}
/** A heading inside a first-level fold (round 75: the fold's own title is the h2). */
export function H3({ children, id }: { children: React.ReactNode; id?: string }) {
  return <h3 id={id} style={{ fontFamily: 'var(--font-ui)', fontSize: '16px', fontWeight: 650, color: CHAR, margin: '16px 0 8px', lineHeight: 1.3 }}>{children}</h3>;
}
export function Bullets({ items }: { items: React.ReactNode[] }) {
  return (
    <ul style={{ listStyle: 'none', padding: 0, margin: '4px 0 14px' }}>
      {items.map((item, i) => (
        <li key={i} style={{ borderLeft: `2px solid ${BORDER}`, paddingLeft: '12px', marginBottom: '8px', ...bodyText, fontSize: '14px', lineHeight: 1.55 }}>{item}</li>
      ))}
    </ul>
  );
}
/** A plain table that scrolls sideways inside its own box on a narrow phone, never the page. */
export function Table({ headers, rows, label }: { headers: string[]; rows: React.ReactNode[][]; label: string }) {
  const cell: React.CSSProperties = { padding: '8px 10px', borderTop: '1px solid #E0D8CC', verticalAlign: 'top', fontFamily: 'var(--font-ui)', fontSize: '14px', lineHeight: 1.45, color: CHAR, textAlign: 'left' };
  return (
    <div style={{ overflowX: 'auto', margin: '4px 0 14px' }}>
      <table aria-label={label} style={{ borderCollapse: 'collapse', width: '100%', fontVariantNumeric: 'tabular-nums' }}>
        <thead><tr>{headers.map(h => <th key={h} scope="col" style={{ ...cell, borderTop: 'none', fontSize: '12px', color: SMOKE, textTransform: 'uppercase', letterSpacing: '.06em', fontWeight: 500 }}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => j === 0 ? <th key={j} scope="row" style={{ ...cell, fontWeight: 500 }}>{c}</th> : <td key={j} style={cell}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
/** A section folded by the browser itself (details/summary): its text is in the page, open or closed. */
/** Round 75 (6): `heading`, a first-level fold whose title is the section's h2 (How Baker Hub calculates). */
export function Fold({ title, children, open = false, heading = false, id }: { title: string; children: React.ReactNode; open?: boolean; heading?: boolean; id?: string }) {
  return (
    <details className="bh-fold" open={open} id={id} data-site-fold={heading ? 'top' : undefined} style={{ borderTop: `1px solid ${BORDER}` }}>
      <summary style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: '44px', padding: heading ? '12px 0' : '10px 0', cursor: 'pointer', fontFamily: 'var(--font-ui)', fontSize: heading ? '17px' : '15px', fontWeight: heading ? 650 : 600, color: CHAR }}>
        {heading ? <h2 style={{ margin: 0, font: 'inherit', color: 'inherit' }}>{title}</h2> : <span>{title}</span>}
        {/* Round 75: one chevron, the shared `.bh-fold-chevron` one (the › beside it drew two). */}
        <span aria-hidden="true" className="bh-fold-chevron" style={{ display: 'inline-flex', marginLeft: '12px', flexShrink: 0 }} />
      </summary>
      <div style={{ paddingBottom: '16px', ...bodyText }}>{children}</div>
    </details>
  );
}
/** The one way into the app from a page: the page's single brown button. */
export function Cta({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <p style={{ margin: '24px 0 8px' }}>
      <a href={href} data-site-cta className="bh-primary" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '48px', padding: '12px 16px', borderRadius: '12px', background: TERRA, color: '#fff', fontFamily: 'var(--font-ui)', fontSize: '15px', fontWeight: 500, textDecoration: 'none', textAlign: 'center' }}>{children}</a>
    </p>
  );
}
export function InlineLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <a href={href} style={{ color: TERRA, textDecoration: 'underline', textUnderlineOffset: 3 }}>{children}</a>;
}
export function Sources({ fr, items, title, sub = false }: { fr: boolean; items: string[]; title?: string; sub?: boolean }) {
  const Heading = sub ? H3 : H2;
  return (
    <>
      <Heading>{title ?? (fr ? 'Sources' : 'Sources')}</Heading>
      <ul data-site-sources style={{ margin: '0 0 12px', paddingLeft: '18px', ...bodyText, fontSize: '14px' }}>
        {items.map(s => <li key={s} style={{ marginBottom: '4px' }}>{s}</li>)}
      </ul>
    </>
  );
}

/** Links to the other public pages: the page's own "more" list. */
export function GuideLinks({ fr, current, heading }: { fr: boolean; current?: GuideSlug | 'about'; heading?: string }) {
  const items = SITE_GUIDES.filter(g => g.slug !== current);
  return (
    <nav aria-label={heading ?? (fr ? 'Guides' : 'Guides')} data-site-guides style={{ margin: '28px 0 0' }}>
      <h2 style={{ fontFamily: 'var(--font-ui)', fontSize: '15px', fontWeight: 600, color: CHAR, margin: '0 0 6px' }}>{heading ?? (fr ? 'Les guides' : 'Guides')}</h2>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
        {items.map(g => (
          <li key={g.slug} style={{ borderTop: `1px solid ${BORDER}` }}>
            <a href={guideHref(fr ? 'fr' : 'en', g.slug)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: '44px', padding: '6px 0', color: CHAR, textDecoration: 'none', fontFamily: 'var(--font-ui)', fontSize: '15px' }}>
              <span>{fr ? g.fr : g.en}</span><span aria-hidden="true" style={{ color: TERRA }}>→</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

