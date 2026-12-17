import React from 'react';
import { P, B, H2, Bullets } from '../../components/site/SiteBits';
import { DEFAULT_WASTE_PCT } from '../../utils/doughAllowance';

// How Baker Hub calculates, the plain summary (round 74): what is calculated, what is estimated, what decides,
// how the engines are checked. The detail follows on the page (HowItWorksDetail.tsx).

const pct = (n: number, fr: boolean) => fr ? `${String(n).replace('.', ',')}\u202f%` : `${n}%`;

export default function Summary({ fr }: { fr: boolean }) {
  const waste = pct(DEFAULT_WASTE_PCT, fr);
  if (fr) return (
    <>
      <H2>Ce que vous donnez, ce que vous obtenez</H2>
      <P>Vous donnez le style et la quantité, la température de votre cuisine, l’heure de cuisson et les moments où vous ne pouvez pas vous occuper de la pâte. Baker Hub rend la recette en grammes, la température de l’eau, et un planning où chaque étape manuelle a son heure, au quart d’heure près. Tout est calculé à rebours depuis l’heure de cuisson.</P>
      <H2>Ce qui est calculé exactement</H2>
      <Bullets items={[
        <>Les grammes, à partir des pourcentages du boulanger ; les étapes (poolish, biga ou levain, puis pâte finale) s’additionnent ingrédient par ingrédient pour former la pâte complète. Chaque fournée ajoute {waste} pour la pâte qui reste dans le bol, afin que le dernier pâton pèse autant que les autres.</>,
        <>La température de l’eau : un bilan d’énergie sur ce qui est vraiment dans le bol — farine, eau, préferment ou levain à sa propre température, chaleur du pétrissage et, si besoin, glace.</>,
        <>L’hydratation : une somme de couches visibles — le style, le four, la cuisine, le type de farine — jamais sous le minimum du style.</>,
        <>Le planning : chaque étape tient entre maintenant et la cuisson, hors de vos indisponibilités.</>,
      ]} />
      <H2>Ce qui est estimé par des modèles</H2>
      <Bullets items={[
        <><B>La quantité de levure</B> : un seul modèle, ajusté sur des doses publiées, suit la température de la pâte heure par heure, frigo compris, et donne la dose pour les heures de votre planning.</>,
        <><B>Le pic du levain</B> et la fenêtre où il est prêt : estimés à partir de la température, du rafraîchi, du repos et de la maturité du levain.</>,
        <><B>Le froid et le réchauffage</B> : combien de temps une pâte met à refroidir au frigo et à revenir à la température de la cuisine.</>,
        <><B>La tolérance de la farine</B> : combien de fermentation elle supporte, selon son type ou son W quand il est publié.</>,
      ]} />
      <H2>Ce qui décide</H2>
      <P>La pâte. Les heures et les fenêtres sont des estimations ; chaque étape du guide donne le signe à observer — la pousse, le toucher, le test du doigt — et le planning se recale quand vous indiquez une autre heure.</P>
      <H2>Comment les moteurs sont vérifiés</H2>
      <P>Chaque chiffre de cette page est lu dans le code qui planifie votre fournée, et des tests automatiques le comparent au texte à chaque modification. Chaque changement du planificateur passe aussi sur de grands ensembles de plannings simulés — tous les styles, des cuisines fraîches aux cuisines chaudes, des délais courts et longs, avec et sans indisponibilités — pour vérifier qu’aucun planning ne gagne un conflit ou une étape la nuit. Ce sont des vérifications du moteur, pas des fournées : elles disent que le planning est cohérent, pas que la pâte sera bonne.</P>
    </>
  );
  return (
    <>
      <H2>What you give, what you get</H2>
      <P>You give the style and the quantity, your kitchen temperature, the bake time and the times you cannot touch the dough. Baker Hub returns the recipe in grams, the water temperature, and a plan with each hands-on step at its time, on the quarter hour. Everything is worked backwards from the bake time.</P>
      <H2>What is calculated exactly</H2>
      <Bullets items={[
        <>The grams, from baker’s percentages; the stages (poolish, biga or levain, then the final dough) add up to the whole dough ingredient by ingredient. Every bake adds {waste} for the dough left in the bowl, so the last ball weighs what the others do.</>,
        <>The water temperature: an energy balance over what is actually in the bowl — flour, water, a preferment or levain at its own temperature, the heat of kneading and, when needed, ice.</>,
        <>The hydration: a sum of visible layers — the style, the oven, the kitchen, the flour type — never below the style’s floor.</>,
        <>The plan: every step fits between now and the bake, outside your busy times.</>,
      ]} />
      <H2>What is estimated from models</H2>
      <Bullets items={[
        <><B>The yeast amount</B>: one model, fitted to published doses, follows the dough’s temperature hour by hour, the fridge included, and gives the dose for your plan’s hours.</>,
        <><B>The starter’s peak</B> and the window in which it counts as ready: estimated from the temperature, the feed ratio, the rest and the starter’s maturity.</>,
        <><B>Cooling and warming</B>: how long a dough takes to chill in the fridge and to come back to the kitchen’s temperature.</>,
        <><B>The flour’s tolerance</B>: how much fermentation it stands, from its type, or from its W when the mill publishes it.</>,
      ]} />
      <H2>What decides</H2>
      <P>The dough. Times and windows are estimates; each step of the guide gives the sign to look for — the rise, the feel, the poke — and the plan moves when you record a different time.</P>
      <H2>How the engines are checked</H2>
      <P>Every number on this page is read from the code that plans your bake, and automated tests compare it with the text at every change. Each change to the planner also runs over large sets of simulated plans — every style, cool to hot kitchens, short and long windows, with and without busy times — to check that no plan gains a clash or a step in the night. These are checks of the engine, not bakes: they show that a plan is consistent, not that the dough will be good.</P>
    </>
  );
}

