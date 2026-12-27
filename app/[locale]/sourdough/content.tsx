import React from 'react';
import { P, B, H2, Bullets, Table, InlineLink } from '../../components/site/SiteBits';
import { referenceStarterPct, sourdoughBulkH, coolBulkStretch, OVERNIGHT_RISE_MAX_C, overnightStarterPcts, raisedStarterPcts } from '../../utils';
import { getStarterFridgeWarmupH } from '../../utils/starterPeak';

// Planning a sourdough bake (round 74). The levain amounts, bulk times, raised levels and fridge warm-ups are read
// from the engines; the starter peak table and the ratio factors are the solver's, held as literals and checked
// by tests/round74.test.cjs against it (the peak model lives in a client module).

/** Feed to peak of a mature wheat starter fed 1:1:1 (h), by kitchen °C. */
export const PEAK_TABLE: [number, number][] = [[18, 10.25], [22, 6.75], [26, 4.5], [30, 3]];
export const RATIOS = [2, 5, 10];
export const LEVAIN_TEMPS = [18, 22, 26, 30];
export const ratioFactor = (r: number) => 1 + 0.5 * Math.log(r);

const num = (n: number, fr: boolean) => fr ? String(n).replace('.', ',') : String(n);
const pct = (n: number, fr: boolean) => fr ? `${num(n, fr)}\u202f%` : `${n}%`;
const quarter = (h: number) => Math.round(h * 4) / 4;
export const hrs = (h: number, fr: boolean) => {
  if (h < 1) return `${Math.round(h * 60)}\u00a0min`;
  if (fr) { const whole = Math.floor(h), min = Math.round((h - whole) * 60); return min ? `${whole}\u00a0h\u00a0${String(min).padStart(2, '0')}` : `${whole}\u00a0h`; }
  const frac: Record<number, string> = { 0.25: '¼', 0.5: '½', 0.75: '¾' };
  const whole = Math.floor(h), rest = h - whole;
  return `${whole}${frac[rest] ?? ''} h`;
};

