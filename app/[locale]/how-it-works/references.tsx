import React from 'react';
import { P, H3, InlineLink, bodyText, BORDER, SMOKE } from '../../components/site/SiteBits';
import { DEFAULT_WASTE_PCT } from '../../utils/doughAllowance';

// Sources and references (round 75, item 3): each source with what it informs and a way to check it — a DOI for a
// paper, the publisher's or the author's own page otherwise, and for a book the volume and pages where they are known.
// Every link and DOI was opened and matched to its source when it was added (tests/round75.test.cjs keeps the list
// to secure links). A source with no page that could be confirmed is named without a link. Baker Hub's own design
// choices are listed apart, so they are never read as a source's.

type Ref = { name: string; detail?: string; detailFr?: string; href?: string; linkText?: string; informs: [string, string] };

export const REFERENCES: Ref[] = [
  { name: 'Modernist Pizza', detail: 'Nathan Myhrvold, Francisco Migoya. The Cooking Lab, 2021. Kitchen Manual, pp. 2, 17, 24, 41', detailFr: 'Nathan Myhrvold, Francisco Migoya. The Cooking Lab, 2021. Manuel de cuisine (Kitchen Manual), p. 2, 17, 24, 41',
    href: 'https://modernistcuisine.com/books/modernist-pizza/volumes', linkText: 'modernistcuisine.com',
    informs: ['Published dough and preferment formulas; balls shaped before the cold proof; a ripe poolish', 'Formules publiées de pâtes et de préferments ; pâtons boulés avant le froid ; un poolish mûr'] },
  { name: 'Modernist Bread', detail: 'Nathan Myhrvold, Francisco Migoya. The Cooking Lab, 2017. Recipe Manual (kitchen manual), p. xi, pp. 18–23', detailFr: 'Nathan Myhrvold, Francisco Migoya. The Cooking Lab, 2017. Manuel de recettes (Recipe Manual), p. xi, p. 18–23',
    href: 'https://modernistcuisine.com/books/modernist-bread/volumes/', linkText: 'modernistcuisine.com',
    informs: ['Yeast conversions (fresh, active dry, instant); preferment doses and times', 'Conversions de levure (fraîche, sèche active, instantanée) ; doses et durées des préferments'] },
  { name: 'Jeffrey Hamelman, Bread: A Baker’s Book of Techniques and Recipes', detail: 'Wiley. Retarded loaves, p. 152 (as quoted on The Fresh Loaf; the edition of that page is not stated)', detailFr: 'Wiley. Pains retardés, p. 152 (cité sur The Fresh Loaf ; l’édition de cette page n’est pas précisée)',
    href: 'https://www.wiley-vch.de/en/areas-interest/hospitality-culinary/hospitality-19ho/professional-cooking-culinary-arts-19ho1/professional-baking-pastry-19ho15/bread-978-1-119-57751-5', linkText: 'Wiley, 3rd edition',
    informs: ['The final proof of lean yeasted loaves; a loaf retarded in the fridge; the order of a formula', 'L’apprêt des pains levurés maigres ; le pain retardé au frigo ; l’ordre d’une formule'] },
  { name: 'Pizza Napoletana TSG specification', detail: 'Commission Regulation (EU) No 97/2010', detailFr: 'Règlement (UE) n° 97/2010 de la Commission',
    href: 'https://eur-lex.europa.eu/eli/reg/2010/97/oj', linkText: 'EUR-Lex',
    informs: ['The traditional Neapolitan reference; the second rising of shaped balls, four to six hours', 'La référence napolitaine traditionnelle ; la seconde pousse des pâtons, de quatre à six heures'] },
  { name: 'Salvadó et al. 2011', detail: 'Temperature adaptation markedly determines evolution within the genus Saccharomyces. Applied and Environmental Microbiology 77(7): 2292–2302',
    href: 'https://doi.org/10.1128/AEM.01861-10', linkText: 'DOI 10.1128/AEM.01861-10',
    informs: ['The yeast’s highest growth temperature in the activity curve', 'La température de croissance la plus haute de la levure dans la courbe d’activité'] },
  { name: 'Rosso, Lobry, Flandrois 1993', detail: 'An unexpected correlation between cardinal temperatures of microbial growth highlighted by a new model. Journal of Theoretical Biology 162(4): 447–463',
    href: 'https://doi.org/10.1006/jtbi.1993.1099', linkText: 'DOI 10.1006/jtbi.1993.1099',
    informs: ['The cardinal-temperature model behind the yeast’s activity curve', 'Le modèle des températures cardinales derrière la courbe d’activité de la levure'] },
  { name: 'Finney, Magoffin, Hoseney, Finney 1976', detail: 'Short-time baking systems. I. Cereal Chemistry 53: 126–133',
    href: 'https://cerealsgrains.org/publications/cc/backissues/1976/Documents/CC1976a16.html', linkText: 'Cereal Chemistry',
    informs: ['Measured test bakes: yeast amount against fermentation time', 'Fournées d’essai mesurées : quantité de levure et temps de fermentation'] },
  { name: 'Istudor, Voicu, Muscalu, Tudor 2020', detail: 'Evaluation of carbon dioxide released by bread dough during proving stage. E3S Web of Conferences 180: 03012',
    href: 'https://doi.org/10.1051/e3sconf/202018003012', linkText: 'DOI 10.1051/e3sconf/202018003012',
    informs: ['Measured gas production of proving dough', 'Production de gaz mesurée d’une pâte en apprêt'] },
  { name: 'Nestec, US patent 5,827,724', detail: 'Baker’s yeasts having a low temperature inactivation property',
    href: 'https://patents.google.com/patent/US5827724', linkText: 'Google Patents',
    informs: ['Measured gas production of baker’s yeast at fridge temperatures', 'Production de gaz mesurée de la levure aux températures du frigo'] },
  { name: 'Piergiorgio Giorilli, the classic biga', detail: 'As published by Dissapore', detailFr: 'Telle que publiée par Dissapore',
    href: 'https://www.dissapore.com/cucina/biga-cose-preparazione-e-usi/', linkText: 'dissapore.com',
    informs: ['The classic biga in a cool spot: its yeast and its time', 'La biga classique au frais : sa levure et sa durée'] },
  { name: 'Zaghini, the 10 rules of biga', detail: 'Scatti di Gusto, Lezioni di Pizza',
    href: 'https://www.scattidigusto.it/2017/01/27/lezioni-di-pizza-biga-vincente/', linkText: 'scattidigusto.it',
    informs: ['Short and long bigas, their times and temperatures', 'Biga courte et longue, leurs durées et températures'] },
  { name: 'The Sourdough Journey, Bulk Fermentation Timetables', detail: 'Rise times by starter share and dough temperature', detailFr: 'Temps de pousse selon la part de levain et la température de la pâte',
    href: 'https://thesourdoughjourney.com/wp-content/uploads/2023/01/Bulk-Fermentation-Timetables-V1.0.pdf', linkText: 'thesourdoughjourney.com',
    informs: ['The levain bulk at different starter amounts', 'Le pointage d’un levain selon la quantité de levain'] },
  { name: 'Craig’s levain regression', detail: 'Pizzamaking.com forum; no public page could be confirmed', detailFr: 'Forum Pizzamaking.com ; aucune page publique n’a pu être confirmée',
    informs: ['How a larger or smaller levain shortens or lengthens the bulk', 'Comment plus ou moins de levain raccourcit ou allonge le pointage'] },
  { name: 'King Arthur Baking, Baker’s Percentage',
    href: 'https://www.kingarthurbaking.com/pro/reference/bakers-percentage', linkText: 'kingarthurbaking.com',
    informs: ['Baker’s percentages and preferments in a formula', 'Pourcentages du boulanger et préferments dans une formule'] },
  { name: 'King Arthur Baking, Dough Temperature',
    href: 'https://www.kingarthurbaking.com/professional/dough-temperatures.html', linkText: 'kingarthurbaking.com',
    informs: ['The target dough temperature and the water temperature', 'La température de pâte visée et celle de l’eau'] },
  { name: 'King Arthur Baking, The stress-free way to load your pizza in the oven', detail: 'Martin Philip, 2022',
    href: 'https://www.kingarthurbaking.com/blog/2022/05/23/the-stress-free-way-to-load-your-pizza-in-the-oven', linkText: 'kingarthurbaking.com',
    informs: ['Baking paper’s temperature limit in a home oven', 'La limite de température du papier cuisson au four domestique'] },
  { name: 'The Perfect Loaf, the guide to bulk fermentation',
    href: 'https://www.theperfectloaf.com/the-ultimate-guide-to-bread-dough-bulk-fermentation/', linkText: 'theperfectloaf.com',
    informs: ['Retarding a levain dough in the fridge during its bulk', 'Ralentir un levain au frigo pendant son pointage'] },
  { name: 'The Perfect Loaf, Beginner’s Sourdough Bread',
    href: 'https://www.theperfectloaf.com/beginners-sourdough-bread/', linkText: 'theperfectloaf.com',
    informs: ['How long a loaf cools before slicing: 1 to 2 hours', 'Le temps de refroidissement d’un pain avant de le trancher : 1 à 2 heures'] },
  { name: 'America’s Test Kitchen, Why You Should Cool Baked Goods',
    href: 'https://www.americastestkitchen.com/articles/8064-why-you-should-cool-baked-goods', linkText: 'americastestkitchen.com',
    informs: ['A loaf’s longer wait, about 3 hours; brioche is hard to slice warm', 'L’attente la plus longue d’un pain, environ 3 heures ; la brioche se tranche mal tiède'] },
  { name: 'America’s Test Kitchen, No-Knead Brioche',
    href: 'https://www.americastestkitchen.com/lessons/recipes/1882-no-knead-brioche', linkText: 'americastestkitchen.com',
    informs: ['How long a brioche cools before slicing: about 2 hours', 'Le refroidissement d’une brioche avant de la trancher : environ 2 heures'] },
  { name: 'Busby’s Bakery, How to cool sourdough bread',
    href: 'https://www.busbysbakery.com/cooling-sourdough-bread/', linkText: 'busbysbakery.com',
    informs: ['Wholemeal loaves wait 3 to 4 hours', 'Les pains complets attendent 3 à 4 heures'] },
  { name: 'King Arthur Baking, Jeffrey’s Sourdough Rye Bread',
    href: 'https://www.kingarthurbaking.com/recipes/sourdough-rye-bread-recipe', linkText: 'kingarthurbaking.com',
    informs: ['Rye rests 24 hours before slicing', 'Le seigle repose 24 heures avant d’être tranché'] },
  { name: 'Weekend Bakery, Poolish & biga',
    href: 'https://www.weekendbakery.com/posts/more-artisan-bread-baking-tips-poolish-biga/comment-page-1/', linkText: 'weekendbakery.com',
    informs: ['Poolish yeast amounts for long room-temperature times; a poolish’s extensibility, the golden colour of its sugars, a biga held longer at its peak', 'Quantités de levure d’un poolish sur de longues durées à température ambiante ; l’extensibilité d’un poolish, la couleur dorée de ses sucres, une biga qui tient plus longtemps à son pic'] },
  // Round 76 (D): why a preferment rather than a longer bulk (/biga-and-poolish); each page opened and matched.
  { name: 'Andrew Janjigian, “The Dough Before the Dough”', detail: 'Wordloaf, 15 February 2023', detailFr: 'Wordloaf, 15 février 2023',
    href: 'https://wordloaf.substack.com/p/the-dough-before-the-dough', linkText: 'wordloaf.substack.com',
    informs: ['What a preferment brings (flavour, structure, extensibility) and that a long bulk can bring most of it', 'Ce qu’apporte un préferment (goût, structure, extensibilité), et qu’une longue fermentation en masse en apporte l’essentiel'] },
  { name: 'Andris Lagsdin, “Is Poolish Overrated?”', detail: 'Baking Steel', detailFr: 'Baking Steel',
    href: 'https://bakingsteel.com/blogs/recipes/poolish-is-overrated', linkText: 'bakingsteel.com',
    informs: ['The case for one long cold dough instead of a poolish', 'Le choix d’une seule longue pâte au froid plutôt qu’un poolish'] },
  { name: 'Dana De Greff, “Biga vs. Poolish”', detail: 'Ooni, quoting Ken Forkish and Modernist Pizza', detailFr: 'Ooni, citant Ken Forkish et Modernist Pizza',
    href: 'https://ooni.com/blogs/ooni-insights/biga-vs-poolish', linkText: 'ooni.com',
    informs: ['A poolish’s mild, buttery and nutty notes', 'Les notes douces, beurrées et noisettées d’un poolish'] },
  { name: 'Grands Moulins de Paris', detail: 'Baguette proofing practice; no public page could be confirmed', detailFr: 'Pratique de l’apprêt des baguettes ; aucune page publique n’a pu être confirmée',
    informs: ['The final proof of a baguette', 'L’apprêt d’une baguette'] },
];

