'use client';
import Link from 'next/link';
import { pageBackClick } from '../../lib/pageBack';

/** The way back at the end of a public page: opened from the app, history back to the very screen the baker left;
 *  opened directly, home. Secondary style: the page's one brown button leads into the app. */
export default function PageBackLink({ fr, home }: { fr: boolean; home: string }) {
  return (
    <Link
      className="bh-page-back-end"
      href={home}
      onClick={pageBackClick}
      aria-label={fr ? 'Retour à Baker Hub' : 'Back to Baker Hub'}
      style={{
        marginTop: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
        padding: '12px 0', minHeight: '44px', borderRadius: '12px', border: '1px solid var(--border)',
        background: 'var(--warm)', color: 'var(--terra)', fontSize: '15px', fontWeight: 500,
        fontFamily: 'var(--font-ui)', textDecoration: 'none',
      }}
    >
      {fr ? '‹ Retour à Baker Hub' : '‹ Back to Baker Hub'}
    </Link>
  );
}
