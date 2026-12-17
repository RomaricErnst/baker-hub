import React from 'react';
import Header from '../Header';
import PageBackLink from './PageBackLink';
import { CHAR, BORDER, SMOKE, small } from './SiteBits';
import type { GuideSlug } from '../../lib/siteMeta';

// The shell of every public page (round 74): the app's header with its Back (client), the title, the content, a
// way back at the end (client: history back when opened from the app) and the legal links. Server-rendered.

export function SitePage({ locale, slug, title, subtitle, lead, children }: {
  locale: string; slug: GuideSlug | 'about'; title: string; subtitle?: string; lead: React.ReactNode; children: React.ReactNode;
}) {
  const fr = locale === 'fr';
  const home = fr ? '/fr' : '/';
  return (
    <div data-site-page={slug} style={{ background: 'var(--cream)', minHeight: '100vh', paddingBottom: 'calc(48px + env(safe-area-inset-bottom, 0px))' }}>
      <div className="bh-existing-header"><Header hideActionBar backHref={home} /></div>
      <main lang={fr ? 'fr' : 'en'} style={{ maxWidth: '600px', margin: '0 auto', padding: '24px 16px' }}>
        <h1 style={{ fontFamily: 'var(--font-ui)', fontSize: '28px', fontWeight: 700, color: CHAR, margin: '0 0 4px', lineHeight: 1.2 }}>{title}</h1>
        {subtitle && <p style={{ ...small, margin: '0 0 12px' }}>{subtitle}</p>}
        <p style={{ fontFamily: 'var(--font-ui)', fontSize: '17px', lineHeight: 1.5, color: CHAR, margin: '0 0 20px' }}>{lead}</p>
        {children}
        <PageBackLink fr={fr} home={home} />
        <div style={{ borderTop: `1px solid ${BORDER}`, marginTop: '24px' }} />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', marginTop: '12px', flexWrap: 'wrap' }}>
          <a href={fr ? '/fr/about' : '/about'} style={{ ...small, color: SMOKE, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', minHeight: 44, padding: '0 8px' }}>{fr ? 'À propos' : 'About'}</a>
          <span aria-hidden="true" style={small}>·</span>
          <a href={fr ? '/fr/privacy' : '/privacy'} style={{ ...small, color: SMOKE, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', minHeight: 44, padding: '0 8px' }}>{fr ? 'Confidentialité' : 'Privacy'}</a>
          <span aria-hidden="true" style={small}>·</span>
          <a href={fr ? '/fr/terms' : '/terms'} style={{ ...small, color: SMOKE, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', minHeight: 44, padding: '0 8px' }}>{fr ? 'Conditions' : 'Terms'}</a>
        </div>
        <p style={{ ...small, textAlign: 'center', margin: '12px 0 0' }}>{fr ? 'Baker Hub Bêta' : 'Baker Hub Beta'}</p>
      </main>
    </div>
  );
}
