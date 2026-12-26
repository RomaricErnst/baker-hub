// Round 113 (p1 F2, p4 F2): the toppings to prepare are grouped by the WORK each asks for, read from its own instruction,
// never from its minutes ("Slice & chop" held parmesan, crème fraîche and olive oil; mushrooms to sauté sat under
// "Board"). One task, one group, in working order: cooking first (it has to cool), then cutting, draining, and what only
// has to be opened or taken out.
export type PrepGroup = 'cook' | 'cut' | 'drain' | 'open';

export const PREP_GROUPS: { id: PrepGroup; en: string; fr: string }[] = [
  { id: 'cook', en: 'Cook or prepare ahead', fr: 'À cuire ou préparer avant' },
  { id: 'cut', en: 'Cut, grate & crush', fr: 'À couper, râper, écraser' },
  { id: 'drain', en: 'Drain', fr: 'À égoutter' },
  { id: 'open', en: 'Open & take out', fr: 'À ouvrir et sortir' },
];

const COOK = /\b(?:cook(?!ed\b|ing\b)|pre-?cook(?!ed\b|ing\b)|saut[ée](?![a-z])|simmer|sear|roast(?!ed\b)|pan-fry|fry|grill|blister|wilt|reduce(?!s\b)|poach|toast(?!ed\b)|soften separately|slice and soften|pre-marinate|soak|quick pickle|hot whipping cream|cooked pastry cream)(?![a-zé])/;
const DRAIN = /\b(?:drain(?!ed\b)|pat dry|rinse|squeeze (?:gently|out)|thaw)\b/;
const CUT = /\b(?:slice|dice|cut|chop|grate|crumble|crush(?!ed\b)|halve|shred|tear|snip|peel(?:er)?|shave|quarter|blend|break into|open flat|remove (?:the sac|central))\b/;

/** The instruction without what it forbids, what only some bakers do ("If using…", "For softer onions, …", "if needed") and
 *  what the topping does by itself ("melts", after the dash). */
function work(note: string): string {
  return note.toLowerCase()
    .split(/(?<=[.;])\s+/)
    .filter(s => !/^(?:if |for softer|for a raw|use pasteurised|no pre-cooking)/.test(s) && !/\bif needed\b|\bonly if\b/.test(s))
    .join(' ')
    .replace(/\b(?:never|do not|don.t|no) [^.;—,]*/g, '')
    .replace(/\btear\b[^.;]*\bafter baking\b/g, '') // torn onto the baked pizza: before it, only taken out
    .replace(/\bcook(?:ed)? (?:sauce|meat)\b/g, '');
}

export function prepGroup(note: string): PrepGroup {
  const text = work(note);
  if (COOK.test(text)) return 'cook';
  if (DRAIN.test(text)) return 'drain';
  return CUT.test(text) ? 'cut' : 'open';
}
