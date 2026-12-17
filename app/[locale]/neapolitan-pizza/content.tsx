import React from 'react';
import { P, B, H2, Bullets, Table, InlineLink } from '../../components/site/SiteBits';
import { PIZZA_STYLES, OVEN_TYPES } from '../../data';
import { TARGET_FDT, BALL_STRETCH_C, BALL_PROOF_MAX_H, HOME_OVEN_MAX_HYDRATION, ballTimeOut } from '../../utils';
import { NAPLES_HYDRATION, NAPLES_OVEN_C, NAPLES_BAKE_S, NAPLES_ROOM_H } from '../../utils/recipeWhy';
import { homeOvenBakeMinutes } from '../../utils/partyPacing';

// Neapolitan pizza at home (round 74). Every number is read from the engines and the style data, so the page
// cannot drift from the recipe; tests/round74.test.cjs renders it and checks the figures and the wording rules.
// The Naples reference is stated as a reference, never as a certification.

const num = (n: number, fr: boolean) => fr ? String(n).replace('.', ',') : String(n);
const pct = (n: number, fr: boolean) => fr ? `${num(n, fr)}\u202f%` : `${n}%`;
const range = (r: readonly [number, number], fr: boolean) => `${num(r[0], fr)}–${num(r[1], fr)}`;
const hrs = (h: number, fr: boolean) => {
  if (h < 1) return `${Math.round(h * 60)}\u00a0min`;
  if (fr) { const whole = Math.floor(h), min = Math.round((h - whole) * 60); return min ? `${whole}\u00a0h\u00a0${String(min).padStart(2, '0')}` : `${whole}\u00a0h`; }
  const frac: Record<number, string> = { 0.25: '¼', 0.5: '½', 0.75: '¾' };
  const whole = Math.floor(h), rest = h - whole;
  return `${whole}${frac[rest] ?? ''} h`;
};
const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

export const BALL_TEMPS = [18, 20, 24, 28, 32];
/** The styles' fermentation blueprints (fridge h, room h, balls out as h at 24 °C), as the three engines hold them;
 *  tests/round74.test.cjs checks them against the planner's table and ballTimeOut. */
export const NEAPOLITAN_BLUEPRINT = {
  neapolitan: { coldH: 24, rtH: 2, ballOutH24: 2 },
  contemporary: { coldH: 24, rtH: 3, ballOutH24: 3 },
} as const;

