import type { Metadata } from 'next';
import React from 'react';
import { pageMetadata } from '../../lib/siteMeta';
import { SitePage } from '../../components/site/SitePage';
import { Cta, GuideLinks, Sources } from '../../components/site/SiteBits';
import PartyBody from './content';

// Round 74: a public guide, server-rendered (no client-only content). Body and numbers: ./content.tsx.

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata(locale, '/pizza-party');
}

const SOURCES = {
  en: ['King Arthur Baking, loading pizza on baking paper', 'Reynolds, baking paper rated to about 220 °C'],
  fr: ['King Arthur Baking, enfourner une pizza sur papier cuisson', 'Reynolds : papier cuisson prévu pour environ 220 °C'],
};

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const fr = locale === 'fr';
  return (
    <SitePage locale={locale} slug="pizza-party"
      title={fr ? 'Organiser une soirée pizza' : 'Hosting a pizza party'}
      subtitle={fr ? 'Garnitures, courses, préparation, ordre et rythme de cuisson' : 'Toppings, shopping, prep, bake order and pace'}
      lead={fr ? 'La pâte est planifiée ; la soirée autour peut l’être aussi, des garnitures à la dernière pizza sortie du four.' : 'The dough is planned; the evening around it can be too, from the toppings to the last pizza out of the oven.'}>
      <PartyBody fr={fr} />
      <Sources fr={fr} items={SOURCES[fr ? 'fr' : 'en']} />
      <Cta href={(fr ? '/fr' : '/') + '?make=pizza'}>{fr ? 'Organiser une soirée pizza →' : 'Plan a pizza party →'}</Cta>
      <GuideLinks fr={fr} current="pizza-party" />
    </SitePage>
  );
}
