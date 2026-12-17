import React from 'react';
import { P, B, H3, Bullets } from '../../components/site/SiteBits';
import { confidenceLine, HOT_KITCHEN_C, COOL_KITCHEN_C } from '../../utils/confidenceAdvice';
import { DEFAULT_WASTE_PCT } from '../../utils/doughAllowance';

// How Baker Hub calculates, the first level (round 75, item 6): the short version, then the folds' plain parts — what is
// calculated, what is estimated, how the models are checked. The science folds follow on the page (HowItWorksDetail.tsx).

const pct = (n: number, fr: boolean) => fr ? `${String(n).replace('.', ',')}\u202f%` : `${n}%`;

/** Round 75 (6): two or three sentences, read in twenty seconds. */
export function ShortVersion({ fr }: { fr: boolean }) {
  return fr
    ? <P>Votre recette s’adapte à votre farine, à votre matériel, à la température de votre cuisine et au temps dont vous disposez. Baker Hub calcule exactement les quantités et la température de l’eau, estime la fermentation avec des modèles ajustés sur des recettes et des mesures publiées, et vous dit quoi observer à chaque étape. Quand l’estimation et votre pâte ne sont pas d’accord, c’est la pâte qui décide.</P>
    : <P>Your recipe adapts to your flour, your equipment, your kitchen’s temperature and the time you have. Baker Hub calculates the amounts and the water temperature exactly, estimates how fermentation will progress with models fitted to published recipes and measurements, and tells you what to look for at each step. Where the estimate and your dough disagree, the dough decides.</P>;
}

export function Calculated({ fr }: { fr: boolean }) {
  const waste = pct(DEFAULT_WASTE_PCT, fr);
  if (fr) return (
    <>
      <H3>Ce que vous donnez, ce que vous obtenez</H3>
      <P>Vous donnez le style et la quantité, la température de votre cuisine, l’heure de cuisson et les moments où vous ne pouvez pas vous occuper de la pâte. Baker Hub rend la recette en grammes, la température de l’eau, et un planning où chaque étape manuelle a son heure, au quart d’heure (une pâte pétrie en plusieurs fois garde la minute de chaque pétrissée pour son pétrissage et ses rabats). Tout est calculé à rebours depuis l’heure de cuisson.</P>
      <H3>Ce qui est calculé exactement</H3>
      <Bullets items={[
        <>Les grammes, à partir des pourcentages du boulanger ; les étapes (poolish, biga ou levain, puis pâte finale) s’additionnent ingrédient par ingrédient pour former la pâte complète. Chaque fournée ajoute {waste} pour la pâte qui reste dans le bol, afin que le dernier pâton pèse autant que les autres (choix de Baker Hub).</>,
        <>La température de l’eau : un bilan d’énergie sur ce qui est vraiment dans le bol — farine, eau, préferment ou levain à sa propre température, chaleur du pétrissage et, si besoin, glace.</>,
        <>L’hydratation : une somme de couches visibles — le style, le four, la cuisine, le type de farine — jamais sous le minimum du style.</>,
        <>Le planning : chaque étape tient entre maintenant et la cuisson, hors de vos indisponibilités.</>,
      ]} />
    </>
  );
  return (
    <>
      <H3>What you give, what you get</H3>
      <P>You give the style and the quantity, your kitchen temperature, the bake time and the times you cannot touch the dough. Baker Hub returns the recipe in grams, the water temperature, and a plan with each hands-on step at its time, on the quarter hour (a dough mixed in several batches keeps each batch’s own minute for its mixing and folds). Everything is worked backwards from the bake time.</P>
      <H3>What is calculated exactly</H3>
      <Bullets items={[
        <>The grams, from baker’s percentages; the stages (poolish, biga or levain, then the final dough) add up to the whole dough ingredient by ingredient. Every bake adds {waste} for the dough left in the bowl, so the last ball weighs what the others do (Baker Hub’s choice).</>,
        <>The water temperature: an energy balance over what is actually in the bowl — flour, water, a preferment or levain at its own temperature, the heat of kneading and, when needed, ice.</>,
        <>The hydration: a sum of visible layers — the style, the oven, the kitchen, the flour type — never below the style’s floor.</>,
        <>The plan: every step fits between now and the bake, outside your busy times.</>,
      ]} />
    </>
  );
}