const pct = (n: number, fr: boolean) => fr ? `${String(n).replace('.', ',')}\u202f%` : `${n}%`;

/** Baker Hub's own choices: design decisions where no source sets the value. */
export function ownChoices(fr: boolean): string[] {
  return fr ? [
    'Les points d’hydratation ajoutés ou retirés pour le four et pour la cuisine.',
    `La marge de ${pct(DEFAULT_WASTE_PCT, true)} pour la pâte qui reste dans le bol.`,
    'Un seul passage au frigo et l’ordre des solutions de repli quand il ne tient pas.',
    'La fenêtre où le levain compte comme prêt autour de son pic estimé.',
    'Le quart d’heure pour les heures du planning, et les heures de 22h00 à 7h00 qu’un planning garde sans étape, sauf si vous dites le contraire.',
    'Les seuils qui déclenchent un conseil dans « Pourquoi cette recette ? ».',
  ] : [
    'The hydration points added or taken away for the oven and for the kitchen.',
    `The ${pct(DEFAULT_WASTE_PCT, false)} allowance for the dough left in the bowl.`,
    'One trip to the fridge, and the order of fallbacks when it does not fit.',
    'The window in which a starter counts as ready around its estimated peak.',
    'The quarter hour for the plan’s times, and the hours from 10pm to 7am a plan keeps free of steps unless you say otherwise.',
    'The thresholds that trigger a line of advice in “Why this recipe?”.',
  ];
}

