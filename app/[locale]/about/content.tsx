import React from 'react';
import { P, B, H2, InlineLink, CHAR, SMOKE, TERRA } from '../../components/site/SiteBits';

// About Baker Hub (round 74, owner): who and why, short. The science lives on How Baker Hub calculates and the
// five guides; nothing here repeats them. Present tense, no repository paths (tests/about-science.test.cjs,
// tests/round74.test.cjs).

export const COPY = {
  en: {
    title: 'About Baker Hub',
    subtitle: 'Who builds it, and why',
    promise: 'Tell Baker Hub when you want to bake. It works backwards through your day and tells you when everything will be ready.',
  },
  fr: {
    title: 'À propos de Baker Hub',
    subtitle: 'Qui le construit, et pourquoi',
    promise: 'Dites à Baker Hub quand vous voulez enfourner. Il remonte le fil de votre journée et vous dit quand tout sera prêt.',
  },
};

function Contact({ fr }: { fr: boolean }) {
  return (
    <div style={{ background: 'rgba(43, 36, 32,0.04)', borderRadius: '16px', padding: '16px', margin: '12px 0 0' }}>
      <p style={{ margin: '0 0 4px', fontFamily: 'var(--font-ui)', fontSize: '14px', fontWeight: 600, color: CHAR }}>{fr ? 'Construit par Rom' : 'Built by Rom'}</p>
      <p style={{ margin: '0 0 12px' }}>
        <a href="mailto:rom@bakerhub.app" style={{ color: TERRA, fontFamily: 'var(--font-ui)', fontSize: '14px', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>rom@bakerhub.app</a>
      </p>
      <p style={{ margin: 0, fontFamily: 'var(--font-ui)', fontSize: '13px', color: SMOKE }}>
        {fr ? 'Baker Hub est un projet personnel — vos retours arrivent directement à la personne qui construit les moteurs.'
          : 'Baker Hub is a solo side project — feedback goes directly to the person who builds the engines.'}
      </p>
    </div>
  );
}

export default function AboutBody({ fr }: { fr: boolean }) {
  if (fr) return (
    <>
      <H2>Pourquoi Baker Hub existe</H2>
      <P>La plupart des recettes supposent que vous avez un après-midi libre, une cuisine à 20 °C, et rien d’autre à faire. La plupart d’entre nous n’ont rien de tout cela.</P>
      <P>Baker Hub est fait pour le boulanger amateur qui boulange autour de sa vie réelle — un emploi, un dîner en famille, une soirée pizza qui doit avoir lieu samedi à 19 h, pas quand la pâte sera enfin prête.</P>
      <H2>Comment ça marche</H2>
      <P>Vous répondez à quelques questions : ce que vous préparez, combien, la température de votre cuisine, l’heure de cuisson et vos indisponibilités. Baker Hub calcule à rebours depuis la cuisson : quand commencer, quelle quantité de levure ou de levain, la température de l’eau, et chaque étape manuelle à son heure. <B>Personnaliser ma recette</B> ouvre le four, la farine, le préferment et les quantités quand vous les voulez. Modifiez une réponse et tout ce qui suit se recalcule.</P>
      <H2>Ce à quoi il fait attention</H2>
      <P>Les grammes, la température de l’eau et l’arithmétique du planning sont calculés. La quantité de levure, le pic d’un levain et les durées de fermentation sont des estimations, issues de modèles ajustés sur des données publiées et dont les sources sont nommées dans <InlineLink href="/fr/how-it-works">Comment Baker Hub calcule</InlineLink>. Chaque fournée vous demande la température de votre cuisine sur son propre écran, car elle donne le rythme de tout le planning.</P>
      <P>Ces estimations ne mesurent pas votre pâte : son aspect, sa texture et sa pousse décident, et chaque étape dit quoi observer. Le jugement reste le vôtre.</P>
      <H2>Confidentialité</H2>
      <P>Ni mesure d’audience, ni publicité, ni suivi ; sans connexion, votre fournée reste sur cet appareil. <InlineLink href="/fr/privacy">Politique de confidentialité</InlineLink>.</P>
      <H2>Bêta et retours</H2>
      <P>Baker Hub est en bêta et des problèmes surviennent parfois. Si une quantité de levure semble incorrecte, si le planning ne convient pas, ou si quelque chose est confus — dites-le.</P>
      <Contact fr />
    </>
  );
  return (
    <>
      <H2>Why Baker Hub exists</H2>
      <P>Most baking recipes assume you have a free afternoon, a 20 °C kitchen, and nothing else to do. Most of us don’t.</P>
      <P>Baker Hub is for the home baker who bakes around real life — a day job, a family dinner, a pizza night that has to happen Saturday at 7pm, not whenever the dough feels ready.</P>
      <H2>How it works</H2>
      <P>You answer a few questions: what you’re making, how many, how warm your kitchen is, when it goes in the oven and when you are busy. Baker Hub works backwards from the bake: when to start, how much yeast or starter, the water temperature, and each hands-on step at its time. <B>Customize my bake</B> opens the oven, flour, preferment and amounts when you want them. Change any answer and everything after it recalculates.</P>
      <H2>What it is careful about</H2>
      <P>Grams, the water temperature and the plan’s arithmetic are calculated. The yeast amount, a starter’s peak and fermentation times are estimates, from models fitted to published data whose sources are named in <InlineLink href="/how-it-works">How Baker Hub calculates</InlineLink>. Every bake asks for your kitchen temperature on its own screen, because it sets the pace of the whole plan.</P>
      <P>These estimates do not measure your dough: its look, feel and rise decide, and each step says what to look for. The judgement stays yours.</P>
      <H2>Privacy</H2>
      <P>No analytics, no advertising, no tracking; without signing in, your bake stays on this device. <InlineLink href="/privacy">Privacy policy</InlineLink>.</P>
      <H2>Beta and feedback</H2>
      <P>Baker Hub is in beta and things occasionally break. If a yeast amount seems wrong, the plan doesn’t fit, or something is confusing — please say so.</P>
      <Contact fr={false} />
    </>
  );
}

