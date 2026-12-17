import type { Metadata } from 'next';
import React from 'react';
import { pageMetadata } from '../../lib/siteMeta';
import { SitePage } from '../../components/site/SitePage';
import { Cta, GuideLinks, Sources } from '../../components/site/SiteBits';
import SourdoughBody from './content';

// Round 74: a public guide, server-rendered (no client-only content). Body and numbers: ./content.tsx.

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata(locale, '/sourdough');
}

const SOURCES = {
  en: ['Craig’s levain regression (pizzamaking.com)', 'The Sourdough Journey', 'The Perfect Loaf; Weekend Bakery', 'Jeffrey Hamelman, Bread'],
  fr: ['La régression de Craig sur le levain (pizzamaking.com)', 'The Sourdough Journey', 'The Perfect Loaf ; Weekend Bakery', 'Jeffrey Hamelman, Bread'],
};

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const fr = locale === 'fr';
  return (
    <SitePage locale={locale} slug="sourdough"
      title={fr ? 'Planifier une fournée au levain' : 'Planning a sourdough bake'}
      subtitle={fr ? 'Rafraîchis, maturité et levain' : 'Starter feeds, readiness and the levain'}
      lead={fr ? 'Un levain n’a pas d’horloge fixe. Baker Hub estime quand le vôtre culminera et planifie les rafraîchis à rebours depuis votre cuisson.' : 'A starter keeps no fixed clock. Baker Hub estimates when yours will peak and plans the feeds backwards from your bake.'}>
      <SourdoughBody fr={fr} />
      <Sources fr={fr} items={SOURCES[fr ? 'fr' : 'en']} />
      <Cta href={(fr ? '/fr' : '/') + '?make=bread&style=pain_levain'}>{fr ? 'Planifier un pain au levain →' : 'Plan a sourdough loaf →'}</Cta>
      <GuideLinks fr={fr} current="sourdough" />
    </SitePage>
  );
}
