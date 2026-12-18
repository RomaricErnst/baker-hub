import type { Metadata } from 'next';
import React from 'react';
import { pageMetadata } from '../../lib/siteMeta';
import { SitePage } from '../../components/site/SitePage';
import { Cta, GuideLinks, Sources } from '../../components/site/SiteBits';
import PrefermentBody from './content';

// Round 74: a public guide, server-rendered (no client-only content). Body and numbers: ./content.tsx.

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata(locale, '/biga-and-poolish');
}

const SOURCES = {
  en: ['Modernist Pizza and Modernist Bread (Myhrvold, Migoya)', 'Giorilli’s classic biga (as published by Dissapore and GialloZafferano)', 'Zaghini, “Le 10 regole” of the biga (Scatti di Gusto)', 'Michel Suas, Advanced Bread and Pastry', 'The Dough Formula; fond.kitchen on poolish ripeness', 'Andrew Janjigian, “The Dough Before the Dough” (Wordloaf)', 'Andris Lagsdin, “Is Poolish Overrated?” (Baking Steel)', 'Weekend Bakery, Poolish & biga', 'Ken Forkish and Modernist Pizza, as quoted by Ooni (“Biga vs. Poolish”)'],
  fr: ['Modernist Pizza et Modernist Bread (Myhrvold, Migoya)', 'La biga classique de Giorilli (publiée par Dissapore et GialloZafferano)', 'Zaghini, « Le 10 regole » de la biga (Scatti di Gusto)', 'Michel Suas, Advanced Bread and Pastry', 'The Dough Formula ; fond.kitchen sur la maturité du poolish', 'Andrew Janjigian, « The Dough Before the Dough » (Wordloaf)', 'Andris Lagsdin, « Is Poolish Overrated? » (Baking Steel)', 'Weekend Bakery, Poolish & biga', 'Ken Forkish et Modernist Pizza, cités par Ooni (« Biga vs. Poolish »)'],
};

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const fr = locale === 'fr';
  return (
    <SitePage locale={locale} slug="biga-and-poolish"
      title={fr ? 'Biga et poolish' : 'Biga and poolish'}
      subtitle={fr ? 'Quand les préparer, où ils fermentent, combien de levure' : 'When to make them, where they ferment, how much yeast'}
      lead={fr ? 'Un préferment avance une partie de la fermentation avant le pétrissage. Baker Hub le planifie pour qu’il soit à point quand vous commencez la pâte.' : 'A preferment moves part of the fermentation ahead of the mix. Baker Hub times it so it is ripe when you start the dough.'}>
      <PrefermentBody fr={fr} />
      <Sources fr={fr} items={SOURCES[fr ? 'fr' : 'en']} />
      <Cta href={(fr ? '/fr' : '/') + '?make=pizza'}>{fr ? 'Planifier une fournée de pizzas →' : 'Plan a pizza bake →'}</Cta>
      <GuideLinks fr={fr} current="biga-and-poolish" />
    </SitePage>
  );
}
