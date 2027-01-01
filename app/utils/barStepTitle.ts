// The plan's next step as the "Your bake" bar names it (round 30). The bar is one line with the time after it
// ("Next: Last feed · Tue 7:00am"); at 320 px about 140–180 px are left for the step, so long step titles read
// by their short name there. The step list, the guide and the calendar keep the full title. Unknown titles pass
// through (the bar then ends the title in an ellipsis; the time is its own run and stays in view).
const SHORT: [RegExp, string][] = [
  // English
  [/^Last feed before mixing$/, 'Last feed'],
  [/^Feed the starter$/, 'Feed starter'], // round 62: a counter starter's refresh after a rest is often the first step
  [/^Autolyse, then (?:mixing|Start Dough)$/, 'Autolyse'],
  [/^Mix flour and water, rest 30 min$/, 'Flour and water'],
  [/^Take the (?:shaped )?(?:dough|loaf|loaves|dough balls) out of the fridge(?: · .*)?$/, 'Dough out'],
  [/^Take (?:the )?starter out(?: of the fridge)?$/, 'Starter out'],
  [/^Take the trays? out of the fridge$/, 'Tray out'],
  [/^Take the pans? out of the fridge$/, 'Pan out'],
  [/^Take the dough out and shape the balls$/, 'Dough out, shape'],
  [/^(?:Put the )?[Dd]ough into the fridge$/, 'Into the fridge'],
  [/^Shaped dough into the fridge$/, 'Into the fridge'],
  [/^Preheat the oven$/, 'Preheat'],
  [/^Divide and shape (?:dough balls|into balls)$/, 'Shape the balls'],
  [/^Divide and shape$/, 'Shape'],
  [/^Let the shaped dough rise$/, 'Final rise'],
  [/^Make your (Poolish|Biga)$/, 'Make $1'],
  [/^Mix and knead$/, 'Start Dough'], // round 68: the timeline's own name on a home row
  [/^Take the rest of the balls out$/, 'Rest of the balls'],
  // French
  [/^Sortir le reste des pâtons$/, 'Reste des pâtons'],
  [/^Sortir les pâtons(?: du réfrigérateur)?(?: · .*)?$/, 'Sortir les pâtons'],
  [/^Rafraîchir avant le pétrissage$/, 'Rafraîchir'],
  [/^Rafraîchir le levain$/, 'Rafraîchir'],
  [/^Autolyse puis pétrissage$/, 'Autolyse'],
  [/^Mélangez farine et eau, repos 30 min$/, 'Farine et eau'],
  [/^Pétrir la pâte$/, 'Pétrir'],
  [/^Frasage et pétrissage$/, 'Pétrir'],
  [/^Sortir (?:la pâte|le pain|la pâte façonnée)(?: du réfrigérateur)?(?: · .*)?$/, 'Sortir la pâte'],
  [/^Sortir le pâton(?: du réfrigérateur)?(?: · .*)?$/, 'Sortir le pâton'],
  [/^Sortir le levain(?: du réfrigérateur)?$/, 'Sortir le levain'],
  [/^Mettre le levain au réfrigérateur$/, 'Levain au frigo'],
  [/^Sortir (la plaque|les plaques|le moule|les moules) du réfrigérateur$/, 'Sortir $1'],
  [/^Sortir la pâte et façonner les pâtons$/, 'Sortir, façonner'],
  [/^Mettre la pâte au réfrigérateur$/, 'Pâte au frigo'],
  [/^Mettre les pâtons au réfrigérateur$/, 'Pâtons au frigo'],
  [/^Préchauffer le four$/, 'Préchauffer'],
  [/^Division et boulage$/, 'Boulage'],
  [/^Diviser et façonner$/, 'Façonner'],
  [/^Division et façonnage$/, 'Façonnage'],
  [/^Préparer (le poolish|la biga)$/, 'Préparer $1'],
];

export function barStepTitle(title: string): string {
  const t = title.trim();
  for (const [re, short] of SHORT) if (re.test(t)) return t.replace(re, short);
  return t;
}