export default function SourdoughBody({ fr }: { fr: boolean }) {
  const peakRows = PEAK_TABLE.map(([T, h]) => [`${T}\u00a0°C${T === 30 ? (fr ? ' et plus' : ' and warmer') : ''}`, hrs(h, fr)]);
  const ratio = RATIOS.map(r => num(Number(ratioFactor(r).toFixed(r === 5 ? 1 : 2)), fr));
  const levainRows = LEVAIN_TEMPS.map(T => [`${T}\u00a0°C`, pct(referenceStarterPct(T), fr), hrs(quarter(sourdoughBulkH('pain_levain', T)), fr)]);
  const raised = raisedStarterPcts(22);
  const maxRaised = raised[raised.length - 1];
  const warm = (T: number) => hrs(getStarterFridgeWarmupH(T), fr);

  if (fr) return (
    <>
      <H2>Ce que Baker Hub vous demande</H2>
      <P>Où est votre levain (sur le plan de travail ou au frigo), quand il a été rafraîchi et à quel ratio ; en personnalisant, s’il est mûr et s’il contient du seigle. Ces réponses estiment un plan de rafraîchis, à rebours depuis votre cuisson. Elles ne mesurent pas la vitalité de votre levain : vérifiez sa pousse avant de pétrir.</P>
      <H2>Quand un levain culmine</H2>
      <P>Un levain de blé mûr rafraîchi en 1:1:1 culmine environ :</P>
      <Table label="Du rafraîchi au pic" headers={['Cuisine', 'Du rafraîchi au pic']} rows={peakRows} />
      <P>Un rafraîchi plus grand a plus de chemin à faire : 1:2:2 prend environ {ratio[0]} fois ce temps, 1:5:5 {ratio[1]} fois, 1:10:10 {ratio[2]} fois. Un levain jeune prend 1,2 fois ce temps, un levain de seigle 0,8 fois. Le premier rafraîchi après un long repos monte plus lentement, jusqu’à 1,5 fois ce temps. C’est le levier que Baker Hub utilise pour déplacer un pic hors de votre nuit ou de votre journée de travail : un autre ratio, dit en clair.</P>
      <H2>Quand il est prêt</H2>
      <P>Le levain compte comme prêt dans une fenêtre autour de son pic estimé : 15{'\u202f'}% de son temps de montée de chaque côté (entre 1 et 3 heures), plus une demi-heure avant le pic. Le pétrissage est placé dans cette fenêtre, affichée en heures entières (« Levain prêt ~16h–19h ») ; le tilde dit que c’est une estimation.</P>
      <H2>Réveiller un levain du frigo</H2>
      <P>Sorti du frigo, un levain a {warm(22)} pour se réchauffer dans une cuisine sous 26{'\u00a0'}°C, {warm(27)} jusqu’à 28{'\u00a0'}°C, {warm(29)} jusqu’à 30{'\u00a0'}°C et {warm(31)} au-delà. Selon son dernier rafraîchi et sa maturité, le planning ajoute de zéro à deux rafraîchis de réveil ; pour une cuisson à plusieurs jours, le réveil est placé juste avant, car le levain continue de vieillir au frigo.</P>
      <H2>Combien de levain</H2>
      <P>La quantité conseillée suit la cuisine : moins quand il fait chaud, plus quand il fait frais. À cette quantité, le pointage à température ambiante dure environ :</P>
      <Table label="Levain conseillé et pointage" headers={['Cuisine', 'Levain (% de la farine)', 'Pointage']} rows={levainRows} />
      <P>Dans une cuisine sous 24&nbsp;°C, le planificateur prend un pointage plus long dès que votre temps le permet&nbsp;: environ {hrs(quarter(sourdoughBulkH('pain_levain', 20) * coolBulkStretch(20)), fr)} à 20&nbsp;°C. Jusqu’à {OVERNIGHT_RISE_MAX_C}&nbsp;°C, si la soirée est trop courte pour cette pousse, un pain peut pousser toute la nuit hors du frigo avec moins de levain ({String(Math.min(...overnightStarterPcts(OVERNIGHT_RISE_MAX_C))).replace('.', ',')} à {Math.max(...overnightStarterPcts(OVERNIGHT_RISE_MAX_C))}&nbsp;%), puis passer la journée au frigo, façonné.</P>
      <P>Quand aucun planning ne tient dans votre temps libre, le planificateur peut augmenter le levain par paliers de 2,5 points jusqu’à {pct(maxRaised, fr)} de la farine, seulement si votre bocal peut le fournir. En personnalisant, vous pouvez fixer votre propre quantité : le pointage est recalé en conséquence.</P>
      <H2>Un bocal pour deux fournées</H2>
      <P>Quand deux fournées au levain en cours utilisent le même levain et que le pétrissage de l’une tombe dans la fenêtre du rafraîchi de l’autre, un seul rafraîchi sert les deux : il est dimensionné pour les deux levains et dit une seule fois, avec la part de chaque fournée et ce qui reste dans le bocal.</P>
      <H2>Si vous suivez déjà votre levain</H2>
      <Bullets items={[
        <>Choisissez <B>« Je sais quand mon levain sera à son pic »</B> et donnez l’heure : le planning part de là, sans estimation.</>,
        <>Le détail du modèle de levain, ses équations et ses limites, est dans <InlineLink href="/fr/how-it-works">Comment Baker Hub calcule</InlineLink>.</>,
      ]} />
    </>
  );
  return (
    <>
      <H2>What Baker Hub asks you</H2>
      <P>Where your starter is (on the counter or in the fridge), when it was last fed and at what ratio; customizing also asks whether it is mature and whether it contains rye. These answers estimate a feeding plan, worked backwards from your bake. They cannot measure your starter’s vitality: check its rise before mixing.</P>
      <H2>When a starter peaks</H2>
      <P>A mature wheat starter fed 1:1:1 peaks about:</P>
      <Table label="Feed to peak" headers={['Kitchen', 'Feed to peak']} rows={peakRows} />
      <P>A bigger feed has further to climb: 1:2:2 takes about {ratio[0]} times as long, 1:5:5 {ratio[1]} times, 1:10:10 {ratio[2]} times. A young starter takes 1.2 times as long, a rye starter 0.8 times. The first feed after a long rest rises more slowly, up to 1.5 times as long. This is the lever Baker Hub uses to move a peak out of your night or your working day: another ratio, said in plain words.</P>
      <H2>When it counts as ready</H2>
      <P>The starter counts as ready inside a window around its estimated peak: 15% of its time to peak on either side (between 1 and 3 hours), and half an hour more before the peak. Start Dough is placed inside that window, shown in whole hours (“Starter ready ~4–7pm”); the tilde marks it as an estimate.</P>
      <H2>Waking a fridge starter</H2>
      <P>Out of the fridge, a starter gets {warm(22)} to warm in a kitchen below 26 °C, {warm(27)} up to 28 °C, {warm(29)} up to 30 °C and {warm(31)} above. Depending on its last feed and its maturity, the plan adds none to two waking refreshes; for a bake several days away the revival sits just before it, as the starter keeps ageing in the fridge.</P>
      <H2>How much starter</H2>
      <P>The recommended amount follows the kitchen: less when it is warm, more when it is cool. At that amount, the bulk at room temperature takes about:</P>
      <Table label="Recommended levain and bulk" headers={['Kitchen', 'Levain (% of flour)', 'Bulk']} rows={levainRows} />
      <P>In a kitchen below 24&nbsp;°C the planner uses a longer bulk whenever your time allows it: about {hrs(quarter(sourdoughBulkH('pain_levain', 20) * coolBulkStretch(20)), fr)} at 20&nbsp;°C. Up to {OVERNIGHT_RISE_MAX_C}&nbsp;°C, when the evening is too short for that rise, a loaf can rise overnight on the counter with less starter ({Math.min(...overnightStarterPcts(OVERNIGHT_RISE_MAX_C))} to {Math.max(...overnightStarterPcts(OVERNIGHT_RISE_MAX_C))}%), then spend the day in the fridge, shaped.</P>
      <P>When no plan fits your free time, the planner may raise the levain in steps of 2.5 points up to {pct(maxRaised, fr)} of the flour, only when your jar can supply it. When you customize your bake you can set your own amount: the bulk is re-timed to match.</P>
      <H2>One jar, two bakes</H2>
      <P>When two sourdough bakes under way use the same starter and the mix of one falls inside the ready window of the other’s feed, one feed serves both: it is sized for both levains and said once, with each bake’s share and what stays in the jar.</P>
      <H2>If you already track your starter</H2>
      <Bullets items={[
        <>Choose <B>“I know when my starter will peak”</B> and give the time: the plan starts from there, without the estimate.</>,
        <>The starter model in full, its equations and its limits, is in <InlineLink href="/how-it-works">How Baker Hub calculates</InlineLink>.</>,
      ]} />
    </>
  );
}
