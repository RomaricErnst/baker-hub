import React from 'react';
import { P, B, H2, Bullets, Table, InlineLink } from '../../components/site/SiteBits';
import { PIZZAS, DESSERT_PIZZAS, NY_TOPPING_AREA } from '../../lib/toppingDatabase';
import { PARTY_PACING_FROM, minutesPerPizza } from '../../utils/partyPacing';

// Hosting a pizza party (round 74). The catalogue's counts, the dietary filters, the New York area factor and the
// pacing are read from the app's own data and functions; tests/round74.test.cjs checks the page against them.

/** The dietary filters the Pizzas screen offers, in its order. */
export const DIET_FILTERS: { tag: string; en: string; fr: string }[] = [
  { tag: 'veg', en: 'Vegetarian', fr: 'Végétarien' },
  { tag: 'vegan', en: 'Vegan', fr: 'Vegan' },
  { tag: 'pescatarian', en: 'Pescatarian', fr: 'Pescatarien' },
  { tag: 'dairy_free', en: 'Dairy-free', fr: 'Sans lactose' },
];
/** A one-at-a-time service this long or longer gets the "pizzas an hour" tip (longServiceTip). */
export const LONG_SERVICE_MIN = 90;

function Pill({ children, bg, color }: { children: React.ReactNode; bg: string; color: string }) {
  return <span style={{ display: 'inline-flex', fontFamily: 'var(--font-ui)', fontSize: '13px', padding: '3px 12px', borderRadius: '20px', background: bg, color }}>{children}</span>;
}
function DietPills({ fr }: { fr: boolean }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', margin: '0 0 12px' }}>
      {DIET_FILTERS.map(d => <Pill key={d.tag} bg="rgba(107,122,90,0.12)" color="var(--sage-text)">{fr ? d.fr : d.en}</Pill>)}
    </div>
  );
}