export default function NeapolitanBody({ fr }: { fr: boolean }) {
  const classic = PIZZA_STYLES.neapolitan, modern = PIZZA_STYLES.contemporary;
  const fc = NEAPOLITAN_BLUEPRINT.neapolitan, fm = NEAPOLITAN_BLUEPRINT.contemporary;
  const ddt = TARGET_FDT.neapolitan;
  const std = OVEN_TYPES.home_oven_standard.hydrationDelta, steel = OVEN_TYPES.home_oven_steel.hydrationDelta, pizzaOven = OVEN_TYPES.pizza_oven.hydrationDelta;
  const stdMin = homeOvenBakeMinutes('home_oven_standard'), steelMin = homeOvenBakeMinutes('home_oven_steel');
  const cap = HOME_OVEN_MAX_HYDRATION.contemporary;
  const naplesH = pct(NAPLES_HYDRATION[1], fr).replace(num(NAPLES_HYDRATION[1], fr), range(NAPLES_HYDRATION, fr));
  const ballRows = BALL_TEMPS.map(T => [`${T}\u00a0°C`, hrs(ballTimeOut('neapolitan', T)?.targetH ?? 0, fr), hrs(ballTimeOut('contemporary', T)?.targetH ?? 0, fr)]);
  const out = (s: 'neapolitan' | 'contemporary') => (s === 'neapolitan' ? fc : fm).ballOutH24;

  if (fr) return (
    <>
      <H2>Deux styles, une même famille</H2>
      <P>Baker Hub planifie deux pâtes napolitaines. La <B>classique</B> : {pct(classic.hydration, fr)} d’eau, {pct(classic.salt, fr)} de sel, ni huile ni sucre — une pâte souple et légère, à la couronne basse et tachetée. La <B>contemporaine</B> (canotto) : {pct(modern.hydration, fr)} d’eau, {pct(modern.salt, fr)} de sel — une pâte plus hydratée pour une couronne haute et alvéolée. Les deux visent une pâte à {ddt}{'\u00a0'}°C en fin de pétrissage.</P>
      <H2>La référence de Naples</H2>
      <Bullets items={[
        <>Un four à bois au-dessus de {NAPLES_OVEN_C}{'\u00a0'}°C, et une cuisson de {range(NAPLES_BAKE_S, fr)}{'\u00a0'}secondes.</>,
        <>Environ {naplesH} d’eau, selon la farine.</>,
        <>{range(NAPLES_ROOM_H, fr)}{'\u00a0'}h de fermentation à température ambiante, et des pâtons qui poussent encore quatre à six heures avant d’être étalés (cahier des charges de la Pizza Napoletana STG).</>,
      ]} />
      <P>Baker Hub donne ces valeurs comme repère. Sa recette est une adaptation pour la maison, pas une pizza certifiée.</P>
      <H2>Ce qui change à la maison</H2>
      <P><B>Le four.</B> Un four domestique reste loin de {NAPLES_OVEN_C}{'\u00a0'}°C, donc la pizza y reste plus longtemps : {stdMin}{'\u00a0'}min dans un four standard, {steelMin}{'\u00a0'}min sur une pierre ou un acier. Une cuisson plus longue dessèche la pâte, donc l’eau monte : {signed(std)} points dans un four standard, {signed(steel)} avec une pierre ou un acier ; un four à pizza en retire {-pizzaOven}. La contemporaine reste à {pct(cap, fr)} au plus dans un four domestique.</P>
      <P><B>Le frigo.</B> À la maison, la pâte s’organise autour d’une journée de travail : le planning s’appuie sur le froid. Le plan de fermentation du style est de {fc.coldH}{'\u00a0'}h au frigo puis {fc.rtH}{'\u00a0'}h à température ambiante pour la classique, {fm.coldH}{'\u00a0'}h puis {fm.rtH}{'\u00a0'}h pour la contemporaine ; une farine plus forte allonge le froid. Si vous ne personnalisez pas votre fournée, la pâte est boulée à la fin de son pointage et les pâtons prennent tout le froid : un seul passage au frigo.</P>
      <P><B>La levure.</B> La dose est calculée pour les heures et les températures de votre planning, frigo compris : avec un long froid, elle est faible, d’où une pesée au dixième de gramme quand c’est possible. Le modèle est décrit dans <InlineLink href="/fr/how-it-works">Comment Baker Hub calcule</InlineLink>.</P>
      <H2>La sortie du frigo</H2>
      <P>Les pâtons sortent du frigo pour la fermentation que donneraient {hrs(out('neapolitan'), fr)} (classique) ou {hrs(out('contemporary'), fr)} (contemporaine) dans une cuisine à 24{'\u00a0'}°C, leur réchauffage compris :</P>
      <Table label="Sortie des pâtons avant la cuisson" headers={['Cuisine', 'Classique', 'Contemporaine']} rows={ballRows} />
      <P>Un pâton s’étale quand son cœur atteint {BALL_STRETCH_C}{'\u00a0'}°C. Si vos indisponibilités repoussent la sortie, il peut sortir aussi tard que cela, jamais moins d’une heure avant la cuisson. Si vous saisissez votre propre quantité de levure, ils peuvent rester dehors plus longtemps, jamais plus de {BALL_PROOF_MAX_H}{'\u00a0'}heures — les quatre à six heures du cahier des charges.</P>
      <H2>Ce qui décide</H2>
      <P>Ces heures sont des estimations. Chaque étape du guide donne le signe à vérifier avant d’étaler, et un pâton qui n’est pas prêt attend un peu plus : la pâte décide.</P>
    </>
  );
  return (
    <>
      <H2>Two styles, one family</H2>
      <P>Baker Hub plans two Neapolitan doughs. The <B>classic</B>: {pct(classic.hydration, fr)} water, {pct(classic.salt, fr)} salt, no oil or sugar — a soft, light dough with a low, leopard-spotted rim. The <B>contemporary</B> (canotto): {pct(modern.hydration, fr)} water, {pct(modern.salt, fr)} salt — a wetter dough for a tall, open rim. Both aim at a dough of {ddt} °C at the end of mixing.</P>
      <H2>The Naples reference</H2>
      <Bullets items={[
        <>A wood-fired oven above {NAPLES_OVEN_C} °C, and a bake of {range(NAPLES_BAKE_S, fr)} seconds.</>,
        <>About {naplesH} water, depending on the flour.</>,
        <>{range(NAPLES_ROOM_H, fr)} h of fermentation at room temperature, and balls that rise another four to six hours before they are stretched (the Pizza Napoletana TSG specification).</>,
      ]} />
      <P>Baker Hub states these as the reference. Its recipe is an adaptation for a home kitchen, not a certified pizza.</P>
      <H2>What changes at home</H2>
      <P><B>The oven.</B> A home oven stays far below {NAPLES_OVEN_C} °C, so the pizza stays in longer: {stdMin} min in a standard home oven, {steelMin} min on a stone or steel. A longer bake dries the dough, so the water goes up: {signed(std)} points in a standard home oven, {signed(steel)} with a stone or steel; a pizza oven takes {-pizzaOven} away. The contemporary stays at {pct(cap, fr)} at most in a home oven.</P>
      <P><B>The fridge.</B> At home the dough fits around a working day, so the plan leans on the cold. The style’s blueprint is {fc.coldH} h in the fridge then {fc.rtH} h at room temperature for the classic, {fm.coldH} h then {fm.rtH} h for the contemporary; a stronger flour lengthens the cold. Unless you customize your bake, the dough is balled at the end of its warm bulk and the balls take the whole cold: one trip to the fridge.</P>
      <P><B>The yeast.</B> The dose is calculated for your plan’s hours and temperatures, the fridge included: with a long cold it is small, so a scale that reads tenths of a gram helps. The model is described in <InlineLink href="/how-it-works">How Baker Hub calculates</InlineLink>.</P>
      <H2>Out of the fridge</H2>
      <P>The balls come out of the fridge for the fermentation that {hrs(out('neapolitan'), fr)} (classic) or {hrs(out('contemporary'), fr)} (contemporary) would give in a kitchen at 24 °C, their warming included:</P>
      <Table label="Balls out of the fridge before the bake" headers={['Kitchen', 'Classic', 'Contemporary']} rows={ballRows} />
      <P>A ball stretches once its core reaches {BALL_STRETCH_C} °C. When your busy times push the take-out later, it may come out as late as that, never less than an hour before the bake. An amount of yeast you enter yourself may keep the balls out longer, never more than {BALL_PROOF_MAX_H} hours — the specification’s four to six.</P>
      <H2>What decides</H2>
      <P>These times are estimates. Each step of the guide gives the sign to check before stretching, and a ball that is not ready waits a little longer: the dough decides.</P>
    </>
  );
}
