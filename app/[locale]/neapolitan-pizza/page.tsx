import type { Metadata } from 'next';
import React from 'react';
import { pageMetadata } from '../../lib/siteMeta';
import { SitePage } from '../../components/site/SitePage';
import { Cta, GuideLinks, Sources } from '../../components/site/SiteBits';
import NeapolitanBody from './content';

// Round 74: a public guide, server-rendered (no client-only content). Body and numbers: ./content.tsx.

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata(locale, '/neapolitan-pizza');
}

const SOURCES = {
  en: ['Pizza Napoletana TSG specification, Regulation (EU) No 97/2010', 'Modernist Pizza (Myhrvold, Migoya): cold-proofed balls tempered to 13 °C', 'Tom Lehmann on dough ball temperature', 'Gozney and Scatti di Gusto on the contemporary canotto'],
  fr: ['Cahier des charges de la Pizza Napoletana STG, règlement (UE) n° 97/2010', 'Modernist Pizza (Myhrvold, Migoya) : pâtons sortis du froid amenés à 13 °C', 'Tom Lehmann sur la température des pâtons', 'Gozney et Scatti di Gusto sur la napolitaine contemporaine (canotto)'],
};

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const fr = locale === 'fr';
  return (
    <SitePage locale={locale} slug="neapolitan-pizza"
      title={fr ? 'La pizza napolitaine à la maison' : 'Neapolitan pizza at home'}
      subtitle={fr ? 'Classique et contemporaine, de Naples au four de la maison' : 'Classic and contemporary, from Naples to a home oven'}
      lead={fr ? 'La référence de Naples, ce que change un four domestique, et comment Baker Hub planifie la pâte autour de votre journée.' : 'The Naples reference, what a home oven changes, and how Baker Hub plans the dough around your day.'}>
      <NeapolitanBody fr={fr} />
      <Sources fr={fr} items={SOURCES[fr ? 'fr' : 'en']} />
      <Cta href={(fr ? '/fr' : '/') + '?make=pizza&style=neapolitan'}>{fr ? 'Planifier une napolitaine →' : 'Plan a Neapolitan bake →'}</Cta>
      <GuideLinks fr={fr} current="neapolitan-pizza" />
    </SitePage>
  );
}
