import type { Metadata } from 'next';
import React from 'react';
import { pageMetadata } from '../../lib/siteMeta';
import { SitePage } from '../../components/site/SitePage';
import { Cta, GuideLinks } from '../../components/site/SiteBits';
import AboutBody, { COPY } from './content';

// About Baker Hub (round 74, owner): who and why, short; server-rendered. Text: ./content.tsx.

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata(locale, '/about');
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const fr = locale === 'fr';
  const c = COPY[fr ? 'fr' : 'en'];
  return (
    <SitePage locale={locale} slug="about" title={c.title} subtitle={c.subtitle} lead={c.promise}>
      <AboutBody fr={fr} />
      <GuideLinks fr={fr} current="about" heading={fr ? 'Pour aller plus loin' : 'Read more'} />
      <Cta href={fr ? '/fr' : '/'}>{fr ? 'Planifier une fournée →' : 'Plan a bake →'}</Cta>
    </SitePage>
  );
}
