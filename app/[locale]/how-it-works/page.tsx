import type { Metadata } from 'next';
import React from 'react';
import { pageMetadata } from '../../lib/siteMeta';
import { SitePage } from '../../components/site/SitePage';
import { Cta, GuideLinks, Sources, Fold, H2 } from '../../components/site/SiteBits';
import { ShortVersion, Calculated, Estimated, Checked } from './summary';
import { ScienceFolds, UsingFolds, HowItWorksLimits } from './HowItWorksDetail';
import References from './references';

// How Baker Hub calculates (round 74; round 75, item 6): the short version, then five folds — what is calculated, what
// is estimated, how the models are checked, the science and equations, sources and references. Every fold is a native
// details element: its text is in the HTML, open or closed, for readers without JavaScript and for crawlers.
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
      subtitle={fr ? 'En bref d’abord ; le détail dans les volets en dessous' : 'The short version first; the detail in the sections below'}
      lead={fr ? 'Dites à Baker Hub quand vous voulez enfourner. Il remonte le fil de votre journée et vous dit quand tout sera prêt.'
        : 'Tell Baker Hub when you want to bake. It works backwards through your day and tells you when everything will be ready.'}>
      <H2 id="short-version">{fr ? 'En bref' : 'The short version'}</H2>
      <ShortVersion fr={fr} />
      <div data-how-folds style={{ borderBottom: '1px solid #E8E0D5', margin: '8px 0 0' }}>
        <Fold heading id="calculated" title={fr ? 'Ce qui est calculé' : 'What is calculated'}><Calculated fr={fr} /><UsingFolds locale={locale} /></Fold>
        <Fold heading id="estimated" title={fr ? 'Ce qui est estimé' : 'What is estimated'}><Estimated fr={fr} /><HowItWorksLimits locale={locale} /></Fold>
        <Fold heading id="checks" title={fr ? 'Comment nous vérifions nos modèles' : 'How we check our models'}><Checked fr={fr} /></Fold>
        <Fold heading id="science" title={fr ? 'La science et les équations' : 'The science and equations'}><ScienceFolds locale={locale} /></Fold>
        <Fold heading id="sources" title={fr ? 'Sources et références' : 'Sources and references'}><References fr={fr} /><Sources sub fr={fr} title={fr ? 'Les sources, en bref' : 'The sources in short'} items={SOURCES[fr ? 'fr' : 'en']} /></Fold>
      </div>
      {/* Round 84 (owner): the fridge-planning questions, moved here from the guide's fridge steps (one link there). */}
      <H2 id="changing-the-plan">{fr ? 'Modifier le planning' : 'Changing the plan'}</H2>
      <p style={{ margin: '0 0 4px', fontWeight: 600 }}>{fr ? 'Puis-je raccourcir ou prolonger le frigo ?' : 'Can I shorten or extend the fridge time?'}</p>
      <p style={{ margin: '0 0 12px' }}>{fr ? 'Modifier le repos au froid change la maturité et le goût. Revérifiez le planning et la pâte ; aucune durée maximale ne convient à toutes les recettes.' : 'Changing the cold rest can change readiness and flavour. Recheck the schedule and dough condition; there is no single maximum duration for every recipe.'}</p>
      <p style={{ margin: '0 0 4px', fontWeight: 600 }}>{fr ? 'Pas de place au frigo — puis-je rester à température ambiante ?' : 'No room in the fridge — can I stay at room temperature?'}</p>
      <p style={{ margin: '0 0 12px' }}>{fr ? 'Une fermentation ambiante nécessite un autre planning. Recalculez avant de changer de méthode ; les durées ne sont pas interchangeables.' : 'A room-temperature fermentation needs a different schedule. Recalculate before changing methods; do not substitute hours directly.'}</p>
      <Cta href={fr ? '/fr' : '/'}>{fr ? 'Planifier une fournée →' : 'Plan a bake →'}</Cta>
      <GuideLinks fr={fr} current="how-it-works" />
    </SitePage>
  );
}