export default function PartyBody({ fr }: { fr: boolean }) {
  const savoury = PIZZAS.length, sweet = DESSERT_PIZZAS.length;
  const area = fr ? String(NY_TOPPING_AREA).replace('.', ',') : String(NY_TOPPING_AREA);
  const pace = [
    [fr ? 'Four à pizza' : 'Pizza oven', `${minutesPerPizza('pizza_oven')}\u00a0min`],
    [fr ? 'Four domestique avec acier ou pierre' : 'Home oven with a steel or stone', `${minutesPerPizza('home_oven_steel')}\u00a0min`],
    [fr ? 'Four domestique standard' : 'Standard home oven', `${minutesPerPizza('home_oven_standard')}\u00a0min`],
  ];

  if (fr) return (
    <>
      <H2>Choisir les pizzas</H2>
      <P>Une fois la pâte planifiée, le reste de la soirée s’organise aussi. La carte réunit {savoury} pizzas salées et {sweet} pizzas desserts, classées par tradition, occasion et goût, chacune associée aux styles de pâte qui lui conviennent : une Detroit n’apparaît jamais pour une pâte napolitaine. Filtres alimentaires :</P>
      <DietPills fr />
      <P>Vous pouvez aussi créer vos propres pizzas, à partir du catalogue d’ingrédients ou en texte libre ; elles reviennent à chaque soirée.</P>
      <H2>Les quantités</H2>
      <P>Chaque garniture est calculée pour le nombre de pizzas choisies, avec la perte et la portion de chaque ingrédient. Une pizza new-yorkaise, plus grande, reçoit {area} fois les garnitures d’une pizza de 30{'\u00a0'}cm, à proportion de sa surface. Plus de pizzas choisies que de pâtons ? Le compte le dit, avec la solution : ajouter un pâton ou retirer une pizza.</P>
      <H2>Une seule liste de courses</H2>
      <P>La pâte et les garnitures forment une seule liste, regroupée par rayon. Les quantités sont arrondies au conditionnement, jamais sous ce que les pizzas utilisent ; un même produit choisi deux fois n’a qu’une ligne.</P>
      <H2>La préparation</H2>
      <P>La préparation des garnitures est planifiée à rebours depuis la cuisson : égoutter la mozzarella, trancher la charcuterie, préparer la sauce, déchirer le basilic juste avant de servir. Chaque garniture de la liste a sa place dans la préparation.</P>
      <H2>L’ordre et le rythme de cuisson</H2>
      <P>À partir de {PARTY_PACING_FROM} pizzas, Cuisson & service donne un ordre : les pizzas les plus chaudes d’abord, pendant que le four est à son plus chaud, les sucrées en dernier. Chaque four cuit une pizza à la fois ; le temps compté par pizza inclut le moment où la sole reprend sa chaleur :</P>
      <Table label="Temps par pizza" headers={['Four', 'Par pizza']} rows={pace} />
      <P>Un service d’au moins {LONG_SERVICE_MIN}{'\u00a0'}minutes ajoute un conseil : combien de pizzas sortent par heure, et partager chacune à la sortie du four. Le planning donne aussi l’heure de sortie de la dernière pizza.</P>
      <H2>Le papier cuisson</H2>
      <P>Dans un four domestique, le papier cuisson aide à glisser la pizza sur la plaque chaude, mais il n’est conçu que pour environ 220{'\u00a0'}°C : utilisez-le seulement s’il est prévu pour cette chaleur, sinon glissez sans lui, et retirez-le après deux minutes. Le gril seulement une fois le papier retiré.</P>
      <Bullets items={[
        <>Pour la pâte elle-même, voyez <InlineLink href="/fr/neapolitan-pizza">La pizza napolitaine à la maison</InlineLink>.</>,
      ]} />
    </>
  );
  return (
    <>
      <H2>Choosing the pizzas</H2>
      <P>Once the dough is planned, the rest of the evening plans itself too. The menu holds {savoury} savoury and {sweet} dessert pizzas, organised by tradition, occasion and taste, each matched to the dough styles it suits: a Detroit never shows for a Neapolitan dough. Dietary filters:</P>
      <DietPills fr={false} />
      <P>You can also create your own pizzas, from the ingredient catalogue or in free text; they come back at every party.</P>
      <H2>The quantities</H2>
      <P>Every topping is scaled to the number of pizzas you pick, with each ingredient’s waste and serving size. A New York pizza, being larger, gets {area} times the toppings of a 30 cm pizza, in proportion to its area. More pizzas picked than dough balls? The count says so, with the fix: add a ball or remove a pizza.</P>
      <H2>One shopping list</H2>
      <P>The dough and the toppings make one list, grouped by aisle. Amounts are rounded up to what you can buy, never under what the pizzas use; the same product picked twice has one line.</P>
      <H2>The prep</H2>
      <P>The topping prep is planned backwards from the bake: drain the mozzarella, slice the cured meats, make the sauce, tear the basil just before serving. Every topping on the list has its place in the prep.</P>
      <H2>Bake order and pace</H2>
      <P>From {PARTY_PACING_FROM} pizzas, Baking & serving gives an order: the hottest bakes first, while the oven is at its hottest, the sweet ones last. Each oven bakes one pizza at a time; the minutes counted per pizza include the floor heating back up:</P>
      <Table label="Minutes per pizza" headers={['Oven', 'Per pizza']} rows={pace} />
      <P>A service of {LONG_SERVICE_MIN} minutes or more adds one tip: how many pizzas come out each hour, and to share each one as it comes out. The plan also gives the time the last pizza comes out.</P>
      <H2>Baking paper</H2>
      <P>In a home oven, baking paper helps slide the pizza onto the hot tray, but it is made for about 220 °C: use it only if it is rated for this heat, otherwise slide without it, and pull it out after two minutes. The grill only once the paper is out.</P>
      <Bullets items={[
        <>For the dough itself, see <InlineLink href="/neapolitan-pizza">Neapolitan pizza at home</InlineLink>.</>,
      ]} />
    </>
  );
}
