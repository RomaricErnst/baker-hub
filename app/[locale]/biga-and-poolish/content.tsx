import React from 'react';
import { P, B, H2, Bullets, Table, InlineLink } from '../../components/site/SiteBits';
import { PREFERMENT_TYPES, BIGA_WINDOWS, BIGA_COOL_C, BIGA_COOL_OFFER_MAX_KITCHEN_C, computePrefermentRecipe } from '../../data';
import { YEAST_MEDIUM_POOLISH, YEAST_MEDIUM_BIGA } from '../../utils/yeastModel';

// Biga and poolish (round 74). Windows, media and the worked doses are read from the engines (the doses are
// computed here with the recipe's own function); the room-temperature poolish aims and the fridge poolish window
// are the planner's, held as literals and checked by tests/round74.test.cjs against it.

export const POOLISH_ROOM_AIMS: [number, number][] = [[22, 11], [24, 9], [26, 7], [28, 5], [30, 4], [32, 3]];
export const POOLISH_FRIDGE = { min: 8, max: 24, atSix: 13 };
/** The room-temperature poolish's usable window at 22 °C (h), the planner's. */
export const POOLISH_ROOM_AT_22 = { min: 9.5, max: 13 };
/** The worked doses: preferment, storage, kitchen °C, hours. */
export const DOSE_EXAMPLES: { kind: 'poolish' | 'biga'; fridge: boolean; kitchen: number; hours: number }[] = [
  { kind: 'poolish', fridge: false, kitchen: 22, hours: 11 },
  { kind: 'poolish', fridge: true, kitchen: 22, hours: 13 },
  { kind: 'biga', fridge: true, kitchen: 22, hours: 48 },
  { kind: 'biga', fridge: false, kitchen: 18, hours: 16 },
];
/** Instant yeast as % of the preferment's own flour, as the recipe doses it (6 °C fridge). */
export function exampleDosePct(e: (typeof DOSE_EXAMPLES)[number]): number {
  const r = computePrefermentRecipe(e.kind, 1000, 650, e.kitchen, 6, e.fridge, e.kind === 'biga' ? 40 : 30, 'instant', e.hours);
  return r ? Math.round(r.prefYeastGramsIDY / r.prefFlour * 10000) / 100 : 0;
}

const num = (n: number, fr: boolean) => fr ? String(n).replace('.', ',') : String(n);
const pct = (n: number, fr: boolean) => fr ? `${num(n, fr)}\u202f%` : `${n}%`;

