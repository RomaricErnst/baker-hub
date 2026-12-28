import React from 'react';
import { P, B, H2, Bullets, Table, InlineLink } from '../../components/site/SiteBits';
import { FLOUR_DATA, ftmFromW } from '../../data';
import { ABSORPTION_CAP } from '../../utils/flourWater';
import { FLOUR_DB, publishedW, type FlourEntry } from '../../../lib/flourDatabase';

// Choosing a flour (round 74). Tolerances, water corrections, the W anchors, the absorption cap and the
// catalogue's counts are read from the engines and the catalogue itself; tests/round74.test.cjs checks the page.
// The catalogue is described by how its figures are sourced, never flour by flour.

export const W_ANCHORS = [130, 200, 250, 300, 360];
const TYPES: (keyof typeof FLOUR_DATA)[] = ['manitoba', 'strong00', 'pizza00', 'bread', 'semolina', 'wholemeal', 'allpurpose', 'rye'];

const sourced = (e: FlourEntry, field: string) => { const t = e.sourcing?.[field]?.tier; return t === 'mill' || t === 'specialist'; };
/** The catalogue as the flour step offers it: how many flours, brands and countries, and how many carry a
 *  published W, a published protein and a published water absorption. */
export function catalogueCounts() {
  return {
    flours: FLOUR_DB.length,
    brands: new Set(FLOUR_DB.map(e => e.brand)).size,
    countries: new Set(FLOUR_DB.map(e => e.country)).size,
    withW: FLOUR_DB.filter(e => publishedW(e) !== null).length,
    withProtein: FLOUR_DB.filter(e => sourced(e, 'protein') || sourced(e, 'proteinRange')).length,
    withAbsorption: FLOUR_DB.filter(e => typeof e.absorptionPct === 'number' && sourced(e, 'absorptionPct')).length,
  };
}

const num = (n: number, fr: boolean) => fr ? String(n).replace('.', ',') : String(n);
const signed = (n: number) => n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0';
const tol = (n: number, fr: boolean) => num(Number.isInteger(n) ? Number(n.toFixed(1)) : n, fr).replace(/^1$/, fr ? '1,0' : '1.0');