export function Estimated({ fr }: { fr: boolean }) {
  if (fr) return (
    <>
      <H3>Ce qui est estimé par des modèles</H3>
      <Bullets items={[
        <><B>La quantité de levure</B> : un seul modèle, ajusté sur des doses publiées, suit la température de la pâte heure par heure, frigo compris, et donne la dose pour les heures de votre planning.</>,
        <><B>Le pic du levain</B> et la fenêtre où il est prêt : estimés à partir de la température, du rafraîchi, du repos et de la maturité du levain.</>,
        <><B>Le froid et le réchauffage</B> : combien de temps une pâte met à refroidir au frigo et à revenir à la température de la cuisine.</>,
        <><B>La tolérance de la farine</B> : combien de fermentation elle supporte, selon son type ou son W quand il est publié.</>,
      ]} />
      <H3>Ce qui décide</H3>
      <P>La pâte. Les heures et les fenêtres sont des estimations ; chaque étape du guide donne le signe à observer — la pousse, le toucher, le test du doigt — et le planning se recale quand vous indiquez une autre heure.</P>
      <H3>Là où les modèles sont moins sûrs</H3>
      <P>Les cuisines à {HOT_KITCHEN_C}\u00a0°C ou plus, les cuisines sous {COOL_KITCHEN_C}\u00a0°C, la longue pousse au frigo et le poolish au frigo reposent sur moins de sources solides ; un levain dépend d’un bocal que le moteur ne voit pas. La recette le dit alors en un conseil, dans « Pourquoi cette recette ? » et sur l’étape concernée :</P>
      <Bullets items={(['warm', 'cool', 'fridge', 'poolishFridge', 'starter'] as const).map(k => confidenceLine(k, 'fr'))} />
    </>
  );
  return (
    <>
      <H3>What is estimated from models</H3>
      <Bullets items={[
        <><B>The yeast amount</B>: one model, fitted to published doses, follows the dough’s temperature hour by hour, the fridge included, and gives the dose for your plan’s hours.</>,
        <><B>The starter’s peak</B> and the window in which it counts as ready: estimated from the temperature, the feed ratio, the rest and the starter’s maturity.</>,
        <><B>Cooling and warming</B>: how long a dough takes to chill in the fridge and to come back to the kitchen’s temperature.</>,
        <><B>The flour’s tolerance</B>: how much fermentation it stands, from its type, or from its W when the mill publishes it.</>,
      ]} />
      <H3>What decides</H3>
      <P>The dough. Times and windows are estimates; each step of the guide gives the sign to look for — the rise, the feel, the poke — and the plan moves when you record a different time.</P>
      <H3>Where the models are less sure</H3>
      <P>Kitchens at {HOT_KITCHEN_C}\u00a0°C or warmer, kitchens below {COOL_KITCHEN_C}\u00a0°C, the long fridge hold and the fridge poolish rest on fewer strong sources; a levain depends on a jar the engine cannot see. The recipe then says so as advice, in “Why this recipe?” and on the step concerned:</P>
      <Bullets items={(['warm', 'cool', 'fridge', 'poolishFridge', 'starter'] as const).map(k => confidenceLine(k, 'en'))} />
    </>
  );
}

export function Checked({ fr }: { fr: boolean }) {
  if (fr) return (
    <>
      <P>Chaque chiffre de cette page est lu dans le code qui planifie votre fournée, et des tests automatiques le comparent au texte à chaque modification. Chaque changement du planificateur passe aussi sur de grands ensembles de plannings simulés — tous les styles, des cuisines fraîches aux cuisines chaudes, des délais courts et longs, avec et sans indisponibilités — pour vérifier qu’aucun planning ne gagne un conflit ou une étape la nuit. Ce sont des vérifications du moteur, pas des fournées : elles disent que le planning est cohérent, pas que la pâte sera bonne.</P>
      <P>La formule de la levure est aussi confrontée à des sources tenues à l’écart de son ajustement : sept lignées de sources, tirées au hasard, n’ont servi qu’à la vérifier. Le résultat, la méthode et les limites sont dans Le moteur de levure, sous La science et les équations.</P>
    </>
  );
  return (
    <>
      <P>Every number on this page is read from the code that plans your bake, and automated tests compare it with the text at every change. Each change to the planner also runs over large sets of simulated plans — every style, cool to hot kitchens, short and long windows, with and without busy times — to check that no plan gains a clash or a step in the night. These are checks of the engine, not bakes: they show that a plan is consistent, not that the dough will be good.</P>
      <P>The yeast formula is also checked against sources kept out of its fit: seven source lineages, drawn at random, were used only to test it. The result, the method and the limits are in The yeast engine, under The science and equations.</P>
    </>
  );
}