export default function PrefermentBody({ fr }: { fr: boolean }) {
  const poolish = PREFERMENT_TYPES.poolish, biga = PREFERMENT_TYPES.biga;
  const bf = BIGA_WINDOWS.fridge, bc = BIGA_WINDOWS.cool;
  const aims = POOLISH_ROOM_AIMS;
  const doseRows = DOSE_EXAMPLES.map(e => {
    const what = fr
      ? `${e.kind === 'poolish' ? 'Poolish' : 'Biga'}, ${e.fridge ? 'au frigo' : e.kind === 'biga' ? `au frais (${BIGA_COOL_C}\u00a0°C)` : `à ${e.kitchen}\u00a0°C`}`
      : `${e.kind === 'poolish' ? 'Poolish' : 'Biga'}, ${e.fridge ? 'fridge' : e.kind === 'biga' ? `cool spot (${BIGA_COOL_C} °C)` : `${e.kitchen} °C room`}`;
    return [what, `${e.hours}\u00a0h`, pct(exampleDosePct(e), fr)];
  });

  if (fr) return (
    <>
      <H2>Deux préferments</H2>
      <P>Un préferment est une partie de la farine de la pâte mise à fermenter avant le pétrissage, pour le goût et l’extensibilité. Le <B>poolish</B> est liquide : {pct(poolish.hydration, fr)} d’hydratation, entre {pct(poolish.flourPctMin, fr)} et {pct(poolish.flourPctMax, fr)} de la farine. La <B>biga</B> est ferme : {pct(biga.hydration, fr)} d’hydratation, entre {pct(biga.flourPctMin, fr)} et {pct(biga.flourPctMax, fr)} de la farine. Dans Baker Hub, on les choisit en personnalisant la fournée, à l’étape Préferment.</P>
      <H2>Combien de temps, et où</H2>
      <Table label="Fenêtres des préferments" headers={['Préferment', 'Visé', 'Utilisable']} rows={[
        ['Poolish, température ambiante', `${aims[0][1]}\u00a0h à ${aims[0][0]}\u00a0°C, ${aims[1][1]}\u00a0h à ${aims[1][0]}\u00a0°C, ${aims[3][1]}\u00a0h à ${aims[3][0]}\u00a0°C`, `de 9\u00a0h\u00a030 à ${POOLISH_ROOM_AT_22.max}\u00a0h à 22\u00a0°C`],
        ['Poolish, frigo', `22 − 1,5 × la température du frigo, en heures (${POOLISH_FRIDGE.atSix}\u00a0h à 6\u00a0°C)`, `${POOLISH_FRIDGE.min} à ${POOLISH_FRIDGE.max}\u00a0h`],
        ['Biga, frigo', `${bf.aim}\u00a0h`, `${bf.min} à ${bf.max}\u00a0h`],
        [`Biga, au frais (vers ${BIGA_COOL_C}\u00a0°C)`, `${bc.aim}\u00a0h`, `${bc.min} à ${bc.max}\u00a0h`],
      ]} />
      <P>La biga au frais est la biga italienne classique. Quand le planificateur choisit, il prend le frigo, et ne passe au frais que dans une cuisine à {BIGA_COOL_OFFER_MAX_KITCHEN_C}{'\u00a0'}°C ou moins, quand aucune biga au frigo ne tient avant votre cuisson. Pour un poolish, il compare le frigo et la température ambiante et garde le planning qui convient le mieux, sauf si vous avez fixé où il fermente.</P>
      <H2>Combien de levure</H2>
      <P>La levure d’un préferment est dosée pour qu’il soit à son pic au pétrissage, sur son propre parcours : fait à la température de la cuisine, avec son temps au frigo et sa remise en température. Le même modèle que pour la pâte s’applique, avec un facteur de milieu : pour la même chaleur et les mêmes heures, un poolish demande environ {num(YEAST_MEDIUM_POOLISH, fr)} fois la levure d’une pâte salée, une biga environ {num(YEAST_MEDIUM_BIGA, fr)} fois. Quelques doses, en levure sèche instantanée et en pourcentage de la farine du préferment :</P>
      <Table label="Doses de levure des préferments" headers={['Préferment', 'Durée', 'Levure']} rows={doseRows} />
      <P>La pâte finale reçoit sa propre levure, pour le temps du pétrissage à la cuisson ; celle du préferment n’est pas déduite. Le calcul est détaillé dans <InlineLink href="/fr/how-it-works">Comment Baker Hub calcule</InlineLink>.</P>
      <H2>Quand le pic arrive trop tôt</H2>
      <P>Un poolish dosé au plus bas, sur une longue fenêtre, peut culminer avant le pétrissage. Il reste utilisable jusqu’à son pic plus un tiers de son temps de montée à température ambiante (au moins trois quarts d’heure à deux heures, selon la cuisine), ou douze heures après son pic au frigo. Au-delà, le planificateur le met au frigo ou le commence plus tard ; il ne change jamais la part de farine.</P>
      <H2>Ce qui décide</H2>
      <Bullets items={[
        <>Un poolish prêt est bombé et bullé, sa surface commence juste à s’aplatir.</>,
        <>Une biga prête montre, à la casse, de petites bulles dans toute la masse.</>,
      ]} />
    </>
  );
  return (
    <>
      <H2>Two preferments</H2>
      <P>A preferment is part of the dough’s flour fermented before the mix, for flavour and extensibility. A <B>poolish</B> is liquid: {pct(poolish.hydration, fr)} hydration, between {pct(poolish.flourPctMin, fr)} and {pct(poolish.flourPctMax, fr)} of the flour. A <B>biga</B> is stiff: {pct(biga.hydration, fr)} hydration, between {pct(biga.flourPctMin, fr)} and {pct(biga.flourPctMax, fr)} of the flour. In Baker Hub you choose one when you customize your bake, on the Preferment step.</P>
      <H2>How long, and where</H2>
      <Table label="Preferment windows" headers={['Preferment', 'Aimed at', 'Usable']} rows={[
        ['Poolish, room temperature', `${aims[0][1]} h at ${aims[0][0]} °C, ${aims[1][1]} h at ${aims[1][0]} °C, ${aims[3][1]} h at ${aims[3][0]} °C`, `9½ to ${POOLISH_ROOM_AT_22.max} h at 22 °C`],
        ['Poolish, fridge', `22 − 1.5 × the fridge temperature, in hours (${POOLISH_FRIDGE.atSix} h at 6 °C)`, `${POOLISH_FRIDGE.min} to ${POOLISH_FRIDGE.max} h`],
        ['Biga, fridge', `${bf.aim} h`, `${bf.min} to ${bf.max} h`],
        [`Biga, cool spot (about ${BIGA_COOL_C} °C)`, `${bc.aim} h`, `${bc.min} to ${bc.max} h`],
      ]} />
      <P>The cool-spot biga is the classic Italian one. When the planner chooses, it takes the fridge, and moves to the cool spot only in a kitchen at {BIGA_COOL_OFFER_MAX_KITCHEN_C} °C or cooler, when no fridge biga fits before your bake. For a poolish it compares the fridge and room temperature and keeps the plan that fits better, unless you fixed where it ferments.</P>
      <H2>How much yeast</H2>
      <P>A preferment’s yeast is dosed so it peaks at the mix, on its own path: made at the kitchen’s temperature, with its time in the fridge and its warm-up. The same model as the dough’s applies, with a medium factor: for the same warmth and hours, a poolish takes about {num(YEAST_MEDIUM_POOLISH, fr)} times the yeast of a salted dough, a biga about {num(YEAST_MEDIUM_BIGA, fr)} times. A few doses, as instant dry yeast and as a percentage of the preferment’s own flour:</P>
      <Table label="Preferment yeast doses" headers={['Preferment', 'Time', 'Yeast']} rows={doseRows} />
      <P>The final dough gets its own yeast for the time from the mix to the bake; the preferment’s is not taken off it. The calculation is set out in <InlineLink href="/how-it-works">How Baker Hub calculates</InlineLink>.</P>
      <H2>When it peaks early</H2>
      <P>A poolish dosed at the smallest amount over a long window can peak before the mix. It stays usable until its peak plus a third of its time to peak at room temperature (at least three quarters of an hour to two hours, by kitchen temperature), or twelve hours after its peak in the fridge. Beyond that, the planner moves it to the fridge or starts it later; it never changes the share of flour.</P>
      <H2>What decides</H2>
      <Bullets items={[
        <>A ripe poolish is domed and bubbly, its surface just beginning to flatten.</>,
        <>A ripe biga, broken open, shows small bubbles all through.</>,
      ]} />
    </>
  );
}
