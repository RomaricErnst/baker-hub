import { starterActionLabel } from './starterBuild';

/**
 * The guide's step titles in both languages, for a home row of a bake whose guide was last shown in the other
 * language (18 Nov 2026 retention round 4: "Feed your starter" on /fr). The guide saves each language it is
 * shown in; this table only covers a bake not yet seen in the page's language. A title it does not know stays.
 */
const PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['Make Poolish', 'Préparer le poolish'],
  ['Make Biga', 'Préparer la biga'],
  // Saved before round 64 ("Make Poolish" everywhere).
  ['Make your Poolish', 'Préparer le poolish'],
  ['Make your Biga', 'Préparer la biga'],
  ['Chill the poolish', 'Réfrigérer le poolish'],
  ['Feed your starter', 'Rafraîchir le levain'],
  ['Feed your starter — first feed', 'Rafraîchir le levain — premier rafraîchi'],
  ['Feed your starter — second feed', 'Rafraîchir le levain — deuxième rafraîchi'],
  ['Remove starter from fridge', 'Sortir le levain du frigo'],
  ['Put starter in fridge', 'Mettre le levain au frigo'],
  ['Soak the seeds', 'Tremper les graines'],
  ['Start Dough', 'Pétrir la pâte'],
  ['Autolyse, then mixing', 'Autolyse puis pétrissage'],
  ['Mix flour and water, rest 30 min', 'Mélangez farine et eau, repos 30 min'],
  ['Let the dough rise', 'Pointage'],
  ['Refrigerate the dough', 'Pointage au froid'],
  ['Dough into the fridge', 'Mettre la pâte au réfrigérateur'],
  ['Take the dough out and shape the balls', 'Sortir la pâte et façonner les pâtons'],
  ['Take the tray out of the fridge', 'Sortir la plaque du réfrigérateur'],
  ['Take the trays out of the fridge', 'Sortir les plaques du réfrigérateur'],
  ['Take the pan out of the fridge', 'Sortir le moule du réfrigérateur'],
  ['Take the pans out of the fridge', 'Sortir les moules du réfrigérateur'],
  ['Divide and shape', 'Division et façonnage'],
  ['Divide and shape dough balls', 'Diviser et façonner'],
  ['Divide and shape into balls', 'Diviser et façonner'],
  ['Refrigerate the shaped dough', 'Apprêt froid'],
  ['Refrigerate the dough balls', 'Pâtons au réfrigérateur'],
  ['Shaped dough into the fridge', 'Mettre les pâtons au réfrigérateur'],
  ['Let the shaped dough rise', 'Apprêt'],
  ['Take the shaped loaf out of the fridge', 'Sortir le pâton du réfrigérateur'],
  ['Take the shaped dough out of the fridge', 'Sortir les pâtons du réfrigérateur'],
  ['Take the dough out of the fridge', 'Sortir les pâtons'],
  ['Take the rest of the balls out', 'Sortir le reste des pâtons'],
  ['Preheat the oven', 'Préchauffer le four'],
  ['Heat the griddle', 'Chauffer la poêle'],
  ['Bake the pizzas', 'Cuire les pizzas'],
  // Round 65 (R08: « Shape the loaf » on a French home row): the bread guide's own titles.
  ['Shape the loaf', 'Façonner le pain'],
  ['Shape the brioche', 'Façonner la brioche'],
  ['Shape the focaccia', 'Façonner la focaccia'],
  ['Divide and round', 'Diviser et bouler'],
  ['Bake the bread', 'Cuire le pain'],
  ['Bake the brioche', 'Cuire la brioche'],
  ['Bake the focaccia', 'Cuire la focaccia'],
  ['Bake and eat', 'Cuisson et dégustation'],
  ['Spread the dough in the tray', 'Étaler la pâte dans la plaque'],
  ['Shaped loaf into the fridge', 'Mettre le pâton au réfrigérateur'],
  ['Rest, covered', 'Laisser reposer, couvert'],
  // Round 67 (13): the timeline's own step names, which a home row reads when the bake has no guide snapshot yet.
  ['Mix and knead', 'Frasage et pétrissage'],
  ['Divide into balls', 'Diviser et façonner'],
  ['Remove from fridge — rest at room temperature', 'Sortir du froid — détente'],
  ['Rest at room temperature', 'Détente à température ambiante'],
  ['Cold proof, shaped', 'Pousse au froid — façonné'],
  // Titles saved before round 28's rewrite table.
  ['Pre-mix feed', 'Rafraîchi avant pétrissage'],
  ['Refresh feed', 'Rafraîchir le levain'],
  // Titles saved before round 66 (one word for every feed; "Final feed" before mixing).
  ['Intermediate feed', 'Rafraîchi intermédiaire'],
  ['Last feed before mixing', 'Rafraîchir avant le pétrissage'],
  ...(['refresh', 'intermediate_refresh', 'pre_mix', 'fridge_in', 'fridge_out'].map(kind => [starterActionLabel(kind, false)!, starterActionLabel(kind, true)!] as const)),
];

export function translateGuideTitle(title: string, to: string): string {
  const pair = PAIRS.find(([en, fr]) => en === title || fr === title);
  if (!pair) return title;
  return to === 'fr' ? pair[1] : pair[0];
}
