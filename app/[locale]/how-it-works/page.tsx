import type { Metadata } from 'next';
import React from 'react';
import { pageMetadata } from '../../lib/siteMeta';
import { SitePage } from '../../components/site/SitePage';
import { Cta, GuideLinks, Sources } from '../../components/site/SiteBits';
import Summary from './summary';
import HowItWorksDetail, { HowItWorksLimits } from './HowItWorksDetail';

// How Baker Hub calculates (round 74): the plain summary first (what is calculated, what is estimated, what
// decides), then what the models leave out, then every equation and table folded below. Server-rendered.
// Numbers: tests/about-science.test.cjs and tests/round74.test.cjs.

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata(locale, '/how-it-works');
}

const SOURCES = {
  en: [
  'Modernist Pizza and Modernist Bread (Myhrvold, Migoya)',
  'Jeffrey Hamelman, Bread',
  'Pizza Napoletana TSG specification, Regulation (EU) No 97/2010',
  'Salvadó et al. 2011 (yeast growth and temperature); Rosso’s cardinal temperature model',
  'Craig’s levain regression (pizzamaking.com); The Sourdough Journey',
  'Giorilli and Zaghini on biga; Grands Moulins de Paris',
  'King Arthur Baking; The Perfect Loaf; Weekend Bakery',
],
  fr: ['Modernist Pizza et Modernist Bread (Myhrvold, Migoya)', 'Jeffrey Hamelman, Bread', 'Cahier des charges de la Pizza Napoletana STG, règlement (UE) n° 97/2010', 'Salvadó et al. 2011 (croissance de la levure et température) ; le modèle des températures cardinales de Rosso', 'La régression de Craig sur le levain (pizzamaking.com) ; The Sourdough Journey', 'Giorilli et Zaghini sur la biga ; Grands Moulins de Paris', 'King Arthur Baking ; The Perfect Loaf ; Weekend Bakery'],
};

export default async function HowItWorksPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const fr = locale === 'fr';
  return (
    <SitePage locale={locale} slug="how-it-works"
      title={fr ? 'Comment Baker Hub calcule' : 'How Baker Hub calculates'}
      subtitle={fr ? 'Le résumé d’abord ; chaque équation et chaque tableau en dessous' : 'The plain summary first; every equation and table below it'}
      lead={fr ? 'Dites à Baker Hub quand vous voulez manger et quand vous n’êtes pas disponible ; il calcule à rebours l’heure de commencer la pâte, les quantités et chaque étape.'
        : 'Tell Baker Hub when you want to eat and when you are busy; it works backwards to the time to start the dough, the amounts and each step.'}>
      <Summary fr={fr} />
      <HowItWorksLimits locale={locale} />
      <HowItWorksDetail locale={locale} />
      <Sources fr={fr} items={SOURCES[fr ? 'fr' : 'en']} />
      <Cta href={fr ? '/fr' : '/'}>{fr ? 'Planifier une fournée →' : 'Plan a bake →'}</Cta>
      <GuideLinks fr={fr} current="how-it-works" />
    </SitePage>
  );
}