export default function References({ fr }: { fr: boolean }) {
  return (
    <>
      <P>{fr ? 'Chaque source avec ce qu’elle éclaire et de quoi la vérifier : un DOI pour un article, la page de l’éditeur ou de l’auteur sinon, et pour un livre le volume et les pages quand ils sont connus.'
        : 'Each source with what it informs and a way to check it: a DOI for a paper, the publisher’s or the author’s own page otherwise, and for a book the volume and pages where they are known.'}</P>
      {/* One block per source (a two-column table was cut at 320 px). */}
      <ul data-site-references aria-label={fr ? 'Sources et références' : 'Sources and references'} style={{ listStyle: 'none', padding: 0, margin: '4px 0 14px' }}>
        {REFERENCES.map(r => (
          <li key={r.name} data-reference={r.href ? 'link' : 'named'} style={{ borderTop: `1px solid ${BORDER}`, padding: '10px 0', fontFamily: 'var(--font-ui)', fontSize: '14px', lineHeight: 1.45 }}>
            <strong style={{ display: 'block', fontWeight: 600 }}>{r.name}</strong>
            {r.detail && <span style={{ display: 'block', color: SMOKE, fontSize: '13px' }}>{fr ? r.detailFr ?? r.detail : r.detail}</span>}
            <span style={{ display: 'block', margin: '2px 0 0' }}>{fr ? 'Éclaire\u00a0: ' : 'Informs: '}{r.informs[fr ? 1 : 0]}</span>
            {r.href && <span style={{ display: 'block', fontSize: '13px' }}><InlineLink href={r.href}>{r.linkText} ↗</InlineLink></span>}
          </li>
        ))}
      </ul>
      <H3>{fr ? 'Les choix de Baker Hub' : 'Baker Hub’s choices'}</H3>
      <P>{fr ? 'Ces valeurs sont des choix de conception de Baker Hub, pas des chiffres tirés d’une source. Plus haut, les points d’hydratation, la marge pour le bol, l’ordre des solutions de repli et le quart d’heure portent la mention « choix de Baker Hub ».'
        : 'These values are Baker Hub’s design choices, not figures taken from a source. Above, the hydration points, the bowl allowance, the order of fallbacks and the quarter hour carry the words “Baker Hub’s choice”.'}</P>
      <ul data-own-choices style={{ margin: '0 0 12px', paddingLeft: '18px', ...bodyText, fontSize: '14px' }}>
        {ownChoices(fr).map(c => <li key={c} style={{ marginBottom: '4px' }}>{c}</li>)}
      </ul>
    </>
  );
}