export default function FlourBody({ fr }: { fr: boolean }) {
  const c = catalogueCounts();
  const rows = TYPES.map(k => [fr ? FLOUR_DATA[k].nameFr : FLOUR_DATA[k].name, tol(FLOUR_DATA[k].fermTolerance, fr), signed(FLOUR_DATA[k].hydrationDelta)]);
  const anchors = W_ANCHORS.map(w => fr ? `${tol(ftmFromW(w), fr)} à W\u00a0${w}` : `${tol(ftmFromW(w), fr)} at W ${w}`).join(', ');

  if (fr) return (
    <>
      <H2>Ce qu’une farine change</H2>
      <P>Dans Baker Hub, une farine change deux choses, et seulement deux : <B>l’eau</B> de la recette, qui suit le type de farine, et <B>le temps de fermentation</B> qu’elle supporte, qui suit sa force. Les protéines n’entrent dans aucun des deux calculs : d’un moulin à l’autre, elles ne prédisent pas l’absorption d’eau.</P>
      <Table label="Les types de farine" headers={['Type', 'Tolérance', 'Eau (points)']} rows={rows} />
      <H2>La force, le W et le temps</H2>
      <P>La tolérance dit combien de fermentation une farine supporte, par rapport à une 00 à pizza de W{'\u00a0'}250 à 1,0. Elle allonge ou raccourcit la pousse au froid visée par le style : une farine plus forte prend un froid plus long, et la levure est calculée pour ces heures. Quand le W d’une farine de blé blanc est connu — tapé depuis le sac, lu sur sa photo, ou publié par son moulin — il donne la tolérance : {anchors}, en ligne droite entre ces points et constante au-delà. Un W estimé suit le type, ou le relève jusqu’à 1,0 s’il est plus élevé ; le seigle, la farine complète et la semoule gardent la valeur de leur type.</P>
      <H2>Le type et l’eau</H2>
      <P>Le W se mesure à quantité d’eau fixe : il ne dit pas combien d’eau une farine boit. L’eau suit donc le type, avec la correction du tableau. Quand le moulin, ou un laboratoire nommé, publie l’absorption au farinographe, l’eau bouge des points dont la farine s’écarte de la référence de son type, au plus {ABSORPTION_CAP} points dans un sens ou dans l’autre, et seulement quand les deux chiffres sont sur la même base d’humidité. Le détail des couches d’hydratation est dans <InlineLink href="/fr/how-it-works">Comment Baker Hub calcule</InlineLink>.</P>
      <H2>D’où viennent les chiffres</H2>
      <P>Le catalogue compte {c.flours} farines de {c.brands} marques, dans {c.countries} pays. Chaque valeur porte sa source, affichée dans le détail de la farine :</P>
      <Bullets items={[
        <><B>Spécification du fabricant</B> : la page ou la fiche technique du moulin, avec le mois de vérification quand il est noté.</>,
        <><B>Référence publiée</B> : une source spécialisée nommée — fiche d’importateur, livre, cahier des charges — quand le moulin ne publie pas la valeur.</>,
        <><B>Valeur type (estimation)</B> : faute de source, la valeur habituelle pour ce type de farine. Elle ne compte jamais comme un W publié.</>,
      ]} />
      <P>Aujourd’hui, {c.withW} farines ont un W publié, {c.withProtein} des protéines publiées et {c.withAbsorption} une absorption publiée. Quand une source spécialisée contredit le moulin, la valeur du moulin est gardée.</P>
      <H2>Votre propre farine</H2>
      <P>Une farine absente du catalogue se saisit à la main, ou depuis une photo du sac : ce qui est lu sur le sac compte comme publié ; un W deviné à partir de la photo reste une estimation et suit le type.</P>
    </>
  );
  return (
    <>
      <H2>What a flour changes</H2>
      <P>In Baker Hub a flour changes two things, and only two: the <B>water</B> in the recipe, which follows the flour type, and the <B>fermentation time</B> it stands, which follows its strength. Protein enters neither: across mills it does not predict how much water a flour absorbs.</P>
      <Table label="Flour types" headers={['Type', 'Tolerance', 'Water (points)']} rows={rows} />
      <H2>Strength, W and time</H2>
      <P>Tolerance says how much fermentation a flour stands, against a W 250 pizza 00 at 1.0. It lengthens or shortens the style’s target cold retard: a stronger flour takes a longer cold, and the yeast is calculated for those hours. When a white wheat flour’s W is known — typed from the bag, read off its photo, or published by its mill — it sets the tolerance: {anchors}, in a straight line between and flat beyond. An estimated W goes by the type, or lifts it to at most 1.0 when it is higher; rye, wholemeal and semolina keep their type’s value.</P>
      <H2>Type and water</H2>
      <P>W is measured at a fixed water content: it does not say how much water a flour drinks. So the water follows the type, with the table’s correction. When the mill, or a named laboratory, publishes the flour’s farinograph absorption, the water moves by the points the flour sits above or below its type’s reference, at most {ABSORPTION_CAP} points either way, and only when both figures are on the same moisture basis. The layers of the hydration are set out in <InlineLink href="/how-it-works">How Baker Hub calculates</InlineLink>.</P>
      <H2>Where the figures come from</H2>
      <P>The catalogue holds {c.flours} flours from {c.brands} brands in {c.countries} countries. Every value carries its source, shown in the flour’s details:</P>
      <Bullets items={[
        <><B>Manufacturer specification</B>: the mill’s own page or technical sheet, with the month it was checked where that is recorded.</>,
        <><B>Published reference</B>: a named specialist source — an importer’s sheet, a book, a specification — where the mill does not publish the value.</>,
        <><B>Typical for this flour type (estimate)</B>: with no source, the usual value for the type. It never counts as a published W.</>,
      ]} />
      <P>Today {c.withW} flours have a published W, {c.withProtein} a published protein and {c.withAbsorption} a published absorption. Where a specialist source disagrees with the mill, the mill’s value is kept.</P>
      <H2>Your own flour</H2>
      <P>A flour that is not in the catalogue can be entered by hand, or from a photo of the bag: what is read on the bag counts as published; a W guessed from the photo stays an estimate and goes by the type.</P>
    </>
  );
}
