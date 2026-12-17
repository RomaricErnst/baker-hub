import type { Metadata } from 'next';
import React from 'react';
import { pageMetadata } from '../../lib/siteMeta';
import { SitePage } from '../../components/site/SitePage';
import { Cta, GuideLinks, Sources } from '../../components/site/SiteBits';
import FlourBody from './content';

// Round 74: a public guide, server-rendered (no client-only content). Body and numbers: ./content.tsx.

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata(locale, '/flour-guide');
}

const SOURCES = {
  en: ['Mills’ own product pages and technical sheets (Caputo, Pasini, King Arthur and others), cited per value', 'Named specialist sources: importers’ sheets, books, specifications', 'Jeffrey Hamelman, Bread'],
  fr: ['Les pages produits et fiches techniques des moulins (Caputo, Pasini, King Arthur et d’autres), citées valeur par valeur', 'Sources spécialisées nommées : fiches d’importateurs, livres, cahiers des charges', 'Jeffrey Hamelman, Bread'],
};

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const fr = locale === 'fr';
  return (
    <SitePage locale={locale} slug="flour-guide"
      title={fr ? 'Choisir sa farine' : 'Choosing a flour'}
      subtitle={fr ? 'W, protéines, type et eau' : 'W, protein, type and water'}
      lead={fr ? 'L’eau suit le type de farine ; le temps de fermentation suit sa force. Voici comment Baker Hub lit une farine, et d’où viennent ses chiffres.' : 'The water follows the flour type; the fermentation time follows its strength. Here is how Baker Hub reads a flour, and where its figures come from.'}>
      <FlourBody fr={fr} />
      <Sources fr={fr} items={SOURCES[fr ? 'fr' : 'en']} />
      <Cta href={(fr ? '/fr' : '/') + '?make=pizza'}>{fr ? 'Planifier une fournée avec votre farine →' : 'Plan a bake with your flour →'}</Cta>
      <GuideLinks fr={fr} current="flour-guide" />
    </SitePage>
  );
}
